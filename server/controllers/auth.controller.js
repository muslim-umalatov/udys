const bcrypt = require('bcrypt');
const { createUser, findUserByEmail, findUserById } = require('../models/user.model');

const SALT_ROUNDS = 12;

// E-posta formatı kontrolü
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function register(req, res) {
  const {
    email, password, first_name, last_name, role,
    school_number, faculty, department, grade, birth_date, phone,
  } = req.body;

  if (!email || !password || !first_name || !last_name || !role) {
    return res.status(400).json({ message: 'E-posta, şifre, ad, soyad ve rol zorunludur.' });
  }
  if (!isValidEmail(email)) {
    return res.status(400).json({ message: 'Geçersiz e-posta formatı.' });
  }
  if (password.length < 8) {
    return res.status(400).json({ message: 'Şifre en az 8 karakter olmalıdır.' });
  }
  if (!['teacher', 'student'].includes(role)) {
    return res.status(400).json({ message: 'Geçersiz rol. "öğretmen" veya "öğrenci" olmalıdır.' });
  }

  try {
    const existing = await findUserByEmail(email);
    if (existing) {
      return res.status(409).json({ message: 'Bu e-posta zaten kullanılıyor.' });
    }

    const password_hash = await bcrypt.hash(password, SALT_ROUNDS);
    const user = await createUser({
      school_number: school_number || null,
      faculty: faculty || null,
      department: department || null,
      grade: grade || null,
      first_name,
      last_name,
      birth_date: birth_date || null,
      phone: phone || null,
      email,
      password_hash,
      role,
    });

    req.session.userId = user.id;
    req.session.userRole = user.role;

    return res.status(201).json({ user });
  } catch (err) {
    console.error('register error:', err.message);
    return res.status(500).json({ message: 'Sunucu hatası.' });
  }
}

async function login(req, res) {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email ve şifre zorunludur.' });
  }

  try {
    const userWithHash = await findUserByEmail(email);
    if (!userWithHash) {
      return res.status(401).json({ message: 'E-posta veya şifre hatalı.' });
    }

    const match = await bcrypt.compare(password, userWithHash.password_hash);
    if (!match) {
      return res.status(401).json({ message: 'E-posta veya şifre hatalı.' });
    }

    req.session.userId = userWithHash.id;
    req.session.userRole = userWithHash.role;

    const { password_hash, ...user } = userWithHash;
    return res.json({ user });
  } catch (err) {
    console.error('login error:', err.message);
    return res.status(500).json({ message: 'Sunucu hatası.' });
  }
}

async function logout(req, res) {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ message: 'Çıkış yapılamadı.' });
    }
    res.clearCookie('connect.sid');
    return res.json({ message: 'Çıkış yapıldı.' });
  });
}

async function me(req, res) {
  const userId = req.session?.userId;
  if (!userId) {
    return res.status(401).json({ message: 'Oturum açılmamış.' });
  }

  try {
    const user = await findUserById(userId);
    if (!user) {
      return res.status(401).json({ message: 'Kullanıcı bulunamadı.' });
    }
    return res.json({ user });
  } catch (err) {
    console.error('me error:', err.message);
    return res.status(500).json({ message: 'Sunucu hatası.' });
  }
}

module.exports = { register, login, logout, me };