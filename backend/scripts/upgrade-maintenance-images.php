<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require_once __DIR__ . '/../core/Database.php';
$maintenanceConfig = require __DIR__ . '/../config/config.php';
$maintenanceDb = Database::connect($maintenanceConfig['database']);
if (!$maintenanceDb->query("SHOW COLUMNS FROM yeu_cau_bao_duong LIKE 'hang_muc_khac'")->fetch()) {
    $maintenanceDb->exec("ALTER TABLE yeu_cau_bao_duong ADD hang_muc_khac VARCHAR(150) NOT NULL DEFAULT ''");
}
$maintenanceIndex = $maintenanceDb->query("SHOW INDEX FROM yeu_cau_bao_duong WHERE Key_name='uq_yeu_cau_bao_duong_2'")->fetchAll();
if (count($maintenanceIndex) === 2) {
    $maintenanceDb->exec('ALTER TABLE yeu_cau_bao_duong DROP INDEX uq_yeu_cau_bao_duong_2, ADD UNIQUE KEY uq_yeu_cau_bao_duong_2 (ma_xe,khoa_dang_mo,hang_muc_khac)');
}
$maintenanceDb->exec("INSERT IGNORE INTO hang_muc_bao_duong (ten) VALUES ('Khác')");
echo "Đã bổ sung hạng mục Khác và dữ liệu tên hạng mục tùy chọn.\n";
