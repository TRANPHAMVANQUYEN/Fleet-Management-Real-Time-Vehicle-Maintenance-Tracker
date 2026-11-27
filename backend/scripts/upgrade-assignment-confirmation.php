<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require_once __DIR__ . '/../core/Database.php';
$assignmentConfig = require __DIR__ . '/../config/config.php';
$assignmentDb = Database::connect($assignmentConfig['database']);
$assignmentColumn = $assignmentDb->query("SHOW COLUMNS FROM phan_cong LIKE 'trang_thai'")->fetch();
if (!str_contains($assignmentColumn['Type'], 'CHO_XAC_NHAN') || $assignmentColumn['Default'] !== 'CHO_XAC_NHAN') {
    $assignmentDb->exec("ALTER TABLE phan_cong MODIFY trang_thai ENUM('CHO_XAC_NHAN','DA_XAC_NHAN','DANG_THUC_HIEN','HOAN_TAT','DA_HUY') NOT NULL DEFAULT 'CHO_XAC_NHAN'");
}
if (!$assignmentDb->query("SHOW COLUMNS FROM phan_cong LIKE 'xac_nhan_luc'")->fetch()) {
    $assignmentDb->exec('ALTER TABLE phan_cong ADD xac_nhan_luc DATETIME(6) NULL');
}
$assignmentDb->exec("UPDATE phan_cong SET trang_thai='CHO_XAC_NHAN' WHERE trang_thai='DA_XAC_NHAN' AND xac_nhan_luc IS NULL AND ket_thuc>NOW()");
$assignmentDb->exec("UPDATE xe x SET trang_thai=CASE WHEN EXISTS (SELECT 1 FROM phan_cong p WHERE p.ma_xe=x.ma AND p.trang_thai IN ('DA_XAC_NHAN','DANG_THUC_HIEN') AND p.bat_dau<=NOW() AND p.ket_thuc>=NOW()) THEN 'DA_PHAN_CONG' ELSE 'SAN_SANG' END WHERE x.trang_thai IN ('SAN_SANG','DA_PHAN_CONG')");
echo "Đã bổ sung bước tài xế xác nhận phân công.\n";
