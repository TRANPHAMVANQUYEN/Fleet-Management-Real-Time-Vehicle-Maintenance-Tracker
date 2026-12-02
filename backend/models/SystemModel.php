<?php
declare(strict_types=1);

final class SystemModel extends BaseModel
{
    private const CONFIG_LIMITS = [
        'mat_ket_noi_giay' => [10, 86400],
        'luu_vi_tri_ngay' => [1, 3650],
        'so_lan_thu_gui_toi_da' => [1, 20],
    ];

    // Kiểm tra người dùng có vai trò quản trị viên hệ thống.
    private function authorize(array $user): void
    {
        if (!in_array('QUAN_TRI', $user['roles'], true)) {
            http_response_code(403);
            throw new InvalidArgumentException('Chỉ quản trị viên hệ thống được thực hiện thao tác này.');
        }
    }

    // Tổng hợp tài khoản, vai trò, cấu hình và dữ liệu quản trị được phép xem.
    public function snapshot(array $user): array
    {
        $this->authorize($user);
        return [
            'accounts' => $this->rows("SELECT a.ma,a.ten_dang_nhap,a.ho_ten,a.thu_dien_tu,a.trang_thai,a.ma_gara,a.tao_luc,a.duyet_luc,a.xoa_luc,t.ma AS ma_tai_xe,
                (SELECT GROUP_CONCAT(r.ma_vai_tro ORDER BY r.ma_vai_tro) FROM tai_khoan_vai_tro r WHERE r.ma_tai_khoan=a.ma) AS role_ids
                FROM tai_khoan a LEFT JOIN tai_xe t ON t.ma_tai_khoan=a.ma ORDER BY a.ma DESC"),
            'roles' => $this->rows('SELECT * FROM vai_tro'),
            'settings' => $this->rows('SELECT c.*,a.ho_ten AS nguoi_sua FROM cau_hinh_he_thong c LEFT JOIN tai_khoan a ON a.ma=c.ma_nguoi_sua ORDER BY c.khoa'),
            'account_drivers' => $this->rows('SELECT ma,ho_ten,ma_tai_khoan FROM tai_xe ORDER BY ho_ten'),
            'groups' => $this->rows('SELECT ma,ten FROM nhom_xe WHERE hoat_dong=1 ORDER BY ma'),
            'garages' => $this->rows('SELECT ma,ten,hoat_dong FROM gara WHERE hoat_dong=1 ORDER BY ten'),
            'role_permissions' => $this->rows('SELECT r.ma_vai_tro,q.ky_hieu,q.ten FROM vai_tro_quyen r JOIN quyen q ON q.ma=r.ma_quyen ORDER BY r.ma_vai_tro,q.ma'),
            'audit' => $this->rows('SELECT n.*,a.ho_ten,a.ten_dang_nhap FROM nhat_ky_he_thong n LEFT JOIN tai_khoan a ON a.ma=n.ma_tai_khoan ORDER BY n.ma DESC LIMIT 100'),
        ];
    }

    // Lưu trạng thái, vai trò và liên kết hồ sơ tài khoản với các ràng buộc quản trị.
    public function save_account(array $input, array $user): void
    {
        $this->authorize($user);
        $this->transaction(function () use ($input, $user): void {
            // Khóa cùng một tập quản trị trước khi đổi quyền/trạng thái để tránh mất quản trị cuối cùng.
            $admins = $this->rows("SELECT a.ma FROM tai_khoan a JOIN tai_khoan_vai_tro r ON r.ma_tai_khoan=a.ma JOIN vai_tro v ON v.ma=r.ma_vai_tro WHERE v.ky_hieu='QUAN_TRI' AND a.trang_thai='HOAT_DONG' ORDER BY a.ma FOR UPDATE");
            $id = empty($input['id']) ? 0 : Validation::id($input);
            $before = $id ? ($this->rows('SELECT ma,ho_ten,thu_dien_tu,trang_thai,ma_gara FROM tai_khoan WHERE ma=? FOR UPDATE', [$id])[0] ?? null) : null;
            if ($id && (!$before || $before['trang_thai'] === 'DA_XOA')) throw new InvalidArgumentException('Tài khoản không tồn tại hoặc đã xóa.');
            $status = Validation::choice($input, 'status', ['HOAT_DONG','KHOA','DA_XOA']);
            if (!$id && $status !== 'HOAT_DONG') throw new InvalidArgumentException('Tài khoản mới phải ở trạng thái hoạt động.');
            $name = Validation::text($input, 'name');
            $email = Validation::text($input, 'email');
            if (!filter_var($email, FILTER_VALIDATE_EMAIL)) throw new InvalidArgumentException('Email không hợp lệ.');
            $raw_roles = $input['role_ids'] ?? null;
            if (!is_array($raw_roles) || !$raw_roles) throw new InvalidArgumentException('Cần chọn ít nhất một vai trò.');
            $role_ids = [];
            foreach ($raw_roles as $role_id) $role_ids[] = Validation::id(['id' => $role_id]);
            $role_ids = array_values(array_unique($role_ids));
            $marks = implode(',', array_fill(0, count($role_ids), '?'));
            $roles = $this->rows("SELECT ma,ky_hieu FROM vai_tro WHERE ma IN ($marks)", $role_ids);
            if (count($roles) !== count($role_ids)) throw new InvalidArgumentException('Vai trò không hợp lệ.');
            $symbols = array_column($roles, 'ky_hieu');
            $old_roles = $id ? array_column($this->rows('SELECT ma_vai_tro FROM tai_khoan_vai_tro WHERE ma_tai_khoan=?', [$id]), 'ma_vai_tro') : [];
            $is_admin = in_array('QUAN_TRI', $symbols, true);
            if ($id === (int) $user['ma'] && ($status !== 'HOAT_DONG' || !$is_admin)) throw new InvalidArgumentException('Không được tự khóa, xóa hoặc gỡ quyền quản trị của chính mình.');
            if (in_array($id, array_map('intval', array_column($admins, 'ma')), true) && count($admins) <= 1 && ($status !== 'HOAT_DONG' || !$is_admin)) throw new InvalidArgumentException('Phải giữ ít nhất một quản trị viên đang hoạt động.');
            $garage_id = in_array('GARA', $symbols, true) ? Validation::id($input, 'garage_id') : null;
            if ($garage_id && !$this->rows('SELECT ma FROM gara WHERE ma=? AND hoat_dong=1', [$garage_id])) throw new InvalidArgumentException('Gara không tồn tại hoặc đã ngừng hoạt động.');
            $linked = $id ? ($this->rows('SELECT ma FROM tai_xe WHERE ma_tai_khoan=? FOR UPDATE', [$id])[0] ?? null) : null;
            $create_driver = in_array('TAI_XE', $symbols, true) && ($input['create_driver'] ?? false) === true;
            if ($create_driver && $linked) throw new InvalidArgumentException('Tài khoản đã có hồ sơ tài xế liên kết; không tạo hồ sơ thay thế.');
            $driver_id = in_array('TAI_XE', $symbols, true) && !$create_driver ? Validation::id($input, 'driver_id') : null;
            $driver_profile = null;
            if ($create_driver) {
                $group = Validation::id($input, 'group_id');
                if (!$this->rows('SELECT ma FROM nhom_xe WHERE ma=? AND hoat_dong=1', [$group])) throw new InvalidArgumentException('Nhóm xe không hoạt động hoặc không tồn tại.');
                $issued = Validation::date_time($input, 'issued');
                $expires = Validation::date_time($input, 'expires');
                if ($expires < $issued) throw new InvalidArgumentException('Ngày hết hạn giấy phép phải sau hoặc bằng ngày cấp.');
                $driver_profile = [$group, Validation::text($input, 'phone', 30), Validation::text($input, 'license', 40), Validation::text($input, 'grade', 15), $issued, $expires];
            }
            if ($linked && $driver_id && (int) $linked['ma'] !== $driver_id) throw new InvalidArgumentException('Không được đổi hồ sơ tài xế đã liên kết để bảo toàn lịch sử.');
            if ($driver_id) {
                $driver = $this->rows('SELECT ma_tai_khoan FROM tai_xe WHERE ma=? FOR UPDATE', [$driver_id]);
                if (!$driver || ($driver[0]['ma_tai_khoan'] && (int) $driver[0]['ma_tai_khoan'] !== $id)) throw new InvalidArgumentException('Hồ sơ tài xế đã thuộc tài khoản khác hoặc không tồn tại.');
            }
            if ($linked && !$driver_id && $this->rows("SELECT ma FROM phan_cong WHERE ma_tai_xe=? AND trang_thai IN ('CHO_XAC_NHAN','DA_XAC_NHAN','DANG_THUC_HIEN') AND ket_thuc>NOW()", [$linked['ma']])) throw new InvalidArgumentException('Cần xử lý phân công còn hiệu lực trước khi gỡ vai trò tài xế.');
            if ($before && $before['ma_gara'] && (int) $before['ma_gara'] !== (int) $garage_id && $this->rows("SELECT ma FROM lich_hen_gara WHERE ma_gara=? AND trang_thai IN ('DE_XUAT','DA_XAC_NHAN')", [$before['ma_gara']])) throw new InvalidArgumentException('Gara đang có lịch hẹn mở; chưa thể đổi liên kết hoặc gỡ vai trò gara.');
            if (!$id) {
                $username = Validation::text($input, 'username', 80);
                $password = Validation::text($input, 'password', 72);
                if (!preg_match('/^[a-zA-Z0-9_.-]{3,80}$/', $username) || strlen($password) < AuthModel::MIN_PASSWORD_LENGTH) throw new InvalidArgumentException('Tên đăng nhập từ 3 ký tự không dấu; mật khẩu từ 8 ký tự.');
                $this->execute("INSERT INTO tai_khoan (ten_dang_nhap,mat_khau_bam,ho_ten,thu_dien_tu,trang_thai,ma_nguoi_duyet,duyet_luc,ma_gara) VALUES (?,?,?,?,'HOAT_DONG',?,NOW(6),?)", [$username,password_hash($password, PASSWORD_DEFAULT),$name,$email,$user['ma'],$garage_id]);
                $id = (int) $this->database->lastInsertId();
            } else {
                $this->execute('UPDATE tai_khoan SET ho_ten=?,thu_dien_tu=?,trang_thai=?,ma_gara=?,ma_nguoi_duyet=COALESCE(ma_nguoi_duyet,?),duyet_luc=COALESCE(duyet_luc,NOW(6)) WHERE ma=?', [$name,$email,$status,$garage_id,$user['ma'],$id]);
                if ($status === 'DA_XOA') $this->execute('UPDATE tai_khoan SET xoa_luc=NOW(6),mat_khau_bam=?,ma_xac_thuc_bam=NULL,ma_khoi_phuc_bam=NULL,het_han_khoi_phuc=NULL WHERE ma=?', [password_hash(bin2hex(random_bytes(32)), PASSWORD_DEFAULT),$id]);
            }
            foreach (array_diff($old_roles, $role_ids) as $role_id) $this->execute('DELETE FROM tai_khoan_vai_tro WHERE ma_tai_khoan=? AND ma_vai_tro=?', [$id,$role_id]);
            foreach (array_diff($role_ids, $old_roles) as $role_id) $this->execute('INSERT INTO tai_khoan_vai_tro (ma_tai_khoan,ma_vai_tro,ma_nguoi_cap) VALUES (?,?,?)', [$id,$role_id,$user['ma']]);
            if ($driver_profile !== null) {
                [$group, $phone, $license, $grade, $issued, $expires] = $driver_profile;
                $this->execute('INSERT INTO tai_xe (ma_tai_khoan,ma_nhom_xe,ho_ten,dien_thoai) VALUES (?,?,?,?)', [$id,$group,$name,$phone]);
                $driver_id = (int) $this->database->lastInsertId();
                $this->execute('INSERT INTO giay_phep_lai_xe (ma_tai_xe,so_giay_phep,hang,ngay_cap,ngay_het_han) VALUES (?,?,?,?,?)', [$driver_id,$license,$grade,$issued,$expires]);
            }
            if ($driver_id) $this->execute('UPDATE tai_xe SET ma_tai_khoan=? WHERE ma=?', [$id,$driver_id]);
            $this->audit_detail((int) $user['ma'], $before ? 'UPDATE_SYSTEM_ACCOUNT' : 'CREATE_SYSTEM_ACCOUNT', 'tai_khoan', $id,
                ['before' => $before, 'old_role_ids' => $old_roles, 'after' => ['name'=>$name,'email'=>$email,'status'=>$status,'garage_id'=>$garage_id,'driver_id'=>$driver_id,'role_ids'=>$role_ids]]);
        });
    }

    // Kiểm tra và lưu giá trị cấu hình hệ thống được phép chỉnh sửa.
    public function save_setting(array $input, array $user): void
    {
        $this->authorize($user);
        $key = Validation::choice($input, 'key', array_keys(self::CONFIG_LIMITS));
        $value = filter_var($input['value'] ?? null, FILTER_VALIDATE_INT);
        [$min, $max] = self::CONFIG_LIMITS[$key];
        if ($value === false || $value === null || $value < $min || $value > $max) throw new InvalidArgumentException("Giá trị phải là số nguyên từ $min đến $max.");
        $this->transaction(function () use ($key, $value, $user): void {
            $before = $this->rows('SELECT gia_tri FROM cau_hinh_he_thong WHERE khoa=? FOR UPDATE', [$key]);
            if (!$before) throw new InvalidArgumentException('Cấu hình không tồn tại.');
            $this->execute('UPDATE cau_hinh_he_thong SET gia_tri=?,ma_nguoi_sua=? WHERE khoa=?', [(string) $value,$user['ma'],$key]);
            $this->audit_detail((int) $user['ma'], 'UPDATE_SYSTEM_SETTING', 'cau_hinh_he_thong', null, ['key'=>$key,'before'=>json_decode($before[0]['gia_tri'], true),'after'=>$value]);
        });
    }

    // Tra cứu nhật ký hệ thống theo bộ lọc và phân trang.
    public function audit_log(array $input, array $user): array
    {
        $this->authorize($user);
        $where = [];
        $params = [];
        if (!empty($input['account_id'])) { $where[]='n.ma_tai_khoan=?'; $params[]=Validation::id($input, 'account_id'); }
        if (!empty($input['action'])) { $where[]='n.hanh_dong=?'; $params[]=Validation::text($input, 'action', 80); }
        foreach (['from'=>'>=', 'to'=>'<'] as $key=>$operator) {
            if (!empty($input[$key])) {
                $time = Validation::date_time($input, $key);
                if ($key === 'to') $time = (new DateTimeImmutable($time))->modify('+1 day')->format('Y-m-d H:i:s');
                $where[]="n.thuc_hien_luc $operator ?"; $params[]=$time;
            }
        }
        if (!empty($input['from']) && !empty($input['to']) && $input['from'] > $input['to']) throw new InvalidArgumentException('Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.');
        $page = empty($input['page']) ? 1 : Validation::id($input, 'page');
        $sql = ' FROM nhat_ky_he_thong n LEFT JOIN tai_khoan a ON a.ma=n.ma_tai_khoan' . ($where ? ' WHERE '.implode(' AND ', $where) : '');
        $total = (int) $this->rows('SELECT COUNT(*) AS total'.$sql, $params)[0]['total'];
        $page = min($page, max(1, (int) ceil($total/50)));
        return ['rows'=>$this->rows('SELECT n.*,a.ho_ten,a.ten_dang_nhap'.$sql.' ORDER BY n.ma DESC LIMIT 50 OFFSET '.(($page-1)*50), $params), 'page'=>$page,'total'=>$total];
    }

    // Lưu nhật ký quản trị kèm chi tiết thay đổi của bản ghi.
    private function audit_detail(int $user_id, string $action, string $table, ?int $id, array $detail): void
    {
        $this->execute('INSERT INTO nhat_ky_he_thong (ma_tai_khoan,hanh_dong,bang_du_lieu,ma_ban_ghi,noi_dung) VALUES (?,?,?,?,?)', [$user_id,$action,$table,$id,json_encode($detail, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR)]);
    }
}
