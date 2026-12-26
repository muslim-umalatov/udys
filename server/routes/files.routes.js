const { Router } = require('express');
const { downloadFile } = require('../controllers/files.controller');
const { requireAuth } = require('../middleware/auth');

const router = Router();

router.get('/:id/download', requireAuth, downloadFile);

module.exports = router;