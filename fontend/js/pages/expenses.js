import { render_bar_chart } from '../charts.js';
import { badge, button, heading, icon, panel, table, toast } from '../components.js';
import { field, open_form } from '../dialogs.js';
import { create_form_context } from '../forms/context.js';
import { can_finance } from '../permissions.js';
import { accounting_period, state } from '../state.js';
import { date, e, money, number } from '../utils/format.js';
import { dashboard_day, validate_date_range } from '../utils/time.js';

// Tổng hợp chi phí đã đối soát và quãng đường theo xe trong kỳ được chọn.
function expense_report() {
  const today = dashboard_day(state.data.updated_at);
  const from = document.querySelector('#report-from')?.value ?? (accounting_period.from ?? today.slice(0,8)+'01');
  const to = document.querySelector('#report-to')?.value ?? (accounting_period.to ?? today);
  let error = '';
  try { validate_date_range(from,to); } catch (failure) { error = failure.message; }
  const entries = error ? [] : state.data.expenses.filter(row => row.phat_sinh_luc.slice(0,10) >= from && row.phat_sinh_luc.slice(0,10) <= to);
  return { from, to, error, entries, rows: error ? [] : state.data.vehicles.map(vehicle => {
    const costs = entries.filter(row => row.ma_xe === vehicle.ma && Number(row.doi_soat));
    const readings = state.data.mileage.filter(row => row.ma_xe === vehicle.ma && row.do_luc.slice(0,10) >= from && row.do_luc.slice(0,10) <= to).sort((a,b) => a.do_luc.localeCompare(b.do_luc));
    const km = readings.length >= 2 ? Number(readings.at(-1).so_km_tich_luy) - Number(readings[0].so_km_tich_luy) : 0;
    const total = costs.reduce((sum,row) => sum + Number(row.so_tien),0);
    return { plate: vehicle.bien_so, total, km, per_km: km > 0 ? total/km : null };
  }) };
}

// Tạo bảng chi phí, quãng đường và chi phí trên mỗi km từ báo cáo.
function report_table(report) {
  return table(['Phương tiện','Chi phí đã đối soát','Km giữa các mốc trong kỳ','Chi phí / km'],report.rows.map(row => [e(row.plate),money(row.total),`${number(row.km)} km`,row.per_km === null ? 'Chưa đủ mốc km trong kỳ' : money(row.per_km)]));
}

// Hiển thị kỳ báo cáo, biểu đồ, danh sách khoản chi và trạng thái đối soát.
function expenses() {
  const report = expense_report();
  const expense_chart_items = report.rows.map(row => ({
    label: row.plate,
    val: row.total,
    formatted: money(row.total),
    formatted_short: row.total >= 1000000 ? `${(row.total/1000000).toFixed(1)} tr` : row.total > 0 ? `${(row.total/1000).toFixed(0)}k` : '0 ₫',
    color: 'var(--brand-sky)'
  }));

  const page_header = heading('Chi phí & báo cáo','Ghi nhận khoản chi, đối soát và xem chi phí vận hành.',can_finance() ? button('Thêm chi phí','form_expense','',true) : '')
    + `<div class="toolbar report-toolbar"><label class="field">Từ ngày<input type="date" id="report-from" value="${e(report.from)}" required></label><label class="field">Đến ngày<input type="date" id="report-to" value="${e(report.to)}" required></label>${button('Xuất CSV','export_csv','',false,!!report.error)}</div>`;
  if (report.error) return page_header + `<div class="notice" role="alert">${e(report.error)}</div>`;
  return page_header
    + '<div class="notice">Chi phí/km là ước tính từ các mốc công tơ ghi nhận trong cùng kỳ; chỉ tính chi phí đã đối soát. Không tính tỷ lệ khi thiếu hai mốc hoặc quãng đường bằng 0.</div>'
    + `<div class="chart-card expense-chart-card" style="margin-bottom:28px">
        <div class="chart-card-head">
          <h3>${icon('chart')} Biểu đồ chi phí đối soát theo phương tiện trong kỳ</h3>
          <span class="badge outline">${e(report.from)} → ${e(report.to)}</span>
        </div>
        ${render_bar_chart(expense_chart_items, 195, { show_labels: false, scrollable: true })}
      </div>`
    + panel('Tổng hợp theo phương tiện',`<div id="report-table">${report_table(report)}</div>`)
    + panel('Sổ chi phí',table(['Phương tiện','Loại chi','Ngày','Số tiền','Mã nguồn','Diễn giải','Đối soát'],report.entries.map(row => [e(row.bien_so),e(row.loai),date(row.phat_sinh_luc),money(row.so_tien),e(row.ma_nguon),e(row.dien_giai),Number(row.doi_soat) ? badge('Đã đối soát') : can_finance() ? button('Đối soát','reconcile',row.ma) : 'Chưa đối soát'])));
}
// Xuất báo cáo chi phí của kỳ đang chọn thành tệp CSV.
function export_csv() {
  const report = expense_report();
  if (report.error) { toast(report.error); return; }
  const rows = [['Biển số','Chi phí đã đối soát','Km giữa mốc trong kỳ','Chi phí/km'],...report.rows.map(row => [row.plate,row.total,row.km,row.per_km ?? 'Chưa đủ dữ liệu'])];
  const csv = '\uFEFF' + rows.map(row => row.map(value => `"${String(value).replace(/"/g,'""').replace(/^[=+\-@]/,"'$&")}"`).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv],{ type:'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `fleetmaster-${report.from}-${report.to}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url),1000);
}

// Mở biểu mẫu ghi nhận khoản chi vận hành.
function show_expenses_form(action, id) {
  const { data, vehicle_field, today, submit } = create_form_context(action);
  if (action === 'form_expense') {
    open_form('Ghi nhận chi phí',vehicle_field() + field('type_id','Loại chi phí','select',{ options:data.expense_types.filter(row => row.ky_hieu !== 'NHIEN_LIEU').map(row => [row.ma,row.ten]) }) + field('amount','Số tiền (₫)','number',{ min:0,step:'0.01' }) + field('date','Ngày phát sinh','date',{ value:today }) + field('reference','Mã hóa đơn / nguồn','text',{ maxlength:100,wide:true }) + field('description','Diễn giải','textarea',{ wide:true,maxlength:500 }),submit('record_expense'));
  }
}

export { expense_report, report_table, expenses, export_csv, show_expenses_form };
