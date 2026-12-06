import { api } from '../api.js';
import { field, open_form } from '../dialogs.js';
import { has_role, manager } from '../permissions.js';
import { state } from '../state.js';
import { e } from '../utils/format.js';

// Dùng cùng biểu mẫu xác nhận mật khẩu, với quyền và mục tiêu riêng từng thao tác.
function show_password_form(action, id) {
  if (!state.user) return;
  const own = action === 'form_change_password';
  let account = state.user;
  if (!own) {
    if (!has_role('QUAN_TRI') && !manager()) return;
    const accounts = has_role('QUAN_TRI') ? state.data.accounts : state.data.members;
    account = (accounts || []).find(row => String(row.ma) === String(id));
    if (!account || account.trang_thai === 'DA_XOA') return;
  }
  open_form(own ? 'Đổi mật khẩu của tôi' : `Đổi mật khẩu: ${account.ten_dang_nhap}`,
    `<p class="notice password-form-note">${own ? 'Nhập mật khẩu hiện tại để xác nhận. Các phiên đăng nhập khác sẽ hết hiệu lực sau khi đổi.' : `Đặt mật khẩu mới cho ${e(account.ho_ten)} (@${e(account.ten_dang_nhap)}). Các phiên đăng nhập cũ của tài khoản sẽ hết hiệu lực.`}</p>`
    + (own ? field('current_password','Mật khẩu hiện tại','password',{ wide:true,maxlength:72,autocomplete:'current-password' }) : '')
    + field('new_password','Mật khẩu mới','password',{ wide:true,minlength:8,maxlength:72,autocomplete:'new-password',hint:'Ít nhất 8 ký tự, tối đa 72 byte; chữ có dấu có thể chiếm nhiều byte. Có phân biệt khoảng trắng.' })
    + field('confirm_password','Nhập lại mật khẩu mới','password',{ wide:true,minlength:8,maxlength:72,autocomplete:'new-password' }),
    async input => {
      if (input.new_password !== input.confirm_password) throw new Error('Mật khẩu xác nhận không khớp.');
      if (new TextEncoder().encode(input.new_password).length > 72) throw new Error('Mật khẩu mới không được vượt quá 72 byte.');
      await api(own ? 'change_password' : 'reset_password', own ? input : { ...input,account_id:account.ma });
    }, 'Đổi mật khẩu');
}

export { show_password_form };
