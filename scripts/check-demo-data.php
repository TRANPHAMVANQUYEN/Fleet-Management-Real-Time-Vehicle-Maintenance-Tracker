<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require __DIR__ . '/../backend/core/Database.php';
$config = require __DIR__ . '/../backend/config/config.php';
$db = Database::connect($config['database']);
for ($index=1; $index<=10; $index++) {
    $query=$db->prepare('SELECT a.mat_khau_bam,a.avatar_url,t.avatar_url AS driver_photo,t.dien_thoai,(SELECT COUNT(*) FROM giay_phep_lai_xe g WHERE g.ma_tai_xe=t.ma) AS licenses FROM tai_khoan a JOIN tai_xe t ON t.ma_tai_khoan=a.ma WHERE a.ten_dang_nhap=?');
    $query->execute(['driver'.$index]);
    $driver=$query->fetch();
    if (!$driver || !password_verify('Fleet@123',$driver['mat_khau_bam']) || !$driver['dien_thoai'] || !$driver['licenses']) throw new RuntimeException('Hồ sơ hoặc mật khẩu thiếu: driver'.$index);
    foreach (['avatar_url','driver_photo'] as $field) if (!$driver[$field] || !getimagesize(__DIR__.'/../'.$driver[$field])) throw new RuntimeException('Ảnh lỗi: driver'.$index);
}
$vehicles=$db->query('SELECT image_url FROM xe')->fetchAll();
if (count($vehicles)<8) throw new RuntimeException('Thiếu xe mẫu');
foreach ($vehicles as $vehicle) if (!$vehicle['image_url'] || !getimagesize(__DIR__.'/../'.$vehicle['image_url'])) throw new RuntimeException('Ảnh xe lỗi');
$legacy=$db->query("SELECT COUNT(*) FROM tai_khoan WHERE ten_dang_nhap IN ('driver','driver.binh','driver.chau','driver.dung','driver.huy','driver.khanh')")->fetchColumn();
if ($legacy) throw new RuntimeException('Còn tài khoản mẫu tên cũ');
echo "PASS: driver1–driver10 có mật khẩu Fleet@123, ảnh tài khoản/hồ sơ, điện thoại, giấy phép; 8 xe có ảnh hợp lệ; không trùng tài khoản cũ.\n";
