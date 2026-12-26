const fs = require('fs');
const path = require('path');
const { getFileById } = require('../models/announcement.model');
const { isClassOwner, isUserEnrolled } = require('../models/class.model');

async function downloadFile(req, res) {
  const fileId = parseInt(req.params.id, 10);

  try {
    const file = await getFileById(fileId);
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
    console.error('downloadFile error:', err.message);
    return res.status(500).json({ message: 'Sunucu hatası.' });
  }
}

module.exports = { downloadFile };