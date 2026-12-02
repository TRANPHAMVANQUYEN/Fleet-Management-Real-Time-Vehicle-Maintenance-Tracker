<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') exit;
spl_autoload_register(function (string $class): void {
    foreach (['core','models','controllers'] as $dir) {
        $file = __DIR__."/../backend/$dir/$class.php";
        if (is_file($file)) { require_once $file; return; }
    }
});
// Mọi thao tác của model dùng savepoint trong một giao dịch ngoài và luôn rollback.
final class PendingAssignmentTestPDO extends PDO
{
    // Tạo savepoint để cô lập thao tác nghiệp vụ trong giao dịch kiểm thử.
    public function beginTransaction(): bool { $this->exec('SAVEPOINT pending_assignment_operation'); return true; }
    // Giải phóng savepoint sau thao tác kiểm thử mà vẫn giữ giao dịch bao ngoài.
    public function commit(): bool { $this->exec('RELEASE SAVEPOINT pending_assignment_operation'); return true; }
    // Hoàn tác thao tác về savepoint trong giao dịch kiểm thử.
    public function rollBack(): bool { $this->exec('ROLLBACK TO SAVEPOINT pending_assignment_operation'); return true; }
}
$config = require __DIR__.'/../backend/config/config.php';
date_default_timezone_set($config['timezone']);
$c = $config['database'];
$db = new PendingAssignmentTestPDO("mysql:host={$c['host']};port={$c['port']};dbname={$c['name']};charset=utf8mb4", $c['username'], $c['password'], [PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC,PDO::ATTR_EMULATE_PREPARES=>false]);
$db->exec("SET time_zone='+07:00'");
$db->exec('START TRANSACTION');
$count = 0;
// Kiểm tra điều kiện, ghi nhận kết quả đạt hoặc dừng khi điều kiện sai.
function check(bool $ok, string $message): void { global $count; if (!$ok) throw new RuntimeException($message); $count++; echo "PASS $message\n"; }
// Kiểm tra thao tác bị từ chối bằng lỗi kiểm tra dữ liệu như mong đợi.
function denied(callable $operation, string $message): void { try { $operation(); } catch (InvalidArgumentException $e) { check(true, $message); return; } throw new RuntimeException('Expected rejection: '.$message); }
try {
    $auth=new AuthModel($db);$controller=new FleetController($db);$fleet=new FleetModel($db);
    $find=function(string $name) use($auth,$db):array{$q=$db->prepare('SELECT ma FROM tai_khoan WHERE ten_dang_nhap=?');$q->execute([$name]);return $auth->find_user((int)$q->fetchColumn());};
    $dispatcher=$find('dispatcher');$manager=$find('quanly');
    foreach(['admin','accountant','garage','driver2'] as $name) foreach(['update_assignment','delete_assignment'] as $action) {
        http_response_code(200);denied(fn()=>$controller->handle($action,[],$find($name)),"$name denied $action");check(http_response_code()===403,'Permission enforced before validation');
    }
    $prefix='qa_pending_'.bin2hex(random_bytes(4));
    $group=(int)$db->query('SELECT ma FROM nhom_xe LIMIT 1')->fetchColumn();
    $type=(int)$db->query("SELECT ma_loai_xe FROM dieu_kien_giay_phep WHERE hang_duoc_phep='C' LIMIT 1")->fetchColumn();
    $drivers=[];$users=[];$vehicles=[];
    for($i=0;$i<3;$i++) {
        $username=$prefix.$i;
        (new MemberModel($db))->create(['username'=>$username,'password'=>'Test@12345','name'=>'Pending QA '.$i,'email'=>$username.'@test.local','role'=>'TAI_XE','group_id'=>$group,'phone'=>'0900123456','license'=>$username,'grade'=>'C','issued'=>'2020-01-01','expires'=>'2035-01-01'],$manager);
        $users[]=$auth->login($username,'Test@12345');
        $drivers[]=(int)$db->query('SELECT ma FROM tai_xe WHERE ma_tai_khoan='.(int)$users[$i]['ma'])->fetchColumn();
        $plate='QAP'.strtoupper(bin2hex(random_bytes(4))).$i;
        $db->prepare('INSERT INTO xe (ma_nhom_xe,ma_loai_xe,bien_so,so_khung,so_may) VALUES (?,?,?,?,?)')->execute([$group,$type,$plate,$plate.'F',$plate.'E']);$vehicles[]=(int)$db->lastInsertId();
        foreach(['DANG_KIEM','BAO_HIEM'] as $kind) $db->prepare('INSERT INTO giay_to_xe (ma_xe,loai,so_giay_to,ngay_cap,ngay_het_han) VALUES (?,?,?,?,?)')->execute([$vehicles[$i],$kind,$plate.$kind,'2020-01-01','2035-01-01']);
    }
    $input=['vehicle_id'=>$vehicles[0],'driver_id'=>$drivers[0],'start'=>date('Y-m-d H:i:s',time()+3600),'end'=>date('Y-m-d H:i:s',time()+7200),'route'=>'Pending edit QA'];
    $controller->handle('assign',$input,$dispatcher);
    $id=(int)$db->query('SELECT ma FROM phan_cong WHERE ma_xe='.$vehicles[0])->fetchColumn();
    $row=fn()=> $db->query("SELECT * FROM phan_cong WHERE ma=$id")->fetch();
    $update=function(array $extra=[]) use($row,$input,$id):array {return array_replace($input,['id'=>$id,'revision'=>OperationModel::assignment_revision($row())],$extra);};
    $old_revision=OperationModel::assignment_revision($row());
    check(array_column($fleet->snapshot($dispatcher)['assignments'],'revision','ma')[$id]===$old_revision,'Snapshot exposes revision of current assignment');
    $controller->handle('update_assignment',$update(['route'=>'Updated route']),$dispatcher);
    check($row()['ca_chuyen']==='Updated route' && $row()['trang_thai']==='CHO_XAC_NHAN' && $row()['xac_nhan_luc']===null,'Route edit keeps pending state');
    denied(fn()=>$controller->handle('update_assignment',array_replace($input,['id'=>$id,'revision'=>$old_revision]),$dispatcher),'Stale edit rejected');
    denied(fn()=>$controller->handle('delete_assignment',['id'=>$id,'revision'=>$old_revision],$dispatcher),'Stale deletion rejected');
    denied(fn()=>$controller->handle('confirm_assignment',['id'=>$id,'revision'=>$old_revision],$users[0]),'Driver cannot confirm stale displayed schedule');
    $controller->handle('update_assignment',$update(['vehicle_id'=>$vehicles[1],'driver_id'=>$drivers[1]]),$dispatcher);
    check((int)$row()['ma_xe']===$vehicles[1] && (int)$row()['ma_tai_xe']===$drivers[1],'Pending assignment can change vehicle and driver');
    check(!in_array($id,array_column($fleet->snapshot($users[0])['assignments'],'ma')),'Old driver no longer sees reassigned trip');
    check(in_array($id,array_column($fleet->snapshot($users[1])['assignments'],'ma')),'New driver sees changed pending assignment');
    denied(fn()=>$controller->handle('confirm_assignment',['id'=>$id],$users[0]),'Old driver cannot accept reassigned trip');
    $controller->handle('update_assignment',$update(['vehicle_id'=>$vehicles[1],'driver_id'=>$drivers[1]]),$dispatcher);
    check($row()['trang_thai']==='CHO_XAC_NHAN','Unchanged resources do not conflict with their own trip');
    $conflict=array_replace($input,['vehicle_id'=>$vehicles[2],'driver_id'=>$drivers[2]]);$controller->handle('assign',$conflict,$dispatcher);
    denied(fn()=>$controller->handle('update_assignment',$update(['vehicle_id'=>$vehicles[2],'driver_id'=>$drivers[1]]),$dispatcher),'Changed vehicle cannot overlap another assignment');
    denied(fn()=>$controller->handle('update_assignment',$update(['vehicle_id'=>$vehicles[1],'driver_id'=>$drivers[2]]),$dispatcher),'Changed driver cannot overlap another assignment');
    $db->exec("UPDATE xe SET trang_thai='KHONG_SAN_SANG' WHERE ma={$vehicles[0]}");
    denied(fn()=>$controller->handle('update_assignment',$update(),$dispatcher),'Unavailable vehicle rejected');
    $db->exec("UPDATE xe SET trang_thai='SAN_SANG' WHERE ma={$vehicles[0]}");
    $db->exec("UPDATE giay_phep_lai_xe SET ngay_het_han='2025-01-01' WHERE ma_tai_xe={$drivers[0]}");
    denied(fn()=>$controller->handle('update_assignment',$update(),$dispatcher),'Expired driver license rejected');
    $db->exec("UPDATE giay_phep_lai_xe SET ngay_het_han='2035-01-01' WHERE ma_tai_xe={$drivers[0]}");
    $db->exec("UPDATE giay_to_xe SET ngay_het_han='2025-01-01' WHERE ma_xe={$vehicles[0]} AND loai='BAO_HIEM'");
    denied(fn()=>$controller->handle('update_assignment',$update(),$dispatcher),'Expired vehicle documents rejected');
    $db->exec("UPDATE giay_to_xe SET ngay_het_han='2035-01-01' WHERE ma_xe={$vehicles[0]}");
    $db->exec("UPDATE tai_khoan SET trang_thai='KHOA' WHERE ma={$users[0]['ma']}");
    denied(fn()=>$controller->handle('update_assignment',$update(),$dispatcher),'Locked driver account rejected');
    $db->exec("UPDATE tai_khoan SET trang_thai='HOAT_DONG' WHERE ma={$users[0]['ma']}");
    $db->exec("UPDATE giay_phep_lai_xe SET hang='A1' WHERE ma_tai_xe={$drivers[0]}");
    denied(fn()=>$controller->handle('update_assignment',$update(),$dispatcher),'Incorrect license class rejected');
    $db->exec("UPDATE giay_phep_lai_xe SET hang='C' WHERE ma_tai_xe={$drivers[0]}");
    $item=(int)$db->query("SELECT ma FROM hang_muc_bao_duong WHERE ten<>'Khác' LIMIT 1")->fetchColumn();
    $garage=(int)$db->query('SELECT ma FROM gara WHERE hoat_dong=1 LIMIT 1')->fetchColumn();
    $controller->handle('create_request',['vehicle_id'=>$vehicles[0],'item_id'=>$item,'severity'=>'BINH_THUONG','description'=>'QA calendar conflict'],$manager);
    $request=(int)$db->query("SELECT ma FROM yeu_cau_bao_duong WHERE ma_xe={$vehicles[0]} ORDER BY ma DESC LIMIT 1")->fetchColumn();
    $controller->handle('transition',['id'=>$request,'step'=>'approve'],$manager);
    $controller->handle('transition',['id'=>$request,'step'=>'book','garage_id'=>$garage,'start'=>$input['start'],'end'=>$input['end']],$manager);
    denied(fn()=>$controller->handle('update_assignment',$update(),$dispatcher),'Vehicle maintenance appointment conflict rejected');
    $db->exec("UPDATE lich_hen_gara SET trang_thai='DA_HUY' WHERE ma_yeu_cau=$request");
    $db->exec("UPDATE yeu_cau_bao_duong SET trang_thai='DA_HUY' WHERE ma=$request");
    $missing=$update();unset($missing['revision']);
    denied(fn()=>$controller->handle('update_assignment',$missing,$dispatcher),'Edit without displayed revision rejected');
    denied(fn()=>$controller->handle('update_assignment',$update(['end'=>$input['start']]),$dispatcher),'Invalid time order rejected');
    denied(fn()=>$controller->handle('update_assignment',$update(['end'=>'2020-01-01 10:00:00','start'=>'2020-01-01 08:00:00']),$dispatcher),'Expired end time rejected on edit');
    $db->exec("UPDATE phan_cong SET trang_thai='CHO_XAC_NHAN',xac_nhan_luc=NOW() WHERE ma=$id");
    denied(fn()=>$controller->handle('delete_assignment',['id'=>$id,'revision'=>OperationModel::assignment_revision($row())],$dispatcher),'Recorded confirmation timestamp blocks delete even with inconsistent status');
    $db->exec("UPDATE phan_cong SET xac_nhan_luc=NULL WHERE ma=$id");
    $controller->handle('confirm_assignment',['id'=>$id,'revision'=>OperationModel::assignment_revision($row())],$users[1]);
    denied(fn()=>$controller->handle('update_assignment',$update(),$dispatcher),'Accepted assignment cannot be edited');
    denied(fn()=>$controller->handle('delete_assignment',['id'=>$id,'revision'=>OperationModel::assignment_revision($row())],$dispatcher),'Accepted assignment cannot be deleted');
    foreach(['DANG_THUC_HIEN','HOAN_TAT'] as $status) {
        $db->prepare('UPDATE phan_cong SET trang_thai=? WHERE ma=?')->execute([$status,$id]);
        denied(fn()=>$controller->handle('update_assignment',$update(),$dispatcher),"$status cannot be edited");
        denied(fn()=>$controller->handle('delete_assignment',['id'=>$id,'revision'=>OperationModel::assignment_revision($row())],$dispatcher),"$status cannot be deleted");
    }
    // Cancellation releases the same vehicle/driver/time slot without deleting history.
    $db->exec("UPDATE phan_cong SET trang_thai='CHO_XAC_NHAN',xac_nhan_luc=NULL,bat_dau=DATE_SUB(NOW(),INTERVAL 2 HOUR),ket_thuc=DATE_SUB(NOW(),INTERVAL 1 HOUR) WHERE ma=$id");
    $controller->handle('update_assignment',$update(['vehicle_id'=>$vehicles[1],'driver_id'=>$drivers[1]]),$manager);
    $current=$row();$slot=['vehicle_id'=>$current['ma_xe'],'driver_id'=>$current['ma_tai_xe'],'start'=>$current['bat_dau'],'end'=>$current['ket_thuc'],'route'=>'Slot released'];
    $slot['start']=substr($slot['start'],0,19);$slot['end']=substr($slot['end'],0,19);
    $controller->handle('delete_assignment',['id'=>$id,'revision'=>OperationModel::assignment_revision($row())],$dispatcher);
    check($row()['trang_thai']==='DA_HUY' && $row()['ly_do_huy']!==null,'Delete preserves cancelled assignment history');
    denied(fn()=>$controller->handle('confirm_assignment',['id'=>$id],$users[1]),'Cancelled assignment cannot be accepted');
    denied(fn()=>$controller->handle('delete_assignment',['id'=>$id,'revision'=>OperationModel::assignment_revision($row())],$dispatcher),'Repeated deletion rejected');
    $controller->handle('assign',$slot,$dispatcher);check(true,'Released vehicle and driver can be assigned in the same slot');
    $audit=$db->query("SELECT hanh_dong,noi_dung FROM nhat_ky_he_thong WHERE bang_du_lieu='phan_cong' AND ma_ban_ghi=$id ORDER BY ma DESC")->fetchAll();
    check(in_array('UPDATE_PENDING_ASSIGNMENT',array_column($audit,'hanh_dong')) && in_array('DELETE_PENDING_ASSIGNMENT',array_column($audit,'hanh_dong')),'Edit and delete are audited');
    $details=json_decode($audit[0]['noi_dung'],true);check(isset($details['before'],$details['after']),'Audit retains before and after schedule');
    echo "PASS: $count pending assignment checks; all test data rolled back.\n";
} finally { $db->exec('ROLLBACK'); }
