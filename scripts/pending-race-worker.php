<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') exit;
spl_autoload_register(function(string $class):void {foreach(['core','models','controllers'] as $dir){$file=__DIR__."/../backend/$dir/$class.php";if(is_file($file)){require_once $file;return;}}});
final class PendingRaceStatement extends PDOStatement
{
    private static bool $paused=false;
    // Nhận cờ cho phép tạm dừng câu lệnh trong kiểm thử đồng thời.
    protected function __construct(private bool $gate) {}
    // Thực hiện truy vấn và chờ tín hiệu tiếp tục tại điểm đồng bộ của kiểm thử đồng thời.
    public function execute(?array $params=null):bool
    {
        $result=parent::execute($params);
        if($this->gate && !self::$paused && (str_starts_with($this->queryString,'SELECT p.*,t.ma_tai_khoan FROM phan_cong') || $this->queryString==='SELECT * FROM phan_cong WHERE ma=?')) {
            self::$paused=true;echo "READY\n";fflush(STDOUT);
            if(trim((string)fgets(STDIN))!=='continue') throw new RuntimeException('Race worker cancelled');
        }
        return $result;
    }
}
$config=require __DIR__.'/../backend/config/config.php';date_default_timezone_set($config['timezone']);$c=$config['database'];
$db=new PDO("mysql:host={$c['host']};port={$c['port']};dbname={$c['name']};charset=utf8mb4",$c['username'],$c['password'],[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC,PDO::ATTR_EMULATE_PREPARES=>false,PDO::ATTR_STATEMENT_CLASS=>[PendingRaceStatement::class,[($argv[1] ?? '')==='gate']]]);
$db->exec("SET time_zone='+07:00'");
try {
    $q=$db->prepare('SELECT ma FROM tai_khoan WHERE ten_dang_nhap=?');$q->execute([$argv[2]]);
    $user=(new AuthModel($db))->find_user((int)$q->fetchColumn());
    if(!$user) throw new RuntimeException('No active race actor');
    (new FleetController($db))->handle($argv[3],json_decode($argv[4],true,32,JSON_THROW_ON_ERROR),$user);
    echo 'RESULT '.json_encode(['ok'=>true],JSON_THROW_ON_ERROR)."\n";
} catch(Throwable $error) {echo 'RESULT '.json_encode(['ok'=>false,'status'=>http_response_code() ?: 422,'message'=>$error->getMessage()],JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR)."\n";}
