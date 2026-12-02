-- Vị trí được gán thủ công; không tạo thiết bị hoặc bản tin GPS giả.
CREATE TABLE IF NOT EXISTS vi_tri_xe_thu_cong (
  ma_xe bigint(20) unsigned NOT NULL,
  ten_dia_diem varchar(200) NOT NULL,
  dia_chi varchar(500) NOT NULL,
  vi_do decimal(10,7) NOT NULL,
  kinh_do decimal(10,7) NOT NULL,
  nguon_toa_do varchar(255) NOT NULL,
  cap_nhat_luc datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (ma_xe),
  CONSTRAINT fk_vi_tri_thu_cong_xe FOREIGN KEY (ma_xe) REFERENCES xe(ma),
  CONSTRAINT ck_vi_tri_thu_cong CHECK (vi_do BETWEEN -90 AND 90 AND kinh_do BETWEEN -180 AND 180)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
