<?php
declare(strict_types=1);

final class VehicleModel extends BaseModel
{
    // Kiểm tra thông tin và thêm mới hoặc cập nhật hồ sơ phương tiện.
    public function save(array $input, int $user_id): void
    {
        $plate = strtoupper(preg_replace('/[\s.\-]/u', '', Validation::text($input, 'plate', 20)));
        $values = [Validation::id($input, 'group_id'), Validation::id($input, 'type_id'), $plate,
            Validation::text($input, 'chassis', 50), Validation::text($input, 'engine', 50),
            (int) Validation::number($input, 'year', 1900)];
        if ($values[5] > (int) date('Y') + 1) {
            throw new InvalidArgumentException('Năm sản xuất không được vượt quá năm tiếp theo.');
        }
        $vehicle_id = empty($input['id']) ? null : Validation::id($input);
        $this->transaction(function () use ($input, $values, $vehicle_id, $user_id): void {
            if ($vehicle_id) {
                $this->vehicle($vehicle_id);
                $this->execute('UPDATE xe SET ma_nhom_xe=?, ma_loai_xe=?, bien_so=?, so_khung=?, so_may=?, nam_san_xuat=? WHERE ma=?', [...$values, $vehicle_id]);
            } else {
                $odo = Validation::number($input, 'odo');
                $this->execute('INSERT INTO xe (ma_nhom_xe, ma_loai_xe, bien_so, so_khung, so_may, nam_san_xuat, odo_hien_tai, so_km_tich_luy, so_do_luc) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())', [...$values, $odo, $odo]);
                $vehicle_id = (int) $this->database->lastInsertId();
            }
            $this->audit($user_id, 'SAVE_VEHICLE', 'xe', $vehicle_id);
        });
    }

    // Chuyển xe sang ngừng sử dụng khi không còn phân công hoặc bảo dưỡng chưa hoàn tất.
    public function archive(int $vehicle_id, int $user_id): void
    {
        $this->transaction(function () use ($vehicle_id, $user_id): void {
            $vehicle = $this->vehicle($vehicle_id);
            $assignments = $this->rows("SELECT ma FROM phan_cong WHERE ma_xe=? AND trang_thai IN ('CHO_XAC_NHAN','DA_XAC_NHAN','DANG_THUC_HIEN')", [$vehicle_id]);
            $requests = $this->rows("SELECT ma FROM yeu_cau_bao_duong WHERE ma_xe=? AND trang_thai NOT IN ('HOAN_TAT','TU_CHOI','DA_HUY')", [$vehicle_id]);
            if ($assignments || $requests || $vehicle['trang_thai'] === 'DANG_BAO_DUONG') {
                throw new InvalidArgumentException('Cần hoàn tất phân công và bảo dưỡng trước khi lưu trữ xe.');
            }
            $this->execute("UPDATE xe SET trang_thai='NGUNG_SU_DUNG' WHERE ma=?", [$vehicle_id]);
            $this->audit($user_id, 'ARCHIVE_VEHICLE', 'xe', $vehicle_id);
        });
    }

    // Tạo hồ sơ tài xế và giấy phép lái xe sau khi kiểm tra dữ liệu.
    public function save_driver(array $input, int $user_id): void
    {
        $this->transaction(function () use ($input, $user_id): void {
            $this->execute('INSERT INTO tai_xe (ma_nhom_xe, ho_ten, dien_thoai) VALUES (?, ?, ?)',
                [Validation::id($input, 'group_id'), Validation::text($input, 'name'), Validation::text($input, 'phone', 30)]);
            $driver_id = (int) $this->database->lastInsertId();
            $issued = Validation::date_time($input, 'issued');
            $expires = Validation::date_time($input, 'expires');
            if ($expires < $issued) {
                throw new InvalidArgumentException('Ngày hết hạn phải sau ngày cấp.');
            }
            $this->execute('INSERT INTO giay_phep_lai_xe (ma_tai_xe, so_giay_phep, hang, ngay_cap, ngay_het_han) VALUES (?, ?, ?, ?, ?)',
                [$driver_id, Validation::text($input, 'license', 40), Validation::text($input, 'grade', 15), $issued, $expires]);
            $this->audit($user_id, 'CREATE_DRIVER', 'tai_xe', $driver_id);
        });
    }

    // Kiểm tra ngày hiệu lực và lưu giấy tờ của phương tiện.
    public function save_document(array $input, int $user_id): void
    {
        $vehicle_id = Validation::id($input, 'vehicle_id');
        $this->vehicle($vehicle_id, false);
        $issued = Validation::date_time($input, 'issued');
        $expires = Validation::date_time($input, 'expires');
        if ($expires < $issued) {
            throw new InvalidArgumentException('Ngày hết hạn phải sau ngày cấp.');
        }
        $this->execute('INSERT INTO giay_to_xe (ma_xe, loai, so_giay_to, ngay_cap, ngay_het_han) VALUES (?, ?, ?, ?, ?)',
            [$vehicle_id, Validation::choice($input, 'type', ['DANG_KIEM','BAO_HIEM','DANG_KY','KHAC']), Validation::text($input, 'number', 80), $issued, $expires]);
        $this->audit($user_id, 'CREATE_DOCUMENT', 'giay_to_xe', (int) $this->database->lastInsertId());
    }
}
