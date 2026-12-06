import { badge, button, heading, icon, panel, table } from '../components.js';
import { field, open_form } from '../dialogs.js';
import { modal } from '../dom.js';
import { create_form_context } from '../forms/context.js';
import { avatar_img } from '../media.js';
import { avatar_button } from '../avatar.js';
import { manager } from '../permissions.js';
import { state } from '../state.js';
import { date, date_time, e, number } from '../utils/format.js';

// Hiển thị danh sách tài xế và các thông tin hồ sơ liên quan.
function drivers() {
  return heading('Tài xế','Hồ sơ nhân sự, giấy phép lái xe và phân công công việc.')
    + panel('Danh sách tài xế',table(['Tài xế','Điện thoại','Đội xe','Giấy phép lái xe','Hạn giấy phép','Trạng thái','Thao tác'],state.data.drivers.map(row => [
      `<div class="driver-cell"><span class="driver-avatar">${avatar_img(row.ho_ten, 40, row)}</span><div><strong>${e(row.ho_ten)}</strong><br><span class="subtle">Mã: #${e(row.ma)}</span></div></div>`,
      e(row.dien_thoai || '—'),
      e(row.nhom_xe),
      `<span class="badge outline">Hạng ${e(row.hang || 'Chưa có')}</span>`,
      `${date(row.ngay_het_han)} ${row.ngay_het_han && new Date(row.ngay_het_han) < new Date() ? badge('QUA_HAN') : ''}`,
      badge(row.trang_thai_tai_khoan || (Number(row.hoat_dong) ? 'HOAT_DONG' : 'KHOA')),
      `<div class="actions">${button('Hồ sơ','detail_driver',row.ma)}</div>`
    ])));
}
// Mở hồ sơ tài xế cùng giấy phép, phân công và thao tác tài khoản được phép.
function detail_driver(id) {
  const driver = [...state.data.drivers, state.data.my_driver].filter(Boolean).find(row => String(row.ma) === String(id));
  if (!driver) return;
  const account_status = driver.trang_thai_tai_khoan;
  const is_active = Number(driver.hoat_dong) === 1 && (!account_status || account_status === 'HOAT_DONG');
  const can_manage_account = manager() && String(driver.ma_tai_khoan) !== String(state.user.ma) && (!driver.ma_tai_khoan || driver.vai_tro_tai_khoan === 'TAI_XE');
  const account_available = driver.ma_tai_khoan && ['HOAT_DONG','KHOA'].includes(account_status);
  const assignments = (state.data.assignments || []).filter(a => String(a.ma_tai_xe) === String(id));
  const current_trip = assignments.find(a => ['DA_XAC_NHAN','DANG_THUC_HIEN'].includes(a.trang_thai) && new Date(a.bat_dau.replace(' ','T')) <= new Date() && new Date(a.ket_thuc.replace(' ','T')) >= new Date());
  const is_expired = driver.ngay_het_han && new Date(driver.ngay_het_han) < new Date();

  modal.innerHTML = `
    <div class="modal-header">
      <h2 id="modal-title">Hồ sơ tài xế #${e(driver.ma)}</h2>
      <button class="button icon" data-action="close_modal" aria-label="Đóng">${icon('close')}</button>
    </div>
    <div class="profile-modal-card">
      <div class="profile-banner">
        <div class="profile-big-avatar">
          ${avatar_img(driver.ho_ten, 80, driver)}
        </div>
        <div class="profile-title-wrap">
          <h3>${e(driver.ho_ten)}</h3>
          <div class="profile-status-actions">
            ${badge(account_status || (is_active ? 'HOAT_DONG' : 'KHOA'))}
            ${String(driver.ma_tai_khoan) === String(state.user.ma) ? avatar_button() : ''}
            ${String(driver.ma_tai_khoan) === String(state.user.ma) ? button('Đổi mật khẩu','form_change_password') : ''}
            <span class="badge outline">Đội xe: ${e(driver.nhom_xe)}</span>
          </div>
        </div>
      </div>
      
      <dl class="details">
        <div><dt>Số điện thoại</dt><dd>${e(driver.dien_thoai || 'Chưa cập nhật')}</dd></div>
        <div><dt>Hạng bằng lái</dt><dd>Hạng ${e(driver.hang || 'Chưa có')} ${is_expired ? '<span class="badge danger" style="margin-left:6px">Đã hết hạn</span>' : ''}</dd></div>
        <div><dt>Số giấy phép lái xe</dt><dd>${e(driver.so_giay_phep || 'Chưa cập nhật')}</dd></div><div><dt>Ngày cấp</dt><dd>${date(driver.ngay_cap)}</dd></div><div><dt>Hạn giấy phép lái xe</dt><dd>${date(driver.ngay_het_han)}</dd></div>
        <div><dt>Xe đang phụ trách</dt><dd>${current_trip ? `<strong style="color:var(--primary)">${e(current_trip.bien_so)}</strong> (${e(current_trip.ca_chuyen)})` : '<span class="subtle">Sẵn sàng nhận chuyến</span>'}</dd></div>
        <div><dt>Tổng chuyến phân công</dt><dd>${number(assignments.length)} chuyến</dd></div>
        <div><dt>Tài khoản liên kết</dt><dd>${driver.ma_tai_khoan ? `${e(driver.ten_dang_nhap || '')} · #${e(driver.ma_tai_khoan)}` : '<span class="subtle">Chưa liên kết</span>'}</dd></div>
      </dl>

      ${assignments.length ? `
        <div style="margin-top:20px; border-top:1px solid var(--line); padding-top:16px;">
          <h4 style="margin:0 0 10px; font-size:14px; color:var(--ink)">Các phân công gần đây</h4>
          ${table(['Phương tiện','Ca / Chuyến','Thời gian','Trạng thái'], assignments.slice(0,3).map(a => [
            `<strong>${e(a.bien_so)}</strong>`,
            e(a.ca_chuyen),
            `${date_time(a.bat_dau)}`,
            badge(a.trang_thai)
          ]))}
        </div>
      ` : ''}
    </div>
    ${can_manage_account && !account_available ? `<p class="account-note">${account_status === 'DA_XOA' ? 'Tài khoản đã xóa. Hồ sơ và lịch sử được lưu để tra cứu.' : 'Chưa có tài khoản đang hoạt động hoặc đã khóa để thực hiện thao tác.'}</p>` : ''}
    <div class="modal-footer driver-account-actions">
      ${can_manage_account ? `<button type="button" class="button account-danger" data-action="${account_status === 'KHOA' ? 'unlock_driver_account' : 'lock_driver_account'}" data-id="${e(driver.ma)}" ${account_available ? '' : 'disabled'}>${icon('lock')}${account_status === 'KHOA' ? 'Mở khóa tài khoản' : 'Khóa tài khoản'}</button>
      <button type="button" class="button account-danger" data-action="delete_driver_account" data-id="${e(driver.ma)}" ${account_available ? '' : 'disabled'}>${icon('trash')}Xóa tài khoản</button>` : ''}
      <button type="button" class="button" data-action="close_modal">Đóng</button>
    </div>
  `;
  modal.showModal();
}

// Mở biểu mẫu nhập thông tin hồ sơ và giấy phép lái xe.
function show_drivers_form(action, id) {
  const { group_field, today, submit } = create_form_context(action);
  if (action === 'form_driver') {
    open_form('Thêm tài xế',field('name','Họ và tên') + field('phone','Điện thoại','tel',{ maxlength:30 }) + group_field() + field('license','Số giấy phép','text',{ maxlength:40 }) + field('grade','Hạng giấy phép','text',{ value:'C',maxlength:15 }) + field('issued','Ngày cấp','date',{ value:today }) + field('expires','Ngày hết hạn','date'),submit('save_driver'));
  }
}

export { drivers, detail_driver, show_drivers_form };
