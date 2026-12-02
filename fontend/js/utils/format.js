
// Mã hóa ký tự đặc biệt để chèn nội dung văn bản vào HTML an toàn.
function escape_html(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
}
const e = escape_html;
// Định dạng số theo cách hiển thị tiếng Việt.
const number = value => new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(Number(value || 0));
// Định dạng số tiền kèm đơn vị đồng.
const money = value => `${number(value)} ₫`;
// Định dạng ngày hoặc hiển thị ký hiệu trống khi chưa có dữ liệu.
const date = value => value ? new Date(String(value).replace(' ', 'T')).toLocaleDateString('vi-VN') : '—';
// Định dạng ngày giờ hoặc hiển thị ký hiệu trống khi chưa có dữ liệu.
const date_time = value => value ? new Date(String(value).replace(' ', 'T')).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' }) : '—';

export { escape_html, e, number, money, date, date_time };
