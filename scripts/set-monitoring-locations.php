<?php
declare(strict_types=1);

// Chạy một lần: php scripts/set-monitoring-locations.php
// DB_NAME có thể trỏ tới bản sao để kiểm thử trước khi áp dụng.
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require __DIR__ . '/../backend/core/Database.php';
$config = require __DIR__ . '/../backend/config/config.php';
$database = Database::connect($config['database']);
$locations = json_decode(file_get_contents(__DIR__ . '/../database/monitoring-locations.json'), true, 512, JSON_THROW_ON_ERROR);
$database->exec(file_get_contents(__DIR__ . '/../backend/database/monitoring-locations.sql'));
$lookup = $database->prepare('SELECT x.ma,v.vi_do,v.kinh_do FROM xe x LEFT JOIN v_giam_sat_xe v ON v.ma_xe=x.ma WHERE x.bien_so=?');
$insert = $database->prepare('INSERT IGNORE INTO vi_tri_xe_thu_cong (ma_xe,ten_dia_diem,dia_chi,vi_do,kinh_do,nguon_toa_do) VALUES (?,?,?,?,?,?)');
$database->beginTransaction();
try {
    $added = 0;
    foreach ($locations as $location) {
        if (!is_numeric($location['vi_do']) || !is_numeric($location['kinh_do']) || abs((float)$location['vi_do']) > 90 || abs((float)$location['kinh_do']) > 180) {
            throw new InvalidArgumentException('Tọa độ không hợp lệ.');
        }
        $lookup->execute([$location['bien_so']]);
        $vehicle = $lookup->fetch();
        // Giữ nguyên xe có GPS thật và vị trí thủ công đã lưu; không tác động xe ngoài danh sách.
        if (!$vehicle || ($vehicle['vi_do'] !== null && $vehicle['kinh_do'] !== null)) continue;
        $insert->execute([$vehicle['ma'],$location['ten_dia_diem'],$location['dia_chi'],$location['vi_do'],$location['kinh_do'],$location['nguon_toa_do']]);
        $added += $insert->rowCount();
    }
    $database->commit();
    echo json_encode(['database'=>$config['database']['name'],'locations_added'=>$added], JSON_UNESCAPED_UNICODE) . PHP_EOL;
} catch (Throwable $error) {
    $database->rollBack();
    throw $error;
}
