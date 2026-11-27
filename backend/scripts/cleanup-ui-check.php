<?php
declare(strict_types=1);

// Remove only the request and image identified by the local browser test.
// Audit records remain immutable.
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require_once __DIR__ . '/../core/Database.php';
$config = require __DIR__ . '/../config/config.php';
$file = dirname(__DIR__, 2) . '/.qa/review-request.json';
if (!is_file($file)) exit;
$test = json_decode(file_get_contents($file), true, 32, JSON_THROW_ON_ERROR);
if (!is_array($test) || !preg_match('/^QA-UI-\d+$/D', (string) ($test['tag'] ?? ''))) {
    throw new RuntimeException('Không phải bản ghi kiểm thử giao diện.');
}
$db = Database::connect($config['database']);
$query = $db->prepare("SELECT anh FROM yeu_cau_bao_duong WHERE ma=? AND mo_ta=? AND trang_thai='CHO_DUYET'");
$query->execute([$test['id'],$test['tag']]);
$images = $query->fetchColumn();
if ($images !== false) {
    $db->prepare("DELETE FROM yeu_cau_bao_duong WHERE ma=? AND mo_ta=? AND trang_thai='CHO_DUYET'")->execute([$test['id'],$test['tag']]);
    $stored = json_decode((string) $images, true);
    foreach ($stored ?? [] as $item) {
        $relative = (string) ($item['url'] ?? '');
        if (preg_match('~^data/maintenance/[a-f0-9]{32}\.(jpg|png|webp)$~D', $relative)) {
            $image = dirname(__DIR__, 2) . '/' . $relative;
            if (is_file($image)) unlink($image);
        }
    }
}
unlink($file);
