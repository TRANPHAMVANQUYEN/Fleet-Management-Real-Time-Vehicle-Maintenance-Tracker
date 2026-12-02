import { api } from '../api.js';
import { badge, button, heading, panel, table, toast } from '../components.js';
import { labels } from '../config.js';
import { field, open_form } from '../dialogs.js';
import { can_operate, manager } from '../permissions.js';
import { load_data } from '../shell.js';
import { state } from '../state.js';
import { date_time, e, number } from '../utils/format.js';

// Hiển thị nhật ký số công tơ mét và quãng đường đã ghi nhận.
function mileage() {
  return heading('Nhật ký quãng đường','Ghi nhận công tơ cuối chuyến và theo dõi số km tích lũy.',can_operate() ? button('Ghi số km','form_mileage','',true) : '')
    + panel(manager() ? 'Công tơ toàn đội xe' : 'Công tơ xe được phân công',table(['Phương tiện','Công tơ hiện tại','Km tích lũy','Trạng thái'],state.data.vehicles.map(row => [e(row.bien_so),`${number(row.odo_hien_tai)} km`,`${number(row.so_km_tich_luy)} km`,badge(row.trang_thai)])))
    + panel('Lịch sử công tơ',table(['Phương tiện','Chuyến phân công','Thời điểm','Công tơ','Km tích lũy','Nguồn'],state.data.mileage.map(row => [e(row.bien_so),row.ma_phan_cong ? `#${e(row.ma_phan_cong)} · ${e(row.ca_chuyen)}` : 'Ghi trực tiếp / dữ liệu cũ',date_time(row.do_luc),`${number(row.odo)} km`,`${number(row.so_km_tich_luy)} km`,e(labels[row.nguon])])));
}

// Lấy dữ liệu mới và mở biểu mẫu ghi quãng đường cho xe, chuyến hợp lệ.
async function open_mileage_form() {
  await load_data(false);
  const data = state.data;
  const is_manager = manager();
  const now = new Date();
  const trips = data.assignments.filter(row => ['DA_XAC_NHAN','DANG_THUC_HIEN'].includes(row.trang_thai)
    && new Date(row.bat_dau.replace(' ','T')) <= now && new Date(row.ket_thuc.replace(' ','T')) >= now
    && (is_manager || String(row.ma_tai_xe) === String(data.my_driver?.ma)));
  const vehicles = data.vehicles.filter(row => row.trang_thai !== 'NGUNG_SU_DUNG' && (is_manager || trips.some(trip => String(trip.ma_xe) === String(row.ma))));
  const first = vehicles[0];
  open_form('Ghi số km cuối chuyến',
    field('vehicle_id','Phương tiện','select',{options:vehicles.map(row => [row.ma,row.bien_so]),value:first?.ma})
    + field('start_odo','Km đầu chuyến','number',{readonly:'',min:0,step:'0.001',value:first?.odo_hien_tai,hint:'Tự lấy công tơ đã lưu của xe, không nhập tay.'})
    + field('end_odo','Km cuối chuyến','number',{min:0,step:'0.001'})
    + field('assignment_id','Chuyến được phân công','select',{required:!is_manager,hint:is_manager ? 'Có thể ghi trực tiếp cho xe hoặc chọn chuyến đang thực hiện.' : 'Chỉ hiện chuyến đã nhận và đang trong thời gian thực hiện.'})
    + (!vehicles.length ? '<p class="field wide">Bạn chưa có chuyến đã xác nhận đang trong thời gian thực hiện. Vui lòng nhận chuyến hoặc liên hệ điều phối.</p>' : ''),
    input => api('log_mileage',input),'Lưu & cập nhật công tơ',dialog => {
      const vehicle_select = dialog.querySelector('#field-vehicle_id');
      const trip_select = dialog.querySelector('#field-assignment_id');
      const start = dialog.querySelector('#field-start_odo');
      const end = dialog.querySelector('#field-end_odo');
      // Đồng bộ số công tơ mét đầu và lựa chọn chuyến theo xe đang chọn.
      const sync_vehicle = () => {
        const vehicle = vehicles.find(row => String(row.ma) === vehicle_select.value);
        start.value = vehicle?.odo_hien_tai ?? '';
        end.value = '';
        if (vehicle) end.min = String(Number(vehicle.odo_hien_tai)+0.001);
        const available = trips.filter(row => String(row.ma_xe) === vehicle_select.value);
        trip_select.innerHTML = `<option value="">${is_manager ? 'Ghi trực tiếp cho xe (không gắn chuyến)' : 'Chọn chuyến được phân công'}</option>`
          + available.map(row => `<option value="${e(row.ma)}">#${e(row.ma)} · ${e(row.ca_chuyen)} · ${e(date_time(row.bat_dau))} → ${e(date_time(row.ket_thuc))}</option>`).join('');
        if (!is_manager && available.length === 1) trip_select.value = String(available[0].ma);
        trip_select.disabled = !vehicle;
        dialog.querySelector('[type=submit]').disabled = !vehicle;
      };
      vehicle_select.addEventListener('change',sync_vehicle);
      sync_vehicle();
    });
}

// Chuyển thao tác ghi nhật ký sang biểu mẫu quãng đường.
function show_mileage_form(action, id) {
  if (action === 'form_mileage') {
    open_mileage_form().catch(error => toast(error.message));
  }
}

export { mileage, open_mileage_form, show_mileage_form };
