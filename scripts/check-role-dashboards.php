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
final class RoleDashboardTestPDO extends PDO
{
    // Tạo savepoint để cô lập thao tác nghiệp vụ trong giao dịch kiểm thử.
    public function beginTransaction(): bool { $this->exec('SAVEPOINT role_dashboard_operation'); return true; }
    // Giải phóng savepoint sau thao tác kiểm thử mà vẫn giữ giao dịch bao ngoài.
    public function commit(): bool { $this->exec('RELEASE SAVEPOINT role_dashboard_operation'); return true; }
    // Hoàn tác thao tác về savepoint trong giao dịch kiểm thử.
    public function rollBack(): bool { $this->exec('ROLLBACK TO SAVEPOINT role_dashboard_operation'); return true; }
}
$config = require __DIR__.'/../backend/config/config.php';
date_default_timezone_set($config['timezone']);
$c = $config['database'];
$db = new RoleDashboardTestPDO("mysql:host={$c['host']};port={$c['port']};dbname={$c['name']};charset=utf8mb4", $c['username'], $c['password'], [PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC,PDO::ATTR_EMULATE_PREPARES=>false]);
$db->exec("SET time_zone='+07:00'");
$db->exec('START TRANSACTION');
$count = 0;
// Kiểm tra điều kiện, ghi nhận kết quả đạt hoặc dừng khi điều kiện sai.
function check(bool $ok, string $message): void { global $count; if (!$ok) throw new RuntimeException($message); $count++; echo "PASS $message\n"; }
// Kiểm tra thao tác bị từ chối bằng lỗi kiểm tra dữ liệu như mong đợi.
function denied(callable $operation, string $message): void { try { $operation(); } catch (InvalidArgumentException $e) { check(true, $message); return; } throw new RuntimeException('Expected rejection: '.$message); }
try {
    $auth=new AuthModel($db);$fleet=new FleetModel($db);$controller=new FleetController($db);
    $manager=$auth->find_user((int)$db->query("SELECT ma FROM tai_khoan WHERE ten_dang_nhap='quanly'")->fetchColumn());
    $accountant=$auth->find_user((int)$db->query("SELECT ma FROM tai_khoan WHERE ten_dang_nhap='accountant'")->fetchColumn());
    $prefix='qa_role_'.bin2hex(random_bytes(5));
    $group=(int)$db->query('SELECT ma FROM nhom_xe LIMIT 1')->fetchColumn();
    (new MemberModel($db))->create(['username'=>$prefix,'password'=>'Test@12345','name'=>'Role dashboard QA','email'=>$prefix.'@test.local','role'=>'TAI_XE','group_id'=>$group,'phone'=>'0900123456','license'=>$prefix,'grade'=>'C','issued'=>'2020-01-01','expires'=>'2030-01-01'],$manager);
    $driver=$auth->login($prefix,'Test@12345');
    $driver_id=(int)$db->query('SELECT ma FROM tai_xe WHERE ma_tai_khoan='.(int)$driver['ma'])->fetchColumn();
    $type=(int)$db->query('SELECT ma FROM loai_xe LIMIT 1')->fetchColumn();
    $plate='QAR'.strtoupper(bin2hex(random_bytes(5)));
    $db->prepare('INSERT INTO xe (ma_nhom_xe,ma_loai_xe,bien_so,so_khung,so_may) VALUES (?,?,?,?,?)')->execute([$group,$type,$plate,$plate.'FRAME',$plate.'ENGINE']);
    $vehicle=(int)$db->lastInsertId();
    $db->prepare("INSERT INTO phan_cong (ma_xe,ma_tai_xe,ma_nguoi_tao,ca_chuyen,bat_dau,ket_thuc,trang_thai,xac_nhan_luc) VALUES (?,?,?,'Role dashboard QA',DATE_SUB(NOW(),INTERVAL 1 HOUR),DATE_ADD(NOW(),INTERVAL 1 HOUR),'DA_XAC_NHAN',NOW())")->execute([$vehicle,$driver_id,$manager['ma']]);
    $assignment=(int)$db->lastInsertId();
    $items=$db->query("SELECT ma FROM hang_muc_bao_duong WHERE ten<>'Khác' ORDER BY ma LIMIT 2")->fetchAll(PDO::FETCH_COLUMN);
    $controller->handle('create_request',['vehicle_id'=>$vehicle,'item_id'=>$items[0],'severity'=>'BINH_THUONG','description'=>'Request created by this driver'],$driver);
    $mine=(int)$db->query("SELECT ma FROM yeu_cau_bao_duong WHERE ma_xe=$vehicle AND ma_nguoi_tao={$driver['ma']}")->fetchColumn();
    $controller->handle('create_request',['vehicle_id'=>$vehicle,'item_id'=>$items[1],'severity'=>'BINH_THUONG','description'=>'Request created by manager'],$manager);
    $other=(int)$db->query("SELECT ma FROM yeu_cau_bao_duong WHERE ma_xe=$vehicle AND ma_nguoi_tao={$manager['ma']}")->fetchColumn();
    $snapshot=$fleet->snapshot($driver);
    check(count($snapshot['assignments']) === 1 && (int)$snapshot['assignments'][0]['ma'] === $assignment,'Driver sees only own assignments');
    check(count($snapshot['vehicles']) === 1 && (int)$snapshot['vehicles'][0]['ma'] === $vehicle,'Driver sees assigned vehicle only');
    check(count($snapshot['requests']) === 2,'Scoped vehicle retains both authors for vehicle history');
    check(count($snapshot['my_requests']) === 1 && (int)$snapshot['my_requests'][0]['ma'] === $mine,'My requests are filtered by authenticated creator');
    check(!in_array($other,array_column($snapshot['my_requests'],'ma')),'Another creator request excluded from personal list');
    check($snapshot['expenses'] === [],'Driver does not receive accounting data');
    check($snapshot['my_driver']['ma_tai_khoan'] === $driver['ma'],'Driver profile matches authenticated account');
    denied(fn()=>$controller->handle('record_expense',[],$driver),'Driver cannot record accounting expense');
    denied(fn()=>$controller->handle('reconcile',[],$driver),'Driver cannot reconcile');
    denied(fn()=>$controller->handle('assign',[],$driver),'Driver cannot assign trips');
    denied(fn()=>$controller->handle('log_mileage',[],$accountant),'Accountant cannot record driver mileage');
    denied(fn()=>$controller->handle('record_fuel',[],$accountant),'Accountant cannot record fuel as driver');
    denied(fn()=>$controller->handle('transition',[],$accountant),'Accountant cannot approve maintenance');
    $expense_type=(int)$db->query("SELECT ma FROM loai_chi_phi WHERE ky_hieu='KHAC'")->fetchColumn();
    $controller->handle('record_expense',['vehicle_id'=>$vehicle,'type_id'=>$expense_type,'reference'=>$prefix,'date'=>date('Y-m-d'),'amount'=>123.45,'description'=>'Accounting dashboard test'],$accountant);
    $expense=$db->query("SELECT * FROM chi_phi WHERE ma_xe=$vehicle")->fetch();
    check((int)$expense['doi_soat'] === 0,'New accounting expense starts pending');
    $accounting=$fleet->snapshot($accountant);
    check(in_array((int)$expense['ma'],array_map('intval',array_column($accounting['expenses'],'ma')),true),'Accountant sees actual pending transaction');
    check(!isset($accounting['my_requests']) && !isset($accounting['accounts']),'Accountant does not receive private driver or admin sections');
    $controller->handle('reconcile',['id'=>$expense['ma']],$accountant);
    $after=array_column($fleet->snapshot($accountant)['expenses'],null,'ma')[$expense['ma']];
    check((int)$after['doi_soat'] === 1 && (int)$after['ma_nguoi_doi_soat'] === (int)$accountant['ma'],'Reconcile updates status and authenticated accountant');
    $db->exec("UPDATE phan_cong SET trang_thai='CHO_XAC_NHAN',xac_nhan_luc=NULL WHERE ma=$assignment");
    denied(fn()=>$controller->handle('record_fuel',['vehicle_id'=>$vehicle,'litres'=>1,'amount'=>100,'reference'=>$prefix],$driver),'Unconfirmed trip cannot record fuel');
    $db->exec("UPDATE phan_cong SET trang_thai='DA_XAC_NHAN',xac_nhan_luc=NOW(),bat_dau=DATE_SUB(NOW(),INTERVAL 2 HOUR),ket_thuc=DATE_SUB(NOW(),INTERVAL 1 HOUR) WHERE ma=$assignment");
    denied(fn()=>$controller->handle('record_fuel',['vehicle_id'=>$vehicle,'litres'=>1,'amount'=>100,'reference'=>$prefix],$driver),'Expired trip cannot record fuel');
    check(count($fleet->snapshot($driver)['my_requests']) === 1,'Personal request history survives trip expiry');
    echo "PASS: $count driver/accountant backend checks; all test writes rolled back.\n";
} finally { $db->exec('ROLLBACK'); }
