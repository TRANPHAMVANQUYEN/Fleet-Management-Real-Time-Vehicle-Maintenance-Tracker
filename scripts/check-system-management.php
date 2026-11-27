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
final class SystemTestPDO extends PDO
{
    public function beginTransaction(): bool { $this->exec('SAVEPOINT system_operation'); return true; }
    public function commit(): bool { $this->exec('RELEASE SAVEPOINT system_operation'); return true; }
    public function rollBack(): bool { $this->exec('ROLLBACK TO SAVEPOINT system_operation'); return true; }
}
$config = require __DIR__.'/../backend/config/config.php';
date_default_timezone_set($config['timezone']);
$c = $config['database'];
$db = new SystemTestPDO("mysql:host={$c['host']};port={$c['port']};dbname={$c['name']};charset=utf8mb4", $c['username'], $c['password'], [PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC,PDO::ATTR_EMULATE_PREPARES=>false]);
$db->exec("SET time_zone='+07:00'");
$db->exec('START TRANSACTION');
$count = 0;
function check(bool $ok, string $message): void { global $count; if (!$ok) throw new RuntimeException($message); $count++; echo "PASS $message\n"; }
function denied(callable $operation, string $message): void { try { $operation(); } catch (InvalidArgumentException $e) { check(true, $message); return; } throw new RuntimeException('Expected rejection: '.$message); }
try {
    $auth = new AuthModel($db);
    $model = new SystemModel($db);
    $controller = new FleetController($db);
    $admin = $auth->find_user((int) $db->query("SELECT ma FROM tai_khoan WHERE ten_dang_nhap='admin'")->fetchColumn());
    $manager = $auth->find_user((int) $db->query("SELECT ma FROM tai_khoan WHERE ten_dang_nhap='quanly'")->fetchColumn());
    $role = $db->query('SELECT ky_hieu,ma FROM vai_tro')->fetchAll(PDO::FETCH_KEY_PAIR);
    $snapshot = $model->snapshot($admin);
    check(count($snapshot['roles']) === 6 && count($snapshot['settings']) >= 4, 'Read six roles and existing system settings');
    foreach (['save_system_account','save_system_setting','system_audit'] as $action) denied(fn()=>$controller->handle($action, [], $manager), 'Non-admin denied '.$action);
    denied(fn()=>$model->snapshot($manager), 'Model independently rejects non-admin');
    $prefix = 'qa_system_'.bin2hex(random_bytes(5));
    $input = ['username'=>$prefix,'password'=>'Test@12345','name'=>'System QA','email'=>$prefix.'@test.local','status'=>'HOAT_DONG','role_ids'=>[$role['DIEU_PHOI'],$role['KE_TOAN']]];
    $model->save_account($input, $admin);
    $id = (int) $db->query("SELECT ma FROM tai_khoan WHERE ten_dang_nhap='$prefix'")->fetchColumn();
    check($id > 0 && count($auth->find_user($id)['roles']) === 2, 'Create active account with multiple roles');
    check($auth->login($prefix, 'Test@12345')['ma'] === $id, 'New account can log in with hashed password');
    $edit = $input + ['id'=>$id];
    $edit['role_ids'] = [$role['QUAN_LY']];
    $edit['name'] = 'System QA updated';
    $model->save_account($edit, $admin);
    check($auth->find_user($id)['roles'] === ['QUAN_LY'], 'Grant and revoke roles on existing account');
    check($auth->find_user($id)['ho_ten'] === 'System QA updated', 'Update account profile');
    $edit['status'] = 'KHOA'; $model->save_account($edit, $admin);
    check($auth->find_user($id) === null, 'Locked account invalidates active session lookup');
    denied(fn()=>$auth->login($prefix,'Test@12345'), 'Locked account cannot log in');
    $edit['status'] = 'HOAT_DONG'; $model->save_account($edit, $admin);
    check($auth->find_user($id) !== null, 'Unlock account');
    $invalid = $edit; $invalid['role_ids'] = [];
    denied(fn()=>$model->save_account($invalid,$admin), 'Reject empty roles');
    $invalid['role_ids'] = [999999];
    denied(fn()=>$model->save_account($invalid,$admin), 'Reject unknown role');
    $invalid = $edit; $invalid['email'] = 'invalid';
    denied(fn()=>$model->save_account($invalid,$admin), 'Reject invalid email');
    $self = ['id'=>$admin['ma'],'name'=>$admin['ho_ten'],'email'=>$admin['thu_dien_tu'],'status'=>'KHOA','role_ids'=>[$role['QUAN_TRI']]];
    denied(fn()=>$model->save_account($self,$admin), 'Prevent self lock');
    $self['status']='DA_XOA'; denied(fn()=>$model->save_account($self,$admin), 'Prevent self deletion');
    $self['status']='HOAT_DONG'; $self['role_ids']=[$role['KE_TOAN']]; denied(fn()=>$model->save_account($self,$admin), 'Prevent self admin removal');
    // Kiểm tra quản trị cuối cùng trong dữ liệu giao dịch, không thay dữ liệu thật.
    $db->exec("UPDATE tai_khoan a JOIN tai_khoan_vai_tro r ON r.ma_tai_khoan=a.ma SET a.trang_thai='KHOA' WHERE r.ma_vai_tro={$role['QUAN_TRI']} AND a.ma<>{$admin['ma']}");
    $last = $self; $last['role_ids']=[$role['QUAN_TRI']]; $last['status']='KHOA';
    denied(fn()=>$model->save_account($last,['ma'=>$id,'roles'=>['QUAN_TRI']]), 'Prevent loss of last active administrator');
    $garage = (int) $db->query('SELECT ma FROM gara WHERE hoat_dong=1 LIMIT 1')->fetchColumn();
    $garage_input = $edit; $garage_input['role_ids']=[$role['GARA']];
    denied(fn()=>$model->save_account($garage_input,$admin), 'Garage role requires garage association');
    $garage_input['garage_id']=$garage; $model->save_account($garage_input,$admin);
    check((int) $auth->find_user($id)['ma_gara'] === $garage, 'Assign garage role and valid association');
    $driver_input=$edit; $driver_input['role_ids']=[$role['TAI_XE']];
    denied(fn()=>$model->save_account($driver_input,$admin), 'Driver role requires driver profile');
    $group=(int) $db->query('SELECT ma FROM nhom_xe LIMIT 1')->fetchColumn();
    $db->prepare('INSERT INTO tai_xe (ma_nhom_xe,ho_ten) VALUES (?,?)')->execute([$group,'System QA driver']);
    $driver_id=(int) $db->lastInsertId();
    $driver_input['driver_id']=$driver_id; $model->save_account($driver_input,$admin);
    check((int) $db->query("SELECT ma_tai_khoan FROM tai_xe WHERE ma=$driver_id")->fetchColumn() === $id, 'Associate available driver profile');
    $other = $input; $other['username'].='_other'; $other['email']='other_'.$input['email']; $other['role_ids']=[$role['TAI_XE']]; $other['driver_id']=$driver_id;
    denied(fn()=>$model->save_account($other,$admin), 'Reject stealing linked driver profile');
    // Đăng ký rồi duyệt từ cùng màn hình quản trị.
    $auth->register(['username'=>$prefix.'_pending','password'=>'Test@12345','name'=>'Pending QA','email'=>'pending_'.$input['email']]);
    $pending_id=(int) $db->lastInsertId();
    $pending=$edit; $pending['id']=$pending_id; $pending['email']='pending_'.$input['email']; $model->save_account($pending,$admin);
    check($auth->find_user($pending_id) !== null, 'Approve pending account and grant role');
    foreach (['mat_ket_noi_giay'=>240,'luu_vi_tri_ngay'=>180,'so_lan_thu_gui_toi_da'=>3] as $key=>$value) {
        $model->save_setting(['key'=>$key,'value'=>$value],$admin);
        check((int) $db->query("SELECT gia_tri FROM cau_hinh_he_thong WHERE khoa='$key'")->fetchColumn() === $value, 'Persist configuration '.$key);
    }
    foreach ([['key'=>'mat_ket_noi_giay','value'=>0],['key'=>'mat_ket_noi_giay','value'=>1.5],['key'=>'so_lan_thu_gui_toi_da','value'=>21],['key'=>'mui_gio_luu','value'=>123],['key'=>'unknown','value'=>12]] as $bad) denied(fn()=>$model->save_setting($bad,$admin),'Reject invalid/readonly configuration '.json_encode($bad));
    $log=$model->audit_log(['account_id'=>$admin['ma'],'action'=>'UPDATE_SYSTEM_SETTING'],$admin);
    check($log['total'] >= 3 && count($log['rows']) <= 50, 'Filter audit by actor/action with bounded page');
    $detail=json_decode($log['rows'][0]['noi_dung'],true);
    check(isset($detail['key'],$detail['before'],$detail['after']), 'Audit records configuration before and after');
    denied(fn()=>$model->audit_log(['from'=>'2026-12-01','to'=>'2026-01-01'],$admin),'Reject reversed audit dates');
    $edit['status']='DA_XOA'; $model->save_account($edit,$admin);
    check($auth->find_user($id) === null, 'Soft deletion blocks session');
    check((int)$db->query("SELECT COUNT(*) FROM tai_khoan WHERE ma=$id AND xoa_luc IS NOT NULL")->fetchColumn() === 1, 'Soft deletion preserves account record');
    $edit['status']='HOAT_DONG'; denied(fn()=>$model->save_account($edit,$admin),'Deleted account cannot be restored');
    $detail_log=$model->audit_log(['action'=>'UPDATE_SYSTEM_ACCOUNT'],$admin);
    check(str_contains(json_encode($detail_log),'old_role_ids') && !str_contains(json_encode($detail_log),'Test@12345'), 'Account changes audited without plaintext passwords');
    echo "PASS: $count checks; all test writes rolled back.\n";
} finally { $db->exec('ROLLBACK'); }
