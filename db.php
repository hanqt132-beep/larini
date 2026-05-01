<?php
// ============================================================
//  PasarKu — Konfigurasi Database
// ============================================================

define('DB_HOST',     'localhost');
define('DB_PORT',     3306);
define('DB_NAME',     'pasarku_db');
define('DB_USER',     'root');          // ganti sesuai user MySQL Anda
define('DB_PASS',     '');              // ganti sesuai password MySQL Anda
define('DB_CHARSET',  'utf8mb4');

// Site config
define('SITE_NAME',   'PasarKu');
define('SITE_URL',    'http://localhost/pasarku');
define('SESSION_KEY', 'pasarku_sess');

/**
 * Buat koneksi PDO ke MySQL
 * @return PDO
 */
function db(): PDO {
    static $pdo = null;
    if ($pdo === null) {
        $dsn = sprintf(
            'mysql:host=%s;port=%d;dbname=%s;charset=%s',
            DB_HOST, DB_PORT, DB_NAME, DB_CHARSET
        );
        try {
            $pdo = new PDO($dsn, DB_USER, DB_PASS, [
                PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES   => false,
            ]);
        } catch (PDOException $e) {
            http_response_code(500);
            die(json_encode(['success' => false, 'message' => 'Koneksi database gagal.']));
        }
    }
    return $pdo;
}