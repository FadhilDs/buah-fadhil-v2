// routes/auth.js
const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { body, validationResult } = require('express-validator');
const db = require('../db');

// ==== REGISTER ====
router.get('/register', (req, res) => {
  if (req.session.user) return res.redirect('/');
  res.render('register', { old: {} });
});

router.post(
  '/register',
  [
    body('name').trim().isLength({ min: 3 }).withMessage('Nama minimal 3 karakter.'),
    body('email').trim().isEmail().withMessage('Format email tidak valid.'),
    body('password').isLength({ min: 6 }).withMessage('Password minimal 6 karakter.'),
  ],
  (req, res) => {
    const errors = validationResult(req);
    const { name, email, password } = req.body;

    if (!errors.isEmpty()) {
      req.flash('error', errors.array().map((e) => e.msg).join(' '));
      return res.render('register', { old: { name, email } });
    }

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      req.flash('error', 'Email sudah terdaftar. Silakan login.');
      return res.render('register', { old: { name, email } });
    }

    const hash = bcrypt.hashSync(password, 10);
    db.prepare('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)')
      .run(name, email, hash, 'user');

    req.flash('success', 'Registrasi berhasil! Silakan login.');
    res.redirect('/login');
  }
);

// ==== LOGIN ====
router.get('/login', (req, res) => {
  if (req.session.user) return res.redirect('/');
  res.render('login', { old: {} });
});

router.post('/login', (req, res) => {
  const { email, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);

  if (!user || !bcrypt.compareSync(password, user.password)) {
    req.flash('error', 'Email atau password salah.');
    return res.render('login', { old: { email } });
  }

  req.session.user = { id: user.id, name: user.name, email: user.email, role: user.role };
  req.flash('success', `Selamat datang kembali, ${user.name}!`);
  res.redirect(user.role === 'admin' ? '/admin/dashboard' : '/');
});

// ==== LOGOUT ====
router.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.redirect('/login');
  });
});

module.exports = router;
