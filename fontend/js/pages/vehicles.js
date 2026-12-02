import { badge, button, heading, icon, panel, table } from '../components.js';
import { labels } from '../config.js';
import { field, open_form } from '../dialogs.js';
import { modal } from '../dom.js';
import { create_form_context } from '../forms/context.js';
import { media_url } from '../media.js';
import { manager } from '../permissions.js';
import { state } from '../state.js';
import { date, e, number } from '../utils/format.js';

// Tạo các hàng phương tiện sau khi áp dụng bộ lọc tìm kiếm và trạng thái.
function vehicle_rows() {
  const search = state.search.toLocaleLowerCase('vi');
  return state.data.vehicles.filter(vehicle => (!state.status || vehicle.trang_thai === state.status) && [vehicle.bien_so,vehicle.loai_xe,vehicle.so_may,vehicle.so_khung].join(' ').toLocaleLowerCase('vi').includes(search)).map(vehicle => [
    `<div class="vehicle-cell">${vehicle.image_url ? `<img src="${e(media_url(vehicle.image_url))}" width="96" height="64" loading="lazy" alt="${e(vehicle.model_name || vehicle.loai_xe)}">` : `<span class="vehicle-placeholder">${icon('truck')}</span>`}<div><strong>${e(vehicle.bien_so)}</strong><br><span class="subtle">${e(vehicle.model_name || vehicle.nhom_xe)}</span></div></div>`, e(vehicle.loai_xe), e(vehicle.nam_san_xuat), `${number(vehicle.odo_hien_tai)} km`,badge(vehicle.trang_thai),
    `<div class="actions">${button('Chi tiết','detail_vehicle',vehicle.ma)}${manager() ? button('Sửa','form_vehicle',vehicle.ma) + (vehicle.trang_thai !== 'NGUNG_SU_DUNG' ? button('Lưu trữ','archive_vehicle',vehicle.ma) : '') : ''}</div>`,
  ]);
}

// Hiển thị trang hồ sơ phương tiện và các thao tác được cấp quyền.
function vehicles() {
  return heading('Phương tiện','Hồ sơ xe, công tơ và thời hạn giấy tờ.',manager() ? button('Thêm phương tiện','form_vehicle','',true) : '')
    + `<div class="toolbar"><input id="vehicle-search" aria-label="Tìm phương tiện" placeholder="Tìm biển số, loại xe, số máy…" value="${e(state.search)}"><select id="vehicle-status" aria-label="Lọc trạng thái"><option value="">Tất cả trạng thái</option>${['SAN_SANG','DA_PHAN_CONG','DANG_VAN_HANH','DANG_BAO_DUONG','KHONG_SAN_SANG','NGUNG_SU_DUNG'].map(status => `<option value="${status}" ${state.status === status ? 'selected' : ''}>${labels[status]}</option>`).join('')}</select>${manager() ? button('Thêm giấy tờ','form_document') : ''}</div>`
    + panel('Danh sách phương tiện', `<div id="vehicle-table">${table(['Biển số','Loại xe','Năm SX','Công tơ','Trạng thái','Thao tác'],vehicle_rows())}</div>`)
    + panel('Giấy tờ phương tiện',table(['Biển số','Loại giấy tờ','Số giấy tờ','Ngày cấp','Hết hạn'],state.data.documents.map(row => [e(row.bien_so),e(labels[row.loai]),e(row.so_giay_to),date(row.ngay_cap),`${date(row.ngay_het_han)} ${row.ngay_het_han && new Date(row.ngay_het_han) < new Date() ? badge('QUA_HAN') : ''}`])));
}
// Mở thông tin chi tiết và giấy tờ của phương tiện được chọn.
function detail_vehicle(id) {
  const vehicle = state.data.vehicles.find(row => String(row.ma) === id);
  if (!vehicle) return;
  modal.innerHTML = `<div class="modal-header"><h2 id="modal-title">Hồ sơ phương tiện ${e(vehicle.bien_so)}</h2><button class="button icon" data-action="close_modal" aria-label="Đóng">${icon('close')}</button></div><div class="profile-modal-card">${vehicle.image_url ? `<figure class="vehicle-hero"><img src="${e(media_url(vehicle.image_url))}" alt="${e(vehicle.model_name || vehicle.loai_xe)}" width="960" height="600"><figcaption>${e(vehicle.model_name || vehicle.loai_xe)} · Ảnh minh họa mẫu xe</figcaption></figure>` : ''}<div class="profile-banner"><div class="stat-icon-wrap" style="width:56px;height:56px;border-radius:14px">${icon('truck')}</div><div class="profile-title-wrap"><h3>${e(vehicle.bien_so)}</h3><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="badge ${vehicle.trang_thai === 'SAN_SANG' ? 'success' : 'outline'}">${labels[vehicle.trang_thai]}</span><span class="badge outline">${e(vehicle.nhom_xe)}</span></div></div></div><dl class="details">${[['Loại xe',vehicle.loai_xe],['Số khung',vehicle.so_khung],['Số máy',vehicle.so_may],['Năm sản xuất',vehicle.nam_san_xuat],['Công tơ hiện tại',`${number(vehicle.odo_hien_tai)} km`],['Km tích lũy',`${number(vehicle.so_km_tich_luy)} km`],['Định mức nhiên liệu',`${number(vehicle.dinh_muc_nhien_lieu)} L/100km`],['Giờ vận hành',vehicle.gio_van_hanh === null ? 'Chưa ghi nhận' : `${number(vehicle.gio_van_hanh)} giờ`]].map(([label,value]) => `<div><dt>${e(label)}</dt><dd>${e(value)}</dd></div>`).join('')}</dl></div><div class="modal-footer"><button type="button" class="button" data-action="close_modal">Đóng</button></div>`;
  modal.showModal();
}

// Mở biểu mẫu thêm, sửa phương tiện hoặc lưu giấy tờ xe.
function show_vehicles_form(action, id) {
  const { data, vehicle_field, group_field, today, submit } = create_form_context(action);
  if (action === 'form_vehicle') {
    const vehicle = data.vehicles.find(row => String(row.ma) === id);
    open_form(vehicle ? 'Sửa hồ sơ phương tiện' : 'Thêm phương tiện',
      field('plate','Biển số','text',{ value:vehicle?.bien_so, maxlength:20 }) + field('type_id','Loại xe','select',{ options:data.vehicle_types.map(row => [row.ma,row.ten]), value:vehicle?.ma_loai_xe })
      + group_field(vehicle?.ma_nhom_xe) + field('year','Năm sản xuất','number',{ value:vehicle?.nam_san_xuat || new Date().getFullYear(), min:1900, max:new Date().getFullYear()+1 })
      + field('chassis','Số khung','text',{ value:vehicle?.so_khung, maxlength:50 }) + field('engine','Số máy','text',{ value:vehicle?.so_may, maxlength:50 })
      + (!vehicle ? field('odo','Công tơ ban đầu (km)','number',{ value:0,min:0,step:'0.001' }) : ''),submit('save_vehicle',vehicle ? { id } : {}));
  } else if (action === 'form_document') {
    open_form('Thêm giấy tờ xe',vehicle_field() + field('type','Loại giấy tờ','select',{ options:['DANG_KIEM','BAO_HIEM','DANG_KY','KHAC'].map(key => [key,labels[key]]) }) + field('number','Số giấy tờ','text',{ maxlength:80 }) + field('issued','Ngày cấp','date',{ value:today }) + field('expires','Ngày hết hạn','date'),submit('save_document'));
  }
}

export { vehicle_rows, vehicles, detail_vehicle, show_vehicles_form };
