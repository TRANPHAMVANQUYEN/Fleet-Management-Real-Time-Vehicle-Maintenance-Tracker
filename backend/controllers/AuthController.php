<?php
declare(strict_types=1);

final class AuthController
{
    public function __construct(private AuthModel $model)
    {
    }

    public function handle(string $action, array $input): array
    {
        if ($action === 'login') {
            $user = $this->model->login(Validation::text($input, 'username', 80), Validation::text($input, 'password', 72));
            session_regenerate_id(true);
            $_SESSION['user_id'] = (int) $user['ma'];
            $_SESSION['csrf'] = bin2hex(random_bytes(32));
            return ['user' => $user, 'csrf' => $_SESSION['csrf']];
        }
        if ($action === 'register') {
            $this->model->register($input);
            return ['message' => 'Đăng ký thành công. Vui lòng chờ quản trị viên duyệt.'];
        }
        $_SESSION = [];
        session_regenerate_id(true);
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
        return ['message' => 'Đã đăng xuất.', 'csrf' => $_SESSION['csrf']];
    }
}
