import { render_bar_chart } from '../charts.js';
import { badge, button, heading, icon, panel, table } from '../components.js';
import { field, open_form } from '../dialogs.js';
import { create_form_context } from '../forms/context.js';
import { can_operate } from '../permissions.js';
import { state } from '../state.js';
import { date, date_time, e, money, number } from '../utils/format.js';

// Hiển thị lịch sử nạp nhiên liệu, mức tiêu hao và biểu đồ theo phương tiện.
function fuel() {
  const analytics = state.data.fuel_analytics || [];
  const chart_items = analytics.map(row => {
    const actual = Number(row.lit_tren_100_km || 0);
    const norm = Number(row.dinh_muc_nhien_lieu || 10);
    const is_exceeded = actual > norm * (1 + Number(row.nguong_vuot_dinh_muc || 0)/100);
    return {
      label: row.bien_so,
      val: actual,
      formatted: `${actual.toFixed(1)} L/100km (ĐM: ${norm}L)`,
      formatted_short: `${actual.toFixed(1)}L`,
      color: is_exceeded ? '#ef4444' : actual > 0 ? '#10b981' : '#94a3b8'
    };
  });

  return heading('Nhiên liệu','Theo dõi các lần nạp, định mức và mức tiêu hao giữa hai lần đầy bình.',can_operate() ? button('Ghi nhận nạp','form_fuel','',true) : '')
    + `<div class="chart-card fuel-chart-card" style="margin-bottom:28px">
        <div class="chart-card-head">
          <h3>${icon('fuel')} Biểu đồ mức tiêu hao thực tế so với định mức (Lít / 100 km)</h3>
          <span class="subtle" style="font-size:12.5px"><span class="badge success" style="margin-right:6px">Xanh: Trong định mức</span><span class="badge danger">Đỏ: Vượt định mức</span></span>
        </div>
        ${chart_items.length ? render_bar_chart(chart_items, 190, { show_labels: false, scrollable: true }) : '<div class="empty">Cần ít nhất hai mốc nạp đầy bình để tính toán mức tiêu hao nhiên liệu.</div>'}
      </div>`
    + panel('Phân tích tiêu hao',table(['Phương tiện','Khoảng đo','Quãng đường','Nhiên liệu','Lít / 100 km','Đánh giá'],state.data.fuel_analytics.map(row => [e(row.bien_so),`${date(row.tu_luc)} → ${date(row.den_luc)}`,`${number(row.quang_duong)} km`,`${number(row.tong_lit)} lít`,row.lit_tren_100_km === null ? '—' : number(row.lit_tren_100_km),row.danh_gia !== 'DU_DU_LIEU' ? 'Chưa đủ dữ liệu hợp lệ' : Number(row.lit_tren_100_km) > Number(row.dinh_muc_nhien_lieu) * (1 + Number(row.nguong_vuot_dinh_muc)/100) ? badge('Vượt định mức') : badge('Trong định mức')])))
    + panel('Lịch sử nạp nhiên liệu',table(['Phương tiện','Thời điểm','Km tích lũy','Số lít','Số tiền','Đầy bình','Mã phiếu'],state.data.fuel.map(row => [e(row.bien_so),date_time(row.nap_luc),number(row.so_km_tich_luy),number(row.so_lit),money(row.so_tien),Number(row.day_binh) ? 'Có' : 'Không',e(row.ma_nguon)])));
}

// Mở biểu mẫu ghi nhận lượng nhiên liệu, chi phí và mã phiếu nạp.
function show_fuel_form(action, id) {
  const { vehicle_field, submit } = create_form_context(action);
  if (action === 'form_fuel') {
    open_form('Ghi nhận nạp nhiên liệu',vehicle_field() + field('litres','Số lít','number',{ min:0.001,step:'0.001' }) + field('amount','Số tiền (₫)','number',{ min:0,step:'0.01' }) + field('reference','Mã phiếu / hóa đơn','text',{ maxlength:90 }) + field('full_tank','Đã nạp đầy bình','checkbox',{ wide:true,hint:'Lấy số km tích lũy hiện tại. Chi phí nhiên liệu được tạo tự động một lần.' }),submit('record_fuel'));
  }
}

export { fuel, show_fuel_form };
