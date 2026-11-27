<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require_once __DIR__ . '/../core/Database.php';
$driverConfig = require __DIR__ . '/../config/config.php';
$driverDb = Database::connect($driverConfig['database']);
$legacyDrivers = [
    ['driver','driver1','Nguyễn Văn An'],
    ['driver.binh','driver2','Trần Quốc Bình'],
    ['driver.chau','driver3','Lê Minh Châu'],
    ['driver.dung','driver4','Phạm Tiến Dũng'],
    ['driver.huy','driver5','Hoàng Gia Huy'],
    ['driver.khanh','driver6','Võ Quốc Khánh'],
];
$driverDb->beginTransaction();
try {
    foreach ($legacyDrivers as [$old,$new,$name]) {
        $query = $driverDb->prepare('SELECT a.ma,t.ho_ten FROM tai_khoan a LEFT JOIN tai_xe t ON t.ma_tai_khoan=a.ma WHERE a.ten_dang_nhap=? FOR UPDATE');
        $query->execute([$old]);
        $account = $query->fetch();
        if (!$account) continue;
        if ($account['ho_ten'] !== $name) throw new RuntimeException('Tài khoản cũ không khớp hồ sơ mẫu: '.$old);
        $query = $driverDb->prepare('SELECT ma FROM tai_khoan WHERE ten_dang_nhap=?');
        $query->execute([$new]);
        if ($query->fetchColumn()) throw new RuntimeException('Tên đăng nhập đã tồn tại: '.$new);
        $driverDb->prepare('UPDATE tai_khoan SET ten_dang_nhap=?,mat_khau_bam=? WHERE ma=?')->execute([$new,password_hash('Fleet@123',PASSWORD_DEFAULT),$account['ma']]);
    }
    $driverDb->commit();
} catch (Throwable $error) {
    $driverDb->rollBack();
    throw $error;
}
