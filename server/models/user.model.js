const pool = require('../db/pool');

async function createUser({ school_number, faculty, department, grade, first_name, last_name, birth_date, phone, email, password_hash, role }) {
  const result = await pool.query(
    `INSERT INTO users
       (school_number, faculty, department, grade, first_name, last_name, birth_date, phone, email, password_hash, role)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     RETURNING id, school_number, faculty, department, grade, first_name, last_name, birth_date, phone, email, role, created_at`,
    [school_number, faculty, department, grade, first_name, last_name, birth_date, phone, email, password_hash, role]
  );
  return result.rows[0];
}

async function findUserByEmail(email) {
  const result = await pool.query(
    'SELECT * FROM users WHERE email = $1',
    [email]
  );
  return result.rows[0] || null;
}

async function findUserById(id) {
  const result = await pool.query(
    'SELECT id, school_number, faculty, department, grade, first_name, last_name, birth_date, phone, email, role, created_at FROM users WHERE id = $1',
    [id]
  );
  return result.rows[0] || null;
}

module.exports = { createUser, findUserByEmail, findUserById };