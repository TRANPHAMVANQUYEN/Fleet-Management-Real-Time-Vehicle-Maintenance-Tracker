<?php
declare(strict_types=1);

// Chỉ chạy bằng dòng lệnh để tránh tạo dữ liệu mẫu từ trình duyệt.
if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}
require __DIR__ . '/../core/Database.php';
$config = require __DIR__ . '/../config/config.php';
date_default_timezone_set($config['timezone']);
$database = Database::connect($config['database']);
if ((int) $database->query('SELECT COUNT(*) FROM tai_khoan')->fetchColumn() > 0
    || (int) $database->query('SELECT COUNT(*) FROM xe')->fetchColumn() > 0) {
    require __DIR__ . '/upgrade-ui.php';
    exit("Đã giữ nguyên dữ liệu cũ và bổ sung dữ liệu giao diện còn thiếu.\n");
}
$database->beginTransaction();
try {
    $insert = function (string $table, array $values) use ($database): int {
        $columns = implode(',', array_keys($values));
        $placeholders = implode(',', array_fill(0, count($values), '?'));
        $database->prepare("INSERT INTO {$table} ({$columns}) VALUES ({$placeholders})")->execute(array_values($values));
        return (int) $database->lastInsertId();
    };
    foreach (['QUAN_LY'=>'Quản lý đội xe','TAI_XE'=>'Tài xế','DIEU_PHOI'=>'Điều phối viên','KE_TOAN'=>'Kế toán','QUAN_TRI'=>'Quản trị viên hệ thống','GARA'=>'Đại diện gara đối tác'] as $code => $name) {
        $database->prepare('INSERT IGNORE INTO vai_tro (ky_hieu,ten) VALUES (?,?)')->execute([$code,$name]);
    }
    foreach (['NHIEN_LIEU'=>'Nhiên liệu','SUA_CHUA'=>'Sửa chữa','BAO_DUONG'=>'Bảo dưỡng','CAU_DUONG'=>'Cầu đường','BAO_HIEM'=>'Bảo hiểm','KHAU_HAO'=>'Khấu hao','KHAC'=>'Chi phí khác'] as $code => $name) {
        $database->prepare('INSERT IGNORE INTO loai_chi_phi (ky_hieu,ten) VALUES (?,?)')->execute([$code,$name]);
    }
    $group_id = $insert('nhom_xe', ['ten' => 'Đội xe vận tải', 'mo_ta' => 'Dữ liệu mẫu cho Topic 17']);
    $truck_id = $insert('loai_xe', ['ten' => 'Xe tải', 'dinh_muc_nhien_lieu' => 12]);
    $van_id = $insert('loai_xe', ['ten' => 'Xe bán tải', 'dinh_muc_nhien_lieu' => 9]);
    $insert('dieu_kien_giay_phep', ['ma_loai_xe' => $truck_id, 'hang_duoc_phep' => 'C']);
    $insert('dieu_kien_giay_phep', ['ma_loai_xe' => $van_id, 'hang_duoc_phep' => 'C']);
    $garage_id = $insert('gara', ['ten' => 'Gara An Phát', 'dia_chi' => 'TP. Hồ Chí Minh', 'dien_thoai' => '0901234567']);
    $admin_id = $insert('tai_khoan', ['ten_dang_nhap' => 'admin', 'mat_khau_bam' => password_hash('Fleet@123', PASSWORD_DEFAULT), 'ho_ten' => 'Quản trị hệ thống', 'thu_dien_tu' => 'admin@fleet.local']);
    $database->prepare("UPDATE tai_khoan SET trang_thai='HOAT_DONG', ma_nguoi_duyet=?, duyet_luc=NOW() WHERE ma=?")->execute([$admin_id, $admin_id]);
    $role_ids = $database->query('SELECT ky_hieu, ma FROM vai_tro')->fetchAll(PDO::FETCH_KEY_PAIR);
    foreach (['QUAN_TRI'] as $role) {
        $insert('tai_khoan_vai_tro', ['ma_tai_khoan' => $admin_id, 'ma_vai_tro' => $role_ids[$role], 'ma_nguoi_cap' => $admin_id]);
    }
    $account_ids = [];
    foreach (['driver1' => ['Nguyễn Văn An','TAI_XE'], 'dispatcher' => ['Trần Minh Điều','DIEU_PHOI'], 'accountant' => ['Lê Thu Hà','KE_TOAN'], 'garage' => ['Gara An Phát','GARA']] as $username => [$name, $role]) {
        $account_id = $insert('tai_khoan', ['ten_dang_nhap' => $username, 'mat_khau_bam' => password_hash('Fleet@123', PASSWORD_DEFAULT), 'ho_ten' => $name, 'thu_dien_tu' => $username . '@fleet.local', 'trang_thai' => 'HOAT_DONG', 'ma_nguoi_duyet' => $admin_id, 'duyet_luc' => date('Y-m-d H:i:s'), 'ma_gara' => $role === 'GARA' ? $garage_id : null]);
        $insert('tai_khoan_vai_tro', ['ma_tai_khoan' => $account_id, 'ma_vai_tro' => $role_ids[$role], 'ma_nguoi_cap' => $admin_id]);
        $account_ids[$username] = $account_id;
    }
    $driver_ids = [];
    foreach (['Nguyễn Văn An','Trần Quốc Bình','Lê Minh Châu'] as $index => $name) {
        $driver_id = $insert('tai_xe', ['ma_nhom_xe' => $group_id, 'ma_tai_khoan' => $index === 0 ? $account_ids['driver1'] : null, 'ho_ten' => $name, 'dien_thoai' => '090123456' . $index]);
        $insert('giay_phep_lai_xe', ['ma_tai_xe' => $driver_id, 'so_giay_phep' => 'GPLX-DEMO-' . $index, 'hang' => 'C', 'ngay_cap' => date('Y-m-d', strtotime('-1 year')), 'ngay_het_han' => date('Y-m-d', strtotime('+5 years'))]);
        $driver_ids[] = $driver_id;
    }
    $oil_id = $insert('hang_muc_bao_duong', ['ten' => 'Thay dầu động cơ']);
    $brake_id = $insert('hang_muc_bao_duong', ['ten' => 'Kiểm tra hệ thống phanh']);
    $insert('hang_muc_bao_duong', ['ten' => 'Kiểm tra lốp xe']);
    $rule_id = $insert('quy_tac_bao_duong', ['ma_hang_muc' => $oil_id, 'ten' => 'Thay dầu định kỳ', 'chu_ky_km' => 10000, 'chu_ky_thang' => 6, 'nhac_truoc_km' => 200, 'nhac_truoc_ngay' => 7]);
    $vehicles = [];
    foreach ([['51C12345',49800], ['51D67890',32000], ['50H24680',61200], ['51C88999',18500]] as $index => [$plate, $odo]) {
        $vehicle_id = $insert('xe', ['ma_nhom_xe' => $group_id, 'ma_loai_xe' => $index === 1 ? $van_id : $truck_id, 'bien_so' => $plate, 'so_khung' => 'FRAME-DEMO-' . $index, 'so_may' => 'ENGINE-DEMO-' . $index, 'nam_san_xuat' => 2022 + ($index % 3), 'odo_hien_tai' => $odo, 'so_km_tich_luy' => $odo, 'gio_van_hanh' => 800 + $index * 100, 'so_do_luc' => date('Y-m-d H:i:s')]);
        foreach (['DANG_KIEM','BAO_HIEM'] as $document) {
            $insert('giay_to_xe', ['ma_xe' => $vehicle_id, 'loai' => $document, 'so_giay_to' => $document . '-' . $index, 'ngay_cap' => date('Y-m-d', strtotime('-1 month')), 'ngay_het_han' => date('Y-m-d', strtotime('+11 months'))]);
        }
        $insert('ap_dung_bao_duong', ['ma_xe' => $vehicle_id, 'ma_quy_tac' => $rule_id, 'moc_km' => floor($odo / 10000) * 10000, 'moc_ngay' => date('Y-m-d', strtotime('-3 months')), 'moc_gio' => 500]);
        $insert('nhat_ky_quang_duong', ['ma_xe' => $vehicle_id, 'ma_nguoi_ghi' => $admin_id, 'nguon' => 'THU_CONG', 'do_luc' => date('Y-m-d H:i:s', strtotime('-15 days')), 'odo' => $odo - 500, 'so_km_tich_luy' => $odo - 500]);
        $insert('nhat_ky_quang_duong', ['ma_xe' => $vehicle_id, 'ma_nguoi_ghi' => $admin_id, 'nguon' => 'THU_CONG', 'do_luc' => date('Y-m-d H:i:s', strtotime('-1 day')), 'odo' => $odo, 'so_km_tich_luy' => $odo]);
        foreach ([[-15, $odo - 500, 50], [-1, $odo, 60]] as $position => [$days, $km, $litres]) {
            $reference = 'DEMO-FUEL-' . $index . '-' . $position;
            $time = date('Y-m-d H:i:s', strtotime($days . ' days'));
            $fuel_id = $insert('nap_nhien_lieu', ['ma_xe' => $vehicle_id, 'ma_nguoi_ghi' => $admin_id, 'ma_nguon' => $reference, 'nap_luc' => $time, 'so_km_tich_luy' => $km, 'so_lit' => $litres, 'so_tien' => $litres * 23000, 'day_binh' => 1]);
            $expense_type = $database->query("SELECT ma FROM loai_chi_phi WHERE ky_hieu='NHIEN_LIEU'")->fetchColumn();
            $insert('chi_phi', ['ma_xe' => $vehicle_id, 'ma_loai' => $expense_type, 'ma_lan_nap' => $fuel_id, 'ma_nguoi_ghi' => $admin_id, 'ma_nguoi_doi_soat' => $admin_id, 'ma_nguon' => 'FUEL-' . $reference, 'phat_sinh_luc' => $time, 'so_tien' => $litres * 23000, 'doi_soat' => 1, 'dien_giai' => 'Nhiên liệu mẫu']);
        }
        $vehicles[] = $vehicle_id;
    }
    $insert('phan_cong', ['ma_xe' => $vehicles[1], 'ma_tai_xe' => $driver_ids[0], 'ma_nguoi_tao' => $admin_id, 'ca_chuyen' => 'Giao hàng nội thành', 'bat_dau' => date('Y-m-d H:i:s', strtotime('-1 hour')), 'ket_thuc' => date('Y-m-d H:i:s', strtotime('+6 hours'))]);
    $database->prepare("UPDATE xe SET trang_thai='DA_PHAN_CONG' WHERE ma=?")->execute([$vehicles[1]]);
    $insert('yeu_cau_bao_duong', ['ma_xe' => $vehicles[2], 'ma_hang_muc' => $brake_id, 'ma_nguoi_tao' => $admin_id, 'mo_ta' => 'Kiểm tra tiếng kêu khi đạp phanh.', 'muc_do' => 'BINH_THUONG']);
    $database->commit();
    echo "Đã thêm 4 xe, 3 tài xế và dữ liệu vận hành mẫu. Tài khoản: admin / Fleet@123\n";
} catch (Throwable $error) {
    $database->rollBack();
    throw $error;
}
require __DIR__ . '/upgrade-ui.php';
