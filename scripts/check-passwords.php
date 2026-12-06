<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') exit;
$root = getcwd();
spl_autoload_register(function (string $class) use ($root): void {
    foreach (['core','models','controllers'] as $dir) {
        $path = "$root/backend/$dir/$class.php";
        if (is_file($path)) { require_once $path; return; }
    }
});
$config = require "$root/backend/config/config.php";
$c = $config['database'];

// Savepoint giữ toàn bộ kiểm thử model trong giao dịch ngoài để luôn rollback.
final class PasswordTestPDO extends PDO
{
    public function beginTransaction(): bool { return $this->exec('SAVEPOINT password_operation') !== false; }
    public function commit(): bool { return $this->exec('RELEASE SAVEPOINT password_operation') !== false; }
    public function rollBack(): bool { return $this->exec('ROLLBACK TO SAVEPOINT password_operation') !== false; }
}
$mode = $argv[1] ?? 'test';
$pdo_class = $mode === 'test' ? PasswordTestPDO::class : PDO::class;
$db = new $pdo_class("mysql:host={$c['host']};port={$c['port']};dbname={$c['name']};charset=utf8mb4", $c['username'], $c['password'], [PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC,PDO::ATTR_EMULATE_PREPARES=>false]);
$roles = $db->query('SELECT ky_hieu,ma FROM vai_tro')->fetchAll(PDO::FETCH_KEY_PAIR);
$count = 0;
function check(bool $ok, string $message): void { global $count; if (!$ok) throw new RuntimeException($message); $count++; }
function denied(callable $call, string $message, ?int $status = null): void {
    http_response_code(200);
    try { $call(); } catch (InvalidArgumentException) {
        check($status === null || http_response_code() === $status, $message . ' status');
        return;
    }
    throw new RuntimeException('Expected rejection: ' . $message);
}
function input(string $password): array { return ['new_password'=>$password,'confirm_password'=>$password]; }
function account(string $prefix, string $name, string $role, string $status = 'HOAT_DONG'): array {
    global $db, $roles;
    $username = $prefix . '_' . $name;
    $approver = (int) $db->query("SELECT ma FROM tai_khoan WHERE ten_dang_nhap='admin'")->fetchColumn();
    $db->prepare('INSERT INTO tai_khoan (ten_dang_nhap,mat_khau_bam,ho_ten,thu_dien_tu,trang_thai,ma_nguoi_duyet,duyet_luc) VALUES (?,?,?,?,?,?,NOW(6))')
        ->execute([$username,password_hash('Password@123',PASSWORD_DEFAULT),$username,$username.'@test.local',$status,$approver]);
    $id = (int) $db->lastInsertId();
    $db->prepare('INSERT INTO tai_khoan_vai_tro (ma_tai_khoan,ma_vai_tro,ma_nguoi_cap) VALUES (?,?,?)')->execute([$id,$roles[$role],$approver]);
    return ['ma'=>$id,'username'=>$username,'roles'=>[$role]];
}
function fixture(string $prefix): array {
    global $db;
    $fixture = [];
    foreach (['admin'=>'QUAN_TRI','manager'=>'QUAN_LY','peer'=>'QUAN_LY','dispatcher'=>'DIEU_PHOI','accountant'=>'KE_TOAN','driver'=>'TAI_XE','garage'=>'GARA','outsider'=>'KE_TOAN'] as $name=>$role) $fixture[$name] = account($prefix,$name,$role);
    foreach (['dispatcher','accountant','driver','garage'] as $name) $db->prepare('INSERT INTO thanh_vien_quan_ly (ma_thanh_vien,ma_quan_ly) VALUES (?,?)')->execute([$fixture[$name]['ma'],$fixture['manager']['ma']]);
    return $fixture;
}

if ($mode === 'fixture') {
    $db->beginTransaction();
    try { $result = fixture('qa_password_'.bin2hex(random_bytes(6))); $db->commit(); echo json_encode($result,JSON_THROW_ON_ERROR); }
    catch (Throwable $e) { $db->rollBack(); throw $e; }
    exit;
}
if ($mode === 'cleanup') {
    $prefix = $argv[2] ?? '';
    if (!preg_match('/^qa_password_[a-f0-9]{12}$/D',$prefix)) throw new RuntimeException('Invalid fixture prefix');
    $db->beginTransaction();
    try {
        $q = $db->prepare('SELECT ma FROM tai_khoan WHERE LEFT(ten_dang_nhap,?)=? AND thu_dien_tu=CONCAT(ten_dang_nhap,?) FOR UPDATE');
        $q->execute([strlen($prefix)+1,$prefix.'_','@test.local']);
        $ids = array_column($q->fetchAll(),'ma');
        foreach ($ids as $id) {
            $db->prepare('DELETE FROM thanh_vien_quan_ly WHERE ma_thanh_vien=? OR ma_quan_ly=?')->execute([$id,$id]);
            // Giữ định danh actor đã ghi nhật ký bất biến, xóa mềm và vô hiệu hóa mật khẩu thử.
            $db->prepare("UPDATE tai_khoan SET trang_thai='DA_XOA',xoa_luc=NOW(6),mat_khau_bam=?,ma_khoi_phuc_bam=NULL,het_han_khoi_phuc=NULL WHERE ma=?")
                ->execute([password_hash(bin2hex(random_bytes(32)),PASSWORD_DEFAULT),$id]);
        }
        $db->commit(); echo 'Cleaned password test accounts: '.count($ids).PHP_EOL;
    } catch (Throwable $e) { $db->rollBack(); throw $e; }
    exit;
}
if ($mode !== 'test') throw new RuntimeException('Unsupported mode');
$db->exec('START TRANSACTION');
try {
    $f = fixture('qa_password_'.bin2hex(random_bytes(6)));
    $auth = new AuthModel($db);
    $controller = new FleetController($db);
    $hash = fn(int $id): string => $db->query('SELECT mat_khau_bam FROM tai_khoan WHERE ma='.$id)->fetchColumn();
    foreach (['admin','manager','dispatcher','accountant','driver','garage'] as $name) {
        $a = $f[$name]; $stamp = null;
        $auth->login($a['username'],'Password@123',$stamp);
        $old_session = ['user_id'=>$a['ma'],'password_stamp'=>$stamp];
        check($auth->session_user($old_session) !== null, $name.' initial session');
        $next = 'Next@123_'.$name;
        $new_stamp = $auth->change_password(input($next)+['current_password'=>'Password@123','account_id'=>$f['outsider']['ma']],$a['ma']);
        check(password_verify($next,$hash($a['ma'])), $name.' stored hash');
        check($auth->session_user($old_session) === null, $name.' old session revoked');
        check($auth->session_user(['user_id'=>$a['ma'],'password_stamp'=>$new_stamp]) !== null, $name.' updated session valid');
        check($auth->login($a['username'],$next)['ma'] === $a['ma'], $name.' new login');
        denied(fn()=>$auth->login($a['username'],'Password@123'),$name.' old password denied');
    }
    check(password_verify('Password@123',$hash($f['outsider']['ma'])), 'Self change ignores injected target');
    $target = $f['outsider']['ma']; $original = $hash($target);
    foreach (['short',str_repeat('a',73),str_repeat('ế',25),"Password\0abc"] as $bad) {
        denied(fn()=>$auth->reset_password(input($bad)+['account_id'=>$target],$f['admin']),'Invalid new password');
        check($hash($target) === $original, 'Invalid password leaves hash unchanged');
    }
    denied(fn()=>$auth->reset_password(['account_id'=>$target,'new_password'=>'Good@12345','confirm_password'=>'Different@12345'],$f['admin']),'Mismatch');
    denied(fn()=>$auth->change_password(input('Good@12345')+['current_password'=>'wrong'],$target),'Wrong current password');
    denied(fn()=>$auth->change_password(input('Password@123')+['current_password'=>'Password@123'],$target),'Same password');
    check($hash($target) === $original, 'Failed requests leave hash unchanged');
    foreach (['dispatcher','accountant','driver','garage'] as $name) {
        denied(fn()=>$controller->handle('reset_password',input('Reset@12345')+['account_id'=>$target],$f[$name]),$name.' reset denied',403);
    }
    foreach (['admin','peer','outsider','manager'] as $name) {
        denied(fn()=>$auth->reset_password(input('Reset@12345')+['account_id'=>$f[$name]['ma']],$f['manager']),'Manager out of scope '.$name,403);
    }
    foreach (['dispatcher','accountant','driver','garage'] as $name) {
        $auth->reset_password(input('Managed@123')+['account_id'=>$f[$name]['ma']],$f['manager']);
        check(password_verify('Managed@123',$hash($f[$name]['ma'])), 'Manager can reset '.$name);
    }
    $db->prepare('DELETE FROM thanh_vien_quan_ly WHERE ma_thanh_vien=?')->execute([$f['driver']['ma']]);
    denied(fn()=>$auth->reset_password(input('Reset@12345')+['account_id'=>$f['driver']['ma']],$f['manager']),'Removed member denied',403);
    $db->prepare('INSERT INTO tai_khoan_vai_tro (ma_tai_khoan,ma_vai_tro,ma_nguoi_cap) VALUES (?,?,?)')->execute([$f['accountant']['ma'],$roles['QUAN_TRI'],$f['admin']['ma']]);
    denied(fn()=>$auth->reset_password(input('Reset@12345')+['account_id'=>$f['accountant']['ma']],$f['manager']),'Privileged member denied',403);
    foreach (['KHOA','CHO_DUYET','HOAT_DONG'] as $status) {
        $db->prepare('UPDATE tai_khoan SET trang_thai=? WHERE ma=?')->execute([$status,$target]);
        $auth->reset_password(input('Reset@'.$status)+['account_id'=>$target],$f['admin']);
        check(password_verify('Reset@'.$status,$hash($target)), 'Admin reset '.$status);
        check($db->query('SELECT trang_thai FROM tai_khoan WHERE ma='.$target)->fetchColumn() === $status,'Reset keeps account status');
    }
    $db->prepare("UPDATE tai_khoan SET trang_thai='DA_XOA' WHERE ma=?")->execute([$target]);
    denied(fn()=>$auth->reset_password(input('Reset@12345')+['account_id'=>$target],$f['admin']),'Deleted account denied');
    foreach (['admin','peer','manager'] as $name) {
        $auth->reset_password(input('AdminReset@123')+['account_id'=>$f[$name]['ma']],$f['admin']);
        check(password_verify('AdminReset@123',$hash($f[$name]['ma'])), 'Admin can reset '.$name);
    }
    $spaced = '  Spaced@123  ';
    $auth->change_password(input($spaced)+['current_password'=>'AdminReset@123'],$f['peer']['ma']);
    check($auth->login($f['peer']['username'],$spaced)['ma'] === $f['peer']['ma'], 'Password whitespace preserved');
    denied(fn()=>$auth->login($f['peer']['username'],trim($spaced)),'Trimmed password denied');
    check($auth->session_user(['user_id'=>$f['peer']['ma']]) === null,'Legacy session requires login');
    $logs = $db->query("SELECT noi_dung FROM nhat_ky_he_thong WHERE hanh_dong IN ('CHANGE_OWN_PASSWORD','RESET_ACCOUNT_PASSWORD') AND ma_tai_khoan=".$f['admin']['ma'])->fetchAll();
    check(count($logs)>0 && !array_filter(array_column($logs,'noi_dung')), 'Audit has no passwords or hashes');
    echo "PASS: $count password model assertions; all changes rolled back.\n";
} finally { $db->exec('ROLLBACK'); }
