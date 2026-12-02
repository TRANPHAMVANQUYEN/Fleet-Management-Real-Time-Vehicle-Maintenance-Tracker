import { api } from './api.js';
import { show_vehicle_map } from './monitoring-map.js';
import { change_avatar } from './avatar.js';
import { render_login } from './auth.js';
import { table, toast } from './components.js';
import { REFRESH_INTERVAL_MS, labels } from './config.js';
import { field, open_form } from './dialogs.js';
import { modal } from './dom.js';
import { form_action } from './forms/index.js';
import { view_image_modal } from './media.js';
import { detail_driver } from './pages/drivers.js';
import { export_csv } from './pages/expenses.js';
import { member_list } from './pages/members.js';
import { my_profile } from './pages/profile.js';
import { system_account_table, system_audit_table } from './pages/system.js';
import { detail_vehicle, vehicle_rows } from './pages/vehicles.js';
import { has_role, manager } from './permissions.js';
import { load_data, render_page, render_shell } from './shell.js';
import { accounting_period, member_state, state, system_state } from './state.js';

// Đăng ký các sự kiện giao diện, điều hướng và tự động cập nhật dữ liệu.
function register_events() {
  document.addEventListener('click', async event => {
    const navigation_link = event.target.closest('#navigation-drawer nav a');
    if (navigation_link && navigation_link.hash === location.hash) document.querySelector('#navigation-drawer').close();
    const target = event.target.closest('[data-action]');
    if (!target) return;
    const { action,id = '' } = target.dataset;
    if (action === 'show_vehicle_map') { show_vehicle_map(id); return; }
    if (action === 'form_add_member') {
      if (!has_role('QUAN_LY') || target.disabled) return;
      target.disabled = true;
      try {
        const { candidates } = await api('member_candidates',{});
        if (!candidates.length) { toast('Chưa có tài khoản phù hợp chưa thuộc quản lý nào. Bạn có thể tạo thành viên mới.'); return; }
        open_form('Thêm tài khoản có sẵn',field('account_id','Tài khoản thành viên','select',{ wide:true,options:candidates.map(row=>[row.ma,`${row.ho_ten} · ${row.ten_dang_nhap} · ${row.vai_tro.split(',').map(r=>labels[r] || r).join(', ')}`]),hint:'Chỉ hiển thị tài khoản đang hoạt động chưa thuộc quản lý nào.' }),input=>api('add_member',input),'Thêm thành viên');
      } catch (error) { toast(error.message); }
      finally { target.disabled = false; }
      return;
    }
    if (['audit_previous','audit_next','audit_reset'].includes(action)) {
      if (target.disabled) return;
      target.disabled = true;
      try {
        const filters = action === 'audit_reset' ? {} : { ...system_state.filters,page:system_state.audit.page + (action === 'audit_next' ? 1 : -1) };
        const log = await api('system_audit',filters);
        system_state.filters = filters;
        system_state.audit = log;
        render_page();
      } catch (error) { toast(error.message); }
      finally { target.disabled = false; }
      return;
    }
    if (['lock_driver_account','unlock_driver_account','delete_driver_account'].includes(action)) {
      const driver = state.data.drivers.find(row => String(row.ma) === id);
      if (!driver || target.disabled) return;
      const question = action === 'delete_driver_account'
        ? `Xóa tài khoản của ${driver.ho_ten}? Tài khoản sẽ không thể đăng nhập hoặc khôi phục. Hồ sơ tài xế và lịch sử vẫn được giữ lại.`
        : `${action === 'lock_driver_account' ? 'Khóa' : 'Mở khóa'} tài khoản của ${driver.ho_ten}?`;
      if (!confirm(question)) return;
      const controls = [...modal.querySelectorAll('.account-danger')];
      controls.forEach(control => { control.disabled = true; });
      try {
        await api(action,{ id });
        await load_data();
        modal.close();
        detail_driver(id);
        toast(action === 'delete_driver_account' ? 'Đã xóa tài khoản, giữ lại hồ sơ và lịch sử.' : action === 'lock_driver_account' ? 'Đã khóa tài khoản.' : 'Đã mở khóa tài khoản.');
      } catch (error) { toast(error.message); controls.forEach(control => { control.disabled = false; }); }
      return;
    }
    if (action === 'toggle_password') {
      const password = document.querySelector('#field-password');
      const show = password.type === 'password';
      password.type = show ? 'text' : 'password';
      target.setAttribute('aria-pressed', String(show));
      target.setAttribute('aria-label', show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
      return;
    }
    if (action === 'open_navigation') {
      document.querySelector('#navigation-drawer').showModal();
      target.setAttribute('aria-expanded','true');
      document.body.classList.add('navigation-open');
      return;
    }
    if (action === 'close_navigation') { document.querySelector('#navigation-drawer').close(); return; }
    if (action === 'close_modal') { modal.close(); return; }
    if (action === 'change_avatar') { change_avatar(); return; }
    if (action.startsWith('form_')) { form_action(action,id); return; }
    if (action === 'detail_vehicle') { detail_vehicle(id); return; }
    if (action === 'detail_driver') { detail_driver(id); return; }
    if (action === 'my_profile') { my_profile(); return; }
    if (action === 'view_image') { view_image_modal(id); return; }
    if (action === 'export_csv') { export_csv(); return; }
    if (action === 'toggle_refresh') { state.auto_refresh = !state.auto_refresh; render_page(); return; }
    target.disabled = true;
    try {
      if (action === 'logout') {
        if (modal.open) modal.close();
        await api('logout',{});
        state.user = null;
        state.data = null;
        location.hash = 'login';
        render_login();
        return;
      }
      if (action === 'refresh') { await load_data(); toast('Đã cập nhật dữ liệu.'); return; }
      const messages = { confirm_assignment:'Xác nhận nhận chuyến được phân công này?',archive_vehicle:'Lưu trữ xe này? Lịch sử xe được giữ lại.',finish_assignment:'Xác nhận chuyến đi đã hoàn tất?',approve:'Duyệt yêu cầu bảo dưỡng này?',reject:'Từ chối yêu cầu này? Nếu xe mất an toàn, xe vẫn bị khóa cho đến khi xử lý.',receive:'Xác nhận đã tiếp nhận xe thực tế tại gara?',reconcile:'Xác nhận khoản chi đúng? Chi phí đã đối soát không thể sửa số tiền.',resolve_incident:'Xác nhận sự cố đã được xử lý và kiểm tra an toàn?' };
      messages.remove_member = 'Gỡ thành viên này khỏi danh sách của bạn? Tài khoản và lịch sử hoạt động vẫn được giữ nguyên.';
      messages.delete_assignment = 'Xóa phân công đang chờ tài xế nhận? Phân công sẽ chuyển thành Đã hủy, giải phóng lịch xe/tài xế và giữ lại lịch sử.';
      if (!messages[action] || !confirm(messages[action])) return;
      if (['approve','reject','receive'].includes(action)) await api('transition',{ id,step:action });
      else if (action === 'remove_member') await api(action,{ account_id:id });
      else if (['confirm_assignment','delete_assignment'].includes(action)) {
        const trip = state.data.assignments.find(row=>String(row.ma) === id);
        if (!trip) throw new Error('Không tìm thấy phân công. Vui lòng tải lại dữ liệu.');
        await api(action,{id,revision:trip.revision});
      }
      else await api(action,{ id });
      await load_data();
      toast('Đã lưu thay đổi.');
    } catch (error) { toast(error.message); }
    finally { target.disabled = false; }
  });

  document.addEventListener('input',event => {
    if (event.target.id === 'member-search') {
      member_state.search = event.target.value;
      document.querySelector('#member-list').innerHTML = member_list();
    }
    if (event.target.id === 'system-search') {
      system_state.search = event.target.value;
      document.querySelector('#system-accounts').innerHTML = system_account_table();
    }
    if (event.target.id === 'vehicle-search') {
      state.search = event.target.value;
      document.querySelector('#vehicle-table').innerHTML = table(['Biển số','Loại xe','Năm SX','Công tơ','Trạng thái','Thao tác'],vehicle_rows());
    }
  });
  document.addEventListener('change',event => {
    if (event.target.id === 'member-role') {
      member_state.role = event.target.value;
      document.querySelector('#member-list').innerHTML = member_list();
    }
    if (event.target.id === 'system-status') {
      system_state.status = event.target.value;
      document.querySelector('#system-accounts').innerHTML = system_account_table();
    }
    if (event.target.id === 'vehicle-status') { state.status = event.target.value; render_page(); }
    if (['report-from','report-to'].includes(event.target.id)) {
      if (state.page === 'expenses' || (state.page === 'dashboard' && has_role('KE_TOAN') && !manager() && !has_role('DIEU_PHOI'))) {
        accounting_period.from = document.querySelector('#report-from').value;
        accounting_period.to = document.querySelector('#report-to').value;
        const focus_id = event.target.id;
        render_page();
        document.getElementById(focus_id)?.focus();
        return;
      }
    }
  });
  document.addEventListener('submit', async event => {
    if (event.target.id !== 'system-audit-filter') return;
    event.preventDefault();
    const form = event.target;
    const submit = form.querySelector('[type=submit]');
    submit.disabled = true;
    try {
      const filters = Object.fromEntries(new FormData(form));
      system_state.audit = await api('system_audit',filters);
      system_state.filters = filters;
      document.querySelector('#system-audit-table').innerHTML = system_audit_table();
      document.querySelector('#system-audit-error').textContent = '';
    } catch (error) { document.querySelector('#system-audit-error').textContent = error.message; }
    finally { submit.disabled = false; }
  });
  window.addEventListener('hashchange',() => {
    if (!state.user) render_login(location.hash === '#register');
    else if (state.data) render_shell();
  });
  setInterval(async () => {
    if (state.user && state.page === 'monitoring' && state.auto_refresh && !document.hidden && !modal.open) {
      try { await load_data(); } catch (error) { toast(error.message); }
    }
  },REFRESH_INTERVAL_MS);
}

export { register_events };
