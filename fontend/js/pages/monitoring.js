import { badge, button, heading, panel, table } from '../components.js';
import { TELEMETRY_STALE_SECONDS } from '../config.js';
import { coordinates } from '../monitoring-map.js';
import { field, open_form } from '../dialogs.js';
import { create_form_context } from '../forms/context.js';
import { can_operate, manager } from '../permissions.js';
import { state } from '../state.js';
import { date_time, e, number } from '../utils/format.js';

// Hiển thị vị trí gần nhất, trạng thái xe và các sự cố đã ghi nhận.
function monitoring() {
  return heading('Giám sát & sự cố','Theo dõi dữ liệu gần nhất và các vấn đề cần xử lý.',`<button class="button" data-action="toggle_refresh">${state.auto_refresh ? 'Tạm dừng cập nhật' : 'Bật cập nhật 15 giây'}</button>${can_operate() ? button('Báo sự cố','form_incident','',true) : ''}`)
    + '<div class="notice">Vị trí hiển thị từ bản tin thiết bị hoặc địa điểm được gán trong hệ thống. Xe chưa có vị trí sẽ hiển thị “Chưa có dữ liệu GPS”.</div>'
    + panel('Dữ liệu phương tiện',table(['Phương tiện','Trạng thái','Km tích lũy','Vị trí gần nhất','Thời điểm vị trí','Nguồn vị trí'],state.data.monitoring.map(row => [e(row.bien_so),badge(row.trang_thai),`${number(row.so_km_tich_luy)} km`, !coordinates(row) ? 'Chưa có dữ liệu GPS' : `<button type="button" class="vehicle-location-link" data-action="show_vehicle_map" data-id="${e(row.ma_xe)}" aria-label="Xem vị trí gần nhất của xe ${e(row.bien_so)}">${row.ten_dia_diem ? `<strong>${e(row.ten_dia_diem)}</strong><span>${e(row.dia_chi)}</span>` : `<span>${coordinates(row).join(', ')}</span>`}<small>Xem bản đồ ↗</small></button>`, date_time(row.location_updated_at || row.vi_tri_luc), !coordinates(row) ? 'Chưa có dữ liệu GPS' : row.location_source === 'assigned' ? 'Địa điểm được gán' : Number(row.tuoi_vi_tri_giay) > (state.data.telemetry_stale_seconds || TELEMETRY_STALE_SECONDS) ? badge('Dữ liệu cũ') : badge('Đã cập nhật')])))
    + panel('Sự cố đã ghi nhận',table(['Phương tiện','Thời điểm','Mô tả','An toàn','Xử lý'],state.data.inspections.map(row => [e(row.bien_so),date_time(row.thoi_diem),e(row.mo_ta),Number(row.mat_an_toan) ? badge('MAT_AN_TOAN') : badge('BINH_THUONG'),Number(row.da_xu_ly) ? 'Đã xử lý' : manager() ? button('Xác nhận đã xử lý','resolve_incident',row.ma) : 'Chờ xử lý'])));
}

// Mở biểu mẫu báo sự cố và đánh dấu tình trạng mất an toàn của xe.
function show_monitoring_form(action, id) {
  const { vehicle_field, submit } = create_form_context(action);
  if (action === 'form_incident') {
    open_form('Báo sự cố phương tiện',vehicle_field() + field('unsafe','Xe mất an toàn, cần dừng vận hành','checkbox') + field('description','Mô tả sự cố','textarea',{ wide:true }),submit('report_incident'));
  }
}

export { monitoring, show_monitoring_form };
