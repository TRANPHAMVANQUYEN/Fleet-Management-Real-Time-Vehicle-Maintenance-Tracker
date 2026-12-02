import { icon } from './components.js';
import { modal } from './dom.js';
import { state } from './state.js';
import { e } from './utils/format.js';

// All media paths are resolved from the project root, including Live Server.
function media_url(path) {
  return /^data\/[a-zA-Z0-9_./-]+$/.test(String(path || '')) && !String(path).includes('..')
    ? new URL('../' + path, location.href).href : '';
}
// Tạo ảnh đại diện hoặc ký tự thay thế khi tài khoản chưa có ảnh.
function avatar_img(name, size = 40, identity = null) {
  const people = [...(state.data?.drivers || []), state.user].filter(Boolean);
  const person = identity || people.find(row => row.ho_ten === name && row.avatar_url);
  const src = media_url(person?.avatar_url);
  return src ? `<img src="${e(src)}" alt="Ảnh hồ sơ ${e(name)}" width="${size}" height="${size}" class="person-photo">`
    : `<span class="avatar-initial" style="width:${size}px;height:${size}px" aria-label="Chưa có ảnh hồ sơ">${e(String(name || '?').trim().slice(0,1))}</span>`;
}
// Đọc danh sách ảnh hợp lệ của một yêu cầu bảo dưỡng.
function get_request_images(req_id) {
  const request = state.data?.requests.find(row => String(row.ma) === String(req_id));
  try {
    const images = typeof request?.anh === 'string' ? JSON.parse(request.anh) : request?.anh;
    return Array.isArray(images) ? images.filter(image => media_url(image?.url)) : [];
  } catch { return []; }
}
// Lấy ảnh đầu tiên của yêu cầu bảo dưỡng hoặc trả về rỗng.
const get_request_image = id => get_request_images(id)[0] || null;
// Mở hộp thoại xem bộ ảnh và mô tả của yêu cầu bảo dưỡng.
function view_image_modal(id) {
  const request = state.data.requests.find(row => String(row.ma) === String(id));
  const images = get_request_images(id);
  if (!images.length) return;
  modal.innerHTML = `<div class="modal-header"><h2 id="modal-title">Hình ảnh yêu cầu #${e(id)} · ${images.length} ảnh</h2>
    <button class="button icon" data-action="close_modal" aria-label="Đóng">${icon('close')}</button></div>
    <div class="lightbox-content"><p><strong>${e(request?.hang_muc)}</strong> · ${e(request?.bien_so)}</p><p>${e(request?.mo_ta)}</p>
    <div class="request-photo-gallery">${images.map((image,index)=>`<figure><img src="${e(media_url(image.url))}" class="lightbox-img" alt="${e(image.caption || `Ảnh ${index+1}`)}"><figcaption>${index+1}. ${e(image.caption)}</figcaption></figure>`).join('')}</div></div>
    <div class="modal-footer"><button type="button" class="button" data-action="close_modal">Đóng</button></div>`;
  modal.showModal();
}

export { media_url, avatar_img, get_request_images, get_request_image, view_image_modal };
