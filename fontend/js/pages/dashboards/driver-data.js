import { dashboard_day, garage_timestamp } from '../../utils/time.js';

// Tổng hợp chuyến, xe, cảnh báo và yêu cầu bảo dưỡng của tài xế hiện tại.
function driver_overview(data,user_id) {
  const now = new Date(data.updated_at).getTime();
  const today = dashboard_day(data.updated_at);
  const driver_id = data.my_driver?.ma;
  const trips = driver_id ? data.assignments.filter(row=>String(row.ma_tai_xe) === String(driver_id)).sort((a,b)=>garage_timestamp(a.bat_dau)-garage_timestamp(b.bat_dau)) : [];
  const open = trips.filter(row=>['CHO_XAC_NHAN','DA_XAC_NHAN','DANG_THUC_HIEN'].includes(row.trang_thai) && garage_timestamp(row.ket_thuc) >= now);
  const active = open.filter(row=>['DA_XAC_NHAN','DANG_THUC_HIEN'].includes(row.trang_thai) && garage_timestamp(row.bat_dau) <= now);
  const waiting = open.filter(row=>row.trang_thai === 'CHO_XAC_NHAN');
  const upcoming = open.filter(row=>garage_timestamp(row.bat_dau) > now);
  const today_trips = trips.filter(row=>row.trang_thai !== 'DA_HUY' && row.bat_dau.slice(0,10) <= today && row.ket_thuc.slice(0,10) >= today);
  const vehicle_ids = new Set(open.map(row=>String(row.ma_xe)));
  const vehicles = data.vehicles.filter(row=>vehicle_ids.has(String(row.ma)));
  const warnings = data.schedules.filter(row=>vehicle_ids.has(String(row.ma_xe)) && ['GAN_HAN','DEN_HAN','QUA_HAN'].includes(row.muc_canh_bao));
  const incidents = data.inspections.filter(row=>vehicle_ids.has(String(row.ma_xe)) && !Number(row.da_xu_ly));
  const requests = (data.my_requests || []).filter(row=>String(row.ma_nguoi_tao) === String(user_id)).sort((a,b)=>String(b.tao_luc).localeCompare(String(a.tao_luc)) || Number(b.ma)-Number(a.ma));
  return {today,trips,active,waiting,upcoming,today_trips,vehicles,warnings,incidents,requests};
}

export { driver_overview };
