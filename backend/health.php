<?php
declare(strict_types=1);

// Không tạo Session hoặc trả thông tin kết nối cho người gọi.
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
try {
    $config = require __DIR__ . '/config/config.php';
    $settings = $config['database'];
    $dsn = sprintf('mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4', $settings['host'], $settings['port'], $settings['name']);
    $db = new PDO($dsn, $settings['username'], $settings['password'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_TIMEOUT => 3,
    ]);
    // Kiểm tra cả khả năng đọc schema ứng dụng, không chỉ kết nối TCP.
    $db->query('SELECT ma FROM tai_khoan LIMIT 1');
    echo '{"ok":true}';
} catch (Throwable) {
    http_response_code(503);
    echo '{"ok":false}';
}
