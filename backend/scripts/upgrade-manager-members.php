<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require_once __DIR__.'/../core/Database.php';
$members_config = require __DIR__.'/../config/config.php';
$members_database = Database::connect($members_config['database']);
$members_database->exec(file_get_contents(__DIR__.'/../database/manager-members.sql'));
echo "Đã bổ sung danh sách thành viên riêng của từng quản lý; không tự gán tài khoản có sẵn.\n";
