<?php
declare(strict_types=1);
// Chỉ tạo dữ liệu trên CSDL Docker kiểm thử có dấu nhận diện riêng.
if (PHP_SAPI !== 'cli' || !preg_match('/^vietfleet-qa-[a-f0-9]{12}$/', getenv('FLEET_QA_PROJECT') ?: '')) {
    fwrite(STDERR, "Use node scripts/ops.mjs verify\n"); exit(1);
}
require __DIR__ . '/../backend/core/Database.php';
$config = require __DIR__ . '/../backend/config/config.php';
$db = Database::connect($config['database']);
if ((int)$db->query('SELECT marker FROM _vietfleet_qa_guard')->fetchColumn() !== 1) throw new RuntimeException('Not a sandbox database');
$target = filter_var($argv[1] ?? 1000, FILTER_VALIDATE_INT);
if (!$target || $target < 1 || $target > 5000) throw new RuntimeException('Expected 1..5000 vehicles');
$vehicle = $db->query('SELECT * FROM xe ORDER BY ma LIMIT 1')->fetch();
if (!$vehicle) throw new RuntimeException('Missing baseline vehicle');
$current = (int)$db->query('SELECT COUNT(*) FROM xe')->fetchColumn();
$db->beginTransaction();
try {
    $insert = $db->prepare('INSERT INTO xe (ma_nhom_xe,ma_loai_xe,bien_so,so_khung,so_may,nam_san_xuat,model_name,trang_thai) VALUES (?,?,?,?,?,?,?,?)');
    for ($i=$current; $i<$target; $i++) {
        $insert->execute([$vehicle['ma_nhom_xe'],$vehicle['ma_loai_xe'],'QA'.str_pad((string)$i,8,'0',STR_PAD_LEFT),'QA-FRAME-'.$i,'QA-ENGINE-'.$i,2024,'Performance fixture','SAN_SANG']);
    }
    $db->commit();
} catch (Throwable $error) { $db->rollBack(); throw $error; }
echo json_encode(['vehicles'=>(int)$db->query('SELECT COUNT(*) FROM xe')->fetchColumn(),'scope'=>'isolated synthetic vehicle records; existing history retained'], JSON_UNESCAPED_UNICODE)."\n";
