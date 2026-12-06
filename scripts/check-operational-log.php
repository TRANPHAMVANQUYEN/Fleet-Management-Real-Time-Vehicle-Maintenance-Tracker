<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') exit;
require __DIR__ . '/../backend/core/OperationalLog.php';
$path = tempnam(sys_get_temp_dir(), 'vietfleet-log-');
$old = ini_set('error_log', $path);
try {
    $id = OperationalLog::unexpected(new RuntimeException('password=DO_NOT_LOG; SELECT private_cookie'));
    $log = file_get_contents($path);
    if (!preg_match('/^[a-f0-9]{16}$/', $id) || !str_contains($log, $id)) throw new RuntimeException('Missing correlation id');
    if (str_contains($log, 'DO_NOT_LOG') || str_contains($log, 'private_cookie') || str_contains($log, 'SELECT')) throw new RuntimeException('Sensitive message leaked');
    if (!str_contains($log, 'api_error') || !str_contains($log, 'RuntimeException')) throw new RuntimeException('Missing diagnostic context');
    echo "PASS: correlation id and diagnostic context retained; exception message and secret markers excluded.\n";
} finally {
    ini_set('error_log', $old);
    unlink($path);
}
