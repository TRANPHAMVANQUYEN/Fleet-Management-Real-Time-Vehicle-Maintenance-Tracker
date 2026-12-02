import { render_bar_chart } from '../../charts.js';
import { badge, button, heading, icon, panel, stat, table } from '../../components.js';
import { accounting_overview } from './accountant-data.js';
import { accounting_period, state } from '../../state.js';
import { date, e, money, number } from '../../utils/format.js';
import { dashboard_day } from '../../utils/time.js';

// Hiển thị tổng quan chi phí, khoản chờ đối soát và biểu đồ kế toán theo kỳ.
function accountant_dashboard() {
  const today = dashboard_day(state.data.updated_at);
  const from = accounting_period.from ?? today.slice(0,8)+'01';
  const to = accounting_period.to ?? today;
  let report, error = '';
  try { report = accounting_overview(state.data,from,to); } catch (failure) { error = failure.message; }
  const header = heading('Tổng quan kế toán','Ghi nhận chi phí, xử lý đối soát và theo dõi số liệu trong kỳ.',`<button class="button" data-action="refresh">${icon('refresh')}Làm mới</button>${button('Thêm chi phí','form_expense','',true)}`,'Cổng kế toán');
  const filters = `<div class="toolbar report-toolbar accounting-period"><label class="field">Từ ngày<input type="date" id="report-from" value="${e(from)}" required></label><label class="field">Đến ngày<input type="date" id="report-to" value="${e(to)}" required></label>${button('Xuất CSV','export_csv','',false,!!error)}<a class="button" href="#expenses">Mở chi phí & báo cáo</a></div>`;
  if (error) return header + filters + `<div class="notice" role="alert">${e(error)}</div>`;
  // Tạo bảng khoản chi cùng thông tin nguồn và thao tác đối soát.
  const cost_rows = entries => table(['Ngày phát sinh','Phương tiện','Loại chi','Số tiền','Mã nguồn','Trạng thái / thao tác'],entries.map(row=>[date(row.phat_sinh_luc),e(row.bien_so),e(row.loai),money(row.so_tien),e(row.ma_nguon),Number(row.doi_soat) ? badge('Đã đối soát') : button('Đối soát','reconcile',row.ma)]));
  // Tạo biểu đồ chi phí theo nhóm hoặc thông báo khi kỳ báo cáo chưa có dữ liệu.
  const chart = (rows,label) => rows.length ? render_bar_chart(rows.map(row=>({label:label(row.id),val:row.total,formatted:money(row.total),formatted_short:money(row.total),color:'var(--brand-sky)'})),210) : '<div class="empty">Chưa có khoản chi đã đối soát trong kỳ.</div>';
  return header + filters
    + `<div class="stats accountant-stats">${stat('Tổng đã ghi nhận',money(report.total),'Tất cả khoản phát sinh trong kỳ','chart')}${stat('Đã đối soát',money(report.reconciled_total),'Khoản chi đã được xác nhận','chart')}${stat('Chờ đối soát',money(report.pending_total),'Khoản chi chưa được xác nhận','chart')}${stat('Số khoản chờ đối soát',number(report.pending.length),'Ưu tiên khoản phát sinh lâu nhất','calendar')}</div>`
    + '<div class="notice dashboard-period-note">Các số liệu và danh sách dùng chung kỳ đã chọn. Biểu đồ và CSV chỉ tính chi phí đã đối soát; chờ đối soát không có nghĩa là chưa thanh toán.</div>'
    + panel('Khoản cần đối soát',report.pending.length ? cost_rows(report.pending) : '<div class="empty">Không có khoản chi chờ đối soát trong kỳ đã chọn.</div>')
    + `<div class="grid-charts">${panel('Chi phí đã đối soát theo loại chi',chart(report.by_type,id=>state.data.expense_types.find(row=>String(row.ma) === String(id))?.ten || 'Chưa phân loại'))}${panel('Chi phí đã đối soát theo xe',chart(report.by_vehicle,id=>state.data.vehicles.find(row=>String(row.ma) === String(id))?.bien_so || 'Chưa xác định xe'))}</div>`
    + panel('Giao dịch gần đây trong kỳ',report.recent.length ? cost_rows(report.recent) : '<div class="empty">Chưa ghi nhận khoản chi trong kỳ đã chọn.</div>','<a href="#expenses" class="subtle">Xem toàn bộ sổ chi phí →</a>');
}

export { accountant_dashboard };
