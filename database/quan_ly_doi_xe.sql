-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Nov 27, 2026 at 06:49 AM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `quan_ly_doi_xe`
--

-- --------------------------------------------------------

--
-- Table structure for table `ap_dung_bao_duong`
--

CREATE TABLE `ap_dung_bao_duong` (
  `ma` bigint(20) UNSIGNED NOT NULL,
  `ma_xe` bigint(20) UNSIGNED NOT NULL,
  `ma_quy_tac` bigint(20) UNSIGNED NOT NULL,
  `moc_km` decimal(14,3) DEFAULT NULL,
  `moc_ngay` date DEFAULT NULL,
  `moc_gio` decimal(14,3) DEFAULT NULL,
  `lan_chu_ky` int(10) UNSIGNED NOT NULL DEFAULT 1,
  `hoat_dong` tinyint(1) NOT NULL DEFAULT 1
) ;

--
-- Dumping data for table `ap_dung_bao_duong`
--

INSERT INTO `ap_dung_bao_duong` (`ma`, `ma_xe`, `ma_quy_tac`, `moc_km`, `moc_ngay`, `moc_gio`, `lan_chu_ky`, `hoat_dong`) VALUES
(1, 1, 1, 40000.000, '2026-08-10', 500.000, 1, 1),
(2, 2, 1, 30000.000, '2026-08-10', 500.000, 1, 1),
(3, 3, 1, 60000.000, '2026-08-10', 500.000, 1, 1),
(4, 4, 1, 10000.000, '2026-08-10', 500.000, 1, 1),
(5, 5, 1, 20000.000, '2026-09-17', 0.000, 1, 1),
(6, 6, 1, 30000.000, '2026-09-17', 0.000, 1, 1),
(7, 7, 1, 10000.000, '2026-09-17', 0.000, 1, 1),
(8, 8, 1, 10000.000, '2026-09-17', 0.000, 1, 1);

-- --------------------------------------------------------

--
-- Table structure for table `ban_tin_thiet_bi`
--

CREATE TABLE `ban_tin_thiet_bi` (
  `ma` bigint(20) UNSIGNED NOT NULL,
  `ma_thiet_bi` bigint(20) UNSIGNED NOT NULL,
  `ma_xe` bigint(20) UNSIGNED NOT NULL,
  `ma_ban_tin` varchar(100) NOT NULL,
  `do_luc` datetime(6) NOT NULL,
  `nhan_luc` datetime(6) NOT NULL DEFAULT current_timestamp(6),
  `odo` decimal(14,3) DEFAULT NULL,
  `gio_van_hanh` decimal(14,3) DEFAULT NULL,
  `vi_do` decimal(10,7) DEFAULT NULL,
  `kinh_do` decimal(10,7) DEFAULT NULL,
  `cam_bien` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`cam_bien`)),
  `trang_thai` enum('MOI','DA_NHAN','CU','SAI_SO_DO') NOT NULL DEFAULT 'MOI'
) ;

-- --------------------------------------------------------

--
-- Table structure for table `canh_bao`
--

CREATE TABLE `canh_bao` (
  `ma` bigint(20) UNSIGNED NOT NULL,
  `ma_xe` bigint(20) UNSIGNED NOT NULL,
  `ma_ap_dung` bigint(20) UNSIGNED DEFAULT NULL,
  `loai` enum('BAO_DUONG','NHIEN_LIEU','MAT_KET_NOI','GIAY_TO','SU_CO') NOT NULL,
  `muc_do` enum('THONG_TIN','GAN_HAN','DEN_HAN','QUA_HAN','NGHIEM_TRONG') NOT NULL,
  `khoa_chong_trung` varchar(180) NOT NULL,
  `noi_dung` varchar(1000) NOT NULL,
  `da_dong` tinyint(1) NOT NULL DEFAULT 0,
  `tao_luc` datetime(6) NOT NULL DEFAULT current_timestamp(6),
  `cap_nhat_luc` datetime(6) NOT NULL DEFAULT current_timestamp(6) ON UPDATE current_timestamp(6)
) ;

-- --------------------------------------------------------

--
-- Table structure for table `cau_hinh_he_thong`
--

CREATE TABLE `cau_hinh_he_thong` (
  `khoa` varchar(100) NOT NULL,
  `gia_tri` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`gia_tri`)),
  `mo_ta` varchar(500) DEFAULT NULL,
  `ma_nguoi_sua` bigint(20) UNSIGNED DEFAULT NULL,
  `cap_nhat_luc` datetime(6) NOT NULL DEFAULT current_timestamp(6) ON UPDATE current_timestamp(6)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `cau_hinh_he_thong`
--

INSERT INTO `cau_hinh_he_thong` (`khoa`, `gia_tri`, `mo_ta`, `ma_nguoi_sua`, `cap_nhat_luc`) VALUES
('luu_vi_tri_ngay', '365', 'Mục tiêu thời hạn lưu, cần tác vụ lưu trữ/xóa theo chính sách thực tế', NULL, '2026-11-09 20:34:44.489389'),
('mat_ket_noi_giay', '120', 'Ngưỡng đánh dấu mất kết nối tính từ lần nhận bản tin; backend sử dụng', 20, '2026-11-25 12:02:57.718090'),
('mui_gio_luu', '\"UTC\"', 'Lưu UTC; giao diện tự chuyển múi giờ', NULL, '2026-11-09 20:34:44.489389'),
('so_lan_thu_gui_toi_da', '5', 'Tối đa 5 lần gửi cho một thông báo qua từng kênh', NULL, '2026-11-09 20:34:44.489389');

-- --------------------------------------------------------

--
-- Table structure for table `chi_phi`
--

CREATE TABLE `chi_phi` (
  `ma` bigint(20) UNSIGNED NOT NULL,
  `ma_xe` bigint(20) UNSIGNED NOT NULL,
  `ma_loai` bigint(20) UNSIGNED NOT NULL,
  `ma_lenh` bigint(20) UNSIGNED DEFAULT NULL,
  `ma_lan_nap` bigint(20) UNSIGNED DEFAULT NULL,
  `ma_chung_tu` bigint(20) UNSIGNED DEFAULT NULL,
  `ma_nguoi_ghi` bigint(20) UNSIGNED NOT NULL,
  `ma_nguoi_doi_soat` bigint(20) UNSIGNED DEFAULT NULL,
  `ma_nguon` varchar(100) NOT NULL,
  `phat_sinh_luc` datetime(6) NOT NULL,
  `so_tien` decimal(16,2) NOT NULL,
  `doi_soat` tinyint(1) NOT NULL DEFAULT 0,
  `dien_giai` varchar(500) DEFAULT NULL
) ;

--
-- Dumping data for table `chi_phi`
--

INSERT INTO `chi_phi` (`ma`, `ma_xe`, `ma_loai`, `ma_lenh`, `ma_lan_nap`, `ma_chung_tu`, `ma_nguoi_ghi`, `ma_nguoi_doi_soat`, `ma_nguon`, `phat_sinh_luc`, `so_tien`, `doi_soat`, `dien_giai`) VALUES
(1, 1, 1, NULL, 1, NULL, 1, 1, 'FUEL-DEMO-FUEL-0-0', '2026-10-26 03:56:44.000000', 1150000.00, 1, 'Nhiên liệu mẫu'),
(2, 1, 1, NULL, 2, NULL, 1, 1, 'FUEL-DEMO-FUEL-0-1', '2026-11-09 03:56:44.000000', 1380000.00, 1, 'Nhiên liệu mẫu'),
(3, 2, 1, NULL, 3, NULL, 1, 1, 'FUEL-DEMO-FUEL-1-0', '2026-10-26 03:56:44.000000', 1150000.00, 1, 'Nhiên liệu mẫu'),
(4, 2, 1, NULL, 4, NULL, 1, 1, 'FUEL-DEMO-FUEL-1-1', '2026-11-09 03:56:44.000000', 1380000.00, 1, 'Nhiên liệu mẫu'),
(5, 3, 1, NULL, 5, NULL, 1, 1, 'FUEL-DEMO-FUEL-2-0', '2026-10-26 03:56:44.000000', 1150000.00, 1, 'Nhiên liệu mẫu'),
(6, 3, 1, NULL, 6, NULL, 1, 1, 'FUEL-DEMO-FUEL-2-1', '2026-11-09 03:56:44.000000', 1380000.00, 1, 'Nhiên liệu mẫu'),
(7, 4, 1, NULL, 7, NULL, 1, 1, 'FUEL-DEMO-FUEL-3-0', '2026-10-26 03:56:44.000000', 1150000.00, 1, 'Nhiên liệu mẫu'),
(8, 4, 1, NULL, 8, NULL, 1, 1, 'FUEL-DEMO-FUEL-3-1', '2026-11-09 03:56:44.000000', 1380000.00, 1, 'Nhiên liệu mẫu');

--
-- Triggers `chi_phi`
--
DELIMITER $$
CREATE TRIGGER `tg_chi_phi_da_doi_soat` BEFORE UPDATE ON `chi_phi` FOR EACH ROW BEGIN
 IF OLD.doi_soat=TRUE AND (NOT(NEW.so_tien <=> OLD.so_tien) OR NOT(NEW.ma_xe <=> OLD.ma_xe)
 OR NOT(NEW.ma_lan_nap <=> OLD.ma_lan_nap) OR NOT(NEW.ma_nguon <=> OLD.ma_nguon)
 OR NOT(NEW.ma_loai <=> OLD.ma_loai) OR NEW.doi_soat=FALSE) THEN
 SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Khong sua nguon/tien cua chi phi da doi soat'; END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `chi_tiet_bao_duong`
--

CREATE TABLE `chi_tiet_bao_duong` (
  `ma` bigint(20) UNSIGNED NOT NULL,
  `ma_lenh` bigint(20) UNSIGNED NOT NULL,
  `loai` enum('NHAN_CONG','PHU_TUNG','DICH_VU') NOT NULL,
  `noi_dung` varchar(255) NOT NULL,
  `so_luong` decimal(12,3) NOT NULL,
  `don_gia` decimal(16,2) NOT NULL,
  `thanh_tien` decimal(20,2) GENERATED ALWAYS AS (round(`so_luong` * `don_gia`,2)) STORED
) ;

-- --------------------------------------------------------

--
-- Table structure for table `chung_tu`
--

CREATE TABLE `chung_tu` (
  `ma` bigint(20) UNSIGNED NOT NULL,
  `ma_xe` bigint(20) UNSIGNED NOT NULL,
  `ma_lenh` bigint(20) UNSIGNED DEFAULT NULL,
  `ma_lan_nap` bigint(20) UNSIGNED DEFAULT NULL,
  `ma_nguoi_luu` bigint(20) UNSIGNED NOT NULL,
  `loai` enum('HOA_DON','BIEN_BAN','BAO_GIA','KHAC') NOT NULL,
  `ben_phat_hanh` varchar(150) NOT NULL,
  `so_chung_tu` varchar(100) NOT NULL,
  `ngay_lap` date NOT NULL,
  `tong_tien` decimal(16,2) DEFAULT NULL,
  `duong_dan_tep` varchar(500) NOT NULL,
  `doi_soat` tinyint(1) NOT NULL DEFAULT 0
) ;

-- --------------------------------------------------------

--
-- Table structure for table `dieu_chinh_cong_to`
--

CREATE TABLE `dieu_chinh_cong_to` (
  `ma` bigint(20) UNSIGNED NOT NULL,
  `ma_xe` bigint(20) UNSIGNED NOT NULL,
  `ma_nguoi_duyet` bigint(20) UNSIGNED NOT NULL,
  `dieu_chinh_luc` datetime(6) NOT NULL,
  `odo_cu` decimal(14,3) NOT NULL,
  `odo_moi` decimal(14,3) NOT NULL,
  `bu_km_moi` decimal(15,3) NOT NULL,
  `ly_do` varchar(500) NOT NULL
) ;

-- --------------------------------------------------------

--
-- Table structure for table `dieu_kien_giay_phep`
--

CREATE TABLE `dieu_kien_giay_phep` (
  `ma_loai_xe` bigint(20) UNSIGNED NOT NULL,
  `hang_duoc_phep` varchar(15) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `dieu_kien_giay_phep`
--

INSERT INTO `dieu_kien_giay_phep` (`ma_loai_xe`, `hang_duoc_phep`) VALUES
(1, 'C'),
(2, 'C');

-- --------------------------------------------------------

--
-- Table structure for table `dong_bo_ke_toan`
--

CREATE TABLE `dong_bo_ke_toan` (
  `ma` bigint(20) UNSIGNED NOT NULL,
  `ma_chi_phi` bigint(20) UNSIGNED NOT NULL,
  `he_thong` varchar(60) NOT NULL,
  `ma_giao_dich` varchar(100) NOT NULL,
  `trang_thai` enum('CHO_GUI','THANH_CONG','THAT_BAI') NOT NULL DEFAULT 'CHO_GUI',
  `so_lan_gui` smallint(5) UNSIGNED NOT NULL DEFAULT 0,
  `phan_hoi` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`phan_hoi`)),
  `loi` varchar(1000) DEFAULT NULL,
  `cap_nhat_luc` datetime(6) NOT NULL DEFAULT current_timestamp(6) ON UPDATE current_timestamp(6)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Triggers `dong_bo_ke_toan`
--
DELIMITER $$
CREATE TRIGGER `tg_dong_bo_da_doi_soat` BEFORE INSERT ON `dong_bo_ke_toan` FOR EACH ROW BEGIN
 IF NOT EXISTS(SELECT 1 FROM chi_phi WHERE ma=NEW.ma_chi_phi AND doi_soat=TRUE) THEN
 SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Chi dong bo chi phi da doi soat'; END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `gara`
--

CREATE TABLE `gara` (
  `ma` bigint(20) UNSIGNED NOT NULL,
  `ten` varchar(150) NOT NULL,
  `dia_chi` varchar(255) DEFAULT NULL,
  `dien_thoai` varchar(30) DEFAULT NULL,
  `thu_dien_tu` varchar(150) DEFAULT NULL,
  `hoat_dong` tinyint(1) NOT NULL DEFAULT 1
) ;

--
-- Dumping data for table `gara`
--

INSERT INTO `gara` (`ma`, `ten`, `dia_chi`, `dien_thoai`, `thu_dien_tu`, `hoat_dong`) VALUES
(1, 'Gara An Phát', 'TP. Hồ Chí Minh', '0901234567', NULL, 1);

-- --------------------------------------------------------

--
-- Table structure for table `giay_phep_lai_xe`
--

CREATE TABLE `giay_phep_lai_xe` (
  `ma` bigint(20) UNSIGNED NOT NULL,
  `ma_tai_xe` bigint(20) UNSIGNED NOT NULL,
  `so_giay_phep` varchar(40) NOT NULL,
  `hang` varchar(15) NOT NULL,
  `ngay_cap` date NOT NULL,
  `ngay_het_han` date NOT NULL
) ;

--
-- Dumping data for table `giay_phep_lai_xe`
--

INSERT INTO `giay_phep_lai_xe` (`ma`, `ma_tai_xe`, `so_giay_phep`, `hang`, `ngay_cap`, `ngay_het_han`) VALUES
(1, 1, 'GPLX-DEMO-0', 'C', '2025-11-10', '2031-11-10'),
(2, 2, 'GPLX-DEMO-1', 'C', '2025-11-10', '2031-11-10'),
(3, 3, 'GPLX-DEMO-2', 'C', '2025-11-10', '2031-11-10'),
(4, 4, 'GPLX-UI-4', 'C', '2025-11-17', '2030-11-17'),
(5, 5, 'GPLX-UI-5', 'C', '2025-11-17', '2030-11-17'),
(6, 6, 'GPLX-UI-6', 'C', '2025-11-17', '2030-11-17'),
(7, 11, 'GPLX-UI-11', 'C', '2025-11-17', '2030-11-17'),
(8, 12, 'GPLX-UI-12', 'C', '2025-11-17', '2030-11-17'),
(9, 13, 'GPLX-UI-13', 'C', '2025-11-17', '2030-11-17'),
(10, 14, 'GPLX-UI-14', 'C', '2025-11-17', '2030-11-17');

-- --------------------------------------------------------

--
-- Table structure for table `giay_to_xe`
--

CREATE TABLE `giay_to_xe` (
  `ma` bigint(20) UNSIGNED NOT NULL,
  `ma_xe` bigint(20) UNSIGNED NOT NULL,
  `loai` enum('DANG_KIEM','BAO_HIEM','DANG_KY','KHAC') NOT NULL,
  `so_giay_to` varchar(80) NOT NULL,
  `ngay_cap` date NOT NULL,
  `ngay_het_han` date DEFAULT NULL,
  `duong_dan_tep` varchar(500) DEFAULT NULL
) ;

--
-- Dumping data for table `giay_to_xe`
--

INSERT INTO `giay_to_xe` (`ma`, `ma_xe`, `loai`, `so_giay_to`, `ngay_cap`, `ngay_het_han`, `duong_dan_tep`) VALUES
(1, 1, 'DANG_KIEM', 'DANG_KIEM-0', '2026-10-10', '2027-10-10', NULL),
(2, 1, 'BAO_HIEM', 'BAO_HIEM-0', '2026-10-10', '2027-10-10', NULL),
(3, 2, 'DANG_KIEM', 'DANG_KIEM-1', '2026-10-10', '2027-10-10', NULL),
(4, 2, 'BAO_HIEM', 'BAO_HIEM-1', '2026-10-10', '2027-10-10', NULL),
(5, 3, 'DANG_KIEM', 'DANG_KIEM-2', '2026-10-10', '2027-10-10', NULL),
(6, 3, 'BAO_HIEM', 'BAO_HIEM-2', '2026-10-10', '2027-10-10', NULL),
(7, 4, 'DANG_KIEM', 'DANG_KIEM-3', '2026-10-10', '2027-10-10', NULL),
(8, 4, 'BAO_HIEM', 'BAO_HIEM-3', '2026-10-10', '2027-10-10', NULL),
(9, 5, 'DANG_KIEM', 'UI-DANG_KIEM-51C45678', '2026-10-17', '2027-10-17', NULL),
(10, 5, 'BAO_HIEM', 'UI-BAO_HIEM-51C45678', '2026-10-17', '2027-10-17', NULL),
(11, 6, 'DANG_KIEM', 'UI-DANG_KIEM-51D13579', '2026-10-17', '2027-10-17', NULL),
(12, 6, 'BAO_HIEM', 'UI-BAO_HIEM-51D13579', '2026-10-17', '2027-10-17', NULL),
(13, 7, 'DANG_KIEM', 'UI-DANG_KIEM-50H97531', '2026-10-17', '2027-10-17', NULL),
(14, 7, 'BAO_HIEM', 'UI-BAO_HIEM-50H97531', '2026-10-17', '2027-10-17', NULL),
(15, 8, 'DANG_KIEM', 'UI-DANG_KIEM-51D86420', '2026-10-17', '2027-10-17', NULL),
(16, 8, 'BAO_HIEM', 'UI-BAO_HIEM-51D86420', '2026-10-17', '2027-10-17', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `gia_tri_xe`
--

CREATE TABLE `gia_tri_xe` (
  `ma` bigint(20) UNSIGNED NOT NULL,
  `ma_xe` bigint(20) UNSIGNED NOT NULL,
  `ma_nguoi_ghi` bigint(20) UNSIGNED NOT NULL,
  `ngay_dinh_gia` date NOT NULL,
  `gia_tri_con_lai` decimal(18,2) NOT NULL
) ;

-- --------------------------------------------------------

--
-- Table structure for table `hang_muc_bao_duong`
--

CREATE TABLE `hang_muc_bao_duong` (
  `ma` bigint(20) UNSIGNED NOT NULL,
  `ten` varchar(150) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `hang_muc_bao_duong`
--

INSERT INTO `hang_muc_bao_duong` (`ma`, `ten`) VALUES
(4, 'Khác'),
(2, 'Kiểm tra hệ thống phanh'),
(3, 'Kiểm tra lốp xe'),
(1, 'Thay dầu động cơ');

-- --------------------------------------------------------

--
-- Table structure for table `hang_muc_hoan_tat`
--

CREATE TABLE `hang_muc_hoan_tat` (
  `ma_lenh` bigint(20) UNSIGNED NOT NULL,
  `ma_ap_dung` bigint(20) UNSIGNED NOT NULL,
  `ma_xe` bigint(20) UNSIGNED NOT NULL,
  `moc_km` decimal(14,3) DEFAULT NULL,
  `moc_ngay` date NOT NULL,
  `moc_gio` decimal(14,3) DEFAULT NULL
) ;

-- --------------------------------------------------------

--
-- Table structure for table `kiem_tra_xe`
--

CREATE TABLE `kiem_tra_xe` (
  `ma` bigint(20) UNSIGNED NOT NULL,
  `ma_xe` bigint(20) UNSIGNED NOT NULL,
  `ma_phan_cong` bigint(20) UNSIGNED DEFAULT NULL,
  `ma_nguoi_bao` bigint(20) UNSIGNED NOT NULL,
  `loai` enum('TRUOC_CHUYEN','SAU_CHUYEN','SU_CO') NOT NULL,
  `thoi_diem` datetime(6) NOT NULL,
  `mat_an_toan` tinyint(1) NOT NULL DEFAULT 0,
  `mo_ta` text NOT NULL,
  `anh` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`anh`)),
  `vi_do` decimal(10,7) DEFAULT NULL,
  `kinh_do` decimal(10,7) DEFAULT NULL,
  `da_xu_ly` tinyint(1) NOT NULL DEFAULT 0,
  `ma_nguoi_xu_ly` bigint(20) UNSIGNED DEFAULT NULL,
  `xu_ly_luc` datetime(6) DEFAULT NULL
) ;

-- --------------------------------------------------------

--
-- Table structure for table `lan_gui_thong_bao`
--

CREATE TABLE `lan_gui_thong_bao` (
  `ma` bigint(20) UNSIGNED NOT NULL,
  `ma_thong_bao` bigint(20) UNSIGNED NOT NULL,
  `kenh` enum('EMAIL','SMS','PUSH') NOT NULL,
  `lan_thu` smallint(5) UNSIGNED NOT NULL,
  `trang_thai` enum('CHO_GUI','THANH_CONG','THAT_BAI') NOT NULL DEFAULT 'CHO_GUI',
  `ma_nha_cung_cap` varchar(150) DEFAULT NULL,
  `loi` varchar(1000) DEFAULT NULL,
  `gui_luc` datetime(6) DEFAULT NULL,
  `thu_lai_luc` datetime(6) DEFAULT NULL
) ;

-- --------------------------------------------------------

--
-- Table structure for table `lenh_bao_duong`
--

CREATE TABLE `lenh_bao_duong` (
  `ma` bigint(20) UNSIGNED NOT NULL,
  `ma_yeu_cau` bigint(20) UNSIGNED NOT NULL,
  `ma_xe` bigint(20) UNSIGNED NOT NULL,
  `ma_gara` bigint(20) UNSIGNED NOT NULL,
  `ma_lich_hen` bigint(20) UNSIGNED NOT NULL,
  `ma_nguoi_tiep_nhan` bigint(20) UNSIGNED NOT NULL,
  `trang_thai` enum('DANG_THUC_HIEN','CHO_BAN_GIAO','HOAN_TAT') NOT NULL DEFAULT 'DANG_THUC_HIEN',
  `tiep_nhan_luc` datetime(6) NOT NULL,
  `hoan_thanh_luc` datetime(6) DEFAULT NULL,
  `ban_giao_luc` datetime(6) DEFAULT NULL,
  `ma_nguoi_xac_nhan` bigint(20) UNSIGNED DEFAULT NULL,
  `an_toan` tinyint(1) NOT NULL DEFAULT 0,
  `ket_qua` text DEFAULT NULL
) ;

-- --------------------------------------------------------

--
-- Table structure for table `lich_hen_gara`
--

CREATE TABLE `lich_hen_gara` (
  `ma` bigint(20) UNSIGNED NOT NULL,
  `ma_yeu_cau` bigint(20) UNSIGNED NOT NULL,
  `ma_xe` bigint(20) UNSIGNED NOT NULL,
  `ma_gara` bigint(20) UNSIGNED NOT NULL,
  `ma_nguoi_chot` bigint(20) UNSIGNED NOT NULL,
  `ma_nguoi_xac_nhan` bigint(20) UNSIGNED DEFAULT NULL,
  `bat_dau` datetime(6) NOT NULL,
  `ket_thuc` datetime(6) NOT NULL,
  `trang_thai` enum('DE_XUAT','DA_XAC_NHAN','DA_HUY','HOAN_TAT') NOT NULL DEFAULT 'DE_XUAT',
  `nguon_xac_nhan` enum('CONG_GARA','THU_CONG') NOT NULL,
  `xac_nhan_luc` datetime(6) DEFAULT NULL,
  `ghi_chu` varchar(500) DEFAULT NULL,
  `khoa_hieu_luc` bigint(20) UNSIGNED GENERATED ALWAYS AS (case when `trang_thai` = 'DA_XAC_NHAN' then `ma_yeu_cau` else NULL end) STORED
) ;

-- --------------------------------------------------------

--
-- Table structure for table `lich_su_phe_duyet`
--

CREATE TABLE `lich_su_phe_duyet` (
  `ma` bigint(20) UNSIGNED NOT NULL,
  `ma_yeu_cau` bigint(20) UNSIGNED NOT NULL,
  `ma_nguoi_duyet` bigint(20) UNSIGNED NOT NULL,
  `quyet_dinh` enum('DA_DUYET','TU_CHOI','CAN_BO_SUNG') NOT NULL,
  `ly_do` varchar(1000) NOT NULL,
  `phien_ban` int(10) UNSIGNED NOT NULL,
  `thuc_hien_luc` datetime(6) NOT NULL DEFAULT current_timestamp(6)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `loai_chi_phi`
--

CREATE TABLE `loai_chi_phi` (
  `ma` bigint(20) UNSIGNED NOT NULL,
  `ky_hieu` varchar(40) NOT NULL,
  `ten` varchar(100) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `loai_chi_phi`
--

INSERT INTO `loai_chi_phi` (`ma`, `ky_hieu`, `ten`) VALUES
(1, 'NHIEN_LIEU', 'Nhiên liệu'),
(2, 'SUA_CHUA', 'Sửa chữa'),
(3, 'BAO_DUONG', 'Bảo dưỡng'),
(4, 'CAU_DUONG', 'Cầu đường'),
(5, 'BAO_HIEM', 'Bảo hiểm'),
(6, 'KHAU_HAO', 'Khấu hao'),
(7, 'KHAC', 'Chi phí khác');

-- --------------------------------------------------------

--
-- Table structure for table `loai_xe`
--

CREATE TABLE `loai_xe` (
  `ma` bigint(20) UNSIGNED NOT NULL,
  `ten` varchar(100) NOT NULL,
  `dinh_muc_nhien_lieu` decimal(8,3) DEFAULT NULL,
  `nguong_vuot_dinh_muc` decimal(8,3) NOT NULL DEFAULT 20.000
) ;

--
-- Dumping data for table `loai_xe`
--

INSERT INTO `loai_xe` (`ma`, `ten`, `dinh_muc_nhien_lieu`, `nguong_vuot_dinh_muc`) VALUES
(1, 'Xe tải', 12.000, 20.000),
(2, 'Xe bán tải', 9.000, 20.000);

-- --------------------------------------------------------

--
-- Table structure for table `nap_nhien_lieu`
--

CREATE TABLE `nap_nhien_lieu` (
  `ma` bigint(20) UNSIGNED NOT NULL,
  `ma_xe` bigint(20) UNSIGNED NOT NULL,
  `ma_nguoi_ghi` bigint(20) UNSIGNED NOT NULL,
  `ma_nguon` varchar(100) NOT NULL,
  `nap_luc` datetime(6) NOT NULL,
  `so_km_tich_luy` decimal(14,3) NOT NULL,
  `so_lit` decimal(12,3) NOT NULL,
  `so_tien` decimal(16,2) NOT NULL,
  `day_binh` tinyint(1) NOT NULL DEFAULT 0
) ;

--
-- Dumping data for table `nap_nhien_lieu`
--

INSERT INTO `nap_nhien_lieu` (`ma`, `ma_xe`, `ma_nguoi_ghi`, `ma_nguon`, `nap_luc`, `so_km_tich_luy`, `so_lit`, `so_tien`, `day_binh`) VALUES
(1, 1, 1, 'DEMO-FUEL-0-0', '2026-10-26 03:56:44.000000', 49300.000, 50.000, 1150000.00, 1),
(2, 1, 1, 'DEMO-FUEL-0-1', '2026-11-09 03:56:44.000000', 49800.000, 60.000, 1380000.00, 1),
(3, 2, 1, 'DEMO-FUEL-1-0', '2026-10-26 03:56:44.000000', 31500.000, 50.000, 1150000.00, 1),
(4, 2, 1, 'DEMO-FUEL-1-1', '2026-11-09 03:56:44.000000', 32000.000, 60.000, 1380000.00, 1),
(5, 3, 1, 'DEMO-FUEL-2-0', '2026-10-26 03:56:44.000000', 60700.000, 50.000, 1150000.00, 1),
(6, 3, 1, 'DEMO-FUEL-2-1', '2026-11-09 03:56:44.000000', 61200.000, 60.000, 1380000.00, 1),
(7, 4, 1, 'DEMO-FUEL-3-0', '2026-10-26 03:56:44.000000', 18000.000, 50.000, 1150000.00, 1),
(8, 4, 1, 'DEMO-FUEL-3-1', '2026-11-09 03:56:44.000000', 18500.000, 60.000, 1380000.00, 1);

-- --------------------------------------------------------

--
-- Table structure for table `nhat_ky_he_thong`
--

CREATE TABLE `nhat_ky_he_thong` (
  `ma` bigint(20) UNSIGNED NOT NULL,
  `ma_tai_khoan` bigint(20) UNSIGNED DEFAULT NULL,
  `hanh_dong` varchar(80) NOT NULL,
  `bang_du_lieu` varchar(80) NOT NULL,
  `ma_ban_ghi` bigint(20) UNSIGNED DEFAULT NULL,
  `noi_dung` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`noi_dung`)),
  `thuc_hien_luc` datetime(6) NOT NULL DEFAULT current_timestamp(6)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `nhat_ky_he_thong`
--

INSERT INTO `nhat_ky_he_thong` (`ma`, `ma_tai_khoan`, `hanh_dong`, `bang_du_lieu`, `ma_ban_ghi`, `noi_dung`, `thuc_hien_luc`) VALUES
(1, 1, 'CREATE_MAINTENANCE', 'yeu_cau_bao_duong', 2, NULL, '2026-11-17 01:03:53.452833'),
(2, 1, 'CREATE_MAINTENANCE', 'yeu_cau_bao_duong', 4, NULL, '2026-11-17 01:05:11.904174'),
(3, 1, 'CREATE_MAINTENANCE', 'yeu_cau_bao_duong', 5, NULL, '2026-11-17 01:07:02.584985'),
(4, 1, 'CREATE_MAINTENANCE', 'yeu_cau_bao_duong', 6, NULL, '2026-11-17 01:07:27.115420'),
(5, 1, 'CREATE_MAINTENANCE', 'yeu_cau_bao_duong', 7, NULL, '2026-11-17 01:11:41.106258'),
(6, 1, 'CREATE_MAINTENANCE', 'yeu_cau_bao_duong', 8, NULL, '2026-11-17 01:16:03.839394'),
(7, 1, 'CREATE_MAINTENANCE', 'yeu_cau_bao_duong', 9, NULL, '2026-11-17 01:20:47.235733'),
(8, 6, 'LOCK_DRIVER_ACCOUNT', 'tai_khoan', 12, NULL, '2026-11-17 01:29:22.631607'),
(9, 1, 'UNLOCK_DRIVER_ACCOUNT', 'tai_khoan', 12, NULL, '2026-11-17 01:29:22.930746'),
(10, 6, 'DELETE_DRIVER_ACCOUNT', 'tai_khoan', 12, NULL, '2026-11-17 01:29:23.299363'),
(11, 1, 'CREATE_MAINTENANCE', 'yeu_cau_bao_duong', 10, NULL, '2026-11-17 01:29:54.723244'),
(12, 1, 'LOCK_DRIVER_ACCOUNT', 'tai_khoan', 14, NULL, '2026-11-17 01:30:56.163375'),
(13, 1, 'UNLOCK_DRIVER_ACCOUNT', 'tai_khoan', 14, NULL, '2026-11-17 01:30:56.735263'),
(14, 1, 'DELETE_DRIVER_ACCOUNT', 'tai_khoan', 14, NULL, '2026-11-17 01:30:57.031965'),
(15, 1, 'CREATE_MAINTENANCE', 'yeu_cau_bao_duong', 15, NULL, '2026-11-17 01:40:02.401051'),
(16, 1, 'CREATE_MAINTENANCE', 'yeu_cau_bao_duong', 18, NULL, '2026-11-17 01:41:07.939645'),
(17, 1, 'CREATE_MAINTENANCE', 'yeu_cau_bao_duong', 21, NULL, '2026-11-17 01:50:00.279823'),
(18, 1, 'CREATE_ASSIGNMENT', 'phan_cong', 6, NULL, '2026-11-17 02:00:50.394594'),
(23, 8, 'CONFIRM_ASSIGNMENT', 'phan_cong', 6, NULL, '2026-11-17 02:07:11.752838'),
(30, 1, 'LOCK_DRIVER_ACCOUNT', 'tai_khoan', 2, NULL, '2026-11-17 07:29:49.770692'),
(42, 20, 'CREATE_SYSTEM_ACCOUNT', 'tai_khoan', 27, '{\"before\":null,\"old_role_ids\":[],\"after\":{\"name\":\"System API QA\",\"email\":\"qa_system_0a991a143cf9@test.local\",\"status\":\"HOAT_DONG\",\"garage_id\":null,\"driver_id\":null,\"role_ids\":[4]}}', '2026-11-25 12:00:28.408749'),
(43, 20, 'UPDATE_SYSTEM_ACCOUNT', 'tai_khoan', 27, '{\"before\":{\"ma\":27,\"ho_ten\":\"System API QA\",\"thu_dien_tu\":\"qa_system_0a991a143cf9@test.local\",\"trang_thai\":\"HOAT_DONG\",\"ma_gara\":null},\"old_role_ids\":[4],\"after\":{\"name\":\"System API QA\",\"email\":\"qa_system_0a991a143cf9@test.local\",\"status\":\"HOAT_DONG\",\"garage_id\":null,\"driver_id\":null,\"role_ids\":[5,4]}}', '2026-11-25 12:00:28.689812'),
(44, 20, 'UPDATE_SYSTEM_ACCOUNT', 'tai_khoan', 27, '{\"before\":{\"ma\":27,\"ho_ten\":\"System API QA\",\"thu_dien_tu\":\"qa_system_0a991a143cf9@test.local\",\"trang_thai\":\"HOAT_DONG\",\"ma_gara\":null},\"old_role_ids\":[4,5],\"after\":{\"name\":\"System API QA\",\"email\":\"qa_system_0a991a143cf9@test.local\",\"status\":\"HOAT_DONG\",\"garage_id\":null,\"driver_id\":null,\"role_ids\":[4]}}', '2026-11-25 12:00:28.747990'),
(45, 20, 'UPDATE_SYSTEM_ACCOUNT', 'tai_khoan', 27, '{\"before\":{\"ma\":27,\"ho_ten\":\"System API QA\",\"thu_dien_tu\":\"qa_system_0a991a143cf9@test.local\",\"trang_thai\":\"HOAT_DONG\",\"ma_gara\":null},\"old_role_ids\":[4],\"after\":{\"name\":\"System API QA\",\"email\":\"qa_system_0a991a143cf9@test.local\",\"status\":\"KHOA\",\"garage_id\":null,\"driver_id\":null,\"role_ids\":[4]}}', '2026-11-25 12:00:28.792393'),
(46, 20, 'UPDATE_SYSTEM_ACCOUNT', 'tai_khoan', 27, '{\"before\":{\"ma\":27,\"ho_ten\":\"System API QA\",\"thu_dien_tu\":\"qa_system_0a991a143cf9@test.local\",\"trang_thai\":\"KHOA\",\"ma_gara\":null},\"old_role_ids\":[4],\"after\":{\"name\":\"System API QA\",\"email\":\"qa_system_0a991a143cf9@test.local\",\"status\":\"HOAT_DONG\",\"garage_id\":null,\"driver_id\":null,\"role_ids\":[4]}}', '2026-11-25 12:00:28.955778'),
(47, 20, 'UPDATE_SYSTEM_ACCOUNT', 'tai_khoan', 27, '{\"before\":{\"ma\":27,\"ho_ten\":\"System API QA\",\"thu_dien_tu\":\"qa_system_0a991a143cf9@test.local\",\"trang_thai\":\"HOAT_DONG\",\"ma_gara\":null},\"old_role_ids\":[4],\"after\":{\"name\":\"System API QA\",\"email\":\"qa_system_0a991a143cf9@test.local\",\"status\":\"DA_XOA\",\"garage_id\":null,\"driver_id\":null,\"role_ids\":[4]}}', '2026-11-25 12:00:29.167692'),
(48, 20, 'CREATE_SYSTEM_ACCOUNT', 'tai_khoan', 28, '{\"before\":null,\"old_role_ids\":[],\"after\":{\"name\":\"System UI QA\",\"email\":\"qa_system_a559da207bd3@test.local\",\"status\":\"HOAT_DONG\",\"garage_id\":null,\"driver_id\":null,\"role_ids\":[4]}}', '2026-11-25 12:02:56.036317'),
(49, 20, 'UPDATE_SYSTEM_ACCOUNT', 'tai_khoan', 28, '{\"before\":{\"ma\":28,\"ho_ten\":\"System UI QA\",\"thu_dien_tu\":\"qa_system_a559da207bd3@test.local\",\"trang_thai\":\"HOAT_DONG\",\"ma_gara\":null},\"old_role_ids\":[4],\"after\":{\"name\":\"System UI QA\",\"email\":\"qa_system_a559da207bd3@test.local\",\"status\":\"HOAT_DONG\",\"garage_id\":null,\"driver_id\":null,\"role_ids\":[4,5]}}', '2026-11-25 12:02:56.205905'),
(50, 20, 'UPDATE_SYSTEM_SETTING', 'cau_hinh_he_thong', NULL, '{\"key\":\"mat_ket_noi_giay\",\"before\":120,\"after\":120}', '2026-11-25 12:02:57.719266'),
(51, 20, 'UPDATE_SYSTEM_ACCOUNT', 'tai_khoan', 28, '{\"before\":{\"ma\":28,\"ho_ten\":\"System UI QA\",\"thu_dien_tu\":\"qa_system_a559da207bd3@test.local\",\"trang_thai\":\"HOAT_DONG\",\"ma_gara\":null},\"old_role_ids\":[4,5],\"after\":{\"name\":\"System UI QA\",\"email\":\"qa_system_a559da207bd3@test.local\",\"status\":\"DA_XOA\",\"garage_id\":null,\"driver_id\":null,\"role_ids\":[4,5]}}', '2026-11-25 12:02:58.455641'),
(52, 20, 'CREATE_SYSTEM_ACCOUNT', 'tai_khoan', 29, '{\"before\":null,\"old_role_ids\":[],\"after\":{\"name\":\"System UI QA\",\"email\":\"qa_system_ca60cc696855@test.local\",\"status\":\"HOAT_DONG\",\"garage_id\":null,\"driver_id\":null,\"role_ids\":[4]}}', '2026-11-25 12:04:01.247903'),
(53, 20, 'UPDATE_SYSTEM_ACCOUNT', 'tai_khoan', 29, '{\"before\":{\"ma\":29,\"ho_ten\":\"System UI QA\",\"thu_dien_tu\":\"qa_system_ca60cc696855@test.local\",\"trang_thai\":\"HOAT_DONG\",\"ma_gara\":null},\"old_role_ids\":[4],\"after\":{\"name\":\"System UI QA\",\"email\":\"qa_system_ca60cc696855@test.local\",\"status\":\"HOAT_DONG\",\"garage_id\":null,\"driver_id\":null,\"role_ids\":[4,5]}}', '2026-11-25 12:04:01.496823'),
(54, 20, 'UPDATE_SYSTEM_SETTING', 'cau_hinh_he_thong', NULL, '{\"key\":\"mat_ket_noi_giay\",\"before\":120,\"after\":120}', '2026-11-25 12:04:03.829339'),
(55, 20, 'UPDATE_SYSTEM_ACCOUNT', 'tai_khoan', 29, '{\"before\":{\"ma\":29,\"ho_ten\":\"System UI QA\",\"thu_dien_tu\":\"qa_system_ca60cc696855@test.local\",\"trang_thai\":\"HOAT_DONG\",\"ma_gara\":null},\"old_role_ids\":[4,5],\"after\":{\"name\":\"System UI QA\",\"email\":\"qa_system_ca60cc696855@test.local\",\"status\":\"DA_XOA\",\"garage_id\":null,\"driver_id\":null,\"role_ids\":[4,5]}}', '2026-11-25 12:04:04.842587'),
(62, 6, 'CREATE_MANAGER_MEMBER', 'tai_khoan', 34, NULL, '2026-11-25 12:17:23.722597'),
(63, 6, 'REMOVE_MANAGER_MEMBER', 'thanh_vien_quan_ly', 34, NULL, '2026-11-25 12:17:24.083534'),
(64, 6, 'ADD_MANAGER_MEMBER', 'thanh_vien_quan_ly', 34, NULL, '2026-11-25 12:17:24.208824'),
(65, 6, 'REMOVE_MANAGER_MEMBER', 'thanh_vien_quan_ly', 34, NULL, '2026-11-25 12:17:24.296679'),
(83, 6, 'CREATE_MANAGER_MEMBER', 'tai_khoan', 41, NULL, '2026-11-25 12:18:42.735280'),
(84, 6, 'REMOVE_MANAGER_MEMBER', 'thanh_vien_quan_ly', 41, NULL, '2026-11-25 12:18:43.237594'),
(85, 6, 'ADD_MANAGER_MEMBER', 'thanh_vien_quan_ly', 41, NULL, '2026-11-25 12:18:43.545439'),
(86, 20, 'SPLIT_PRIMARY_ACCOUNTS', 'tai_khoan', 1, '{\"before\":[{\"ma\":1,\"ten_dang_nhap\":\"admin\",\"ho_ten\":\"Quản trị đội xe\",\"trang_thai\":\"HOAT_DONG\"},{\"ma\":6,\"ten_dang_nhap\":\"manager\",\"ho_ten\":\"Phạm Minh Tuấn\",\"trang_thai\":\"HOAT_DONG\"},{\"ma\":20,\"ten_dang_nhap\":\"sysadmin\",\"ho_ten\":\"Quản trị hệ thống\",\"trang_thai\":\"HOAT_DONG\"}],\"admin_id\":20,\"quanly_id\":1,\"retired_manager_id\":6,\"history\":\"Giữ nguyên mã tài khoản; lịch sử admin cũ thuộc quanly.\"}', '2026-11-25 12:24:30.969048'),
(93, 1, 'CREATE_MANAGER_MEMBER', 'tai_khoan', 47, NULL, '2026-11-25 12:25:55.492553'),
(94, 1, 'REMOVE_MANAGER_MEMBER', 'thanh_vien_quan_ly', 47, NULL, '2026-11-25 12:25:55.873387'),
(95, 1, 'ADD_MANAGER_MEMBER', 'thanh_vien_quan_ly', 47, NULL, '2026-11-25 12:25:55.993448'),
(96, 1, 'REMOVE_MANAGER_MEMBER', 'thanh_vien_quan_ly', 47, NULL, '2026-11-25 12:25:56.141879'),
(97, 20, 'CREATE_SYSTEM_ACCOUNT', 'tai_khoan', 48, '{\"before\":null,\"old_role_ids\":[],\"after\":{\"name\":\"System API QA\",\"email\":\"qa_system_cf0e8afcb088@test.local\",\"status\":\"HOAT_DONG\",\"garage_id\":null,\"driver_id\":null,\"role_ids\":[4]}}', '2026-11-25 12:25:58.059194'),
(98, 20, 'UPDATE_SYSTEM_ACCOUNT', 'tai_khoan', 48, '{\"before\":{\"ma\":48,\"ho_ten\":\"System API QA\",\"thu_dien_tu\":\"qa_system_cf0e8afcb088@test.local\",\"trang_thai\":\"HOAT_DONG\",\"ma_gara\":null},\"old_role_ids\":[4],\"after\":{\"name\":\"System API QA\",\"email\":\"qa_system_cf0e8afcb088@test.local\",\"status\":\"HOAT_DONG\",\"garage_id\":null,\"driver_id\":null,\"role_ids\":[5,4]}}', '2026-11-25 12:25:58.325888'),
(99, 20, 'UPDATE_SYSTEM_ACCOUNT', 'tai_khoan', 48, '{\"before\":{\"ma\":48,\"ho_ten\":\"System API QA\",\"thu_dien_tu\":\"qa_system_cf0e8afcb088@test.local\",\"trang_thai\":\"HOAT_DONG\",\"ma_gara\":null},\"old_role_ids\":[4,5],\"after\":{\"name\":\"System API QA\",\"email\":\"qa_system_cf0e8afcb088@test.local\",\"status\":\"HOAT_DONG\",\"garage_id\":null,\"driver_id\":null,\"role_ids\":[4]}}', '2026-11-25 12:25:58.373162'),
(100, 20, 'UPDATE_SYSTEM_ACCOUNT', 'tai_khoan', 48, '{\"before\":{\"ma\":48,\"ho_ten\":\"System API QA\",\"thu_dien_tu\":\"qa_system_cf0e8afcb088@test.local\",\"trang_thai\":\"HOAT_DONG\",\"ma_gara\":null},\"old_role_ids\":[4],\"after\":{\"name\":\"System API QA\",\"email\":\"qa_system_cf0e8afcb088@test.local\",\"status\":\"KHOA\",\"garage_id\":null,\"driver_id\":null,\"role_ids\":[4]}}', '2026-11-25 12:25:58.418628'),
(101, 20, 'UPDATE_SYSTEM_ACCOUNT', 'tai_khoan', 48, '{\"before\":{\"ma\":48,\"ho_ten\":\"System API QA\",\"thu_dien_tu\":\"qa_system_cf0e8afcb088@test.local\",\"trang_thai\":\"KHOA\",\"ma_gara\":null},\"old_role_ids\":[4],\"after\":{\"name\":\"System API QA\",\"email\":\"qa_system_cf0e8afcb088@test.local\",\"status\":\"HOAT_DONG\",\"garage_id\":null,\"driver_id\":null,\"role_ids\":[4]}}', '2026-11-25 12:25:58.543822'),
(102, 20, 'UPDATE_SYSTEM_ACCOUNT', 'tai_khoan', 48, '{\"before\":{\"ma\":48,\"ho_ten\":\"System API QA\",\"thu_dien_tu\":\"qa_system_cf0e8afcb088@test.local\",\"trang_thai\":\"HOAT_DONG\",\"ma_gara\":null},\"old_role_ids\":[4],\"after\":{\"name\":\"System API QA\",\"email\":\"qa_system_cf0e8afcb088@test.local\",\"status\":\"DA_XOA\",\"garage_id\":null,\"driver_id\":null,\"role_ids\":[4]}}', '2026-11-25 12:25:58.769091'),
(114, 1, 'CREATE_MANAGER_MEMBER', 'tai_khoan', 51, NULL, '2026-11-25 12:27:13.178423'),
(115, 1, 'REMOVE_MANAGER_MEMBER', 'thanh_vien_quan_ly', 51, NULL, '2026-11-25 12:27:13.684868'),
(116, 1, 'ADD_MANAGER_MEMBER', 'thanh_vien_quan_ly', 51, NULL, '2026-11-25 12:27:13.896549'),
(117, 20, 'CREATE_SYSTEM_ACCOUNT', 'tai_khoan', 52, '{\"before\":null,\"old_role_ids\":[],\"after\":{\"name\":\"System UI QA\",\"email\":\"qa_system_8aab1994d663@test.local\",\"status\":\"HOAT_DONG\",\"garage_id\":null,\"driver_id\":null,\"role_ids\":[4]}}', '2026-11-25 12:27:20.873272'),
(118, 20, 'UPDATE_SYSTEM_ACCOUNT', 'tai_khoan', 52, '{\"before\":{\"ma\":52,\"ho_ten\":\"System UI QA\",\"thu_dien_tu\":\"qa_system_8aab1994d663@test.local\",\"trang_thai\":\"HOAT_DONG\",\"ma_gara\":null},\"old_role_ids\":[4],\"after\":{\"name\":\"System UI QA\",\"email\":\"qa_system_8aab1994d663@test.local\",\"status\":\"HOAT_DONG\",\"garage_id\":null,\"driver_id\":null,\"role_ids\":[4,5]}}', '2026-11-25 12:27:21.023281'),
(119, 20, 'UPDATE_SYSTEM_SETTING', 'cau_hinh_he_thong', NULL, '{\"key\":\"mat_ket_noi_giay\",\"before\":120,\"after\":120}', '2026-11-25 12:27:22.598171'),
(120, 20, 'UPDATE_SYSTEM_ACCOUNT', 'tai_khoan', 52, '{\"before\":{\"ma\":52,\"ho_ten\":\"System UI QA\",\"thu_dien_tu\":\"qa_system_8aab1994d663@test.local\",\"trang_thai\":\"HOAT_DONG\",\"ma_gara\":null},\"old_role_ids\":[4,5],\"after\":{\"name\":\"System UI QA\",\"email\":\"qa_system_8aab1994d663@test.local\",\"status\":\"DA_XOA\",\"garage_id\":null,\"driver_id\":null,\"role_ids\":[4,5]}}', '2026-11-25 12:27:23.568322'),
(121, 3, 'CREATE_ASSIGNMENT', 'phan_cong', 9, NULL, '2026-11-25 12:35:43.573398'),
(156, 1, 'MAINTENANCE_APPROVE', 'yeu_cau_bao_duong', 1, NULL, '2026-11-25 13:01:57.992866'),
(193, 20, 'CREATE_SYSTEM_ACCOUNT', 'tai_khoan', 56, '{\"before\":null,\"old_role_ids\":[],\"after\":{\"name\":\"System API QA\",\"email\":\"qa_system_d85ca13d1aa2@test.local\",\"status\":\"HOAT_DONG\",\"garage_id\":null,\"driver_id\":null,\"role_ids\":[4]}}', '2026-11-25 13:13:52.722802'),
(194, 20, 'UPDATE_SYSTEM_ACCOUNT', 'tai_khoan', 56, '{\"before\":{\"ma\":56,\"ho_ten\":\"System API QA\",\"thu_dien_tu\":\"qa_system_d85ca13d1aa2@test.local\",\"trang_thai\":\"HOAT_DONG\",\"ma_gara\":null},\"old_role_ids\":[4],\"after\":{\"name\":\"System API QA\",\"email\":\"qa_system_d85ca13d1aa2@test.local\",\"status\":\"HOAT_DONG\",\"garage_id\":null,\"driver_id\":null,\"role_ids\":[5,4]}}', '2026-11-25 13:13:52.888639'),
(195, 20, 'UPDATE_SYSTEM_ACCOUNT', 'tai_khoan', 56, '{\"before\":{\"ma\":56,\"ho_ten\":\"System API QA\",\"thu_dien_tu\":\"qa_system_d85ca13d1aa2@test.local\",\"trang_thai\":\"HOAT_DONG\",\"ma_gara\":null},\"old_role_ids\":[4,5],\"after\":{\"name\":\"System API QA\",\"email\":\"qa_system_d85ca13d1aa2@test.local\",\"status\":\"HOAT_DONG\",\"garage_id\":null,\"driver_id\":null,\"role_ids\":[4]}}', '2026-11-25 13:13:52.921603'),
(196, 20, 'UPDATE_SYSTEM_ACCOUNT', 'tai_khoan', 56, '{\"before\":{\"ma\":56,\"ho_ten\":\"System API QA\",\"thu_dien_tu\":\"qa_system_d85ca13d1aa2@test.local\",\"trang_thai\":\"HOAT_DONG\",\"ma_gara\":null},\"old_role_ids\":[4],\"after\":{\"name\":\"System API QA\",\"email\":\"qa_system_d85ca13d1aa2@test.local\",\"status\":\"KHOA\",\"garage_id\":null,\"driver_id\":null,\"role_ids\":[4]}}', '2026-11-25 13:13:52.959229'),
(197, 20, 'UPDATE_SYSTEM_ACCOUNT', 'tai_khoan', 56, '{\"before\":{\"ma\":56,\"ho_ten\":\"System API QA\",\"thu_dien_tu\":\"qa_system_d85ca13d1aa2@test.local\",\"trang_thai\":\"KHOA\",\"ma_gara\":null},\"old_role_ids\":[4],\"after\":{\"name\":\"System API QA\",\"email\":\"qa_system_d85ca13d1aa2@test.local\",\"status\":\"HOAT_DONG\",\"garage_id\":null,\"driver_id\":null,\"role_ids\":[4]}}', '2026-11-25 13:13:53.084137'),
(198, 20, 'UPDATE_SYSTEM_ACCOUNT', 'tai_khoan', 56, '{\"before\":{\"ma\":56,\"ho_ten\":\"System API QA\",\"thu_dien_tu\":\"qa_system_d85ca13d1aa2@test.local\",\"trang_thai\":\"HOAT_DONG\",\"ma_gara\":null},\"old_role_ids\":[4],\"after\":{\"name\":\"System API QA\",\"email\":\"qa_system_d85ca13d1aa2@test.local\",\"status\":\"DA_XOA\",\"garage_id\":null,\"driver_id\":null,\"role_ids\":[4]}}', '2026-11-25 13:13:53.288050'),
(210, 20, 'CREATE_SYSTEM_ACCOUNT', 'tai_khoan', 59, '{\"before\":null,\"old_role_ids\":[],\"after\":{\"name\":\"System UI QA\",\"email\":\"qa_system_b6a24e310a0f@test.local\",\"status\":\"HOAT_DONG\",\"garage_id\":null,\"driver_id\":null,\"role_ids\":[4]}}', '2026-11-25 13:15:46.175833'),
(211, 20, 'UPDATE_SYSTEM_ACCOUNT', 'tai_khoan', 59, '{\"before\":{\"ma\":59,\"ho_ten\":\"System UI QA\",\"thu_dien_tu\":\"qa_system_b6a24e310a0f@test.local\",\"trang_thai\":\"HOAT_DONG\",\"ma_gara\":null},\"old_role_ids\":[4],\"after\":{\"name\":\"System UI QA\",\"email\":\"qa_system_b6a24e310a0f@test.local\",\"status\":\"HOAT_DONG\",\"garage_id\":null,\"driver_id\":null,\"role_ids\":[4,5]}}', '2026-11-25 13:15:46.325361'),
(212, 20, 'UPDATE_SYSTEM_SETTING', 'cau_hinh_he_thong', NULL, '{\"key\":\"mat_ket_noi_giay\",\"before\":120,\"after\":120}', '2026-11-25 13:15:47.869471'),
(213, 20, 'UPDATE_SYSTEM_ACCOUNT', 'tai_khoan', 59, '{\"before\":{\"ma\":59,\"ho_ten\":\"System UI QA\",\"thu_dien_tu\":\"qa_system_b6a24e310a0f@test.local\",\"trang_thai\":\"HOAT_DONG\",\"ma_gara\":null},\"old_role_ids\":[4,5],\"after\":{\"name\":\"System UI QA\",\"email\":\"qa_system_b6a24e310a0f@test.local\",\"status\":\"DA_XOA\",\"garage_id\":null,\"driver_id\":null,\"role_ids\":[4,5]}}', '2026-11-25 13:15:48.830727'),
(220, 1, 'LOCK_DRIVER_ACCOUNT', 'tai_khoan', 62, NULL, '2026-11-25 13:18:35.985356'),
(221, 1, 'UNLOCK_DRIVER_ACCOUNT', 'tai_khoan', 62, NULL, '2026-11-25 13:18:36.273022'),
(222, 1, 'DELETE_DRIVER_ACCOUNT', 'tai_khoan', 62, NULL, '2026-11-25 13:18:36.567530'),
(253, 3, 'UPDATE_PENDING_ASSIGNMENT', 'phan_cong', 21, '{\"before\":{\"ma\":21,\"ma_xe\":30,\"ma_tai_xe\":2,\"ma_nguoi_tao\":3,\"ca_chuyen\":\"QAPR5895D164 race 0\",\"bat_dau\":\"2027-01-04 14:35:56.000000\",\"ket_thuc\":\"2027-01-04 16:35:56.000000\",\"trang_thai\":\"CHO_XAC_NHAN\",\"ly_do_huy\":null,\"tao_luc\":\"2026-11-25 14:35:56.011997\",\"xac_nhan_luc\":null},\"after\":{\"ma\":21,\"ma_xe\":31,\"ma_tai_xe\":3,\"ma_nguoi_tao\":3,\"ca_chuyen\":\"QAPR5895D164 changed 0\",\"bat_dau\":\"2027-01-04 14:35:56.000000\",\"ket_thuc\":\"2027-01-04 16:35:56.000000\",\"trang_thai\":\"CHO_XAC_NHAN\",\"ly_do_huy\":null,\"tao_luc\":\"2026-11-25 14:35:56.011997\",\"xac_nhan_luc\":null}}', '2026-11-25 14:35:56.278545'),
(254, 7, 'CONFIRM_ASSIGNMENT', 'phan_cong', 22, NULL, '2026-11-25 14:35:56.538235'),
(255, 7, 'CONFIRM_ASSIGNMENT', 'phan_cong', 23, NULL, '2026-11-25 14:35:56.812506'),
(256, 3, 'CREATE_ASSIGNMENT', 'phan_cong', 25, NULL, '2026-11-25 14:35:57.064614'),
(257, 3, 'UPDATE_PENDING_ASSIGNMENT', 'phan_cong', 26, '{\"before\":{\"ma\":26,\"ma_xe\":32,\"ma_tai_xe\":2,\"ma_nguoi_tao\":3,\"ca_chuyen\":\"QAPR66BC43A6 race 0\",\"bat_dau\":\"2027-01-04 14:37:29.000000\",\"ket_thuc\":\"2027-01-04 16:37:29.000000\",\"trang_thai\":\"CHO_XAC_NHAN\",\"ly_do_huy\":null,\"tao_luc\":\"2026-11-25 14:37:29.792457\",\"xac_nhan_luc\":null},\"after\":{\"ma\":26,\"ma_xe\":33,\"ma_tai_xe\":3,\"ma_nguoi_tao\":3,\"ca_chuyen\":\"QAPR66BC43A6 changed 0\",\"bat_dau\":\"2027-01-04 14:37:29.000000\",\"ket_thuc\":\"2027-01-04 16:37:29.000000\",\"trang_thai\":\"CHO_XAC_NHAN\",\"ly_do_huy\":null,\"tao_luc\":\"2026-11-25 14:37:29.792457\",\"xac_nhan_luc\":null}}', '2026-11-25 14:37:31.091890'),
(258, 8, 'CONFIRM_ASSIGNMENT', 'phan_cong', 26, NULL, '2026-11-25 14:37:31.392806'),
(259, 3, 'DELETE_PENDING_ASSIGNMENT', 'phan_cong', 27, '{\"before\":{\"ma\":27,\"ma_xe\":32,\"ma_tai_xe\":2,\"ma_nguoi_tao\":3,\"ca_chuyen\":\"QAPR66BC43A6 race 1\",\"bat_dau\":\"2027-01-05 14:37:29.000000\",\"ket_thuc\":\"2027-01-05 16:37:29.000000\",\"trang_thai\":\"CHO_XAC_NHAN\",\"ly_do_huy\":null,\"tao_luc\":\"2026-11-25 14:37:29.797749\",\"xac_nhan_luc\":null},\"after\":{\"ma\":27,\"ma_xe\":32,\"ma_tai_xe\":2,\"ma_nguoi_tao\":3,\"ca_chuyen\":\"QAPR66BC43A6 race 1\",\"bat_dau\":\"2027-01-05 14:37:29.000000\",\"ket_thuc\":\"2027-01-05 16:37:29.000000\",\"trang_thai\":\"DA_HUY\",\"ly_do_huy\":\"Xóa phân công trước khi tài xế xác nhận nhận chuyến\",\"tao_luc\":\"2026-11-25 14:37:29.797749\",\"xac_nhan_luc\":null}}', '2026-11-25 14:37:31.466222'),
(260, 1, 'UPDATE_PENDING_ASSIGNMENT', 'phan_cong', 28, '{\"before\":{\"ma\":28,\"ma_xe\":32,\"ma_tai_xe\":2,\"ma_nguoi_tao\":3,\"ca_chuyen\":\"QAPR66BC43A6 race 2\",\"bat_dau\":\"2027-01-06 14:37:29.000000\",\"ket_thuc\":\"2027-01-06 16:37:29.000000\",\"trang_thai\":\"CHO_XAC_NHAN\",\"ly_do_huy\":null,\"tao_luc\":\"2026-11-25 14:37:29.805620\",\"xac_nhan_luc\":null},\"after\":{\"ma\":28,\"ma_xe\":33,\"ma_tai_xe\":3,\"ma_nguoi_tao\":3,\"ca_chuyen\":\"QAPR66BC43A6 changed 2\",\"bat_dau\":\"2027-01-06 14:37:29.000000\",\"ket_thuc\":\"2027-01-06 16:37:29.000000\",\"trang_thai\":\"CHO_XAC_NHAN\",\"ly_do_huy\":null,\"tao_luc\":\"2026-11-25 14:37:29.805620\",\"xac_nhan_luc\":null}}', '2026-11-25 14:37:31.589905'),
(261, 1, 'DELETE_PENDING_ASSIGNMENT', 'phan_cong', 28, '{\"before\":{\"ma\":28,\"ma_xe\":33,\"ma_tai_xe\":3,\"ma_nguoi_tao\":3,\"ca_chuyen\":\"QAPR66BC43A6 changed 2\",\"bat_dau\":\"2027-01-06 14:37:29.000000\",\"ket_thuc\":\"2027-01-06 16:37:29.000000\",\"trang_thai\":\"CHO_XAC_NHAN\",\"ly_do_huy\":null,\"tao_luc\":\"2026-11-25 14:37:29.805620\",\"xac_nhan_luc\":null},\"after\":{\"ma\":28,\"ma_xe\":33,\"ma_tai_xe\":3,\"ma_nguoi_tao\":3,\"ca_chuyen\":\"QAPR66BC43A6 changed 2\",\"bat_dau\":\"2027-01-06 14:37:29.000000\",\"ket_thuc\":\"2027-01-06 16:37:29.000000\",\"trang_thai\":\"DA_HUY\",\"ly_do_huy\":\"Xóa phân công trước khi tài xế xác nhận nhận chuyến\",\"tao_luc\":\"2026-11-25 14:37:29.805620\",\"xac_nhan_luc\":null}}', '2026-11-25 14:37:31.688470'),
(279, 20, 'CREATE_SYSTEM_ACCOUNT', 'tai_khoan', 77, '{\"before\":null,\"old_role_ids\":[],\"after\":{\"name\":\"System UI QA\",\"email\":\"qa_system_5cdf3b867a7d@test.local\",\"status\":\"HOAT_DONG\",\"garage_id\":null,\"driver_id\":null,\"role_ids\":[4]}}', '2026-11-25 18:36:49.951596'),
(280, 20, 'UPDATE_SYSTEM_ACCOUNT', 'tai_khoan', 77, '{\"before\":{\"ma\":77,\"ho_ten\":\"System UI QA\",\"thu_dien_tu\":\"qa_system_5cdf3b867a7d@test.local\",\"trang_thai\":\"HOAT_DONG\",\"ma_gara\":null},\"old_role_ids\":[4],\"after\":{\"name\":\"System UI QA\",\"email\":\"qa_system_5cdf3b867a7d@test.local\",\"status\":\"HOAT_DONG\",\"garage_id\":null,\"driver_id\":null,\"role_ids\":[4,5]}}', '2026-11-25 18:36:50.086680'),
(281, 20, 'UPDATE_SYSTEM_SETTING', 'cau_hinh_he_thong', NULL, '{\"key\":\"mat_ket_noi_giay\",\"before\":120,\"after\":120}', '2026-11-25 18:36:52.412458'),
(282, 20, 'UPDATE_SYSTEM_ACCOUNT', 'tai_khoan', 77, '{\"before\":{\"ma\":77,\"ho_ten\":\"System UI QA\",\"thu_dien_tu\":\"qa_system_5cdf3b867a7d@test.local\",\"trang_thai\":\"HOAT_DONG\",\"ma_gara\":null},\"old_role_ids\":[4,5],\"after\":{\"name\":\"System UI QA\",\"email\":\"qa_system_5cdf3b867a7d@test.local\",\"status\":\"DA_XOA\",\"garage_id\":null,\"driver_id\":null,\"role_ids\":[4,5]}}', '2026-11-25 18:36:53.636138'),
(283, 1, 'CREATE_MANAGER_MEMBER', 'tai_khoan', 78, NULL, '2026-11-25 18:37:44.671156'),
(284, 1, 'REMOVE_MANAGER_MEMBER', 'thanh_vien_quan_ly', 78, NULL, '2026-11-25 18:37:45.239346'),
(285, 1, 'ADD_MANAGER_MEMBER', 'thanh_vien_quan_ly', 78, NULL, '2026-11-25 18:37:45.567087');

--
-- Triggers `nhat_ky_he_thong`
--
DELIMITER $$
CREATE TRIGGER `tg_nhat_ky_khong_sua` BEFORE UPDATE ON `nhat_ky_he_thong` FOR EACH ROW BEGIN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Nhat ky chi duoc ghi them'; END
$$
DELIMITER ;
DELIMITER $$
CREATE TRIGGER `tg_nhat_ky_khong_xoa` BEFORE DELETE ON `nhat_ky_he_thong` FOR EACH ROW BEGIN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Khong duoc xoa nhat ky'; END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `nhat_ky_quang_duong`
--

CREATE TABLE `nhat_ky_quang_duong` (
  `ma` bigint(20) UNSIGNED NOT NULL,
  `ma_xe` bigint(20) UNSIGNED NOT NULL,
  `ma_phan_cong` bigint(20) UNSIGNED DEFAULT NULL,
  `ma_ban_tin` bigint(20) UNSIGNED DEFAULT NULL,
  `ma_nguoi_ghi` bigint(20) UNSIGNED DEFAULT NULL,
  `nguon` enum('THU_CONG','THIET_BI') NOT NULL,
  `do_luc` datetime(6) NOT NULL,
  `odo` decimal(14,3) NOT NULL,
  `so_km_tich_luy` decimal(14,3) NOT NULL,
  `gio_van_hanh` decimal(14,3) DEFAULT NULL
) ;

--
-- Dumping data for table `nhat_ky_quang_duong`
--

INSERT INTO `nhat_ky_quang_duong` (`ma`, `ma_xe`, `ma_phan_cong`, `ma_ban_tin`, `ma_nguoi_ghi`, `nguon`, `do_luc`, `odo`, `so_km_tich_luy`, `gio_van_hanh`) VALUES
(1, 1, NULL, NULL, 1, 'THU_CONG', '2026-10-26 03:56:44.000000', 49300.000, 49300.000, NULL),
(2, 1, NULL, NULL, 1, 'THU_CONG', '2026-11-09 03:56:44.000000', 49800.000, 49800.000, NULL),
(3, 2, NULL, NULL, 1, 'THU_CONG', '2026-10-26 03:56:44.000000', 31500.000, 31500.000, NULL),
(4, 2, NULL, NULL, 1, 'THU_CONG', '2026-11-09 03:56:44.000000', 32000.000, 32000.000, NULL),
(5, 3, NULL, NULL, 1, 'THU_CONG', '2026-10-26 03:56:44.000000', 60700.000, 60700.000, NULL),
(6, 3, NULL, NULL, 1, 'THU_CONG', '2026-11-09 03:56:44.000000', 61200.000, 61200.000, NULL),
(7, 4, NULL, NULL, 1, 'THU_CONG', '2026-10-26 03:56:44.000000', 18000.000, 18000.000, NULL),
(8, 4, NULL, NULL, 1, 'THU_CONG', '2026-11-09 03:56:44.000000', 18500.000, 18500.000, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `nhom_xe`
--

CREATE TABLE `nhom_xe` (
  `ma` bigint(20) UNSIGNED NOT NULL,
  `ten` varchar(120) NOT NULL,
  `mo_ta` varchar(500) DEFAULT NULL,
  `hoat_dong` tinyint(1) NOT NULL DEFAULT 1
) ;

--
-- Dumping data for table `nhom_xe`
--

INSERT INTO `nhom_xe` (`ma`, `ten`, `mo_ta`, `hoat_dong`) VALUES
(1, 'Đội xe vận tải', 'Dữ liệu mẫu cho Topic 17', 1);

-- --------------------------------------------------------

--
-- Table structure for table `pham_vi_nhom_xe`
--

CREATE TABLE `pham_vi_nhom_xe` (
  `ma_tai_khoan` bigint(20) UNSIGNED NOT NULL,
  `ma_nhom_xe` bigint(20) UNSIGNED NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `phan_cong`
--

CREATE TABLE `phan_cong` (
  `ma` bigint(20) UNSIGNED NOT NULL,
  `ma_xe` bigint(20) UNSIGNED NOT NULL,
  `ma_tai_xe` bigint(20) UNSIGNED NOT NULL,
  `ma_nguoi_tao` bigint(20) UNSIGNED NOT NULL,
  `ca_chuyen` varchar(120) NOT NULL,
  `bat_dau` datetime(6) NOT NULL,
  `ket_thuc` datetime(6) NOT NULL,
  `trang_thai` enum('CHO_XAC_NHAN','DA_XAC_NHAN','DANG_THUC_HIEN','HOAN_TAT','DA_HUY') NOT NULL DEFAULT 'CHO_XAC_NHAN',
  `ly_do_huy` varchar(500) DEFAULT NULL,
  `tao_luc` datetime(6) NOT NULL DEFAULT current_timestamp(6),
  `xac_nhan_luc` datetime(6) DEFAULT NULL
) ;

--
-- Dumping data for table `phan_cong`
--

INSERT INTO `phan_cong` (`ma`, `ma_xe`, `ma_tai_xe`, `ma_nguoi_tao`, `ca_chuyen`, `bat_dau`, `ket_thuc`, `trang_thai`, `ly_do_huy`, `tao_luc`, `xac_nhan_luc`) VALUES
(1, 2, 1, 1, 'Giao hàng nội thành', '2026-11-10 02:56:44.000000', '2026-11-10 09:56:44.000000', 'DA_XAC_NHAN', NULL, '2026-11-10 03:56:44.942416', NULL),
(6, 4, 3, 1, 'Về Cà Mau vận chuyển hành khách', '2026-11-17 02:00:00.000000', '2026-11-18 02:00:00.000000', 'DA_XAC_NHAN', NULL, '2026-11-17 02:00:50.393318', '2026-11-17 02:07:11.750886'),
(9, 8, 2, 3, 'Về Quản trị vận chuyển hành', '2026-11-25 12:35:00.000000', '2026-11-28 12:35:00.000000', 'CHO_XAC_NHAN', NULL, '2026-11-25 12:35:43.572487', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `quyen`
--

CREATE TABLE `quyen` (
  `ma` bigint(20) UNSIGNED NOT NULL,
  `ky_hieu` varchar(60) NOT NULL,
  `ten` varchar(150) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `quyen`
--

INSERT INTO `quyen` (`ma`, `ky_hieu`, `ten`) VALUES
(1, 'HO_SO', 'Quản lý hồ sơ xe'),
(2, 'PHAN_CONG', 'Phân công tài xế'),
(3, 'SO_DO', 'Ghi nhận số đo'),
(4, 'YEU_CAU', 'Tạo yêu cầu bảo dưỡng'),
(5, 'PHE_DUYET', 'Phê duyệt bảo dưỡng'),
(6, 'CHI_PHI', 'Ghi nhận và đối soát chi phí'),
(7, 'GIAM_SAT', 'Giám sát đội xe'),
(8, 'GARA', 'Cập nhật công việc tại gara'),
(9, 'QUAN_TRI', 'Quản trị tài khoản và cấu hình');

-- --------------------------------------------------------

--
-- Table structure for table `quy_tac_bao_duong`
--

CREATE TABLE `quy_tac_bao_duong` (
  `ma` bigint(20) UNSIGNED NOT NULL,
  `ma_hang_muc` bigint(20) UNSIGNED NOT NULL,
  `ten` varchar(150) NOT NULL,
  `chu_ky_km` decimal(12,3) DEFAULT NULL,
  `chu_ky_thang` smallint(5) UNSIGNED DEFAULT NULL,
  `chu_ky_gio` decimal(12,3) DEFAULT NULL,
  `nhac_truoc_km` decimal(12,3) NOT NULL DEFAULT 0.000,
  `nhac_truoc_ngay` smallint(5) UNSIGNED NOT NULL DEFAULT 0,
  `nhac_truoc_gio` decimal(12,3) NOT NULL DEFAULT 0.000
) ;

--
-- Dumping data for table `quy_tac_bao_duong`
--

INSERT INTO `quy_tac_bao_duong` (`ma`, `ma_hang_muc`, `ten`, `chu_ky_km`, `chu_ky_thang`, `chu_ky_gio`, `nhac_truoc_km`, `nhac_truoc_ngay`, `nhac_truoc_gio`) VALUES
(1, 1, 'Thay dầu định kỳ', 10000.000, 6, NULL, 200.000, 7, 0.000);

-- --------------------------------------------------------

--
-- Table structure for table `tai_khoan`
--

CREATE TABLE `tai_khoan` (
  `ma` bigint(20) UNSIGNED NOT NULL,
  `ten_dang_nhap` varchar(80) NOT NULL,
  `mat_khau_bam` varchar(255) NOT NULL,
  `ho_ten` varchar(150) NOT NULL,
  `thu_dien_tu` varchar(150) NOT NULL,
  `trang_thai` enum('CHO_DUYET','HOAT_DONG','KHOA','DA_XOA') NOT NULL DEFAULT 'CHO_DUYET',
  `ma_gara` bigint(20) UNSIGNED DEFAULT NULL,
  `ma_nguoi_duyet` bigint(20) UNSIGNED DEFAULT NULL,
  `duyet_luc` datetime(6) DEFAULT NULL,
  `ma_xac_thuc_bam` varchar(255) DEFAULT NULL,
  `ma_khoi_phuc_bam` char(64) DEFAULT NULL,
  `het_han_khoi_phuc` datetime(6) DEFAULT NULL,
  `tao_luc` datetime(6) NOT NULL DEFAULT current_timestamp(6),
  `avatar_url` varchar(255) DEFAULT NULL,
  `xoa_luc` datetime(6) DEFAULT NULL
) ;

--
-- Dumping data for table `tai_khoan`
--

INSERT INTO `tai_khoan` (`ma`, `ten_dang_nhap`, `mat_khau_bam`, `ho_ten`, `thu_dien_tu`, `trang_thai`, `ma_gara`, `ma_nguoi_duyet`, `duyet_luc`, `ma_xac_thuc_bam`, `ma_khoi_phuc_bam`, `het_han_khoi_phuc`, `tao_luc`, `avatar_url`, `xoa_luc`) VALUES
(1, 'quanly', '$2y$10$xnsyKpOM8AhFo./C5RGvR.o4dajom7nZDnG6WLqRbGmuLixYr95oa', 'Quản lý đội xe', 'admin@fleet.local', 'HOAT_DONG', NULL, 1, '2026-11-10 03:56:44.000000', NULL, NULL, NULL, '2026-11-10 03:56:44.570916', 'data/avatars/manager.jpg', NULL),
(2, 'driver1', '$2y$10$xet/veUPnbNkaypaULRu.eCsyQ./4H/u6OqScPhWZgPFJLoXG8wdi', 'Nguyễn Văn An', 'driver@fleet.local', 'KHOA', NULL, 1, '2026-11-10 03:56:44.000000', NULL, NULL, NULL, '2026-11-10 03:56:44.652854', 'data/avatars/driver-an.jpg', NULL),
(3, 'dispatcher', '$2y$10$J3bvZe2mOQ6DzGosvBLBZO28XOPGtuANRPX02FTEV05U.jl6Ks5mC', 'Trần Minh Điều', 'dispatcher@fleet.local', 'HOAT_DONG', NULL, 1, '2026-11-10 03:56:44.000000', NULL, NULL, NULL, '2026-11-10 03:56:44.720547', 'data/avatars/dispatcher.jpg', NULL),
(4, 'accountant', '$2y$10$/aPhkkuhn7IpJvApKoDzCOgYi/9gt8NVIP9izEIWeHZ3iWKuavXCW', 'Lê Thu Hà', 'accountant@fleet.local', 'HOAT_DONG', NULL, 1, '2026-11-10 03:56:44.000000', NULL, NULL, NULL, '2026-11-10 03:56:44.800249', 'data/avatars/accountant.jpg', NULL),
(5, 'garage', '$2y$10$xgPlVmFWc7bKRQ6mkQpJR.QcIh7VytwsrT6/q2bLpFQNd3X4ClXzC', 'Gara An Phát', 'garage@fleet.local', 'HOAT_DONG', 1, 1, '2026-11-10 03:56:44.000000', NULL, NULL, NULL, '2026-11-10 03:56:44.870856', 'data/avatars/garage.jpg', NULL),
(6, 'manager', '$2y$10$jHHUg/amq0azBwMg3HUjRuL5hbqYhJTu7RiRHd9uR14TsvQLm8uWG', 'Phạm Minh Tuấn', 'manager@fleet.local', 'DA_XOA', NULL, 1, '2026-11-17 00:59:32.000000', NULL, NULL, NULL, '2026-11-17 00:59:32.575799', 'data/avatars/manager.jpg', '2026-11-25 12:24:30.964032'),
(7, 'driver2', '$2y$10$ZJZqGRKHbe3st6TmY3FCk.LPPYdXLMo79yEPFutOPt3wUi.9HcQti', 'Trần Quốc Bình', 'driver.binh@fleet.local', 'HOAT_DONG', NULL, 1, '2026-11-17 00:59:32.000000', NULL, NULL, NULL, '2026-11-17 00:59:32.665713', 'data/avatars/driver-binh.jpg', NULL),
(8, 'driver3', '$2y$10$NKHsl3NjNl4y/YxdWT39zetr1aLzLx4zi0qL5SCQdsG3pEeK5tFGi', 'Lê Minh Châu', 'driver.chau@fleet.local', 'HOAT_DONG', NULL, 1, '2026-11-17 00:59:32.000000', NULL, NULL, NULL, '2026-11-17 00:59:32.757758', 'data/avatars/driver-chau.jpg', NULL),
(9, 'driver4', '$2y$10$yINp5B5BGKqeo2hNUsloi.XJw5f4jTj70mjILivVqO/5uv8KlK832', 'Phạm Tiến Dũng', 'driver.dung@fleet.local', 'HOAT_DONG', NULL, 1, '2026-11-17 00:59:32.000000', NULL, NULL, NULL, '2026-11-17 00:59:32.828170', 'data/avatars/driver-dung.jpg', NULL),
(10, 'driver5', '$2y$10$.QDsE8vAh4xf94AkJnAMW.nbohG9AXXWjSQyBFrzWeQn7/KxoaI1.', 'Hoàng Gia Huy', 'driver.huy@fleet.local', 'HOAT_DONG', NULL, 1, '2026-11-17 00:59:32.000000', NULL, NULL, NULL, '2026-11-17 00:59:32.903632', 'data/avatars/driver-huy.jpg', NULL),
(11, 'driver6', '$2y$10$VlQGHS3EVR87e9l/LvqLCumOmmmQdLZ/2CyWJ..n.V9DuzmqSyO9e', 'Võ Quốc Khánh', 'driver.khanh@fleet.local', 'HOAT_DONG', NULL, 1, '2026-11-17 00:59:32.000000', NULL, NULL, NULL, '2026-11-17 00:59:32.978682', 'data/avatars/driver-khanh.jpg', NULL),
(16, 'driver7', '$2y$10$IokL7ySuwihffG9O/6Fh..xMYhKfncEZQt.9ofvCALzpgssYyYIMu', 'Nguyễn Hữu Phúc', 'driver7@fleet.local', 'HOAT_DONG', NULL, 1, '2026-11-17 01:49:19.000000', NULL, NULL, NULL, '2026-11-17 01:49:19.513404', 'data/avatars/driver-phuc.jpg', NULL),
(17, 'driver8', '$2y$10$YDZK0OPXK6mC6JTqcPgr9eoDbV7z6NeB7OkvrHHPufOpJPjSUir/C', 'Trần Đức Long', 'driver8@fleet.local', 'HOAT_DONG', NULL, 1, '2026-11-17 01:49:19.000000', NULL, NULL, NULL, '2026-11-17 01:49:19.605230', 'data/avatars/driver-long.jpg', NULL),
(18, 'driver9', '$2y$10$Y4Zu7gaYqpvBTB7hvM1W6uRxPdGt.tzAIQxWN8OhpvAS/MNqQivA.', 'Đặng Minh Khang', 'driver9@fleet.local', 'HOAT_DONG', NULL, 1, '2026-11-17 01:49:19.000000', NULL, NULL, NULL, '2026-11-17 01:49:19.686967', 'data/avatars/driver-khang.jpg', NULL),
(19, 'driver10', '$2y$10$SoPH2CDouHMj1J9GmTw2BOPOiLRpGrTlCeRhhn8V08CtNugl/j.lG', 'Bùi Thanh Sơn', 'driver10@fleet.local', 'HOAT_DONG', NULL, 1, '2026-11-17 01:49:19.000000', NULL, NULL, NULL, '2026-11-17 01:49:19.764080', 'data/avatars/driver-son.jpg', NULL),
(20, 'admin', '$2y$10$xnsyKpOM8AhFo./C5RGvR.o4dajom7nZDnG6WLqRbGmuLixYr95oa', 'Quản trị hệ thống', 'sysadmin@fleet.local', 'HOAT_DONG', NULL, 1, '2026-11-17 01:56:11.000000', NULL, NULL, NULL, '2026-11-17 01:56:11.338511', 'data/avatars/sysadmin.jpg', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `tai_khoan_vai_tro`
--

CREATE TABLE `tai_khoan_vai_tro` (
  `ma_tai_khoan` bigint(20) UNSIGNED NOT NULL,
  `ma_vai_tro` bigint(20) UNSIGNED NOT NULL,
  `ma_nguoi_cap` bigint(20) UNSIGNED NOT NULL,
  `cap_luc` datetime(6) NOT NULL DEFAULT current_timestamp(6)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `tai_khoan_vai_tro`
--

INSERT INTO `tai_khoan_vai_tro` (`ma_tai_khoan`, `ma_vai_tro`, `ma_nguoi_cap`, `cap_luc`) VALUES
(1, 1, 20, '2026-11-25 12:24:30.887780'),
(2, 2, 1, '2026-11-10 03:56:44.653173'),
(3, 3, 1, '2026-11-10 03:56:44.721466'),
(4, 4, 1, '2026-11-10 03:56:44.801067'),
(5, 6, 1, '2026-11-10 03:56:44.871299'),
(7, 2, 1, '2026-11-17 00:59:32.666819'),
(8, 2, 1, '2026-11-17 00:59:32.758547'),
(9, 2, 1, '2026-11-17 00:59:32.828789'),
(10, 2, 1, '2026-11-17 00:59:32.904785'),
(11, 2, 1, '2026-11-17 00:59:32.979720'),
(16, 2, 1, '2026-11-17 01:49:19.516086'),
(17, 2, 1, '2026-11-17 01:49:19.606435'),
(18, 2, 1, '2026-11-17 01:49:19.688333'),
(19, 2, 1, '2026-11-17 01:49:19.765226'),
(20, 5, 20, '2026-11-25 12:24:30.893292');

-- --------------------------------------------------------

--
-- Table structure for table `tai_xe`
--

CREATE TABLE `tai_xe` (
  `ma` bigint(20) UNSIGNED NOT NULL,
  `ma_nhom_xe` bigint(20) UNSIGNED NOT NULL,
  `ma_tai_khoan` bigint(20) UNSIGNED DEFAULT NULL,
  `ho_ten` varchar(150) NOT NULL,
  `dien_thoai` varchar(30) DEFAULT NULL,
  `hoat_dong` tinyint(1) NOT NULL DEFAULT 1,
  `avatar_url` varchar(255) DEFAULT NULL
) ;

--
-- Dumping data for table `tai_xe`
--

INSERT INTO `tai_xe` (`ma`, `ma_nhom_xe`, `ma_tai_khoan`, `ho_ten`, `dien_thoai`, `hoat_dong`, `avatar_url`) VALUES
(1, 1, 2, 'Nguyễn Văn An', '0901234560', 0, 'data/avatars/driver-an.jpg'),
(2, 1, 7, 'Trần Quốc Bình', '0901234561', 1, 'data/avatars/driver-binh.jpg'),
(3, 1, 8, 'Lê Minh Châu', '0901234562', 1, 'data/avatars/driver-chau.jpg'),
(4, 1, 9, 'Phạm Tiến Dũng', '0901234508', 1, 'data/avatars/driver-dung.jpg'),
(5, 1, 10, 'Hoàng Gia Huy', '0901234509', 1, 'data/avatars/driver-huy.jpg'),
(6, 1, 11, 'Võ Quốc Khánh', '0901234510', 1, 'data/avatars/driver-khanh.jpg'),
(11, 1, 16, 'Nguyễn Hữu Phúc', '0901234511', 1, 'data/avatars/driver-phuc.jpg'),
(12, 1, 17, 'Trần Đức Long', '0901234512', 1, 'data/avatars/driver-long.jpg'),
(13, 1, 18, 'Đặng Minh Khang', '0901234513', 1, 'data/avatars/driver-khang.jpg'),
(14, 1, 19, 'Bùi Thanh Sơn', '0901234514', 1, 'data/avatars/driver-son.jpg');

-- --------------------------------------------------------

--
-- Table structure for table `thanh_vien_quan_ly`
--

CREATE TABLE `thanh_vien_quan_ly` (
  `ma_thanh_vien` bigint(20) UNSIGNED NOT NULL,
  `ma_quan_ly` bigint(20) UNSIGNED NOT NULL,
  `them_luc` datetime(6) NOT NULL DEFAULT current_timestamp(6)
) ;

--
-- Dumping data for table `thanh_vien_quan_ly`
--

INSERT INTO `thanh_vien_quan_ly` (`ma_thanh_vien`, `ma_quan_ly`, `them_luc`) VALUES
(2, 1, '2026-11-25 12:24:30.965951'),
(3, 1, '2026-11-25 12:24:30.965951'),
(4, 1, '2026-11-25 12:24:30.965951'),
(5, 1, '2026-11-25 12:24:30.965951'),
(7, 1, '2026-11-25 12:24:30.965951'),
(8, 1, '2026-11-25 12:24:30.965951'),
(9, 1, '2026-11-25 12:24:30.965951'),
(10, 1, '2026-11-25 12:24:30.965951'),
(11, 1, '2026-11-25 12:24:30.965951'),
(16, 1, '2026-11-25 12:24:30.965951'),
(17, 1, '2026-11-25 12:24:30.965951'),
(18, 1, '2026-11-25 12:24:30.965951'),
(19, 1, '2026-11-25 12:24:30.965951');

-- --------------------------------------------------------

--
-- Table structure for table `thiet_bi`
--

CREATE TABLE `thiet_bi` (
  `ma` bigint(20) UNSIGNED NOT NULL,
  `ma_xe` bigint(20) UNSIGNED NOT NULL,
  `so_seri` varchar(80) NOT NULL,
  `khoa_ket_noi_bam` char(64) NOT NULL,
  `cau_hinh` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`cau_hinh`)),
  `hoat_dong` tinyint(1) NOT NULL DEFAULT 1,
  `lan_nhan_cuoi` datetime(6) DEFAULT NULL
) ;

-- --------------------------------------------------------

--
-- Table structure for table `thong_bao`
--

CREATE TABLE `thong_bao` (
  `ma` bigint(20) UNSIGNED NOT NULL,
  `ma_nguoi_nhan` bigint(20) UNSIGNED NOT NULL,
  `ma_canh_bao` bigint(20) UNSIGNED DEFAULT NULL,
  `ma_phan_cong` bigint(20) UNSIGNED DEFAULT NULL,
  `ma_yeu_cau` bigint(20) UNSIGNED DEFAULT NULL,
  `khoa_chong_trung` varchar(180) NOT NULL,
  `tieu_de` varchar(200) NOT NULL,
  `noi_dung` text NOT NULL,
  `da_doc` tinyint(1) NOT NULL DEFAULT 0,
  `tao_luc` datetime(6) NOT NULL DEFAULT current_timestamp(6)
) ;

-- --------------------------------------------------------

--
-- Table structure for table `vai_tro`
--

CREATE TABLE `vai_tro` (
  `ma` bigint(20) UNSIGNED NOT NULL,
  `ky_hieu` varchar(40) NOT NULL,
  `ten` varchar(100) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `vai_tro`
--

INSERT INTO `vai_tro` (`ma`, `ky_hieu`, `ten`) VALUES
(1, 'QUAN_LY', 'Quản lý đội xe'),
(2, 'TAI_XE', 'Tài xế'),
(3, 'DIEU_PHOI', 'Điều phối viên'),
(4, 'KE_TOAN', 'Kế toán'),
(5, 'QUAN_TRI', 'Quản trị viên hệ thống'),
(6, 'GARA', 'Đại diện gara đối tác');

-- --------------------------------------------------------

--
-- Table structure for table `vai_tro_quyen`
--

CREATE TABLE `vai_tro_quyen` (
  `ma_vai_tro` bigint(20) UNSIGNED NOT NULL,
  `ma_quyen` bigint(20) UNSIGNED NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `vai_tro_quyen`
--

INSERT INTO `vai_tro_quyen` (`ma_vai_tro`, `ma_quyen`) VALUES
(1, 1),
(1, 2),
(1, 3),
(1, 4),
(1, 5),
(1, 7),
(2, 3),
(2, 4),
(3, 2),
(3, 7),
(4, 6),
(5, 9),
(6, 8);

-- --------------------------------------------------------

--
-- Stand-in structure for view `v_chi_phi_da_doi_soat`
-- (See below for the actual view)
--
CREATE TABLE `v_chi_phi_da_doi_soat` (
`ma` bigint(20) unsigned
,`ma_xe` bigint(20) unsigned
,`ma_loai` bigint(20) unsigned
,`ma_lenh` bigint(20) unsigned
,`ma_lan_nap` bigint(20) unsigned
,`ma_chung_tu` bigint(20) unsigned
,`ma_nguoi_ghi` bigint(20) unsigned
,`ma_nguoi_doi_soat` bigint(20) unsigned
,`ma_nguon` varchar(100)
,`phat_sinh_luc` datetime(6)
,`so_tien` decimal(16,2)
,`doi_soat` tinyint(1)
,`dien_giai` varchar(500)
,`loai_chi_phi` varchar(40)
,`bien_so` varchar(20)
,`ma_nhom_xe` bigint(20) unsigned
);

-- --------------------------------------------------------

--
-- Stand-in structure for view `v_giam_sat_xe`
-- (See below for the actual view)
--
CREATE TABLE `v_giam_sat_xe` (
`ma_xe` bigint(20) unsigned
,`bien_so` varchar(20)
,`trang_thai` enum('SAN_SANG','DA_PHAN_CONG','DANG_VAN_HANH','KHONG_SAN_SANG','DANG_BAO_DUONG','NGUNG_SU_DUNG')
,`so_km_tich_luy` decimal(14,3)
,`gio_van_hanh` decimal(14,3)
,`vi_do` decimal(10,7)
,`kinh_do` decimal(10,7)
,`vi_tri_luc` datetime(6)
,`tuoi_vi_tri_giay` bigint(21)
,`lan_nhan_cuoi` datetime(6)
,`ket_noi` varchar(17)
);

-- --------------------------------------------------------

--
-- Stand-in structure for view `v_lich_bao_duong`
-- (See below for the actual view)
--
CREATE TABLE `v_lich_bao_duong` (
`ma_ap_dung` bigint(20) unsigned
,`ma_xe` bigint(20) unsigned
,`ma_quy_tac` bigint(20) unsigned
,`lan_chu_ky` int(10) unsigned
,`ten` varchar(150)
,`ma_hang_muc` bigint(20) unsigned
,`bien_so` varchar(20)
,`so_km_tich_luy` decimal(14,3)
,`gio_van_hanh` decimal(14,3)
,`den_km` decimal(15,3)
,`den_gio` decimal(15,3)
,`den_ngay` date
,`nhac_truoc_km` decimal(12,3)
,`nhac_truoc_gio` decimal(12,3)
,`nhac_truoc_ngay` smallint(5) unsigned
,`thieu_du_lieu` int(1)
,`muc_canh_bao` varchar(13)
);

-- --------------------------------------------------------

--
-- Stand-in structure for view `v_tieu_hao_nhien_lieu`
-- (See below for the actual view)
--
CREATE TABLE `v_tieu_hao_nhien_lieu` (
`ma_xe` bigint(20) unsigned
,`ma_moc_dau` bigint(20) unsigned
,`ma_moc_cuoi` bigint(20) unsigned
,`tu_luc` datetime(6)
,`den_luc` datetime(6)
,`km_dau` decimal(14,3)
,`km_cuoi` decimal(14,3)
,`quang_duong` decimal(15,3)
,`tong_lit` decimal(34,3)
,`lit_tren_100_km` decimal(41,3)
,`danh_gia` varchar(18)
);

-- --------------------------------------------------------

--
-- Table structure for table `xe`
--

CREATE TABLE `xe` (
  `ma` bigint(20) UNSIGNED NOT NULL,
  `ma_nhom_xe` bigint(20) UNSIGNED NOT NULL,
  `ma_loai_xe` bigint(20) UNSIGNED NOT NULL,
  `bien_so` varchar(20) NOT NULL,
  `so_khung` varchar(50) NOT NULL,
  `so_may` varchar(50) NOT NULL,
  `nam_san_xuat` smallint(5) UNSIGNED DEFAULT NULL,
  `trang_thai` enum('SAN_SANG','DA_PHAN_CONG','DANG_VAN_HANH','KHONG_SAN_SANG','DANG_BAO_DUONG','NGUNG_SU_DUNG') NOT NULL DEFAULT 'SAN_SANG',
  `so_km_tich_luy` decimal(14,3) NOT NULL DEFAULT 0.000,
  `odo_hien_tai` decimal(14,3) NOT NULL DEFAULT 0.000,
  `bu_km` decimal(15,3) NOT NULL DEFAULT 0.000,
  `gio_van_hanh` decimal(14,3) DEFAULT NULL,
  `so_do_luc` datetime(6) DEFAULT NULL,
  `nguong_thanh_ly` decimal(6,3) NOT NULL DEFAULT 40.000,
  `tao_luc` datetime(6) NOT NULL DEFAULT current_timestamp(6),
  `image_url` varchar(255) DEFAULT NULL,
  `model_name` varchar(255) DEFAULT NULL
) ;

--
-- Dumping data for table `xe`
--

INSERT INTO `xe` (`ma`, `ma_nhom_xe`, `ma_loai_xe`, `bien_so`, `so_khung`, `so_may`, `nam_san_xuat`, `trang_thai`, `so_km_tich_luy`, `odo_hien_tai`, `bu_km`, `gio_van_hanh`, `so_do_luc`, `nguong_thanh_ly`, `tao_luc`, `image_url`, `model_name`) VALUES
(1, 1, 1, '51C12345', 'FRAME-DEMO-0', 'ENGINE-DEMO-0', 2022, 'SAN_SANG', 49800.000, 49800.000, 0.000, 800.000, '2026-11-10 03:56:44.000000', 40.000, '2026-11-10 03:56:44.881799', 'data/vehicles/isuzu-npr.jpg', 'Isuzu NPR'),
(2, 1, 2, '51D67890', 'FRAME-DEMO-1', 'ENGINE-DEMO-1', 2023, 'SAN_SANG', 32000.000, 32000.000, 0.000, 900.000, '2026-11-10 03:56:44.000000', 40.000, '2026-11-10 03:56:44.901964', 'data/vehicles/toyota-hilux.jpg', 'Toyota Hilux'),
(3, 1, 1, '50H24680', 'FRAME-DEMO-2', 'ENGINE-DEMO-2', 2024, 'SAN_SANG', 61200.000, 61200.000, 0.000, 1000.000, '2026-11-10 03:56:44.000000', 40.000, '2026-11-10 03:56:44.930662', 'data/vehicles/isuzu-npr.jpg', 'Isuzu NPR'),
(4, 1, 1, '51C88999', 'FRAME-DEMO-3', 'ENGINE-DEMO-3', 2022, 'DA_PHAN_CONG', 18500.000, 18500.000, 0.000, 1100.000, '2026-11-10 03:56:44.000000', 40.000, '2026-11-10 03:56:44.938432', 'data/vehicles/isuzu-npr.jpg', 'Isuzu NPR'),
(5, 1, 1, '51C45678', 'FRAME-UI-51C45678', 'ENGINE-UI-51C45678', 2024, 'SAN_SANG', 24200.000, 24200.000, 0.000, 538.000, '2026-11-17 01:49:19.000000', 40.000, '2026-11-17 01:49:19.775399', 'data/vehicles/isuzu-npr.jpg', 'Isuzu NPR'),
(6, 1, 2, '51D13579', 'FRAME-UI-51D13579', 'ENGINE-UI-51D13579', 2023, 'SAN_SANG', 36500.000, 36500.000, 0.000, 811.000, '2026-11-17 01:49:19.000000', 40.000, '2026-11-17 01:49:19.785057', 'data/vehicles/toyota-hilux.jpg', 'Toyota Hilux'),
(7, 1, 1, '50H97531', 'FRAME-UI-50H97531', 'ENGINE-UI-50H97531', 2025, 'SAN_SANG', 12800.000, 12800.000, 0.000, 284.000, '2026-11-17 01:49:19.000000', 40.000, '2026-11-17 01:49:19.793509', 'data/vehicles/isuzu-npr.jpg', 'Isuzu NPR'),
(8, 1, 2, '51D86420', 'FRAME-UI-51D86420', 'ENGINE-UI-51D86420', 2024, 'SAN_SANG', 18600.000, 18600.000, 0.000, 413.000, '2026-11-17 01:49:19.000000', 40.000, '2026-11-17 01:49:19.796504', 'data/vehicles/toyota-hilux.jpg', 'Toyota Hilux');

-- --------------------------------------------------------

--
-- Table structure for table `yeu_cau_bao_duong`
--

CREATE TABLE `yeu_cau_bao_duong` (
  `ma` bigint(20) UNSIGNED NOT NULL,
  `ma_xe` bigint(20) UNSIGNED NOT NULL,
  `ma_hang_muc` bigint(20) UNSIGNED NOT NULL,
  `ma_ap_dung` bigint(20) UNSIGNED DEFAULT NULL,
  `ma_nguoi_tao` bigint(20) UNSIGNED NOT NULL,
  `ma_nguoi_duyet` bigint(20) UNSIGNED DEFAULT NULL,
  `mo_ta` text NOT NULL,
  `muc_do` enum('BINH_THUONG','KHAN_CAP','MAT_AN_TOAN') NOT NULL DEFAULT 'BINH_THUONG',
  `anh` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`anh`)),
  `trang_thai` enum('CHO_DUYET','CAN_BO_SUNG','TU_CHOI','DA_DUYET','DA_DAT_LICH','DANG_THUC_HIEN','HOAN_TAT','DA_HUY') NOT NULL DEFAULT 'CHO_DUYET',
  `phien_ban` int(10) UNSIGNED NOT NULL DEFAULT 1,
  `khoa_dang_mo` bigint(20) UNSIGNED GENERATED ALWAYS AS (case when `trang_thai` in ('CHO_DUYET','CAN_BO_SUNG','DA_DUYET','DA_DAT_LICH','DANG_THUC_HIEN') then `ma_hang_muc` else NULL end) STORED,
  `tao_luc` datetime(6) NOT NULL DEFAULT current_timestamp(6),
  `hang_muc_khac` varchar(150) NOT NULL DEFAULT ''
) ;

--
-- Dumping data for table `yeu_cau_bao_duong`
--

INSERT INTO `yeu_cau_bao_duong` (`ma`, `ma_xe`, `ma_hang_muc`, `ma_ap_dung`, `ma_nguoi_tao`, `ma_nguoi_duyet`, `mo_ta`, `muc_do`, `anh`, `trang_thai`, `phien_ban`, `tao_luc`, `hang_muc_khac`) VALUES
(1, 3, 2, NULL, 1, 1, 'Kiểm tra tiếng kêu khi đạp phanh.', 'BINH_THUONG', '[{\"url\":\"data\\/maintenance\\/brake.svg\",\"caption\":\"Ảnh minh họa hệ thống phanh — dữ liệu mẫu\"}]', 'DA_DUYET', 2, '2026-11-10 03:56:44.943793', '');

-- --------------------------------------------------------

--
-- Structure for view `v_chi_phi_da_doi_soat`
--
DROP TABLE IF EXISTS `v_chi_phi_da_doi_soat`;

CREATE ALGORITHM=UNDEFINED DEFINER=`root`@`localhost` SQL SECURITY DEFINER VIEW `v_chi_phi_da_doi_soat`  AS SELECT `c`.`ma` AS `ma`, `c`.`ma_xe` AS `ma_xe`, `c`.`ma_loai` AS `ma_loai`, `c`.`ma_lenh` AS `ma_lenh`, `c`.`ma_lan_nap` AS `ma_lan_nap`, `c`.`ma_chung_tu` AS `ma_chung_tu`, `c`.`ma_nguoi_ghi` AS `ma_nguoi_ghi`, `c`.`ma_nguoi_doi_soat` AS `ma_nguoi_doi_soat`, `c`.`ma_nguon` AS `ma_nguon`, `c`.`phat_sinh_luc` AS `phat_sinh_luc`, `c`.`so_tien` AS `so_tien`, `c`.`doi_soat` AS `doi_soat`, `c`.`dien_giai` AS `dien_giai`, `l`.`ky_hieu` AS `loai_chi_phi`, `x`.`bien_so` AS `bien_so`, `x`.`ma_nhom_xe` AS `ma_nhom_xe` FROM ((`chi_phi` `c` join `loai_chi_phi` `l` on(`l`.`ma` = `c`.`ma_loai`)) join `xe` `x` on(`x`.`ma` = `c`.`ma_xe`)) WHERE `c`.`doi_soat` = 1 ;

-- --------------------------------------------------------

--
-- Structure for view `v_giam_sat_xe`
--
DROP TABLE IF EXISTS `v_giam_sat_xe`;

CREATE ALGORITHM=UNDEFINED DEFINER=`root`@`localhost` SQL SECURITY DEFINER VIEW `v_giam_sat_xe`  AS WITH vitri AS (SELECT `b`.`ma` AS `ma`, `b`.`ma_thiet_bi` AS `ma_thiet_bi`, `b`.`ma_xe` AS `ma_xe`, `b`.`ma_ban_tin` AS `ma_ban_tin`, `b`.`do_luc` AS `do_luc`, `b`.`nhan_luc` AS `nhan_luc`, `b`.`odo` AS `odo`, `b`.`gio_van_hanh` AS `gio_van_hanh`, `b`.`vi_do` AS `vi_do`, `b`.`kinh_do` AS `kinh_do`, `b`.`cam_bien` AS `cam_bien`, `b`.`trang_thai` AS `trang_thai`, row_number() over ( partition by `b`.`ma_xe` order by `b`.`do_luc` desc,`b`.`ma` desc) AS `thu_tu` FROM `ban_tin_thiet_bi` AS `b` WHERE `b`.`trang_thai` = 'DA_NHAN' AND `b`.`vi_do` is not null)  SELECT `x`.`ma` AS `ma_xe`, `x`.`bien_so` AS `bien_so`, `x`.`trang_thai` AS `trang_thai`, `x`.`so_km_tich_luy` AS `so_km_tich_luy`, `x`.`gio_van_hanh` AS `gio_van_hanh`, `v`.`vi_do` AS `vi_do`, `v`.`kinh_do` AS `kinh_do`, `v`.`do_luc` AS `vi_tri_luc`, timestampdiff(SECOND,`v`.`do_luc`,utc_timestamp(6)) AS `tuoi_vi_tri_giay`, (select max(`t`.`lan_nhan_cuoi`) from `thiet_bi` `t` where `t`.`ma_xe` = `x`.`ma` and `t`.`hoat_dong` = 1) AS `lan_nhan_cuoi`, CASE WHEN !exists(select 1 from `thiet_bi` `t` where `t`.`ma_xe` = `x`.`ma` AND `t`.`hoat_dong` = 1 limit 1) THEN 'CHUA_GAN_THIET_BI' WHEN (select max(`t`.`lan_nhan_cuoi`) from `thiet_bi` `t` where `t`.`ma_xe` = `x`.`ma` AND `t`.`hoat_dong` = 1) is null THEN 'CHUA_CO_DU_LIEU' WHEN timestampdiff(SECOND,(select max(`t`.`lan_nhan_cuoi`) from `thiet_bi` `t` where `t`.`ma_xe` = `x`.`ma` AND `t`.`hoat_dong` = 1),utc_timestamp(6)) > cast(json_unquote((select `cau_hinh_he_thong`.`gia_tri` from `cau_hinh_he_thong` where `cau_hinh_he_thong`.`khoa` = 'mat_ket_noi_giay')) as unsigned) THEN 'MAT_KET_NOI' ELSE 'CO_KET_NOI' END AS `ket_noi` FROM (`xe` `x` left join `vitri` `v` on(`v`.`ma_xe` = `x`.`ma` and `v`.`thu_tu` = 1)))  ;

-- --------------------------------------------------------

--
-- Structure for view `v_lich_bao_duong`
--
DROP TABLE IF EXISTS `v_lich_bao_duong`;

CREATE ALGORITHM=UNDEFINED DEFINER=`root`@`localhost` SQL SECURITY DEFINER VIEW `v_lich_bao_duong`  AS WITH moc AS (SELECT `a`.`ma` AS `ma_ap_dung`, `a`.`ma_xe` AS `ma_xe`, `a`.`ma_quy_tac` AS `ma_quy_tac`, `a`.`lan_chu_ky` AS `lan_chu_ky`, `q`.`ten` AS `ten`, `q`.`ma_hang_muc` AS `ma_hang_muc`, `x`.`bien_so` AS `bien_so`, `x`.`so_km_tich_luy` AS `so_km_tich_luy`, `x`.`gio_van_hanh` AS `gio_van_hanh`, if(`q`.`chu_ky_km` is null,NULL,`a`.`moc_km` + `q`.`chu_ky_km`) AS `den_km`, if(`q`.`chu_ky_gio` is null,NULL,`a`.`moc_gio` + `q`.`chu_ky_gio`) AS `den_gio`, if(`q`.`chu_ky_thang` is null,NULL,`a`.`moc_ngay` + interval `q`.`chu_ky_thang` month) AS `den_ngay`, `q`.`nhac_truoc_km` AS `nhac_truoc_km`, `q`.`nhac_truoc_gio` AS `nhac_truoc_gio`, `q`.`nhac_truoc_ngay` AS `nhac_truoc_ngay`, `q`.`chu_ky_km` is not null and `a`.`moc_km` is null or `q`.`chu_ky_gio` is not null and (`a`.`moc_gio` is null or `x`.`gio_van_hanh` is null) or `q`.`chu_ky_thang` is not null and `a`.`moc_ngay` is null AS `thieu_du_lieu` FROM ((`ap_dung_bao_duong` `a` join `quy_tac_bao_duong` `q` on(`q`.`ma` = `a`.`ma_quy_tac`)) join `xe` `x` on(`x`.`ma` = `a`.`ma_xe`)) WHERE `a`.`hoat_dong` = 1 AND `x`.`trang_thai` <> 'NGUNG_SU_DUNG') SELECT `moc`.`ma_ap_dung` AS `ma_ap_dung`, `moc`.`ma_xe` AS `ma_xe`, `moc`.`ma_quy_tac` AS `ma_quy_tac`, `moc`.`lan_chu_ky` AS `lan_chu_ky`, `moc`.`ten` AS `ten`, `moc`.`ma_hang_muc` AS `ma_hang_muc`, `moc`.`bien_so` AS `bien_so`, `moc`.`so_km_tich_luy` AS `so_km_tich_luy`, `moc`.`gio_van_hanh` AS `gio_van_hanh`, `moc`.`den_km` AS `den_km`, `moc`.`den_gio` AS `den_gio`, `moc`.`den_ngay` AS `den_ngay`, `moc`.`nhac_truoc_km` AS `nhac_truoc_km`, `moc`.`nhac_truoc_gio` AS `nhac_truoc_gio`, `moc`.`nhac_truoc_ngay` AS `nhac_truoc_ngay`, `moc`.`thieu_du_lieu` AS `thieu_du_lieu`, CASE WHEN `moc`.`so_km_tich_luy` > `moc`.`den_km` OR `moc`.`gio_van_hanh` > `moc`.`den_gio` OR utc_date() > `moc`.`den_ngay` THEN 'QUA_HAN' WHEN `moc`.`so_km_tich_luy` >= `moc`.`den_km` OR `moc`.`gio_van_hanh` >= `moc`.`den_gio` OR utc_date() >= `moc`.`den_ngay` THEN 'DEN_HAN' WHEN `moc`.`so_km_tich_luy` >= `moc`.`den_km` - `moc`.`nhac_truoc_km` OR `moc`.`gio_van_hanh` >= `moc`.`den_gio` - `moc`.`nhac_truoc_gio` OR utc_date() >= `moc`.`den_ngay` - interval `moc`.`nhac_truoc_ngay` day THEN 'GAN_HAN' WHEN `moc`.`thieu_du_lieu` THEN 'THIEU_DU_LIEU' ELSE 'CHUA_DEN_HAN' END AS `muc_canh_bao` FROM `moc``moc`  ;

-- --------------------------------------------------------

--
-- Structure for view `v_tieu_hao_nhien_lieu`
--
DROP TABLE IF EXISTS `v_tieu_hao_nhien_lieu`;

CREATE ALGORITHM=UNDEFINED DEFINER=`root`@`localhost` SQL SECURITY DEFINER VIEW `v_tieu_hao_nhien_lieu`  AS WITH moc AS (SELECT `nap_nhien_lieu`.`ma_xe` AS `ma_xe`, `nap_nhien_lieu`.`ma` AS `ma_moc_dau`, `nap_nhien_lieu`.`nap_luc` AS `tu_luc`, `nap_nhien_lieu`.`so_km_tich_luy` AS `km_dau`, lead(`nap_nhien_lieu`.`ma`,1) over ( partition by `nap_nhien_lieu`.`ma_xe` order by `nap_nhien_lieu`.`nap_luc`,`nap_nhien_lieu`.`ma`) AS `ma_moc_cuoi`, lead(`nap_nhien_lieu`.`nap_luc`,1) over ( partition by `nap_nhien_lieu`.`ma_xe` order by `nap_nhien_lieu`.`nap_luc`,`nap_nhien_lieu`.`ma`) AS `den_luc`, lead(`nap_nhien_lieu`.`so_km_tich_luy`,1) over ( partition by `nap_nhien_lieu`.`ma_xe` order by `nap_nhien_lieu`.`nap_luc`,`nap_nhien_lieu`.`ma`) AS `km_cuoi` FROM `nap_nhien_lieu` WHERE `nap_nhien_lieu`.`day_binh` = 1) SELECT `m`.`ma_xe` AS `ma_xe`, `m`.`ma_moc_dau` AS `ma_moc_dau`, `m`.`ma_moc_cuoi` AS `ma_moc_cuoi`, `m`.`tu_luc` AS `tu_luc`, `m`.`den_luc` AS `den_luc`, `m`.`km_dau` AS `km_dau`, `m`.`km_cuoi` AS `km_cuoi`, `m`.`km_cuoi`- `m`.`km_dau` AS `quang_duong`, (select sum(`n`.`so_lit`) from `nap_nhien_lieu` `n` where `n`.`ma_xe` = `m`.`ma_xe` and `n`.`nap_luc` > `m`.`tu_luc` and `n`.`nap_luc` <= `m`.`den_luc`) AS `tong_lit`, CASE WHEN `m`.`km_cuoi` > `m`.`km_dau` THEN round(100 * (select sum(`n`.`so_lit`) from `nap_nhien_lieu` `n` where `n`.`ma_xe` = `m`.`ma_xe` and `n`.`nap_luc` > `m`.`tu_luc` and `n`.`nap_luc` <= `m`.`den_luc`) / (`m`.`km_cuoi` - `m`.`km_dau`),3) ELSE NULL END AS `lit_tren_100_km`, CASE WHEN `m`.`ma_moc_cuoi` is null THEN 'CHUA_DU_HAI_MOC' WHEN `m`.`km_cuoi` <= `m`.`km_dau` THEN 'SO_KM_KHONG_HOP_LE' ELSE 'DU_DU_LIEU' END AS `danh_gia` FROM `moc` AS `m``m`  ;

--
-- Indexes for dumped tables
--

--
-- Indexes for table `ap_dung_bao_duong`
--
ALTER TABLE `ap_dung_bao_duong`
  ADD PRIMARY KEY (`ma`),
  ADD UNIQUE KEY `uq_ap_dung_bao_duong_1` (`ma_xe`,`ma_quy_tac`),
  ADD UNIQUE KEY `uq_ap_dung_bao_duong_2` (`ma`,`ma_xe`),
  ADD KEY `fk_ap_dung_bao_duong_2` (`ma_quy_tac`);

--
-- Indexes for table `ban_tin_thiet_bi`
--
ALTER TABLE `ban_tin_thiet_bi`
  ADD PRIMARY KEY (`ma`),
  ADD UNIQUE KEY `uq_ban_tin_thiet_bi_1` (`ma_thiet_bi`,`ma_ban_tin`),
  ADD UNIQUE KEY `uq_ban_tin_thiet_bi_2` (`ma`,`ma_xe`),
  ADD KEY `fk_ban_tin_thiet_bi_1` (`ma_thiet_bi`,`ma_xe`),
  ADD KEY `ix_ban_tin_thiet_bi_1` (`ma_xe`,`do_luc`),
  ADD KEY `ix_ban_tin_thiet_bi_2` (`nhan_luc`);

--
-- Indexes for table `canh_bao`
--
ALTER TABLE `canh_bao`
  ADD PRIMARY KEY (`ma`),
  ADD UNIQUE KEY `uq_canh_bao_1` (`khoa_chong_trung`),
  ADD KEY `fk_canh_bao_2` (`ma_ap_dung`,`ma_xe`),
  ADD KEY `ix_canh_bao_1` (`ma_xe`,`da_dong`,`tao_luc`);

--
-- Indexes for table `cau_hinh_he_thong`
--
ALTER TABLE `cau_hinh_he_thong`
  ADD PRIMARY KEY (`khoa`),
  ADD KEY `fk_cau_hinh_he_thong_1` (`ma_nguoi_sua`);

--
-- Indexes for table `chi_phi`
--
ALTER TABLE `chi_phi`
  ADD PRIMARY KEY (`ma`),
  ADD UNIQUE KEY `uq_chi_phi_1` (`ma_nguon`),
  ADD UNIQUE KEY `uq_chi_phi_2` (`ma_lan_nap`),
  ADD UNIQUE KEY `uq_chi_phi_3` (`ma_xe`,`ma_chung_tu`),
  ADD KEY `fk_chi_phi_2` (`ma_loai`),
  ADD KEY `fk_chi_phi_3` (`ma_lenh`,`ma_xe`),
  ADD KEY `fk_chi_phi_4` (`ma_lan_nap`,`ma_xe`),
  ADD KEY `fk_chi_phi_5` (`ma_chung_tu`,`ma_xe`),
  ADD KEY `fk_chi_phi_6` (`ma_nguoi_ghi`),
  ADD KEY `fk_chi_phi_7` (`ma_nguoi_doi_soat`),
  ADD KEY `ix_chi_phi_1` (`ma_xe`,`doi_soat`,`phat_sinh_luc`);

--
-- Indexes for table `chi_tiet_bao_duong`
--
ALTER TABLE `chi_tiet_bao_duong`
  ADD PRIMARY KEY (`ma`),
  ADD KEY `fk_chi_tiet_bao_duong_1` (`ma_lenh`);

--
-- Indexes for table `chung_tu`
--
ALTER TABLE `chung_tu`
  ADD PRIMARY KEY (`ma`),
  ADD UNIQUE KEY `uq_chung_tu_1` (`loai`,`ben_phat_hanh`,`so_chung_tu`),
  ADD UNIQUE KEY `uq_chung_tu_2` (`ma`,`ma_xe`),
  ADD KEY `fk_chung_tu_1` (`ma_xe`),
  ADD KEY `fk_chung_tu_2` (`ma_lenh`,`ma_xe`),
  ADD KEY `fk_chung_tu_3` (`ma_lan_nap`,`ma_xe`),
  ADD KEY `fk_chung_tu_4` (`ma_nguoi_luu`);

--
-- Indexes for table `dieu_chinh_cong_to`
--
ALTER TABLE `dieu_chinh_cong_to`
  ADD PRIMARY KEY (`ma`),
  ADD KEY `fk_dieu_chinh_cong_to_1` (`ma_xe`),
  ADD KEY `fk_dieu_chinh_cong_to_2` (`ma_nguoi_duyet`);

--
-- Indexes for table `dieu_kien_giay_phep`
--
ALTER TABLE `dieu_kien_giay_phep`
  ADD PRIMARY KEY (`ma_loai_xe`,`hang_duoc_phep`);

--
-- Indexes for table `dong_bo_ke_toan`
--
ALTER TABLE `dong_bo_ke_toan`
  ADD PRIMARY KEY (`ma`),
  ADD UNIQUE KEY `uq_dong_bo_ke_toan_1` (`ma_giao_dich`),
  ADD UNIQUE KEY `uq_dong_bo_ke_toan_2` (`ma_chi_phi`,`he_thong`);

--
-- Indexes for table `gara`
--
ALTER TABLE `gara`
  ADD PRIMARY KEY (`ma`);

--
-- Indexes for table `giay_phep_lai_xe`
--
ALTER TABLE `giay_phep_lai_xe`
  ADD PRIMARY KEY (`ma`),
  ADD UNIQUE KEY `uq_giay_phep_lai_xe_1` (`ma_tai_xe`,`so_giay_phep`,`hang`),
  ADD KEY `ix_giay_phep_lai_xe_1` (`ma_tai_xe`,`hang`,`ngay_het_han`);

--
-- Indexes for table `giay_to_xe`
--
ALTER TABLE `giay_to_xe`
  ADD PRIMARY KEY (`ma`),
  ADD UNIQUE KEY `uq_giay_to_xe_1` (`ma_xe`,`loai`,`so_giay_to`),
  ADD KEY `ix_giay_to_xe_1` (`ngay_het_han`);

--
-- Indexes for table `gia_tri_xe`
--
ALTER TABLE `gia_tri_xe`
  ADD PRIMARY KEY (`ma`),
  ADD UNIQUE KEY `uq_gia_tri_xe_1` (`ma_xe`,`ngay_dinh_gia`),
  ADD KEY `fk_gia_tri_xe_2` (`ma_nguoi_ghi`);

--
-- Indexes for table `hang_muc_bao_duong`
--
ALTER TABLE `hang_muc_bao_duong`
  ADD PRIMARY KEY (`ma`),
  ADD UNIQUE KEY `uq_hang_muc_bao_duong_1` (`ten`);

--
-- Indexes for table `hang_muc_hoan_tat`
--
ALTER TABLE `hang_muc_hoan_tat`
  ADD PRIMARY KEY (`ma_lenh`,`ma_ap_dung`),
  ADD KEY `fk_hang_muc_hoan_tat_1` (`ma_lenh`,`ma_xe`),
  ADD KEY `fk_hang_muc_hoan_tat_2` (`ma_ap_dung`,`ma_xe`);

--
-- Indexes for table `kiem_tra_xe`
--
ALTER TABLE `kiem_tra_xe`
  ADD PRIMARY KEY (`ma`),
  ADD KEY `fk_kiem_tra_xe_2` (`ma_phan_cong`,`ma_xe`),
  ADD KEY `fk_kiem_tra_xe_3` (`ma_nguoi_bao`),
  ADD KEY `fk_kiem_tra_xe_4` (`ma_nguoi_xu_ly`),
  ADD KEY `ix_kiem_tra_xe_1` (`ma_xe`,`mat_an_toan`,`da_xu_ly`);

--
-- Indexes for table `lan_gui_thong_bao`
--
ALTER TABLE `lan_gui_thong_bao`
  ADD PRIMARY KEY (`ma`),
  ADD UNIQUE KEY `uq_lan_gui_thong_bao_1` (`ma_thong_bao`,`kenh`,`lan_thu`),
  ADD KEY `ix_lan_gui_thong_bao_1` (`trang_thai`,`thu_lai_luc`);

--
-- Indexes for table `lenh_bao_duong`
--
ALTER TABLE `lenh_bao_duong`
  ADD PRIMARY KEY (`ma`),
  ADD UNIQUE KEY `uq_lenh_bao_duong_1` (`ma_yeu_cau`),
  ADD UNIQUE KEY `uq_lenh_bao_duong_2` (`ma`,`ma_xe`),
  ADD KEY `fk_lenh_bao_duong_1` (`ma_lich_hen`,`ma_yeu_cau`,`ma_xe`,`ma_gara`),
  ADD KEY `fk_lenh_bao_duong_2` (`ma_nguoi_tiep_nhan`),
  ADD KEY `fk_lenh_bao_duong_3` (`ma_nguoi_xac_nhan`);

--
-- Indexes for table `lich_hen_gara`
--
ALTER TABLE `lich_hen_gara`
  ADD PRIMARY KEY (`ma`),
  ADD UNIQUE KEY `uq_lich_hen_gara_2` (`ma`,`ma_xe`,`ma_gara`),
  ADD UNIQUE KEY `uq_lich_hen_gara_3` (`ma`,`ma_yeu_cau`,`ma_xe`,`ma_gara`),
  ADD UNIQUE KEY `uq_lich_hen_gara_1` (`khoa_hieu_luc`),
  ADD KEY `fk_lich_hen_gara_1` (`ma_yeu_cau`,`ma_xe`),
  ADD KEY `fk_lich_hen_gara_2` (`ma_gara`),
  ADD KEY `fk_lich_hen_gara_3` (`ma_nguoi_chot`),
  ADD KEY `fk_lich_hen_gara_4` (`ma_nguoi_xac_nhan`),
  ADD KEY `ix_lich_hen_gara_1` (`ma_xe`,`trang_thai`,`bat_dau`,`ket_thuc`);

--
-- Indexes for table `lich_su_phe_duyet`
--
ALTER TABLE `lich_su_phe_duyet`
  ADD PRIMARY KEY (`ma`),
  ADD UNIQUE KEY `uq_lich_su_phe_duyet_1` (`ma_yeu_cau`,`phien_ban`),
  ADD KEY `fk_lich_su_phe_duyet_2` (`ma_nguoi_duyet`);

--
-- Indexes for table `loai_chi_phi`
--
ALTER TABLE `loai_chi_phi`
  ADD PRIMARY KEY (`ma`),
  ADD UNIQUE KEY `uq_loai_chi_phi_1` (`ky_hieu`);

--
-- Indexes for table `loai_xe`
--
ALTER TABLE `loai_xe`
  ADD PRIMARY KEY (`ma`),
  ADD UNIQUE KEY `uq_loai_xe_1` (`ten`);

--
-- Indexes for table `nap_nhien_lieu`
--
ALTER TABLE `nap_nhien_lieu`
  ADD PRIMARY KEY (`ma`),
  ADD UNIQUE KEY `uq_nap_nhien_lieu_1` (`ma_nguon`),
  ADD UNIQUE KEY `uq_nap_nhien_lieu_2` (`ma`,`ma_xe`),
  ADD UNIQUE KEY `uq_nap_nhien_lieu_3` (`ma_xe`,`nap_luc`),
  ADD KEY `fk_nap_nhien_lieu_2` (`ma_nguoi_ghi`),
  ADD KEY `ix_nap_nhien_lieu_1` (`ma_xe`,`day_binh`,`nap_luc`);

--
-- Indexes for table `nhat_ky_he_thong`
--
ALTER TABLE `nhat_ky_he_thong`
  ADD PRIMARY KEY (`ma`),
  ADD KEY `fk_nhat_ky_he_thong_1` (`ma_tai_khoan`),
  ADD KEY `ix_nhat_ky_he_thong_1` (`bang_du_lieu`,`ma_ban_ghi`,`thuc_hien_luc`);

--
-- Indexes for table `nhat_ky_quang_duong`
--
ALTER TABLE `nhat_ky_quang_duong`
  ADD PRIMARY KEY (`ma`),
  ADD UNIQUE KEY `uq_nhat_ky_quang_duong_1` (`ma_xe`,`do_luc`),
  ADD UNIQUE KEY `uq_nhat_ky_quang_duong_2` (`ma_ban_tin`),
  ADD KEY `fk_nhat_ky_quang_duong_2` (`ma_phan_cong`,`ma_xe`),
  ADD KEY `fk_nhat_ky_quang_duong_3` (`ma_ban_tin`,`ma_xe`),
  ADD KEY `fk_nhat_ky_quang_duong_4` (`ma_nguoi_ghi`);

--
-- Indexes for table `nhom_xe`
--
ALTER TABLE `nhom_xe`
  ADD PRIMARY KEY (`ma`),
  ADD UNIQUE KEY `uq_nhom_xe_1` (`ten`);

--
-- Indexes for table `pham_vi_nhom_xe`
--
ALTER TABLE `pham_vi_nhom_xe`
  ADD PRIMARY KEY (`ma_tai_khoan`,`ma_nhom_xe`),
  ADD KEY `fk_pham_vi_nhom_xe_2` (`ma_nhom_xe`);

--
-- Indexes for table `phan_cong`
--
ALTER TABLE `phan_cong`
  ADD PRIMARY KEY (`ma`),
  ADD UNIQUE KEY `uq_phan_cong_1` (`ma`,`ma_xe`),
  ADD KEY `fk_phan_cong_3` (`ma_nguoi_tao`),
  ADD KEY `ix_phan_cong_1` (`ma_xe`,`trang_thai`,`bat_dau`,`ket_thuc`),
  ADD KEY `ix_phan_cong_2` (`ma_tai_xe`,`trang_thai`,`bat_dau`,`ket_thuc`);

--
-- Indexes for table `quyen`
--
ALTER TABLE `quyen`
  ADD PRIMARY KEY (`ma`),
  ADD UNIQUE KEY `uq_quyen_1` (`ky_hieu`);

--
-- Indexes for table `quy_tac_bao_duong`
--
ALTER TABLE `quy_tac_bao_duong`
  ADD PRIMARY KEY (`ma`),
  ADD KEY `fk_quy_tac_bao_duong_1` (`ma_hang_muc`);

--
-- Indexes for table `tai_khoan`
--
ALTER TABLE `tai_khoan`
  ADD PRIMARY KEY (`ma`),
  ADD UNIQUE KEY `uq_tai_khoan_1` (`ten_dang_nhap`),
  ADD UNIQUE KEY `uq_tai_khoan_2` (`thu_dien_tu`),
  ADD KEY `fk_tai_khoan_1` (`ma_gara`),
  ADD KEY `fk_tai_khoan_2` (`ma_nguoi_duyet`);

--
-- Indexes for table `tai_khoan_vai_tro`
--
ALTER TABLE `tai_khoan_vai_tro`
  ADD PRIMARY KEY (`ma_tai_khoan`,`ma_vai_tro`),
  ADD KEY `fk_tai_khoan_vai_tro_2` (`ma_vai_tro`),
  ADD KEY `fk_tai_khoan_vai_tro_3` (`ma_nguoi_cap`);

--
-- Indexes for table `tai_xe`
--
ALTER TABLE `tai_xe`
  ADD PRIMARY KEY (`ma`),
  ADD UNIQUE KEY `uq_tai_xe_1` (`ma_tai_khoan`),
  ADD KEY `fk_tai_xe_1` (`ma_nhom_xe`);

--
-- Indexes for table `thanh_vien_quan_ly`
--
ALTER TABLE `thanh_vien_quan_ly`
  ADD PRIMARY KEY (`ma_thanh_vien`),
  ADD KEY `ix_thanh_vien_quan_ly` (`ma_quan_ly`);

--
-- Indexes for table `thiet_bi`
--
ALTER TABLE `thiet_bi`
  ADD PRIMARY KEY (`ma`),
  ADD UNIQUE KEY `uq_thiet_bi_1` (`so_seri`),
  ADD UNIQUE KEY `uq_thiet_bi_2` (`ma`,`ma_xe`),
  ADD KEY `fk_thiet_bi_1` (`ma_xe`);

--
-- Indexes for table `thong_bao`
--
ALTER TABLE `thong_bao`
  ADD PRIMARY KEY (`ma`),
  ADD UNIQUE KEY `uq_thong_bao_1` (`ma_nguoi_nhan`,`khoa_chong_trung`),
  ADD KEY `fk_thong_bao_2` (`ma_canh_bao`),
  ADD KEY `fk_thong_bao_3` (`ma_phan_cong`),
  ADD KEY `fk_thong_bao_4` (`ma_yeu_cau`),
  ADD KEY `ix_thong_bao_1` (`ma_nguoi_nhan`,`da_doc`,`tao_luc`);

--
-- Indexes for table `vai_tro`
--
ALTER TABLE `vai_tro`
  ADD PRIMARY KEY (`ma`),
  ADD UNIQUE KEY `uq_vai_tro_1` (`ky_hieu`);

--
-- Indexes for table `vai_tro_quyen`
--
ALTER TABLE `vai_tro_quyen`
  ADD PRIMARY KEY (`ma_vai_tro`,`ma_quyen`),
  ADD KEY `fk_vai_tro_quyen_2` (`ma_quyen`);

--
-- Indexes for table `xe`
--
ALTER TABLE `xe`
  ADD PRIMARY KEY (`ma`),
  ADD UNIQUE KEY `uq_xe_1` (`bien_so`),
  ADD UNIQUE KEY `uq_xe_2` (`so_khung`),
  ADD KEY `ix_xe_1` (`ma_nhom_xe`,`trang_thai`),
  ADD KEY `ix_xe_2` (`ma_loai_xe`,`trang_thai`),
  ADD KEY `ix_xe_3` (`so_may`);

--
-- Indexes for table `yeu_cau_bao_duong`
--
ALTER TABLE `yeu_cau_bao_duong`
  ADD PRIMARY KEY (`ma`),
  ADD UNIQUE KEY `uq_yeu_cau_bao_duong_1` (`ma`,`ma_xe`),
  ADD UNIQUE KEY `uq_yeu_cau_bao_duong_2` (`ma_xe`,`khoa_dang_mo`,`hang_muc_khac`),
  ADD KEY `fk_yeu_cau_bao_duong_2` (`ma_hang_muc`),
  ADD KEY `fk_yeu_cau_bao_duong_3` (`ma_ap_dung`,`ma_xe`),
  ADD KEY `fk_yeu_cau_bao_duong_4` (`ma_nguoi_tao`),
  ADD KEY `fk_yeu_cau_bao_duong_5` (`ma_nguoi_duyet`),
  ADD KEY `ix_yeu_cau_bao_duong_1` (`trang_thai`,`tao_luc`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `ap_dung_bao_duong`
--
ALTER TABLE `ap_dung_bao_duong`
  MODIFY `ma` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `ban_tin_thiet_bi`
--
ALTER TABLE `ban_tin_thiet_bi`
  MODIFY `ma` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `canh_bao`
--
ALTER TABLE `canh_bao`
  MODIFY `ma` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `chi_phi`
--
ALTER TABLE `chi_phi`
  MODIFY `ma` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `chi_tiet_bao_duong`
--
ALTER TABLE `chi_tiet_bao_duong`
  MODIFY `ma` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `chung_tu`
--
ALTER TABLE `chung_tu`
  MODIFY `ma` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `dieu_chinh_cong_to`
--
ALTER TABLE `dieu_chinh_cong_to`
  MODIFY `ma` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `dong_bo_ke_toan`
--
ALTER TABLE `dong_bo_ke_toan`
  MODIFY `ma` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `gara`
--
ALTER TABLE `gara`
  MODIFY `ma` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `giay_phep_lai_xe`
--
ALTER TABLE `giay_phep_lai_xe`
  MODIFY `ma` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `giay_to_xe`
--
ALTER TABLE `giay_to_xe`
  MODIFY `ma` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `gia_tri_xe`
--
ALTER TABLE `gia_tri_xe`
  MODIFY `ma` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `hang_muc_bao_duong`
--
ALTER TABLE `hang_muc_bao_duong`
  MODIFY `ma` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT for table `kiem_tra_xe`
--
ALTER TABLE `kiem_tra_xe`
  MODIFY `ma` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `lan_gui_thong_bao`
--
ALTER TABLE `lan_gui_thong_bao`
  MODIFY `ma` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `lenh_bao_duong`
--
ALTER TABLE `lenh_bao_duong`
  MODIFY `ma` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `lich_hen_gara`
--
ALTER TABLE `lich_hen_gara`
  MODIFY `ma` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `lich_su_phe_duyet`
--
ALTER TABLE `lich_su_phe_duyet`
  MODIFY `ma` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `loai_chi_phi`
--
ALTER TABLE `loai_chi_phi`
  MODIFY `ma` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT for table `loai_xe`
--
ALTER TABLE `loai_xe`
  MODIFY `ma` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `nap_nhien_lieu`
--
ALTER TABLE `nap_nhien_lieu`
  MODIFY `ma` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `nhat_ky_he_thong`
--
ALTER TABLE `nhat_ky_he_thong`
  MODIFY `ma` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=286;

--
-- AUTO_INCREMENT for table `nhat_ky_quang_duong`
--
ALTER TABLE `nhat_ky_quang_duong`
  MODIFY `ma` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `nhom_xe`
--
ALTER TABLE `nhom_xe`
  MODIFY `ma` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `phan_cong`
--
ALTER TABLE `phan_cong`
  MODIFY `ma` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `quyen`
--
ALTER TABLE `quyen`
  MODIFY `ma` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=10;

--
-- AUTO_INCREMENT for table `quy_tac_bao_duong`
--
ALTER TABLE `quy_tac_bao_duong`
  MODIFY `ma` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `tai_khoan`
--
ALTER TABLE `tai_khoan`
  MODIFY `ma` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `tai_xe`
--
ALTER TABLE `tai_xe`
  MODIFY `ma` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `thiet_bi`
--
ALTER TABLE `thiet_bi`
  MODIFY `ma` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `thong_bao`
--
ALTER TABLE `thong_bao`
  MODIFY `ma` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `vai_tro`
--
ALTER TABLE `vai_tro`
  MODIFY `ma` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `xe`
--
ALTER TABLE `xe`
  MODIFY `ma` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `yeu_cau_bao_duong`
--
ALTER TABLE `yeu_cau_bao_duong`
  MODIFY `ma` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `ap_dung_bao_duong`
--
ALTER TABLE `ap_dung_bao_duong`
  ADD CONSTRAINT `fk_ap_dung_bao_duong_1` FOREIGN KEY (`ma_xe`) REFERENCES `xe` (`ma`),
  ADD CONSTRAINT `fk_ap_dung_bao_duong_2` FOREIGN KEY (`ma_quy_tac`) REFERENCES `quy_tac_bao_duong` (`ma`);

--
-- Constraints for table `ban_tin_thiet_bi`
--
ALTER TABLE `ban_tin_thiet_bi`
  ADD CONSTRAINT `fk_ban_tin_thiet_bi_1` FOREIGN KEY (`ma_thiet_bi`,`ma_xe`) REFERENCES `thiet_bi` (`ma`, `ma_xe`);

--
-- Constraints for table `canh_bao`
--
ALTER TABLE `canh_bao`
  ADD CONSTRAINT `fk_canh_bao_1` FOREIGN KEY (`ma_xe`) REFERENCES `xe` (`ma`),
  ADD CONSTRAINT `fk_canh_bao_2` FOREIGN KEY (`ma_ap_dung`,`ma_xe`) REFERENCES `ap_dung_bao_duong` (`ma`, `ma_xe`);

--
-- Constraints for table `cau_hinh_he_thong`
--
ALTER TABLE `cau_hinh_he_thong`
  ADD CONSTRAINT `fk_cau_hinh_he_thong_1` FOREIGN KEY (`ma_nguoi_sua`) REFERENCES `tai_khoan` (`ma`);

--
-- Constraints for table `chi_phi`
--
ALTER TABLE `chi_phi`
  ADD CONSTRAINT `fk_chi_phi_1` FOREIGN KEY (`ma_xe`) REFERENCES `xe` (`ma`),
  ADD CONSTRAINT `fk_chi_phi_2` FOREIGN KEY (`ma_loai`) REFERENCES `loai_chi_phi` (`ma`),
  ADD CONSTRAINT `fk_chi_phi_3` FOREIGN KEY (`ma_lenh`,`ma_xe`) REFERENCES `lenh_bao_duong` (`ma`, `ma_xe`),
  ADD CONSTRAINT `fk_chi_phi_4` FOREIGN KEY (`ma_lan_nap`,`ma_xe`) REFERENCES `nap_nhien_lieu` (`ma`, `ma_xe`),
  ADD CONSTRAINT `fk_chi_phi_5` FOREIGN KEY (`ma_chung_tu`,`ma_xe`) REFERENCES `chung_tu` (`ma`, `ma_xe`),
  ADD CONSTRAINT `fk_chi_phi_6` FOREIGN KEY (`ma_nguoi_ghi`) REFERENCES `tai_khoan` (`ma`),
  ADD CONSTRAINT `fk_chi_phi_7` FOREIGN KEY (`ma_nguoi_doi_soat`) REFERENCES `tai_khoan` (`ma`);

--
-- Constraints for table `chi_tiet_bao_duong`
--
ALTER TABLE `chi_tiet_bao_duong`
  ADD CONSTRAINT `fk_chi_tiet_bao_duong_1` FOREIGN KEY (`ma_lenh`) REFERENCES `lenh_bao_duong` (`ma`);

--
-- Constraints for table `chung_tu`
--
ALTER TABLE `chung_tu`
  ADD CONSTRAINT `fk_chung_tu_1` FOREIGN KEY (`ma_xe`) REFERENCES `xe` (`ma`),
  ADD CONSTRAINT `fk_chung_tu_2` FOREIGN KEY (`ma_lenh`,`ma_xe`) REFERENCES `lenh_bao_duong` (`ma`, `ma_xe`),
  ADD CONSTRAINT `fk_chung_tu_3` FOREIGN KEY (`ma_lan_nap`,`ma_xe`) REFERENCES `nap_nhien_lieu` (`ma`, `ma_xe`),
  ADD CONSTRAINT `fk_chung_tu_4` FOREIGN KEY (`ma_nguoi_luu`) REFERENCES `tai_khoan` (`ma`);

--
-- Constraints for table `dieu_chinh_cong_to`
--
ALTER TABLE `dieu_chinh_cong_to`
  ADD CONSTRAINT `fk_dieu_chinh_cong_to_1` FOREIGN KEY (`ma_xe`) REFERENCES `xe` (`ma`),
  ADD CONSTRAINT `fk_dieu_chinh_cong_to_2` FOREIGN KEY (`ma_nguoi_duyet`) REFERENCES `tai_khoan` (`ma`);

--
-- Constraints for table `dieu_kien_giay_phep`
--
ALTER TABLE `dieu_kien_giay_phep`
  ADD CONSTRAINT `fk_dieu_kien_giay_phep_1` FOREIGN KEY (`ma_loai_xe`) REFERENCES `loai_xe` (`ma`);

--
-- Constraints for table `dong_bo_ke_toan`
--
ALTER TABLE `dong_bo_ke_toan`
  ADD CONSTRAINT `fk_dong_bo_ke_toan_1` FOREIGN KEY (`ma_chi_phi`) REFERENCES `chi_phi` (`ma`);

--
-- Constraints for table `giay_phep_lai_xe`
--
ALTER TABLE `giay_phep_lai_xe`
  ADD CONSTRAINT `fk_giay_phep_lai_xe_1` FOREIGN KEY (`ma_tai_xe`) REFERENCES `tai_xe` (`ma`);

--
-- Constraints for table `giay_to_xe`
--
ALTER TABLE `giay_to_xe`
  ADD CONSTRAINT `fk_giay_to_xe_1` FOREIGN KEY (`ma_xe`) REFERENCES `xe` (`ma`);

--
-- Constraints for table `gia_tri_xe`
--
ALTER TABLE `gia_tri_xe`
  ADD CONSTRAINT `fk_gia_tri_xe_1` FOREIGN KEY (`ma_xe`) REFERENCES `xe` (`ma`),
  ADD CONSTRAINT `fk_gia_tri_xe_2` FOREIGN KEY (`ma_nguoi_ghi`) REFERENCES `tai_khoan` (`ma`);

--
-- Constraints for table `hang_muc_hoan_tat`
--
ALTER TABLE `hang_muc_hoan_tat`
  ADD CONSTRAINT `fk_hang_muc_hoan_tat_1` FOREIGN KEY (`ma_lenh`,`ma_xe`) REFERENCES `lenh_bao_duong` (`ma`, `ma_xe`),
  ADD CONSTRAINT `fk_hang_muc_hoan_tat_2` FOREIGN KEY (`ma_ap_dung`,`ma_xe`) REFERENCES `ap_dung_bao_duong` (`ma`, `ma_xe`);

--
-- Constraints for table `kiem_tra_xe`
--
ALTER TABLE `kiem_tra_xe`
  ADD CONSTRAINT `fk_kiem_tra_xe_1` FOREIGN KEY (`ma_xe`) REFERENCES `xe` (`ma`),
  ADD CONSTRAINT `fk_kiem_tra_xe_2` FOREIGN KEY (`ma_phan_cong`,`ma_xe`) REFERENCES `phan_cong` (`ma`, `ma_xe`),
  ADD CONSTRAINT `fk_kiem_tra_xe_3` FOREIGN KEY (`ma_nguoi_bao`) REFERENCES `tai_khoan` (`ma`),
  ADD CONSTRAINT `fk_kiem_tra_xe_4` FOREIGN KEY (`ma_nguoi_xu_ly`) REFERENCES `tai_khoan` (`ma`);

--
-- Constraints for table `lan_gui_thong_bao`
--
ALTER TABLE `lan_gui_thong_bao`
  ADD CONSTRAINT `fk_lan_gui_thong_bao_1` FOREIGN KEY (`ma_thong_bao`) REFERENCES `thong_bao` (`ma`);

--
-- Constraints for table `lenh_bao_duong`
--
ALTER TABLE `lenh_bao_duong`
  ADD CONSTRAINT `fk_lenh_bao_duong_1` FOREIGN KEY (`ma_lich_hen`,`ma_yeu_cau`,`ma_xe`,`ma_gara`) REFERENCES `lich_hen_gara` (`ma`, `ma_yeu_cau`, `ma_xe`, `ma_gara`),
  ADD CONSTRAINT `fk_lenh_bao_duong_2` FOREIGN KEY (`ma_nguoi_tiep_nhan`) REFERENCES `tai_khoan` (`ma`),
  ADD CONSTRAINT `fk_lenh_bao_duong_3` FOREIGN KEY (`ma_nguoi_xac_nhan`) REFERENCES `tai_khoan` (`ma`);

--
-- Constraints for table `lich_hen_gara`
--
ALTER TABLE `lich_hen_gara`
  ADD CONSTRAINT `fk_lich_hen_gara_1` FOREIGN KEY (`ma_yeu_cau`,`ma_xe`) REFERENCES `yeu_cau_bao_duong` (`ma`, `ma_xe`),
  ADD CONSTRAINT `fk_lich_hen_gara_2` FOREIGN KEY (`ma_gara`) REFERENCES `gara` (`ma`),
  ADD CONSTRAINT `fk_lich_hen_gara_3` FOREIGN KEY (`ma_nguoi_chot`) REFERENCES `tai_khoan` (`ma`),
  ADD CONSTRAINT `fk_lich_hen_gara_4` FOREIGN KEY (`ma_nguoi_xac_nhan`) REFERENCES `tai_khoan` (`ma`);

--
-- Constraints for table `lich_su_phe_duyet`
--
ALTER TABLE `lich_su_phe_duyet`
  ADD CONSTRAINT `fk_lich_su_phe_duyet_1` FOREIGN KEY (`ma_yeu_cau`) REFERENCES `yeu_cau_bao_duong` (`ma`),
  ADD CONSTRAINT `fk_lich_su_phe_duyet_2` FOREIGN KEY (`ma_nguoi_duyet`) REFERENCES `tai_khoan` (`ma`);

--
-- Constraints for table `nap_nhien_lieu`
--
ALTER TABLE `nap_nhien_lieu`
  ADD CONSTRAINT `fk_nap_nhien_lieu_1` FOREIGN KEY (`ma_xe`) REFERENCES `xe` (`ma`),
  ADD CONSTRAINT `fk_nap_nhien_lieu_2` FOREIGN KEY (`ma_nguoi_ghi`) REFERENCES `tai_khoan` (`ma`);

--
-- Constraints for table `nhat_ky_he_thong`
--
ALTER TABLE `nhat_ky_he_thong`
  ADD CONSTRAINT `fk_nhat_ky_he_thong_1` FOREIGN KEY (`ma_tai_khoan`) REFERENCES `tai_khoan` (`ma`);

--
-- Constraints for table `nhat_ky_quang_duong`
--
ALTER TABLE `nhat_ky_quang_duong`
  ADD CONSTRAINT `fk_nhat_ky_quang_duong_1` FOREIGN KEY (`ma_xe`) REFERENCES `xe` (`ma`),
  ADD CONSTRAINT `fk_nhat_ky_quang_duong_2` FOREIGN KEY (`ma_phan_cong`,`ma_xe`) REFERENCES `phan_cong` (`ma`, `ma_xe`),
  ADD CONSTRAINT `fk_nhat_ky_quang_duong_3` FOREIGN KEY (`ma_ban_tin`,`ma_xe`) REFERENCES `ban_tin_thiet_bi` (`ma`, `ma_xe`),
  ADD CONSTRAINT `fk_nhat_ky_quang_duong_4` FOREIGN KEY (`ma_nguoi_ghi`) REFERENCES `tai_khoan` (`ma`);

--
-- Constraints for table `pham_vi_nhom_xe`
--
ALTER TABLE `pham_vi_nhom_xe`
  ADD CONSTRAINT `fk_pham_vi_nhom_xe_1` FOREIGN KEY (`ma_tai_khoan`) REFERENCES `tai_khoan` (`ma`),
  ADD CONSTRAINT `fk_pham_vi_nhom_xe_2` FOREIGN KEY (`ma_nhom_xe`) REFERENCES `nhom_xe` (`ma`);

--
-- Constraints for table `phan_cong`
--
ALTER TABLE `phan_cong`
  ADD CONSTRAINT `fk_phan_cong_1` FOREIGN KEY (`ma_xe`) REFERENCES `xe` (`ma`),
  ADD CONSTRAINT `fk_phan_cong_2` FOREIGN KEY (`ma_tai_xe`) REFERENCES `tai_xe` (`ma`),
  ADD CONSTRAINT `fk_phan_cong_3` FOREIGN KEY (`ma_nguoi_tao`) REFERENCES `tai_khoan` (`ma`);

--
-- Constraints for table `quy_tac_bao_duong`
--
ALTER TABLE `quy_tac_bao_duong`
  ADD CONSTRAINT `fk_quy_tac_bao_duong_1` FOREIGN KEY (`ma_hang_muc`) REFERENCES `hang_muc_bao_duong` (`ma`);

--
-- Constraints for table `tai_khoan`
--
ALTER TABLE `tai_khoan`
  ADD CONSTRAINT `fk_tai_khoan_1` FOREIGN KEY (`ma_gara`) REFERENCES `gara` (`ma`),
  ADD CONSTRAINT `fk_tai_khoan_2` FOREIGN KEY (`ma_nguoi_duyet`) REFERENCES `tai_khoan` (`ma`);

--
-- Constraints for table `tai_khoan_vai_tro`
--
ALTER TABLE `tai_khoan_vai_tro`
  ADD CONSTRAINT `fk_tai_khoan_vai_tro_1` FOREIGN KEY (`ma_tai_khoan`) REFERENCES `tai_khoan` (`ma`),
  ADD CONSTRAINT `fk_tai_khoan_vai_tro_2` FOREIGN KEY (`ma_vai_tro`) REFERENCES `vai_tro` (`ma`),
  ADD CONSTRAINT `fk_tai_khoan_vai_tro_3` FOREIGN KEY (`ma_nguoi_cap`) REFERENCES `tai_khoan` (`ma`);

--
-- Constraints for table `tai_xe`
--
ALTER TABLE `tai_xe`
  ADD CONSTRAINT `fk_tai_xe_1` FOREIGN KEY (`ma_nhom_xe`) REFERENCES `nhom_xe` (`ma`),
  ADD CONSTRAINT `fk_tai_xe_2` FOREIGN KEY (`ma_tai_khoan`) REFERENCES `tai_khoan` (`ma`);

--
-- Constraints for table `thanh_vien_quan_ly`
--
ALTER TABLE `thanh_vien_quan_ly`
  ADD CONSTRAINT `fk_thanh_vien_quan_ly` FOREIGN KEY (`ma_quan_ly`) REFERENCES `tai_khoan` (`ma`),
  ADD CONSTRAINT `fk_thanh_vien_tai_khoan` FOREIGN KEY (`ma_thanh_vien`) REFERENCES `tai_khoan` (`ma`);

--
-- Constraints for table `thiet_bi`
--
ALTER TABLE `thiet_bi`
  ADD CONSTRAINT `fk_thiet_bi_1` FOREIGN KEY (`ma_xe`) REFERENCES `xe` (`ma`);

--
-- Constraints for table `thong_bao`
--
ALTER TABLE `thong_bao`
  ADD CONSTRAINT `fk_thong_bao_1` FOREIGN KEY (`ma_nguoi_nhan`) REFERENCES `tai_khoan` (`ma`),
  ADD CONSTRAINT `fk_thong_bao_2` FOREIGN KEY (`ma_canh_bao`) REFERENCES `canh_bao` (`ma`),
  ADD CONSTRAINT `fk_thong_bao_3` FOREIGN KEY (`ma_phan_cong`) REFERENCES `phan_cong` (`ma`),
  ADD CONSTRAINT `fk_thong_bao_4` FOREIGN KEY (`ma_yeu_cau`) REFERENCES `yeu_cau_bao_duong` (`ma`);

--
-- Constraints for table `vai_tro_quyen`
--
ALTER TABLE `vai_tro_quyen`
  ADD CONSTRAINT `fk_vai_tro_quyen_1` FOREIGN KEY (`ma_vai_tro`) REFERENCES `vai_tro` (`ma`),
  ADD CONSTRAINT `fk_vai_tro_quyen_2` FOREIGN KEY (`ma_quyen`) REFERENCES `quyen` (`ma`);

--
-- Constraints for table `xe`
--
ALTER TABLE `xe`
  ADD CONSTRAINT `fk_xe_1` FOREIGN KEY (`ma_nhom_xe`) REFERENCES `nhom_xe` (`ma`),
  ADD CONSTRAINT `fk_xe_2` FOREIGN KEY (`ma_loai_xe`) REFERENCES `loai_xe` (`ma`);

--
-- Constraints for table `yeu_cau_bao_duong`
--
ALTER TABLE `yeu_cau_bao_duong`
  ADD CONSTRAINT `fk_yeu_cau_bao_duong_1` FOREIGN KEY (`ma_xe`) REFERENCES `xe` (`ma`),
  ADD CONSTRAINT `fk_yeu_cau_bao_duong_2` FOREIGN KEY (`ma_hang_muc`) REFERENCES `hang_muc_bao_duong` (`ma`),
  ADD CONSTRAINT `fk_yeu_cau_bao_duong_3` FOREIGN KEY (`ma_ap_dung`,`ma_xe`) REFERENCES `ap_dung_bao_duong` (`ma`, `ma_xe`),
  ADD CONSTRAINT `fk_yeu_cau_bao_duong_4` FOREIGN KEY (`ma_nguoi_tao`) REFERENCES `tai_khoan` (`ma`),
  ADD CONSTRAINT `fk_yeu_cau_bao_duong_5` FOREIGN KEY (`ma_nguoi_duyet`) REFERENCES `tai_khoan` (`ma`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;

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
