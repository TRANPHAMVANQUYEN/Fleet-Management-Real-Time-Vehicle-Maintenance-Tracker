<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
spl_autoload_register(function (string $class): void {
    foreach (['core','models','controllers'] as $dir) {
        $file=__DIR__.'/../backend/'.$dir.'/'.basename($class).'.php';
        if (is_file($file)) { require_once $file; return; }
    }
});
// Savepoints keep all fixtures and audit entries inside one rolled-back test.
final class AssignmentTestPDO extends PDO {
    private int $depth=0;
    // Tạo savepoint để cô lập thao tác nghiệp vụ trong giao dịch kiểm thử.
    public function beginTransaction(): bool {
        if ($this->depth===0) { $result=parent::beginTransaction(); $this->depth=1; return $result; }
        $this->exec('SAVEPOINT assignment_test_'.$this->depth); $this->depth++; return true;
    }
    // Giải phóng savepoint sau thao tác kiểm thử mà vẫn giữ giao dịch bao ngoài.
    public function commit(): bool {
        $this->depth--;
        if ($this->depth===0) return parent::commit();
        $this->exec('RELEASE SAVEPOINT assignment_test_'.$this->depth); return true;
    }
    // Hoàn tác thao tác về savepoint trong giao dịch kiểm thử.
    public function rollBack(): bool {
        $this->depth--;
        if ($this->depth===0) return parent::rollBack();
        $this->exec('ROLLBACK TO SAVEPOINT assignment_test_'.$this->depth); return true;
    }
}
$config=require __DIR__.'/../backend/config/config.php';
date_default_timezone_set($config['timezone']);
$c=$config['database'];
$db=new AssignmentTestPDO("mysql:host={$c['host']};port={$c['port']};dbname={$c['name']};charset=utf8mb4",$c['username'],$c['password'],[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC,PDO::ATTR_EMULATE_PREPARES=>false]);
$db->exec("SET time_zone='+07:00'");
// Kiểm tra điều kiện, ghi nhận kết quả đạt hoặc dừng khi điều kiện sai.
function check(bool $condition,string $message): void { if (!$condition) throw new RuntimeException($message); }
// Kiểm tra thao tác bị từ chối và mã lỗi phù hợp với trường hợp kiểm thử.
function rejected(callable $operation,?int $status=null): void {
    http_response_code(200);
    try { $operation(); } catch (InvalidArgumentException $error) {
        if ($status!==null) check(http_response_code()===$status,'Sai mã phân quyền');
        return;
    }
    throw new RuntimeException('Thao tác phải bị từ chối nhưng đã thành công');
}
$insert=function(string $table,array $values) use($db): int {
    $db->prepare('INSERT INTO '.$table.' ('.implode(',',array_keys($values)).') VALUES ('.implode(',',array_fill(0,count($values),'?')).')')->execute(array_values($values));
    return (int)$db->lastInsertId();
};
$db->beginTransaction();
try {
    $adminId=(int)$db->query("SELECT ma FROM tai_khoan WHERE ten_dang_nhap='quanly'")->fetchColumn();
    $admin=(new AuthModel($db))->find_user($adminId);
    $group=(int)$db->query('SELECT ma FROM nhom_xe ORDER BY ma LIMIT 1')->fetchColumn();
    $type=(int)$db->query("SELECT l.ma FROM loai_xe l JOIN dieu_kien_giay_phep d ON d.ma_loai_xe=l.ma WHERE d.hang_duoc_phep='C' LIMIT 1")->fetchColumn();
    $role=(int)$db->query("SELECT ma FROM vai_tro WHERE ky_hieu='TAI_XE'")->fetchColumn();
    $tag='qa_confirm_'.bin2hex(random_bytes(4));
    $drivers=[];$users=[];
    foreach ([1,2] as $number) {
        $account=$insert('tai_khoan',['ten_dang_nhap'=>$tag.$number,'mat_khau_bam'=>password_hash('Test@12345',PASSWORD_DEFAULT),'ho_ten'=>'Kiểm thử xác nhận','thu_dien_tu'=>$tag.$number.'@test.local','trang_thai'=>'HOAT_DONG','ma_nguoi_duyet'=>$adminId,'duyet_luc'=>date('Y-m-d H:i:s')]);
        $insert('tai_khoan_vai_tro',['ma_tai_khoan'=>$account,'ma_vai_tro'=>$role,'ma_nguoi_cap'=>$adminId]);
        $driver=$insert('tai_xe',['ma_nhom_xe'=>$group,'ma_tai_khoan'=>$account,'ho_ten'=>'Kiểm thử xác nhận']);
        $insert('giay_phep_lai_xe',['ma_tai_xe'=>$driver,'so_giay_phep'=>$tag.$number,'hang'=>'C','ngay_cap'=>date('Y-m-d',strtotime('-1 year')),'ngay_het_han'=>date('Y-m-d',strtotime('+2 years'))]);
        $drivers[]=$driver;$users[]=(new AuthModel($db))->find_user($account);
    }
    $vehicle=$insert('xe',['ma_nhom_xe'=>$group,'ma_loai_xe'=>$type,'bien_so'=>'QA'.bin2hex(random_bytes(4)),'so_khung'=>$tag,'so_may'=>$tag,'nam_san_xuat'=>2024]);
    foreach (['DANG_KIEM','BAO_HIEM'] as $document) $insert('giay_to_xe',['ma_xe'=>$vehicle,'loai'=>$document,'so_giay_to'=>$tag.$document,'ngay_cap'=>date('Y-m-d',strtotime('-1 month')),'ngay_het_han'=>date('Y-m-d',strtotime('+1 year'))]);
    $controller=new FleetController($db);
    $input=['vehicle_id'=>$vehicle,'driver_id'=>$drivers[0],'start'=>date('Y-m-d H:i:s',time()-60),'end'=>date('Y-m-d H:i:s',time()+7200),'route'=>$tag];
    $controller->handle('assign',$input,$admin);
    $trip=$db->query('SELECT * FROM phan_cong WHERE ma_xe='.$vehicle)->fetch();
    check($trip['trang_thai']==='CHO_XAC_NHAN' && $trip['xac_nhan_luc']===null,'Phân công mới phải chờ xác nhận');
    check($db->query('SELECT trang_thai FROM xe WHERE ma='.$vehicle)->fetchColumn()==='SAN_SANG','Xe chưa được xác nhận không được đánh dấu đã nhận');
    $snapshot=(new FleetModel($db))->snapshot($users[0]);
    check(in_array($trip['ma'],array_column($snapshot['assignments'],'ma')),'Tài xế phải nhìn thấy phân công chờ');
    check(count($snapshot['vehicles'])===1 && (int)$snapshot['vehicles'][0]['ma']===$vehicle,'Tài xế chỉ được xem xe được phân công');
    check(count((new FleetModel($db))->snapshot($admin)['vehicles'])>1,'Quản lý phải xem được toàn bộ xe');
    rejected(fn()=>$controller->handle('finish_assignment',['id'=>$trip['ma']],$admin));
    rejected(fn()=>$controller->handle('log_mileage',['vehicle_id'=>$vehicle,'start_odo'=>0,'end_odo'=>1],$users[0]));
    rejected(fn()=>$controller->handle('record_fuel',['vehicle_id'=>$vehicle,'litres'=>1,'amount'=>1,'reference'=>$tag],$users[0]));
    rejected(fn()=>$controller->handle('assign',[...$input,'driver_id'=>$drivers[1]],$admin));
    rejected(fn()=>$controller->handle('confirm_assignment',['id'=>$trip['ma']],$admin),403);
    rejected(fn()=>$controller->handle('confirm_assignment',['id'=>$trip['ma']],$users[1]),403);
    $db->exec("UPDATE xe SET trang_thai='DANG_BAO_DUONG' WHERE ma=$vehicle");
    rejected(fn()=>$controller->handle('confirm_assignment',['id'=>$trip['ma']],$users[0]));
    $db->exec("UPDATE xe SET trang_thai='SAN_SANG' WHERE ma=$vehicle");
    $controller->handle('confirm_assignment',['id'=>$trip['ma']],$users[0]);
    $accepted=$db->query('SELECT * FROM phan_cong WHERE ma='.(int)$trip['ma'])->fetch();
    check($accepted['trang_thai']==='DA_XAC_NHAN' && $accepted['xac_nhan_luc']!==null,'Phải lưu trạng thái và thời điểm nhận chuyến');
    check($db->query('SELECT trang_thai FROM xe WHERE ma='.$vehicle)->fetchColumn()==='DA_PHAN_CONG','Xe được nhận phải cập nhật trạng thái');
    rejected(fn()=>$controller->handle('confirm_assignment',['id'=>$trip['ma']],$users[0]));
    rejected(fn()=>$controller->handle('log_mileage',['vehicle_id'=>$vehicle,'start_odo'=>0,'end_odo'=>1],$users[0]));
    rejected(fn()=>$controller->handle('log_mileage',['vehicle_id'=>$vehicle,'assignment_id'=>$trip['ma'],'start_odo'=>0,'end_odo'=>1],$users[1]));
    $otherVehicle=$db->query('SELECT ma,odo_hien_tai FROM xe WHERE ma<>'.$vehicle.' LIMIT 1')->fetch();
    rejected(fn()=>$controller->handle('log_mileage',['vehicle_id'=>$otherVehicle['ma'],'assignment_id'=>$trip['ma'],'start_odo'=>$otherVehicle['odo_hien_tai'],'end_odo'=>(float)$otherVehicle['odo_hien_tai']+1],$admin),403);
    $controller->handle('log_mileage',['vehicle_id'=>$vehicle,'assignment_id'=>$trip['ma'],'start_odo'=>0,'end_odo'=>1],$users[0]);
    $record=$db->query('SELECT * FROM nhat_ky_quang_duong WHERE ma_xe='.$vehicle)->fetch();
    check((int)$record['ma_phan_cong']===(int)$trip['ma'],'Bản ghi km phải gắn đúng chuyến');
    check((float)$db->query('SELECT odo_hien_tai FROM xe WHERE ma='.$vehicle)->fetchColumn()===1.0,'Công tơ phải cập nhật ngay sau khi ghi');
    rejected(fn()=>$controller->handle('log_mileage',['vehicle_id'=>$vehicle,'assignment_id'=>$trip['ma'],'start_odo'=>0,'end_odo'=>2],$users[0]));
    $controller->handle('log_mileage',['vehicle_id'=>$vehicle,'assignment_id'=>$trip['ma'],'start_odo'=>1,'end_odo'=>2],$users[0]);
    $controller->handle('log_mileage',['vehicle_id'=>$vehicle,'start_odo'=>2,'end_odo'=>3],$admin);
    check((float)$db->query('SELECT odo_hien_tai FROM xe WHERE ma='.$vehicle)->fetchColumn()===3.0,'Quản trị vẫn ghi trực tiếp được cho xe');
    $controller->handle('finish_assignment',['id'=>$trip['ma']],$admin);
    check($db->query('SELECT trang_thai FROM phan_cong WHERE ma='.(int)$trip['ma'])->fetchColumn()==='HOAN_TAT','Hoàn tất sau khi nhận chuyến');
    echo "PASS: xác nhận đúng tài xế; giới hạn xe được xem; ghi km gắn đúng chuyến, chặn chuyến/xe sai và công tơ cũ; cập nhật công tơ liên tiếp; quản lý xem toàn đội và ghi trực tiếp; hoàn tất sau xác nhận. Dữ liệu thử được rollback.\n";
} finally { $db->rollBack(); }
