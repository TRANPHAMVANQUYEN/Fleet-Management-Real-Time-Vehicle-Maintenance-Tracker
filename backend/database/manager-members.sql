CREATE TABLE IF NOT EXISTS `thanh_vien_quan_ly` (
  `ma_thanh_vien` bigint(20) unsigned NOT NULL,
  `ma_quan_ly` bigint(20) unsigned NOT NULL,
  `them_luc` datetime(6) NOT NULL DEFAULT current_timestamp(6),
  PRIMARY KEY (`ma_thanh_vien`),
  KEY `ix_thanh_vien_quan_ly` (`ma_quan_ly`),
  CONSTRAINT `fk_thanh_vien_tai_khoan` FOREIGN KEY (`ma_thanh_vien`) REFERENCES `tai_khoan` (`ma`),
  CONSTRAINT `fk_thanh_vien_quan_ly` FOREIGN KEY (`ma_quan_ly`) REFERENCES `tai_khoan` (`ma`),
  CONSTRAINT `ck_thanh_vien_khac_quan_ly` CHECK (`ma_thanh_vien` <> `ma_quan_ly`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
