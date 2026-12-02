import { api } from './api.js';
import { render_login } from './auth.js';
import { app } from './dom.js';
import { register_events } from './events.js';
import { load_data } from './shell.js';
import { state } from './state.js';
import { e } from './utils/format.js';

// Khởi động ứng dụng, lấy phiên đăng nhập và tải giao diện phù hợp.
async function boot() {
  try {
    if (location.protocol === 'file:') throw new Error('Bật Apache và MySQL trong XAMPP, rồi mở http://localhost/vietfleet/.');
    const session = await api('session');
    state.csrf = session.csrf;
    state.user = session.user;
    if (state.user) await load_data();
    else render_login(location.hash === '#register');
  } catch (error) {
    app.innerHTML = `<main id="content"><h1>Chưa kết nối được VietFleet</h1><p>${e(error.message)}</p><button class="button" onclick="location.reload()">Thử lại</button></main>`;
  }
}

register_events();
boot();
