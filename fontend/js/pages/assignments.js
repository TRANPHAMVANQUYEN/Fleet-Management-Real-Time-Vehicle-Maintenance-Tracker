import { badge, button, heading, icon, panel, table, toast } from '../components.js';
import { labels } from '../config.js';
import { field, open_form } from '../dialogs.js';
import { create_form_context } from '../forms/context.js';
import { avatar_img } from '../media.js';
import { can_dispatch, has_role } from '../permissions.js';
import { state } from '../state.js';
import { date_time, e } from '../utils/format.js';

// Tạo các thao tác phân công phù hợp với vai trò và trạng thái chuyến.
function assignment_actions(row) {
  if (row.trang_thai === 'CHO_XAC_NHAN') {
    if (row.xac_nhan_luc) return 'Phân công đã được xử lý. Vui lòng làm mới.';
    if (can_dispatch()) return `<div class="actions">${button('Sửa','form_edit_assignment',row.ma)}${button('Xóa','delete_assignment',row.ma)}</div>`;
    if (new Date(row.ket_thuc.replace(' ','T')) <= new Date()) return 'Hết thời gian nhận chuyến';
    return has_role('TAI_XE') && String(state.data.my_driver?.ma) === String(row.ma_tai_xe)
      ? button('Xác nhận nhận chuyến','confirm_assignment',row.ma) : 'Chờ tài xế nhận chuyến';
  }
  return can_dispatch() && ['DA_XAC_NHAN','DANG_THUC_HIEN'].includes(row.trang_thai) ? button('Hoàn tất','finish_assignment',row.ma) : '—';
}

// Hiển thị danh sách phân công cùng lịch, trạng thái và thao tác được phép.
function assignments() {
  return heading('Phân công tài xế',can_dispatch() ? 'Phân công chờ tài xế xác nhận có thể sửa hoặc xóa. Sau khi nhận chuyến, phân công được khóa chỉnh sửa.' : 'Phân công mới cần được tài xế xác nhận trước khi vận hành.',`<button class="button" data-action="refresh">${icon('refresh')}Làm mới</button>${can_dispatch() ? button('Tạo phân công','form_assignment','',true) : ''}`)
    + panel('Nhật ký phân công',table(['Phương tiện','Tài xế','Ca / chuyến','Bắt đầu','Kết thúc','Trạng thái','Thao tác'],state.data.assignments.map(row => [
      `<strong>${e(row.bien_so)}</strong>`,
      `<div class="driver-cell"><span class="driver-avatar" style="width:32px;height:32px">${avatar_img(row.ho_ten, 32)}</span><strong>${e(row.ho_ten)}</strong></div>`,
      e(row.ca_chuyen),
      date_time(row.bat_dau),
      date_time(row.ket_thuc),
      `${badge(row.trang_thai)}${row.xac_nhan_luc ? `<br><small>Đã nhận lúc ${date_time(row.xac_nhan_luc)}</small>` : ''}${row.ly_do_huy ? `<br><small>${e(row.ly_do_huy)}</small>` : ''}`,
      assignment_actions(row)
    ])));
}

// Mở biểu mẫu tạo hoặc chỉnh sửa phân công xe và tài xế.
function show_assignments_form(action, id) {
  const { data, submit } = create_form_context(action);
  if (['form_assignment','form_edit_assignment'].includes(action)) {
    if (!can_dispatch()) return;
    const editing = action === 'form_edit_assignment';
    const trip = editing ? data.assignments.find(row=>String(row.ma) === id) : null;
    if (editing && (!trip || trip.trang_thai !== 'CHO_XAC_NHAN' || trip.xac_nhan_luc)) { toast('Chỉ được sửa phân công khi tài xế chưa xác nhận nhận chuyến.'); return; }
    const cars = data.vehicles.filter(row=>row.trang_thai !== 'NGUNG_SU_DUNG' || String(row.ma) === String(trip?.ma_xe)).map(row=>[row.ma,`${row.bien_so}${['KHONG_SAN_SANG','DANG_BAO_DUONG','NGUNG_SU_DUNG'].includes(row.trang_thai) ? ' · '+labels[row.trang_thai] : ''}`]);
    const drivers = data.drivers.filter((row,index,rows)=>(String(row.ma) === String(trip?.ma_tai_xe) || (Number(row.hoat_dong) && row.ma_tai_khoan && row.trang_thai_tai_khoan === 'HOAT_DONG' && row.vai_tro_tai_khoan?.split(',').includes('TAI_XE'))) && rows.findIndex(other=>other.ma === row.ma) === index).map(row=>[row.ma,`${row.ho_ten}${!Number(row.hoat_dong) || row.trang_thai_tai_khoan !== 'HOAT_DONG' ? ' · Không sẵn sàng' : ''}`]);
    open_form(editing ? `Sửa phân công #${id}` : 'Tạo phân công',field('vehicle_id','Phương tiện','select',{options:cars,value:trip?.ma_xe}) + field('driver_id','Tài xế','select',{options:drivers,value:trip?.ma_tai_xe}) + field('start','Bắt đầu','datetime-local',{value:trip?.bat_dau?.replace(' ','T').slice(0,19),step:1}) + field('end','Kết thúc','datetime-local',{value:trip?.ket_thuc?.replace(' ','T').slice(0,19),step:1}) + field('route','Ca / chuyến','text',{wide:true,maxlength:120,value:trip?.ca_chuyen}) + (editing ? '<p class="field wide">Sau khi sửa, phân công vẫn chờ tài xế xác nhận. Xe, tài xế, thời gian và giấy tờ sẽ được kiểm tra lại khi lưu.</p>' : ''),submit(editing ? 'update_assignment' : 'assign',editing ? {id,revision:trip.revision} : {}));
  }
}

export { assignment_actions, assignments, show_assignments_form };
