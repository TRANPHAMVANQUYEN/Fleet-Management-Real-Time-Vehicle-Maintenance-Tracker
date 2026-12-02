import { badge, heading, icon, panel, stat, table } from '../../components.js';
import { garage_workload } from './garage-data.js';
import { request_actions } from '../maintenance.js';
import { state } from '../../state.js';
import { date_time, e, number } from '../../utils/format.js';

// Hiển thị các xe chờ tiếp nhận, đang sửa chữa, chờ bàn giao và công việc của gara.
function garage_dashboard() {
  const data = state.data;
  const garage = data.current_garage;
  const refresh = `<button class="button" data-action="refresh">${icon('refresh')}Làm mới</button><a class="button primary" href="#maintenance">${icon('tool')}Xem bảo dưỡng</a>`;
  const header = heading('Tổng quan gara',garage?.ten || 'Tài khoản gara đối tác',refresh,'Cổng gara đối tác');
  if (!garage) return header + '<div class="notice" role="status">Tài khoản chưa được liên kết với gara. Vui lòng liên hệ quản trị viên để bổ sung liên kết.</div>';
  const work = garage_workload(data,garage.ma);
  // Tạo nội dung biển số xe và mã yêu cầu trong bảng công việc gara.
  const vehicle = row => `<strong>${e(row.bien_so)}</strong><br><small>Yêu cầu #${e(row.ma)}</small>`;
  // Tạo nội dung hạng mục kèm phần mở rộng xem mô tả yêu cầu.
  const item = row => `<strong>${e(row.hang_muc)}</strong><details class="garage-description"><summary>Xem nội dung yêu cầu</summary><p>${e(row.mo_ta)}</p></details>`;
  // Hiển thị kết quả sửa chữa hoặc thông báo chưa có kết quả.
  const result = row => row.ket_qua ? `<details class="garage-description"><summary>Xem kết quả sửa chữa</summary><p>${e(row.ket_qua)}</p></details>` : 'Chưa có kết quả ghi nhận';
  // Tạo bảng công việc gara hoặc thông báo khi nhóm công việc chưa có bản ghi.
  const task_table = (headers,rows,cells,empty) => rows.length ? table(headers,rows.map(cells)) : `<div class="empty">${e(empty)}</div>`;
  const attention = work.attention.length ? work.attention.map(({row,reasons})=>`<div class="alert-row garage-alert"><span class="alert-icon">${icon('warning')}</span><div><strong>${e(row.bien_so)} · ${e(row.hang_muc)}</strong><p>${reasons.map(e).join(' · ')}</p></div>${request_actions(row)}</div>`).join('') : '<div class="empty">Không có công việc khẩn cấp hoặc quá hạn dự kiến.</div>';
  const summary = header
    + (!Number(garage.hoat_dong) ? '<div class="notice" role="status">Gara đang được đánh dấu ngừng hoạt động. Liên hệ quản trị viên để kiểm tra các công việc còn mở.</div>' : '')
    + `<div class="stats garage-stats">
        ${stat('Chờ tiếp nhận',number(work.waiting.length),'Lịch hẹn đã được chốt với gara','calendar')}
        ${stat('Đang sửa chữa / bảo dưỡng',number(work.working.length),'Xe đã được tiếp nhận thực tế','tool')}
        ${stat('Chờ bàn giao',number(work.handover.length),'Đã sửa xong, chờ quản lý xác nhận','truck')}
        ${stat('Đã bàn giao trong tháng',number(work.completed.length),`Theo ngày bàn giao · ${work.month}`,'calendar')}
      </div>`
    + `<div class="notice garage-scope">${e(garage.ten)} · Chỉ hiển thị lịch hẹn và công việc của gara này. Báo hoàn thành sẽ chuyển xe sang chờ bàn giao; quản lý đội xe xác nhận bàn giao sau khi kiểm tra an toàn.</div>`;
  if (!work.waiting.length && !work.working.length && !work.handover.length && !work.completed.length) {
    return summary + panel('Công việc của gara','<div class="empty garage-empty"><h2>Chưa có công việc cần theo dõi</h2><p>Lịch hẹn sẽ xuất hiện sau khi quản lý chốt với gara. Bạn có thể xem lịch sử tại Công việc bảo dưỡng.</p></div>');
  }
  return summary + panel('Việc cần chú ý',attention)
    + panel('Lịch hẹn chờ tiếp nhận',task_table(['Phương tiện','Hạng mục','Mức độ','Giờ hẹn nhận xe','Hoàn thành dự kiến','Thao tác'],work.waiting,row=>[vehicle(row),item(row),badge(row.muc_do),date_time(row.bat_dau),date_time(row.ket_thuc),request_actions(row)],'Chưa có lịch hẹn chờ tiếp nhận. Lịch sẽ xuất hiện sau khi quản lý chốt với gara.'))
    + panel('Công việc đang thực hiện',task_table(['Phương tiện','Hạng mục','Mức độ','Đã tiếp nhận lúc','Hoàn thành dự kiến','Thao tác'],work.working,row=>[vehicle(row),item(row),badge(row.muc_do),date_time(row.tiep_nhan_luc),date_time(row.ket_thuc),request_actions(row)],'Chưa có xe đang sửa chữa hoặc bảo dưỡng tại gara.'))
    + panel('Xe chờ bàn giao',task_table(['Phương tiện','Hạng mục','Kết quả sửa chữa','Báo hoàn thành lúc','Trạng thái'],work.handover,row=>[vehicle(row),e(row.hang_muc),result(row),date_time(row.hoan_thanh_luc),`${badge('CHO_BAN_GIAO')}<br><small>Chờ quản lý xác nhận bàn giao</small>`],'Chưa có xe chờ quản lý xác nhận bàn giao.'))
    + panel('Đã bàn giao trong tháng',task_table(['Phương tiện','Hạng mục','Kết quả sửa chữa','Bàn giao lúc','Trạng thái'],work.completed,row=>[vehicle(row),e(row.hang_muc),result(row),date_time(row.ban_giao_luc),'<span class="badge success">Đã bàn giao</span>'],'Chưa có xe được xác nhận bàn giao trong tháng này.'));
}

export { garage_dashboard };
