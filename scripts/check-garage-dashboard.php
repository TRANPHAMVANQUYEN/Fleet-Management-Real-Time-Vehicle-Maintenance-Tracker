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
final class GarageTestPDO extends PDO
{
    // Tạo savepoint để cô lập thao tác nghiệp vụ trong giao dịch kiểm thử.
    public function beginTransaction(): bool { $this->exec('SAVEPOINT garage_operation'); return true; }
    // Giải phóng savepoint sau thao tác kiểm thử mà vẫn giữ giao dịch bao ngoài.
    public function commit(): bool { $this->exec('RELEASE SAVEPOINT garage_operation'); return true; }
    // Hoàn tác thao tác về savepoint trong giao dịch kiểm thử.
    public function rollBack(): bool { $this->exec('ROLLBACK TO SAVEPOINT garage_operation'); return true; }
}
$config = require __DIR__.'/../backend/config/config.php';
date_default_timezone_set($config['timezone']);
$c = $config['database'];
$db = new GarageTestPDO("mysql:host={$c['host']};port={$c['port']};dbname={$c['name']};charset=utf8mb4", $c['username'], $c['password'], [PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC,PDO::ATTR_EMULATE_PREPARES=>false]);
$db->exec("SET time_zone='+07:00'");
$db->exec('START TRANSACTION');
$count = 0;
// Kiểm tra điều kiện, ghi nhận kết quả đạt hoặc dừng khi điều kiện sai.
function check(bool $ok, string $message): void { global $count; if (!$ok) throw new RuntimeException($message); $count++; echo "PASS $message\n"; }
// Kiểm tra thao tác bị từ chối bằng lỗi kiểm tra dữ liệu như mong đợi.
function denied(callable $operation, string $message): void { try { $operation(); } catch (InvalidArgumentException $e) { check(true, $message); return; } throw new RuntimeException('Expected rejection: '.$message); }
try {
    $auth=new AuthModel($db);
    $controller=new FleetController($db);
    $fleet=new FleetModel($db);
    $manager=$auth->find_user((int)$db->query("SELECT ma FROM tai_khoan WHERE ten_dang_nhap='quanly'")->fetchColumn());
    $garage=$auth->find_user((int)$db->query("SELECT ma FROM tai_khoan WHERE ten_dang_nhap='garage'")->fetchColumn());
    $garage_id=(int)$garage['ma_gara'];
    $base=$fleet->snapshot($garage);
    check((int)$base['current_garage']['ma'] === $garage_id,'Snapshot identifies the associated garage');
    check($base['expenses'] === [],'Garage has no fleet accounting data');
    $prefix='QAG'.strtoupper(bin2hex(random_bytes(4)));
    $db->prepare('INSERT INTO gara (ten) VALUES (?)')->execute([$prefix.' foreign garage']);
    $foreign_id=(int)$db->lastInsertId();
    $type=(int)$db->query('SELECT ma FROM loai_xe LIMIT 1')->fetchColumn();
    $group=(int)$db->query('SELECT ma FROM nhom_xe LIMIT 1')->fetchColumn();
    $item=(int)$db->query("SELECT ma FROM hang_muc_bao_duong WHERE ten<>'Khác' LIMIT 1")->fetchColumn();
    $sequence=0;
    $make=function (string $stage, int $target_garage, ?int $vehicle_id=null) use (&$sequence,$db,$controller,$manager,$garage,$prefix,$type,$group,$item): array {
        $sequence++;
        if (!$vehicle_id) {
            $plate=$prefix.sprintf('%02d',$sequence);
            $db->prepare('INSERT INTO xe (ma_nhom_xe,ma_loai_xe,bien_so,so_khung,so_may) VALUES (?,?,?,?,?)')->execute([$group,$type,$plate,$plate.'FRAME',$plate.'ENGINE']);
            $vehicle_id=(int)$db->lastInsertId();
        }
        $controller->handle('create_request',['vehicle_id'=>$vehicle_id,'item_id'=>$item,'severity'=>'BINH_THUONG','description'=>'Garage dashboard QA '.$sequence],$manager);
        $id=(int)$db->query("SELECT ma FROM yeu_cau_bao_duong WHERE ma_xe=$vehicle_id ORDER BY ma DESC LIMIT 1")->fetchColumn();
        $controller->handle('transition',['id'=>$id,'step'=>'approve'],$manager);
        $controller->handle('transition',['id'=>$id,'step'=>'book','garage_id'=>$target_garage,'start'=>date('Y-m-d H:i:s',strtotime('-2 hours')),'end'=>date('Y-m-d H:i:s',strtotime('+2 hours'))],$manager);
        if ($stage!=='waiting') $controller->handle('transition',['id'=>$id,'step'=>'receive'],$garage);
        if (in_array($stage,['handover','complete','previous'],true)) $controller->handle('transition',['id'=>$id,'step'=>'complete','result'=>'QA repair result'],$garage);
        if (in_array($stage,['complete','previous'],true)) $controller->handle('transition',['id'=>$id,'step'=>'handover','safe'=>true],$manager);
        if ($stage==='previous') {
            $past=(new DateTimeImmutable('first day of last month 10:00:00'))->format('Y-m-d H:i:s');
            $db->prepare('UPDATE lenh_bao_duong SET tiep_nhan_luc=?,hoan_thanh_luc=?,ban_giao_luc=? WHERE ma_yeu_cau=?')->execute([$past,$past,$past,$id]);
        }
        return ['id'=>$id,'vehicle_id'=>$vehicle_id];
    };
    $waiting=$make('waiting',$garage_id);
    $working=$make('working',$garage_id);
    $handover=$make('handover',$garage_id);
    $complete=$make('complete',$garage_id);
    $previous=$make('previous',$garage_id);
    // Foreign work on a vehicle already seen by this garage must still be excluded.
    $foreign=$make('waiting',$foreign_id,$complete['vehicle_id']);
    $snapshot=$fleet->snapshot($garage);
    $by_id=array_column($snapshot['requests'],null,'ma');
    foreach ([$waiting,$working,$handover,$complete,$previous] as $request) check(isset($by_id[$request['id']]),'Own work included: '.$request['id']);
    check(!isset($by_id[$foreign['id']]),'Other garage work excluded even on shared vehicle history');
    check($by_id[$waiting['id']]['trang_thai_lich_hen'] === 'DA_XAC_NHAN','Confirmed booking status returned');
    check($by_id[$working['id']]['tiep_nhan_luc'] !== null,'Actual reception timestamp returned');
    check($by_id[$handover['id']]['hoan_thanh_luc'] !== null && $by_id[$handover['id']]['ban_giao_luc'] === null,'Repair completion is distinct from handover');
    check($by_id[$complete['id']]['ban_giao_luc'] !== null,'Actual handover timestamp returned');
    check(substr($by_id[$previous['id']]['ban_giao_luc'],0,7) !== date('Y-m'),'Previous month handover retains original date');
    check($by_id[$handover['id']]['ket_qua'] === 'QA repair result','Repair result available for handover review');
    foreach (['approve','book','handover'] as $step) denied(fn()=>$controller->handle('transition',['id'=>$handover['id'],'step'=>$step,'safe'=>true],$garage),'Garage cannot '.$step);
    denied(fn()=>$controller->handle('transition',['id'=>$foreign['id'],'step'=>'receive'],$garage),'Cannot receive another garage booking');
    denied(fn()=>$controller->handle('transition',['id'=>$handover['id'],'step'=>'complete','result'=>'again'],$garage),'Cannot report completion twice');
    $controller->handle('transition',['id'=>$waiting['id'],'step'=>'receive'],$garage);
    $received=array_column($fleet->snapshot($garage)['requests'],null,'ma')[$waiting['id']];
    check($received['trang_thai_lenh'] === 'DANG_THUC_HIEN' && $received['tiep_nhan_luc'] !== null,'Receive action updates scoped snapshot');
    $controller->handle('transition',['id'=>$waiting['id'],'step'=>'complete','result'=>'Received from dashboard'],$garage);
    $finished=array_column($fleet->snapshot($garage)['requests'],null,'ma')[$waiting['id']];
    check($finished['trang_thai_lenh'] === 'CHO_BAN_GIAO' && $finished['ban_giao_luc'] === null,'Report completion moves to handover pending, not delivered');
    $unlinked=$garage; $unlinked['ma_gara']=null;
    $empty=$fleet->snapshot($unlinked);
    check($empty['current_garage'] === null && $empty['requests'] === [],'Unlinked garage sees no other work');
    $manager_data=$fleet->snapshot($manager);
    check(!isset($manager_data['current_garage']) && count($manager_data['vehicles']) >= count($base['vehicles']),'Manager data remains available without garage identity');
    echo "PASS: $count garage checks; all test changes rolled back.\n";
} finally { $db->exec('ROLLBACK'); }
