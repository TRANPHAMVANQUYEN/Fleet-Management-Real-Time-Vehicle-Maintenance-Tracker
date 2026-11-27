
function escape_html(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
}
const e = escape_html;
const number = value => new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(Number(value || 0));
const money = value => `${number(value)} ₫`;
const date = value => value ? new Date(String(value).replace(' ', 'T')).toLocaleDateString('vi-VN') : '—';
const date_time = value => value ? new Date(String(value).replace(' ', 'T')).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' }) : '—';

export { escape_html, e, number, money, date, date_time };
