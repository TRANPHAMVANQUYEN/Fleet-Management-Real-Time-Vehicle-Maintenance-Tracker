<?php
declare(strict_types=1);

final class FleetModel extends BaseModel
{
    // Tổng hợp dữ liệu hệ thống theo vai trò và phạm vi phương tiện người dùng được xem.
    public function snapshot(array $user): array
    {
        $roles = $user['roles'];
        if (in_array('QUAN_TRI', $roles, true)) {
            return array_merge((new SystemModel($this->database))->snapshot($user), [
                'current_user' => (new AuthModel($this->database))->find_user((int)$user['ma']),
                'updated_at' => date(DATE_ATOM),
            ]);
        }
        $is_internal = (bool) array_intersect($roles, ['QUAN_LY', 'DIEU_PHOI', 'KE_TOAN']);
        $vehicle_scope = '';
        $parameters = [];
        if (!$is_internal) {
            if (in_array('TAI_XE', $roles, true)) {
                $vehicle_scope = ' WHERE x.ma IN (SELECT p.ma_xe FROM phan_cong p JOIN tai_xe t ON t.ma = p.ma_tai_xe WHERE t.ma_tai_khoan = ?)';
                $parameters = [$user['ma']];
            } elseif (in_array('GARA', $roles, true)) {
                $vehicle_scope = ' WHERE x.ma IN (SELECT ma_xe FROM lich_hen_gara WHERE ma_gara = ?)';
                $parameters = [$user['ma_gara'] ?? 0];
            } else {
                $vehicle_scope = ' WHERE 1 = 0';
            }
        }
        // Tính trạng thái phân công theo thời gian hiện tại, kể cả lịch được tạo trước đó.
        $current_status = "CASE WHEN x.trang_thai IN ('SAN_SANG','DA_PHAN_CONG') THEN CASE WHEN EXISTS (SELECT 1 FROM phan_cong p WHERE p.ma_xe=x.ma AND p.trang_thai IN ('DA_XAC_NHAN','DANG_THUC_HIEN') AND p.bat_dau<=NOW() AND p.ket_thuc>=NOW()) THEN 'DA_PHAN_CONG' ELSE 'SAN_SANG' END ELSE x.trang_thai END";
        $vehicles = $this->rows('SELECT x.*, ' . $current_status . ' AS trang_thai, l.ten AS loai_xe, l.dinh_muc_nhien_lieu, n.ten AS nhom_xe FROM xe x JOIN loai_xe l ON l.ma = x.ma_loai_xe JOIN nhom_xe n ON n.ma = x.ma_nhom_xe' . $vehicle_scope . ' ORDER BY x.ma DESC', $parameters);
        $ids = array_column($vehicles, 'ma');
        $filter = $ids ? implode(',', array_fill(0, count($ids), '?')) : 'NULL';
        $result = [
            'vehicles' => $vehicles,
            'vehicle_types' => $this->rows('SELECT * FROM loai_xe'),
            'groups' => $this->rows('SELECT * FROM nhom_xe'),
            'garages' => $this->rows('SELECT * FROM gara WHERE hoat_dong = 1'),
            'items' => $this->rows('SELECT * FROM hang_muc_bao_duong'),
            'expense_types' => $this->rows('SELECT * FROM loai_chi_phi'),
            'drivers' => $is_internal ? $this->rows('SELECT t.*, a.trang_thai AS trang_thai_tai_khoan, a.ten_dang_nhap, (SELECT GROUP_CONCAT(v.ky_hieu ORDER BY v.ky_hieu) FROM tai_khoan_vai_tro r JOIN vai_tro v ON v.ma=r.ma_vai_tro WHERE r.ma_tai_khoan=t.ma_tai_khoan) AS vai_tro_tai_khoan, n.ten AS nhom_xe, g.hang, g.so_giay_phep, g.ngay_cap, g.ngay_het_han FROM tai_xe t LEFT JOIN tai_khoan a ON a.ma=t.ma_tai_khoan JOIN nhom_xe n ON n.ma=t.ma_nhom_xe LEFT JOIN giay_phep_lai_xe g ON g.ma_tai_xe=t.ma AND g.ma=(SELECT g2.ma FROM giay_phep_lai_xe g2 WHERE g2.ma_tai_xe=t.ma ORDER BY g2.ngay_het_han DESC, g2.ma DESC LIMIT 1) ORDER BY t.ma') : [],
            'my_driver' => $this->rows('SELECT t.*, a.trang_thai AS trang_thai_tai_khoan, a.ten_dang_nhap, (SELECT GROUP_CONCAT(v.ky_hieu ORDER BY v.ky_hieu) FROM tai_khoan_vai_tro r JOIN vai_tro v ON v.ma=r.ma_vai_tro WHERE r.ma_tai_khoan=t.ma_tai_khoan) AS vai_tro_tai_khoan, n.ten AS nhom_xe, g.hang, g.so_giay_phep, g.ngay_cap, g.ngay_het_han FROM tai_xe t LEFT JOIN tai_khoan a ON a.ma=t.ma_tai_khoan JOIN nhom_xe n ON n.ma=t.ma_nhom_xe LEFT JOIN giay_phep_lai_xe g ON g.ma_tai_xe=t.ma WHERE t.ma_tai_khoan=? ORDER BY g.ngay_het_han DESC, g.ma DESC LIMIT 1', [$user['ma']])[0] ?? null,
            'assignments' => $this->rows("SELECT p.*, x.bien_so, t.ho_ten FROM phan_cong p JOIN xe x ON x.ma=p.ma_xe JOIN tai_xe t ON t.ma=p.ma_tai_xe WHERE p.ma_xe IN ($filter)" . (!$is_internal ? ' AND t.ma_tai_khoan = ' . (int) $user['ma'] : '') . ' ORDER BY p.bat_dau DESC', $ids),
            'mileage' => $this->rows("SELECT n.*, x.bien_so, p.ca_chuyen FROM nhat_ky_quang_duong n JOIN xe x ON x.ma=n.ma_xe LEFT JOIN phan_cong p ON p.ma=n.ma_phan_cong WHERE n.ma_xe IN ($filter) ORDER BY n.do_luc DESC", $ids),
            'fuel' => $this->rows("SELECT n.*, x.bien_so FROM nap_nhien_lieu n JOIN xe x ON x.ma=n.ma_xe WHERE n.ma_xe IN ($filter) ORDER BY n.nap_luc DESC", $ids),
            'fuel_analytics' => $this->rows("SELECT v.*, x.bien_so, l.dinh_muc_nhien_lieu, l.nguong_vuot_dinh_muc FROM v_tieu_hao_nhien_lieu v JOIN xe x ON x.ma=v.ma_xe JOIN loai_xe l ON l.ma=x.ma_loai_xe WHERE v.ma_xe IN ($filter)", $ids),
            'schedules' => $this->rows("SELECT * FROM v_lich_bao_duong WHERE ma_xe IN ($filter)", $ids),
            'rules' => $is_internal ? $this->rows('SELECT * FROM quy_tac_bao_duong') : [],
            'documents' => $this->rows("SELECT g.*, x.bien_so FROM giay_to_xe g JOIN xe x ON x.ma=g.ma_xe WHERE g.ma_xe IN ($filter)", $ids),
            'monitoring' => $this->rows("SELECT v.*, $current_status AS trang_thai,
                CASE WHEN v.vi_do IS NOT NULL AND v.kinh_do IS NOT NULL THEN v.vi_do ELSE m.vi_do END AS vi_do,
                CASE WHEN v.vi_do IS NOT NULL AND v.kinh_do IS NOT NULL THEN v.kinh_do ELSE m.kinh_do END AS kinh_do,
                CASE WHEN v.vi_do IS NOT NULL AND v.kinh_do IS NOT NULL THEN 'device' WHEN m.ma_xe IS NOT NULL THEN 'assigned' ELSE NULL END AS location_source,
                CASE WHEN v.vi_do IS NULL OR v.kinh_do IS NULL THEN m.ten_dia_diem ELSE NULL END AS ten_dia_diem,
                CASE WHEN v.vi_do IS NULL OR v.kinh_do IS NULL THEN m.dia_chi ELSE NULL END AS dia_chi,
                CASE WHEN v.vi_do IS NULL OR v.kinh_do IS NULL THEN m.cap_nhat_luc ELSE v.vi_tri_luc END AS location_updated_at
                FROM v_giam_sat_xe v JOIN xe x ON x.ma=v.ma_xe
                LEFT JOIN vi_tri_xe_thu_cong m ON m.ma_xe=v.ma_xe
                WHERE v.ma_xe IN ($filter)", $ids),
            'inspections' => $this->rows("SELECT k.*, x.bien_so FROM kiem_tra_xe k JOIN xe x ON x.ma=k.ma_xe WHERE k.ma_xe IN ($filter) ORDER BY k.thoi_diem DESC", $ids),
        ];
        $request_sql = "SELECT y.*, x.bien_so, COALESCE(NULLIF(y.hang_muc_khac, ''), h.ten) AS hang_muc, l.ma AS ma_lich_hen, l.ma_gara, l.bat_dau, l.ket_thuc, l.trang_thai AS trang_thai_lich_hen, g.ten AS gara, b.ma AS ma_lenh, b.trang_thai AS trang_thai_lenh, b.tiep_nhan_luc, b.hoan_thanh_luc, b.ban_giao_luc, b.ket_qua FROM yeu_cau_bao_duong y JOIN xe x ON x.ma=y.ma_xe JOIN hang_muc_bao_duong h ON h.ma=y.ma_hang_muc LEFT JOIN lich_hen_gara l ON l.ma_yeu_cau=y.ma AND l.trang_thai <> 'DA_HUY' LEFT JOIN gara g ON g.ma=l.ma_gara LEFT JOIN lenh_bao_duong b ON b.ma_yeu_cau=y.ma WHERE y.ma_xe IN ($filter)";
        $request_parameters = $ids;
        if (!$is_internal && in_array('GARA', $roles, true)) {
            $request_sql .= ' AND l.ma_gara = ?';
            $request_parameters[] = $user['ma_gara'] ?? 0;
        }
        foreach ($result['assignments'] as &$assignment) $assignment['revision'] = OperationModel::assignment_revision($assignment);
        unset($assignment);
        $result['requests'] = $this->rows($request_sql . ' ORDER BY y.ma DESC', $request_parameters);
        if (in_array('TAI_XE', $roles, true)) {
            $result['my_requests'] = array_values(array_filter($result['requests'], static fn(array $row): bool => (int)$row['ma_nguoi_tao'] === (int)$user['ma']));
        }
        if (in_array('GARA', $roles, true)) {
            $result['current_garage'] = $this->rows('SELECT ma,ten,dia_chi,dien_thoai,hoat_dong FROM gara WHERE ma=?', [$user['ma_gara'] ?? 0])[0] ?? null;
        }
        $result['expenses'] = $is_internal ? $this->rows("SELECT c.*, x.bien_so, l.ten AS loai FROM chi_phi c JOIN xe x ON x.ma=c.ma_xe JOIN loai_chi_phi l ON l.ma=c.ma_loai WHERE c.ma_xe IN ($filter) ORDER BY c.phat_sinh_luc DESC", $ids) : [];
        $result['current_user'] = (new AuthModel($this->database))->find_user((int) $user['ma']);
        if (in_array('QUAN_LY', $roles, true)) $result['members'] = (new MemberModel($this->database))->members($user);
        $threshold = $this->rows("SELECT gia_tri FROM cau_hinh_he_thong WHERE khoa='mat_ket_noi_giay'");
        $result['telemetry_stale_seconds'] = (int) ($threshold[0]['gia_tri'] ?? 120);
        $result['updated_at'] = date(DATE_ATOM);
        return $result;
    }
}
