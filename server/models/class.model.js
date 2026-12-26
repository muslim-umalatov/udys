const pool = require('../db/pool');

async function createClassWithDetails({ teacher_id, subject_name, course_code, faculty, department, grade, join_code, banner_image, schedule, exams, evaluations }) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const classResult = await client.query(
      `INSERT INTO classes (teacher_id, subject_name, course_code, faculty, department, grade, join_code, banner_image)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, teacher_id, subject_name, course_code, faculty, department, grade, join_code, banner_image, created_at`,
      [teacher_id, subject_name, course_code, faculty, department, grade, join_code, banner_image || null]
    );
    const newClass = classResult.rows[0];

    if (schedule && schedule.length > 0) {
      for (const s of schedule) {
        await client.query(
          'INSERT INTO class_schedule (class_id, day, time, room) VALUES ($1, $2, $3, $4)',
          [newClass.id, s.day, s.time, s.room || null]
        );
      }
    }

    if (exams && exams.length > 0) {
      for (const e of exams) {
        await client.query(
          'INSERT INTO class_exams (class_id, exam_type, date, time, room) VALUES ($1, $2, $3, $4, $5)',
          [newClass.id, e.exam_type, e.date, e.time || null, e.room || null]
        );
      }
    }

    if (evaluations && evaluations.length > 0) {
      for (const ev of evaluations) {
        await client.query(
          'INSERT INTO class_evaluations (class_id, eval_type, percentage) VALUES ($1, $2, $3)',
          [newClass.id, ev.eval_type, ev.percentage]
        );
      }
    }

    await client.query('COMMIT');
    return newClass;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function getClassesForUser(userId) {
  const result = await pool.query(
    `SELECT DISTINCT
       c.id, c.subject_name, c.course_code, c.faculty, c.department, c.grade,
       c.join_code, c.banner_image, c.created_at,
       u.first_name AS teacher_first_name, u.last_name AS teacher_last_name,
       c.teacher_id
     FROM classes c
     JOIN users u ON u.id = c.teacher_id
     LEFT JOIN enrollments e ON e.class_id = c.id
     WHERE c.teacher_id = $1 OR e.student_id = $1
     ORDER BY c.created_at DESC`,
    [userId]
  );

  const classes = result.rows;
  if (classes.length === 0) return [];

  const classIds = classes.map((c) => c.id);
  const scheduleResult = await pool.query(
    'SELECT * FROM class_schedule WHERE class_id = ANY($1)',
    [classIds]
  );

  const scheduleMap = {};
  for (const row of scheduleResult.rows) {
    if (!scheduleMap[row.class_id]) scheduleMap[row.class_id] = [];
    scheduleMap[row.class_id].push(row);
  }

  return classes.map((c) => ({ ...c, schedule: scheduleMap[c.id] || [] }));
}

async function findClassByJoinCode(code) {
  const result = await pool.query(
    'SELECT * FROM classes WHERE join_code = $1',
    [code]
  );
  return result.rows[0] || null;
}

async function isUserEnrolled(classId, userId) {
  const result = await pool.query(
    'SELECT 1 FROM enrollments WHERE class_id = $1 AND student_id = $2',
    [classId, userId]
  );
  return result.rowCount > 0;
}

async function enrollUser(classId, userId) {
  await pool.query(
    'INSERT INTO enrollments (class_id, student_id) VALUES ($1, $2)',
    [classId, userId]
  );
}

async function getClassById(classId) {
  const result = await pool.query(
    'SELECT * FROM classes WHERE id = $1',
    [classId]
  );
  return result.rows[0] || null;
}

async function isClassOwner(userId, classId) {
  const result = await pool.query(
    'SELECT 1 FROM classes WHERE id = $1 AND teacher_id = $2',
    [classId, userId]
  );
  return result.rowCount > 0;
}

async function getClassDetail(classId) {
  const classRes = await pool.query(
    `SELECT c.*, u.first_name AS teacher_first_name, u.last_name AS teacher_last_name
     FROM classes c
     JOIN users u ON u.id = c.teacher_id
     WHERE c.id = $1`,
    [classId]
  );
  if (!classRes.rows[0]) return null;
  const cls = classRes.rows[0];

  const [schedRes, examRes, evalRes] = await Promise.all([
    pool.query('SELECT * FROM class_schedule WHERE class_id = $1 ORDER BY id', [classId]),
    pool.query('SELECT * FROM class_exams WHERE class_id = $1 ORDER BY date NULLS LAST, id', [classId]),
    pool.query('SELECT * FROM class_evaluations WHERE class_id = $1 ORDER BY id', [classId]),
  ]);

  return {
    ...cls,
    schedule:    schedRes.rows,
    exams:       examRes.rows,
    evaluations: evalRes.rows,
  };
}

async function getAnnouncementFilesByClass(classId) {
  const result = await pool.query(
    `SELECT af.stored_path
     FROM announcement_files af
     JOIN announcements a ON a.id = af.announcement_id
     WHERE a.class_id = $1`,
    [classId]
  );
  return result.rows;
}

async function updateClassDetails(classId, { schedule, exams, evaluations }) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    await client.query('DELETE FROM class_schedule    WHERE class_id = $1', [classId]);
    await client.query('DELETE FROM class_exams       WHERE class_id = $1', [classId]);
    await client.query('DELETE FROM class_evaluations WHERE class_id = $1', [classId]);

    for (const s of schedule) {
      await client.query(
        'INSERT INTO class_schedule (class_id, day, time, room) VALUES ($1, $2, $3, $4)',
        [classId, s.day, s.time, s.room || null]
      );
    }
    for (const e of exams) {
      await client.query(
        'INSERT INTO class_exams (class_id, exam_type, date, time, room) VALUES ($1, $2, $3, $4, $5)',
        [classId, e.exam_type, e.date, e.time || null, e.room || null]
      );
    }
    for (const ev of evaluations) {
      await client.query(
        'INSERT INTO class_evaluations (class_id, eval_type, percentage) VALUES ($1, $2, $3)',
        [classId, ev.eval_type, ev.percentage]
      );
    }

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function deleteClass(classId) {
  await pool.query('DELETE FROM classes WHERE id = $1', [classId]);
}

module.exports = {
  createClassWithDetails, getClassesForUser, findClassByJoinCode,
  isUserEnrolled, enrollUser, getClassById, isClassOwner,
  getClassDetail, getAnnouncementFilesByClass, updateClassDetails, deleteClass,
};