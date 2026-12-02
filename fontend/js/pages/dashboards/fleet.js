import { render_bar_chart, render_donut_chart } from '../../charts.js';
import { badge, button, heading, icon, panel, stat, table } from '../../components.js';
import { labels } from '../../config.js';
import { avatar_img } from '../../media.js';
import { assignment_actions } from '../assignments.js';
import { can_dispatch } from '../../permissions.js';
import { state } from '../../state.js';
import { date, date_time, e, money, number } from '../../utils/format.js';

// Hiển thị tổng quan đội xe, chi phí, phân công và cảnh báo bảo dưỡng.
function fleet_dashboard() {
  const data = state.data;
  const active = data.vehicles.filter(vehicle => vehicle.trang_thai !== 'NGUNG_SU_DUNG');
  const alerts = data.schedules.filter(schedule => ['GAN_HAN','DEN_HAN','QUA_HAN'].includes(schedule.muc_canh_bao));
  const ready = active.filter(vehicle => vehicle.trang_thai === 'SAN_SANG').length;
  const requests = data.requests.filter(request => !['HOAN_TAT','TU_CHOI','DA_HUY'].includes(request.trang_thai));
  const costs = data.expenses.filter(expense => Number(expense.doi_soat) === 1 && expense.phat_sinh_luc.slice(0,7) === new Date().toLocaleDateString('sv-SE').slice(0,7)).reduce((sum, expense) => sum + Number(expense.so_tien), 0);
  const current = data.assignments.filter(row => ['CHO_XAC_NHAN','DA_XAC_NHAN','DANG_THUC_HIEN'].includes(row.trang_thai)).slice(0,5);

  const status_counts = [
    { label: 'Sẵn sàng', count: active.filter(v => v.trang_thai === 'SAN_SANG').length, color: '#10b981' },
    { label: 'Đã phân công', count: active.filter(v => v.trang_thai === 'DA_PHAN_CONG').length, color: 'var(--brand-sky)' },
    { label: 'Đang bảo dưỡng', count: active.filter(v => v.trang_thai === 'DANG_BAO_DUONG').length, color: '#f59e0b' },
    { label: 'Không sẵn sàng', count: active.filter(v => v.trang_thai === 'KHONG_SAN_SANG').length, color: '#ef4444' },
  ];
  const readiness_pct = active.length ? Math.round((ready / active.length) * 100) : 0;
  const donut_html = render_donut_chart(status_counts, active.length, `${readiness_pct}%`, 'Sẵn sàng');

  const current_month = new Date().toLocaleDateString('sv-SE').slice(0,7);
  const vehicle_costs = active.map(v => {
    const cost = data.expenses.filter(e => e.ma_xe === v.ma && Number(e.doi_soat) === 1 && e.phat_sinh_luc.slice(0,7) === current_month)
      .reduce((s, row) => s + Number(row.so_tien), 0);
    return {
      label: v.bien_so,
      val: cost,
      formatted: money(cost),
      formatted_short: cost >= 1000000 ? `${(cost/1000000).toFixed(1)} tr` : cost > 0 ? `${(cost/1000).toFixed(0)}k` : '0 ₫',
      color: cost > 2000000 ? '#ef4444' : cost > 0 ? 'var(--brand-sky)' : '#94a3b8'
    };
  });
  const bar_html = render_bar_chart(vehicle_costs, 210, { show_labels: false, scrollable: true });

  const pipeline_counts = [
    { label: 'Chờ duyệt', count: data.requests.filter(r => ['CHO_DUYET','CAN_BO_SUNG'].includes(r.trang_thai)).length, color: '#f59e0b' },
    { label: 'Đã đặt lịch', count: data.requests.filter(r => ['DA_DUYET','DA_DAT_LICH'].includes(r.trang_thai)).length, color: '#0284c7' },
    { label: 'Đang thực hiện', count: data.requests.filter(r => ['DANG_THUC_HIEN'].includes(r.trang_thai_lenh || r.trang_thai)).length, color: 'var(--brand-sky)' },
    { label: 'Chờ giao / Xong', count: data.requests.filter(r => ['CHO_BAN_GIAO','HOAN_TAT'].includes(r.trang_thai_lenh || r.trang_thai)).length, color: '#10b981' },
  ];
  const pipeline_html = `
    <div class="pipeline-steps">
      ${pipeline_counts.map(p => `
        <div class="pipeline-step" style="border-top-color:${p.color}">
          <div class="pipeline-step-count" style="color:${p.color}">${p.count}</div>
          <div class="pipeline-step-label">${e(p.label)}</div>
        </div>
      `).join('')}
    </div>
  `;

  return heading('Tổng quan đội xe','Tình hình vận hành, phân bổ chi phí và giám sát thời gian thực.', `<button class="button" data-action="refresh">${icon('refresh')}Làm mới</button>${can_dispatch() ? button('Tạo phân công','form_assignment','',true) : ''}`)
    + `<div class="stats">
        ${stat('Tổng phương tiện',number(active.length),'Phương tiện đang quản lý','truck')}
        ${stat('Xe sẵn sàng',number(ready),'Có thể điều phối chuyến mới','route')}
        ${stat('Yêu cầu bảo dưỡng',number(requests.length),`${alerts.length} hạng mục gần hoặc đến hạn`,'tool')}
        ${stat('Chi phí tháng này',`<span style="font-size:26px">${money(costs)}</span>`,'Chỉ tính khoản đã đối soát','chart')}
      </div>`
    + `<div class="grid-charts">
        <section class="chart-card">
          <div class="chart-card-head">
            <h3>${icon('truck')} Trạng thái vận hành đội xe</h3>
            <span class="badge outline">Tổng ${active.length} xe</span>
          </div>
          ${donut_html}
        </section>
        <section class="chart-card">
          <div class="chart-card-head">
            <h3>${icon('chart')} Chi phí đối soát trong tháng</h3>
            <span class="badge outline">${current_month}</span>
          </div>
          ${bar_html}
        </section>
      </div>`
    + `<div class="grid-two">
        <section class="chart-card" style="margin-bottom:0">
          <div class="chart-card-head">
            <h3>${icon('tool')} Quy trình xử lý yêu cầu bảo dưỡng</h3>
            <a href="#maintenance" class="subtle">Quản lý bảo dưỡng →</a>
          </div>
          <p class="subtle" style="margin:0 0 8px">Tiến độ 4 giai đoạn xử lý giữa quản lý đội xe và gara đối tác:</p>
          ${pipeline_html}
        </section>
        ${panel('Cần chú ý & Cảnh báo an toàn', alerts.length ? alerts.slice(0,4).map(row => `<div class="alert-row"><span class="alert-icon">${icon('warning')}</span><div><strong>${e(row.bien_so)} · ${e(row.ten)}</strong><p>${e(labels[row.muc_canh_bao])}${row.den_km ? ` · Còn ${number(Number(row.den_km)-Number(row.so_km_tich_luy))} km` : ''}${row.den_ngay ? ` · Hạn ${date(row.den_ngay)}` : ''}</p></div></div>`).join('') : '<div class="empty">Không có cảnh báo bảo dưỡng mới.</div>', '<a href="#maintenance" class="subtle">Xem lịch →</a>')}
      </div>`
    + panel('Phân công đang theo dõi', table(['Phương tiện','Tài xế','Ca / chuyến','Thời gian','Trạng thái','Thao tác'], current.map(row => [
        `<strong>${e(row.bien_so)}</strong>`,
        `<div class="driver-cell"><span class="driver-avatar" style="width:32px;height:32px">${avatar_img(row.ho_ten, 32)}</span><strong>${e(row.ho_ten)}</strong></div>`,
        e(row.ca_chuyen),
        `${date_time(row.bat_dau)}<br><span class="subtle">${date_time(row.ket_thuc)}</span>`,
        badge(row.trang_thai), assignment_actions(row)
      ])), '<a href="#assignments" class="subtle">Tất cả phân công →</a>');
}

// Mốc giờ CSDL được trả theo múi giờ Việt Nam; dùng cùng mốc tải dữ liệu cho toàn trang.

export { fleet_dashboard };
