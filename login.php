<?php
// ============================================================
//  PasarKu API — /api/auth.php
//  Endpoint: POST login | POST register | POST logout | GET me
// ============================================================

require_once __DIR__ . '/../includes/auth.php';

$action = $_GET['action'] ?? '';

match($action) {
    'login'    => handleLogin(),
    'register' => handleRegister(),
    'logout'   => handleLogout(),
    'me'       => handleMe(),
    default    => jsonError('Endpoint tidak ditemukan.', 404),
};

// ---- LOGIN ----
function handleLogin(): void {
    onlyMethod('POST');
    $body = json_decode(file_get_contents('php://input'), true) ?? [];

    $identifier = trim($body['identifier'] ?? '');   // email atau phone
    $password   = $body['password'] ?? '';

    if (!$identifier || !$password) {
        jsonError('Email/HP dan kata sandi wajib diisi.');
    }

    $pdo = db();
    $stmt = $pdo->prepare(
        'SELECT id, name, email, phone, password, role, is_active
         FROM users WHERE email = :id OR phone = :id LIMIT 1'
    );
    $stmt->execute([':id' => $identifier]);
    $user = $stmt->fetch();

    if (!$user || !password_verify($password, $user['password'])) {
        jsonError('Email/HP atau kata sandi salah.', 401);
    }

    if (!$user['is_active']) {
        jsonError('Akun Anda dinonaktifkan. Hubungi admin.', 403);
    }

    loginUser($user);

    jsonOk([
        'id'    => $user['id'],
        'name'  => $user['name'],
        'email' => $user['email'],
        'role'  => $user['role'],
    ], 'Login berhasil!');
}

// ---- REGISTER ----
function handleRegister(): void {
    onlyMethod('POST');
    $body = json_decode(file_get_contents('php://input'), true) ?? [];

    $name     = sanitize($body['name']     ?? '');
    $email    = filter_var(trim($body['email'] ?? ''), FILTER_VALIDATE_EMAIL);
    $phone    = sanitize($body['phone']    ?? '');
    $password = $body['password'] ?? '';

    if (!$name || !$email || !$password) {
        jsonError('Nama, email, dan kata sandi wajib diisi.');
    }

    if (strlen($password) < 8) {
        jsonError('Kata sandi minimal 8 karakter.');
    }

    $pdo = db();

    // Cek email duplikat
    $chk = $pdo->prepare('SELECT id FROM users WHERE email = ? LIMIT 1');
    $chk->execute([$email]);
    if ($chk->fetch()) {
        jsonError('Email sudah terdaftar.', 409);
    }

    $hash = password_hash($password, PASSWORD_BCRYPT, ['cost' => 12]);

    $ins = $pdo->prepare(
        'INSERT INTO users (name, email, phone, password, role, is_verified)
         VALUES (?, ?, ?, ?, \'buyer\', 0)'
    );
    $ins->execute([$name, $email, $phone, $hash]);
    $userId = (int)$pdo->lastInsertId();

    $user = ['id' => $userId, 'name' => $name, 'email' => $email, 'role' => 'buyer'];
    loginUser($user);

    jsonOk(['id' => $userId, 'name' => $name, 'email' => $email, 'role' => 'buyer'],
           'Registrasi berhasil! Selamat datang di PasarKu.');
}

// ---- LOGOUT ----
function handleLogout(): void {
    logoutUser();
    jsonOk([], 'Logout berhasil.');
}

// ---- ME ----
function handleMe(): void {
    $user = requireLogin();
    jsonOk($user);
}