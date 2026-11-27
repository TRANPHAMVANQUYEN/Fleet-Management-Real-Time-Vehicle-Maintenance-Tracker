<?php
declare(strict_types=1);

if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require_once __DIR__ . '/../core/Database.php';
$accountConfig = require __DIR__ . '/../config/config.php';
$accountDb = Database::connect($accountConfig['database']);
$accountColumn = $accountDb->query("SHOW COLUMNS FROM tai_khoan LIKE 'trang_thai'")->fetch();
if (!str_contains($accountColumn['Type'], 'DA_XOA')) {
    $accountDb->exec("ALTER TABLE tai_khoan MODIFY trang_thai ENUM('CHO_DUYET','HOAT_DONG','KHOA','DA_XOA') NOT NULL DEFAULT 'CHO_DUYET'");
}
if (!$accountDb->query("SHOW COLUMNS FROM tai_khoan LIKE 'xoa_luc'")->fetch()) {
    $accountDb->exec('ALTER TABLE tai_khoan ADD xoa_luc DATETIME(6) NULL');
}
echo "Đã cập nhật trạng thái xóa mềm tài khoản, giữ nguyên các khóa ngoại.\n";
