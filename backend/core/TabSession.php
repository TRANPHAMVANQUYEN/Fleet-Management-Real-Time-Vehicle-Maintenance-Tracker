<?php
declare(strict_types=1);

final class TabSession
{
    // Mã tab chỉ chọn cookie; xác thực vẫn dựa trên PHP Session ID HttpOnly.
    public static function name(?string $tab): string
    {
        if ($tab === null) return 'fleetops_session'; // HTTP client cũ vẫn hoạt động.
        if (!preg_match('/^[a-f0-9]{32}$/D', $tab)) {
            http_response_code(400);
            throw new InvalidArgumentException('Mã phiên tab không hợp lệ. Vui lòng tải lại trang.');
        }
        return 'fleetops_tab_' . $tab;
    }

    public static function start(?string $tab): void
    {
        $name = self::name($tab);
        session_save_path(sys_get_temp_dir());
        session_name($name);
        $options = [
            'use_strict_mode' => true,
            'use_only_cookies' => true,
            'use_trans_sid' => false,
            'cookie_httponly' => true,
            'cookie_samesite' => 'Lax',
            'cookie_secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
        ];
        if ($tab !== null) {
            $options['cookie_path'] = rtrim(dirname($_SERVER['SCRIPT_NAME']), '/') . '/';
        }
        if (!session_start($options)) throw new RuntimeException('Không thể khởi tạo phiên đăng nhập.');
    }
}
