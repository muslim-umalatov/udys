const { Router } = require('express');
const { createClass, listMyClasses, joinClass, getClass, updateClass, deleteClass } = require('../controllers/classes.controller');
const { requireAuth } = require('../middleware/auth');
const { requireRole } = require('../middleware/roles');

const router = Router();

router.post('/',     requireAuth, requireRole('teacher'), createClass);
router.get('/',      requireAuth, listMyClasses);
router.post('/join', requireAuth, joinClass);

// :id маршруты — после /join чтобы не было конфликта
router.get('/:id',    requireAuth, getClass);
router.patch('/:id',  requireAuth, requireRole('teacher'), updateClass);
router.delete('/:id', requireAuth, deleteClass);

module.exports = router;