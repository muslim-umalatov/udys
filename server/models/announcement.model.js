const pool = require('../db/pool');

async function createAnnouncement(classId, authorId, title, bodyHtml) {
  const result = await pool.query(
    `INSERT INTO announcements (class_id, author_id, title, body_html)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [classId, authorId, title, bodyHtml]
  );
  return result.rows[0];
}

async function getAnnouncementsByClass(classId) {
  const annResult = await pool.query(
    `SELECT a.id, a.class_id, a.title, a.body_html, a.created_at,
            u.first_name AS author_first_name, u.last_name AS author_last_name,
            a.author_id
     FROM announcements a
     JOIN users u ON u.id = a.author_id
     WHERE a.class_id = $1
     ORDER BY a.created_at DESC`,
    [classId]
  );

  const announcements = annResult.rows;
  if (announcements.length === 0) return [];

  const annIds = announcements.map((a) => a.id);
  const filesResult = await pool.query(
    'SELECT id, announcement_id, original_name, size FROM announcement_files WHERE announcement_id = ANY($1)',
    [annIds]
  );

  const filesMap = {};
  for (const f of filesResult.rows) {
    if (!filesMap[f.announcement_id]) filesMap[f.announcement_id] = [];
    filesMap[f.announcement_id].push(f);
  }

  return announcements.map((a) => ({ ...a, files: filesMap[a.id] || [] }));
}

async function getAnnouncementById(id) {
  const result = await pool.query(
    'SELECT * FROM announcements WHERE id = $1',
    [id]
  );
  return result.rows[0] || null;
}

async function updateAnnouncement(id, title, bodyHtml) {
  const result = await pool.query(
    `UPDATE announcements SET title = $1, body_html = $2
     WHERE id = $3
     RETURNING *`,
    [title, bodyHtml, id]
  );
  return result.rows[0] || null;
}

async function deleteAnnouncement(id) {
  await pool.query('DELETE FROM announcements WHERE id = $1', [id]);
}

async function addAnnouncementFile(announcementId, originalName, storedPath, size) {
  const result = await pool.query(
    `INSERT INTO announcement_files (announcement_id, original_name, stored_path, size)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [announcementId, originalName, storedPath, size]
  );
  return result.rows[0];
}

async function getFilesByAnnouncement(announcementId) {
  const result = await pool.query(
    'SELECT * FROM announcement_files WHERE announcement_id = $1',
    [announcementId]
  );
  return result.rows;
}

async function getFileById(fileId) {
  const result = await pool.query(
    `SELECT af.*, a.class_id
     FROM announcement_files af
     JOIN announcements a ON a.id = af.announcement_id
     WHERE af.id = $1`,
    [fileId]
  );
  return result.rows[0] || null;
}

async function deleteAnnouncementFile(fileId) {
  await pool.query('DELETE FROM announcement_files WHERE id = $1', [fileId]);
}

module.exports = {
  createAnnouncement, getAnnouncementsByClass, getAnnouncementById,
  updateAnnouncement, deleteAnnouncement,
  addAnnouncementFile, getFilesByAnnouncement, getFileById, deleteAnnouncementFile,
};