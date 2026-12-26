const fs = require('fs');
const path = require('path');
const sanitizeHtml = require('sanitize-html');
const { createAnnouncement, getAnnouncementsByClass, getAnnouncementById, updateAnnouncement, deleteAnnouncement, addAnnouncementFile, getFilesByAnnouncement, getFileById, deleteAnnouncementFile } = require('../models/announcement.model');
const { getClassById, isClassOwner, isUserEnrolled } = require('../models/class.model');

const ALLOWED_TAGS = ['p', 'br', 'b', 'strong', 'i', 'em', 'u', 'ul', 'ol', 'li', 'a'];

function sanitize(html) {
  return sanitizeHtml(html, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: { a: [{ name: 'href', values: [], allowRelative: false }] },
    allowedSchemes: ['http', 'https'],
  });
}

// Diskten dosyaları siler, hata olursa yalnızca loglar
async function deleteFilesFromDisk(files) {
  for (const file of files) {
    const abs = path.join(__dirname, '..', '..', file.stored_path);
    try {
      await fs.promises.unlink(abs);
    } catch (e) {
      console.error('Dosya silinemedi:', abs, e.message);
    }
  }
}

async function create(req, res) {
  const classId = parseInt(req.params.classId, 10);
  const { title, body_html } = req.body;

  if (!title || !body_html) {
    if (req.files?.length) await deleteFilesFromDisk(req.files.map((f) => ({ stored_path: path.join('uploads', f.filename) })));
    return res.status(400).json({ message: 'Başlık ve içerik zorunludur.' });
  }

  try {
    const cls = await getClassById(classId);
    if (!cls) {
      if (req.files?.length) await deleteFilesFromDisk(req.files.map((f) => ({ stored_path: path.join('uploads', f.filename) })));
      return res.status(404).json({ message: 'Ders bulunamadı.' });
    }

    const owner = await isClassOwner(req.session.userId, classId);
    if (!owner) {
      if (req.files?.length) await deleteFilesFromDisk(req.files.map((f) => ({ stored_path: path.join('uploads', f.filename) })));
      return res.status(403).json({ message: 'Sadece dersin öğretmeni duyuru ekleyebilir.' });
    }

    const clean = sanitize(body_html);
    const announcement = await createAnnouncement(classId, req.session.userId, title, clean);

    const savedFiles = [];
    try {
      for (const file of req.files || []) {
        const storedPath   = path.join('uploads', file.filename);
        const originalName = Buffer.from(file.originalname, 'latin1').toString('utf8');
        const saved = await addAnnouncementFile(announcement.id, originalName, storedPath, file.size);
        savedFiles.push(saved);
      }
    } catch (fileErr) {
      // Veritabanına kaydedilemezse diske yazılan dosyaları temizle
      await deleteFilesFromDisk((req.files || []).map((f) => ({ stored_path: path.join('uploads', f.filename) })));
      throw fileErr;
    }

    return res.status(201).json({ announcement: { ...announcement, files: savedFiles } });
  } catch (err) {
    console.error('announcement create error:', err.message);
    return res.status(500).json({ message: 'Sunucu hatası.' });
  }
}

async function list(req, res) {
  const classId = parseInt(req.params.classId, 10);

  try {
    const cls = await getClassById(classId);
    if (!cls) return res.status(404).json({ message: 'Ders bulunamadı.' });

    const owner = await isClassOwner(req.session.userId, classId);
    const enrolled = await isUserEnrolled(classId, req.session.userId);
    if (!owner && !enrolled) {
      return res.status(403).json({ message: 'Bu derse erişim izniniz yok.' });
    }

    const announcements = await getAnnouncementsByClass(classId);
    return res.json({ announcements });
  } catch (err) {
    console.error('announcement list error:', err.message);
    return res.status(500).json({ message: 'Sunucu hatası.' });
  }
}

async function edit(req, res) {
  const classId = parseInt(req.params.classId, 10);
  const announcementId = parseInt(req.params.id, 10);
  const { title, body_html } = req.body;

  if (!title || !body_html) {
    if (req.files?.length) await deleteFilesFromDisk(req.files.map((f) => ({ stored_path: path.join('uploads', f.filename) })));
    return res.status(400).json({ message: 'Başlık ve içerik zorunludur.' });
  }

  try {
    const cls = await getClassById(classId);
    if (!cls) {
      if (req.files?.length) await deleteFilesFromDisk(req.files.map((f) => ({ stored_path: path.join('uploads', f.filename) })));
      return res.status(404).json({ message: 'Ders bulunamadı.' });
    }

    const owner = await isClassOwner(req.session.userId, classId);
    if (!owner) {
      if (req.files?.length) await deleteFilesFromDisk(req.files.map((f) => ({ stored_path: path.join('uploads', f.filename) })));
      return res.status(403).json({ message: 'Sadece dersin öğretmeni duyuru düzenleyebilir.' });
    }

    const existing = await getAnnouncementById(announcementId);
    if (!existing || existing.class_id !== classId) {
      if (req.files?.length) await deleteFilesFromDisk(req.files.map((f) => ({ stored_path: path.join('uploads', f.filename) })));
      return res.status(404).json({ message: 'Duyuru bulunamadı.' });
    }

    const clean = sanitize(body_html);
    const updated = await updateAnnouncement(announcementId, title, clean);

    for (const file of req.files || []) {
      const storedPath   = path.join('uploads', file.filename);
      const originalName = Buffer.from(file.originalname, 'latin1').toString('utf8');
      await addAnnouncementFile(announcementId, originalName, storedPath, file.size);
    }

    return res.json({ announcement: updated });
  } catch (err) {
    console.error('announcement edit error:', err.message);
    return res.status(500).json({ message: 'Sunucu hatası.' });
  }
}

async function remove(req, res) {
  const classId = parseInt(req.params.classId, 10);
  const announcementId = parseInt(req.params.id, 10);

  try {
    const cls = await getClassById(classId);
    if (!cls) return res.status(404).json({ message: 'Ders bulunamadı.' });

    const owner = await isClassOwner(req.session.userId, classId);
    if (!owner) return res.status(403).json({ message: 'Sadece dersin öğretmeni duyuru silebilir.' });

    const existing = await getAnnouncementById(announcementId);
    if (!existing || existing.class_id !== classId) {
      return res.status(404).json({ message: 'Duyuru bulunamadı.' });
    }

    // Önce disk temizliği, sonra DB silme (cascade ile announcement_files satırları silinir)
    const files = await getFilesByAnnouncement(announcementId);
    await deleteFilesFromDisk(files);
    await deleteAnnouncement(announcementId);

    return res.status(204).send();
  } catch (err) {
    console.error('announcement remove error:', err.message);
    return res.status(500).json({ message: 'Sunucu hatası.' });
  }
}

async function removeFile(req, res) {
  const classId = parseInt(req.params.classId, 10);
  const fileId  = parseInt(req.params.fileId,  10);

  try {
    const owner = await isClassOwner(req.session.userId, classId);
    if (!owner) return res.status(403).json({ message: 'Sadece dersin öğretmeni dosya silebilir.' });

    const file = await getFileById(fileId);
    if (!file || file.class_id !== classId) {
      return res.status(404).json({ message: 'Dosya bulunamadı.' });
    }

    const abs = path.join(__dirname, '..', '..', file.stored_path);
    try { await fs.promises.unlink(abs); } catch { /* disk hatası yok sayılır */ }

    await deleteAnnouncementFile(fileId);
    return res.status(204).send();
  } catch (err) {
    console.error('removeFile error:', err.message);
    return res.status(500).json({ message: 'Sunucu hatası.' });
  }
}

module.exports = { create, list, edit, remove, removeFile };