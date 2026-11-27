
const REFRESH_INTERVAL_MS = 15000;
const TELEMETRY_STALE_SECONDS = 300;
const system_settings = {
  mat_ket_noi_giay: { label: 'Ngưỡng mất kết nối (giây)', min: 10, max: 86400, note: 'Áp dụng khi xác định trạng thái kết nối của xe.' },
  luu_vi_tri_ngay: { label: 'Thời hạn lưu vị trí (ngày)', min: 1, max: 3650, note: 'Chính sách lưu trữ. Hiện chưa có tác vụ tự động xóa vị trí.' },
  so_lan_thu_gui_toi_da: { label: 'Số lần thử gửi thông báo tối đa', min: 1, max: 20, note: 'Chính sách gửi thông báo. Hiện chưa tích hợp dịch vụ gửi thông báo.' },
  mui_gio_luu: { label: 'Múi giờ lưu trữ', note: 'Chỉ xem; thay đổi múi giờ cần xử lý nhất quán dữ liệu thời gian.' },
};
const labels = {
  CHO_XAC_NHAN: 'Chờ tài xế xác nhận',
  SAN_SANG: 'Sẵn sàng', DA_PHAN_CONG: 'Đã phân công', DANG_VAN_HANH: 'Đang vận hành',
  KHONG_SAN_SANG: 'Không sẵn sàng', DANG_BAO_DUONG: 'Đang bảo dưỡng', NGUNG_SU_DUNG: 'Ngừng sử dụng',
  CHO_DUYET: 'Chờ duyệt', DA_DUYET: 'Đã duyệt', DA_DAT_LICH: 'Đã đặt lịch', DANG_THUC_HIEN: 'Đang thực hiện',
  HOAN_TAT: 'Hoàn tất', TU_CHOI: 'Từ chối', CAN_BO_SUNG: 'Cần bổ sung', DA_HUY: 'Đã hủy',
  DA_XAC_NHAN: 'Đã xác nhận', CHO_BAN_GIAO: 'Chờ bàn giao', BINH_THUONG: 'Bình thường', KHAN_CAP: 'Khẩn cấp', MAT_AN_TOAN: 'Mất an toàn',
  GAN_HAN: 'Gần đến hạn', DEN_HAN: 'Đến hạn', QUA_HAN: 'Quá hạn', CHUA_DEN_HAN: 'Chưa đến hạn', THIEU_DU_LIEU: 'Thiếu dữ liệu',
  DANG_KIEM: 'Đăng kiểm', BAO_HIEM: 'Bảo hiểm', DANG_KY: 'Đăng ký xe', KHAC: 'Khác',
  QUAN_LY: 'Quản lý đội xe', QUAN_TRI: 'Quản trị viên', DIEU_PHOI: 'Điều phối viên', TAI_XE: 'Tài xế', KE_TOAN: 'Kế toán', GARA: 'Gara đối tác',
  HOAT_DONG: 'Hoạt động', KHOA: 'Đã khóa', DA_XOA: 'Đã xóa tài khoản', THU_CONG: 'Nhập thủ công', THIET_BI: 'Thiết bị',
};
const paths = {
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V6a4 4 0 0 1 8 0v4M12 14v3"/>',
  trash: '<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  truck: '<path d="M3 6h11v11H3zM14 10h4l3 4v3h-7"/><circle cx="7" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
  users: '<circle cx="9" cy="7" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M16 4a3 3 0 0 1 0 6M17 14a5 5 0 0 1 4 5v2"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 11h18M8 15h2M14 15h2"/>',
  route: '<circle cx="6" cy="5" r="2"/><circle cx="18" cy="19" r="2"/><path d="M8 5h7a4 4 0 0 1 0 8H9a3 3 0 0 0 0 6h7"/>',
  fuel: '<path d="M4 21V4h9v17M2 21h13M4 10h9M16 6l4 4v8a2 2 0 0 1-4 0v-5h-3M18 8v4h2"/>',
  tool: '<path d="m14 6 4-4a6 6 0 0 1-7 8L4 20a2 2 0 0 1-3-3l10-7a6 6 0 0 1 3-8z"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
  chart: '<path d="M3 3v18h18M7 16V11M12 16V7M17 16v-5"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="m9 3-1 3-3 1-2 5 2 5 3 1 1 3h6l1-3 3-1 2-5-2-5-3-1-1-3z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  refresh: '<path d="M20 7a8 8 0 1 0 0 10M20 3v5h-5"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
  warning: '<path d="m12 3 10 18H2zM12 9v5M12 17h.01"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  arrow: '<path d="M5 12h14M14 7l5 5-5 5"/>',
  camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
  eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
};
const pages = [
  ['dashboard','Tổng quan','grid'], ['profile','Hồ sơ cá nhân','users'], ['vehicles','Phương tiện','truck'], ['drivers','Tài xế','users'],
  ['members','Thành viên','users'], ['assignments','Phân công','calendar'], ['mileage','Nhật ký quãng đường','route'], ['fuel','Nhiên liệu','fuel'],
  ['maintenance','Bảo dưỡng','tool'], ['monitoring','Giám sát & sự cố','pin'], ['expenses','Chi phí & báo cáo','chart'],
  ['system','Tài khoản','users'], ['system_roles','Phân quyền','lock'], ['system_settings','Cấu hình hệ thống','settings'], ['system_audit','Nhật ký hoạt động','calendar'],
];
const PRESET_MAINTENANCE_IMAGES = Object.fromEntries([
  ['tire','Minh họa lốp mòn / nứt'], ['engine','Minh họa lỗi động cơ'],
  ['oil','Minh họa rò rỉ dầu'], ['brake','Minh họa mòn má phanh']
].map(([key,caption]) => [key,{ key,caption,url:`data/maintenance/${key}.svg` }]));

export { REFRESH_INTERVAL_MS, TELEMETRY_STALE_SECONDS, system_settings, labels, paths, pages, PRESET_MAINTENANCE_IMAGES };
