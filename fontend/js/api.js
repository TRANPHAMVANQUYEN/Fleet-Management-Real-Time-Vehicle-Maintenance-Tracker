import { render_login } from './auth.js';
import { state } from './state.js';
import { tab_id } from './tab-session.js';

// Apache XAMPP phục vụ API; Live Server cũng gọi bản API này.
const api_endpoint = new URL('../backend/api.php', location.href);
if (location.port === '5500' && ['127.0.0.1', 'localhost'].includes(location.hostname)) {
  api_endpoint.port = '80';
  api_endpoint.pathname = '/vietfleet/backend/api.php';
}
const API_URL = api_endpoint.href;
// Gửi yêu cầu đến backend, kèm phiên và CSRF khi cần, rồi xử lý kết quả JSON hoặc lỗi.
async function api(action, input) {
  const tab = await tab_id(API_URL);
  const response = await fetch(`${API_URL}?action=${encodeURIComponent(action)}`, {
    method: input === undefined ? 'GET' : 'POST', credentials: 'include',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': state.csrf, 'X-Fleet-Tab': tab },
    body: input === undefined ? undefined : JSON.stringify(input),
  });
  let result;
  try { result = await response.json(); } catch { throw new Error('Không nhận được dữ liệu PHP. Hãy mở ứng dụng qua địa chỉ localhost.'); }
  if (!result.ok) {
    if (response.status === 401) { state.user = null; render_login(); }
    throw new Error(result.message || 'Không thể xử lý yêu cầu.');
  }
  if (result.data?.csrf) state.csrf = result.data.csrf;
  return result.data;
}

export { API_URL, api };
