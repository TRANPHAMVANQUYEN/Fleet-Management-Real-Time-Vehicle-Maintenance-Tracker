<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require __DIR__ . '/../backend/core/Database.php';
$config = require __DIR__ . '/../backend/config/config.php';
$db = Database::connect($config['database']);
$file = __DIR__ . '/../.qa/account-test-fixture.json';
if (($argv[1] ?? '') === 'cleanup') {
    if (!is_file($file)) exit;
    $fixture = json_decode(file_get_contents($file),true,32,JSON_THROW_ON_ERROR);
    $db->beginTransaction();
    foreach ($fixture as $item) {
        if (!preg_match('/^qa_account_[a-f0-9]+(_priv)?$/D',$item['username'])) throw new RuntimeException('Invalid fixture');
        $q = $db->prepare('SELECT ma FROM tai_khoan WHERE ma=? AND ten_dang_nhap=?');
        $q->execute([$item['account_id'],$item['username']]);
        if (!$q->fetchColumn()) throw new RuntimeException('Fixture identity mismatch');
        $db->prepare('DELETE FROM phan_cong WHERE ma_tai_xe=? AND ma_nguoi_tao=?')->execute([$item['driver_id'],$item['account_id']]);
        $db->prepare('DELETE FROM tai_xe WHERE ma=? AND ma_tai_khoan=?')->execute([$item['driver_id'],$item['account_id']]);
        $db->prepare('DELETE FROM tai_khoan_vai_tro WHERE ma_tai_khoan=?')->execute([$item['account_id']]);
        $db->prepare('DELETE FROM tai_khoan WHERE ma=? AND ten_dang_nhap=?')->execute([$item['account_id'],$item['username']]);
    }
    $db->commit();
    unlink($file);
    exit;
}
if (is_file($file)) throw new RuntimeException('Cleanup previous fixture first');
if (!is_dir(dirname($file))) mkdir(dirname($file), 0775, true);
$admin = $db->query("SELECT ma FROM tai_khoan WHERE ten_dang_nhap='admin'")->fetchColumn();
$group = $db->query('SELECT ma FROM nhom_xe ORDER BY ma LIMIT 1')->fetchColumn();
$vehicle = $db->query('SELECT ma FROM xe ORDER BY ma LIMIT 1')->fetchColumn();
$roles = $db->query('SELECT ky_hieu,ma FROM vai_tro')->fetchAll(PDO::FETCH_KEY_PAIR);
$fixture = [];
$prefix = 'qa_account_'.bin2hex(random_bytes(5));
$db->beginTransaction();
foreach ([false,true] as $privileged) {
    $username = $prefix.($privileged ? '_priv' : '');
    $db->prepare("INSERT INTO tai_khoan (ten_dang_nhap,mat_khau_bam,ho_ten,thu_dien_tu,trang_thai,ma_nguoi_duyet,duyet_luc) VALUES (?,?,?,?,'HOAT_DONG',?,NOW())")
        ->execute([$username,password_hash('Test@12345',PASSWORD_DEFAULT),'Tài xế kiểm thử',$username.'@test.local',$admin]);
    $account = (int) $db->lastInsertId();
    foreach ($privileged ? ['TAI_XE','QUAN_TRI'] : ['TAI_XE'] as $role) $db->prepare('INSERT INTO tai_khoan_vai_tro (ma_tai_khoan,ma_vai_tro,ma_nguoi_cap) VALUES (?,?,?)')->execute([$account,$roles[$role],$admin]);
    $db->prepare('INSERT INTO tai_xe (ma_nhom_xe,ma_tai_khoan,ho_ten) VALUES (?,?,?)')->execute([$group,$account,'Tài xế kiểm thử']);
    $driver = (int) $db->lastInsertId();
    $db->prepare("INSERT INTO phan_cong (ma_xe,ma_tai_xe,ma_nguoi_tao,ca_chuyen,bat_dau,ket_thuc,trang_thai) VALUES (?,?,?,'QA account history','2020-01-01 08:00:00','2020-01-01 10:00:00','HOAN_TAT')")->execute([$vehicle,$driver,$account]);
    $fixture[] = ['username'=>$username,'account_id'=>$account,'driver_id'=>$driver];
}
$db->commit();
file_put_contents($file,json_encode($fixture,JSON_THROW_ON_ERROR));
echo json_encode($fixture,JSON_THROW_ON_ERROR);
