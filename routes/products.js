// routes/products.js
const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { body, validationResult } = require('express-validator');
const db = require('../db');
const { requireAdmin } = require('../middleware/auth');

// upload gambar produk
const uploadDir = path.join(__dirname, '..', 'public', 'img');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname.replace(/\s+/g, '_')),
});
const upload = multer({ storage });

// ==== KATALOG (PUBLIC) ====
router.get('/', (req, res) => {
  const q = (req.query.q || '').trim();
  const category = (req.query.category || '').trim();
  let sql = 'SELECT * FROM products WHERE 1=1';
  const params = [];
  if (q) {
    sql += ' AND name LIKE ?';
    params.push(`%${q}%`);
  }
  if (category) {
    sql += ' AND category = ?';
    params.push(category);
  }
  sql += ' ORDER BY created_at DESC';
  const products = db.prepare(sql).all(...params);
  const categories = db.prepare('SELECT DISTINCT category FROM products').all();
  res.render('index', { products, categories, q, category });
});

router.get('/product/:id', (req, res) => {
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!product) {
    req.flash('error', 'Produk tidak ditemukan.');
    return res.redirect('/');
  }
  res.render('product-detail', { product });
});

// ==== ADMIN: CRUD PRODUK ====
router.get('/admin/products', requireAdmin, (req, res) => {
  const products = db.prepare('SELECT * FROM products ORDER BY created_at DESC').all();
  res.render('admin/products', { products });
});

router.get('/admin/products/new', requireAdmin, (req, res) => {
  res.render('admin/product-form', { product: {}, mode: 'create' });
});

router.post(
  '/admin/products',
  requireAdmin,
  upload.single('image'),
  [
    body('name').trim().notEmpty().withMessage('Nama produk wajib diisi.'),
    body('price').isInt({ min: 0 }).withMessage('Harga tidak valid.'),
    body('stock').isInt({ min: 0 }).withMessage('Stok tidak valid.'),
  ],
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      req.flash('error', errors.array().map((e) => e.msg).join(' '));
      return res.render('admin/product-form', { product: req.body, mode: 'create' });
    }
    const { name, category, price, stock, unit, description } = req.body;
    const image = req.file ? req.file.filename : null;
    db.prepare(
      'INSERT INTO products (name, category, price, stock, unit, image, description) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(name, category, price, stock, unit || 'kg', image, description);
    req.flash('success', 'Produk berhasil ditambahkan.');
    res.redirect('/admin/products');
  }
);

router.get('/admin/products/:id/edit', requireAdmin, (req, res) => {
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!product) {
    req.flash('error', 'Produk tidak ditemukan.');
    return res.redirect('/admin/products');
  }
  res.render('admin/product-form', { product, mode: 'edit' });
});

router.post('/admin/products/:id', requireAdmin, upload.single('image'), (req, res) => {
  const { name, category, price, stock, unit, description } = req.body;
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!existing) {
    req.flash('error', 'Produk tidak ditemukan.');
    return res.redirect('/admin/products');
  }
  const image = req.file ? req.file.filename : existing.image;
  db.prepare(
    'UPDATE products SET name=?, category=?, price=?, stock=?, unit=?, image=?, description=? WHERE id=?'
  ).run(name, category, price, stock, unit || 'kg', image, description, req.params.id);
  req.flash('success', 'Produk berhasil diperbarui.');
  res.redirect('/admin/products');
});

router.post('/admin/products/:id/delete', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
  req.flash('success', 'Produk berhasil dihapus.');
  res.redirect('/admin/products');
});

module.exports = router;
