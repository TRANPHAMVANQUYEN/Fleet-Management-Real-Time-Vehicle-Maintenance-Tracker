
// Tổng hợp trạng thái tài khoản, phân bố vai trò và các vấn đề cần quản trị.
function admin_overview(data) {
  const accounts = (data.accounts || []).filter(row=>row.trang_thai !== 'DA_XOA');
  // Tách danh sách mã vai trò đã cấp cho tài khoản.
  const role_ids = account => String(account.role_ids || '').split(',').filter(Boolean);
  const roles = data.roles || [];
  // Lấy ký hiệu các vai trò ứng với danh sách mã của tài khoản.
  const symbols = account => roles.filter(role=>role_ids(account).includes(String(role.ma))).map(role=>role.ky_hieu);
  const pending = accounts.filter(row=>row.trang_thai === 'CHO_DUYET').sort((a,b)=>String(a.tao_luc || '').localeCompare(String(b.tao_luc || '')) || Number(a.ma)-Number(b.ma));
  const active = accounts.filter(row=>row.trang_thai === 'HOAT_DONG');
  const issues = active.map(account=> {
    const assigned = symbols(account);
    const reasons = [];
    if (!assigned.length) reasons.push('Chưa được cấp vai trò');
    if (assigned.includes('TAI_XE') && !(data.account_drivers || []).some(row=>String(row.ma_tai_khoan) === String(account.ma))) reasons.push('Chưa liên kết hồ sơ tài xế');
    if (assigned.includes('GARA') && !(data.garages || []).some(row=>String(row.ma) === String(account.ma_gara))) reasons.push('Chưa liên kết gara đang hoạt động');
    return {account,reasons};
  }).filter(row=>row.reasons.length);
  return {accounts,active,pending,locked:accounts.filter(row=>row.trang_thai === 'KHOA'),issues,roles:roles.map(role=>({...role,count:accounts.filter(account=>role_ids(account).includes(String(role.ma))).length})),settings:[...(data.settings || [])].sort((a,b)=>String(b.cap_nhat_luc).localeCompare(String(a.cap_nhat_luc))).slice(0,5),recent:[...(data.audit || [])].sort((a,b)=>Number(b.ma)-Number(a.ma)).slice(0,10)};
}

export { admin_overview };
