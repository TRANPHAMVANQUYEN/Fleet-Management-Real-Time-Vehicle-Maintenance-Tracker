import { badge, button, heading, icon, panel, table } from '../components.js';
import { labels } from '../config.js';
import { modal } from '../dom.js';
import { avatar_img } from '../media.js';
import { avatar_button } from '../avatar.js';
import { assignment_actions } from './assignments.js';
import { detail_driver } from './drivers.js';
import { state } from '../state.js';
import { date, date_time, e } from '../utils/format.js';

// Hiển thị thông tin tài khoản hiện tại và dữ liệu cá nhân liên quan.
function profile_page() {
  const user = state.user;
  const driver = state.data.my_driver;
  const trips = driver ? state.data.assignments.filter(row => String(row.ma_tai_xe) === String(driver.ma)) : [];
  return heading('Hồ sơ cá nhân','Thông tin tài khoản và hồ sơ công việc của bạn.',button('Đổi mật khẩu','form_change_password'))
    + panel(driver ? 'Hồ sơ tài xế' : 'Thông tin tài khoản', `<div class="profile-modal-card">
      <div class="profile-banner"><div class="profile-big-avatar">${avatar_img(user.ho_ten,80,user)}</div>
      <div class="profile-title-wrap"><h3>${e(user.ho_ten)}</h3><p class="subtle">${e(user.roles.map(role => labels[role]).join(' · '))}</p><div class="profile-status-actions">${badge('HOAT_DONG')}${avatar_button()}</div></div></div>
      <dl class="details">${[['Tên đăng nhập',user.ten_dang_nhap],['Email',user.thu_dien_tu],
      ...(driver ? [['Điện thoại',driver.dien_thoai],['Đội xe',driver.nhom_xe],['Số giấy phép',driver.so_giay_phep],['Hạng giấy phép',driver.hang],['Ngày cấp',date(driver.ngay_cap)],['Ngày hết hạn',date(driver.ngay_het_han)]] : [])]
      .map(([label,value]) => `<div><dt>${e(label)}</dt><dd>${e(value || 'Chưa cập nhật')}</dd></div>`).join('')}</dl>
      ${driver?.ngay_het_han && driver.ngay_het_han < new Date().toLocaleDateString('sv-SE') ? `<p class="badge danger">Giấy phép đã hết hạn — liên hệ quản lý để cập nhật.</p>` : ''}
      </div>`)
    + (driver ? panel('Phân công của tôi',table(['Phương tiện','Ca / chuyến','Bắt đầu','Kết thúc','Trạng thái','Thao tác'],trips.map(row => [e(row.bien_so),e(row.ca_chuyen),date_time(row.bat_dau),date_time(row.ket_thuc),badge(row.trang_thai),assignment_actions(row)]))) : '');
}

// Điều hướng người dùng đến trang hồ sơ cá nhân.
function my_profile() {
  const user = state.user;
  if (!user) return;
  if (state.data.my_driver) { detail_driver(state.data.my_driver.ma); return; }
  modal.innerHTML = `
    <div class="modal-header">
      <h2 id="modal-title">Hồ sơ cá nhân</h2>
      <button class="button icon" data-action="close_modal" aria-label="Đóng">${icon('close')}</button>
    </div>
    <div class="profile-modal-card">
      <div class="profile-banner">
        <div class="profile-big-avatar">
          ${avatar_img(user.ho_ten, 80, user)}
        </div>
        <div class="profile-title-wrap">
          <h3>${e(user.ho_ten)}</h3>
          <div class="profile-status-actions">
            <span class="badge success"><span class="dot"></span>Đang hoạt động</span>
            ${avatar_button()}
            <span class="badge outline">@${e(user.ten_dang_nhap)}</span>
          </div>
        </div>
      </div>
      <dl class="details">
        <div><dt>Tên đăng nhập</dt><dd>${e(user.ten_dang_nhap)}</dd></div>
        <div><dt>Email</dt><dd>${e(user.thu_dien_tu || 'Chưa cung cấp')}</dd></div>
        <div><dt>Vai trò hệ thống</dt><dd>${e(user.roles.map(r => labels[r] || r).join(', '))}</dd></div>
        <div><dt>Phạm vi đơn vị</dt><dd>${user.ma_gara ? `Gara #${e(user.ma_gara)}` : 'Nhân sự nội bộ'}</dd></div>
      </dl>
    </div>
    <div class="modal-footer">
      ${button('Đổi mật khẩu','form_change_password')}
      <button type="button" class="button" data-action="close_modal">Đóng</button>
      <button type="button" class="button danger-outline" data-action="logout">${icon('logout')} Đăng xuất</button>
    </div>
  `;
  modal.showModal();
}

export { profile_page, my_profile };
