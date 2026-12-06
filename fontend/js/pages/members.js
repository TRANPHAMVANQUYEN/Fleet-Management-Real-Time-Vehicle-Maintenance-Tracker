import { badge, button, heading, icon, panel, stat, table } from '../components.js';
import { labels } from '../config.js';
import { field, open_form } from '../dialogs.js';
import { create_form_context } from '../forms/context.js';
import { media_url } from '../media.js';
import { has_role } from '../permissions.js';
import { member_state, state } from '../state.js';
import { date_time, e, number } from '../utils/format.js';

// Tạo danh sách thành viên đã lọc theo nội dung tìm kiếm và vai trò.
function member_list() {
  const query = member_state.search.trim().toLocaleLowerCase('vi');
  const members = (state.data.members || []).filter(row => `${row.ten_dang_nhap} ${row.ho_ten} ${row.thu_dien_tu}`.toLocaleLowerCase('vi').includes(query) && (!member_state.role || String(row.vai_tro || '').split(',').includes(member_state.role)));
  if (!members.length) return '<div class="empty">Không có thành viên phù hợp với bộ lọc.</div>';
  return table(['Thành viên','Tài khoản','Vai trò','Trạng thái','Ngày thêm','Thao tác'],members.map(row => {
    const photo = media_url(row.avatar_url);
    const reset = row.trang_thai !== 'DA_XOA' && !String(row.vai_tro || '').split(',').some(role => ['QUAN_TRI','QUAN_LY'].includes(role)) ? button('Đổi mật khẩu','form_reset_password',row.ma) : '';
    return [`<div class="driver-cell">${photo ? `<img class="member-avatar" src="${e(photo)}" alt="Ảnh ${e(row.ho_ten)}" width="44" height="44">` : `<span class="avatar-initial member-avatar" aria-hidden="true">${e(row.ho_ten.slice(0,1))}</span>`}<div><strong>${e(row.ho_ten)}</strong><br><span class="subtle">${e(row.thu_dien_tu)}</span></div></div>`,e(row.ten_dang_nhap),String(row.vai_tro || '').split(',').map(role=>badge(role)).join(' '),badge(row.trang_thai),date_time(row.them_luc),reset + button('Gỡ khỏi danh sách','remove_member',row.ma)];
  }));
}

// Hiển thị trang quản lý thành viên và các thao tác thêm, tạo hoặc gỡ liên kết.
function members() {
  const rows = state.data.members || [];
  const actions = button('Thêm tài khoản có sẵn','form_add_member') + button('Tạo thành viên mới','form_create_member','',true);
  const header = heading('Thành viên','Danh sách điều phối viên, kế toán, tài xế và gara thuộc nhóm của bạn.',actions);
  if (!rows.length) return header + panel('Thành viên của tôi','<div class="empty member-empty">'+icon('users')+'<h2>Chưa có thành viên</h2><p>Thêm tài khoản có sẵn hoặc tạo thành viên mới để bắt đầu.</p></div>');
  return header + `<div class="stats member-stats">${stat('Thành viên',number(rows.length),'Trong danh sách của bạn','users')}${[['DIEU_PHOI','Điều phối viên','calendar'],['KE_TOAN','Kế toán','chart'],['TAI_XE','Tài xế','truck'],['GARA','Gara đối tác','tool']].map(([role,label,symbol])=>stat(label,number(rows.filter(r=>r.vai_tro?.split(',').includes(role)).length),'Thành viên theo vai trò',symbol)).join('')}</div>`
    + panel('Thành viên của tôi',`<div class="toolbar"><label class="field">Tìm thành viên<input id="member-search" type="search" value="${e(member_state.search)}" placeholder="Họ tên, tài khoản, email"></label><label class="field">Vai trò<select id="member-role"><option value="">Tất cả vai trò</option>${['DIEU_PHOI','KE_TOAN','TAI_XE','GARA'].map(role=>`<option value="${role}" ${member_state.role === role ? 'selected' : ''}>${e(labels[role])}</option>`).join('')}</select></label></div><div id="member-list">${member_list()}</div>`);
}

// Mở biểu mẫu tạo tài khoản thành viên và thông tin tài xế khi cần.
function show_members_form(action, id) {
  const { group_field, today, submit } = create_form_context(action);
  if (action === 'form_create_member') {
    if (!has_role('QUAN_LY')) return;
    const driver_fields = field('phone','Điện thoại','tel',{ maxlength:30 }) + group_field() + field('license','Số giấy phép lái xe','text',{ maxlength:40 }) + field('grade','Hạng giấy phép','text',{ maxlength:15 }) + field('issued','Ngày cấp','date',{ value:today }) + field('expires','Ngày hết hạn','date');
    open_form('Tạo thành viên mới',field('name','Họ và tên','text',{ maxlength:150 }) + field('email','Email','email',{ maxlength:150 }) + field('username','Tên đăng nhập','text',{ maxlength:80,pattern:'[a-zA-Z0-9_.-]{3,80}',autocomplete:'off' }) + field('password','Mật khẩu ban đầu','password',{ minlength:8,maxlength:72,autocomplete:'new-password' })
      + field('role','Vai trò','select',{ wide:true,options:['DIEU_PHOI','KE_TOAN','TAI_XE'].map(role=>[role,labels[role]]) }) + `<fieldset id="member-driver-fields"><legend>Hồ sơ tài xế</legend>${driver_fields}</fieldset>`
      + '<p class="subtle member-form-note">Tài khoản được kích hoạt và thêm vào danh sách của bạn sau khi lưu. Mỗi thành viên chỉ thuộc một quản lý.</p>',submit('create_member'),'Tạo thành viên',dialog=>{
        const role = dialog.querySelector('[name=role]');
        const driver = dialog.querySelector('#member-driver-fields');
        // Hiện hoặc ẩn nhóm trường hồ sơ theo vai trò tài xế được chọn.
        const update = () => {
          const enabled = role.value === 'TAI_XE';
          driver.hidden = !enabled;
          driver.disabled = !enabled;
        };
        role.addEventListener('change',update);
        update();
      });
  }
}

export { member_list, members, show_members_form };
