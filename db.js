// db.js — Inisialisasi database SQLite (pakai modul bawaan node:sqlite)
const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, 'db_data', 'buahfadhil.db');
const db = new DatabaseSync(dbPath);

// ==== SCHEMA ====
db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user', -- 'admin' atau 'user'
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  price INTEGER NOT NULL,
  stock INTEGER NOT NULL DEFAULT 0,
  unit TEXT NOT NULL DEFAULT 'kg',
  image TEXT,
  description TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  total INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'menunggu', -- menunggu, diproses, dikirim, selesai, dibatalkan
  address TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  product_name TEXT NOT NULL,
  price INTEGER NOT NULL,
  qty INTEGER NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id),
  FOREIGN KEY (product_id) REFERENCES products(id)
);
`);

// ==== SEED DATA (hanya jika kosong) ====
const userCount = db.prepare('SELECT COUNT(*) as c FROM users').get().c;
if (userCount === 0) {
  const hashAdmin = bcrypt.hashSync('admin123', 10);
  const hashUser = bcrypt.hashSync('user123', 10);
  db.prepare('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)')
    .run('Admin Buah Fadhil', 'admin@buahfadhil.com', hashAdmin, 'admin');
  db.prepare('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)')
    .run('Pembeli Contoh', 'user@buahfadhil.com', hashUser, 'user');
  console.log('Seed users dibuat: admin@buahfadhil.com / admin123, user@buahfadhil.com / user123');
}

const productCount = db.prepare('SELECT COUNT(*) as c FROM products').get().c;
if (productCount === 0) {
  const produk = [
    ['Apel Fuji', 'Buah Impor', 35000, 50, 'kg', 'apel.jpg', 'Apel fuji segar, manis, dan renyah. Langsung dari kebun pilihan.'],
    ['Jeruk Medan', 'Buah Lokal', 25000, 80, 'kg', 'jeruk.jpg', 'Jeruk medan asli, rasa manis segar, kaya vitamin C.'],
    ['Anggur Merah', 'Buah Impor', 55000, 30, 'kg', 'anggur.jpg', 'Anggur merah tanpa biji, manis dan juicy.'],
    ['Mangga Harum Manis', 'Buah Lokal', 30000, 40, 'kg', 'mangga.jpg', 'Mangga harum manis matang pohon, wangi dan legit.'],
    ['Semangka Merah', 'Buah Lokal', 15000, 25, 'kg', 'semangka.jpg', 'Semangka merah segar, cocok untuk cuaca panas.'],
    ['Pisang Cavendish', 'Buah Lokal', 18000, 60, 'kg', 'pisang.jpg', 'Pisang cavendish premium, manis dan lembut.'],
    ['Alpukat Mentega', 'Buah Lokal', 32000, 35, 'kg', 'alpukat.jpg', 'Alpukat mentega, daging tebal dan lembut, cocok untuk jus.'],
    ['Strawberry', 'Buah Impor', 45000, 20, 'kg', 'strawberry.jpg', 'Strawberry segar import, asam manis menyegarkan.'],
  ];
  const stmt = db.prepare('INSERT INTO products (name, category, price, stock, unit, image, description) VALUES (?, ?, ?, ?, ?, ?, ?)');
  for (const p of produk) stmt.run(...p);
  console.log('Seed produk berhasil dibuat.');
}

module.exports = db;
