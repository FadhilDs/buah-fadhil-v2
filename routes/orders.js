// routes/orders.js
const express = require('express');
const router = express.Router();
const db = require('../db');
const { requireLogin, requireAdmin } = require('../middleware/auth');

function getCart(req) {
  if (!req.session.cart) req.session.cart = [];
  return req.session.cart;
}

// ==== CART ====
router.get('/cart', requireLogin, (req, res) => {
  const cart = getCart(req);
  const total = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  res.render('cart', { cart, total });
});

router.post('/cart/add/:id', requireLogin, (req, res) => {
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!product) {
    req.flash('error', 'Produk tidak ditemukan.');
    return res.redirect('/');
  }
  const qty = Math.max(1, parseInt(req.body.qty) || 1);
  const cart = getCart(req);
  const existing = cart.find((i) => i.product_id === product.id);
  if (existing) {
    existing.qty += qty;
  } else {
    cart.push({ product_id: product.id, name: product.name, price: product.price, qty, image: product.image });
  }
  req.flash('success', `${product.name} ditambahkan ke keranjang.`);
  res.redirect('/cart');
});

router.post('/cart/update/:id', requireLogin, (req, res) => {
  const cart = getCart(req);
  const item = cart.find((i) => i.product_id == req.params.id);
  const qty = parseInt(req.body.qty);
  if (item && qty > 0) item.qty = qty;
  res.redirect('/cart');
});

router.post('/cart/remove/:id', requireLogin, (req, res) => {
  req.session.cart = getCart(req).filter((i) => i.product_id != req.params.id);
  res.redirect('/cart');
});

// ==== CHECKOUT ====
router.post('/checkout', requireLogin, (req, res) => {
  const cart = getCart(req);
  if (cart.length === 0) {
    req.flash('error', 'Keranjang masih kosong.');
    return res.redirect('/cart');
  }

  // validasi stok
  for (const item of cart) {
    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(item.product_id);
    if (!product || product.stock < item.qty) {
      req.flash('error', `Stok ${item.name} tidak mencukupi.`);
      return res.redirect('/cart');
    }
  }

  const total = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  const address = req.body.address || '-';

  const insertOrder = db.prepare('INSERT INTO orders (user_id, total, status, address) VALUES (?, ?, ?, ?)');
  const result = insertOrder.run(req.session.user.id, total, 'menunggu', address);
  const orderId = result.lastInsertRowid;

  const insertItem = db.prepare(
    'INSERT INTO order_items (order_id, product_id, product_name, price, qty) VALUES (?, ?, ?, ?, ?)'
  );
  const updateStock = db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?');

  for (const item of cart) {
    insertItem.run(orderId, item.product_id, item.name, item.price, item.qty);
    updateStock.run(item.qty, item.product_id);
  }

  req.session.cart = [];
  req.flash('success', 'Pesanan berhasil dibuat! Terima kasih sudah belanja di Buah Fadhil.');
  res.redirect('/orders/' + orderId);
});

// ==== RIWAYAT PESANAN (USER) ====
router.get('/orders', requireLogin, (req, res) => {
  const orders = db
    .prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC')
    .all(req.session.user.id);
  res.render('orders', { orders });
});

router.get('/orders/:id', requireLogin, (req, res) => {
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
  if (!order || (order.user_id !== req.session.user.id && req.session.user.role !== 'admin')) {
    req.flash('error', 'Pesanan tidak ditemukan.');
    return res.redirect('/orders');
  }
  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);
  res.render('order-detail', { order, items });
});

// ==== ADMIN: KELOLA SEMUA PESANAN ====
router.get('/admin/orders', requireAdmin, (req, res) => {
  const orders = db
    .prepare(
      `SELECT orders.*, users.name as customer_name, users.email as customer_email
       FROM orders JOIN users ON orders.user_id = users.id
       ORDER BY orders.created_at DESC`
    )
    .all();
  res.render('admin/orders', { orders });
});

router.post('/admin/orders/:id/status', requireAdmin, (req, res) => {
  const { status } = req.body;
  db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, req.params.id);
  req.flash('success', 'Status pesanan diperbarui.');
  res.redirect('/admin/orders');
});

module.exports = router;
