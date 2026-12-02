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
    // Tạo savepoint để cô lập thao tác nghiệp vụ trong giao dịch kiểm thử.
    public function beginTransaction(): bool { $this->exec('SAVEPOINT system_operation'); return true; }
    // Giải phóng savepoint sau thao tác kiểm thử mà vẫn giữ giao dịch bao ngoài.
    public function commit(): bool { $this->exec('RELEASE SAVEPOINT system_operation'); return true; }
    // Hoàn tác thao tác về savepoint trong giao dịch kiểm thử.
    public function rollBack(): bool { $this->exec('ROLLBACK TO SAVEPOINT system_operation'); return true; }
}
$config = require __DIR__.'/../backend/config/config.php';
date_default_timezone_set($config['timezone']);
$c = $config['database'];
$db = new SystemTestPDO("mysql:host={$c['host']};port={$c['port']};dbname={$c['name']};charset=utf8mb4", $c['username'], $c['password'], [PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC,PDO::ATTR_EMULATE_PREPARES=>false]);
$db->exec("SET time_zone='+07:00'");
$db->exec('START TRANSACTION');
$count = 0;
// Kiểm tra điều kiện, ghi nhận kết quả đạt hoặc dừng khi điều kiện sai.
function check(bool $ok, string $message): void { global $count; if (!$ok) throw new RuntimeException($message); $count++; echo "PASS $message\n"; }
// Kiểm tra thao tác bị từ chối bằng lỗi kiểm tra dữ liệu như mong đợi.
function denied(callable $operation, string $message): void { try { $operation(); } catch (InvalidArgumentException $e) { check(true, $message); return; } throw new RuntimeException('Expected rejection: '.$message); }
try {
    $auth = new AuthModel($db);
    $members = new MemberModel($db);
    $controller = new FleetController($db);
    $owner = $auth->find_user((int)$db->query("SELECT ma FROM tai_khoan WHERE ten_dang_nhap='quanly'")->fetchColumn());
    $peer_name='qa_peer_'.bin2hex(random_bytes(5));
    $db->prepare("INSERT INTO tai_khoan (ten_dang_nhap,mat_khau_bam,ho_ten,thu_dien_tu,trang_thai,ma_nguoi_duyet,duyet_luc) VALUES (?,?,?,?,'HOAT_DONG',?,NOW())")->execute([$peer_name,password_hash('Test@12345',PASSWORD_DEFAULT),'Peer manager',$peer_name.'@test.local',$owner['ma']]);
    $peer_id=(int)$db->lastInsertId();
    $db->prepare("INSERT INTO tai_khoan_vai_tro (ma_tai_khoan,ma_vai_tro,ma_nguoi_cap) SELECT ?,ma,? FROM vai_tro WHERE ky_hieu='QUAN_LY'")->execute([$peer_id,$owner['ma']]);
    $other = $auth->find_user($peer_id);
    $sysadmin = $auth->find_user((int)$db->query("SELECT ma FROM tai_khoan WHERE ten_dang_nhap='admin'")->fetchColumn());
    // Isolate the test lists inside this transaction; rollback preserves real members.
    $db->prepare('DELETE FROM thanh_vien_quan_ly WHERE ma_quan_ly IN (?,?)')->execute([$owner['ma'],$other['ma']]);
    check($members->members($owner) === [], 'Manager with no members has empty list');
    check($members->members($other) === [], 'Other manager starts independently empty');
    foreach (['member_candidates','add_member','create_member','remove_member'] as $action) denied(fn()=>$controller->handle($action,[],['ma'=>$owner['ma'],'roles'=>['DIEU_PHOI']]), 'Non-manager denied '.$action);
    denied(fn()=>$members->members($sysadmin), 'No personal member list for account without manager role');
    $prefix = 'qa_member_'.bin2hex(random_bytes(5));
    $input = ['username'=>$prefix,'password'=>'Test@12345','name'=>'Member QA','email'=>$prefix.'@test.local','role'=>'KE_TOAN'];
    $members->create($input + ['owner_id'=>$other['ma']],$owner);
    $rows=$members->members($owner);
    check(count($rows) === 1 && $rows[0]['ten_dang_nhap'] === $prefix, 'New account belongs to its creator, ignores injected owner');
    $id=(int)$rows[0]['ma'];
    check($auth->login($prefix,'Test@12345')['roles'] === ['KE_TOAN'], 'New member can log in with selected role');
    check($members->members($other) === [], 'Other manager cannot see member');
    check(!in_array($id,array_map('intval',array_column($members->candidates($other),'ma')),true), 'Owned account not offered to other manager');
    check(!isset($rows[0]['mat_khau_bam']), 'Member list does not expose password hash');
    denied(fn()=>$members->add(['account_id'=>$id],$owner),'Duplicate membership denied');
    denied(fn()=>$members->add(['account_id'=>$id],$other),'Account cannot belong to two managers');
    denied(fn()=>$members->remove(['account_id'=>$id],$other),'Cannot remove another manager member');
    $members->remove(['account_id'=>$id],$owner);
    check($members->members($owner) === [], 'Removing last member returns empty list');
    check($auth->find_user($id) !== null, 'Remove preserves active account');
    $members->add(['account_id'=>$id],$other);
    check(count($members->members($other)) === 1, 'Unassigned account can be added to another manager');
    denied(fn()=>$members->add(['account_id'=>$owner['ma']],$owner),'Cannot add self');
    denied(fn()=>$members->add(['account_id'=>$sysadmin['ma']],$owner),'Cannot add privileged role');
    $bad=$input; $bad['role']='QUAN_TRI';
    denied(fn()=>$members->create($bad,$owner),'Manager cannot create administrator');
    $bad['role']='QUAN_LY'; denied(fn()=>$members->create($bad,$owner),'Manager cannot create manager');
    $bad['role']='GARA'; denied(fn()=>$members->create($bad,$owner),'Garage role outside members scope');
    $bad=$input; $bad['username'].='_bad'; $bad['email']='bad_'.$input['email']; $bad['role']='TAI_XE';
    denied(fn()=>$members->create($bad,$owner),'Driver creation requires driver details');
    check((int)$db->query("SELECT COUNT(*) FROM tai_khoan WHERE ten_dang_nhap='{$bad['username']}'")->fetchColumn() === 0,'Failed driver creation rolls back account and roles');
    $group=(int)$db->query('SELECT ma FROM nhom_xe WHERE hoat_dong=1 LIMIT 1')->fetchColumn();
    $driver=$bad + ['phone'=>'0900123456','group_id'=>$group,'license'=>$prefix,'grade'=>'C','issued'=>'2025-01-01','expires'=>'2030-01-01'];
    $members->create($driver,$owner);
    $driver_account=$auth->login($driver['username'],'Test@12345');
    $driver_id=(int)$db->query('SELECT ma FROM tai_xe WHERE ma_tai_khoan='.(int)$driver_account['ma'])->fetchColumn();
    check($driver_id>0,'New driver account linked to driver profile');
    check((int)$db->query("SELECT COUNT(*) FROM giay_phep_lai_xe WHERE ma_tai_xe=$driver_id")->fetchColumn() === 1,'New driver has saved license');
    check(count($members->members($owner)) === 1,'New driver automatically added to creator');
    $dispatch=$input; $dispatch['username'].='_dispatch'; $dispatch['email']='dispatch_'.$input['email']; $dispatch['role']='DIEU_PHOI';
    $members->create($dispatch,$owner);
    check($auth->login($dispatch['username'],'Test@12345')['roles'] === ['DIEU_PHOI'],'Create dispatcher member');
    $locked_id=(int)$driver_account['ma'];
    $members->remove(['account_id'=>$locked_id],$owner);
    $db->exec("UPDATE tai_khoan SET trang_thai='KHOA' WHERE ma=$locked_id");
    denied(fn()=>$members->add(['account_id'=>$locked_id],$owner),'Cannot add locked account');
    $db->exec("UPDATE tai_khoan SET trang_thai='DA_XOA' WHERE ma=$locked_id");
    denied(fn()=>$members->add(['account_id'=>$locked_id],$owner),'Cannot add deleted account');
    $log=$db->query("SELECT hanh_dong FROM nhat_ky_he_thong WHERE ma_tai_khoan IN ({$owner['ma']},{$other['ma']}) AND hanh_dong LIKE '%MANAGER_MEMBER'")->fetchAll(PDO::FETCH_COLUMN);
    check(in_array('CREATE_MANAGER_MEMBER',$log,true) && in_array('ADD_MANAGER_MEMBER',$log,true) && in_array('REMOVE_MANAGER_MEMBER',$log,true),'Membership operations write audit records');
    check(!array_intersect(['QUAN_LY','QUAN_TRI'],array_unique(array_merge(...array_map(fn($r)=>explode(',',$r['vai_tro']),$members->candidates($owner))))),'Candidates contain only allowed staff roles');
    echo "PASS: $count member checks; all test data rolled back.\n";
} finally { $db->exec('ROLLBACK'); }
