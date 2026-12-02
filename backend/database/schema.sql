
/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `ap_dung_bao_duong` (
  `ma` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_xe` bigint(20) unsigned NOT NULL,
  `ma_quy_tac` bigint(20) unsigned NOT NULL,
  `moc_km` decimal(14,3) DEFAULT NULL,
  `moc_ngay` date DEFAULT NULL,
  `moc_gio` decimal(14,3) DEFAULT NULL,
  `lan_chu_ky` int(10) unsigned NOT NULL DEFAULT 1,
  `hoat_dong` tinyint(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`ma`),
  UNIQUE KEY `uq_ap_dung_bao_duong_1` (`ma_xe`,`ma_quy_tac`),
  UNIQUE KEY `uq_ap_dung_bao_duong_2` (`ma`,`ma_xe`),
  KEY `fk_ap_dung_bao_duong_2` (`ma_quy_tac`),
  CONSTRAINT `fk_ap_dung_bao_duong_1` FOREIGN KEY (`ma_xe`) REFERENCES `xe` (`ma`),
  CONSTRAINT `fk_ap_dung_bao_duong_2` FOREIGN KEY (`ma_quy_tac`) REFERENCES `quy_tac_bao_duong` (`ma`),
  CONSTRAINT `ck_ap_dung_bao_duong_1` CHECK (`moc_km` is null or `moc_km` >= 0),
  CONSTRAINT `ck_ap_dung_bao_duong_2` CHECK (`moc_gio` is null or `moc_gio` >= 0),
  CONSTRAINT `ck_ap_dung_bao_duong_3` CHECK (`lan_chu_ky` > 0),
  CONSTRAINT `ck_ap_dung_bao_duong_4` CHECK (`hoat_dong` in (0,1))
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `ban_tin_thiet_bi` (
  `ma` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_thiet_bi` bigint(20) unsigned NOT NULL,
  `ma_xe` bigint(20) unsigned NOT NULL,
  `ma_ban_tin` varchar(100) NOT NULL,
  `do_luc` datetime(6) NOT NULL,
  `nhan_luc` datetime(6) NOT NULL DEFAULT current_timestamp(6),
  `odo` decimal(14,3) DEFAULT NULL,
  `gio_van_hanh` decimal(14,3) DEFAULT NULL,
  `vi_do` decimal(10,7) DEFAULT NULL,
  `kinh_do` decimal(10,7) DEFAULT NULL,
  `cam_bien` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`cam_bien`)),
  `trang_thai` enum('MOI','DA_NHAN','CU','SAI_SO_DO') NOT NULL DEFAULT 'MOI',
  PRIMARY KEY (`ma`),
  UNIQUE KEY `uq_ban_tin_thiet_bi_1` (`ma_thiet_bi`,`ma_ban_tin`),
  UNIQUE KEY `uq_ban_tin_thiet_bi_2` (`ma`,`ma_xe`),
  KEY `fk_ban_tin_thiet_bi_1` (`ma_thiet_bi`,`ma_xe`),
  KEY `ix_ban_tin_thiet_bi_1` (`ma_xe`,`do_luc`),
  KEY `ix_ban_tin_thiet_bi_2` (`nhan_luc`),
  CONSTRAINT `fk_ban_tin_thiet_bi_1` FOREIGN KEY (`ma_thiet_bi`, `ma_xe`) REFERENCES `thiet_bi` (`ma`, `ma_xe`),
  CONSTRAINT `ck_ban_tin_thiet_bi_1` CHECK (`vi_do` is null and `kinh_do` is null or `vi_do` is not null and `kinh_do` is not null and `vi_do` between -90 and 90 and `kinh_do` between -180 and 180)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `canh_bao` (
  `ma` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_xe` bigint(20) unsigned NOT NULL,
  `ma_ap_dung` bigint(20) unsigned DEFAULT NULL,
  `loai` enum('BAO_DUONG','NHIEN_LIEU','MAT_KET_NOI','GIAY_TO','SU_CO') NOT NULL,
  `muc_do` enum('THONG_TIN','GAN_HAN','DEN_HAN','QUA_HAN','NGHIEM_TRONG') NOT NULL,
  `khoa_chong_trung` varchar(180) NOT NULL,
  `noi_dung` varchar(1000) NOT NULL,
  `da_dong` tinyint(1) NOT NULL DEFAULT 0,
  `tao_luc` datetime(6) NOT NULL DEFAULT current_timestamp(6),
  `cap_nhat_luc` datetime(6) NOT NULL DEFAULT current_timestamp(6) ON UPDATE current_timestamp(6),
  PRIMARY KEY (`ma`),
  UNIQUE KEY `uq_canh_bao_1` (`khoa_chong_trung`),
  KEY `fk_canh_bao_2` (`ma_ap_dung`,`ma_xe`),
  KEY `ix_canh_bao_1` (`ma_xe`,`da_dong`,`tao_luc`),
  CONSTRAINT `fk_canh_bao_1` FOREIGN KEY (`ma_xe`) REFERENCES `xe` (`ma`),
  CONSTRAINT `fk_canh_bao_2` FOREIGN KEY (`ma_ap_dung`, `ma_xe`) REFERENCES `ap_dung_bao_duong` (`ma`, `ma_xe`),
  CONSTRAINT `ck_canh_bao_1` CHECK (`da_dong` in (0,1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `cau_hinh_he_thong` (
  `khoa` varchar(100) NOT NULL,
  `gia_tri` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`gia_tri`)),
  `mo_ta` varchar(500) DEFAULT NULL,
  `ma_nguoi_sua` bigint(20) unsigned DEFAULT NULL,
  `cap_nhat_luc` datetime(6) NOT NULL DEFAULT current_timestamp(6) ON UPDATE current_timestamp(6),
  PRIMARY KEY (`khoa`),
  KEY `fk_cau_hinh_he_thong_1` (`ma_nguoi_sua`),
  CONSTRAINT `fk_cau_hinh_he_thong_1` FOREIGN KEY (`ma_nguoi_sua`) REFERENCES `tai_khoan` (`ma`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `chi_phi` (
  `ma` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_xe` bigint(20) unsigned NOT NULL,
  `ma_loai` bigint(20) unsigned NOT NULL,
  `ma_lenh` bigint(20) unsigned DEFAULT NULL,
  `ma_lan_nap` bigint(20) unsigned DEFAULT NULL,
  `ma_chung_tu` bigint(20) unsigned DEFAULT NULL,
  `ma_nguoi_ghi` bigint(20) unsigned NOT NULL,
  `ma_nguoi_doi_soat` bigint(20) unsigned DEFAULT NULL,
  `ma_nguon` varchar(100) NOT NULL,
  `phat_sinh_luc` datetime(6) NOT NULL,
  `so_tien` decimal(16,2) NOT NULL,
  `doi_soat` tinyint(1) NOT NULL DEFAULT 0,
  `dien_giai` varchar(500) DEFAULT NULL,
  PRIMARY KEY (`ma`),
  UNIQUE KEY `uq_chi_phi_1` (`ma_nguon`),
  UNIQUE KEY `uq_chi_phi_2` (`ma_lan_nap`),
  UNIQUE KEY `uq_chi_phi_3` (`ma_xe`,`ma_chung_tu`),
  KEY `fk_chi_phi_2` (`ma_loai`),
  KEY `fk_chi_phi_3` (`ma_lenh`,`ma_xe`),
  KEY `fk_chi_phi_4` (`ma_lan_nap`,`ma_xe`),
  KEY `fk_chi_phi_5` (`ma_chung_tu`,`ma_xe`),
  KEY `fk_chi_phi_6` (`ma_nguoi_ghi`),
  KEY `fk_chi_phi_7` (`ma_nguoi_doi_soat`),
  KEY `ix_chi_phi_1` (`ma_xe`,`doi_soat`,`phat_sinh_luc`),
  CONSTRAINT `fk_chi_phi_1` FOREIGN KEY (`ma_xe`) REFERENCES `xe` (`ma`),
  CONSTRAINT `fk_chi_phi_2` FOREIGN KEY (`ma_loai`) REFERENCES `loai_chi_phi` (`ma`),
  CONSTRAINT `fk_chi_phi_3` FOREIGN KEY (`ma_lenh`, `ma_xe`) REFERENCES `lenh_bao_duong` (`ma`, `ma_xe`),
  CONSTRAINT `fk_chi_phi_4` FOREIGN KEY (`ma_lan_nap`, `ma_xe`) REFERENCES `nap_nhien_lieu` (`ma`, `ma_xe`),
  CONSTRAINT `fk_chi_phi_5` FOREIGN KEY (`ma_chung_tu`, `ma_xe`) REFERENCES `chung_tu` (`ma`, `ma_xe`),
  CONSTRAINT `fk_chi_phi_6` FOREIGN KEY (`ma_nguoi_ghi`) REFERENCES `tai_khoan` (`ma`),
  CONSTRAINT `fk_chi_phi_7` FOREIGN KEY (`ma_nguoi_doi_soat`) REFERENCES `tai_khoan` (`ma`),
  CONSTRAINT `ck_chi_phi_1` CHECK (`so_tien` >= 0),
  CONSTRAINT `ck_chi_phi_2` CHECK (`ma_lenh` is null or `ma_lan_nap` is null),
  CONSTRAINT `ck_chi_phi_3` CHECK (`doi_soat` = 0 or `ma_nguoi_doi_soat` is not null),
  CONSTRAINT `ck_chi_phi_4` CHECK (`doi_soat` in (0,1))
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_general_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER tg_chi_phi_da_doi_soat BEFORE UPDATE ON chi_phi FOR EACH ROW
BEGIN
 IF OLD.doi_soat=TRUE AND (NOT(NEW.so_tien <=> OLD.so_tien) OR NOT(NEW.ma_xe <=> OLD.ma_xe)
 OR NOT(NEW.ma_lan_nap <=> OLD.ma_lan_nap) OR NOT(NEW.ma_nguon <=> OLD.ma_nguon)
 OR NOT(NEW.ma_loai <=> OLD.ma_loai) OR NEW.doi_soat=FALSE) THEN
 SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Khong sua nguon/tien cua chi phi da doi soat'; END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `chi_tiet_bao_duong` (
  `ma` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_lenh` bigint(20) unsigned NOT NULL,
  `loai` enum('NHAN_CONG','PHU_TUNG','DICH_VU') NOT NULL,
  `noi_dung` varchar(255) NOT NULL,
  `so_luong` decimal(12,3) NOT NULL,
  `don_gia` decimal(16,2) NOT NULL,
  `thanh_tien` decimal(20,2) GENERATED ALWAYS AS (round(`so_luong` * `don_gia`,2)) STORED,
  PRIMARY KEY (`ma`),
  KEY `fk_chi_tiet_bao_duong_1` (`ma_lenh`),
  CONSTRAINT `fk_chi_tiet_bao_duong_1` FOREIGN KEY (`ma_lenh`) REFERENCES `lenh_bao_duong` (`ma`),
  CONSTRAINT `ck_chi_tiet_bao_duong_1` CHECK (`so_luong` > 0 and `don_gia` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `chung_tu` (
  `ma` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_xe` bigint(20) unsigned NOT NULL,
  `ma_lenh` bigint(20) unsigned DEFAULT NULL,
  `ma_lan_nap` bigint(20) unsigned DEFAULT NULL,
  `ma_nguoi_luu` bigint(20) unsigned NOT NULL,
  `loai` enum('HOA_DON','BIEN_BAN','BAO_GIA','KHAC') NOT NULL,
  `ben_phat_hanh` varchar(150) NOT NULL,
  `so_chung_tu` varchar(100) NOT NULL,
  `ngay_lap` date NOT NULL,
  `tong_tien` decimal(16,2) DEFAULT NULL,
  `duong_dan_tep` varchar(500) NOT NULL,
  `doi_soat` tinyint(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (`ma`),
  UNIQUE KEY `uq_chung_tu_1` (`loai`,`ben_phat_hanh`,`so_chung_tu`),
  UNIQUE KEY `uq_chung_tu_2` (`ma`,`ma_xe`),
  KEY `fk_chung_tu_1` (`ma_xe`),
  KEY `fk_chung_tu_2` (`ma_lenh`,`ma_xe`),
  KEY `fk_chung_tu_3` (`ma_lan_nap`,`ma_xe`),
  KEY `fk_chung_tu_4` (`ma_nguoi_luu`),
  CONSTRAINT `fk_chung_tu_1` FOREIGN KEY (`ma_xe`) REFERENCES `xe` (`ma`),
  CONSTRAINT `fk_chung_tu_2` FOREIGN KEY (`ma_lenh`, `ma_xe`) REFERENCES `lenh_bao_duong` (`ma`, `ma_xe`),
  CONSTRAINT `fk_chung_tu_3` FOREIGN KEY (`ma_lan_nap`, `ma_xe`) REFERENCES `nap_nhien_lieu` (`ma`, `ma_xe`),
  CONSTRAINT `fk_chung_tu_4` FOREIGN KEY (`ma_nguoi_luu`) REFERENCES `tai_khoan` (`ma`),
  CONSTRAINT `ck_chung_tu_1` CHECK (`ma_lenh` is null or `ma_lan_nap` is null),
  CONSTRAINT `ck_chung_tu_2` CHECK (`tong_tien` is null or `tong_tien` >= 0),
  CONSTRAINT `ck_chung_tu_3` CHECK (`doi_soat` in (0,1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `dieu_chinh_cong_to` (
  `ma` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_xe` bigint(20) unsigned NOT NULL,
  `ma_nguoi_duyet` bigint(20) unsigned NOT NULL,
  `dieu_chinh_luc` datetime(6) NOT NULL,
  `odo_cu` decimal(14,3) NOT NULL,
  `odo_moi` decimal(14,3) NOT NULL,
  `bu_km_moi` decimal(15,3) NOT NULL,
  `ly_do` varchar(500) NOT NULL,
  PRIMARY KEY (`ma`),
  KEY `fk_dieu_chinh_cong_to_1` (`ma_xe`),
  KEY `fk_dieu_chinh_cong_to_2` (`ma_nguoi_duyet`),
  CONSTRAINT `fk_dieu_chinh_cong_to_1` FOREIGN KEY (`ma_xe`) REFERENCES `xe` (`ma`),
  CONSTRAINT `fk_dieu_chinh_cong_to_2` FOREIGN KEY (`ma_nguoi_duyet`) REFERENCES `tai_khoan` (`ma`),
  CONSTRAINT `ck_dieu_chinh_cong_to_1` CHECK (`odo_cu` >= 0 and `odo_moi` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `dieu_kien_giay_phep` (
  `ma_loai_xe` bigint(20) unsigned NOT NULL,
  `hang_duoc_phep` varchar(15) NOT NULL,
  PRIMARY KEY (`ma_loai_xe`,`hang_duoc_phep`),
  CONSTRAINT `fk_dieu_kien_giay_phep_1` FOREIGN KEY (`ma_loai_xe`) REFERENCES `loai_xe` (`ma`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `dong_bo_ke_toan` (
  `ma` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_chi_phi` bigint(20) unsigned NOT NULL,
  `he_thong` varchar(60) NOT NULL,
  `ma_giao_dich` varchar(100) NOT NULL,
  `trang_thai` enum('CHO_GUI','THANH_CONG','THAT_BAI') NOT NULL DEFAULT 'CHO_GUI',
  `so_lan_gui` smallint(5) unsigned NOT NULL DEFAULT 0,
  `phan_hoi` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`phan_hoi`)),
  `loi` varchar(1000) DEFAULT NULL,
  `cap_nhat_luc` datetime(6) NOT NULL DEFAULT current_timestamp(6) ON UPDATE current_timestamp(6),
  PRIMARY KEY (`ma`),
  UNIQUE KEY `uq_dong_bo_ke_toan_1` (`ma_giao_dich`),
  UNIQUE KEY `uq_dong_bo_ke_toan_2` (`ma_chi_phi`,`he_thong`),
  CONSTRAINT `fk_dong_bo_ke_toan_1` FOREIGN KEY (`ma_chi_phi`) REFERENCES `chi_phi` (`ma`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_general_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER tg_dong_bo_da_doi_soat BEFORE INSERT ON dong_bo_ke_toan FOR EACH ROW
BEGIN
 IF NOT EXISTS(SELECT 1 FROM chi_phi WHERE ma=NEW.ma_chi_phi AND doi_soat=TRUE) THEN
 SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Chi dong bo chi phi da doi soat'; END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `gara` (
  `ma` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ten` varchar(150) NOT NULL,
  `dia_chi` varchar(255) DEFAULT NULL,
  `dien_thoai` varchar(30) DEFAULT NULL,
  `thu_dien_tu` varchar(150) DEFAULT NULL,
  `hoat_dong` tinyint(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`ma`),
  CONSTRAINT `ck_gara_1` CHECK (`hoat_dong` in (0,1))
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `gia_tri_xe` (
  `ma` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_xe` bigint(20) unsigned NOT NULL,
  `ma_nguoi_ghi` bigint(20) unsigned NOT NULL,
  `ngay_dinh_gia` date NOT NULL,
  `gia_tri_con_lai` decimal(18,2) NOT NULL,
  PRIMARY KEY (`ma`),
  UNIQUE KEY `uq_gia_tri_xe_1` (`ma_xe`,`ngay_dinh_gia`),
  KEY `fk_gia_tri_xe_2` (`ma_nguoi_ghi`),
  CONSTRAINT `fk_gia_tri_xe_1` FOREIGN KEY (`ma_xe`) REFERENCES `xe` (`ma`),
  CONSTRAINT `fk_gia_tri_xe_2` FOREIGN KEY (`ma_nguoi_ghi`) REFERENCES `tai_khoan` (`ma`),
  CONSTRAINT `ck_gia_tri_xe_1` CHECK (`gia_tri_con_lai` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `giay_phep_lai_xe` (
  `ma` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_tai_xe` bigint(20) unsigned NOT NULL,
  `so_giay_phep` varchar(40) NOT NULL,
  `hang` varchar(15) NOT NULL,
  `ngay_cap` date NOT NULL,
  `ngay_het_han` date NOT NULL,
  PRIMARY KEY (`ma`),
  UNIQUE KEY `uq_giay_phep_lai_xe_1` (`ma_tai_xe`,`so_giay_phep`,`hang`),
  KEY `ix_giay_phep_lai_xe_1` (`ma_tai_xe`,`hang`,`ngay_het_han`),
  CONSTRAINT `fk_giay_phep_lai_xe_1` FOREIGN KEY (`ma_tai_xe`) REFERENCES `tai_xe` (`ma`),
  CONSTRAINT `ck_giay_phep_lai_xe_1` CHECK (`ngay_het_han` >= `ngay_cap`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `giay_to_xe` (
  `ma` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_xe` bigint(20) unsigned NOT NULL,
  `loai` enum('DANG_KIEM','BAO_HIEM','DANG_KY','KHAC') NOT NULL,
  `so_giay_to` varchar(80) NOT NULL,
  `ngay_cap` date NOT NULL,
  `ngay_het_han` date DEFAULT NULL,
  `duong_dan_tep` varchar(500) DEFAULT NULL,
  PRIMARY KEY (`ma`),
  UNIQUE KEY `uq_giay_to_xe_1` (`ma_xe`,`loai`,`so_giay_to`),
  KEY `ix_giay_to_xe_1` (`ngay_het_han`),
  CONSTRAINT `fk_giay_to_xe_1` FOREIGN KEY (`ma_xe`) REFERENCES `xe` (`ma`),
  CONSTRAINT `ck_giay_to_xe_1` CHECK (`ngay_het_han` is null or `ngay_het_han` >= `ngay_cap`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `hang_muc_bao_duong` (
  `ma` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ten` varchar(150) NOT NULL,
  PRIMARY KEY (`ma`),
  UNIQUE KEY `uq_hang_muc_bao_duong_1` (`ten`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `hang_muc_hoan_tat` (
  `ma_lenh` bigint(20) unsigned NOT NULL,
  `ma_ap_dung` bigint(20) unsigned NOT NULL,
  `ma_xe` bigint(20) unsigned NOT NULL,
  `moc_km` decimal(14,3) DEFAULT NULL,
  `moc_ngay` date NOT NULL,
  `moc_gio` decimal(14,3) DEFAULT NULL,
  PRIMARY KEY (`ma_lenh`,`ma_ap_dung`),
  KEY `fk_hang_muc_hoan_tat_1` (`ma_lenh`,`ma_xe`),
  KEY `fk_hang_muc_hoan_tat_2` (`ma_ap_dung`,`ma_xe`),
  CONSTRAINT `fk_hang_muc_hoan_tat_1` FOREIGN KEY (`ma_lenh`, `ma_xe`) REFERENCES `lenh_bao_duong` (`ma`, `ma_xe`),
  CONSTRAINT `fk_hang_muc_hoan_tat_2` FOREIGN KEY (`ma_ap_dung`, `ma_xe`) REFERENCES `ap_dung_bao_duong` (`ma`, `ma_xe`),
  CONSTRAINT `ck_hang_muc_hoan_tat_1` CHECK (`moc_km` is null or `moc_km` >= 0),
  CONSTRAINT `ck_hang_muc_hoan_tat_2` CHECK (`moc_gio` is null or `moc_gio` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `kiem_tra_xe` (
  `ma` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_xe` bigint(20) unsigned NOT NULL,
  `ma_phan_cong` bigint(20) unsigned DEFAULT NULL,
  `ma_nguoi_bao` bigint(20) unsigned NOT NULL,
  `loai` enum('TRUOC_CHUYEN','SAU_CHUYEN','SU_CO') NOT NULL,
  `thoi_diem` datetime(6) NOT NULL,
  `mat_an_toan` tinyint(1) NOT NULL DEFAULT 0,
  `mo_ta` text NOT NULL,
  `anh` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`anh`)),
  `vi_do` decimal(10,7) DEFAULT NULL,
  `kinh_do` decimal(10,7) DEFAULT NULL,
  `da_xu_ly` tinyint(1) NOT NULL DEFAULT 0,
  `ma_nguoi_xu_ly` bigint(20) unsigned DEFAULT NULL,
  `xu_ly_luc` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`ma`),
  KEY `fk_kiem_tra_xe_2` (`ma_phan_cong`,`ma_xe`),
  KEY `fk_kiem_tra_xe_3` (`ma_nguoi_bao`),
  KEY `fk_kiem_tra_xe_4` (`ma_nguoi_xu_ly`),
  KEY `ix_kiem_tra_xe_1` (`ma_xe`,`mat_an_toan`,`da_xu_ly`),
  CONSTRAINT `fk_kiem_tra_xe_1` FOREIGN KEY (`ma_xe`) REFERENCES `xe` (`ma`),
  CONSTRAINT `fk_kiem_tra_xe_2` FOREIGN KEY (`ma_phan_cong`, `ma_xe`) REFERENCES `phan_cong` (`ma`, `ma_xe`),
  CONSTRAINT `fk_kiem_tra_xe_3` FOREIGN KEY (`ma_nguoi_bao`) REFERENCES `tai_khoan` (`ma`),
  CONSTRAINT `fk_kiem_tra_xe_4` FOREIGN KEY (`ma_nguoi_xu_ly`) REFERENCES `tai_khoan` (`ma`),
  CONSTRAINT `ck_kiem_tra_xe_1` CHECK (`vi_do` is null and `kinh_do` is null or `vi_do` is not null and `kinh_do` is not null and `vi_do` between -90 and 90 and `kinh_do` between -180 and 180),
  CONSTRAINT `ck_kiem_tra_xe_2` CHECK (`da_xu_ly` = 0 or `ma_nguoi_xu_ly` is not null and `xu_ly_luc` is not null),
  CONSTRAINT `ck_kiem_tra_xe_3` CHECK (`mat_an_toan` in (0,1)),
  CONSTRAINT `ck_kiem_tra_xe_4` CHECK (`da_xu_ly` in (0,1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `lan_gui_thong_bao` (
  `ma` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_thong_bao` bigint(20) unsigned NOT NULL,
  `kenh` enum('EMAIL','SMS','PUSH') NOT NULL,
  `lan_thu` smallint(5) unsigned NOT NULL,
  `trang_thai` enum('CHO_GUI','THANH_CONG','THAT_BAI') NOT NULL DEFAULT 'CHO_GUI',
  `ma_nha_cung_cap` varchar(150) DEFAULT NULL,
  `loi` varchar(1000) DEFAULT NULL,
  `gui_luc` datetime(6) DEFAULT NULL,
  `thu_lai_luc` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`ma`),
  UNIQUE KEY `uq_lan_gui_thong_bao_1` (`ma_thong_bao`,`kenh`,`lan_thu`),
  KEY `ix_lan_gui_thong_bao_1` (`trang_thai`,`thu_lai_luc`),
  CONSTRAINT `fk_lan_gui_thong_bao_1` FOREIGN KEY (`ma_thong_bao`) REFERENCES `thong_bao` (`ma`),
  CONSTRAINT `ck_lan_gui_thong_bao_1` CHECK (`lan_thu` between 1 and 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `lenh_bao_duong` (
  `ma` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_yeu_cau` bigint(20) unsigned NOT NULL,
  `ma_xe` bigint(20) unsigned NOT NULL,
  `ma_gara` bigint(20) unsigned NOT NULL,
  `ma_lich_hen` bigint(20) unsigned NOT NULL,
  `ma_nguoi_tiep_nhan` bigint(20) unsigned NOT NULL,
  `trang_thai` enum('DANG_THUC_HIEN','CHO_BAN_GIAO','HOAN_TAT') NOT NULL DEFAULT 'DANG_THUC_HIEN',
  `tiep_nhan_luc` datetime(6) NOT NULL,
  `hoan_thanh_luc` datetime(6) DEFAULT NULL,
  `ban_giao_luc` datetime(6) DEFAULT NULL,
  `ma_nguoi_xac_nhan` bigint(20) unsigned DEFAULT NULL,
  `an_toan` tinyint(1) NOT NULL DEFAULT 0,
  `ket_qua` text DEFAULT NULL,
  PRIMARY KEY (`ma`),
  UNIQUE KEY `uq_lenh_bao_duong_1` (`ma_yeu_cau`),
  UNIQUE KEY `uq_lenh_bao_duong_2` (`ma`,`ma_xe`),
  KEY `fk_lenh_bao_duong_1` (`ma_lich_hen`,`ma_yeu_cau`,`ma_xe`,`ma_gara`),
  KEY `fk_lenh_bao_duong_2` (`ma_nguoi_tiep_nhan`),
  KEY `fk_lenh_bao_duong_3` (`ma_nguoi_xac_nhan`),
  CONSTRAINT `fk_lenh_bao_duong_1` FOREIGN KEY (`ma_lich_hen`, `ma_yeu_cau`, `ma_xe`, `ma_gara`) REFERENCES `lich_hen_gara` (`ma`, `ma_yeu_cau`, `ma_xe`, `ma_gara`),
  CONSTRAINT `fk_lenh_bao_duong_2` FOREIGN KEY (`ma_nguoi_tiep_nhan`) REFERENCES `tai_khoan` (`ma`),
  CONSTRAINT `fk_lenh_bao_duong_3` FOREIGN KEY (`ma_nguoi_xac_nhan`) REFERENCES `tai_khoan` (`ma`),
  CONSTRAINT `ck_lenh_bao_duong_1` CHECK (`hoan_thanh_luc` is null or `hoan_thanh_luc` >= `tiep_nhan_luc`),
  CONSTRAINT `ck_lenh_bao_duong_2` CHECK (`ban_giao_luc` is null or `hoan_thanh_luc` is not null and `ban_giao_luc` >= `hoan_thanh_luc`),
  CONSTRAINT `ck_lenh_bao_duong_3` CHECK (`trang_thai` <> 'HOAN_TAT' or `an_toan` = 1 and `ma_nguoi_xac_nhan` is not null and `ban_giao_luc` is not null),
  CONSTRAINT `ck_lenh_bao_duong_4` CHECK (`an_toan` in (0,1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `lich_hen_gara` (
  `ma` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_yeu_cau` bigint(20) unsigned NOT NULL,
  `ma_xe` bigint(20) unsigned NOT NULL,
  `ma_gara` bigint(20) unsigned NOT NULL,
  `ma_nguoi_chot` bigint(20) unsigned NOT NULL,
  `ma_nguoi_xac_nhan` bigint(20) unsigned DEFAULT NULL,
  `bat_dau` datetime(6) NOT NULL,
  `ket_thuc` datetime(6) NOT NULL,
  `trang_thai` enum('DE_XUAT','DA_XAC_NHAN','DA_HUY','HOAN_TAT') NOT NULL DEFAULT 'DE_XUAT',
  `nguon_xac_nhan` enum('CONG_GARA','THU_CONG') NOT NULL,
  `xac_nhan_luc` datetime(6) DEFAULT NULL,
  `ghi_chu` varchar(500) DEFAULT NULL,
  `khoa_hieu_luc` bigint(20) unsigned GENERATED ALWAYS AS (case when `trang_thai` = 'DA_XAC_NHAN' then `ma_yeu_cau` else NULL end) STORED,
  PRIMARY KEY (`ma`),
  UNIQUE KEY `uq_lich_hen_gara_2` (`ma`,`ma_xe`,`ma_gara`),
  UNIQUE KEY `uq_lich_hen_gara_3` (`ma`,`ma_yeu_cau`,`ma_xe`,`ma_gara`),
  UNIQUE KEY `uq_lich_hen_gara_1` (`khoa_hieu_luc`),
  KEY `fk_lich_hen_gara_1` (`ma_yeu_cau`,`ma_xe`),
  KEY `fk_lich_hen_gara_2` (`ma_gara`),
  KEY `fk_lich_hen_gara_3` (`ma_nguoi_chot`),
  KEY `fk_lich_hen_gara_4` (`ma_nguoi_xac_nhan`),
  KEY `ix_lich_hen_gara_1` (`ma_xe`,`trang_thai`,`bat_dau`,`ket_thuc`),
  CONSTRAINT `fk_lich_hen_gara_1` FOREIGN KEY (`ma_yeu_cau`, `ma_xe`) REFERENCES `yeu_cau_bao_duong` (`ma`, `ma_xe`),
  CONSTRAINT `fk_lich_hen_gara_2` FOREIGN KEY (`ma_gara`) REFERENCES `gara` (`ma`),
  CONSTRAINT `fk_lich_hen_gara_3` FOREIGN KEY (`ma_nguoi_chot`) REFERENCES `tai_khoan` (`ma`),
  CONSTRAINT `fk_lich_hen_gara_4` FOREIGN KEY (`ma_nguoi_xac_nhan`) REFERENCES `tai_khoan` (`ma`),
  CONSTRAINT `ck_lich_hen_gara_1` CHECK (`ket_thuc` > `bat_dau`),
  CONSTRAINT `ck_lich_hen_gara_2` CHECK (`trang_thai` <> 'DA_XAC_NHAN' or `xac_nhan_luc` is not null and (`nguon_xac_nhan` = 'THU_CONG' or `ma_nguoi_xac_nhan` is not null))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `lich_su_phe_duyet` (
  `ma` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_yeu_cau` bigint(20) unsigned NOT NULL,
  `ma_nguoi_duyet` bigint(20) unsigned NOT NULL,
  `quyet_dinh` enum('DA_DUYET','TU_CHOI','CAN_BO_SUNG') NOT NULL,
  `ly_do` varchar(1000) NOT NULL,
  `phien_ban` int(10) unsigned NOT NULL,
  `thuc_hien_luc` datetime(6) NOT NULL DEFAULT current_timestamp(6),
  PRIMARY KEY (`ma`),
  UNIQUE KEY `uq_lich_su_phe_duyet_1` (`ma_yeu_cau`,`phien_ban`),
  KEY `fk_lich_su_phe_duyet_2` (`ma_nguoi_duyet`),
  CONSTRAINT `fk_lich_su_phe_duyet_1` FOREIGN KEY (`ma_yeu_cau`) REFERENCES `yeu_cau_bao_duong` (`ma`),
  CONSTRAINT `fk_lich_su_phe_duyet_2` FOREIGN KEY (`ma_nguoi_duyet`) REFERENCES `tai_khoan` (`ma`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `loai_chi_phi` (
  `ma` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ky_hieu` varchar(40) NOT NULL,
  `ten` varchar(100) NOT NULL,
  PRIMARY KEY (`ma`),
  UNIQUE KEY `uq_loai_chi_phi_1` (`ky_hieu`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `loai_xe` (
  `ma` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ten` varchar(100) NOT NULL,
  `dinh_muc_nhien_lieu` decimal(8,3) DEFAULT NULL,
  `nguong_vuot_dinh_muc` decimal(8,3) NOT NULL DEFAULT 20.000,
  PRIMARY KEY (`ma`),
  UNIQUE KEY `uq_loai_xe_1` (`ten`),
  CONSTRAINT `ck_loai_xe_1` CHECK (`dinh_muc_nhien_lieu` is null or `dinh_muc_nhien_lieu` > 0),
  CONSTRAINT `ck_loai_xe_2` CHECK (`nguong_vuot_dinh_muc` >= 0)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `nap_nhien_lieu` (
  `ma` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_xe` bigint(20) unsigned NOT NULL,
  `ma_nguoi_ghi` bigint(20) unsigned NOT NULL,
  `ma_nguon` varchar(100) NOT NULL,
  `nap_luc` datetime(6) NOT NULL,
  `so_km_tich_luy` decimal(14,3) NOT NULL,
  `so_lit` decimal(12,3) NOT NULL,
  `so_tien` decimal(16,2) NOT NULL,
  `day_binh` tinyint(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (`ma`),
  UNIQUE KEY `uq_nap_nhien_lieu_1` (`ma_nguon`),
  UNIQUE KEY `uq_nap_nhien_lieu_2` (`ma`,`ma_xe`),
  UNIQUE KEY `uq_nap_nhien_lieu_3` (`ma_xe`,`nap_luc`),
  KEY `fk_nap_nhien_lieu_2` (`ma_nguoi_ghi`),
  KEY `ix_nap_nhien_lieu_1` (`ma_xe`,`day_binh`,`nap_luc`),
  CONSTRAINT `fk_nap_nhien_lieu_1` FOREIGN KEY (`ma_xe`) REFERENCES `xe` (`ma`),
  CONSTRAINT `fk_nap_nhien_lieu_2` FOREIGN KEY (`ma_nguoi_ghi`) REFERENCES `tai_khoan` (`ma`),
  CONSTRAINT `ck_nap_nhien_lieu_1` CHECK (`so_lit` > 0 and `so_tien` >= 0 and `so_km_tich_luy` >= 0),
  CONSTRAINT `ck_nap_nhien_lieu_2` CHECK (`day_binh` in (0,1))
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `nhat_ky_he_thong` (
  `ma` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_tai_khoan` bigint(20) unsigned DEFAULT NULL,
  `hanh_dong` varchar(80) NOT NULL,
  `bang_du_lieu` varchar(80) NOT NULL,
  `ma_ban_ghi` bigint(20) unsigned DEFAULT NULL,
  `noi_dung` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`noi_dung`)),
  `thuc_hien_luc` datetime(6) NOT NULL DEFAULT current_timestamp(6),
  PRIMARY KEY (`ma`),
  KEY `fk_nhat_ky_he_thong_1` (`ma_tai_khoan`),
  KEY `ix_nhat_ky_he_thong_1` (`bang_du_lieu`,`ma_ban_ghi`,`thuc_hien_luc`),
  CONSTRAINT `fk_nhat_ky_he_thong_1` FOREIGN KEY (`ma_tai_khoan`) REFERENCES `tai_khoan` (`ma`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_general_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER tg_nhat_ky_khong_sua BEFORE UPDATE ON nhat_ky_he_thong FOR EACH ROW
BEGIN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Nhat ky chi duoc ghi them'; END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_general_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER tg_nhat_ky_khong_xoa BEFORE DELETE ON nhat_ky_he_thong FOR EACH ROW
BEGIN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Khong duoc xoa nhat ky'; END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `nhat_ky_quang_duong` (
  `ma` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_xe` bigint(20) unsigned NOT NULL,
  `ma_phan_cong` bigint(20) unsigned DEFAULT NULL,
  `ma_ban_tin` bigint(20) unsigned DEFAULT NULL,
  `ma_nguoi_ghi` bigint(20) unsigned DEFAULT NULL,
  `nguon` enum('THU_CONG','THIET_BI') NOT NULL,
  `do_luc` datetime(6) NOT NULL,
  `odo` decimal(14,3) NOT NULL,
  `so_km_tich_luy` decimal(14,3) NOT NULL,
  `gio_van_hanh` decimal(14,3) DEFAULT NULL,
  PRIMARY KEY (`ma`),
  UNIQUE KEY `uq_nhat_ky_quang_duong_1` (`ma_xe`,`do_luc`),
  UNIQUE KEY `uq_nhat_ky_quang_duong_2` (`ma_ban_tin`),
  KEY `fk_nhat_ky_quang_duong_2` (`ma_phan_cong`,`ma_xe`),
  KEY `fk_nhat_ky_quang_duong_3` (`ma_ban_tin`,`ma_xe`),
  KEY `fk_nhat_ky_quang_duong_4` (`ma_nguoi_ghi`),
  CONSTRAINT `fk_nhat_ky_quang_duong_1` FOREIGN KEY (`ma_xe`) REFERENCES `xe` (`ma`),
  CONSTRAINT `fk_nhat_ky_quang_duong_2` FOREIGN KEY (`ma_phan_cong`, `ma_xe`) REFERENCES `phan_cong` (`ma`, `ma_xe`),
  CONSTRAINT `fk_nhat_ky_quang_duong_3` FOREIGN KEY (`ma_ban_tin`, `ma_xe`) REFERENCES `ban_tin_thiet_bi` (`ma`, `ma_xe`),
  CONSTRAINT `fk_nhat_ky_quang_duong_4` FOREIGN KEY (`ma_nguoi_ghi`) REFERENCES `tai_khoan` (`ma`),
  CONSTRAINT `ck_nhat_ky_quang_duong_1` CHECK (`odo` >= 0 and `so_km_tich_luy` >= 0),
  CONSTRAINT `ck_nhat_ky_quang_duong_2` CHECK (`gio_van_hanh` is null or `gio_van_hanh` >= 0),
  CONSTRAINT `ck_nhat_ky_quang_duong_3` CHECK (`nguon` = 'THIET_BI' and `ma_ban_tin` is not null or `nguon` = 'THU_CONG' and `ma_ban_tin` is null and `ma_nguoi_ghi` is not null)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `nhom_xe` (
  `ma` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ten` varchar(120) NOT NULL,
  `mo_ta` varchar(500) DEFAULT NULL,
  `hoat_dong` tinyint(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`ma`),
  UNIQUE KEY `uq_nhom_xe_1` (`ten`),
  CONSTRAINT `ck_nhom_xe_1` CHECK (`hoat_dong` in (0,1))
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `pham_vi_nhom_xe` (
  `ma_tai_khoan` bigint(20) unsigned NOT NULL,
  `ma_nhom_xe` bigint(20) unsigned NOT NULL,
  PRIMARY KEY (`ma_tai_khoan`,`ma_nhom_xe`),
  KEY `fk_pham_vi_nhom_xe_2` (`ma_nhom_xe`),
  CONSTRAINT `fk_pham_vi_nhom_xe_1` FOREIGN KEY (`ma_tai_khoan`) REFERENCES `tai_khoan` (`ma`),
  CONSTRAINT `fk_pham_vi_nhom_xe_2` FOREIGN KEY (`ma_nhom_xe`) REFERENCES `nhom_xe` (`ma`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `phan_cong` (
  `ma` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_xe` bigint(20) unsigned NOT NULL,
  `ma_tai_xe` bigint(20) unsigned NOT NULL,
  `ma_nguoi_tao` bigint(20) unsigned NOT NULL,
  `ca_chuyen` varchar(120) NOT NULL,
  `bat_dau` datetime(6) NOT NULL,
  `ket_thuc` datetime(6) NOT NULL,
  `trang_thai` enum('CHO_XAC_NHAN','DA_XAC_NHAN','DANG_THUC_HIEN','HOAN_TAT','DA_HUY') NOT NULL DEFAULT 'CHO_XAC_NHAN',
  `xac_nhan_luc` datetime(6) DEFAULT NULL,
  `ly_do_huy` varchar(500) DEFAULT NULL,
  `tao_luc` datetime(6) NOT NULL DEFAULT current_timestamp(6),
  PRIMARY KEY (`ma`),
  UNIQUE KEY `uq_phan_cong_1` (`ma`,`ma_xe`),
  KEY `fk_phan_cong_3` (`ma_nguoi_tao`),
  KEY `ix_phan_cong_1` (`ma_xe`,`trang_thai`,`bat_dau`,`ket_thuc`),
  KEY `ix_phan_cong_2` (`ma_tai_xe`,`trang_thai`,`bat_dau`,`ket_thuc`),
  CONSTRAINT `fk_phan_cong_1` FOREIGN KEY (`ma_xe`) REFERENCES `xe` (`ma`),
  CONSTRAINT `fk_phan_cong_2` FOREIGN KEY (`ma_tai_xe`) REFERENCES `tai_xe` (`ma`),
  CONSTRAINT `fk_phan_cong_3` FOREIGN KEY (`ma_nguoi_tao`) REFERENCES `tai_khoan` (`ma`),
  CONSTRAINT `ck_phan_cong_1` CHECK (`ket_thuc` > `bat_dau`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `quy_tac_bao_duong` (
  `ma` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_hang_muc` bigint(20) unsigned NOT NULL,
  `ten` varchar(150) NOT NULL,
  `chu_ky_km` decimal(12,3) DEFAULT NULL,
  `chu_ky_thang` smallint(5) unsigned DEFAULT NULL,
  `chu_ky_gio` decimal(12,3) DEFAULT NULL,
  `nhac_truoc_km` decimal(12,3) NOT NULL DEFAULT 0.000,
  `nhac_truoc_ngay` smallint(5) unsigned NOT NULL DEFAULT 0,
  `nhac_truoc_gio` decimal(12,3) NOT NULL DEFAULT 0.000,
  PRIMARY KEY (`ma`),
  KEY `fk_quy_tac_bao_duong_1` (`ma_hang_muc`),
  CONSTRAINT `fk_quy_tac_bao_duong_1` FOREIGN KEY (`ma_hang_muc`) REFERENCES `hang_muc_bao_duong` (`ma`),
  CONSTRAINT `ck_quy_tac_bao_duong_1` CHECK (`chu_ky_km` is not null or `chu_ky_thang` is not null or `chu_ky_gio` is not null),
  CONSTRAINT `ck_quy_tac_bao_duong_2` CHECK (`chu_ky_km` is null or `chu_ky_km` > 0),
  CONSTRAINT `ck_quy_tac_bao_duong_3` CHECK (`chu_ky_thang` is null or `chu_ky_thang` > 0),
  CONSTRAINT `ck_quy_tac_bao_duong_4` CHECK (`chu_ky_gio` is null or `chu_ky_gio` > 0),
  CONSTRAINT `ck_quy_tac_bao_duong_5` CHECK (`nhac_truoc_km` >= 0 and `nhac_truoc_gio` >= 0),
  CONSTRAINT `ck_quy_tac_bao_duong_6` CHECK (`chu_ky_km` is null or `nhac_truoc_km` <= `chu_ky_km`),
  CONSTRAINT `ck_quy_tac_bao_duong_7` CHECK (`chu_ky_gio` is null or `nhac_truoc_gio` <= `chu_ky_gio`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `quyen` (
  `ma` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ky_hieu` varchar(60) NOT NULL,
  `ten` varchar(150) NOT NULL,
  PRIMARY KEY (`ma`),
  UNIQUE KEY `uq_quyen_1` (`ky_hieu`)
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `tai_khoan` (
  `ma` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `avatar_url` varchar(255) DEFAULT NULL,
  `ten_dang_nhap` varchar(80) NOT NULL,
  `mat_khau_bam` varchar(255) NOT NULL,
  `ho_ten` varchar(150) NOT NULL,
  `thu_dien_tu` varchar(150) NOT NULL,
  `trang_thai` enum('CHO_DUYET','HOAT_DONG','KHOA','DA_XOA') NOT NULL DEFAULT 'CHO_DUYET',
  `xoa_luc` datetime(6) DEFAULT NULL,
  `ma_gara` bigint(20) unsigned DEFAULT NULL,
  `ma_nguoi_duyet` bigint(20) unsigned DEFAULT NULL,
  `duyet_luc` datetime(6) DEFAULT NULL,
  `ma_xac_thuc_bam` varchar(255) DEFAULT NULL,
  `ma_khoi_phuc_bam` char(64) DEFAULT NULL,
  `het_han_khoi_phuc` datetime(6) DEFAULT NULL,
  `tao_luc` datetime(6) NOT NULL DEFAULT current_timestamp(6),
  PRIMARY KEY (`ma`),
  UNIQUE KEY `uq_tai_khoan_1` (`ten_dang_nhap`),
  UNIQUE KEY `uq_tai_khoan_2` (`thu_dien_tu`),
  KEY `fk_tai_khoan_1` (`ma_gara`),
  KEY `fk_tai_khoan_2` (`ma_nguoi_duyet`),
  CONSTRAINT `fk_tai_khoan_1` FOREIGN KEY (`ma_gara`) REFERENCES `gara` (`ma`),
  CONSTRAINT `fk_tai_khoan_2` FOREIGN KEY (`ma_nguoi_duyet`) REFERENCES `tai_khoan` (`ma`),
  CONSTRAINT `ck_tai_khoan_1` CHECK (`trang_thai` <> 'HOAT_DONG' or `ma_nguoi_duyet` is not null and `duyet_luc` is not null)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `tai_khoan_vai_tro` (
  `ma_tai_khoan` bigint(20) unsigned NOT NULL,
  `ma_vai_tro` bigint(20) unsigned NOT NULL,
  `ma_nguoi_cap` bigint(20) unsigned NOT NULL,
  `cap_luc` datetime(6) NOT NULL DEFAULT current_timestamp(6),
  PRIMARY KEY (`ma_tai_khoan`,`ma_vai_tro`),
  KEY `fk_tai_khoan_vai_tro_2` (`ma_vai_tro`),
  KEY `fk_tai_khoan_vai_tro_3` (`ma_nguoi_cap`),
  CONSTRAINT `fk_tai_khoan_vai_tro_1` FOREIGN KEY (`ma_tai_khoan`) REFERENCES `tai_khoan` (`ma`),
  CONSTRAINT `fk_tai_khoan_vai_tro_2` FOREIGN KEY (`ma_vai_tro`) REFERENCES `vai_tro` (`ma`),
  CONSTRAINT `fk_tai_khoan_vai_tro_3` FOREIGN KEY (`ma_nguoi_cap`) REFERENCES `tai_khoan` (`ma`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `tai_xe` (
  `ma` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `avatar_url` varchar(255) DEFAULT NULL,
  `ma_nhom_xe` bigint(20) unsigned NOT NULL,
  `ma_tai_khoan` bigint(20) unsigned DEFAULT NULL,
  `ho_ten` varchar(150) NOT NULL,
  `dien_thoai` varchar(30) DEFAULT NULL,
  `hoat_dong` tinyint(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`ma`),
  UNIQUE KEY `uq_tai_xe_1` (`ma_tai_khoan`),
  KEY `fk_tai_xe_1` (`ma_nhom_xe`),
  CONSTRAINT `fk_tai_xe_1` FOREIGN KEY (`ma_nhom_xe`) REFERENCES `nhom_xe` (`ma`),
  CONSTRAINT `fk_tai_xe_2` FOREIGN KEY (`ma_tai_khoan`) REFERENCES `tai_khoan` (`ma`),
  CONSTRAINT `ck_tai_xe_1` CHECK (`hoat_dong` in (0,1))
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `thiet_bi` (
  `ma` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_xe` bigint(20) unsigned NOT NULL,
  `so_seri` varchar(80) NOT NULL,
  `khoa_ket_noi_bam` char(64) NOT NULL,
  `cau_hinh` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`cau_hinh`)),
  `hoat_dong` tinyint(1) NOT NULL DEFAULT 1,
  `lan_nhan_cuoi` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`ma`),
  UNIQUE KEY `uq_thiet_bi_1` (`so_seri`),
  UNIQUE KEY `uq_thiet_bi_2` (`ma`,`ma_xe`),
  KEY `fk_thiet_bi_1` (`ma_xe`),
  CONSTRAINT `fk_thiet_bi_1` FOREIGN KEY (`ma_xe`) REFERENCES `xe` (`ma`),
  CONSTRAINT `ck_thiet_bi_1` CHECK (`hoat_dong` in (0,1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `thong_bao` (
  `ma` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ma_nguoi_nhan` bigint(20) unsigned NOT NULL,
  `ma_canh_bao` bigint(20) unsigned DEFAULT NULL,
  `ma_phan_cong` bigint(20) unsigned DEFAULT NULL,
  `ma_yeu_cau` bigint(20) unsigned DEFAULT NULL,
  `khoa_chong_trung` varchar(180) NOT NULL,
  `tieu_de` varchar(200) NOT NULL,
  `noi_dung` text NOT NULL,
  `da_doc` tinyint(1) NOT NULL DEFAULT 0,
  `tao_luc` datetime(6) NOT NULL DEFAULT current_timestamp(6),
  PRIMARY KEY (`ma`),
  UNIQUE KEY `uq_thong_bao_1` (`ma_nguoi_nhan`,`khoa_chong_trung`),
  KEY `fk_thong_bao_2` (`ma_canh_bao`),
  KEY `fk_thong_bao_3` (`ma_phan_cong`),
  KEY `fk_thong_bao_4` (`ma_yeu_cau`),
  KEY `ix_thong_bao_1` (`ma_nguoi_nhan`,`da_doc`,`tao_luc`),
  CONSTRAINT `fk_thong_bao_1` FOREIGN KEY (`ma_nguoi_nhan`) REFERENCES `tai_khoan` (`ma`),
  CONSTRAINT `fk_thong_bao_2` FOREIGN KEY (`ma_canh_bao`) REFERENCES `canh_bao` (`ma`),
  CONSTRAINT `fk_thong_bao_3` FOREIGN KEY (`ma_phan_cong`) REFERENCES `phan_cong` (`ma`),
  CONSTRAINT `fk_thong_bao_4` FOREIGN KEY (`ma_yeu_cau`) REFERENCES `yeu_cau_bao_duong` (`ma`),
  CONSTRAINT `ck_thong_bao_1` CHECK (`da_doc` in (0,1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
SET @saved_cs_client     = @@character_set_client;
SET character_set_client = utf8;
/*!50001 CREATE VIEW `v_chi_phi_da_doi_soat` AS SELECT
 1 AS `ma`,
  1 AS `ma_xe`,
  1 AS `ma_loai`,
  1 AS `ma_lenh`,
  1 AS `ma_lan_nap`,
  1 AS `ma_chung_tu`,
  1 AS `ma_nguoi_ghi`,
  1 AS `ma_nguoi_doi_soat`,
  1 AS `ma_nguon`,
  1 AS `phat_sinh_luc`,
  1 AS `so_tien`,
  1 AS `doi_soat`,
  1 AS `dien_giai`,
  1 AS `loai_chi_phi`,
  1 AS `bien_so`,
  1 AS `ma_nhom_xe` */;
SET character_set_client = @saved_cs_client;
SET @saved_cs_client     = @@character_set_client;
SET character_set_client = utf8;
/*!50001 CREATE VIEW `v_giam_sat_xe` AS SELECT
 1 AS `ma_xe`,
  1 AS `bien_so`,
  1 AS `trang_thai`,
  1 AS `so_km_tich_luy`,
  1 AS `gio_van_hanh`,
  1 AS `vi_do`,
  1 AS `kinh_do`,
  1 AS `vi_tri_luc`,
  1 AS `tuoi_vi_tri_giay`,
  1 AS `lan_nhan_cuoi`,
  1 AS `ket_noi` */;
SET character_set_client = @saved_cs_client;
SET @saved_cs_client     = @@character_set_client;
SET character_set_client = utf8;
/*!50001 CREATE VIEW `v_lich_bao_duong` AS SELECT
 1 AS `ma_ap_dung`,
  1 AS `ma_xe`,
  1 AS `ma_quy_tac`,
  1 AS `lan_chu_ky`,
  1 AS `ten`,
  1 AS `ma_hang_muc`,
  1 AS `bien_so`,
  1 AS `so_km_tich_luy`,
  1 AS `gio_van_hanh`,
  1 AS `den_km`,
  1 AS `den_gio`,
  1 AS `den_ngay`,
  1 AS `nhac_truoc_km`,
  1 AS `nhac_truoc_gio`,
  1 AS `nhac_truoc_ngay`,
  1 AS `thieu_du_lieu`,
  1 AS `muc_canh_bao` */;
SET character_set_client = @saved_cs_client;
SET @saved_cs_client     = @@character_set_client;
SET character_set_client = utf8;
/*!50001 CREATE VIEW `v_tieu_hao_nhien_lieu` AS SELECT
 1 AS `ma_xe`,
  1 AS `ma_moc_dau`,
  1 AS `ma_moc_cuoi`,
  1 AS `tu_luc`,
  1 AS `den_luc`,
  1 AS `km_dau`,
  1 AS `km_cuoi`,
  1 AS `quang_duong`,
  1 AS `tong_lit`,
  1 AS `lit_tren_100_km`,
  1 AS `danh_gia` */;
SET character_set_client = @saved_cs_client;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `vai_tro` (
  `ma` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ky_hieu` varchar(40) NOT NULL,
  `ten` varchar(100) NOT NULL,
  PRIMARY KEY (`ma`),
  UNIQUE KEY `uq_vai_tro_1` (`ky_hieu`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `vai_tro_quyen` (
  `ma_vai_tro` bigint(20) unsigned NOT NULL,
  `ma_quyen` bigint(20) unsigned NOT NULL,
  PRIMARY KEY (`ma_vai_tro`,`ma_quyen`),
  KEY `fk_vai_tro_quyen_2` (`ma_quyen`),
  CONSTRAINT `fk_vai_tro_quyen_1` FOREIGN KEY (`ma_vai_tro`) REFERENCES `vai_tro` (`ma`),
  CONSTRAINT `fk_vai_tro_quyen_2` FOREIGN KEY (`ma_quyen`) REFERENCES `quyen` (`ma`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `xe` (
  `ma` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `image_url` varchar(255) DEFAULT NULL,
  `model_name` varchar(255) DEFAULT NULL,
  `ma_nhom_xe` bigint(20) unsigned NOT NULL,
  `ma_loai_xe` bigint(20) unsigned NOT NULL,
  `bien_so` varchar(20) NOT NULL,
  `so_khung` varchar(50) NOT NULL,
  `so_may` varchar(50) NOT NULL,
  `nam_san_xuat` smallint(5) unsigned DEFAULT NULL,
  `trang_thai` enum('SAN_SANG','DA_PHAN_CONG','DANG_VAN_HANH','KHONG_SAN_SANG','DANG_BAO_DUONG','NGUNG_SU_DUNG') NOT NULL DEFAULT 'SAN_SANG',
  `so_km_tich_luy` decimal(14,3) NOT NULL DEFAULT 0.000,
  `odo_hien_tai` decimal(14,3) NOT NULL DEFAULT 0.000,
  `bu_km` decimal(15,3) NOT NULL DEFAULT 0.000,
  `gio_van_hanh` decimal(14,3) DEFAULT NULL,
  `so_do_luc` datetime(6) DEFAULT NULL,
  `nguong_thanh_ly` decimal(6,3) NOT NULL DEFAULT 40.000,
  `tao_luc` datetime(6) NOT NULL DEFAULT current_timestamp(6),
  PRIMARY KEY (`ma`),
  UNIQUE KEY `uq_xe_1` (`bien_so`),
  UNIQUE KEY `uq_xe_2` (`so_khung`),
  KEY `ix_xe_1` (`ma_nhom_xe`,`trang_thai`),
  KEY `ix_xe_2` (`ma_loai_xe`,`trang_thai`),
  KEY `ix_xe_3` (`so_may`),
  CONSTRAINT `fk_xe_1` FOREIGN KEY (`ma_nhom_xe`) REFERENCES `nhom_xe` (`ma`),
  CONSTRAINT `fk_xe_2` FOREIGN KEY (`ma_loai_xe`) REFERENCES `loai_xe` (`ma`),
  CONSTRAINT `ck_xe_1` CHECK (`so_km_tich_luy` >= 0 and `odo_hien_tai` >= 0),
  CONSTRAINT `ck_xe_2` CHECK (`gio_van_hanh` is null or `gio_van_hanh` >= 0),
  CONSTRAINT `ck_xe_3` CHECK (`nguong_thanh_ly` > 0 and `nguong_thanh_ly` <= 100),
  CONSTRAINT `ck_xe_4` CHECK (`nam_san_xuat` is null or `nam_san_xuat` between 1900 and 2200)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `yeu_cau_bao_duong` (
  `ma` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `hang_muc_khac` varchar(150) NOT NULL DEFAULT '',
  `ma_xe` bigint(20) unsigned NOT NULL,
  `ma_hang_muc` bigint(20) unsigned NOT NULL,
  `ma_ap_dung` bigint(20) unsigned DEFAULT NULL,
  `ma_nguoi_tao` bigint(20) unsigned NOT NULL,
  `ma_nguoi_duyet` bigint(20) unsigned DEFAULT NULL,
  `mo_ta` text NOT NULL,
  `muc_do` enum('BINH_THUONG','KHAN_CAP','MAT_AN_TOAN') NOT NULL DEFAULT 'BINH_THUONG',
  `anh` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`anh`)),
  `trang_thai` enum('CHO_DUYET','CAN_BO_SUNG','TU_CHOI','DA_DUYET','DA_DAT_LICH','DANG_THUC_HIEN','HOAN_TAT','DA_HUY') NOT NULL DEFAULT 'CHO_DUYET',
  `phien_ban` int(10) unsigned NOT NULL DEFAULT 1,
  `khoa_dang_mo` bigint(20) unsigned GENERATED ALWAYS AS (case when `trang_thai` in ('CHO_DUYET','CAN_BO_SUNG','DA_DUYET','DA_DAT_LICH','DANG_THUC_HIEN') then `ma_hang_muc` else NULL end) STORED,
  `tao_luc` datetime(6) NOT NULL DEFAULT current_timestamp(6),
  PRIMARY KEY (`ma`),
  UNIQUE KEY `uq_yeu_cau_bao_duong_1` (`ma`,`ma_xe`),
  UNIQUE KEY `uq_yeu_cau_bao_duong_2` (`ma_xe`,`khoa_dang_mo`,`hang_muc_khac`),
  KEY `fk_yeu_cau_bao_duong_2` (`ma_hang_muc`),
  KEY `fk_yeu_cau_bao_duong_3` (`ma_ap_dung`,`ma_xe`),
  KEY `fk_yeu_cau_bao_duong_4` (`ma_nguoi_tao`),
  KEY `fk_yeu_cau_bao_duong_5` (`ma_nguoi_duyet`),
  KEY `ix_yeu_cau_bao_duong_1` (`trang_thai`,`tao_luc`),
  CONSTRAINT `fk_yeu_cau_bao_duong_1` FOREIGN KEY (`ma_xe`) REFERENCES `xe` (`ma`),
  CONSTRAINT `fk_yeu_cau_bao_duong_2` FOREIGN KEY (`ma_hang_muc`) REFERENCES `hang_muc_bao_duong` (`ma`),
  CONSTRAINT `fk_yeu_cau_bao_duong_3` FOREIGN KEY (`ma_ap_dung`, `ma_xe`) REFERENCES `ap_dung_bao_duong` (`ma`, `ma_xe`),
  CONSTRAINT `fk_yeu_cau_bao_duong_4` FOREIGN KEY (`ma_nguoi_tao`) REFERENCES `tai_khoan` (`ma`),
  CONSTRAINT `fk_yeu_cau_bao_duong_5` FOREIGN KEY (`ma_nguoi_duyet`) REFERENCES `tai_khoan` (`ma`),
  CONSTRAINT `ck_yeu_cau_bao_duong_1` CHECK (`phien_ban` > 0)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!50001 DROP VIEW IF EXISTS `v_chi_phi_da_doi_soat`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `v_chi_phi_da_doi_soat` AS select `c`.`ma` AS `ma`,`c`.`ma_xe` AS `ma_xe`,`c`.`ma_loai` AS `ma_loai`,`c`.`ma_lenh` AS `ma_lenh`,`c`.`ma_lan_nap` AS `ma_lan_nap`,`c`.`ma_chung_tu` AS `ma_chung_tu`,`c`.`ma_nguoi_ghi` AS `ma_nguoi_ghi`,`c`.`ma_nguoi_doi_soat` AS `ma_nguoi_doi_soat`,`c`.`ma_nguon` AS `ma_nguon`,`c`.`phat_sinh_luc` AS `phat_sinh_luc`,`c`.`so_tien` AS `so_tien`,`c`.`doi_soat` AS `doi_soat`,`c`.`dien_giai` AS `dien_giai`,`l`.`ky_hieu` AS `loai_chi_phi`,`x`.`bien_so` AS `bien_so`,`x`.`ma_nhom_xe` AS `ma_nhom_xe` from ((`chi_phi` `c` join `loai_chi_phi` `l` on(`l`.`ma` = `c`.`ma_loai`)) join `xe` `x` on(`x`.`ma` = `c`.`ma_xe`)) where `c`.`doi_soat` = 1 */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;
/*!50001 DROP VIEW IF EXISTS `v_giam_sat_xe`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `v_giam_sat_xe` AS with vitri as (select `b`.`ma` AS `ma`,`b`.`ma_thiet_bi` AS `ma_thiet_bi`,`b`.`ma_xe` AS `ma_xe`,`b`.`ma_ban_tin` AS `ma_ban_tin`,`b`.`do_luc` AS `do_luc`,`b`.`nhan_luc` AS `nhan_luc`,`b`.`odo` AS `odo`,`b`.`gio_van_hanh` AS `gio_van_hanh`,`b`.`vi_do` AS `vi_do`,`b`.`kinh_do` AS `kinh_do`,`b`.`cam_bien` AS `cam_bien`,`b`.`trang_thai` AS `trang_thai`,row_number() over ( partition by `b`.`ma_xe` order by `b`.`do_luc` desc,`b`.`ma` desc) AS `thu_tu` from `ban_tin_thiet_bi` `b` where `b`.`trang_thai` = 'DA_NHAN' and `b`.`vi_do` is not null)select `x`.`ma` AS `ma_xe`,`x`.`bien_so` AS `bien_so`,`x`.`trang_thai` AS `trang_thai`,`x`.`so_km_tich_luy` AS `so_km_tich_luy`,`x`.`gio_van_hanh` AS `gio_van_hanh`,`v`.`vi_do` AS `vi_do`,`v`.`kinh_do` AS `kinh_do`,`v`.`do_luc` AS `vi_tri_luc`,timestampdiff(SECOND,`v`.`do_luc`,utc_timestamp(6)) AS `tuoi_vi_tri_giay`,(select max(`t`.`lan_nhan_cuoi`) from `thiet_bi` `t` where `t`.`ma_xe` = `x`.`ma` and `t`.`hoat_dong` = 1) AS `lan_nhan_cuoi`,case when !exists(select 1 from `thiet_bi` `t` where `t`.`ma_xe` = `x`.`ma` and `t`.`hoat_dong` = 1 limit 1) then 'CHUA_GAN_THIET_BI' when (select max(`t`.`lan_nhan_cuoi`) from `thiet_bi` `t` where `t`.`ma_xe` = `x`.`ma` and `t`.`hoat_dong` = 1) is null then 'CHUA_CO_DU_LIEU' when timestampdiff(SECOND,(select max(`t`.`lan_nhan_cuoi`) from `thiet_bi` `t` where `t`.`ma_xe` = `x`.`ma` and `t`.`hoat_dong` = 1),utc_timestamp(6)) > cast(json_unquote((select `cau_hinh_he_thong`.`gia_tri` from `cau_hinh_he_thong` where `cau_hinh_he_thong`.`khoa` = 'mat_ket_noi_giay')) as unsigned) then 'MAT_KET_NOI' else 'CO_KET_NOI' end AS `ket_noi` from (`xe` `x` left join `vitri` `v` on(`v`.`ma_xe` = `x`.`ma` and `v`.`thu_tu` = 1)) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;
/*!50001 DROP VIEW IF EXISTS `v_lich_bao_duong`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `v_lich_bao_duong` AS with moc as (select `a`.`ma` AS `ma_ap_dung`,`a`.`ma_xe` AS `ma_xe`,`a`.`ma_quy_tac` AS `ma_quy_tac`,`a`.`lan_chu_ky` AS `lan_chu_ky`,`q`.`ten` AS `ten`,`q`.`ma_hang_muc` AS `ma_hang_muc`,`x`.`bien_so` AS `bien_so`,`x`.`so_km_tich_luy` AS `so_km_tich_luy`,`x`.`gio_van_hanh` AS `gio_van_hanh`,if(`q`.`chu_ky_km` is null,NULL,`a`.`moc_km` + `q`.`chu_ky_km`) AS `den_km`,if(`q`.`chu_ky_gio` is null,NULL,`a`.`moc_gio` + `q`.`chu_ky_gio`) AS `den_gio`,if(`q`.`chu_ky_thang` is null,NULL,`a`.`moc_ngay` + interval `q`.`chu_ky_thang` month) AS `den_ngay`,`q`.`nhac_truoc_km` AS `nhac_truoc_km`,`q`.`nhac_truoc_gio` AS `nhac_truoc_gio`,`q`.`nhac_truoc_ngay` AS `nhac_truoc_ngay`,`q`.`chu_ky_km` is not null and `a`.`moc_km` is null or `q`.`chu_ky_gio` is not null and (`a`.`moc_gio` is null or `x`.`gio_van_hanh` is null) or `q`.`chu_ky_thang` is not null and `a`.`moc_ngay` is null AS `thieu_du_lieu` from ((`ap_dung_bao_duong` `a` join `quy_tac_bao_duong` `q` on(`q`.`ma` = `a`.`ma_quy_tac`)) join `xe` `x` on(`x`.`ma` = `a`.`ma_xe`)) where `a`.`hoat_dong` = 1 and `x`.`trang_thai` <> 'NGUNG_SU_DUNG')select `moc`.`ma_ap_dung` AS `ma_ap_dung`,`moc`.`ma_xe` AS `ma_xe`,`moc`.`ma_quy_tac` AS `ma_quy_tac`,`moc`.`lan_chu_ky` AS `lan_chu_ky`,`moc`.`ten` AS `ten`,`moc`.`ma_hang_muc` AS `ma_hang_muc`,`moc`.`bien_so` AS `bien_so`,`moc`.`so_km_tich_luy` AS `so_km_tich_luy`,`moc`.`gio_van_hanh` AS `gio_van_hanh`,`moc`.`den_km` AS `den_km`,`moc`.`den_gio` AS `den_gio`,`moc`.`den_ngay` AS `den_ngay`,`moc`.`nhac_truoc_km` AS `nhac_truoc_km`,`moc`.`nhac_truoc_gio` AS `nhac_truoc_gio`,`moc`.`nhac_truoc_ngay` AS `nhac_truoc_ngay`,`moc`.`thieu_du_lieu` AS `thieu_du_lieu`,case when `moc`.`so_km_tich_luy` > `moc`.`den_km` or `moc`.`gio_van_hanh` > `moc`.`den_gio` or utc_date() > `moc`.`den_ngay` then 'QUA_HAN' when `moc`.`so_km_tich_luy` >= `moc`.`den_km` or `moc`.`gio_van_hanh` >= `moc`.`den_gio` or utc_date() >= `moc`.`den_ngay` then 'DEN_HAN' when `moc`.`so_km_tich_luy` >= `moc`.`den_km` - `moc`.`nhac_truoc_km` or `moc`.`gio_van_hanh` >= `moc`.`den_gio` - `moc`.`nhac_truoc_gio` or utc_date() >= `moc`.`den_ngay` - interval `moc`.`nhac_truoc_ngay` day then 'GAN_HAN' when `moc`.`thieu_du_lieu` then 'THIEU_DU_LIEU' else 'CHUA_DEN_HAN' end AS `muc_canh_bao` from `moc` */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;
/*!50001 DROP VIEW IF EXISTS `v_tieu_hao_nhien_lieu`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `v_tieu_hao_nhien_lieu` AS with moc as (select `nap_nhien_lieu`.`ma_xe` AS `ma_xe`,`nap_nhien_lieu`.`ma` AS `ma_moc_dau`,`nap_nhien_lieu`.`nap_luc` AS `tu_luc`,`nap_nhien_lieu`.`so_km_tich_luy` AS `km_dau`,lead(`nap_nhien_lieu`.`ma`,1) over ( partition by `nap_nhien_lieu`.`ma_xe` order by `nap_nhien_lieu`.`nap_luc`,`nap_nhien_lieu`.`ma`) AS `ma_moc_cuoi`,lead(`nap_nhien_lieu`.`nap_luc`,1) over ( partition by `nap_nhien_lieu`.`ma_xe` order by `nap_nhien_lieu`.`nap_luc`,`nap_nhien_lieu`.`ma`) AS `den_luc`,lead(`nap_nhien_lieu`.`so_km_tich_luy`,1) over ( partition by `nap_nhien_lieu`.`ma_xe` order by `nap_nhien_lieu`.`nap_luc`,`nap_nhien_lieu`.`ma`) AS `km_cuoi` from `nap_nhien_lieu` where `nap_nhien_lieu`.`day_binh` = 1)select `m`.`ma_xe` AS `ma_xe`,`m`.`ma_moc_dau` AS `ma_moc_dau`,`m`.`ma_moc_cuoi` AS `ma_moc_cuoi`,`m`.`tu_luc` AS `tu_luc`,`m`.`den_luc` AS `den_luc`,`m`.`km_dau` AS `km_dau`,`m`.`km_cuoi` AS `km_cuoi`,`m`.`km_cuoi` - `m`.`km_dau` AS `quang_duong`,(select sum(`n`.`so_lit`) from `nap_nhien_lieu` `n` where `n`.`ma_xe` = `m`.`ma_xe` and `n`.`nap_luc` > `m`.`tu_luc` and `n`.`nap_luc` <= `m`.`den_luc`) AS `tong_lit`,case when `m`.`km_cuoi` > `m`.`km_dau` then round(100 * (select sum(`n`.`so_lit`) from `nap_nhien_lieu` `n` where `n`.`ma_xe` = `m`.`ma_xe` and `n`.`nap_luc` > `m`.`tu_luc` and `n`.`nap_luc` <= `m`.`den_luc`) / (`m`.`km_cuoi` - `m`.`km_dau`),3) else NULL end AS `lit_tren_100_km`,case when `m`.`ma_moc_cuoi` is null then 'CHUA_DU_HAI_MOC' when `m`.`km_cuoi` <= `m`.`km_dau` then 'SO_KM_KHONG_HOP_LE' else 'DU_DU_LIEU' end AS `danh_gia` from `moc` `m` */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;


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
