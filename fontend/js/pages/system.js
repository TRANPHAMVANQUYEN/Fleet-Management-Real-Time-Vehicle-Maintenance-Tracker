import { api } from '../api.js';
import { badge, button, heading, panel, table } from '../components.js';
import { labels, pages, system_settings } from '../config.js';
import { field, open_form } from '../dialogs.js';
import { create_form_context } from '../forms/context.js';
import { has_role } from '../permissions.js';
import { state, system_state } from '../state.js';
import { date_time, e, number } from '../utils/format.js';

// Tạo bảng tài khoản quản trị theo điều kiện tìm kiếm và trạng thái đã chọn.
function system_account_table() {
  const roles = state.data.roles || [];
  const query = system_state.search.trim().toLocaleLowerCase('vi');
  return table(['Tên đăng nhập','Họ tên / Email','Vai trò','Liên kết','Trạng thái','Thao tác'], (state.data.accounts || []).filter(row =>
    (system_state.status ? row.trang_thai === system_state.status : row.trang_thai !== 'DA_XOA') && `${row.ten_dang_nhap} ${row.ho_ten} ${row.thu_dien_tu}`.toLocaleLowerCase('vi').includes(query)
  ).map(row => [e(row.ten_dang_nhap),`${e(row.ho_ten)}<br>${e(row.thu_dien_tu)}`,
    roles.filter(role => String(row.role_ids || '').split(',').includes(String(role.ma))).map(role => e(role.ten)).join('<br>') || 'Chưa cấp vai trò',
    [row.ma_tai_xe ? `Tài xế #${e(row.ma_tai_xe)}` : '', row.ma_gara ? e(state.data.garages.find(g => String(g.ma) === String(row.ma_gara))?.ten || `Gara #${row.ma_gara}`) : ''].filter(Boolean).join('<br>') || '—',
    badge(row.trang_thai),row.trang_thai === 'DA_XOA' ? 'Đã xóa; giữ lịch sử' : button(row.trang_thai === 'CHO_DUYET' ? 'Duyệt & cấp vai trò' : 'Quản lý tài khoản','form_system_account',row.ma) + button('Đổi mật khẩu','form_reset_password',row.ma)]));
}

// Tạo bảng nhật ký hệ thống cùng thông tin phân trang.
function system_audit_table() {
  const log = system_state.audit;
  return table(['Thời điểm','Người thực hiện','Hành động','Bảng / Bản ghi','Chi tiết'],log.rows.map(row => [date_time(row.thuc_hien_luc),e(row.ho_ten || 'Hệ thống'),e(row.hanh_dong),`${e(row.bang_du_lieu)} / ${e(row.ma_ban_ghi ?? '—')}`,row.noi_dung ? `<details><summary>Xem thay đổi</summary><pre class="audit-detail">${e(JSON.stringify(JSON.parse(row.noi_dung),null,2))}</pre></details>` : '—']))
    + `<div class="toolbar"><span role="status">${number(log.total)} bản ghi · Trang ${log.page}/${Math.max(1,Math.ceil(log.total/50))}</span><button class="button small" data-action="audit_previous" ${log.page <= 1 ? 'disabled' : ''}>Trang trước</button><button class="button small" data-action="audit_next" ${log.page*50 >= log.total ? 'disabled' : ''}>Trang sau</button></div>`;
}

// Hiển thị nội dung quản trị tài khoản, vai trò, cấu hình hoặc nhật ký theo trang.
function system() {
  const page = state.page;
  const title = pages.find(([key]) => key === page)[1];
  const header = heading(title,'Quản trị hệ thống',page === 'system' ? button('Tạo tài khoản','form_system_account','',true) : '');
  if (page === 'system') return header + panel('Tài khoản',`<div class="toolbar"><label class="field">Tìm tài khoản<input id="system-search" type="search" value="${e(system_state.search)}" placeholder="Tên đăng nhập, họ tên, email"></label><label class="field">Trạng thái<select id="system-status"><option value="">Tất cả chưa xóa</option>${['CHO_DUYET','HOAT_DONG','KHOA','DA_XOA'].map(key=>`<option value="${key}" ${system_state.status === key ? 'selected' : ''}>${e(labels[key])}</option>`).join('')}</select></label></div><div id="system-accounts">${system_account_table()}</div>`);
  if (page === 'system_roles') return header + panel('Vai trò và phạm vi quyền', '<p class="notice">Một tài khoản có thể có nhiều vai trò. Chọn “Cấp / thu hồi vai trò” để chỉnh quyền của tài khoản. Vai trò quản trị chỉ thao tác quản trị hệ thống, không điều hành đội xe.</p>' + table(['Vai trò','Phạm vi'],(state.data.roles || []).map(role => [e(role.ten),role.ky_hieu === 'QUAN_TRI' ? 'Chỉ quản trị tài khoản, phân quyền, cấu hình và nhật ký hệ thống' : (state.data.role_permissions || []).filter(p => String(p.ma_vai_tro) === String(role.ma)).map(p => e(p.ten)).join('<br>') || 'Theo vai trò hiện có']))) + panel('Phân quyền tài khoản',table(['Tài khoản','Vai trò hiện tại','Thao tác'],state.data.accounts.filter(a=>a.trang_thai !== 'DA_XOA').map(a=>[e(a.ten_dang_nhap),state.data.roles.filter(r=>String(a.role_ids || '').split(',').includes(String(r.ma))).map(r=>e(r.ten)).join('<br>') || 'Chưa cấp',button('Cấp / thu hồi vai trò','form_system_account',a.ma)])));
  if (page === 'system_settings') return header + panel('Cấu hình hệ thống',table(['Cấu hình','Giá trị','Phạm vi áp dụng','Cập nhật','Thao tác'],(state.data.settings || []).map(row => {
      const spec = system_settings[row.khoa];
      return [e(spec?.label || row.khoa),e(JSON.parse(row.gia_tri)),e(spec?.note || row.mo_ta),date_time(row.cap_nhat_luc),spec?.min ? button('Chỉnh cấu hình','form_system_setting',row.khoa) : 'Chỉ xem'];
    })));
  return header + panel('Nhật ký hoạt động',`<form id="system-audit-filter" class="toolbar">${field('account_id','Người thực hiện','select',{ required:false,value:system_state.filters.account_id,options:(state.data.accounts || []).map(a => [a.ma,`${a.ten_dang_nhap} · ${a.ho_ten}`]) })}${field('action','Mã hành động','text',{ required:false,value:system_state.filters.action,maxlength:80 })}${field('from','Từ ngày','date',{ required:false,value:system_state.filters.from })}${field('to','Đến ngày','date',{ required:false,value:system_state.filters.to })}<button class="button" type="submit">Lọc nhật ký</button><button class="button" type="button" data-action="audit_reset">Đặt lại</button><p id="system-audit-error" role="alert"></p></form><div id="system-audit-table">${system_audit_table()}</div>`);
}

// Mở biểu mẫu quản trị tài khoản hoặc chỉnh sửa cấu hình hệ thống.
function show_system_form(action, id) {
  const { data, group_field, today, submit } = create_form_context(action);
  if (action === 'form_system_account') {
    if (!has_role('QUAN_TRI')) return;
    const account = data.accounts.find(a => String(a.ma) === id);
    const selected_roles = String(account?.role_ids || '').split(',');
    const role_fields = `<fieldset class="wide system-role-fields"><legend>Vai trò được cấp (chọn ít nhất một)</legend>${data.roles.map(role => field(`role_${role.ma}`,role.ten,'checkbox',{ value:selected_roles.includes(String(role.ma)) })).join('')}</fieldset>`;
    const driver_options = account?.ma_tai_xe
      ? data.account_drivers.filter(driver => String(driver.ma) === String(account.ma_tai_xe)).map(driver => [driver.ma,driver.ho_ten])
      : [['new','Tạo hồ sơ tài xế mới'],...data.account_drivers.filter(driver => !driver.ma_tai_khoan).map(driver => [driver.ma,driver.ho_ten])];
    const driver_fields = field('phone','Điện thoại','tel',{ maxlength:30 }) + group_field()
      + field('license','Số giấy phép lái xe','text',{ maxlength:40 }) + field('grade','Hạng giấy phép','text',{ maxlength:15 })
      + field('issued','Ngày cấp','date',{ value:today }) + field('expires','Ngày hết hạn','date');
    open_form(account ? `Quản lý tài khoản ${account.ten_dang_nhap}` : 'Tạo tài khoản',
      (!account ? field('username','Tên đăng nhập','text',{ maxlength:80,pattern:'[a-zA-Z0-9_.-]{3,80}',autocomplete:'off' }) + field('password','Mật khẩu ban đầu','password',{ minlength:8,maxlength:72,autocomplete:'new-password' }) : '')
      + field('name','Họ và tên','text',{ value:account?.ho_ten,maxlength:150 }) + field('email','Email','email',{ value:account?.thu_dien_tu,maxlength:150 })
      + (account ? field('status','Trạng thái sau khi lưu','select',{ value:account.trang_thai === 'CHO_DUYET' ? 'HOAT_DONG' : account.trang_thai,options:['HOAT_DONG','KHOA','DA_XOA'].map(s=>[s,labels[s]]) }) : '')
      + role_fields
      + `<div id="system-driver-field" class="wide">${field('driver_id','Hồ sơ tài xế','select',{ required:false,value:account?.ma_tai_xe || 'new',options:driver_options,hint:account?.ma_tai_xe ? 'Hồ sơ đã liên kết được giữ để bảo toàn lịch sử.' : 'Tạo hồ sơ mới hoặc chọn hồ sơ có sẵn chưa liên kết tài khoản.' })}<fieldset id="system-driver-profile"><legend>Hồ sơ tài xế mới</legend>${driver_fields}</fieldset></div>`
      + `<div id="system-garage-field" class="wide">${field('garage_id','Gara liên kết','select',{ required:false,value:account?.ma_gara,options:data.garages.map(g=>[g.ma,g.ten]) })}</div>`
      + '<p class="subtle system-account-note">Khóa hoặc xóa sẽ chặn đăng nhập và dừng quyền truy cập từ phiên đang dùng. Xóa giữ lại lịch sử và không thể khôi phục. Không được tự gỡ quyền quản trị, khóa hoặc xóa tài khoản của mình.</p>',
      async input => {
        const role_ids = data.roles.filter(role => input[`role_${role.ma}`]).map(role => role.ma);
        if (!role_ids.length) throw new Error('Cần chọn ít nhất một vai trò.');
        if (account && input.status !== account.trang_thai && ['KHOA','DA_XOA'].includes(input.status) && !confirm(`${input.status === 'KHOA' ? 'Khóa' : 'Xóa'} tài khoản ${account.ten_dang_nhap}?${input.status === 'DA_XOA' ? ' Không thể khôi phục tài khoản đã xóa.' : ''}`)) throw new Error('Đã hủy thay đổi trạng thái tài khoản.');
        const create_driver = input.driver_id === 'new' && data.roles.some(role => role.ky_hieu === 'TAI_XE' && role_ids.includes(role.ma));
        await api('save_system_account',{ ...input,id:account?.ma || '',role_ids,status:input.status || 'HOAT_DONG',create_driver,driver_id:input.driver_id === 'new' ? '' : input.driver_id });
      }, 'Lưu tài khoản', dialog => {
        // Đồng bộ các trường hồ sơ tài xế và gara theo vai trò tài khoản được chọn.
        const update_links = () => {
          for (const [symbol, field_name] of [['TAI_XE','driver'],['GARA','garage']]) {
            const role = data.roles.find(r=>r.ky_hieu === symbol);
            const enabled = !!dialog.querySelector(`[name="role_${role?.ma}"]`)?.checked;
            const wrapper = dialog.querySelector(`#system-${field_name}-field`);
            wrapper.hidden = !enabled;
            const select = wrapper.querySelector('select');
            select.required = enabled;
            select.disabled = !enabled;
            if (field_name === 'driver') {
              const profile = dialog.querySelector('#system-driver-profile');
              profile.hidden = !enabled || select.value !== 'new';
              profile.disabled = profile.hidden;
            }
          }
        };
        dialog.querySelectorAll('.system-role-fields input').forEach(control=>control.addEventListener('change',update_links));
        dialog.querySelector('[name=driver_id]').addEventListener('change',update_links);
        update_links();
      });
  } else if (action === 'form_system_setting') {
    if (!has_role('QUAN_TRI')) return;
    const row = data.settings.find(s=>s.khoa === id);
    const spec = system_settings[id];
    if (!row || !spec?.min) return;
    open_form('Chỉnh cấu hình hệ thống',field('value',spec.label,'number',{ value:JSON.parse(row.gia_tri),min:spec.min,max:spec.max,step:1,wide:true,hint:spec.note }),submit('save_system_setting',{ key:id }));
  } else if (action === 'form_approve_account') {
    open_form('Duyệt tài khoản',field('role_id','Vai trò','select',{ wide:true,options:data.roles.filter(row => row.ky_hieu !== 'GARA').map(row => [row.ma,row.ten]) }),submit('approve_account',{ id }));
  }
}

export { system_account_table, system_audit_table, system, show_system_form };
