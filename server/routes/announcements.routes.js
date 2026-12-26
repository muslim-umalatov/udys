const { Router } = require('express');
const { create, list, edit, remove, removeFile } = require('../controllers/announcements.controller');
const { requireAuth } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = Router({ mergeParams: true });

router.post('/', requireAuth, upload.array('files', 10), create);
router.get('/', requireAuth, list);
router.put('/:id', requireAuth, upload.array('files', 10), edit);
router.delete('/:id',                requireAuth, remove);
router.delete('/:annId/files/:fileId', requireAuth, removeFile);

module.exports = router;