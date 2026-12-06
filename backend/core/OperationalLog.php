<?php
declare(strict_types=1);

final class OperationalLog
{
    // Không ghi request, mật khẩu, Session, truy vấn SQL hoặc thông báo lỗi thô.
    public static function unexpected(Throwable $error): string
    {
        $id = bin2hex(random_bytes(8));
        $event = [
            'event' => 'api_error',
            'request_id' => $id,
            'time' => gmdate(DATE_ATOM),
            'exception' => get_class($error),
            'source' => basename($error->getFile()),
            'line' => $error->getLine(),
        ];
        if ($error instanceof PDOException && preg_match('/^[A-Z0-9]{5}$/', (string)$error->getCode())) {
            $event['sqlstate'] = (string)$error->getCode();
        }
        error_log(json_encode($event, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE));
        return $id;
    }
}
