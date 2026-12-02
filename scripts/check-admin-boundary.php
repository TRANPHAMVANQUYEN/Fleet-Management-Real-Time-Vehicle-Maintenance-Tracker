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
final class AdminBoundaryTestPDO extends PDO
{
    // Tạo savepoint để cô lập thao tác nghiệp vụ trong giao dịch kiểm thử.
    public function beginTransaction(): bool { $this->exec('SAVEPOINT admin_boundary_operation'); return true; }
    // Giải phóng savepoint sau thao tác kiểm thử mà vẫn giữ giao dịch bao ngoài.
    public function commit(): bool { $this->exec('RELEASE SAVEPOINT admin_boundary_operation'); return true; }
    // Hoàn tác thao tác về savepoint trong giao dịch kiểm thử.
    public function rollBack(): bool { $this->exec('ROLLBACK TO SAVEPOINT admin_boundary_operation'); return true; }
}
$config = require __DIR__.'/../backend/config/config.php';
date_default_timezone_set($config['timezone']);
$c = $config['database'];
$db = new AdminBoundaryTestPDO("mysql:host={$c['host']};port={$c['port']};dbname={$c['name']};charset=utf8mb4", $c['username'], $c['password'], [PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC,PDO::ATTR_EMULATE_PREPARES=>false]);
$db->exec("SET time_zone='+07:00'");
$db->exec('START TRANSACTION');
$count = 0;
// Kiểm tra điều kiện, ghi nhận kết quả đạt hoặc dừng khi điều kiện sai.
function check(bool $ok, string $message): void { global $count; if (!$ok) throw new RuntimeException($message); $count++; echo "PASS $message\n"; }
// Kiểm tra thao tác bị từ chối bằng lỗi kiểm tra dữ liệu như mong đợi.
function denied(callable $operation, string $message): void { try { $operation(); } catch (InvalidArgumentException $e) { check(true, $message); return; } throw new RuntimeException('Expected rejection: '.$message); }
try {
    $auth=new AuthModel($db);$controller=new FleetController($db);
    $user=function(string $name) use ($auth,$db): array { $q=$db->prepare('SELECT ma FROM tai_khoan WHERE ten_dang_nhap=?');$q->execute([$name]);return $auth->find_user((int)$q->fetchColumn()); };
    $admin=$user('admin');
    check($admin['roles'] === ['QUAN_TRI'],'Admin has only the system role');
    $business=['save_vehicle','archive_vehicle','save_driver','save_document','assign','update_assignment','delete_assignment','finish_assignment','confirm_assignment','log_mileage','record_fuel','create_request','transition','save_rule','record_expense','reconcile','report_incident','resolve_incident','lock_driver_account','unlock_driver_account','delete_driver_account','member_candidates','add_member','create_member','remove_member'];
    foreach($business as $action) {
        http_response_code(200);
        denied(fn()=>$controller->handle($action,[],$admin),'Admin denied '.$action);
        check(http_response_code() === 403,'403 returned for '.$action);
    }
    $mixed=$admin;$mixed['roles']=['QUAN_TRI','QUAN_LY','TAI_XE','KE_TOAN','DIEU_PHOI','GARA'];
    denied(fn()=>$controller->handle('record_expense',[],$mixed),'System role cannot regain operations through mixed roles');
    $data=$controller->handle('snapshot',[],$admin);
    foreach(['vehicles','vehicle_types','groups','items','expense_types','drivers','assignments','mileage','fuel','fuel_analytics','schedules','rules','documents','monitoring','inspections','requests','expenses','members','my_driver','my_requests'] as $key) check(!array_key_exists($key,$data),'No operating dataset '.$key);
    foreach(['accounts','roles','settings','account_drivers','garages','role_permissions','audit'] as $key) check(isset($data[$key]) && is_array($data[$key]),'System dataset available '.$key);
    check(!str_contains(json_encode($data),'mat_khau_bam'),'No password hashes returned');
    check(!isset($controller->handle('snapshot',[],$mixed)['vehicles']),'Mixed admin snapshot also excludes fleet data');
    foreach([['quanly','save_vehicle'],['dispatcher','assign'],['accountant','record_expense'],['driver2','log_mileage'],['garage','transition']] as [$name,$action]) {
        http_response_code(200);
        denied(fn()=>$controller->handle($action,[],$user($name)),'Invalid input still validated for authorized '.$name);
        check(http_response_code() !== 403,'Business permission retained for '.$name);
    }
    $model=new SystemModel($db);
    $role=(int)$db->query("SELECT ma FROM vai_tro WHERE ky_hieu='DIEU_PHOI'")->fetchColumn();
    $prefix='qa_admin_boundary_'.bin2hex(random_bytes(5));
    $auth->register(['username'=>$prefix,'password'=>'Test@12345','name'=>'Admin boundary QA','email'=>$prefix.'@test.local']);
    $id=(int)$db->lastInsertId();
    $controller->handle('save_system_account',['id'=>$id,'name'=>'Admin boundary QA','email'=>$prefix.'@test.local','status'=>'HOAT_DONG','role_ids'=>[$role]],$admin);
    check($auth->find_user($id)['roles'] === ['DIEU_PHOI'],'Admin can approve and grant account role');
    $old=(int)$db->query("SELECT gia_tri FROM cau_hinh_he_thong WHERE khoa='mat_ket_noi_giay'")->fetchColumn();
    $controller->handle('save_system_setting',['key'=>'mat_ket_noi_giay','value'=>$old===120 ? 121 : 120],$admin);
    $settings=array_column($controller->handle('snapshot',[],$admin)['settings'],null,'khoa');
    check($settings['mat_ket_noi_giay']['nguoi_sua'] === $admin['ho_ten'],'Updated config includes editor identity');
    check($controller->handle('system_audit',['action'=>'UPDATE_SYSTEM_SETTING'],$admin)['total']>0,'Admin can filter system audit');
    echo "PASS: $count admin-boundary checks; all test data rolled back.\n";
} finally { $db->exec('ROLLBACK'); }
