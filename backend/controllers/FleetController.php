<?php
declare(strict_types=1);

final class FleetController
{
    private const SYSTEM_ACTIONS = ['save_system_account','save_system_setting','system_audit','approve_account','reset_password'];
    private const ACTION_ROLES = [
        'reset_password' => ['QUAN_TRI','QUAN_LY'],
        'save_vehicle' => ['QUAN_LY'], 'archive_vehicle' => ['QUAN_LY'],
        'save_driver' => ['QUAN_LY'], 'save_document' => ['QUAN_LY'],
        'assign' => ['QUAN_LY','DIEU_PHOI'], 'finish_assignment' => ['QUAN_LY','DIEU_PHOI'],
        'update_assignment' => ['QUAN_LY','DIEU_PHOI'], 'delete_assignment' => ['QUAN_LY','DIEU_PHOI'],
        'confirm_assignment' => ['TAI_XE'],
        'log_mileage' => ['QUAN_LY','TAI_XE'], 'record_fuel' => ['QUAN_LY','TAI_XE'],
        'create_request' => ['QUAN_LY','TAI_XE'], 'transition' => ['QUAN_LY','GARA'],
        'save_rule' => ['QUAN_LY'], 'record_expense' => ['QUAN_LY','KE_TOAN'],
        'reconcile' => ['QUAN_LY','KE_TOAN'], 'report_incident' => ['QUAN_LY','TAI_XE'],
        'resolve_incident' => ['QUAN_LY'], 'approve_account' => ['QUAN_TRI'],
        'lock_driver_account' => ['QUAN_LY'],
        'unlock_driver_account' => ['QUAN_LY'],
        'delete_driver_account' => ['QUAN_LY'],
        'save_system_account' => ['QUAN_TRI'], 'save_system_setting' => ['QUAN_TRI'],
        'system_audit' => ['QUAN_TRI'],
        'member_candidates' => ['QUAN_LY'], 'add_member' => ['QUAN_LY'],
        'create_member' => ['QUAN_LY'], 'remove_member' => ['QUAN_LY'],
    ];

    // Nhận kết nối cơ sở dữ liệu cho các chức năng đội xe.
    public function __construct(private PDO $database)
    {
    }

    // Kiểm tra quyền theo hành động và chuyển yêu cầu đến model nghiệp vụ tương ứng.
    public function handle(string $action, array $input, array $user): array
    {
        if ($action === 'snapshot') {
            return (new FleetModel($this->database))->snapshot($user);
        }
        if (in_array('QUAN_TRI', $user['roles'], true) && !in_array($action, self::SYSTEM_ACTIONS, true)) {
            http_response_code(403);
            throw new InvalidArgumentException('Quản trị viên hệ thống không thực hiện nghiệp vụ điều hành đội xe.');
        }
        if (!isset(self::ACTION_ROLES[$action])) {
            throw new InvalidArgumentException('Không tìm thấy chức năng.');
        }
        if (!array_intersect($user['roles'], self::ACTION_ROLES[$action])) {
            http_response_code(403);
            throw new InvalidArgumentException('Bạn không có quyền thực hiện thao tác này.');
        }
        $user_id = (int) $user['ma'];
        if ($action === 'reset_password') {
            $stamp = (new AuthModel($this->database))->reset_password($input, $user);
            if ($stamp !== null) {
                $_SESSION['password_stamp'] = $stamp;
                session_regenerate_id(true);
                $_SESSION['csrf'] = bin2hex(random_bytes(32));
            }
            return ['message' => 'Đã đổi mật khẩu tài khoản.'] + ($stamp !== null ? ['csrf' => $_SESSION['csrf']] : []);
        }
        $system_model = new SystemModel($this->database);
        if ($action === 'system_audit') return $system_model->audit_log($input, $user);
        if ($action === 'member_candidates') return ['candidates' => (new MemberModel($this->database))->candidates($user)];
        $vehicle_model = new VehicleModel($this->database);
        $operation_model = new OperationModel($this->database);
        $maintenance_model = new MaintenanceModel($this->database);
        match ($action) {
            'add_member' => (new MemberModel($this->database))->add($input, $user),
            'create_member' => (new MemberModel($this->database))->create($input, $user),
            'remove_member' => (new MemberModel($this->database))->remove($input, $user),
            'save_system_account' => $system_model->save_account($input, $user),
            'save_system_setting' => $system_model->save_setting($input, $user),
            'save_vehicle' => $vehicle_model->save($input, $user_id),
            'archive_vehicle' => $vehicle_model->archive(Validation::id($input), $user_id),
            'save_driver' => $vehicle_model->save_driver($input, $user_id),
            'save_document' => $vehicle_model->save_document($input, $user_id),
            'assign' => $operation_model->assign($input, $user_id),
            'update_assignment' => $operation_model->update_assignment($input, $user_id),
            'delete_assignment' => $operation_model->delete_assignment($input, $user_id),
            'confirm_assignment' => $operation_model->confirm_assignment(Validation::id($input), $user, isset($input['revision']) ? Validation::text($input,'revision',64) : null),
            'finish_assignment' => $operation_model->finish_assignment(Validation::id($input), $user_id),
            'log_mileage' => $operation_model->log_mileage($input, $user),
            'record_fuel' => $operation_model->record_fuel($input, $user),
            'record_expense' => $operation_model->record_expense($input, $user_id),
            'reconcile' => $operation_model->reconcile(Validation::id($input), $user_id),
            'report_incident' => $operation_model->report_incident($input, $user),
            'resolve_incident' => $operation_model->resolve_incident(Validation::id($input), $user_id),
            'create_request' => $maintenance_model->create_request($input, $user),
            'transition' => $maintenance_model->transition($input, $user),
            'save_rule' => $maintenance_model->save_rule($input, $user_id),
            'approve_account' => (new AuthModel($this->database))->approve(Validation::id($input), Validation::id($input, 'role_id'), $user_id),
            'lock_driver_account' => (new AuthModel($this->database))->manage_driver_account(Validation::id($input), 'lock', $user),
            'unlock_driver_account' => (new AuthModel($this->database))->manage_driver_account(Validation::id($input), 'unlock', $user),
            'delete_driver_account' => (new AuthModel($this->database))->manage_driver_account(Validation::id($input), 'delete', $user),
        };
        return ['message' => 'Đã lưu dữ liệu thành công.'];
    }
}
