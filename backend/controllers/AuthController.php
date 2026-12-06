<?php
declare(strict_types=1);

final class AuthController
{
    // Nhận model xác thực để xử lý yêu cầu tài khoản.
    public function __construct(private AuthModel $model)
    {
    }

    // Xử lý đăng nhập, đăng ký, tự đổi mật khẩu, đổi ảnh đại diện và đăng xuất.
    public function handle(string $action, array $input): array
    {
        if ($action === 'login') {
            $stamp = null;
            $user = $this->model->login(Validation::text($input, 'username', 80), Validation::password($input, 'password', 1), $stamp);
            session_regenerate_id(true);
            $_SESSION['user_id'] = (int) $user['ma'];
            $_SESSION['password_stamp'] = $stamp;
            $_SESSION['csrf'] = bin2hex(random_bytes(32));
            return ['user' => $user, 'csrf' => $_SESSION['csrf']];
        }
        if ($action === 'register') {
            $this->model->register($input);
            return ['message' => 'Đăng ký thành công. Vui lòng chờ quản trị viên duyệt.'];
        }
        if ($action === 'change_password') {
            $_SESSION['password_stamp'] = $this->model->change_password($input, (int) ($_SESSION['user_id'] ?? 0));
            session_regenerate_id(true);
            $_SESSION['csrf'] = bin2hex(random_bytes(32));
            return ['message' => 'Đã đổi mật khẩu.', 'csrf' => $_SESSION['csrf']];
        }
        if ($action === 'update_avatar') {
            $user = $this->model->update_avatar($input, (int) ($_SESSION['user_id'] ?? 0));
            return ['user' => $user, 'message' => 'Đã cập nhật ảnh đại diện.'];
        }
        $_SESSION = [];
        session_regenerate_id(true);
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
        return ['message' => 'Đã đăng xuất.', 'csrf' => $_SESSION['csrf']];
    }
}
