<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require_once __DIR__.'/../core/Database.php';
$primary_config = require __DIR__.'/../config/config.php';
$primary_db = Database::connect($primary_config['database']);
$primary_db->beginTransaction();
try {
    $accounts = $primary_db->query("SELECT ma,ten_dang_nhap,ho_ten,trang_thai FROM tai_khoan WHERE ten_dang_nhap IN ('admin','sysadmin','quanly','manager') ORDER BY ma FOR UPDATE")->fetchAll();
    $by_name = array_column($accounts,null,'ten_dang_nhap');
    // Việc chuyển đổi chỉ thực hiện một lần khi bộ tên cũ vẫn còn.
    if (!isset($by_name['sysadmin'])) {
        $primary_db->commit();
        echo "Không còn tài khoản sysadmin cũ; không thay đổi tài khoản hoặc danh sách thành viên.\n";
        return;
    }
    if (!isset($by_name['admin']) || isset($by_name['quanly'])) throw new RuntimeException('Bộ tài khoản hiện tại không khớp dữ liệu cần chuyển đổi.');
    $manager_id = (int)$by_name['admin']['ma'];
    $admin_id = (int)$by_name['sysadmin']['ma'];
    $retired_id = isset($by_name['manager']) ? (int)$by_name['manager']['ma'] : null;
    $roles = $primary_db->query("SELECT ky_hieu,ma FROM vai_tro WHERE ky_hieu IN ('QUAN_LY','QUAN_TRI')")->fetchAll(PDO::FETCH_KEY_PAIR);
    if (count($roles)!==2) throw new RuntimeException('Thiếu vai trò quản lý hoặc quản trị.');
    $stmt=$primary_db->prepare("SELECT m.ma_thanh_vien FROM thanh_vien_quan_ly m JOIN tai_khoan a ON a.ma=m.ma_thanh_vien WHERE m.ma_quan_ly NOT IN (?,?) AND a.trang_thai<>'DA_XOA' AND a.ma NOT IN (?,?) AND NOT EXISTS (SELECT 1 FROM tai_khoan_vai_tro r JOIN vai_tro v ON v.ma=r.ma_vai_tro WHERE r.ma_tai_khoan=a.ma AND v.ky_hieu IN ('QUAN_TRI','QUAN_LY'))");
    $stmt->execute([$manager_id,$retired_id ?? $manager_id,$manager_id,$admin_id]);
    if ($stmt->fetch()) throw new RuntimeException('Có tài khoản đang thuộc quản lý khác; chưa tự chuyển thành viên.');
    $password=password_hash('Fleet@123',PASSWORD_DEFAULT);
    $primary_db->prepare("UPDATE tai_khoan SET ten_dang_nhap='quanly',ho_ten='Quản lý đội xe',trang_thai='HOAT_DONG',mat_khau_bam=?,ma_nguoi_duyet=COALESCE(ma_nguoi_duyet,?),duyet_luc=COALESCE(duyet_luc,NOW(6)),xoa_luc=NULL WHERE ma=?")->execute([$password,$admin_id,$manager_id]);
    $primary_db->prepare("UPDATE tai_khoan SET ten_dang_nhap='admin',ho_ten='Quản trị hệ thống',trang_thai='HOAT_DONG',mat_khau_bam=?,ma_nguoi_duyet=COALESCE(ma_nguoi_duyet,?),duyet_luc=COALESCE(duyet_luc,NOW(6)),xoa_luc=NULL WHERE ma=?")->execute([$password,$admin_id,$admin_id]);
    foreach ([$manager_id=>$roles['QUAN_LY'],$admin_id=>$roles['QUAN_TRI']] as $id=>$role) {
        $primary_db->prepare('DELETE FROM tai_khoan_vai_tro WHERE ma_tai_khoan=?')->execute([$id]);
        $primary_db->prepare('INSERT INTO tai_khoan_vai_tro (ma_tai_khoan,ma_vai_tro,ma_nguoi_cap) VALUES (?,?,?)')->execute([$id,$role,$admin_id]);
    }
    if ($retired_id) {
        $primary_db->prepare('UPDATE thanh_vien_quan_ly SET ma_quan_ly=? WHERE ma_quan_ly=?')->execute([$manager_id,$retired_id]);
        $primary_db->prepare("UPDATE tai_khoan SET trang_thai='DA_XOA',xoa_luc=NOW(6),mat_khau_bam=?,ma_xac_thuc_bam=NULL,ma_khoi_phuc_bam=NULL,het_han_khoi_phuc=NULL WHERE ma=?")->execute([password_hash(bin2hex(random_bytes(32)),PASSWORD_DEFAULT),$retired_id]);
        $primary_db->prepare('DELETE FROM tai_khoan_vai_tro WHERE ma_tai_khoan=?')->execute([$retired_id]);
    }
    $primary_db->prepare('DELETE FROM thanh_vien_quan_ly WHERE ma_thanh_vien IN (?,?)')->execute([$manager_id,$admin_id]);
    $primary_db->prepare("INSERT IGNORE INTO thanh_vien_quan_ly (ma_thanh_vien,ma_quan_ly) SELECT a.ma,? FROM tai_khoan a WHERE a.ma NOT IN (?,?) AND a.trang_thai IN ('HOAT_DONG','KHOA') AND EXISTS (SELECT 1 FROM tai_khoan_vai_tro r WHERE r.ma_tai_khoan=a.ma) AND NOT EXISTS (SELECT 1 FROM tai_khoan_vai_tro r JOIN vai_tro v ON v.ma=r.ma_vai_tro WHERE r.ma_tai_khoan=a.ma AND v.ky_hieu IN ('QUAN_TRI','QUAN_LY'))")->execute([$manager_id,$manager_id,$admin_id]);
    $detail=json_encode(['before'=>$accounts,'admin_id'=>$admin_id,'quanly_id'=>$manager_id,'retired_manager_id'=>$retired_id,'history'=>'Giữ nguyên mã tài khoản; lịch sử admin cũ thuộc quanly.'],JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR);
    $primary_db->prepare("INSERT INTO nhat_ky_he_thong (ma_tai_khoan,hanh_dong,bang_du_lieu,ma_ban_ghi,noi_dung) VALUES (?,'SPLIT_PRIMARY_ACCOUNTS','tai_khoan',?,?)")->execute([$admin_id,$manager_id,$detail]);
    $primary_db->commit();
    echo "Đã đổi admin cũ thành quanly (chỉ QUAN_LY), sysadmin thành admin (chỉ QUAN_TRI); chuyển danh sách thành viên và giữ nguyên lịch sử.\n";
} catch (Throwable $error) { $primary_db->rollBack(); throw $error; }
