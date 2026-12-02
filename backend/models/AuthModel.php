<?php
declare(strict_types=1);

final class AuthModel extends BaseModel
{
    public const MIN_PASSWORD_LENGTH = 8;
    public const MAX_AVATAR_BYTES = 10 * 1024 * 1024;

    // Lấy thông tin tài khoản đang hoạt động cùng các vai trò được cấp.
    public function find_user(int $user_id): ?array
    {
        $users = $this->rows('SELECT ma, ten_dang_nhap, ho_ten, thu_dien_tu, avatar_url, ma_gara, trang_thai FROM tai_khoan WHERE ma = ?', [$user_id]);
        if (!$users || $users[0]['trang_thai'] !== 'HOAT_DONG') {
            return null;
        }
        $user = $users[0];
        $user['roles'] = array_column($this->rows('SELECT v.ky_hieu FROM vai_tro v JOIN tai_khoan_vai_tro t ON t.ma_vai_tro = v.ma WHERE t.ma_tai_khoan = ?', [$user_id]), 'ky_hieu');
        return $user;
    }

    // Kiểm tra và lưu ảnh đại diện của tài khoản, dọn ảnh tải lên khi cần.
    public function update_avatar(array $input, int $user_id): array
    {
        $image = $input['image'] ?? null;
        if (!is_array($image) || !is_string($image['url'] ?? null) || !str_starts_with($image['url'], 'data:image/')) {
            throw new InvalidArgumentException('Vui lòng chọn ảnh JPG, PNG hoặc WebP để tải lên.');
        }
        $created = [];
        $previous = null;
        try {
            $this->transaction(function () use ($image, $user_id, &$created, &$previous): void {
                $account = $this->rows("SELECT avatar_url FROM tai_khoan WHERE ma=? AND trang_thai='HOAT_DONG' FOR UPDATE", [$user_id]);
                if (!$account) {
                    http_response_code(401);
                    throw new InvalidArgumentException('Phiên đăng nhập không còn hợp lệ.');
                }
                $previous = $account[0]['avatar_url'];
                $saved = Media::save($image, 'avatars', self::MAX_AVATAR_BYTES);
                $created[] = $saved['url'];
                $this->execute('UPDATE tai_khoan SET avatar_url=? WHERE ma=?', [$saved['url'], $user_id]);
                $this->execute('UPDATE tai_xe SET avatar_url=? WHERE ma_tai_khoan=?', [$saved['url'], $user_id]);
                $this->audit($user_id, 'UPDATE_OWN_AVATAR', 'tai_khoan', $user_id);
            });
        } catch (Throwable $error) {
            Media::remove_uploads($created);
            throw $error;
        }
        // Cleanup runs only after commit; never delete a photo shared by another record.
        if ($previous && $previous !== $created[0]) {
            try {
                $references = $this->rows('SELECT ma FROM tai_khoan WHERE avatar_url=? UNION ALL SELECT ma FROM tai_xe WHERE avatar_url=? LIMIT 1', [$previous, $previous]);
                if (!$references) Media::remove_uploads([$previous]);
            } catch (Throwable) {
                error_log('VietFleet: không dọn được ảnh đại diện cũ.');
            }
        }
        return $this->find_user($user_id);
    }

    // Xác minh tài khoản và mật khẩu trước khi trả về thông tin người đăng nhập.
    public function login(string $username, string $password): array
    {
        $accounts = $this->rows('SELECT ma, mat_khau_bam FROM tai_khoan WHERE ten_dang_nhap = ?', [$username]);
        if (!$accounts || !password_verify($password, $accounts[0]['mat_khau_bam'])) {
            throw new InvalidArgumentException('Tên đăng nhập hoặc mật khẩu không đúng.');
        }
        $user = $this->find_user((int) $accounts[0]['ma']);
        if (!$user) {
            throw new InvalidArgumentException('Tài khoản đang chờ duyệt hoặc đã bị khóa.');
        }
        return $user;
    }

    // Kiểm tra thông tin đăng ký và tạo tài khoản chờ phê duyệt.
    public function register(array $input): void
    {
        $username = Validation::text($input, 'username', 80);
        $name = Validation::text($input, 'name');
        $email = Validation::text($input, 'email');
        $password = Validation::text($input, 'password', 72);
        if (!preg_match('/^[a-zA-Z0-9_.-]{3,80}$/', $username) || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            throw new InvalidArgumentException('Tên đăng nhập từ 3 ký tự không dấu; email phải hợp lệ.');
        }
        if (strlen($password) < self::MIN_PASSWORD_LENGTH) {
            throw new InvalidArgumentException('Mật khẩu cần ít nhất 8 ký tự.');
        }
        $this->execute('INSERT INTO tai_khoan (ten_dang_nhap, ho_ten, thu_dien_tu, mat_khau_bam) VALUES (?, ?, ?, ?)',
            [$username, $name, $email, password_hash($password, PASSWORD_DEFAULT)]);
    }

    // Kích hoạt tài khoản chờ duyệt và cấp vai trò được chọn.
    public function approve(int $account_id, int $role_id, int $user_id): void
    {
        $this->transaction(function () use ($account_id, $role_id, $user_id): void {
            $account = $this->rows("SELECT ma FROM tai_khoan WHERE ma = ? AND trang_thai = 'CHO_DUYET' FOR UPDATE", [$account_id]);
            if (!$account || !$this->rows("SELECT ma FROM vai_tro WHERE ma = ? AND ky_hieu <> 'GARA'", [$role_id])) {
                throw new InvalidArgumentException('Tài khoản hoặc vai trò không hợp lệ. Tài khoản gara cần cấp riêng theo gara.');
            }
            $this->execute("UPDATE tai_khoan SET trang_thai = 'HOAT_DONG', ma_nguoi_duyet = ?, duyet_luc = NOW() WHERE ma = ?", [$user_id, $account_id]);
            $this->execute('INSERT INTO tai_khoan_vai_tro (ma_tai_khoan, ma_vai_tro, ma_nguoi_cap) VALUES (?, ?, ?)', [$account_id, $role_id, $user_id]);
            $this->audit($user_id, 'APPROVE_ACCOUNT', 'tai_khoan', $account_id);
        });
    }

    // Khóa, mở khóa hoặc xóa mềm tài khoản tài xế thuộc phạm vi quản lý.
    public function manage_driver_account(int $driver_id, string $operation, array $user): void
    {
        if (!array_intersect($user['roles'], ['QUAN_LY'])) {
            http_response_code(403);
            throw new InvalidArgumentException('Bạn không có quyền quản lý tài khoản tài xế.');
        }
        if (!in_array($operation, ['lock','unlock','delete'], true)) {
            throw new InvalidArgumentException('Thao tác tài khoản không hợp lệ.');
        }
        $this->transaction(function () use ($driver_id, $operation, $user): void {
            $drivers = $this->rows('SELECT ma_tai_khoan FROM tai_xe WHERE ma=? FOR UPDATE', [$driver_id]);
            if (!$drivers || !$drivers[0]['ma_tai_khoan']) {
                throw new InvalidArgumentException('Hồ sơ tài xế chưa liên kết tài khoản.');
            }
            $account_id = (int) $drivers[0]['ma_tai_khoan'];
            $account = $this->rows('SELECT trang_thai FROM tai_khoan WHERE ma=? FOR UPDATE', [$account_id])[0];
            $roles = array_column($this->rows('SELECT v.ky_hieu FROM tai_khoan_vai_tro t JOIN vai_tro v ON v.ma=t.ma_vai_tro WHERE t.ma_tai_khoan=?', [$account_id]), 'ky_hieu');
            if ($account_id === (int) $user['ma'] || !in_array('TAI_XE', $roles, true) || array_diff($roles, ['TAI_XE'])) {
                http_response_code(403);
                throw new InvalidArgumentException('Chỉ được quản lý tài khoản tài xế; không được thao tác tài khoản của mình hoặc tài khoản có vai trò khác.');
            }
            if ($account['trang_thai'] === 'DA_XOA') {
                throw new InvalidArgumentException('Tài khoản đã xóa, không thể khóa hoặc kích hoạt lại.');
            }
            $expected = $operation === 'unlock' ? ['KHOA'] : ($operation === 'lock' ? ['HOAT_DONG'] : ['HOAT_DONG','KHOA']);
            if (!in_array($account['trang_thai'], $expected, true)) {
                throw new InvalidArgumentException('Trạng thái tài khoản đã thay đổi. Vui lòng tải lại hồ sơ.');
            }
            if ($operation === 'delete') {
                $this->execute("UPDATE tai_khoan SET trang_thai='DA_XOA', xoa_luc=NOW(6), mat_khau_bam=?, ma_xac_thuc_bam=NULL, ma_khoi_phuc_bam=NULL, het_han_khoi_phuc=NULL WHERE ma=?", [password_hash(bin2hex(random_bytes(32)), PASSWORD_DEFAULT), $account_id]);
            } else {
                $this->execute('UPDATE tai_khoan SET trang_thai=? WHERE ma=?', [$operation === 'lock' ? 'KHOA' : 'HOAT_DONG', $account_id]);
            }
            $this->execute('UPDATE tai_xe SET hoat_dong=? WHERE ma=?', [$operation === 'unlock' ? 1 : 0, $driver_id]);
            $this->audit((int) $user['ma'], strtoupper($operation) . '_DRIVER_ACCOUNT', 'tai_khoan', $account_id);
        });
    }
}
