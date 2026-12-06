<?php
declare(strict_types=1);

final class OperationModel extends BaseModel
{
    private const ODO_TOLERANCE = 0.0001;
    // Kiểm tra quyền nội bộ hoặc phân công đang hiệu lực trước khi thao tác với xe.
    public function assert_driver_access(int $vehicle_id, array $user): void
    {
        if (array_intersect($user['roles'], ['QUAN_LY', 'DIEU_PHOI', 'KE_TOAN'])) {
            return;
        }
        $assigned = $this->rows("SELECT p.ma FROM phan_cong p JOIN tai_xe t ON t.ma=p.ma_tai_xe WHERE p.ma_xe=? AND t.ma_tai_khoan=? AND p.trang_thai IN ('DA_XAC_NHAN','DANG_THUC_HIEN') AND p.bat_dau<=NOW() AND p.ket_thuc>=NOW()", [$vehicle_id, $user['ma']]);
        if (!$assigned) {
            throw new InvalidArgumentException('Bạn không có phân công đang hiệu lực cho xe này.');
        }
    }

    // Kiểm tra xe, tài xế và lịch để tạo phân công chờ tài xế xác nhận.
    public function assign(array $input, int $user_id): void
    {
        $vehicle_id = Validation::id($input, 'vehicle_id');
        $driver_id = Validation::id($input, 'driver_id');
        $start = Validation::date_time($input, 'start');
        $end = Validation::date_time($input, 'end');
        if ($end <= $start || $end <= date('Y-m-d H:i:s')) {
            throw new InvalidArgumentException('Thời gian kết thúc phải sau bắt đầu và sau hiện tại.');
        }
        $this->transaction(function () use ($input, $vehicle_id, $driver_id, $start, $end, $user_id): void {
            $vehicle = $this->vehicle($vehicle_id);
            $this->validate_assignment($vehicle, $driver_id, $start, $end);
            $this->execute("INSERT INTO phan_cong (ma_xe, ma_tai_xe, ma_nguoi_tao, ca_chuyen, bat_dau, ket_thuc, trang_thai) VALUES (?, ?, ?, ?, ?, ?, 'CHO_XAC_NHAN')",
                [$vehicle_id, $driver_id, $user_id, Validation::text($input, 'route', 120), $start, $end]);
            $this->audit($user_id, 'CREATE_ASSIGNMENT', 'phan_cong', (int) $this->database->lastInsertId());
            $this->refresh_vehicle_status($vehicle_id);
        });
    }

    // Kiểm tra trạng thái sẵn sàng, giấy tờ và xung đột lịch xe, tài xế, bảo dưỡng.
    private function validate_assignment(array $vehicle, int $driver_id, string $start, string $end, int $exclude_id = 0): void
    {
        $vehicle_id = (int)$vehicle['ma'];
        $driver = $this->rows("SELECT t.* FROM tai_xe t JOIN tai_khoan a ON a.ma=t.ma_tai_khoan WHERE t.ma=? AND t.hoat_dong=1 AND a.trang_thai='HOAT_DONG' AND EXISTS (SELECT 1 FROM tai_khoan_vai_tro r JOIN vai_tro v ON v.ma=r.ma_vai_tro WHERE r.ma_tai_khoan=a.ma AND v.ky_hieu='TAI_XE') FOR UPDATE", [$driver_id]);
        if (!$driver || in_array($vehicle['trang_thai'], ['KHONG_SAN_SANG','DANG_BAO_DUONG','NGUNG_SU_DUNG'], true)) {
            throw new InvalidArgumentException('Xe hoặc tài xế không sẵn sàng.');
        }
        // Bản xuất cũ có hai collation khác nhau ở cột hạng bằng lái.
        $license = $this->rows('SELECT g.ma FROM giay_phep_lai_xe g JOIN dieu_kien_giay_phep d ON d.hang_duoc_phep COLLATE utf8mb4_unicode_ci=g.hang COLLATE utf8mb4_unicode_ci WHERE g.ma_tai_xe=? AND d.ma_loai_xe=? AND g.ngay_cap<=DATE(?) AND g.ngay_het_han>=DATE(?) FOR UPDATE', [$driver_id, $vehicle['ma_loai_xe'], $start, $end]);
        if (!$license) {
            throw new InvalidArgumentException('Tài xế chưa có bằng lái đúng hạng còn hạn đến cuối chuyến.');
        }
        foreach (['DANG_KIEM','BAO_HIEM'] as $type) {
            if (!$this->rows('SELECT ma FROM giay_to_xe WHERE ma_xe=? AND loai=? AND ngay_cap<=DATE(?) AND ngay_het_han>=DATE(?) FOR UPDATE', [$vehicle_id, $type, $start, $end])) {
                throw new InvalidArgumentException('Xe cần đăng kiểm và bảo hiểm còn hạn đến cuối chuyến.');
            }
        }
        $conflict = $this->rows("SELECT ma FROM phan_cong WHERE ma<>? AND (ma_xe=? OR ma_tai_xe=?) AND trang_thai IN ('CHO_XAC_NHAN','DA_XAC_NHAN','DANG_THUC_HIEN') AND bat_dau < ? AND ket_thuc > ? FOR UPDATE", [$exclude_id, $vehicle_id, $driver_id, $end, $start]);
        $booking = $this->rows("SELECT ma FROM lich_hen_gara WHERE ma_xe=? AND trang_thai='DA_XAC_NHAN' AND bat_dau < ? AND ket_thuc > ? FOR UPDATE", [$vehicle_id, $end, $start]);
        if ($conflict || $booking) {
            throw new InvalidArgumentException('Trùng lịch xe, tài xế hoặc lịch bảo dưỡng.');
        }
    }

    // Tạo mã băm phiên bản phân công từ các thông tin ảnh hưởng đến việc nhận chuyến.
    public static function assignment_revision(array $trip): string
    {
        $values = [];
        foreach (['ma','ma_xe','ma_tai_xe','ca_chuyen','bat_dau','ket_thuc','trang_thai','xac_nhan_luc'] as $field) $values[] = (string)($trip[$field] ?? '');
        return hash('sha256', json_encode($values, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR));
    }

    // Từ chối thao tác nếu phiên bản phân công gửi lên không còn khớp dữ liệu hiện tại.
    private function check_assignment_revision(array $trip, string $revision): void
    {
        if (!preg_match('/^[a-f0-9]{64}$/D', $revision) || !hash_equals(self::assignment_revision($trip), $revision)) {
            http_response_code(409);
            throw new InvalidArgumentException('Phân công đã thay đổi. Vui lòng tải lại dữ liệu và kiểm tra trước khi thao tác.');
        }
    }

    // Khóa xe, tài xế và phân công còn chờ xác nhận trước khi sửa hoặc hủy.
    private function lock_pending_assignment(int $id, ?int $new_vehicle = null, ?int $new_driver = null): array
    {
        $initial = $this->rows('SELECT * FROM phan_cong WHERE ma=?', [$id])[0] ?? null;
        if (!$initial) throw new InvalidArgumentException('Không tìm thấy phân công.');
        $vehicles = array_unique([(int)$initial['ma_xe'], $new_vehicle ?? (int)$initial['ma_xe']]);
        sort($vehicles, SORT_NUMERIC);
        foreach ($vehicles as $vehicle) $this->vehicle($vehicle);
        $drivers = array_unique([(int)$initial['ma_tai_xe'], $new_driver ?? (int)$initial['ma_tai_xe']]);
        sort($drivers, SORT_NUMERIC);
        foreach ($drivers as $driver) $this->rows('SELECT ma FROM tai_xe WHERE ma=? FOR UPDATE', [$driver]);
        $trip = $this->rows('SELECT * FROM phan_cong WHERE ma=? FOR UPDATE', [$id])[0] ?? null;
        if (!$trip || (int)$trip['ma_xe'] !== (int)$initial['ma_xe'] || (int)$trip['ma_tai_xe'] !== (int)$initial['ma_tai_xe']) {
            http_response_code(409);
            throw new InvalidArgumentException('Phân công vừa được đổi xe hoặc tài xế. Vui lòng tải lại dữ liệu.');
        }
        if ($trip['trang_thai'] !== 'CHO_XAC_NHAN' || $trip['xac_nhan_luc'] !== null) {
            http_response_code(409);
            throw new InvalidArgumentException('Chỉ được sửa hoặc xóa phân công khi tài xế chưa xác nhận nhận chuyến.');
        }
        if ($this->rows('SELECT ma FROM nhat_ky_quang_duong WHERE ma_phan_cong=? LIMIT 1', [$id])) throw new InvalidArgumentException('Phân công đã có nhật ký vận hành, không thể sửa hoặc xóa.');
        return $trip;
    }

    // Cập nhật phân công chưa nhận sau khi kiểm tra phiên bản và điều kiện lịch mới.
    public function update_assignment(array $input, int $user_id): void
    {
        $id = Validation::id($input);
        $revision = Validation::text($input, 'revision', 64);
        $vehicle_id = Validation::id($input, 'vehicle_id');
        $driver_id = Validation::id($input, 'driver_id');
        $start = Validation::date_time($input, 'start');
        $end = Validation::date_time($input, 'end');
        $route = Validation::text($input, 'route', 120);
        if ($end <= $start || $end <= date('Y-m-d H:i:s')) throw new InvalidArgumentException('Thời gian kết thúc phải sau bắt đầu và sau hiện tại.');
        $this->transaction(function () use ($id,$revision,$vehicle_id,$driver_id,$start,$end,$route,$user_id): void {
            $before = $this->lock_pending_assignment($id,$vehicle_id,$driver_id);
            $this->check_assignment_revision($before,$revision);
            $this->validate_assignment($this->vehicle($vehicle_id),$driver_id,$start,$end,$id);
            $this->execute("UPDATE phan_cong SET ma_xe=?,ma_tai_xe=?,ca_chuyen=?,bat_dau=?,ket_thuc=? WHERE ma=? AND trang_thai='CHO_XAC_NHAN' AND xac_nhan_luc IS NULL", [$vehicle_id,$driver_id,$route,$start,$end,$id]);
            $after = $this->rows('SELECT * FROM phan_cong WHERE ma=?', [$id])[0];
            $this->audit_assignment_change($user_id,'UPDATE_PENDING_ASSIGNMENT',$before,$after);
            $this->refresh_vehicle_status((int)$before['ma_xe']);
            if ((int)$before['ma_xe'] !== $vehicle_id) $this->refresh_vehicle_status($vehicle_id);
        });
    }

    // Hủy phân công chưa nhận và giữ lại lịch sử thay đổi.
    public function delete_assignment(array $input, int $user_id): void
    {
        $id = Validation::id($input);
        $revision = Validation::text($input, 'revision', 64);
        $this->transaction(function () use ($id,$revision,$user_id): void {
            $before = $this->lock_pending_assignment($id);
            $this->check_assignment_revision($before,$revision);
            $this->execute("UPDATE phan_cong SET trang_thai='DA_HUY',ly_do_huy='Xóa phân công trước khi tài xế xác nhận nhận chuyến' WHERE ma=? AND trang_thai='CHO_XAC_NHAN' AND xac_nhan_luc IS NULL", [$id]);
            $after = $this->rows('SELECT * FROM phan_cong WHERE ma=?', [$id])[0];
            $this->audit_assignment_change($user_id,'DELETE_PENDING_ASSIGNMENT',$before,$after);
            $this->refresh_vehicle_status((int)$before['ma_xe']);
        });
    }

    // Ghi nhật ký phân công kèm dữ liệu trước và sau thay đổi.
    private function audit_assignment_change(int $user_id, string $action, array $before, array $after): void
    {
        $this->execute('INSERT INTO nhat_ky_he_thong (ma_tai_khoan,hanh_dong,bang_du_lieu,ma_ban_ghi,noi_dung) VALUES (?,?,?,?,?)', [$user_id,$action,'phan_cong',$before['ma'],json_encode(['before'=>$before,'after'=>$after],JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR)]);
    }

    // Xác nhận nhận chuyến cho đúng tài xế sau khi kiểm tra lại điều kiện phân công.
    public function confirm_assignment(int $assignment_id, array $user, ?string $revision = null): void
    {
        $this->transaction(function () use ($assignment_id, $user, $revision): void {
            $rows = $this->rows('SELECT p.*,t.ma_tai_khoan FROM phan_cong p JOIN tai_xe t ON t.ma=p.ma_tai_xe WHERE p.ma=?', [$assignment_id]);
            if (!$rows || (int) $rows[0]['ma_tai_khoan'] !== (int) $user['ma']) {
                http_response_code(403);
                throw new InvalidArgumentException('Chỉ tài xế được phân công mới được xác nhận nhận chuyến.');
            }
            $vehicle = $this->vehicle((int) $rows[0]['ma_xe']);
            $driver = $this->rows("SELECT t.ma FROM tai_xe t JOIN tai_khoan a ON a.ma=t.ma_tai_khoan WHERE t.ma=? AND t.ma_tai_khoan=? AND t.hoat_dong=1 AND a.trang_thai='HOAT_DONG' FOR UPDATE", [$rows[0]['ma_tai_xe'],$user['ma']]);
            $trip = $this->rows('SELECT * FROM phan_cong WHERE ma=? FOR UPDATE', [$assignment_id])[0] ?? null;
            if (!$trip || (int)$trip['ma_xe'] !== (int)$vehicle['ma'] || (int)$trip['ma_tai_xe'] !== (int)$rows[0]['ma_tai_xe']) {
                http_response_code(409);
                throw new InvalidArgumentException('Phân công đã đổi xe hoặc tài xế. Vui lòng tải lại dữ liệu.');
            }
            if ($revision !== null) $this->check_assignment_revision($trip,$revision);
            if ($trip['trang_thai'] !== 'CHO_XAC_NHAN' || $trip['xac_nhan_luc'] !== null || $trip['ket_thuc'] <= date('Y-m-d H:i:s')) {
                throw new InvalidArgumentException('Phân công đã được xử lý hoặc đã hết thời gian nhận chuyến.');
            }
            if (!$driver || in_array($vehicle['trang_thai'], ['KHONG_SAN_SANG','DANG_BAO_DUONG','NGUNG_SU_DUNG'], true)) {
                throw new InvalidArgumentException('Xe hoặc tài xế không còn sẵn sàng. Vui lòng liên hệ điều phối.');
            }
            $this->validate_assignment($vehicle,(int)$trip['ma_tai_xe'],$trip['bat_dau'],$trip['ket_thuc'],$assignment_id);
            $this->execute("UPDATE phan_cong SET trang_thai='DA_XAC_NHAN',xac_nhan_luc=NOW(6) WHERE ma=?", [$assignment_id]);
            $this->refresh_vehicle_status((int) $vehicle['ma']);
            $this->audit((int) $user['ma'], 'CONFIRM_ASSIGNMENT', 'phan_cong', $assignment_id);
        });
    }

    // Hoàn tất phân công đã nhận và cập nhật trạng thái phương tiện.
    public function finish_assignment(int $assignment_id, int $user_id): void
    {
        $this->transaction(function () use ($assignment_id, $user_id): void {
            $rows = $this->rows('SELECT ma_xe FROM phan_cong WHERE ma=?', [$assignment_id]);
            if (!$rows) {
                throw new InvalidArgumentException('Không tìm thấy phân công.');
            }
            $vehicle_id = (int) $rows[0]['ma_xe'];
            $this->vehicle($vehicle_id);
            $trip = $this->rows('SELECT trang_thai FROM phan_cong WHERE ma=? FOR UPDATE', [$assignment_id])[0];
            if (!in_array($trip['trang_thai'], ['DA_XAC_NHAN','DANG_THUC_HIEN'], true)) throw new InvalidArgumentException('Chỉ được hoàn tất phân công đã được tài xế xác nhận.');
            $this->execute("UPDATE phan_cong SET trang_thai='HOAN_TAT' WHERE ma=? AND trang_thai IN ('DA_XAC_NHAN','DANG_THUC_HIEN')", [$assignment_id]);
            $this->refresh_vehicle_status($vehicle_id);
            $this->audit($user_id, 'FINISH_ASSIGNMENT', 'phan_cong', $assignment_id);
        });
    }

    // Cập nhật trạng thái xe theo các phân công đang có hiệu lực.
    public function refresh_vehicle_status(int $vehicle_id): void
    {
        $this->execute("UPDATE xe SET trang_thai=CASE WHEN EXISTS (SELECT 1 FROM phan_cong p WHERE p.ma_xe=xe.ma AND p.trang_thai IN ('DA_XAC_NHAN','DANG_THUC_HIEN') AND p.bat_dau<=NOW() AND p.ket_thuc>=NOW()) THEN 'DA_PHAN_CONG' ELSE 'SAN_SANG' END WHERE ma=? AND trang_thai IN ('SAN_SANG','DA_PHAN_CONG','DANG_VAN_HANH')", [$vehicle_id]);
    }

    // Kiểm tra số công tơ mét và quyền thao tác trước khi lưu mốc quãng đường mới.
    public function log_mileage(array $input, array $user): void
    {
        $vehicle_id = Validation::id($input, 'vehicle_id');
        $start_odo = Validation::number($input, 'start_odo');
        $end_odo = Validation::number($input, 'end_odo');
        $assignment_id = empty($input['assignment_id']) ? null : Validation::id($input, 'assignment_id');
        $is_manager = (bool) array_intersect($user['roles'], ['QUAN_LY']);
        if (!$is_manager && !$assignment_id) throw new InvalidArgumentException('Vui lòng chọn chuyến được phân công để ghi km.');
        $this->transaction(function () use ($vehicle_id, $start_odo, $end_odo, $user, $assignment_id, $is_manager): void {
            $vehicle = $this->vehicle($vehicle_id);
            $this->assert_driver_access($vehicle_id, $user);
            if ($assignment_id) {
                $trips = $this->rows('SELECT p.*,t.ma_tai_khoan FROM phan_cong p JOIN tai_xe t ON t.ma=p.ma_tai_xe WHERE p.ma=? FOR UPDATE', [$assignment_id]);
                $trip = $trips[0] ?? null;
                if (!$trip || (int) $trip['ma_xe'] !== $vehicle_id || (!$is_manager && (int) $trip['ma_tai_khoan'] !== (int) $user['ma'])) {
                    http_response_code(403);
                    throw new InvalidArgumentException('Chuyến được chọn không thuộc xe hoặc tài xế đang ghi km.');
                }
                $now = date('Y-m-d H:i:s');
                if (!in_array($trip['trang_thai'], ['DA_XAC_NHAN','DANG_THUC_HIEN'], true) || $trip['bat_dau'] > $now || $trip['ket_thuc'] < $now) {
                    throw new InvalidArgumentException('Chỉ ghi km cho chuyến đã nhận và đang trong thời gian thực hiện.');
                }
            }
            if (in_array($vehicle['trang_thai'], ['NGUNG_SU_DUNG', 'DANG_BAO_DUONG', 'KHONG_SAN_SANG'], true)) {
                throw new InvalidArgumentException('Xe không ở trạng thái có thể vận hành.');
            }
            if (abs($start_odo - (float) $vehicle['odo_hien_tai']) > self::ODO_TOLERANCE || $end_odo <= $start_odo) {
                throw new InvalidArgumentException('Công tơ có thể đã thay đổi. Mở lại biểu mẫu để lấy km đầu mới nhất; km cuối phải lớn hơn km đầu.');
            }
            $total = (float) $vehicle['so_km_tich_luy'] + $end_odo - $start_odo;
            $this->execute("INSERT INTO nhat_ky_quang_duong (ma_xe, ma_phan_cong, ma_nguoi_ghi, nguon, do_luc, odo, so_km_tich_luy) VALUES (?, ?, ?, 'THU_CONG', NOW(6), ?, ?)", [$vehicle_id, $assignment_id, $user['ma'], $end_odo, $total]);
            $record_id = (int) $this->database->lastInsertId();
            $this->execute('UPDATE xe SET odo_hien_tai=?, so_km_tich_luy=?, so_do_luc=NOW(6) WHERE ma=?', [$end_odo, $total, $vehicle_id]);
            $this->audit((int) $user['ma'], 'LOG_MILEAGE', 'nhat_ky_quang_duong', $record_id);
        });
    }

    // Lưu lần nạp nhiên liệu và tạo khoản chi liên kết tương ứng.
    public function record_fuel(array $input, array $user): void
    {
        $vehicle_id = Validation::id($input, 'vehicle_id');
        $litres = Validation::number($input, 'litres', 0.001);
        $amount = Validation::number($input, 'amount');
        $reference = Validation::text($input, 'reference', 90);
        $this->transaction(function () use ($input, $vehicle_id, $litres, $amount, $reference, $user): void {
            $vehicle = $this->vehicle($vehicle_id);
            $this->assert_driver_access($vehicle_id, $user);
            if ($vehicle['trang_thai'] === 'NGUNG_SU_DUNG') {
                throw new InvalidArgumentException('Xe đã ngừng sử dụng.');
            }
            $this->execute('INSERT INTO nap_nhien_lieu (ma_xe, ma_nguoi_ghi, ma_nguon, nap_luc, so_km_tich_luy, so_lit, so_tien, day_binh) VALUES (?, ?, ?, NOW(6), ?, ?, ?, ?)',
                [$vehicle_id, $user['ma'], $reference, $vehicle['so_km_tich_luy'], $litres, $amount, !empty($input['full_tank']) ? 1 : 0]);
            $fuel_id = (int) $this->database->lastInsertId();
            $this->execute("INSERT INTO chi_phi (ma_xe, ma_loai, ma_lan_nap, ma_nguoi_ghi, ma_nguon, phat_sinh_luc, so_tien, dien_giai) SELECT ?, ma, ?, ?, ?, NOW(6), ?, 'Nạp nhiên liệu' FROM loai_chi_phi WHERE ky_hieu='NHIEN_LIEU'", [$vehicle_id, $fuel_id, $user['ma'], 'FUEL-' . $reference, $amount]);
            $this->audit((int) $user['ma'], 'RECORD_FUEL', 'nap_nhien_lieu', $fuel_id);
        });
    }

    // Ghi nhận khoản chi vận hành ngoài nhiên liệu sau khi kiểm tra dữ liệu.
    public function record_expense(array $input, int $user_id): void
    {
        $vehicle_id = Validation::id($input, 'vehicle_id');
        $type_id = Validation::id($input, 'type_id');
        if (!$this->rows("SELECT ma FROM loai_chi_phi WHERE ma=? AND ky_hieu <> 'NHIEN_LIEU'", [$type_id])) {
            throw new InvalidArgumentException('Chi phí nhiên liệu được tự tạo từ phiếu nạp.');
        }
        $this->vehicle($vehicle_id, false);
        $this->execute('INSERT INTO chi_phi (ma_xe, ma_loai, ma_nguoi_ghi, ma_nguon, phat_sinh_luc, so_tien, dien_giai) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [$vehicle_id, $type_id, $user_id, Validation::text($input, 'reference', 100), Validation::date_time($input, 'date'), Validation::number($input, 'amount'), Validation::text($input, 'description', 500)]);
        $this->audit($user_id, 'RECORD_EXPENSE', 'chi_phi', (int) $this->database->lastInsertId());
    }

    // Đánh dấu khoản chi đã đối soát và ghi nhận người thực hiện.
    public function reconcile(int $expense_id, int $user_id): void
    {
        $this->execute('UPDATE chi_phi SET doi_soat=1, ma_nguoi_doi_soat=? WHERE ma=? AND doi_soat=0', [$user_id, $expense_id]);
        $this->audit($user_id, 'RECONCILE_EXPENSE', 'chi_phi', $expense_id);
    }

    // Lưu sự cố phương tiện và đánh dấu xe không sẵn sàng khi mất an toàn.
    public function report_incident(array $input, array $user): void
    {
        $vehicle_id = Validation::id($input, 'vehicle_id');
        $this->transaction(function () use ($input, $vehicle_id, $user): void {
            $this->vehicle($vehicle_id);
            $this->assert_driver_access($vehicle_id, $user);
            $unsafe = !empty($input['unsafe']) ? 1 : 0;
            $this->execute("INSERT INTO kiem_tra_xe (ma_xe, ma_nguoi_bao, loai, thoi_diem, mat_an_toan, mo_ta) VALUES (?, ?, 'SU_CO', NOW(6), ?, ?)",
                [$vehicle_id, $user['ma'], $unsafe, Validation::text($input, 'description', 3000)]);
            $record_id = (int) $this->database->lastInsertId();
            if ($unsafe) {
                $this->execute("UPDATE xe SET trang_thai='KHONG_SAN_SANG' WHERE ma=? AND trang_thai<>'DANG_BAO_DUONG'", [$vehicle_id]);
            }
            $this->audit((int) $user['ma'], 'REPORT_INCIDENT', 'kiem_tra_xe', $record_id);
        });
    }

    // Xác nhận xử lý sự cố và khôi phục trạng thái xe khi đủ điều kiện an toàn.
    public function resolve_incident(int $incident_id, int $user_id): void
    {
        $this->transaction(function () use ($incident_id, $user_id): void {
            $rows = $this->rows('SELECT * FROM kiem_tra_xe WHERE ma=?', [$incident_id]);
            if (!$rows) {
                throw new InvalidArgumentException('Không tìm thấy sự cố.');
            }
            $vehicle_id = (int) $rows[0]['ma_xe'];
            $this->vehicle($vehicle_id);
            $this->execute('UPDATE kiem_tra_xe SET da_xu_ly=1, ma_nguoi_xu_ly=?, xu_ly_luc=NOW() WHERE ma=?', [$user_id, $incident_id]);
            $unsafe = $this->rows("SELECT ma FROM yeu_cau_bao_duong WHERE ma_xe=? AND (muc_do='MAT_AN_TOAN' OR trang_thai='DANG_THUC_HIEN') AND trang_thai NOT IN ('HOAN_TAT','TU_CHOI','DA_HUY')", [$vehicle_id]);
            $incidents = $this->rows('SELECT ma FROM kiem_tra_xe WHERE ma_xe=? AND mat_an_toan=1 AND da_xu_ly=0', [$vehicle_id]);
            if (!$unsafe && !$incidents) {
                $this->execute("UPDATE xe SET trang_thai='SAN_SANG' WHERE ma=? AND trang_thai='KHONG_SAN_SANG'", [$vehicle_id]);
                $this->refresh_vehicle_status($vehicle_id);
            }
            $this->audit($user_id, 'RESOLVE_INCIDENT', 'kiem_tra_xe', $incident_id);
        });
    }
}
