<?php
declare(strict_types=1);

return [
    'database' => [
        'host' => getenv('DB_HOST') ?: 'db',
        'port' => getenv('DB_PORT') ?: '3306',
        'name' => getenv('DB_NAME') ?: 'quan_ly_doi_xe',
        'username' => getenv('DB_USER') ?: 'vietfleet',
        'password' => getenv('DB_PASSWORD') ?: '',
    ],
    'timezone' => 'Asia/Ho_Chi_Minh',
];
