import { api } from '../api.js';
import { badge, button, heading, icon, panel, table } from '../components.js';
import { PRESET_MAINTENANCE_IMAGES, labels } from '../config.js';
import { field, open_form } from '../dialogs.js';
import { create_form_context } from '../forms/context.js';
import { get_request_image, get_request_images, media_url } from '../media.js';
import { can_operate, has_role, manager } from '../permissions.js';
import { state } from '../state.js';
import { date, date_time, e, number } from '../utils/format.js';

// Tạo các nút xử lý yêu cầu bảo dưỡng theo vai trò và trạng thái hiện tại.
function request_actions(row) {
  const is_manager = manager();
  let actions = '';
  if (is_manager && ['CHO_DUYET','CAN_BO_SUNG'].includes(row.trang_thai)) actions += button('Duyệt','approve',row.ma) + button('Từ chối','reject',row.ma);
  if (is_manager && row.trang_thai === 'DA_DUYET') actions += button('Đặt lịch','form_booking',row.ma);
  if ((is_manager || has_role('GARA')) && row.trang_thai === 'DA_DAT_LICH') actions += button('Tiếp nhận','receive',row.ma);
  if ((is_manager || has_role('GARA')) && row.trang_thai_lenh === 'DANG_THUC_HIEN') actions += button('Báo hoàn thành','form_complete',row.ma);
  if (is_manager && row.trang_thai_lenh === 'CHO_BAN_GIAO') actions += button('Bàn giao','form_handover',row.ma);
  return `<div class="actions">${actions || '—'}</div>`;
}

// Hiển thị yêu cầu bảo dưỡng, cảnh báo và các bước xử lý được phép.
function maintenance() {
  const garage = has_role('GARA') && !manager();
  return (garage ? heading('Công việc bảo dưỡng',state.data.current_garage?.ten || 'Lịch hẹn và công việc được giao cho gara.','','Cổng gara đối tác') : heading('Bảo dưỡng','Chủ động theo dõi đến hạn và xử lý yêu cầu tại gara.',`${manager() ? button('Thiết lập chu kỳ','form_rule') : ''}${can_operate() ? button('Tạo yêu cầu','form_request','',true) : ''}`))
    + (garage ? '' : panel('Lịch bảo dưỡng định kỳ',table(['Phương tiện','Hạng mục','Mốc km tiếp theo','Ngày đến hạn','Giờ đến hạn','Tình trạng','Thao tác'],state.data.schedules.map(row => [e(row.bien_so),e(row.ten),row.den_km === null ? '—' : `${number(row.den_km)} km`,date(row.den_ngay),row.den_gio === null ? '—' : number(row.den_gio),badge(row.muc_canh_bao),can_operate() ? button('Tạo yêu cầu','form_scheduled_request',row.ma_ap_dung) : '—']))))
    + panel('Yêu cầu & tiến độ bảo dưỡng',table(['Mã / phương tiện','Hạng mục & nội dung','Hình ảnh hiện trường','Mức độ','Gara / lịch hẹn','Trạng thái','Thao tác'],state.data.requests.map(row => {
      const img = get_request_image(row.ma);
      const img_html = img ? `<button type="button" class="maintenance-thumb-wrap image-button" data-action="view_image" data-id="${e(row.ma)}" aria-label="Xem ảnh yêu cầu #${e(row.ma)}"><img src="${e(media_url(img.url))}" width="112" height="72" loading="lazy" class="maintenance-thumb" alt="${e(img.caption)}"><span>Xem ảnh (${get_request_images(row.ma).length})</span></button>` : `<div class="no-thumb">Không có ảnh</div>`;
      return [
        `<strong>#${e(row.ma)} · ${e(row.bien_so)}</strong>`,
        `<strong>${e(row.hang_muc)}</strong><br><span class="subtle">${e(row.mo_ta)}</span>${row.ket_qua ? `<br><span class="subtle">Kết quả: ${e(row.ket_qua)}</span>` : ''}`,
        img_html,
        badge(row.muc_do),
        `${e(row.gara || 'Chưa đặt lịch')}<br><span class="subtle">${date_time(row.bat_dau)}</span>`,
        badge(row.trang_thai_lenh === 'CHO_BAN_GIAO' ? 'CHO_BAN_GIAO' : row.trang_thai),
        request_actions(row)
      ];
    })));
}

let pending_request_images = [];
let dialog_image_loading = false;

// Mở biểu mẫu cho các bước yêu cầu, đặt lịch, hoàn thành, bàn giao hoặc cấu hình bảo dưỡng.
function show_maintenance_form(action, id) {
  const { data, vehicle_field, item_field, today, submit } = create_form_context(action);
  if (['form_request','form_scheduled_request'].includes(action)) {
    const schedule = action === 'form_scheduled_request' ? data.schedules.find(row => String(row.ma_ap_dung) === id) : null;

    pending_request_images = [];
    dialog_image_loading = false;
    const other_id = data.items.find(row => row.ten === 'Khác')?.ma;
    const image_upload_html = `
      <div class="image-upload-section">
        <div class="image-upload-head"><strong>${icon('camera')} Hình ảnh hư hỏng (tùy chọn)</strong>
        <small>Tối đa 10 ảnh; JPG, PNG hoặc WebP, tối đa 3 MB mỗi ảnh.</small></div>
        <input type="file" id="request-image-input" multiple accept="image/jpeg,image/png,image/webp" hidden>
        <div class="upload-actions"><button type="button" class="button small" id="btn-upload-req-img">${icon('plus')} Thêm ảnh từ máy tính</button>
        <span id="request-image-count" role="status" aria-live="polite">0 / 10 ảnh</span></div>
        <p class="subtle">Hoặc thêm ảnh minh họa:</p>
        <div class="image-preset-chips">${Object.entries(PRESET_MAINTENANCE_IMAGES).map(([key,item]) => `<button type="button" class="preset-chip" data-preset="${key}">${e(item.caption.replace('Minh họa ',''))}</button>`).join('')}</div>
        <div id="image-preview-container" class="request-image-grid"></div>
        <p id="request-image-error" class="form-error" role="alert" tabindex="-1"></p>
      </div>`;
    open_form('Tạo yêu cầu bảo dưỡng',
      vehicle_field(schedule?.ma_xe)
      + field('item_id','Hạng mục','select',{options:data.items.map(row => [row.ma,row.ten === 'Khác' ? 'Khác…' : row.ten]),value:schedule?.ma_hang_muc})
      + `<div id="other-item-container" class="other-item-container" hidden>${field('other_item','Tên hạng mục / vị trí hư hỏng','text',{required:false,maxlength:150,placeholder:'Ví dụ: Gương chiếu hậu bên trái'})}</div>`
      + field('severity','Mức độ','select',{options:['BINH_THUONG','KHAN_CAP','MAT_AN_TOAN'].map(key => [key,labels[key]]),value:'BINH_THUONG'})
      + field('description','Mô tả vấn đề','textarea',{wide:true}) + image_upload_html,
      async input => {
        if (dialog_image_loading) throw new Error('Ảnh đang được đọc. Vui lòng đợi một chút.');
        const application = schedule && String(input.item_id) === String(schedule.ma_hang_muc) ? {application_id:id} : {};
        await api('create_request',{...input,...application,images:pending_request_images});
      }, 'Gửi yêu cầu bảo dưỡng', dialog_elem => {
        const item_select = dialog_elem.querySelector('#field-item_id');
        const other_input = dialog_elem.querySelector('#field-other_item');
        const other_container = dialog_elem.querySelector('#other-item-container');
        // Hiện và bắt buộc nhập tên hạng mục khi chọn hạng mục bảo dưỡng khác.
        const sync_other = () => {
          const selected = !!other_id && item_select.value === String(other_id);
          other_container.hidden = !selected;
          other_input.disabled = !selected;
          other_input.required = selected;
        };
        item_select.addEventListener('change',sync_other);
        sync_other();
        const file_input = dialog_elem.querySelector('#request-image-input');
        const upload_button = dialog_elem.querySelector('#btn-upload-req-img');
        const gallery = dialog_elem.querySelector('#image-preview-container');
        const count = dialog_elem.querySelector('#request-image-count');
        const error = dialog_elem.querySelector('#request-image-error');
        const presets = [...dialog_elem.querySelectorAll('[data-preset]')];
        const submit_button = dialog_elem.querySelector('[type=submit]');
        // Cập nhật danh sách ảnh xem trước, số lượng ảnh và trạng thái các nút tải lên.
        const render_images = () => {
          count.textContent = `${pending_request_images.length} / 10 ảnh`;
          upload_button.disabled = dialog_image_loading || pending_request_images.length >= 10;
          presets.forEach(button => { button.disabled = upload_button.disabled; });
          submit_button.disabled = dialog_image_loading;
          gallery.innerHTML = pending_request_images.map((image,index) => `<figure class="request-image-card">
            <img src="${e(image.url.startsWith('data:image/') ? image.url : media_url(image.url))}" width="120" height="88" alt="${e(image.caption)}">
            <figcaption title="${e(image.caption)}">${e(image.caption)}</figcaption>
            <button type="button" class="button small" data-remove-image="${index}" ${dialog_image_loading ? 'disabled' : ''} aria-label="Xóa ảnh ${index+1}">${icon('close')} Xóa ảnh</button></figure>`).join('');
        };
        upload_button.addEventListener('click',()=>file_input.click());
        file_input.addEventListener('change', async event => {
          const files = [...event.target.files];
          file_input.value = '';
          error.textContent = '';
          if (!files.length || dialog_image_loading) return;
          if (files.length + pending_request_images.length > 10) { error.textContent = 'Mỗi yêu cầu chỉ được đính kèm tối đa 10 ảnh. Hãy chọn ít ảnh hơn hoặc xóa ảnh đã chọn.'; return; }
          if (files.some(file => !['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 3*1024*1024)) {
            error.textContent = 'Chọn ảnh JPG, PNG hoặc WebP không quá 3 MB mỗi ảnh.'; return;
          }
          dialog_image_loading = true;
          render_images();
          try {
            const images = await Promise.all(files.map(file=>new Promise((resolve,reject)=>{
              const reader = new FileReader();
              reader.onerror = ()=>reject(new Error('Không đọc được ảnh. Vui lòng chọn lại.'));
              reader.onload = ()=>resolve({url:reader.result,caption:file.name});
              reader.readAsDataURL(file);
            })));
            if (gallery.isConnected) pending_request_images.push(...images);
          } catch (failure) { if (gallery.isConnected) error.textContent = failure.message; }
          finally { if (gallery.isConnected) { dialog_image_loading = false; render_images(); } }
        });
        presets.forEach(button=>button.addEventListener('click',()=>{
          if (dialog_image_loading || pending_request_images.length >= 10) return;
          pending_request_images.push({...PRESET_MAINTENANCE_IMAGES[button.dataset.preset]});
          error.textContent = ''; render_images();
        }));
        gallery.addEventListener('click',event=>{
          const remove = event.target.closest('[data-remove-image]');
          if (!remove || dialog_image_loading) return;
          pending_request_images.splice(Number(remove.dataset.removeImage),1);
          error.textContent = ''; render_images();
        });
        render_images();
      }
    );
  } else if (action === 'form_booking') {
    open_form('Xác nhận lịch với gara',field('garage_id','Gara','select',{ options:data.garages.map(row => [row.ma,row.ten]),wide:true }) + field('start','Giờ nhận xe','datetime-local') + field('end','Giờ kết thúc dự kiến','datetime-local') + '<p class="subtle field wide">Quản lý chốt lịch sau khi đã xác nhận thủ công với gara.</p>',submit('transition',{ id,step:'book' }));
  } else if (action === 'form_complete') {
    open_form('Báo hoàn thành bảo dưỡng',field('result','Kết quả thực hiện','textarea',{ wide:true }),submit('transition',{ id,step:'complete' }));
  } else if (action === 'form_handover') {
    open_form('Xác nhận bàn giao xe',field('safe','Đã kiểm tra xe an toàn và nhận bàn giao','checkbox',{ wide:true }),submit('transition',{ id,step:'handover' }),'Xác nhận bàn giao');
  } else if (action === 'form_rule') {
    open_form('Thiết lập chu kỳ bảo dưỡng',vehicle_field() + item_field() + field('name','Tên quy tắc','text',{ wide:true }) + field('cycle_km','Chu kỳ km','number',{ required:false,min:1 }) + field('cycle_months','Chu kỳ tháng','number',{ required:false,min:1,step:1 }) + field('cycle_hours','Chu kỳ giờ vận hành','number',{ required:false,min:1 }) + field('baseline_km','Km lần bảo dưỡng gần nhất','number',{ min:0,step:'0.001' }) + field('baseline_date','Ngày bảo dưỡng gần nhất','date',{ value:today }) + field('warning_km','Nhắc trước (km)','number',{ value:200,min:0 }) + field('warning_days','Nhắc trước (ngày)','number',{ value:7,min:0,step:1 }),submit('save_rule'));
  }
}

export { request_actions, maintenance, show_maintenance_form };
