<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') exit;
spl_autoload_register(function(string $class):void {foreach(['core','models','controllers'] as $dir){$file=__DIR__."/../backend/$dir/$class.php";if(is_file($file)){require_once $file;return;}}});
$config=require __DIR__.'/../backend/config/config.php';date_default_timezone_set($config['timezone']);$db=Database::connect($config['database']);
$file=__DIR__.'/../.qa/pending-race-fixture.json';
if(($argv[1] ?? '')==='cleanup') {
    if(!is_file($file)) exit;
    $fixture=json_decode(file_get_contents($file),true,32,JSON_THROW_ON_ERROR);
    if(!preg_match('/^QAPR[A-F0-9]{8}$/D',$fixture['prefix'])) throw new RuntimeException('Invalid race fixture prefix');
    $db->beginTransaction();
    try {
        foreach($fixture['vehicles'] as $index=>$id) {
            $q=$db->prepare('SELECT bien_so FROM xe WHERE ma=? FOR UPDATE');$q->execute([$id]);
            if($q->fetchColumn()!==$fixture['prefix'].$index) throw new RuntimeException('Fixture identity mismatch');
            $db->prepare('DELETE FROM phan_cong WHERE ma_xe=?')->execute([$id]);
            $db->prepare('DELETE FROM giay_to_xe WHERE ma_xe=?')->execute([$id]);
            $db->prepare('DELETE FROM xe WHERE ma=?')->execute([$id]);
        }
        $db->commit();unlink($file);
    } catch(Throwable $error){$db->rollBack();throw $error;}
    exit;
}
if(is_file($file)) throw new RuntimeException('Cleanup previous pending-race fixture first');
$prefix='QAPR'.strtoupper(bin2hex(random_bytes(4)));
$group=(int)$db->query('SELECT ma FROM nhom_xe LIMIT 1')->fetchColumn();
$type=(int)$db->query("SELECT ma_loai_xe FROM dieu_kien_giay_phep WHERE hang_duoc_phep='C' LIMIT 1")->fetchColumn();
$driver_ids=[];foreach(['driver2','driver3'] as $name){$q=$db->prepare('SELECT t.ma FROM tai_xe t JOIN tai_khoan a ON a.ma=t.ma_tai_khoan WHERE a.ten_dang_nhap=?');$q->execute([$name]);$driver_ids[]=(int)$q->fetchColumn();}
$q=$db->query("SELECT ma FROM tai_khoan WHERE ten_dang_nhap='dispatcher'");$actor=(int)$q->fetchColumn();
$vehicles=[];$trips=[];$db->beginTransaction();
try {
    for($i=0;$i<2;$i++) {
        $plate=$prefix.$i;
        $db->prepare('INSERT INTO xe (ma_nhom_xe,ma_loai_xe,bien_so,so_khung,so_may) VALUES (?,?,?,?,?)')->execute([$group,$type,$plate,$plate.'F',$plate.'E']);$vehicles[]=(int)$db->lastInsertId();
        foreach(['DANG_KIEM','BAO_HIEM'] as $kind) $db->prepare('INSERT INTO giay_to_xe (ma_xe,loai,so_giay_to,ngay_cap,ngay_het_han) VALUES (?,?,?,?,?)')->execute([$vehicles[$i],$kind,$plate.$kind,date('Y-m-d',strtotime('-1 year')),date('Y-m-d',strtotime('+2 years'))]);
    }
    for($i=0;$i<4;$i++) {
        $start=date('Y-m-d H:i:s',strtotime('+'.(40+$i).' days'));$end=date('Y-m-d H:i:s',strtotime($start)+7200);
        $db->prepare("INSERT INTO phan_cong (ma_xe,ma_tai_xe,ma_nguoi_tao,ca_chuyen,bat_dau,ket_thuc,trang_thai) VALUES (?,?,?, ?,?,?,'CHO_XAC_NHAN')")->execute([$vehicles[0],$driver_ids[0],$actor,$prefix.' race '.$i,$start,$end]);
        $id=(int)$db->lastInsertId();$trip=$db->query("SELECT * FROM phan_cong WHERE ma=$id")->fetch();
        $trips[]=['id'=>$id,'revision'=>OperationModel::assignment_revision($trip),'vehicle_id'=>$vehicles[1],'driver_id'=>$driver_ids[1],'start'=>$start,'end'=>$end,'route'=>$prefix.' changed '.$i];
    }
    $fixture=['prefix'=>$prefix,'vehicles'=>$vehicles,'trips'=>$trips];
    if(!is_dir(dirname($file))) mkdir(dirname($file),0775,true);
    file_put_contents($file,json_encode($fixture,JSON_THROW_ON_ERROR));$db->commit();
    echo json_encode($fixture,JSON_THROW_ON_ERROR);
} catch(Throwable $error){$db->rollBack();if(is_file($file))unlink($file);throw $error;}
