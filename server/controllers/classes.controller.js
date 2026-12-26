const fs = require('fs');
const path = require('path');
const {
  createClassWithDetails, getClassesForUser, findClassByJoinCode,
  isUserEnrolled, enrollUser, isClassOwner,
  getClassDetail, getAnnouncementFilesByClass, updateClassDetails, deleteClass: deleteClassModel,
} = require('../models/class.model');

async function createClass(req, res) {
  const { subject_name, course_code, faculty, department, grade, banner_image, join_code, schedule, exams, evaluations } = req.body;

  if (!subject_name || !course_code || !faculty || !department || !grade || !join_code) {
    return res.status(400).json({ message: 'Ders adı, ders kodu, fakülte, bölüm, sınıf ve katılım kodu zorunludur.' });
  }
  if (typeof join_code !== 'string' || join_code.length !== 8) {
    return res.status(400).json({ message: 'Katılım kodu tam 8 karakter olmalıdır.' });
  }
  if (evaluations && evaluations.length > 0) {
    const total = evaluations.reduce((sum, ev) => sum + (ev.percentage || 0), 0);
    if (total > 100) {
      return res.status(400).json({ message: `Değerlendirme yüzdelerinin toplamı 100'ü geçemez (şu an: ${total}).` });
    }
  }

  try {
    const newClass = await createClassWithDetails({
      teacher_id: req.session.userId,
      subject_name,
      course_code,
      faculty,
      department,
      grade,
      join_code,
      banner_image: banner_image || null,
      schedule: schedule || [],
      exams: exams || [],
      evaluations: evaluations || [],
    });

    return res.status(201).json({ class: newClass });
  } catch (err) {
    // PostgreSQL UNIQUE ihlali
    if (err.code === '23505' && err.constraint === 'classes_join_code_key') {
      return res.status(409).json({ message: 'Bu katılım kodu zaten kullanılıyor. Farklı bir kod seçin.' });
    }
    console.error('createClass error:', err.message);
    return res.status(500).json({ message: 'Sunucu hatası.' });
  }
}

async function listMyClasses(req, res) {
  try {
    const classes = await getClassesForUser(req.session.userId);
    return res.json({ classes });
  } catch (err) {
    console.error('listMyClasses error:', err.message);
    return res.status(500).json({ message: 'Sunucu hatası.' });
  }
}

async function joinClass(req, res) {
  const { join_code } = req.body;

  if (!join_code) {
    return res.status(400).json({ message: 'Katılım kodu zorunludur.' });
  }

  try {
    const foundClass = await findClassByJoinCode(join_code);
    if (!foundClass) {
      return res.status(404).json({ message: 'Bu koda sahip bir ders bulunamadı.' });
    }

    if (foundClass.teacher_id === req.session.userId) {
      return res.status(400).json({ message: 'Bu dersin zaten öğretmenisiniz.' });
    }

    const alreadyEnrolled = await isUserEnrolled(foundClass.id, req.session.userId);
    if (alreadyEnrolled) {
      return res.status(409).json({ message: 'Bu derse zaten kayıtlısınız.' });
    }

    await enrollUser(foundClass.id, req.session.userId);
    return res.status(201).json({ class: foundClass });
  } catch (err) {
    console.error('joinClass error:', err.message);
    return res.status(500).json({ message: 'Sunucu hatası.' });
  }
}

async function getClass(req, res) {
  const classId = parseInt(req.params.id, 10);
  if (isNaN(classId)) return res.status(400).json({ message: 'Geçersiz sınıf ID.' });

  try {
    const cls = await getClassDetail(classId);
    if (!cls) return res.status(404).json({ message: 'Sınıf bulunamadı.' });

    const userId = req.session.userId;
    const [owner, enrolled] = await Promise.all([
      isClassOwner(userId, classId),
      isUserEnrolled(classId, userId),
    ]);

    if (!owner && !enrolled) {
      return res.status(403).json({ message: 'Bu sınıfa erişim yetkiniz yok.' });
    }

    return res.json({ class: cls, isOwner: owner });
  } catch (err) {
    console.error('getClass error:', err.message);
    return res.status(500).json({ message: 'Sunucu hatası.' });
  }
}

async function updateClass(req, res) {
  const classId = parseInt(req.params.id, 10);
  if (isNaN(classId)) return res.status(400).json({ message: 'Geçersiz sınıf ID.' });

  const { schedule, exams, evaluations } = req.body;

  if (evaluations && evaluations.length > 0) {
    const total = evaluations.reduce((sum, ev) => sum + (ev.percentage || 0), 0);
    if (total > 100) {
      return res.status(400).json({ message: `Değerlendirme yüzdelerinin toplamı 100'ü geçemez (şu an: ${total}).` });
    }
  }

  try {
    const owner = await isClassOwner(req.session.userId, classId);
    if (!owner) return res.status(403).json({ message: 'Bu sınıfı düzenleme yetkiniz yok.' });

    await updateClassDetails(classId, {
      schedule:    schedule    || [],
      exams:       exams       || [],
      evaluations: evaluations || [],
    });

    return res.json({ message: 'Sınıf güncellendi.' });
  } catch (err) {
    console.error('updateClass error:', err.message);
    return res.status(500).json({ message: 'Sunucu hatası.' });
  }
}

async function deleteClass(req, res) {
  const classId = parseInt(req.params.id, 10);
  if (isNaN(classId)) return res.status(400).json({ message: 'Geçersiz sınıf ID.' });

  try {
    const owner = await isClassOwner(req.session.userId, classId);
    if (!owner) return res.status(403).json({ message: 'Bu sınıfı silme yetkiniz yok.' });

    const files = await getAnnouncementFilesByClass(classId);
    for (const file of files) {
      const abs = path.join(__dirname, '..', '..', file.stored_path);
      try { await fs.promises.unlink(abs); } catch { /* yoksayılır */ }
    }

    await deleteClassModel(classId);
    return res.status(204).send();
  } catch (err) {
    console.error('deleteClass error:', err.message);
    return res.status(500).json({ message: 'Sunucu hatası.' });
  }
}

module.exports = { createClass, listMyClasses, joinClass, getClass, updateClass, deleteClass };