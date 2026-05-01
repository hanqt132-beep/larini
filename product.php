<?php
// ============================================================
//  PasarKu API — /api/products.php
//  GET list | GET single | POST create | PUT update | DELETE
// ============================================================

require_once __DIR__ . '/../includes/auth.php';

$method = $_SERVER['REQUEST_METHOD'];
$id     = isset($_GET['id']) ? (int)$_GET['id'] : null;

if ($method === 'GET' && !$id)   { listProducts();   exit; }
if ($method === 'GET' && $id)    { getProduct($id);  exit; }
if ($method === 'POST')          { createProduct();  exit; }
if ($method === 'PUT'  && $id)   { updateProduct($id); exit; }
if ($method === 'DELETE' && $id) { deleteProduct($id); exit; }

jsonError('Endpoint tidak valid.', 404);

// ----------------------------------------------------------------
function listProducts(): void {
    $pdo = db();

    // Query params
    $category = $_GET['category'] ?? 'all';
    $search   = trim($_GET['q'] ?? '');
    $page     = max(1, (int)($_GET['page'] ?? 1));
    $limit    = min(50, max(1, (int)($_GET['limit'] ?? 12)));
    $offset   = ($page - 1) * $limit;
    $sort     = $_GET['sort'] ?? 'popular'; // popular | newest | price_asc | price_desc

    $where  = ['p.is_active = 1'];
    $params = [];

    if ($category && $category !== 'all') {
        $where[]       = 'c.slug = :cat';
        $params[':cat'] = $category;
    }

    if ($search) {
        $where[]        = 'MATCH(p.name, p.description) AGAINST (:q IN BOOLEAN MODE)';
        $params[':q']   = $search . '*';
    }

    $whereSQL = $where ? 'WHERE ' . implode(' AND ', $where) : '';

    $orderSQL = match($sort) {
        'newest'     => 'p.created_at DESC',
        'price_asc'  => 'p.price ASC',
        'price_desc' => 'p.price DESC',
        default      => 'ps.total_sold DESC',
    };

    // Count total
    $countStmt = $pdo->prepare("
        SELECT COUNT(*) FROM products p
        JOIN categories c ON c.id = p.category_id
        LEFT JOIN product_stats ps ON ps.product_id = p.id
        $whereSQL
    ");
    $countStmt->execute($params);
    $total = (int)$countStmt->fetchColumn();

    // Fetch data
    $stmt = $pdo->prepare("
        SELECT p.id, p.name, p.price, p.original_price, p.discount,
               p.emoji, p.badge, p.stock,
               c.slug AS category, c.name AS category_name,
               s.name AS shop, s.city AS location,
               COALESCE(ps.avg_rating, 0)   AS rating,
               COALESCE(ps.total_sold, 0)   AS sold
        FROM products p
        JOIN categories c ON c.id = p.category_id
        JOIN shops      s ON s.id = p.shop_id
        LEFT JOIN product_stats ps ON ps.product_id = p.id
        $whereSQL
        ORDER BY $orderSQL
        LIMIT :limit OFFSET :offset
    ");

    foreach ($params as $k => $v) { $stmt->bindValue($k, $v); }
    $stmt->bindValue(':limit',  $limit,  PDO::PARAM_INT);
    $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
    $stmt->execute();

    $products = $stmt->fetchAll();

    jsonOk([
        'items'      => $products,
        'total'      => $total,
        'page'       => $page,
        'limit'      => $limit,
        'total_pages'=> (int)ceil($total / $limit),
    ]);
}

// ----------------------------------------------------------------
function getProduct(int $id): void {
    $pdo  = db();
    $stmt = $pdo->prepare("
        SELECT p.*, c.slug AS category, c.name AS category_name,
               s.name AS shop, s.city AS location, s.description AS shop_desc,
               COALESCE(ps.avg_rating, 0) AS rating,
               COALESCE(ps.total_sold, 0) AS sold
        FROM products p
        JOIN categories c ON c.id = p.category_id
        JOIN shops      s ON s.id = p.shop_id
        LEFT JOIN product_stats ps ON ps.product_id = p.id
        WHERE p.id = ? AND p.is_active = 1
    ");
    $stmt->execute([$id]);
    $product = $stmt->fetch();

    if (!$product) { jsonError('Produk tidak ditemukan.', 404); }

    // Ambil ulasan terbaru
    $revStmt = $pdo->prepare("
        SELECT r.rating, r.comment, r.created_at, u.name AS reviewer
        FROM reviews r
        JOIN users u ON u.id = r.user_id
        WHERE r.item_id = ? AND r.item_type = 'product'
        ORDER BY r.created_at DESC LIMIT 5
    ");
    $revStmt->execute([$id]);
    $product['reviews'] = $revStmt->fetchAll();

    jsonOk($product);
}

// ----------------------------------------------------------------
function createProduct(): void {
    requireRole('seller', 'admin');
    $body = json_decode(file_get_contents('php://input'), true) ?? [];

    $required = ['name', 'price', 'category_id', 'shop_id'];
    foreach ($required as $f) {
        if (empty($body[$f])) { jsonError("Field '$f' wajib diisi."); }
    }

    $pdo  = db();
    $stmt = $pdo->prepare("
        INSERT INTO products
          (shop_id, category_id, name, description, price, original_price, discount, emoji, badge, stock)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ");
    $stmt->execute([
        (int)$body['shop_id'],
        (int)$body['category_id'],
        sanitize($body['name']),
        sanitize($body['description'] ?? ''),
        (int)$body['price'],
        isset($body['original_price']) ? (int)$body['original_price'] : null,
        (int)($body['discount'] ?? 0),
        sanitize($body['emoji'] ?? ''),
        in_array($body['badge'] ?? '', ['hot','new','sale']) ? $body['badge'] : null,
        (int)($body['stock'] ?? 0),
    ]);

    $newId = (int)$pdo->lastInsertId();
    $pdo->prepare('INSERT INTO product_stats (product_id) VALUES (?)')->execute([$newId]);

    jsonOk(['id' => $newId], 'Produk berhasil ditambahkan.');
}

// ----------------------------------------------------------------
function updateProduct(int $id): void {
    requireRole('seller', 'admin');
    $body = json_decode(file_get_contents('php://input'), true) ?? [];

    $pdo  = db();
    $stmt = $pdo->prepare("
        UPDATE products SET
          name = ?, description = ?, price = ?, original_price = ?,
          discount = ?, emoji = ?, badge = ?, stock = ?, updated_at = NOW()
        WHERE id = ?
    ");
    $stmt->execute([
        sanitize($body['name'] ?? ''),
        sanitize($body['description'] ?? ''),
        (int)($body['price'] ?? 0),
        isset($body['original_price']) ? (int)$body['original_price'] : null,
        (int)($body['discount'] ?? 0),
        sanitize($body['emoji'] ?? ''),
        in_array($body['badge'] ?? '', ['hot','new','sale']) ? $body['badge'] : null,
        (int)($body['stock'] ?? 0),
        $id,
    ]);

    jsonOk([], 'Produk berhasil diperbarui.');
}

// ----------------------------------------------------------------
function deleteProduct(int $id): void {
    requireRole('seller', 'admin');
    $pdo = db();
    $pdo->prepare('UPDATE products SET is_active = 0 WHERE id = ?')->execute([$id]);
    jsonOk([], 'Produk berhasil dihapus.');
}