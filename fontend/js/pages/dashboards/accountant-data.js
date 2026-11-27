
function accounting_overview(data,from,to) {
  const valid = value => /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value+'T00:00:00Z')) && new Date(value+'T00:00:00Z').toISOString().slice(0,10) === value;
  if (!valid(from) || !valid(to) || from > to) throw new Error('Chọn ngày hợp lệ; ngày bắt đầu phải trước hoặc bằng ngày kết thúc.');
  const rows = data.expenses.filter(row=>row.phat_sinh_luc.slice(0,10) >= from && row.phat_sinh_luc.slice(0,10) <= to);
  const reconciled = rows.filter(row=>Number(row.doi_soat) === 1);
  const pending = rows.filter(row=>Number(row.doi_soat) === 0).sort((a,b)=>a.phat_sinh_luc.localeCompare(b.phat_sinh_luc) || Number(a.ma)-Number(b.ma));
  const total = entries => entries.reduce((sum,row)=>sum+Math.round(Number(row.so_tien)*100),0)/100;
  const group = key => [...new Set(reconciled.map(row=>row[key]))].map(id=>({id,total:total(reconciled.filter(row=>row[key] === id))}));
  return {rows,reconciled,pending,total:total(rows),reconciled_total:total(reconciled),pending_total:total(pending),by_type:group('ma_loai'),by_vehicle:group('ma_xe'),recent:[...rows].sort((a,b)=>b.phat_sinh_luc.localeCompare(a.phat_sinh_luc) || Number(b.ma)-Number(a.ma)).slice(0,10)};
}

export { accounting_overview };
