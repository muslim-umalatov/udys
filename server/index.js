require('dotenv').config();
const app = require('./app');
const pool = require('./db/pool');

const PORT = process.env.PORT || 3000;

async function start() {
  try {
    await pool.query('SELECT 1');
    console.log('Veritabanı bağlantısı başarılı.');
  } catch (err) {
    console.error('Veritabanı bağlantısı başarısız:', err.message);
    process.exit(1);
  }

  app.listen(PORT, () => {
    console.log(`Sunucu http://localhost:${PORT} adresinde çalışıyor.`);
  });
}

start();