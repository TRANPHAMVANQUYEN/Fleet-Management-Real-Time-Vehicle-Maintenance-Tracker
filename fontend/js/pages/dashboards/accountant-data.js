import { validate_date_range } from '../../utils/time.js';

// Tổng hợp các khoản chi và tình trạng đối soát trong kỳ kế toán được chọn.
function accounting_overview(data,from,to) {
  validate_date_range(from,to);
  const rows = data.expenses.filter(row=>row.phat_sinh_luc.slice(0,10) >= from && row.phat_sinh_luc.slice(0,10) <= to);
  const reconciled = rows.filter(row=>Number(row.doi_soat) === 1);
  const pending = rows.filter(row=>Number(row.doi_soat) === 0).sort((a,b)=>a.phat_sinh_luc.localeCompare(b.phat_sinh_luc) || Number(a.ma)-Number(b.ma));
  // Cộng tiền các khoản chi theo đơn vị nhỏ để hạn chế sai số số thực.
  const total = entries => entries.reduce((sum,row)=>sum+Math.round(Number(row.so_tien)*100),0)/100;
  // Nhóm các khoản chi đã đối soát theo trường dữ liệu và tính tổng từng nhóm.
  const group = key => [...new Set(reconciled.map(row=>row[key]))].map(id=>({id,total:total(reconciled.filter(row=>row[key] === id))}));
  return {rows,reconciled,pending,total:total(rows),reconciled_total:total(reconciled),pending_total:total(pending),by_type:group('ma_loai'),by_vehicle:group('ma_xe'),recent:[...rows].sort((a,b)=>b.phat_sinh_luc.localeCompare(a.phat_sinh_luc) || Number(b.ma)-Number(a.ma)).slice(0,10)};
}

export { accounting_overview };
