import { labels, paths } from './config.js';
import { has_role } from './permissions.js';
import { e } from './utils/format.js';

// Tạo biểu tượng SVG theo tên đã cấu hình.
const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true">${paths[name] || paths.grid}</svg>`;
// Tạo nhãn trạng thái với nội dung và màu tương ứng.
const badge = value => {
  let cls = 'outline';
  if (['KHONG_SAN_SANG','MAT_AN_TOAN','QUA_HAN','DEN_HAN','KHOA','DA_XOA','TU_CHOI','DA_HUY'].includes(value)) cls = 'danger';
  else if (['SAN_SANG','HOAN_TAT','HOAT_DONG','DA_XAC_NHAN'].includes(value)) cls = 'success';
  else if (['GAN_HAN','CAN_BO_SUNG','CHO_DUYET','CHO_BAN_GIAO','CHO_XAC_NHAN'].includes(value)) cls = 'warning';
  else if (['DA_PHAN_CONG','DANG_VAN_HANH','DANG_THUC_HIEN','DA_DAT_LICH'].includes(value)) cls = '';
  return `<span class="badge ${cls}"><span class="dot"></span>${e(labels[value] || value)}</span>`;
};

// Tạo nút thao tác gắn hành động và mã bản ghi.
const button = (text, action, id = '', primary = false, disabled = false) => `<button class="button ${primary ? 'primary' : 'small'}" data-action="${e(action)}" data-id="${e(id)}" ${disabled ? 'disabled' : ''}>${primary ? icon('plus') : ''}${e(text)}</button>`;
// Tạo bảng dữ liệu hoặc thông báo khi chưa có bản ghi.
const table = (headers, rows) => rows.length ? `<div class="table-wrap"><table><thead><tr>${headers.map(header => `<th scope="col">${e(header)}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr>${row.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '<div class="empty">Chưa có dữ liệu để hiển thị.</div>';
// Tạo khối nội dung gồm tiêu đề, phần hiển thị và thao tác bổ sung.
const panel = (title, body, extra = '') => `<section class="panel"><div class="panel-head"><h2>${e(title)}</h2>${extra}</div>${body}</section>`;
// Tạo thẻ thống kê gồm nhãn, giá trị, ghi chú và biểu tượng.
const stat = (title, value, note, symbol) => `<article class="stat"><div class="stat-top"><span>${e(title)}</span><span class="stat-icon-wrap">${icon(symbol)}</span></div><div class="stat-value">${value}</div><div class="stat-note">${e(note)}</div></article>`;
let toast_timeout;
// Hiển thị thông báo tạm thời rồi tự ẩn sau một khoảng thời gian.
function toast(message) {
  const target = document.querySelector('#toast');
  target.textContent = message;
  target.classList.add('visible');
  clearTimeout(toast_timeout);
  toast_timeout = setTimeout(() => target.classList.remove('visible'), 4500);
}

// Tạo phần nhận diện tên và biểu tượng VietFleet.
function brand() {
  return `<div class="brand"><span class="brand-mark">${icon('truck')}</span><div>VietFleet<small>Quản trị đội xe & bảo dưỡng</small></div></div>`;
}
// Tạo tiêu đề trang, mô tả và các nút thao tác.
function heading(title, description, actions = '', eyebrow = has_role('QUAN_TRI') ? 'Quản trị hệ thống' : 'Quản lý đội xe') {
  return `<div class="page-heading"><div><div class="eyebrow">${e(eyebrow)}</div><h1>${e(title)}</h1><div class="subtle">${e(description)}</div></div><div class="actions">${actions}</div></div>`;
}

export { icon, badge, button, table, panel, stat, toast, brand, heading };
