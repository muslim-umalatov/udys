const { Router } = require('express');
const {
  listByClass, getOne, create, update, remove,
  submit, cancelSubmission,
  downloadAssignmentFile, downloadSubmissionFile,
  listMine,
} = require('../controllers/assignments.controller');
const { requireAuth } = require('../middleware/auth');
const { requireRole } = require('../middleware/roles');
const upload = require('../middleware/upload');

const router = Router();

// Sınıf kapsamlı rotalar
router.get('/classes/:classId/assignments',          requireAuth, listByClass);
router.post('/classes/:classId/assignments',         requireAuth, requireRole('teacher'), upload.array('files', 10), create);
router.put('/classes/:classId/assignments/:id',      requireAuth, requireRole('teacher'), upload.array('files', 10), update);
router.delete('/classes/:classId/assignments/:id',   requireAuth, requireRole('teacher'), remove);

// /assignments/mine ve /assignments/files/:id — :id'den ÖNCE tanımlanmalı
router.get('/assignments/mine',                      requireAuth, listMine);
router.get('/assignments/files/:id/download',        requireAuth, downloadAssignmentFile);
router.get('/assignments/:id',                       requireAuth, getOne);
router.post('/assignments/:id/submission',           requireAuth, upload.array('files', 10), submit);
router.delete('/assignments/:id/submission',         requireAuth, cancelSubmission);

// Teslimat dosyası indirme
router.get('/submissions/files/:id/download',        requireAuth, downloadSubmissionFile);

module.exports = router;
