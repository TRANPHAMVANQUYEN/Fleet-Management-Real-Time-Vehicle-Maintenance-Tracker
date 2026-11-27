<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') exit;
$username=$argv[1] ?? '';
if (!preg_match('/^qa_member_[a-f0-9]+$/D',$username)) throw new RuntimeException('Invalid test identity');
require __DIR__.'/../backend/core/Database.php';
$config=require __DIR__.'/../backend/config/config.php';
$db=Database::connect($config['database']);
$db->beginTransaction();
try {
    $q=$db->prepare('SELECT ma FROM tai_khoan WHERE ten_dang_nhap=? AND thu_dien_tu=? FOR UPDATE');
    $q->execute([$username,$username.'@test.local']); $id=$q->fetchColumn();
    if ($id) {
        $db->prepare('DELETE FROM thanh_vien_quan_ly WHERE ma_thanh_vien=?')->execute([$id]);
        $db->prepare('DELETE g FROM giay_phep_lai_xe g JOIN tai_xe t ON t.ma=g.ma_tai_xe WHERE t.ma_tai_khoan=?')->execute([$id]);
        $db->prepare('DELETE FROM tai_xe WHERE ma_tai_khoan=?')->execute([$id]);
        $db->prepare('DELETE FROM tai_khoan_vai_tro WHERE ma_tai_khoan=?')->execute([$id]);
        $db->prepare('DELETE FROM tai_khoan WHERE ma=? AND ten_dang_nhap=?')->execute([$id,$username]);
    }
    $db->commit();
} catch (Throwable $e) { $db->rollBack(); throw $e; }
