<?php
declare(strict_types=1);

// Additive migration and repeatable demo enrichment: never clears existing data.
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require_once __DIR__ . '/../core/Database.php';
$config = require __DIR__ . '/../config/config.php';
date_default_timezone_set($config['timezone']);
$db = Database::connect($config['database']);
require __DIR__ . '/upgrade-account-actions.php';
require __DIR__ . '/upgrade-maintenance-images.php';
require __DIR__ . '/upgrade-assignment-confirmation.php';
require __DIR__ . '/upgrade-manager-members.php';
require __DIR__ . '/upgrade-primary-accounts.php';
foreach (['tai_khoan' => ['avatar_url'], 'tai_xe' => ['avatar_url'], 'xe' => ['image_url','model_name']] as $table => $columns) {
    foreach ($columns as $column) {
        $check = $db->prepare('SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? AND COLUMN_NAME=?');
        $check->execute([$table,$column]);
        if (!(int) $check->fetchColumn()) $db->exec("ALTER TABLE `$table` ADD `$column` VARCHAR(255) NULL");
    }
}
require __DIR__ . '/normalize-driver-accounts.php';
$db->beginTransaction();
try {
    $admin = $db->query("SELECT ma FROM tai_khoan WHERE ten_dang_nhap='admin'")->fetchColumn();
    $group = $db->query('SELECT ma FROM nhom_xe ORDER BY ma LIMIT 1')->fetchColumn();
    if (!$admin || !$group) throw new RuntimeException('Hãy chạy seed.php trước khi bổ sung dữ liệu giao diện.');
    $roles = $db->query('SELECT ky_hieu,ma FROM vai_tro')->fetchAll(PDO::FETCH_KEY_PAIR);
    $accounts = [
        ['admin','Quản trị hệ thống','QUAN_TRI','sysadmin'],
        ['quanly','Quản lý đội xe','QUAN_LY','manager'],
        ['dispatcher','Trần Minh Điều','DIEU_PHOI','dispatcher'],
        ['accountant','Lê Thu Hà','KE_TOAN','accountant'],
        ['garage','Gara An Phát','GARA','garage'],
        ['driver1','Nguyễn Văn An','TAI_XE','driver-an'],
        ['driver2','Trần Quốc Bình','TAI_XE','driver-binh'],
        ['driver3','Lê Minh Châu','TAI_XE','driver-chau'],
        ['driver4','Phạm Tiến Dũng','TAI_XE','driver-dung'],
        ['driver5','Hoàng Gia Huy','TAI_XE','driver-huy'],
        ['driver6','Võ Quốc Khánh','TAI_XE','driver-khanh'],
        ['driver7','Nguyễn Hữu Phúc','TAI_XE','driver-phuc'],
        ['driver8','Trần Đức Long','TAI_XE','driver-long'],
        ['driver9','Đặng Minh Khang','TAI_XE','driver-khang'],
        ['driver10','Bùi Thanh Sơn','TAI_XE','driver-son'],
    ];
    foreach ($accounts as $index => [$username,$name,$role,$avatar]) {
        $stmt = $db->prepare('SELECT ma FROM tai_khoan WHERE ten_dang_nhap=?');
        $stmt->execute([$username]);
        $id = $stmt->fetchColumn();
        if (!$id) {
            $garage = $role === 'GARA' ? $db->query('SELECT ma FROM gara ORDER BY ma LIMIT 1')->fetchColumn() : null;
            $db->prepare("INSERT INTO tai_khoan (ten_dang_nhap,mat_khau_bam,ho_ten,thu_dien_tu,trang_thai,ma_nguoi_duyet,duyet_luc,ma_gara) VALUES (?,?,?,?,'HOAT_DONG',?,NOW(),?)")
                ->execute([$username,password_hash('Fleet@123',PASSWORD_DEFAULT),$name,$username.'@fleet.local',$admin,$garage]);
            $id = $db->lastInsertId();
            $db->prepare('INSERT INTO tai_khoan_vai_tro (ma_tai_khoan,ma_vai_tro,ma_nguoi_cap) VALUES (?,?,?)')->execute([$id,$roles[$role],$admin]);
        }
        $path = 'data/avatars/'.$avatar.'.jpg';
        $db->prepare("UPDATE tai_khoan SET avatar_url=? WHERE ma=? AND (avatar_url IS NULL OR avatar_url='')")->execute([$path,$id]);
        if ($role !== 'TAI_XE') continue;
        $stmt = $db->prepare('SELECT ma,ma_tai_khoan FROM tai_xe WHERE ma_tai_khoan=? OR (ho_ten=? AND ma_tai_khoan IS NULL) ORDER BY ma LIMIT 1');
        $stmt->execute([$id,$name]);
        $driver = $stmt->fetch();
        if ($driver) {
            $driverId = $driver['ma'];
            $db->prepare("UPDATE tai_xe SET ma_tai_khoan=?, avatar_url=COALESCE(NULLIF(avatar_url,''),?) WHERE ma=?")->execute([$id,$path,$driverId]);
        } else {
            $db->prepare('INSERT INTO tai_xe (ma_nhom_xe,ma_tai_khoan,ho_ten,dien_thoai,avatar_url) VALUES (?,?,?,?,?)')->execute([$group,$id,$name,'09012345'.str_pad((string)$index,2,'0',STR_PAD_LEFT),$path]);
            $driverId = $db->lastInsertId();
        }
        $stmt = $db->prepare('SELECT ma FROM giay_phep_lai_xe WHERE ma_tai_xe=?');
        $stmt->execute([$driverId]);
        if (!$stmt->fetchColumn()) {
            $db->prepare("INSERT INTO giay_phep_lai_xe (ma_tai_xe,so_giay_phep,hang,ngay_cap,ngay_het_han) VALUES (?,?,'C',?,?)")
                ->execute([$driverId,'GPLX-UI-'.$driverId,date('Y-m-d',strtotime('-1 year')),date('Y-m-d',strtotime('+4 years'))]);
        }
    }
    // Only assign reference photos to the original seed vehicles.
    foreach (['51C12345','51D67890','50H24680','51C88999'] as $index => $plate) {
        $model = $index === 1 ? 'Toyota Hilux' : 'Isuzu NPR';
        $image = 'data/vehicles/'.($index === 1 ? 'toyota-hilux' : 'isuzu-npr').'.jpg';
        $db->prepare("UPDATE xe SET image_url=?,model_name=? WHERE bien_so=? AND (image_url IS NULL OR image_url='')")->execute([$image,$model,$plate]);
    }
    // Mark sample illustrations explicitly; never fabricate photos for other requests.
    $image = json_encode([['url'=>'data/maintenance/brake.svg','caption'=>'Ảnh minh họa hệ thống phanh — dữ liệu mẫu']],JSON_UNESCAPED_UNICODE);
    $db->prepare("UPDATE yeu_cau_bao_duong SET anh=? WHERE mo_ta='Kiểm tra tiếng kêu khi đạp phanh.' AND anh IS NULL")->execute([$image]);
    $vehicleTypes = $db->query('SELECT ten,ma FROM loai_xe')->fetchAll(PDO::FETCH_KEY_PAIR);
    $oilRule = $db->query("SELECT q.ma FROM quy_tac_bao_duong q JOIN hang_muc_bao_duong h ON h.ma=q.ma_hang_muc WHERE h.ten='Thay dầu động cơ' ORDER BY q.ma LIMIT 1")->fetchColumn();
    foreach ([
        ['51C45678','Isuzu NPR','Xe tải','isuzu-npr',2024,24200],
        ['51D13579','Toyota Hilux','Xe bán tải','toyota-hilux',2023,36500],
        ['50H97531','Isuzu NPR','Xe tải','isuzu-npr',2025,12800],
        ['51D86420','Toyota Hilux','Xe bán tải','toyota-hilux',2024,18600],
    ] as [$plate,$model,$type,$photo,$year,$odo]) {
        $query = $db->prepare('SELECT ma FROM xe WHERE bien_so=?');
        $query->execute([$plate]);
        if ($query->fetchColumn()) continue;
        $db->prepare('INSERT INTO xe (ma_nhom_xe,ma_loai_xe,bien_so,so_khung,so_may,nam_san_xuat,odo_hien_tai,so_km_tich_luy,gio_van_hanh,so_do_luc,image_url,model_name) VALUES (?,?,?,?,?,?,?,?,?,NOW(),?,?)')
            ->execute([$group,$vehicleTypes[$type],$plate,'FRAME-UI-'.$plate,'ENGINE-UI-'.$plate,$year,$odo,$odo,round($odo/45),'data/vehicles/'.$photo.'.jpg',$model]);
        $vehicleId = $db->lastInsertId();
        foreach (['DANG_KIEM','BAO_HIEM'] as $document) {
            $db->prepare('INSERT INTO giay_to_xe (ma_xe,loai,so_giay_to,ngay_cap,ngay_het_han) VALUES (?,?,?,?,?)')
                ->execute([$vehicleId,$document,'UI-'.$document.'-'.$plate,date('Y-m-d',strtotime('-1 month')),date('Y-m-d',strtotime('+11 months'))]);
        }
        if ($oilRule) $db->prepare('INSERT INTO ap_dung_bao_duong (ma_xe,ma_quy_tac,moc_km,moc_ngay,moc_gio) VALUES (?,?,?,?,?)')
            ->execute([$vehicleId,$oilRule,floor($odo/10000)*10000,date('Y-m-d',strtotime('-2 months')),0]);
    }
    $db->commit();
    echo "Đã bổ sung dữ liệu mẫu: driver1–driver10, đầy đủ ảnh hồ sơ; 8 xe có ảnh, giấy tờ và lịch bảo dưỡng.\n";
} catch (Throwable $error) {
    $db->rollBack();
    throw $error;
}
