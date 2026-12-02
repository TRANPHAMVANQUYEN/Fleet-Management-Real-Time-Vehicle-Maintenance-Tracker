<?php
declare(strict_types=1);

final class MemberModel extends BaseModel
{
    private const ROLES = ['DIEU_PHOI','KE_TOAN','TAI_XE'];
    private const EXISTING_ROLES = ['DIEU_PHOI','KE_TOAN','TAI_XE','GARA'];

    // Kiểm tra vai trò quản lý đội xe và trả về mã người quản lý.
    private function authorize(array $user): int
    {
        if (!in_array('QUAN_LY', $user['roles'], true)) {
            http_response_code(403);
            throw new InvalidArgumentException('Chỉ quản lý đội xe được quản lý danh sách thành viên của mình.');
        }
        return (int) $user['ma'];
    }

    // Tạo phần truy vấn thông tin tài khoản và các vai trò dùng chung.
    private function account_query(string $extra = ''): string
    {
        return "SELECT a.ma,a.ten_dang_nhap,a.ho_ten,a.thu_dien_tu,a.avatar_url,a.trang_thai $extra,
            (SELECT GROUP_CONCAT(v.ky_hieu ORDER BY v.ma) FROM tai_khoan_vai_tro r JOIN vai_tro v ON v.ma=r.ma_vai_tro WHERE r.ma_tai_khoan=a.ma) AS vai_tro
            FROM tai_khoan a";
    }

    // Lấy danh sách thành viên đang liên kết với người quản lý.
    public function members(array $user): array
    {
        $owner = $this->authorize($user);
        return $this->rows($this->account_query(', m.them_luc') . ' JOIN thanh_vien_quan_ly m ON m.ma_thanh_vien=a.ma WHERE m.ma_quan_ly=? ORDER BY m.them_luc DESC,a.ma DESC', [$owner]);
    }

    // Lấy các tài khoản hoạt động có vai trò phù hợp và chưa thuộc quản lý nào.
    public function candidates(array $user): array
    {
        $owner = $this->authorize($user);
        return $this->rows($this->account_query()." WHERE a.ma<>? AND a.trang_thai='HOAT_DONG'
            AND EXISTS (SELECT 1 FROM tai_khoan_vai_tro r JOIN vai_tro v ON v.ma=r.ma_vai_tro WHERE r.ma_tai_khoan=a.ma AND v.ky_hieu IN ('DIEU_PHOI','KE_TOAN','TAI_XE','GARA'))
            AND NOT EXISTS (SELECT 1 FROM tai_khoan_vai_tro r JOIN vai_tro v ON v.ma=r.ma_vai_tro WHERE r.ma_tai_khoan=a.ma AND v.ky_hieu NOT IN ('DIEU_PHOI','KE_TOAN','TAI_XE','GARA'))
            AND NOT EXISTS (SELECT 1 FROM thanh_vien_quan_ly m WHERE m.ma_thanh_vien=a.ma) ORDER BY a.ho_ten,a.ma", [$owner]);
    }

    // Liên kết tài khoản có sẵn vào danh sách thành viên sau khi kiểm tra điều kiện.
    public function add(array $input, array $user): void
    {
        $owner = $this->authorize($user);
        $id = Validation::id($input, 'account_id');
        $this->transaction(function () use ($owner, $id): void {
            $account = $this->rows('SELECT trang_thai FROM tai_khoan WHERE ma=? FOR UPDATE', [$id]);
            $roles = array_column($this->rows('SELECT v.ky_hieu FROM tai_khoan_vai_tro r JOIN vai_tro v ON v.ma=r.ma_vai_tro WHERE r.ma_tai_khoan=?', [$id]), 'ky_hieu');
            if ($id === $owner || !$account || $account[0]['trang_thai'] !== 'HOAT_DONG' || !$roles || array_diff($roles, self::EXISTING_ROLES)) {
                throw new InvalidArgumentException('Chỉ thêm tài khoản đang hoạt động có vai trò điều phối viên, kế toán, tài xế hoặc gara.');
            }
            if ($this->rows('SELECT ma_quan_ly FROM thanh_vien_quan_ly WHERE ma_thanh_vien=?', [$id])) throw new InvalidArgumentException('Tài khoản đã thuộc danh sách thành viên của một quản lý.');
            $this->execute('INSERT INTO thanh_vien_quan_ly (ma_thanh_vien,ma_quan_ly) VALUES (?,?)', [$id,$owner]);
            $this->audit($owner, 'ADD_MANAGER_MEMBER', 'thanh_vien_quan_ly', $id);
        });
    }

    // Tạo tài khoản thành viên, hồ sơ tài xế nếu cần và liên kết với người quản lý.
    public function create(array $input, array $user): void
    {
        $owner = $this->authorize($user);
        $role = Validation::choice($input, 'role', self::ROLES);
        $username = Validation::text($input, 'username', 80);
        $password = Validation::text($input, 'password', 72);
        $name = Validation::text($input, 'name');
        $email = Validation::text($input, 'email');
        if (!preg_match('/^[a-zA-Z0-9_.-]{3,80}$/D', $username) || strlen($password) < AuthModel::MIN_PASSWORD_LENGTH) throw new InvalidArgumentException('Tên đăng nhập từ 3 ký tự không dấu; mật khẩu từ 8 ký tự.');
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) throw new InvalidArgumentException('Email không hợp lệ.');
        $this->transaction(function () use ($input, $owner, $role, $username, $password, $name, $email): void {
            if ($this->rows('SELECT ma FROM tai_khoan WHERE ten_dang_nhap=? OR thu_dien_tu=?', [$username,$email])) throw new InvalidArgumentException('Tên đăng nhập hoặc email đã được sử dụng.');
            $roles = $this->rows('SELECT ma FROM vai_tro WHERE ky_hieu=?', [$role]);
            if (!$roles) throw new InvalidArgumentException('Vai trò chưa được cấu hình.');
            $this->execute("INSERT INTO tai_khoan (ten_dang_nhap,mat_khau_bam,ho_ten,thu_dien_tu,trang_thai,ma_nguoi_duyet,duyet_luc) VALUES (?,?,?,?,'HOAT_DONG',?,NOW(6))", [$username,password_hash($password,PASSWORD_DEFAULT),$name,$email,$owner]);
            $id = (int) $this->database->lastInsertId();
            $this->execute('INSERT INTO tai_khoan_vai_tro (ma_tai_khoan,ma_vai_tro,ma_nguoi_cap) VALUES (?,?,?)', [$id,$roles[0]['ma'],$owner]);
            if ($role === 'TAI_XE') {
                $group = Validation::id($input, 'group_id');
                if (!$this->rows('SELECT ma FROM nhom_xe WHERE ma=? AND hoat_dong=1', [$group])) throw new InvalidArgumentException('Nhóm xe không hoạt động hoặc không tồn tại.');
                $issued = Validation::date_time($input, 'issued');
                $expires = Validation::date_time($input, 'expires');
                if ($expires < $issued) throw new InvalidArgumentException('Ngày hết hạn giấy phép phải sau hoặc bằng ngày cấp.');
                $this->execute('INSERT INTO tai_xe (ma_tai_khoan,ma_nhom_xe,ho_ten,dien_thoai) VALUES (?,?,?,?)', [$id,$group,$name,Validation::text($input,'phone',30)]);
                $driver_id = (int) $this->database->lastInsertId();
                $this->execute('INSERT INTO giay_phep_lai_xe (ma_tai_xe,so_giay_phep,hang,ngay_cap,ngay_het_han) VALUES (?,?,?,?,?)', [$driver_id,Validation::text($input,'license',40),Validation::text($input,'grade',15),$issued,$expires]);
            }
            $this->execute('INSERT INTO thanh_vien_quan_ly (ma_thanh_vien,ma_quan_ly) VALUES (?,?)', [$id,$owner]);
            $this->audit($owner, 'CREATE_MANAGER_MEMBER', 'tai_khoan', $id);
        });
    }

    // Gỡ liên kết thành viên thuộc người quản lý mà không xóa tài khoản.
    public function remove(array $input, array $user): void
    {
        $owner = $this->authorize($user);
        $id = Validation::id($input, 'account_id');
        $this->transaction(function () use ($owner,$id): void {
            if (!$this->rows('SELECT ma_thanh_vien FROM thanh_vien_quan_ly WHERE ma_thanh_vien=? AND ma_quan_ly=? FOR UPDATE', [$id,$owner])) {
                http_response_code(403);
                throw new InvalidArgumentException('Thành viên không thuộc danh sách của bạn.');
            }
            $this->execute('DELETE FROM thanh_vien_quan_ly WHERE ma_thanh_vien=? AND ma_quan_ly=?', [$id,$owner]);
            $this->audit($owner, 'REMOVE_MANAGER_MEMBER', 'thanh_vien_quan_ly', $id);
        });
    }
}
