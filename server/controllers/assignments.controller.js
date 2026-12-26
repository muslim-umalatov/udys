const fs = require('fs');
const path = require('path');
const sanitizeHtml = require('sanitize-html');
const {
  createAssignment, addAssignmentFile,
  getAssignmentsByClass, getAssignmentById,
  updateAssignment, deleteAssignment,
  getAssignmentFileById,
  upsertSubmission, addSubmissionFile,
  getSubmissionForStudent, getSubmissionsByAssignment,
  deleteSubmission, getSubmissionFileById,
  getAssignmentsForUser, getAllStoredPathsByAssignment,
} = require('../models/assignment.model');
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

// Multer tarafından yüklenen ham dosyaları stored_path formatına dönüştürür
function uploadedToPaths(files) {
  return (files || []).map((f) => ({ stored_path: path.join('uploads', f.filename) }));
}

async function listByClass(req, res) {
  const classId = parseInt(req.params.classId, 10);
  try {
    const cls = await getClassById(classId);
    if (!cls) return res.status(404).json({ message: 'Ders bulunamadı.' });

    const owner = await isClassOwner(req.session.userId, classId);
    const enrolled = await isUserEnrolled(classId, req.session.userId);
    if (!owner && !enrolled) {
      return res.status(403).json({ message: 'Bu derse erişim izniniz yok.' });
    }

    const assignments = await getAssignmentsByClass(classId);
    return res.json({ assignments });
  } catch (err) {
    console.error('listByClass error:', err.message);
    return res.status(500).json({ message: 'Sunucu hatası.' });
  }
}

async function getOne(req, res) {
  const id = parseInt(req.params.id, 10);
  try {
    const assignment = await getAssignmentById(id);
    if (!assignment) return res.status(404).json({ message: 'Ödev bulunamadı.' });

    const owner = await isClassOwner(req.session.userId, assignment.class_id);
    const enrolled = await isUserEnrolled(assignment.class_id, req.session.userId);
    if (!owner && !enrolled) {
      return res.status(403).json({ message: 'Bu ödeve erişim izniniz yok.' });
    }

    // Öğretmene tüm teslimler, öğrenciye sadece kendi teslimi
    const [submission, submissions] = await Promise.all([
      owner ? null : getSubmissionForStudent(id, req.session.userId),
      owner ? getSubmissionsByAssignment(id) : null,
    ]);

    return res.json({ assignment, submission, submissions });
  } catch (err) {
    console.error('getOne error:', err.message);
    return res.status(500).json({ message: 'Sunucu hatası.' });
  }
}

async function create(req, res) {
  const classId = parseInt(req.params.classId, 10);
  const { title, body_html, due_date } = req.body;

  if (!title) {
    await deleteFilesFromDisk(uploadedToPaths(req.files));
    return res.status(400).json({ message: 'Başlık zorunludur.' });
  }

  try {
    const cls = await getClassById(classId);
    if (!cls) {
      await deleteFilesFromDisk(uploadedToPaths(req.files));
      return res.status(404).json({ message: 'Ders bulunamadı.' });
    }

    const owner = await isClassOwner(req.session.userId, classId);
    if (!owner) {
      await deleteFilesFromDisk(uploadedToPaths(req.files));
      return res.status(403).json({ message: 'Sadece dersin öğretmeni ödev oluşturabilir.' });
    }

    const clean = sanitize(body_html || '');
    const assignment = await createAssignment(classId, req.session.userId, title, clean, due_date || null);

    const savedFiles = [];
    try {
      for (const file of req.files || []) {
        const storedPath = path.join('uploads', file.filename);
        const originalName = Buffer.from(file.originalname, 'latin1').toString('utf8');
        const saved = await addAssignmentFile(assignment.id, originalName, storedPath, file.size);
        savedFiles.push(saved);
      }
    } catch (fileErr) {
      await deleteFilesFromDisk(uploadedToPaths(req.files));
      throw fileErr;
    }

    return res.status(201).json({ assignment: { ...assignment, files: savedFiles } });
  } catch (err) {
    console.error('create assignment error:', err.message);
    return res.status(500).json({ message: 'Sunucu hatası.' });
  }
}

async function update(req, res) {
  const classId = parseInt(req.params.classId, 10);
  const id = parseInt(req.params.id, 10);
  const { title, body_html, due_date } = req.body;

  if (!title) {
    await deleteFilesFromDisk(uploadedToPaths(req.files));
    return res.status(400).json({ message: 'Başlık zorunludur.' });
  }

  try {
    const cls = await getClassById(classId);
    if (!cls) {
      await deleteFilesFromDisk(uploadedToPaths(req.files));
      return res.status(404).json({ message: 'Ders bulunamadı.' });
    }

    const owner = await isClassOwner(req.session.userId, classId);
    if (!owner) {
      await deleteFilesFromDisk(uploadedToPaths(req.files));
      return res.status(403).json({ message: 'Sadece dersin öğretmeni ödev düzenleyebilir.' });
    }

    const existing = await getAssignmentById(id);
    if (!existing || existing.class_id !== classId) {
      await deleteFilesFromDisk(uploadedToPaths(req.files));
      return res.status(404).json({ message: 'Ödev bulunamadı.' });
    }

    const clean = sanitize(body_html || '');
    const updated = await updateAssignment(id, title, clean, due_date || null);

    for (const file of req.files || []) {
      const storedPath = path.join('uploads', file.filename);
      const originalName = Buffer.from(file.originalname, 'latin1').toString('utf8');
      await addAssignmentFile(id, originalName, storedPath, file.size);
    }

    return res.json({ assignment: updated });
  } catch (err) {
    console.error('update assignment error:', err.message);
    return res.status(500).json({ message: 'Sunucu hatası.' });
  }
}

async function remove(req, res) {
  const classId = parseInt(req.params.classId, 10);
  const id = parseInt(req.params.id, 10);

  try {
    const cls = await getClassById(classId);
    if (!cls) return res.status(404).json({ message: 'Ders bulunamadı.' });

    const owner = await isClassOwner(req.session.userId, classId);
    if (!owner) return res.status(403).json({ message: 'Sadece dersin öğretmeni ödev silebilir.' });

    const existing = await getAssignmentById(id);
    if (!existing || existing.class_id !== classId) {
      return res.status(404).json({ message: 'Ödev bulunamadı.' });
    }

    // Önce disk temizliği (ödev dosyaları + tüm teslim dosyaları), sonra DB silme
    const allFiles = await getAllStoredPathsByAssignment(id);
    await deleteFilesFromDisk(allFiles);
    await deleteAssignment(id);

    return res.status(204).send();
  } catch (err) {
    console.error('remove assignment error:', err.message);
    return res.status(500).json({ message: 'Sunucu hatası.' });
  }
}

async function submit(req, res) {
  const assignmentId = parseInt(req.params.id, 10);

  // Öğretmen teslim edemez
  if (req.session.userRole === 'teacher') {
    await deleteFilesFromDisk(uploadedToPaths(req.files));
    return res.status(403).json({ message: 'Öğretmenler ödev teslim edemez.' });
  }

  try {
    const assignment = await getAssignmentById(assignmentId);
    if (!assignment) {
      await deleteFilesFromDisk(uploadedToPaths(req.files));
      return res.status(404).json({ message: 'Ödev bulunamadı.' });
    }

    const enrolled = await isUserEnrolled(assignment.class_id, req.session.userId);
    if (!enrolled) {
      await deleteFilesFromDisk(uploadedToPaths(req.files));
      return res.status(403).json({ message: 'Bu derse kayıtlı değilsiniz.' });
    }

    const submission = await upsertSubmission(assignmentId, req.session.userId);

    const savedFiles = [];
    try {
      for (const file of req.files || []) {
        const storedPath = path.join('uploads', file.filename);
        const originalName = Buffer.from(file.originalname, 'latin1').toString('utf8');
        const saved = await addSubmissionFile(submission.id, originalName, storedPath, file.size);
        savedFiles.push(saved);
      }
    } catch (fileErr) {
      await deleteFilesFromDisk(uploadedToPaths(req.files));
      throw fileErr;
    }

    return res.status(201).json({ submission: { ...submission, files: savedFiles } });
  } catch (err) {
    console.error('submit error:', err.message);
    return res.status(500).json({ message: 'Sunucu hatası.' });
  }
}

async function cancelSubmission(req, res) {
  const assignmentId = parseInt(req.params.id, 10);

  try {
    const assignment = await getAssignmentById(assignmentId);
    if (!assignment) return res.status(404).json({ message: 'Ödev bulunamadı.' });

    const enrolled = await isUserEnrolled(assignment.class_id, req.session.userId);
    if (!enrolled) return res.status(403).json({ message: 'Bu derse kayıtlı değilsiniz.' });

    const filePaths = await deleteSubmission(assignmentId, req.session.userId);
    await deleteFilesFromDisk(filePaths);

    return res.status(204).send();
  } catch (err) {
    console.error('cancelSubmission error:', err.message);
    return res.status(500).json({ message: 'Sunucu hatası.' });
  }
}

async function downloadAssignmentFile(req, res) {
  const fileId = parseInt(req.params.id, 10);

  try {
    const file = await getAssignmentFileById(fileId);
    if (!file) return res.status(404).json({ message: 'Dosya bulunamadı.' });

    const owner = await isClassOwner(req.session.userId, file.class_id);
    const enrolled = await isUserEnrolled(file.class_id, req.session.userId);
    if (!owner && !enrolled) {
      return res.status(403).json({ message: 'Bu dosyaya erişim izniniz yok.' });
    }

    const absolutePath = path.join(__dirname, '..', '..', file.stored_path);
    if (!fs.existsSync(absolutePath)) {
      return res.status(404).json({ message: 'Dosya diskde bulunamadı.' });
    }

    return res.download(absolutePath, file.original_name);
  } catch (err) {
    console.error('downloadAssignmentFile error:', err.message);
    return res.status(500).json({ message: 'Sunucu hatası.' });
  }
}

async function downloadSubmissionFile(req, res) {
  const fileId = parseInt(req.params.id, 10);

  try {
    const file = await getSubmissionFileById(fileId);
    if (!file) return res.status(404).json({ message: 'Dosya bulunamadı.' });

    const userId = req.session.userId;
    const isAuthor = file.student_id === userId;
    const isTeacher = await isClassOwner(userId, file.class_id);

    // Sadece teslimi yapan öğrenci veya dersin öğretmeni indirebilir
    if (!isAuthor && !isTeacher) {
      return res.status(403).json({ message: 'Bu dosyaya erişim izniniz yok.' });
    }

    const absolutePath = path.join(__dirname, '..', '..', file.stored_path);
    if (!fs.existsSync(absolutePath)) {
      return res.status(404).json({ message: 'Dosya diskde bulunamadı.' });
    }

    return res.download(absolutePath, file.original_name);
  } catch (err) {
    console.error('downloadSubmissionFile error:', err.message);
    return res.status(500).json({ message: 'Sunucu hatası.' });
  }
}

async function listMine(req, res) {
  try {
    const assignments = await getAssignmentsForUser(req.session.userId);
    return res.json({ assignments });
  } catch (err) {
    console.error('listMine error:', err.message);
    return res.status(500).json({ message: 'Sunucu hatası.' });
  }
}

module.exports = {
  listByClass, getOne, create, update, remove,
  submit, cancelSubmission,
  downloadAssignmentFile, downloadSubmissionFile,
  listMine,
};
