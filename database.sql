-- ============================================================
--  PasarKu — Database Schema MySQL
--  Marketplace Lokal Indonesia
--  Versi: 2.0
-- ============================================================

CREATE DATABASE IF NOT EXISTS pasarku_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE pasarku_db;

-- ============================================================
-- TABEL: users
-- Menyimpan data semua pengguna (pembeli & penjual)
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name         VARCHAR(100)  NOT NULL,
  email        VARCHAR(150)  NOT NULL UNIQUE,
  phone        VARCHAR(20)   DEFAULT NULL,
  password     VARCHAR(255)  NOT NULL,
  role         ENUM('buyer','seller','admin') DEFAULT 'buyer',
  avatar       VARCHAR(255)  DEFAULT NULL,
  is_verified  TINYINT(1)    DEFAULT 0,
  is_active    TINYINT(1)    DEFAULT 1,
  created_at   TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_email (email),
  INDEX idx_role  (role)
) ENGINE=InnoDB;

-- ============================================================
-- TABEL: user_sessions
-- Token sesi login
-- ============================================================
CREATE TABLE IF NOT EXISTS user_sessions (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id    INT UNSIGNED NOT NULL,
  token      VARCHAR(255) NOT NULL UNIQUE,
  ip_address VARCHAR(45)  DEFAULT NULL,
  user_agent TEXT         DEFAULT NULL,
  expires_at TIMESTAMP    NOT NULL,
  created_at TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_token (token)
) ENGINE=InnoDB;

-- ============================================================
-- TABEL: categories
-- Kategori produk/jasa
-- ============================================================
CREATE TABLE IF NOT EXISTS categories (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug       VARCHAR(50)  NOT NULL UNIQUE,
  name       VARCHAR(100) NOT NULL,
  icon       VARCHAR(10)  DEFAULT NULL,
  sort_order TINYINT      DEFAULT 0,
  is_active  TINYINT(1)   DEFAULT 1
) ENGINE=InnoDB;

-- ============================================================
-- TABEL: shops
-- Toko milik seller
-- ============================================================
CREATE TABLE IF NOT EXISTS shops (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id     INT UNSIGNED NOT NULL UNIQUE,
  name        VARCHAR(150) NOT NULL,
  description TEXT         DEFAULT NULL,
  logo        VARCHAR(255) DEFAULT NULL,
  city        VARCHAR(100) DEFAULT NULL,
  is_active   TINYINT(1)  DEFAULT 1,
  created_at  TIMESTAMP   DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_city (city)
) ENGINE=InnoDB;

-- ============================================================
-- TABEL: products
-- Produk fisik (makanan, minuman, snack)
-- ============================================================
CREATE TABLE IF NOT EXISTS products (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  shop_id        INT UNSIGNED NOT NULL,
  category_id    INT UNSIGNED NOT NULL,
  name           VARCHAR(200) NOT NULL,
  description    TEXT         DEFAULT NULL,
  price          INT UNSIGNED NOT NULL,
  original_price INT UNSIGNED DEFAULT NULL,
  discount       TINYINT      DEFAULT 0,
  emoji          VARCHAR(10)  DEFAULT NULL,
  badge          ENUM('hot','new','sale') DEFAULT NULL,
  stock          INT          DEFAULT 0,
  is_active      TINYINT(1)  DEFAULT 1,
  created_at     TIMESTAMP   DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP   DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (shop_id)     REFERENCES shops(id)      ON DELETE CASCADE,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT,
  INDEX idx_category (category_id),
  INDEX idx_shop     (shop_id),
  FULLTEXT idx_search (name, description)
) ENGINE=InnoDB;

-- ============================================================
-- TABEL: services
-- Jasa (bengkel, IT, desain, dll.)
-- ============================================================
CREATE TABLE IF NOT EXISTS services (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  shop_id     INT UNSIGNED NOT NULL,
  sub_category VARCHAR(100) DEFAULT NULL,
  name        VARCHAR(200) NOT NULL,
  description TEXT         DEFAULT NULL,
  price       INT UNSIGNED NOT NULL,
  emoji       VARCHAR(10)  DEFAULT NULL,
  icon        VARCHAR(50)  DEFAULT NULL,
  icon_class  VARCHAR(30)  DEFAULT NULL,
  badge       ENUM('hot','new','sale') DEFAULT NULL,
  is_active   TINYINT(1)  DEFAULT 1,
  created_at  TIMESTAMP   DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP   DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (shop_id) REFERENCES shops(id) ON DELETE CASCADE,
  INDEX idx_sub (sub_category),
  FULLTEXT idx_search (name, description)
) ENGINE=InnoDB;

-- ============================================================
-- TABEL: product_stats
-- Statistik produk (rating, terjual) — dipisah agar performa lebih baik
-- ============================================================
CREATE TABLE IF NOT EXISTS product_stats (
  product_id   INT UNSIGNED PRIMARY KEY,
  total_sold   INT UNSIGNED DEFAULT 0,
  total_rating DECIMAL(10,1) DEFAULT 0,
  rating_count INT UNSIGNED DEFAULT 0,
  avg_rating   DECIMAL(3,1) AS (IF(rating_count > 0, ROUND(total_rating/rating_count,1), 0)) STORED,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS service_stats (
  service_id   INT UNSIGNED PRIMARY KEY,
  total_sold   INT UNSIGNED DEFAULT 0,
  total_rating DECIMAL(10,1) DEFAULT 0,
  rating_count INT UNSIGNED DEFAULT 0,
  avg_rating   DECIMAL(3,1) AS (IF(rating_count > 0, ROUND(total_rating/rating_count,1), 0)) STORED,
  FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================================
-- TABEL: wishlists
-- Daftar favorit user
-- ============================================================
CREATE TABLE IF NOT EXISTS wishlists (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id     INT UNSIGNED NOT NULL,
  item_id     INT UNSIGNED NOT NULL,
  item_type   ENUM('product','service') NOT NULL DEFAULT 'product',
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_wishlist (user_id, item_id, item_type),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================================
-- TABEL: addresses
-- Alamat pengiriman pembeli
-- ============================================================
CREATE TABLE IF NOT EXISTS addresses (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id     INT UNSIGNED NOT NULL,
  label       VARCHAR(50)  DEFAULT 'Rumah',
  recipient   VARCHAR(100) NOT NULL,
  phone       VARCHAR(20)  NOT NULL,
  address     TEXT         NOT NULL,
  city        VARCHAR(100) NOT NULL,
  province    VARCHAR(100) NOT NULL,
  postal_code VARCHAR(10)  DEFAULT NULL,
  is_default  TINYINT(1)  DEFAULT 0,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user (user_id)
) ENGINE=InnoDB;

-- ============================================================
-- TABEL: orders
-- Header pesanan
-- ============================================================
CREATE TABLE IF NOT EXISTS orders (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id         INT UNSIGNED NOT NULL,
  order_code      VARCHAR(20)  NOT NULL UNIQUE,
  address_id      INT UNSIGNED DEFAULT NULL,
  recipient_name  VARCHAR(100) DEFAULT NULL,
  recipient_phone VARCHAR(20)  DEFAULT NULL,
  ship_address    TEXT         DEFAULT NULL,
  ship_city       VARCHAR(100) DEFAULT NULL,
  payment_method  VARCHAR(50)  DEFAULT 'transfer',
  subtotal        INT UNSIGNED DEFAULT 0,
  shipping_fee    INT UNSIGNED DEFAULT 0,
  discount_amount INT UNSIGNED DEFAULT 0,
  total           INT UNSIGNED DEFAULT 0,
  status          ENUM('pending','confirmed','processing','shipped','delivered','cancelled','refunded')
                  DEFAULT 'pending',
  notes           TEXT         DEFAULT NULL,
  paid_at         TIMESTAMP    DEFAULT NULL,
  shipped_at      TIMESTAMP    DEFAULT NULL,
  delivered_at    TIMESTAMP    DEFAULT NULL,
  created_at      TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP    DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id)    REFERENCES users(id)     ON DELETE RESTRICT,
  FOREIGN KEY (address_id) REFERENCES addresses(id) ON DELETE SET NULL,
  INDEX idx_user   (user_id),
  INDEX idx_status (status),
  INDEX idx_code   (order_code)
) ENGINE=InnoDB;

-- ============================================================
-- TABEL: order_items
-- Detail item dalam satu pesanan
-- ============================================================
CREATE TABLE IF NOT EXISTS order_items (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id    INT UNSIGNED NOT NULL,
  item_id     INT UNSIGNED NOT NULL,
  item_type   ENUM('product','service') DEFAULT 'product',
  shop_id     INT UNSIGNED DEFAULT NULL,
  name        VARCHAR(200) NOT NULL,
  emoji       VARCHAR(10)  DEFAULT NULL,
  price       INT UNSIGNED NOT NULL,
  qty         TINYINT      DEFAULT 1,
  subtotal    INT UNSIGNED NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  INDEX idx_order (order_id)
) ENGINE=InnoDB;

-- ============================================================
-- TABEL: reviews
-- Ulasan produk/jasa setelah pesanan selesai
-- ============================================================
CREATE TABLE IF NOT EXISTS reviews (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id    INT UNSIGNED NOT NULL,
  order_id   INT UNSIGNED NOT NULL,
  item_id    INT UNSIGNED NOT NULL,
  item_type  ENUM('product','service') DEFAULT 'product',
  rating     TINYINT      NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment    TEXT         DEFAULT NULL,
  created_at TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_review (user_id, order_id, item_id, item_type),
  FOREIGN KEY (user_id)  REFERENCES users(id)  ON DELETE CASCADE,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================================
-- TABEL: testimonials
-- Testimoni tampil di homepage (dimoderasi admin)
-- ============================================================
CREATE TABLE IF NOT EXISTS testimonials (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id    INT UNSIGNED DEFAULT NULL,
  name       VARCHAR(100) NOT NULL,
  location   VARCHAR(100) DEFAULT NULL,
  rating     TINYINT      DEFAULT 5,
  comment    TEXT         NOT NULL,
  avatar     VARCHAR(10)  DEFAULT '👤',
  is_active  TINYINT(1)  DEFAULT 1,
  created_at TIMESTAMP   DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ============================================================
-- TABEL: vouchers
-- Kode diskon / promo
-- ============================================================
CREATE TABLE IF NOT EXISTS vouchers (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code            VARCHAR(30)  NOT NULL UNIQUE,
  type            ENUM('percent','fixed') DEFAULT 'percent',
  value           INT UNSIGNED NOT NULL,
  min_order       INT UNSIGNED DEFAULT 0,
  max_discount    INT UNSIGNED DEFAULT NULL,
  quota           INT UNSIGNED DEFAULT NULL,
  used_count      INT UNSIGNED DEFAULT 0,
  valid_from      DATE         DEFAULT NULL,
  valid_until     DATE         DEFAULT NULL,
  is_active       TINYINT(1)  DEFAULT 1,
  INDEX idx_code (code)
) ENGINE=InnoDB;

-- ============================================================
-- TABEL: voucher_usages
-- Riwayat pemakaian voucher oleh user
-- ============================================================
CREATE TABLE IF NOT EXISTS voucher_usages (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  voucher_id INT UNSIGNED NOT NULL,
  user_id    INT UNSIGNED NOT NULL,
  order_id   INT UNSIGNED NOT NULL,
  used_at    TIMESTAMP   DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_usage (voucher_id, user_id),
  FOREIGN KEY (voucher_id) REFERENCES vouchers(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id)    REFERENCES users(id)    ON DELETE CASCADE,
  FOREIGN KEY (order_id)   REFERENCES orders(id)   ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================================
-- DATA AWAL (SEED)
-- ============================================================

-- Kategori
INSERT INTO categories (slug, name, icon, sort_order) VALUES
  ('all',     'Semua',       '🏪', 0),
  ('makanan', 'Makanan',     '🍱', 1),
  ('minuman', 'Minuman',     '🥤', 2),
  ('snack',   'Jajanan',     '🍿', 3),
  ('jasa',    'Jasa',        '🔧', 4),
  ('umkm',    'Web UMKM',    '🌐', 5);

-- Admin user (password: Admin@123)
INSERT INTO users (name, email, phone, password, role, is_verified, is_active) VALUES
  ('Admin PasarKu', 'admin@pasarku.id', '08123456789',
   '$2y$12$7XNK0ZqO5lx.3Y7TdFtpquUPgPP9TRHBCEjOknMnl91h8rD5dTMo6', 'admin', 1, 1);

-- Demo seller
INSERT INTO users (name, email, phone, password, role, is_verified) VALUES
  ('Budi Santoso', 'budi@pasarku.id', '08111222333',
   '$2y$12$7XNK0ZqO5lx.3Y7TdFtpquUPgPP9TRHBCEjOknMnl91h8rD5dTMo6', 'seller', 1);

-- Demo buyer
INSERT INTO users (name, email, phone, password, role, is_verified) VALUES
  ('Sari Dewi', 'sari@pasarku.id', '08222333444',
   '$2y$12$7XNK0ZqO5lx.3Y7TdFtpquUPgPP9TRHBCEjOknMnl91h8rD5dTMo6', 'buyer', 1);

-- Shops
INSERT INTO shops (user_id, name, description, city) VALUES
  (2, 'Warung Bu Siti',    'Masakan rumahan enak dan terjangkau',        'Surabaya'),
  (2, 'TechCare IT',       'Layanan instalasi OS dan jaringan komputer', 'Jakarta'),
  (2, 'CreativeStudio',    'Desain grafis profesional',                  'Bandung'),
  (2, 'Bakso Pak Rudi',    'Bakso Malang original legendaris',           'Malang'),
  (2, 'Minuman Seger',     'Minuman segar kekinian',                     'Jogja'),
  (2, 'SnackKita',         'Camilan pedas dan gurih khas Bandung',       'Bandung'),
  (2, 'DevNusantara',      'Jasa pembuatan website profesional',         'Jakarta');

-- Products (sampel)
INSERT INTO products (shop_id, category_id, name, price, original_price, discount, emoji, badge, stock) VALUES
  (1, 2, 'Nasi Goreng Spesial Ayam & Telur',    18000, 25000, 28, '🍳', 'hot',  50),
  (1, 2, 'Ayam Bakar Bumbu Kecap Pedas',        22000, NULL,   0, '🍗', 'new',  30),
  (1, 2, 'Rawon Surabaya Daging Sapi',          30000, 38000, 21, '🍲', 'sale', 40),
  (5, 3, 'Es Teh Manis Jumbo 1 Liter',           5000,  8000, 38, '🧃', 'hot', 100),
  (5, 3, 'Boba Brown Sugar Milk Tea',           22000, NULL,   0, '🧋', 'hot',  60),
  (5, 3, 'Jus Alpukat Susu Full Cream',         15000, NULL,   0, '🥑', 'new',  40),
  (6, 4, 'Keripik Singkong Pedas Level 5',      12000, 18000, 33, '🥔', 'hot', 200),
  (6, 4, 'Cireng Isi Ayam Keju Crispy',         10000, NULL,   0, '🫓', 'new',  80),
  (4, 2, 'Bakso Malang Isi 10 Pcs + Kuah',      20000, NULL,   0, '🍢', 'hot',  60),
  (1, 2, 'Gado-Gado Jakarta Saus Kacang',       14000, 18000, 22, '🥗', 'sale', 45);

-- Product stats
INSERT INTO product_stats (product_id, total_sold, total_rating, rating_count) VALUES
  (1, 1240, 490*10, 1000), (2, 830, 480*8, 800), (3, 4500, 490*9, 900),
  (4, 5600, 480*10, 1000), (5, 2800, 480*10, 1000), (6, 1200, 490*10, 1000),
  (7, 8900, 490*10, 1000), (8, 3200, 470*9, 900), (9, 1800, 480*9, 900),
  (10, 560, 450*8, 800);

-- Services (sampel)
INSERT INTO services (shop_id, sub_category, name, description, price, emoji, icon, icon_class, badge) VALUES
  (2, 'Instalasi OS',        'Install Windows 11 / 10 Berlisensi',
   'Install OS Windows 10/11, termasuk driver, antivirus, dan software dasar. Garansi 30 hari.',
   100000, '💻', 'fa-windows', 'blue', 'hot'),
  (2, 'Instalasi OS',        'Install Linux Ubuntu / Debian Dual Boot',
   'Instalasi Linux Ubuntu/Debian, konfigurasi dual boot dengan Windows, setting driver WiFi & GPU.',
   80000, '🐧', 'fa-linux', 'blue', NULL),
  (2, 'Instalasi Jaringan',  'Setup WiFi Mesh Coverage Luas',
   'Konfigurasi sistem WiFi mesh untuk coverage maksimal.',
   200000, '📡', 'fa-wifi', 'purple', 'new'),
  (3, 'Desain',              'Desain Logo Brand / UMKM Profesional',
   'Desain logo vector profesional: 3 konsep + revisi unlimited. File AI, PNG, JPG, PDF.',
   150000, '🎨', 'fa-palette', 'red', 'hot'),
  (3, 'Desain',              'Desain Brosur / Flyer Promosi Digital',
   'Desain flyer/brosur promosi digital untuk media sosial atau cetak. 2 revisi gratis.',
   80000, '📄', 'fa-image', 'red', NULL),
  (7, 'Aplikasi Web',        'Website Company Profile (Responsif)',
   'Website company profile modern, responsif, SEO friendly. CMS sederhana, formulir kontak, 3 revisi.',
   1500000, '🖥️', 'fa-code', 'yellow', 'hot'),
  (7, 'Aplikasi Web',        'Toko Online Minimalis + Admin Panel',
   'Website toko online lengkap: katalog produk, keranjang, checkout, admin panel, laporan penjualan.',
   3500000, '🛒', 'fa-cart-shopping', 'yellow', 'new');

-- Service stats
INSERT INTO service_stats (service_id, total_sold, total_rating, rating_count) VALUES
  (1, 580, 490*10, 1000), (2, 230, 470*9, 900), (3, 98, 480*9, 900),
  (4, 420, 480*10, 1000), (5, 680, 470*9, 900), (6, 87, 490*9, 900),
  (7, 43, 500*10, 1000);

-- Testimonials
INSERT INTO testimonials (name, location, rating, comment, avatar) VALUES
  ('Andi Pratama',   'Surabaya', 5, 'Belanja di sini sangat mudah dan cepat! Makanannya fresh dan enak. Recommended!', '👨'),
  ('Sari Dewi',      'Jakarta',  5, 'Jasa instalasi jaringannya profesional banget. Beres dalam 2 jam!', '👩'),
  ('Budi Santoso',   'Bandung',  4, 'Desain logo-nya bagus, sesuai request. Revisi cepat direspons.', '🧑'),
  ('Rina Wulandari', 'Malang',   5, 'Program Web UMKM FREE-nya mantap! Bikin website jadi gampang.', '👩‍💼');

-- Voucher sample
INSERT INTO vouchers (code, type, value, min_order, max_discount, quota, valid_until) VALUES
  ('PASARKU10', 'percent', 10, 50000, 25000, 100, DATE_ADD(CURDATE(), INTERVAL 30 DAY)),
  ('GRATIS15K',  'fixed',  15000, 75000, 15000, 50, DATE_ADD(CURDATE(), INTERVAL 30 DAY));