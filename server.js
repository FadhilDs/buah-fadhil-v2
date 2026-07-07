// server.js — Entry point aplikasi Buah Fadhil
require('dotenv').config();
const express = require('express');
const session = require('express-session');
const flash = require('connect-flash');
const path = require('path');
const expressLayouts = require('express-ejs-layouts');

const { attachUser, requireAdmin } = require('./middleware/auth');
const db = require('./db'); // inisialisasi db + seed data

const app = express();
const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(expressLayouts);
app.set('layout', 'layout');

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.use(
  session({
    secret: process.env.SESSION_SECRET || 'buahfadhil-secret-key-ganti-ini',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60 * 24 }, // 1 hari
  })
);
app.use(flash());
app.use(attachUser);

// routes
app.use('/', require('./routes/auth'));
app.use('/', require('./routes/products'));
app.use('/', require('./routes/orders'));

app.get('/admin/dashboard', requireAdmin, (req, res) => {
  const totalProduk = db.prepare('SELECT COUNT(*) as c FROM products').get().c;
  const totalUser = db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'user'").get().c;
  const totalOrder = db.prepare('SELECT COUNT(*) as c FROM orders').get().c;
  const totalPendapatan = db.prepare("SELECT COALESCE(SUM(total),0) as t FROM orders WHERE status != 'dibatalkan'").get().t;
  const pesananTerbaru = db
    .prepare(
      `SELECT orders.*, users.name as customer_name FROM orders
       JOIN users ON orders.user_id = users.id
       ORDER BY orders.created_at DESC LIMIT 5`
    )
    .all();
  res.render('admin/dashboard', { totalProduk, totalUser, totalOrder, totalPendapatan, pesananTerbaru });
});

// 404
app.use((req, res) => {
  res.status(404).render('404');
});

app.listen(PORT, () => {
  console.log(`🍎 Buah Fadhil berjalan di http://localhost:${PORT}`);
});
