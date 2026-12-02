<?php
declare(strict_types=1);

final class Database
{
    // Tạo kết nối PDO và đặt múi giờ cho phiên làm việc với cơ sở dữ liệu.
    public static function connect(array $settings): PDO
    {
        $dsn = sprintf('mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4',
            $settings['host'], $settings['port'], $settings['name']);
        $connection = new PDO($dsn, $settings['username'], $settings['password'], [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
        $connection->exec("SET time_zone = '+07:00'");
        return $connection;
    }
}
