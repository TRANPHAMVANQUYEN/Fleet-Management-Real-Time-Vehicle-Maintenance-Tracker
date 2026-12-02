<?php
declare(strict_types=1);

final class MaintenanceModel extends BaseModel
{
    public const MAINTENANCE_WARNING_KM = 200;
    public const MAINTENANCE_WARNING_DAYS = 7;

    // Kiểm tra quyền với xe và tạo yêu cầu bảo dưỡng kèm ảnh, hạng mục và mức độ.
    public function create_request(array $input, array $user): void
    {
        $vehicle_id = Validation::id($input, 'vehicle_id');
        $created_images = [];
        try {
        $this->transaction(function () use ($input, $vehicle_id, $user, &$created_images): void {
            $vehicle = $this->vehicle($vehicle_id);
            (new OperationModel($this->database))->assert_driver_access($vehicle_id, $user);
            if ($vehicle['trang_thai'] === 'NGUNG_SU_DUNG') {
                throw new InvalidArgumentException('Xe đã ngừng sử dụng.');
            }
            $item_id = Validation::id($input, 'item_id');
            $item = $this->rows('SELECT ten FROM hang_muc_bao_duong WHERE ma=?', [$item_id]);
            if (!$item) throw new InvalidArgumentException('Hạng mục không tồn tại.');
            $other = $item[0]['ten'] === 'Khác' ? Validation::text($input, 'other_item', 150) : '';
            $application_id = empty($input['application_id']) ? null : Validation::id($input, 'application_id');
            if ($application_id && !$this->rows('SELECT a.ma FROM ap_dung_bao_duong a JOIN quy_tac_bao_duong q ON q.ma=a.ma_quy_tac WHERE a.ma=? AND a.ma_xe=? AND q.ma_hang_muc=?', [$application_id, $vehicle_id, $item_id])) {
                throw new InvalidArgumentException('Quy tắc không thuộc xe hoặc hạng mục này.');
            }
            $severity = Validation::choice($input, 'severity', ['BINH_THUONG','KHAN_CAP','MAT_AN_TOAN']);
            $description = Validation::text($input, 'description', 3000);
            $this->execute('INSERT INTO yeu_cau_bao_duong (ma_xe, ma_hang_muc, ma_ap_dung, ma_nguoi_tao, mo_ta, muc_do, hang_muc_khac) VALUES (?, ?, ?, ?, ?, ?, ?)',
                [$vehicle_id, $item_id, $application_id, $user['ma'], $description, $severity, $other]);
            $request_id = (int) $this->database->lastInsertId();
            $images = Media::save_many($input['images'] ?? (empty($input['image']) ? [] : [$input['image']]), $created_images);
            if ($images) $this->execute('UPDATE yeu_cau_bao_duong SET anh=? WHERE ma=?', [json_encode($images, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR), $request_id]);
            if ($severity === 'MAT_AN_TOAN') {
                $this->execute("UPDATE xe SET trang_thai='KHONG_SAN_SANG' WHERE ma=? AND trang_thai<>'DANG_BAO_DUONG'", [$vehicle_id]);
            }
            $this->audit((int) $user['ma'], 'CREATE_MAINTENANCE', 'yeu_cau_bao_duong', $request_id);
        });
        } catch (Throwable $error) {
            Media::remove_uploads($created_images);
            throw $error;
        }
    }

    // Kiểm tra quyền và trạng thái để thực hiện từng bước của quy trình bảo dưỡng.
    public function transition(array $input, array $user): void
    {
        $request_id = Validation::id($input);
        $step = Validation::choice($input, 'step', ['approve','reject','book','receive','complete','handover']);
        $this->transaction(function () use ($input, $user, $request_id, $step): void {
            $request = $this->rows('SELECT * FROM yeu_cau_bao_duong WHERE ma=?', [$request_id]);
            if (!$request) {
                throw new InvalidArgumentException('Không tìm thấy yêu cầu.');
            }
            $vehicle_id = (int) $request[0]['ma_xe'];
            $vehicle = $this->vehicle($vehicle_id);
            $request = $this->rows('SELECT * FROM yeu_cau_bao_duong WHERE ma=? FOR UPDATE', [$request_id])[0];
            $booking = $this->rows("SELECT * FROM lich_hen_gara WHERE ma_yeu_cau=? AND trang_thai='DA_XAC_NHAN' FOR UPDATE", [$request_id]);
            $is_manager = (bool) array_intersect($user['roles'], ['QUAN_LY']);
            if (!$is_manager && (!in_array($step, ['receive','complete'], true) || !$booking || (int) $booking[0]['ma_gara'] !== (int) ($user['ma_gara'] ?? 0))) {
                throw new InvalidArgumentException('Thao tác ngoài phạm vi vai trò hoặc gara.');
            }
            $allowed = [
                'approve' => ['CHO_DUYET','CAN_BO_SUNG'], 'reject' => ['CHO_DUYET','CAN_BO_SUNG'],
                'book' => ['DA_DUYET'], 'receive' => ['DA_DAT_LICH'],
                'complete' => ['DANG_THUC_HIEN'], 'handover' => ['DANG_THUC_HIEN'],
            ];
            if (!in_array($request['trang_thai'], $allowed[$step], true)) {
                throw new InvalidArgumentException('Trạng thái đã thay đổi. Vui lòng tải lại dữ liệu.');
            }
            $next_status = $request['trang_thai'];
            if ($step === 'approve' || $step === 'reject') {
                $next_status = $step === 'approve' ? 'DA_DUYET' : 'TU_CHOI';
                $this->execute('UPDATE yeu_cau_bao_duong SET ma_nguoi_duyet=? WHERE ma=?', [$user['ma'], $request_id]);
            } elseif ($step === 'book') {
                $this->book($input, $request, (int) $user['ma']);
                $next_status = 'DA_DAT_LICH';
            } elseif ($step === 'receive') {
                if (!$booking || $vehicle['trang_thai'] === 'DANG_BAO_DUONG') {
                    throw new InvalidArgumentException('Chưa có lịch xác nhận hoặc xe đang bảo dưỡng.');
                }
                if ($this->rows("SELECT ma FROM phan_cong WHERE ma_xe=? AND trang_thai IN ('CHO_XAC_NHAN','DA_XAC_NHAN','DANG_THUC_HIEN') AND bat_dau<=NOW() AND ket_thuc>=NOW()", [$vehicle_id])) {
                    throw new InvalidArgumentException('Cần hoàn tất chuyến đang hiệu lực trước khi tiếp nhận xe.');
                }
                $this->execute("INSERT INTO lenh_bao_duong (ma_yeu_cau, ma_xe, ma_gara, ma_lich_hen, ma_nguoi_tiep_nhan, tiep_nhan_luc) VALUES (?, ?, ?, ?, ?, NOW(6))",
                    [$request_id, $vehicle_id, $booking[0]['ma_gara'], $booking[0]['ma'], $user['ma']]);
                $this->execute("UPDATE xe SET trang_thai='DANG_BAO_DUONG' WHERE ma=?", [$vehicle_id]);
                $next_status = 'DANG_THUC_HIEN';
            } else {
                $orders = $this->rows('SELECT * FROM lenh_bao_duong WHERE ma_yeu_cau=? FOR UPDATE', [$request_id]);
                if (!$orders) {
                    throw new InvalidArgumentException('Chưa tiếp nhận xe.');
                }
                $order = $orders[0];
                if ($step === 'complete') {
                    if ($order['trang_thai'] !== 'DANG_THUC_HIEN') {
                        throw new InvalidArgumentException('Lệnh đã báo hoàn thành.');
                    }
                    $this->execute("UPDATE lenh_bao_duong SET trang_thai='CHO_BAN_GIAO', hoan_thanh_luc=NOW(6), ket_qua=? WHERE ma=?", [Validation::text($input, 'result', 3000), $order['ma']]);
                    $this->execute("UPDATE xe SET trang_thai='KHONG_SAN_SANG' WHERE ma=?", [$vehicle_id]);
                } else {
                    if ($order['trang_thai'] !== 'CHO_BAN_GIAO' || empty($input['safe'])) {
                        throw new InvalidArgumentException('Cần hoàn thành công việc và xác nhận xe an toàn trước khi bàn giao.');
                    }
                    $this->execute("UPDATE lenh_bao_duong SET trang_thai='HOAN_TAT', an_toan=1, ban_giao_luc=NOW(6), ma_nguoi_xac_nhan=? WHERE ma=?", [$user['ma'], $order['ma']]);
                    $this->execute("UPDATE lich_hen_gara SET trang_thai='HOAN_TAT' WHERE ma_yeu_cau=? AND trang_thai='DA_XAC_NHAN'", [$request_id]);
                    if ($request['ma_ap_dung']) {
                        $this->execute('INSERT INTO hang_muc_hoan_tat (ma_lenh, ma_ap_dung, ma_xe, moc_km, moc_ngay, moc_gio) VALUES (?, ?, ?, ?, CURDATE(), ?)', [$order['ma'], $request['ma_ap_dung'], $vehicle_id, $vehicle['so_km_tich_luy'], $vehicle['gio_van_hanh']]);
                        $this->execute('UPDATE ap_dung_bao_duong SET moc_km=?, moc_ngay=CURDATE(), moc_gio=?, lan_chu_ky=lan_chu_ky+1 WHERE ma=?', [$vehicle['so_km_tich_luy'], $vehicle['gio_van_hanh'], $request['ma_ap_dung']]);
                    }
                    $next_status = 'HOAN_TAT';
                    $other_unsafe = $this->rows("SELECT ma FROM yeu_cau_bao_duong WHERE ma_xe=? AND ma<>? AND (muc_do='MAT_AN_TOAN' OR trang_thai='DANG_THUC_HIEN') AND trang_thai NOT IN ('HOAN_TAT','TU_CHOI','DA_HUY')", [$vehicle_id, $request_id]);
                    $incidents = $this->rows('SELECT ma FROM kiem_tra_xe WHERE ma_xe=? AND mat_an_toan=1 AND da_xu_ly=0', [$vehicle_id]);
                    if (!$other_unsafe && !$incidents) {
                        $this->execute("UPDATE xe SET trang_thai='SAN_SANG' WHERE ma=?", [$vehicle_id]);
                        (new OperationModel($this->database))->refresh_vehicle_status($vehicle_id);
                    }
                }
            }
            $this->execute('UPDATE yeu_cau_bao_duong SET trang_thai=?, phien_ban=phien_ban+1 WHERE ma=?', [$next_status, $request_id]);
            $this->audit((int) $user['ma'], 'MAINTENANCE_' . strtoupper($step), 'yeu_cau_bao_duong', $request_id);
        });
    }

    // Kiểm tra lịch xe và gara trước khi lưu lịch hẹn bảo dưỡng.
    private function book(array $input, array $request, int $user_id): void
    {
        $start = Validation::date_time($input, 'start');
        $end = Validation::date_time($input, 'end');
        $garage_id = Validation::id($input, 'garage_id');
        if ($end <= $start || $end <= date('Y-m-d H:i:s')) {
            throw new InvalidArgumentException('Giờ hẹn kết thúc phải sau bắt đầu và sau hiện tại.');
        }
        if (!$this->rows('SELECT ma FROM gara WHERE ma=? AND hoat_dong=1', [$garage_id])) {
            throw new InvalidArgumentException('Gara không hoạt động.');
        }
        $assignments = $this->rows("SELECT ma FROM phan_cong WHERE ma_xe=? AND trang_thai IN ('CHO_XAC_NHAN','DA_XAC_NHAN','DANG_THUC_HIEN') AND bat_dau < ? AND ket_thuc > ?", [$request['ma_xe'], $end, $start]);
        $bookings = $this->rows("SELECT ma FROM lich_hen_gara WHERE ma_xe=? AND trang_thai='DA_XAC_NHAN' AND bat_dau < ? AND ket_thuc > ?", [$request['ma_xe'], $end, $start]);
        if ($assignments || $bookings) {
            throw new InvalidArgumentException('Lịch hẹn trùng phân công hoặc lịch bảo dưỡng khác.');
        }
        $this->execute("INSERT INTO lich_hen_gara (ma_yeu_cau, ma_xe, ma_gara, ma_nguoi_chot, bat_dau, ket_thuc, trang_thai, nguon_xac_nhan, xac_nhan_luc, ghi_chu) VALUES (?, ?, ?, ?, ?, ?, 'DA_XAC_NHAN', 'THU_CONG', NOW(), 'Quản lý xác nhận thủ công với gara')", [$request['ma'], $request['ma_xe'], $garage_id, $user_id, $start, $end]);
    }

    // Lưu chu kỳ, ngưỡng nhắc trước và mốc áp dụng bảo dưỡng cho xe.
    public function save_rule(array $input, int $user_id): void
    {
        $vehicle_id = Validation::id($input, 'vehicle_id');
        $cycle_km = ($input['cycle_km'] ?? '') === '' ? null : Validation::number($input, 'cycle_km', 1);
        $cycle_months = ($input['cycle_months'] ?? '') === '' ? null : (int) Validation::number($input, 'cycle_months', 1);
        $cycle_hours = ($input['cycle_hours'] ?? '') === '' ? null : Validation::number($input, 'cycle_hours', 1);
        if (!$cycle_km && !$cycle_months && !$cycle_hours) {
            throw new InvalidArgumentException('Cần ít nhất một chu kỳ km, tháng hoặc giờ.');
        }
        $warning_km = Validation::number($input, 'warning_km');
        $warning_days = (int) Validation::number($input, 'warning_days');
        if ($cycle_km && $warning_km > $cycle_km) {
            throw new InvalidArgumentException('Ngưỡng nhắc trước không được lớn hơn chu kỳ km.');
        }
        $this->transaction(function () use ($input, $vehicle_id, $cycle_km, $cycle_months, $cycle_hours, $warning_km, $warning_days, $user_id): void {
            $vehicle = $this->vehicle($vehicle_id);
            if ($cycle_hours && $vehicle['gio_van_hanh'] === null) {
                throw new InvalidArgumentException('Xe chưa có số giờ vận hành để áp dụng chu kỳ giờ.');
            }
            $this->execute('INSERT INTO quy_tac_bao_duong (ma_hang_muc, ten, chu_ky_km, chu_ky_thang, chu_ky_gio, nhac_truoc_km, nhac_truoc_ngay) VALUES (?, ?, ?, ?, ?, ?, ?)',
                [Validation::id($input, 'item_id'), Validation::text($input, 'name'), $cycle_km, $cycle_months, $cycle_hours, $warning_km, $warning_days]);
            $rule_id = (int) $this->database->lastInsertId();
            $this->execute('INSERT INTO ap_dung_bao_duong (ma_xe, ma_quy_tac, moc_km, moc_ngay, moc_gio) VALUES (?, ?, ?, ?, ?)',
                [$vehicle_id, $rule_id, Validation::number($input, 'baseline_km'), Validation::date_time($input, 'baseline_date'), $vehicle['gio_van_hanh']]);
            $this->audit($user_id, 'CREATE_RULE', 'quy_tac_bao_duong', $rule_id);
        });
    }
}
