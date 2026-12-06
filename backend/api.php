<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

// Chỉ cho phép giao diện Live Server cục bộ gọi API kèm cookie đăng nhập.
$allowed_origins = ['http://127.0.0.1:5500', 'http://localhost:5500'];
$request_origin = (string) ($_SERVER['HTTP_ORIGIN'] ?? '');
if (in_array($request_origin, $allowed_origins, true)) {
    header('Access-Control-Allow-Origin: ' . $request_origin);
    header('Access-Control-Allow-Credentials: true');
    header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, X-CSRF-Token');
    header('Vary: Origin');
}
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(in_array($request_origin, $allowed_origins, true) ? 204 : 403);
    exit;
}

$config = require __DIR__ . '/config/config.php';
date_default_timezone_set($config['timezone']);
session_save_path(sys_get_temp_dir());
session_name('fleetops_session');
session_start(['cookie_httponly' => true, 'cookie_samesite' => 'Lax', 'cookie_secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off']);

spl_autoload_register(function (string $class_name): void {
    foreach (['core','models','controllers'] as $directory) {
        $path = __DIR__ . '/' . $directory . '/' . basename($class_name) . '.php';
        if (is_file($path)) {
            require_once $path;
            return;
        }
    }
});

try {
    $database = Database::connect($config['database']);
    $auth_model = new AuthModel($database);
    $action = (string) ($_GET['action'] ?? 'session');
    $method = $_SERVER['REQUEST_METHOD'];
    $input = [];
    if ($method === 'POST') {
        $input = json_decode(file_get_contents('php://input'), true, 32, JSON_THROW_ON_ERROR);
        if (!is_array($input)) {
            throw new InvalidArgumentException('Nội dung yêu cầu phải là một đối tượng JSON.');
        }
    } elseif ($method !== 'GET' || !in_array($action, ['session','snapshot'], true)) {
        http_response_code(405);
        throw new InvalidArgumentException('Phương thức không được hỗ trợ.');
    }
    $_SESSION['csrf'] ??= bin2hex(random_bytes(32));
    if ($method === 'POST' && !hash_equals($_SESSION['csrf'], (string) ($_SERVER['HTTP_X_CSRF_TOKEN'] ?? ''))) {
        http_response_code(403);
        throw new InvalidArgumentException('Phiên làm việc đã đổi. Vui lòng tải lại trang.');
    }
    if ($action === 'session') {
        $result = ['user' => $auth_model->session_user($_SESSION), 'csrf' => $_SESSION['csrf']];
    } elseif (in_array($action, ['login','register'], true)) {
        $result = (new AuthController($auth_model))->handle($action, $input);
    } else {
        $user = $auth_model->session_user($_SESSION);
        if (!$user) {
            http_response_code(401);
            throw new InvalidArgumentException('Vui lòng đăng nhập.');
        }
        $result = in_array($action, ['logout','update_avatar','change_password'], true)
            ? (new AuthController($auth_model))->handle($action, $input)
            : (new FleetController($database))->handle($action, $input, $user);
    }
    echo json_encode(['ok' => true, 'data' => $result], JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
} catch (Throwable $error) {
    if (http_response_code() < 400) {
        http_response_code($error instanceof PDOException ? 500 : 422);
    }
    $message = $error->getMessage();
    if ($error instanceof PDOException) {
        if ($error->getCode() === '23000') {
            http_response_code(422);
            $message = 'Dữ liệu bị trùng hoặc mã liên kết không hợp lệ. Kiểm tra biển số, số khung, mã hóa đơn và yêu cầu bảo dưỡng đang mở.';
        } else {
            header('X-Request-ID: ' . OperationalLog::unexpected($error));
            $message = 'Không thể xử lý dữ liệu. Kiểm tra MySQL XAMPP, cấu hình kết nối và nhật ký PHP.';
        }
    } elseif (!$error instanceof InvalidArgumentException && !$error instanceof JsonException) {
        http_response_code(500);
        header('X-Request-ID: ' . OperationalLog::unexpected($error));
        $message = 'Không thể xử lý yêu cầu. Vui lòng thử lại hoặc liên hệ quản trị viên.';
    }
    echo json_encode(['ok' => false, 'message' => $message], JSON_UNESCAPED_UNICODE);
}
