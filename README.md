# 🍉 Buah Fadhil — Toko Buah Segar Online

Aplikasi web e-commerce sederhana untuk penjualan buah, dibuat untuk memenuhi tugas UAS **Pemrograman Web 2**.

## ✨ Fitur

**Untuk Pengunjung / Customer:**
- Registrasi & Login (autentikasi dengan password ter-hash / bcrypt)
- Lihat katalog buah + cari & filter kategori
- Lihat detail produk
- Keranjang belanja (tambah, ubah qty, hapus)
- Checkout & buat pesanan
- Lihat riwayat pesanan & status pesanan

**Untuk Admin:**
- Dashboard (statistik produk, pelanggan, pesanan, pendapatan)
- CRUD produk (tambah, edit, hapus, upload gambar)
- Kelola semua pesanan & ubah status (menunggu → diproses → dikirim → selesai)

## 🛠️ Tech Stack

- **Backend:** Node.js + Express.js
- **Database:** SQLite (modul bawaan `node:sqlite`, tanpa perlu install driver native)
- **Template Engine:** EJS + express-ejs-layouts
- **Autentikasi:** express-session + bcryptjs (password hashing)
- **Validasi Input:** express-validator
- **Upload File:** multer

## 📁 Struktur Folder

```
buah-fadhil/
├── server.js              # Entry point aplikasi
├── db.js                  # Koneksi & skema database + seed data
├── middleware/
│   └── auth.js            # Middleware requireLogin, requireAdmin
├── routes/
│   ├── auth.js            # Register, login, logout
│   ├── products.js        # Katalog publik + CRUD produk admin
│   └── orders.js          # Keranjang, checkout, riwayat, kelola pesanan
├── views/                 # Template EJS
│   ├── layout.ejs
│   ├── index.ejs, login.ejs, register.ejs, cart.ejs, orders.ejs, ...
│   └── admin/              # Halaman khusus admin
├── public/css/style.css   # Styling (tema hijau/oranye buah)
└── db_data/               # File database SQLite (auto-generated)
```

## 🚀 Cara Menjalankan di Lokal

```bash
npm install
cp .env.example .env
npm start
```

Lalu buka `http://localhost:3000`

**Akun demo (otomatis dibuat saat pertama kali run):**
- Admin: `admin@buahfadhil.com` / `admin123`
- User: `user@buahfadhil.com` / `user123`

## 🗄️ Skema Database (ERD ringkas)

```
users (id, name, email, password, role, created_at)
products (id, name, category, price, stock, unit, image, description, created_at)
orders (id, user_id → users.id, total, status, address, created_at)
order_items (id, order_id → orders.id, product_id → products.id, product_name, price, qty)
```

## ☁️ Panduan Deploy (Railway / Render — direkomendasikan)

Aplikasi ini menyimpan database sebagai **file SQLite lokal**, jadi butuh platform dengan **persistent storage/volume** seperti **Railway** atau **Render**. (Vercel kurang cocok karena serverless function-nya tidak menyimpan file secara permanen.)

### Deploy ke Railway
1. Push kode ini ke GitHub (lihat langkah di bawah)
2. Buka [railway.app](https://railway.app) → New Project → Deploy from GitHub repo
3. Pilih repo `buah-fadhil`
4. Railway otomatis mendeteksi Node.js dan menjalankan `npm install` + `npm start`
5. Di tab **Variables**, tambahkan:
   - `SESSION_SECRET` = (string acak, misal hasil dari `openssl rand -hex 32`)
6. Tambahkan **Volume** (Settings → Volumes) dan mount ke path `/app/db_data` agar database tidak hilang saat redeploy
7. Setelah deploy selesai, Railway akan memberi URL publik — itu link yang kamu cantumkan di PRD & video

### Deploy ke Render
1. Push ke GitHub
2. Buka [render.com](https://render.com) → New → Web Service → hubungkan repo
3. Build Command: `npm install` — Start Command: `npm start`
4. Tambahkan Environment Variable `SESSION_SECRET`
5. Tambahkan **Persistent Disk** dan mount ke `/opt/render/project/src/db_data`

## 📤 Upload ke GitHub (untuk bonus poin Version Control)

```bash
git init
git add .
git commit -m "Initial commit: Aplikasi Buah Fadhil"
git branch -M main
git remote add origin https://github.com/USERNAME/buah-fadhil.git
git push -u origin main
```

## ⚠️ Catatan Keamanan yang Sudah Diterapkan

- Password di-hash dengan bcrypt (tidak disimpan plain text)
- Validasi input di sisi server (express-validator)
- Session-based auth, cookie httpOnly secara default
- Role-based access control (middleware `requireAdmin` untuk halaman admin)
- Prepared statements SQL untuk mencegah SQL Injection

## 📝 Yang Perlu Kamu Lakukan Sendiri

Sesuai instruksi dosen, kamu **wajib memahami kode ini** dan siap menjelaskan alur logikanya saat presentasi. Baca `server.js` untuk memahami alur request, lalu `routes/` untuk logika tiap fitur, dan `db.js` untuk struktur data.
