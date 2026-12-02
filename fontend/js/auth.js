import { api } from './api.js';
import { brand, icon, toast } from './components.js';
import { field } from './dialogs.js';
import { app } from './dom.js';
import { load_data } from './shell.js';
import { state } from './state.js';

// Hiển thị và xử lý biểu mẫu đăng nhập hoặc đăng ký tài khoản.
function render_login(register = false) {
  app.innerHTML = `<div class="login-page">
    <header class="auth-header">
      <a href="#login" class="auth-brand" aria-label="VietFleet — Đăng nhập">${brand()}</a>
      <a class="auth-nav-link" href="#${register ? 'login' : 'register'}">${register ? 'Đăng nhập' : 'Tạo tài khoản'}</a>
    </header>
    <main class="login-form" id="content">
      <form id="auth-form" class="auth-glass">
        <div class="auth-heading">
          <span class="auth-emblem">${icon('truck')}</span>
          <h1>${register ? 'Tạo tài khoản mới' : 'Đăng nhập hệ thống'}</h1>
          <p class="subtle">${register ? 'Tài khoản mới cần được quản trị viên duyệt trước khi kích hoạt.' : 'Chào mừng trở lại. Nhập thông tin để tiếp tục.'}</p>
        </div>
        ${register ? field('name','Họ và tên') + field('email','Email','email') : ''}
        ${field('username','Tên đăng nhập','text',{ autocomplete: 'username', placeholder:'Nhập tên đăng nhập' })}
        <div class="auth-password">
        ${field('password','Mật khẩu','password',{ minlength:8, maxlength:72, autocomplete: register ? 'new-password' : 'current-password' })}
        <button type="button" class="password-toggle" data-action="toggle_password" aria-label="Hiện mật khẩu" aria-pressed="false">${icon('eye')}</button>
        </div>
        <div class="form-error" role="alert"></div>
        <button class="button primary" type="submit">${register ? 'Gửi đăng ký tài khoản' : 'Đăng nhập vào hệ thống'}${icon('arrow')}</button>
        <div class="login-foot">${register ? 'Đã có tài khoản?' : 'Chưa có tài khoản?'} <a href="#${register ? 'login' : 'register'}">${register ? 'Đăng nhập' : 'Đăng ký ngay'}</a></div>
      </form>
    </main>
    <footer class="auth-footer">VietFleet · Quản lý đội xe & bảo dưỡng</footer>
  </div>`;
  document.querySelector('#auth-form').addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const submit = form.querySelector('[type=submit]');
    submit.disabled = true;
    const original_label = submit.innerHTML;
    submit.textContent = 'Đang xử lý…';
    try {
      const result = await api(register ? 'register' : 'login', Object.fromEntries(new FormData(form)));
      if (register) { location.hash = 'login'; render_login(); toast(result.message); }
      else { state.user = result.user; state.csrf = result.csrf; location.hash = 'dashboard'; await load_data(); }
    } catch (error) { form.querySelector('.form-error').textContent = error.message; }
    finally { submit.disabled = false; submit.innerHTML = original_label; }
  });
}

export { render_login };
