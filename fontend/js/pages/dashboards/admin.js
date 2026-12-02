import { render_bar_chart } from '../../charts.js';
import { button, heading, icon, panel, stat, table } from '../../components.js';
import { system_settings } from '../../config.js';
import { admin_overview } from './admin-data.js';
import { state } from '../../state.js';
import { date_time, e, number } from '../../utils/format.js';

// Hiển thị tổng quan quản trị, tài khoản cần xử lý và nhật ký gần nhất.
function admin_dashboard() {
  const summary = admin_overview(state.data);
  const header = heading('Tổng quan hệ thống','Theo dõi tài khoản, quyền truy cập và các thay đổi cấu hình.',`<button class="button" data-action="refresh">${icon('refresh')}Làm mới</button>${button('Tạo tài khoản','form_system_account','',true)}`,'Quản trị hệ thống');
  const short_names = {QUAN_LY:'Quản lý',DIEU_PHOI:'Điều phối',TAI_XE:'Tài xế',KE_TOAN:'Kế toán',GARA:'Gara',QUAN_TRI:'Quản trị'};
  const role_chart = summary.accounts.length ? render_bar_chart(summary.roles.map(role=>({label:short_names[role.ky_hieu] || role.ten,val:role.count,formatted:`${number(role.count)} tài khoản`,formatted_short:number(role.count),color:'var(--brand-sky)'})),210) : '<div class="empty">Chưa có tài khoản để thống kê vai trò.</div>';
  const audit_rows = summary.recent.map(row=>[date_time(row.thuc_hien_luc),`${e(row.ho_ten || 'Hệ thống')}<br><small>${e(row.ten_dang_nhap)}</small>`,e(row.hanh_dong),row.noi_dung ? `<details><summary>Xem thay đổi</summary><pre class="audit-detail">${e(JSON.stringify(JSON.parse(row.noi_dung),null,2))}</pre></details>` : '—']);
  return header
    + `<div class="stats admin-stats">${stat('Tổng tài khoản chưa xóa',number(summary.accounts.length),'Bao gồm hoạt động, chờ duyệt, khóa','users')}${stat('Đang hoạt động',number(summary.active.length),'Có thể đăng nhập hệ thống','users')}${stat('Chờ duyệt',number(summary.pending.length),'Đăng ký cần xem xét và cấp vai trò','calendar')}${stat('Đang khóa',number(summary.locked.length),'Tạm thời không được đăng nhập','lock')}</div>`
    + '<div class="toolbar admin-shortcuts"><a class="button" href="#system">Quản lý tài khoản</a><a class="button" href="#system_roles">Phân quyền</a><a class="button" href="#system_settings">Cấu hình hệ thống</a><a class="button" href="#system_audit">Tra cứu nhật ký</a></div>'
    + panel('Tài khoản chờ duyệt',summary.pending.length ? table(['Tên đăng nhập','Họ và tên','Email','Đăng ký lúc','Thao tác'],summary.pending.map(row=>[e(row.ten_dang_nhap),e(row.ho_ten),e(row.thu_dien_tu),date_time(row.tao_luc),button('Duyệt & cấp vai trò','form_system_account',row.ma)])) : '<div class="empty">Không có đăng ký đang chờ duyệt.</div>')
    + panel('Vấn đề cần xử lý',summary.issues.length ? table(['Tài khoản','Họ và tên','Vấn đề','Thao tác'],summary.issues.map(({account,reasons})=>[e(account.ten_dang_nhap),e(account.ho_ten),reasons.map(e).join('<br>'),button('Bổ sung thông tin / quyền','form_system_account',account.ma)])) : '<div class="empty">Không có tài khoản hoạt động bị thiếu vai trò hoặc liên kết hồ sơ.</div>')
    + panel('Phân bố vai trò',role_chart + '<p class="dashboard-help">Đếm tài khoản chưa xóa theo từng vai trò. Một tài khoản có nhiều vai trò được tính ở từng vai trò tương ứng; không cộng các cột thành tổng tài khoản.</p>','<a class="subtle" href="#system_roles">Xem phân quyền →</a>')
    + panel('Hoạt động gần đây',audit_rows.length ? table(['Thời điểm','Người thực hiện','Hành động','Chi tiết'],audit_rows) : '<div class="empty">Chưa có nhật ký hoạt động.</div>','<a class="subtle" href="#system_audit">Tra cứu toàn bộ nhật ký →</a>')
    + panel('Cấu hình cập nhật gần đây',summary.settings.length ? table(['Cấu hình','Giá trị hiện tại','Cập nhật lúc','Người sửa','Thao tác'],summary.settings.map(row=>[e(system_settings[row.khoa]?.label || row.khoa),e(JSON.parse(row.gia_tri)),date_time(row.cap_nhat_luc),e(row.nguoi_sua || 'Chưa ghi nhận'),system_settings[row.khoa]?.min ? button('Chỉnh cấu hình','form_system_setting',row.khoa) : 'Chỉ xem'])) : '<div class="empty">Chưa có cấu hình hệ thống.</div>','<a class="subtle" href="#system_settings">Xem tất cả cấu hình →</a>');
}

export { admin_dashboard };
