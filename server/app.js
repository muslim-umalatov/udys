const express = require('express');
const path = require('path');
const session = require('express-session');
const pgSession = require('connect-pg-simple')(session);
const pool = require('./db/pool');
const authRoutes = require('./routes/auth.routes');
const classesRoutes = require('./routes/classes.routes');
const announcementsRoutes = require('./routes/announcements.routes');
const filesRoutes = require('./routes/files.routes');
const assignmentsRoutes = require('./routes/assignments.routes');

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Oturum yönetimi — session tablosu otomatik oluşturulur
app.use(session({
  store: new pgSession({ pool, createTableIfMissing: true }),
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: false,
  },
}));

app.use('/api/auth', authRoutes);
app.use('/api/classes', classesRoutes);
app.use('/api/classes/:classId/announcements', announcementsRoutes);
app.use('/api/files', filesRoutes);
app.use('/api', assignmentsRoutes);

app.use(express.static(path.join(__dirname, '..', 'public')));

// Veritabanı bağlantısını kontrol eden sağlık endpoint'i
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', db: 'connected' });
  } catch (err) {
    res.status(503).json({ status: 'error', db: 'disconnected', message: err.message });
  }
});

// Multer hata yönetimi
app.use((err, req, res, next) => {
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ message: 'Dosya boyutu 10 MB sınırını aşıyor.' });
  }
  if (err.code === 'LIMIT_FILE_COUNT') {
    return res.status(400).json({ message: 'En fazla 10 dosya yüklenebilir.' });
  }
  console.error('Unhandled error:', err.message);
  return res.status(500).json({ message: 'Sunucu hatası.' });
});

module.exports = app;