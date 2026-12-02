import { api } from './api.js';
import { brand, icon } from './components.js';
import { labels, pages } from './config.js';
import { app } from './dom.js';
import { avatar_img } from './media.js';
import { assignments } from './pages/assignments.js';
import { dashboard } from './pages/dashboards/index.js';
import { drivers } from './pages/drivers.js';
import { expenses } from './pages/expenses.js';
import { fuel } from './pages/fuel.js';
import { maintenance } from './pages/maintenance.js';
import { members } from './pages/members.js';
import { mileage } from './pages/mileage.js';
import { monitoring } from './pages/monitoring.js';
import { profile_page } from './pages/profile.js';
import { system } from './pages/system.js';
import { vehicles } from './pages/vehicles.js';
import { can_finance, has_role, manager } from './permissions.js';
import { state, system_state } from './state.js';
import { date_time, e } from './utils/format.js';

// Lấy danh sách trang và tên hiển thị phù hợp với vai trò người dùng.
function visible_pages() {
  if (has_role('QUAN_TRI')) return ['dashboard','system','system_roles','system_settings','system_audit','profile'].map(key=> {
    const page = pages.find(row=>row[0] === key);
    return [key,key === 'dashboard' ? 'Tổng quan hệ thống' : page[1],page[2]];
  });
  return pages.filter(([key]) => {
    if (has_role('GARA') && !manager()) return ['dashboard','profile','maintenance'].includes(key);
    if (key === 'members') return has_role('QUAN_LY');
    if (key === 'system' || key.startsWith('system_')) return has_role('QUAN_TRI');
    if (key === 'drivers') return has_role('QUAN_LY','QUAN_TRI','DIEU_PHOI');
    if (key === 'expenses') return can_finance();
    return true;
  }).map(([key,label,symbol]) => [key,key === 'maintenance' && has_role('GARA') && !manager() ? 'Công việc bảo dưỡng' : label,symbol]);
}

// Tải dữ liệu theo phiên đăng nhập và cập nhật giao diện khi được yêu cầu.
async function load_data(render = true) {
  state.data = await api('snapshot');
  state.user = state.data.current_user || state.user;
  if (has_role('QUAN_TRI')) system_state.audit = await api('system_audit', system_state.filters);
  if (render) render_shell();
}

// Dựng khung ứng dụng, menu điều hướng và thông tin tài khoản.
function render_shell() {
  const focus_content = document.querySelector('#navigation-drawer')?.open;
  const available = visible_pages();
  const requested = location.hash.slice(1);
  state.page = available.some(([key]) => key === requested) ? requested : 'dashboard';
  const title = available.find(([key]) => key === state.page)[1];
  const user = state.user;
  app.innerHTML = `<div class="shell">
    <dialog id="navigation-drawer" class="navigation-drawer" aria-label="Menu điều hướng">
    <aside class="sidebar">
      <div class="drawer-heading">${brand()}<button type="button" class="menu-toggle drawer-close" data-action="close_navigation" aria-label="Đóng menu">${icon('close')}</button></div>
      <div class="nav-label">Không gian làm việc</div>
      <nav aria-label="Điều hướng chính">${available.map(([key,label,symbol]) => `${key === 'system' ? '<div class="nav-label">Quản trị hệ thống</div>' : ''}<a href="#${key}" class="${state.page === key ? 'active' : ''}" ${state.page === key ? 'aria-current="page"' : ''}>${icon(symbol)}${label}</a>`).join('')}</nav>
      <div class="sidebar-footer"><strong>VietFleet</strong> · Topic 17<br>Quản trị đội xe & bảo dưỡng thời gian thực</div>
    </aside>
    </dialog>
    <div class="workspace">
      <header class="topbar">
        <div class="header-start">
          <button type="button" id="menu-toggle" class="menu-toggle" data-action="open_navigation" aria-label="Mở menu điều hướng" aria-controls="navigation-drawer" aria-expanded="false">${icon('menu')}</button>
          <a href="#dashboard" class="header-brand" aria-label="VietFleet — Trang tổng quan">${brand()}</a>
          <div class="breadcrumb"><span>${e(title)}</span></div>
        </div>
        <div class="profile-actions">
          <button type="button" class="profile" data-action="my_profile" aria-label="Xem hồ sơ cá nhân" title="Xem thông tin tài khoản">
            <span class="avatar">${avatar_img(user.ho_ten, 38, user)}<span class="avatar-status-dot"></span></span>
            <div class="profile-info">
              <strong>${e(user.ho_ten)}</strong>
              <small>${e(user.roles.map(role => labels[role] || role).join(' · '))}</small>
            </div>
          </button>
          <button class="button-logout" aria-label="Đăng xuất khỏi hệ thống" data-action="logout" title="Đăng xuất khỏi hệ thống">
            ${icon('logout')}
            <span>Đăng xuất</span>
          </button>
        </div>
      </header>
      <main id="content" tabindex="-1">
        <div id="page-content"></div>
        <footer class="footer-note">
          <span>VietFleet · Hệ thống Quản trị Đội xe & Bảo dưỡng Thời gian thực</span>
          <span>Cập nhật ${e(date_time(state.data?.updated_at))}</span>
        </footer>
      </main>
    </div>
  </div>`;
  render_page();
  const drawer = document.querySelector('#navigation-drawer');
  drawer.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const controls = [...drawer.querySelectorAll('button:not(:disabled), a[href]')];
    const first = controls[0];
    const last = controls.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault(); last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault(); first.focus();
    }
  });
  drawer.addEventListener('close', () => {
    document.querySelector('#menu-toggle')?.setAttribute('aria-expanded','false');
    document.body.classList.remove('navigation-open');
  });
  drawer.addEventListener('click', event => {
    if (event.target !== drawer) return;
    const bounds = drawer.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) drawer.close();
  });
  document.body.classList.remove('navigation-open');
  if (focus_content) document.querySelector('#content').focus({ preventScroll:true });
}
// Hiển thị nội dung và cập nhật tiêu đề cho trang đang được chọn.
function render_page() {
  const renderers = { profile: profile_page, dashboard, vehicles, drivers, members, assignments, mileage, fuel, maintenance, monitoring, expenses, system, system_roles:system, system_settings:system, system_audit:system };
  document.querySelector('#page-content').innerHTML = renderers[state.page]();
  document.title = `${visible_pages().find(([key]) => key === state.page)[1]} · VietFleet`;
}

export { visible_pages, load_data, render_shell, render_page };
