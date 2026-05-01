<?php
// ============================================================
//  PasarKu — Helper Auth & Utility
// ============================================================

require_once __DIR__ . '/../config/db.php';

// ---- Session ----
function startSession(): void {
    if (session_status() === PHP_SESSION_NONE) {
        session_name(SESSION_KEY);
        session_start();
    }
}

function currentUser(): ?array {
    startSession();
    return $_SESSION['user'] ?? null;
}

function requireLogin(): array {
    $user = currentUser();
    if (!$user) {
        jsonError('Silakan login terlebih dahulu.', 401);
    }
    return $user;
}

function requireRole(string ...$roles): array {
    $user = requireLogin();
    if (!in_array($user['role'], $roles, true)) {
        jsonError('Akses ditolak.', 403);
    }
    return $user;
}

function loginUser(array $user): void {
    startSession();
    session_regenerate_id(true);
    $_SESSION['user'] = [
        'id'    => $user['id'],
        'name'  => $user['name'],
        'email' => $user['email'],
        'role'  => $user['role'],
    ];
}

function logoutUser(): void {
    startSession();
    session_destroy();
}

// ---- Response helpers ----
function jsonOk(mixed $data = [], string $message = 'OK'): never {
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['success' => true, 'message' => $message, 'data' => $data]);
    exit;
}

function jsonError(string $message, int $code = 400, mixed $data = []): never {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['success' => false, 'message' => $message, 'data' => $data]);
    exit;
}

// ---- Sanitize ----
function sanitize(string $val): string {
    return htmlspecialchars(strip_tags(trim($val)), ENT_QUOTES, 'UTF-8');
}

function onlyMethod(string ...$methods): void {
    if (!in_array($_SERVER['REQUEST_METHOD'], $methods, true)) {
        jsonError('Method tidak diizinkan.', 405);
    }
}

// ---- Generate order code ----
function generateOrderCode(): string {
    return 'PK-' . strtoupper(substr(md5(uniqid('', true)), 0, 8));
}

// ---- Format Rupiah ----
function formatRp(int $amount): string {
    return 'Rp ' . number_format($amount, 0, ',', '.');
}