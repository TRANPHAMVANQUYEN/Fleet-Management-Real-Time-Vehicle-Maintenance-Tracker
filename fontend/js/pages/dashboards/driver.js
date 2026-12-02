import { badge, button, heading, icon, panel, stat, table } from '../../components.js';
import { labels } from '../../config.js';
import { assignment_actions } from '../assignments.js';
import { driver_overview } from './driver-data.js';
import { state } from '../../state.js';
import { date, date_time, e, number } from '../../utils/format.js';
import { garage_timestamp } from '../../utils/time.js';

// Hiển thị công việc, phương tiện và cảnh báo dành cho tài xế.
function driver_dashboard() {
  const data = state.data;
  const work = driver_overview(data,state.user.ma);
  const enabled = work.active.length > 0;
  const refresh = `<button class="button" data-action="refresh">${icon('refresh')}Làm mới</button>`;
  const header = heading('Tổng quan tài xế',`${state.user.ho_ten} · Lịch và công việc của bạn hôm nay`,refresh,'Cổng tài xế');
  if (!data.my_driver) return header + '<div class="notice" role="status">Tài khoản chưa liên kết hồ sơ tài xế. Vui lòng liên hệ quản lý để bổ sung hồ sơ.</div>';
  const focus = work.active[0] || work.waiting.find(row=>garage_timestamp(row.bat_dau) <= new Date(data.updated_at).getTime()) || work.upcoming[0] || work.waiting[0];
  // Tạo bảng chuyến của tài xế kèm thời gian, trạng thái và thao tác.
  const trip_table = rows => table(['Phương tiện','Ca / chuyến','Bắt đầu','Kết thúc','Trạng thái','Thao tác'],rows.map(row=>[e(row.bien_so),e(row.ca_chuyen),date_time(row.bat_dau),date_time(row.ket_thuc),badge(row.trang_thai),assignment_actions(row)]));
  const focus_action = focus ? assignment_actions(focus) : '';
  const focus_card = focus ? `<div class="driver-focus"><div><strong class="driver-focus-plate">${e(focus.bien_so)}</strong><p>${e(focus.ca_chuyen)}</p><p>${date_time(focus.bat_dau)} → ${date_time(focus.ket_thuc)}</p>${badge(focus.trang_thai)}</div>${focus_action !== '—' ? `<div class="actions">${focus_action}</div>` : ''}</div>` : '<div class="empty">Bạn chưa có chuyến được giao còn hiệu lực hoặc sắp tới. Lịch sẽ xuất hiện khi điều phối viên phân công.</div>';
  const warning_rows = [...work.vehicles.filter(v=>['KHONG_SAN_SANG','DANG_BAO_DUONG','NGUNG_SU_DUNG'].includes(v.trang_thai)).map(v=>`<div class="alert-row"><span class="alert-icon">${icon('warning')}</span><div><strong>${e(v.bien_so)}</strong><p>${e(labels[v.trang_thai])} · Liên hệ điều phối trước khi vận hành.</p></div></div>`),...work.warnings.map(row=>`<div class="alert-row"><span class="alert-icon">${icon('tool')}</span><div><strong>${e(row.bien_so)} · ${e(row.ten)}</strong><p>${e(labels[row.muc_canh_bao])}${row.den_ngay ? ` · Hạn ${date(row.den_ngay)}` : ''}</p></div></div>`),...work.incidents.map(row=>`<div class="alert-row"><span class="alert-icon">${icon('warning')}</span><div><strong>${e(row.bien_so)} · ${Number(row.mat_an_toan) ? 'Sự cố mất an toàn' : 'Sự cố chưa xử lý'}</strong><p>${e(row.mo_ta)}</p></div></div>`)];
  const summary = header
    + `<div class="stats driver-stats">${stat('Chuyến hôm nay',number(work.today_trips.length),date(work.today),'calendar')}${stat('Chờ xác nhận',number(work.waiting.length),'Chuyến còn thời gian nhận','users')}${stat('Chuyến sắp tới',number(work.upcoming.length),'Bắt đầu sau thời điểm hiện tại','route')}${stat('Yêu cầu đang xử lý',number(work.requests.filter(r=>!['HOAN_TAT','TU_CHOI','DA_HUY'].includes(r.trang_thai)).length),'Chỉ yêu cầu do bạn gửi','tool')}</div>`
    + panel(work.active.length ? 'Chuyến hiện tại' : 'Chuyến tiếp theo',focus_card)
    + panel('Thao tác nhanh',`<div class="driver-quick-actions">${button('Ghi km cuối chuyến','form_mileage','',false,!enabled)}${button('Ghi nhiên liệu','form_fuel','',false,!enabled)}${button('Báo sự cố','form_incident','',false,!enabled)}${button('Gửi yêu cầu bảo dưỡng','form_request','',false,!enabled)}</div><p class="dashboard-help" role="status">${enabled ? 'Bạn đã nhận chuyến đang trong thời gian thực hiện. Chọn thao tác để ghi nhận vận hành.' : 'Nhận chuyến và đến thời gian thực hiện để ghi km, nhiên liệu, báo sự cố hoặc gửi yêu cầu bảo dưỡng.'}</p>`);
  if (!work.active.length && !work.waiting.length && !work.upcoming.length && !work.today_trips.length && !work.requests.length) return summary;
  return summary + panel('Chuyến cần xác nhận',work.waiting.length ? trip_table(work.waiting) : '<div class="empty">Không có chuyến đang chờ bạn xác nhận.</div>')
    + panel('Lịch hôm nay',work.today_trips.length ? trip_table(work.today_trips) : '<div class="empty">Bạn chưa có chuyến trong hôm nay.</div>')
    + panel('Lịch sắp tới',work.upcoming.length ? trip_table(work.upcoming) : '<div class="empty">Bạn chưa có lịch phân công sắp tới.</div>','<a href="#assignments" class="subtle">Xem lịch của tôi →</a>')
    + panel('Tình trạng xe được giao',warning_rows.length ? warning_rows.join('') : '<div class="empty">Không có cảnh báo hoặc sự cố chưa xử lý trên các xe được giao còn hiệu lực.</div>')
    + panel('Yêu cầu tôi đã gửi',work.requests.length ? table(['Phương tiện','Hạng mục / nội dung','Gửi lúc','Tiến độ'],work.requests.map(row=>[e(row.bien_so),`<strong>${e(row.hang_muc)}</strong><p>${e(row.mo_ta)}</p>`,date_time(row.tao_luc),badge(row.trang_thai_lenh === 'CHO_BAN_GIAO' ? 'CHO_BAN_GIAO' : row.trang_thai)])) : '<div class="empty">Bạn chưa gửi yêu cầu sửa chữa hoặc bảo dưỡng.</div>');
}

export { driver_dashboard };
