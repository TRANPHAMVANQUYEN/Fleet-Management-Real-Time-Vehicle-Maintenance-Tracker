import { garage_timestamp } from '../../utils/time.js';

// Phân nhóm công việc bảo dưỡng của gara theo tiến độ và mức độ cần chú ý.
function garage_workload(data, garage_id) {
  const rows = data.requests.filter(row => garage_id && String(row.ma_gara) === String(garage_id));
  const now = new Date(data.updated_at).getTime();
  const month = new Intl.DateTimeFormat('sv-SE',{ timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit' }).format(new Date(now));
  const waiting = rows.filter(row => row.trang_thai === 'DA_DAT_LICH' && row.trang_thai_lich_hen === 'DA_XAC_NHAN' && !row.ma_lenh).sort((a,b)=>garage_timestamp(a.bat_dau)-garage_timestamp(b.bat_dau));
  const working = rows.filter(row => row.trang_thai === 'DANG_THUC_HIEN' && row.trang_thai_lenh === 'DANG_THUC_HIEN').sort((a,b)=>garage_timestamp(a.ket_thuc)-garage_timestamp(b.ket_thuc));
  const handover = rows.filter(row => row.trang_thai === 'DANG_THUC_HIEN' && row.trang_thai_lenh === 'CHO_BAN_GIAO').sort((a,b)=>garage_timestamp(a.hoan_thanh_luc)-garage_timestamp(b.hoan_thanh_luc));
  const completed = rows.filter(row => row.trang_thai === 'HOAN_TAT' && row.trang_thai_lenh === 'HOAN_TAT' && row.ban_giao_luc?.slice(0,7) === month).sort((a,b)=>garage_timestamp(b.ban_giao_luc)-garage_timestamp(a.ban_giao_luc));
  const attention = [...waiting,...working,...handover].map(row => {
    const reasons = [];
    if (row.muc_do === 'MAT_AN_TOAN') reasons.push('Yêu cầu mất an toàn');
    else if (row.muc_do === 'KHAN_CAP') reasons.push('Yêu cầu khẩn cấp');
    if (waiting.includes(row) && garage_timestamp(row.bat_dau) < now) reasons.push('Đã quá giờ hẹn, chưa tiếp nhận');
    if (working.includes(row) && garage_timestamp(row.ket_thuc) < now) reasons.push('Quá thời gian hoàn thành dự kiến');
    return { row,reasons };
  }).filter(item=>item.reasons.length).sort((a,b)=>Number(b.row.muc_do === 'MAT_AN_TOAN')-Number(a.row.muc_do === 'MAT_AN_TOAN') || Number(b.row.muc_do === 'KHAN_CAP')-Number(a.row.muc_do === 'KHAN_CAP') || garage_timestamp(a.row.ket_thuc)-garage_timestamp(b.row.ket_thuc));
  return { waiting,working,handover,completed,attention,month };
}

export { garage_workload };
