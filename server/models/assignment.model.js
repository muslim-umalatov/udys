const pool = require('../db/pool');

async function createAssignment(classId, authorId, title, bodyHtml, dueDate) {
  const result = await pool.query(
    `INSERT INTO assignments (class_id, author_id, title, body_html, due_date)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [classId, authorId, title, bodyHtml, dueDate || null]
  );
  return result.rows[0];
}

async function addAssignmentFile(assignmentId, originalName, storedPath, size) {
  const result = await pool.query(
    `INSERT INTO assignment_files (assignment_id, original_name, stored_path, size)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [assignmentId, originalName, storedPath, size]
  );
  return result.rows[0];
}

async function getAssignmentsByClass(classId) {
  const aResult = await pool.query(
    `SELECT id, title, due_date, created_at
     FROM assignments
     WHERE class_id = $1
     ORDER BY created_at DESC`,
    [classId]
  );
  const assignments = aResult.rows;
  if (assignments.length === 0) return [];

  const ids = assignments.map((a) => a.id);
  const fResult = await pool.query(
    'SELECT id, assignment_id, original_name, size FROM assignment_files WHERE assignment_id = ANY($1)',
    [ids]
  );

  const filesMap = {};
  for (const f of fResult.rows) {
    if (!filesMap[f.assignment_id]) filesMap[f.assignment_id] = [];
    filesMap[f.assignment_id].push(f);
  }

  return assignments.map((a) => ({ ...a, files: filesMap[a.id] || [] }));
}

async function getAssignmentById(id) {
  const aResult = await pool.query(
    'SELECT * FROM assignments WHERE id = $1',
    [id]
  );
  const assignment = aResult.rows[0];
  if (!assignment) return null;

  const fResult = await pool.query(
    'SELECT id, original_name, size FROM assignment_files WHERE assignment_id = $1',
    [id]
  );
  return { ...assignment, files: fResult.rows };
}

async function updateAssignment(id, title, bodyHtml, dueDate) {
  const result = await pool.query(
    `UPDATE assignments SET title = $1, body_html = $2, due_date = $3
     WHERE id = $4
     RETURNING *`,
    [title, bodyHtml, dueDate || null, id]
  );
  return result.rows[0] || null;
}

async function deleteAssignment(id) {
  await pool.query('DELETE FROM assignments WHERE id = $1', [id]);
}

async function getAssignmentFileById(fileId) {
  const result = await pool.query(
    `SELECT af.*, a.class_id
     FROM assignment_files af
     JOIN assignments a ON a.id = af.assignment_id
     WHERE af.id = $1`,
    [fileId]
  );
  return result.rows[0] || null;
}

// Teslim oluşturur; zaten varsa submitted_at günceller (yeniden teslim)
async function upsertSubmission(assignmentId, studentId) {
  const result = await pool.query(
    `INSERT INTO submissions (assignment_id, student_id)
     VALUES ($1, $2)
     ON CONFLICT (assignment_id, student_id)
     DO UPDATE SET submitted_at = now()
     RETURNING *`,
    [assignmentId, studentId]
  );
  return result.rows[0];
}

async function addSubmissionFile(submissionId, originalName, storedPath, size) {
  const result = await pool.query(
    `INSERT INTO submission_files (submission_id, original_name, stored_path, size)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [submissionId, originalName, storedPath, size]
  );
  return result.rows[0];
}

async function getSubmissionForStudent(assignmentId, studentId) {
  const subResult = await pool.query(
    'SELECT * FROM submissions WHERE assignment_id = $1 AND student_id = $2',
    [assignmentId, studentId]
  );
  const sub = subResult.rows[0];
  if (!sub) return null;

  const fResult = await pool.query(
    'SELECT id, original_name, size FROM submission_files WHERE submission_id = $1',
    [sub.id]
  );
  return { ...sub, files: fResult.rows };
}

async function getSubmissionsByAssignment(assignmentId) {
  const subResult = await pool.query(
    `SELECT s.id, s.assignment_id, s.student_id, s.submitted_at,
            u.first_name, u.last_name
     FROM submissions s
     JOIN users u ON u.id = s.student_id
     WHERE s.assignment_id = $1
     ORDER BY s.submitted_at DESC`,
    [assignmentId]
  );
  const subs = subResult.rows;
  if (subs.length === 0) return [];

  const subIds = subs.map((s) => s.id);
  const fResult = await pool.query(
    'SELECT id, submission_id, original_name, size FROM submission_files WHERE submission_id = ANY($1)',
    [subIds]
  );

  const filesMap = {};
  for (const f of fResult.rows) {
    if (!filesMap[f.submission_id]) filesMap[f.submission_id] = [];
    filesMap[f.submission_id].push(f);
  }

  return subs.map((s) => ({ ...s, files: filesMap[s.id] || [] }));
}

// Teslimi siler; silmeden önce disk temizliği için dosya yollarını döner
async function deleteSubmission(assignmentId, studentId) {
  const subResult = await pool.query(
    'SELECT id FROM submissions WHERE assignment_id = $1 AND student_id = $2',
    [assignmentId, studentId]
  );
  const sub = subResult.rows[0];
  if (!sub) return [];

  const fResult = await pool.query(
    'SELECT stored_path FROM submission_files WHERE submission_id = $1',
    [sub.id]
  );
  await pool.query('DELETE FROM submissions WHERE id = $1', [sub.id]);
  return fResult.rows;
}

async function getSubmissionFileById(fileId) {
  const result = await pool.query(
    `SELECT sf.*, s.assignment_id, s.student_id, a.class_id
     FROM submission_files sf
     JOIN submissions s ON s.id = sf.submission_id
     JOIN assignments a ON a.id = s.assignment_id
     WHERE sf.id = $1`,
    [fileId]
  );
  return result.rows[0] || null;
}

// Kullanıcının sahibi olduğu veya kayıtlı olduğu tüm derslerdeki ödevler
async function getAssignmentsForUser(userId) {
  const result = await pool.query(
    `SELECT a.id, a.title, a.due_date, a.class_id, c.subject_name
     FROM assignments a
     JOIN classes c ON c.id = a.class_id
     WHERE c.teacher_id = $1
        OR EXISTS (
          SELECT 1 FROM enrollments e
          WHERE e.class_id = a.class_id AND e.student_id = $1
        )
     ORDER BY a.due_date NULLS LAST, a.created_at DESC`,
    [userId]
  );
  return result.rows;
}

// Bir ödev silinirken diskten temizlenecek tüm dosya yolları (ödev + tüm teslimler)
async function getAllStoredPathsByAssignment(assignmentId) {
  const result = await pool.query(
    `SELECT stored_path FROM assignment_files WHERE assignment_id = $1
     UNION ALL
     SELECT sf.stored_path
     FROM submission_files sf
     JOIN submissions s ON s.id = sf.submission_id
     WHERE s.assignment_id = $1`,
    [assignmentId]
  );
  return result.rows;
}

module.exports = {
  createAssignment, addAssignmentFile,
  getAssignmentsByClass, getAssignmentById,
  updateAssignment, deleteAssignment,
  getAssignmentFileById,
  upsertSubmission, addSubmissionFile,
  getSubmissionForStudent, getSubmissionsByAssignment,
  deleteSubmission, getSubmissionFileById,
  getAssignmentsForUser, getAllStoredPathsByAssignment,
};
