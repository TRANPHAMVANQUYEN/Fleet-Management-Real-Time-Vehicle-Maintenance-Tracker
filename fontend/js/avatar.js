import { api } from './api.js';
import { field, open_form } from './dialogs.js';
import { modal } from './dom.js';
import { avatar_img } from './media.js';
import { state } from './state.js';

const MAX_AVATAR_BYTES = 10 * 1024 * 1024;
const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

// Tạo nút mở chức năng đổi ảnh đại diện.
function avatar_button() {
  return '<button type="button" class="button profile-avatar-button" data-action="change_avatar">Đổi ảnh đại diện</button>';
}

// Kiểm tra loại, dung lượng tệp và đọc ảnh đại diện thành Data URL.
function read_avatar(file) {
  if (!file) return Promise.reject(new Error('Vui lòng chọn ảnh đại diện.'));
  if (!AVATAR_TYPES.includes(file.type)) return Promise.reject(new Error('Chỉ hỗ trợ ảnh JPG, PNG hoặc WebP.'));
  if (file.size > MAX_AVATAR_BYTES) return Promise.reject(new Error('Ảnh cần nhỏ hơn hoặc bằng 10 MB.'));
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Không đọc được ảnh. Vui lòng chọn lại.'));
    reader.readAsDataURL(file);
  });
}

// Mở biểu mẫu chọn, xem trước và lưu ảnh đại diện của người dùng.
function change_avatar() {
  if (modal.open) modal.close();
  const user = state.user;
  const fields = `<div class="field wide avatar-preview" id="avatar-preview">${avatar_img(user.ho_ten, 120, user)}</div>`
    + field('avatar_file', 'Chọn ảnh đại diện', 'file', { accept: AVATAR_TYPES.join(','), wide: true, hint: 'JPG, PNG hoặc WebP, tối đa 10 MB. Ảnh sẽ được lưu cho tài khoản của bạn.' });
  open_form('Đổi ảnh đại diện', fields, async () => {
    const file = modal.querySelector('[name=avatar_file]').files[0];
    const url = await read_avatar(file);
    const result = await api('update_avatar', { image: { url, caption: 'Ảnh đại diện' } });
    state.user = result.user;
  }, 'Lưu ảnh đại diện', dialog => {
    const input = dialog.querySelector('[name=avatar_file]');
    const preview = dialog.querySelector('#avatar-preview');
    const error = dialog.querySelector('.form-error');
    let revision = 0;
    input.addEventListener('change', async () => {
      const current = ++revision;
      error.textContent = '';
      try {
        const url = await read_avatar(input.files[0]);
        if (current !== revision || !preview.isConnected) return;
        const image = document.createElement('img');
        image.src = url; image.alt = 'Xem trước ảnh đại diện';
        image.width = 120; image.height = 120; image.className = 'person-photo';
        preview.replaceChildren(image);
      } catch (problem) {
        if (current !== revision) return;
        preview.innerHTML = avatar_img(user.ho_ten, 120, user);
        error.textContent = problem.message;
      }
    });
  });
}

export { avatar_button, change_avatar };
