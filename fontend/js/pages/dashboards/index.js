import { accountant_dashboard } from './accountant.js';
import { admin_dashboard } from './admin.js';
import { driver_dashboard } from './driver.js';
import { fleet_dashboard } from './fleet.js';
import { garage_dashboard } from './garage.js';
import { has_role, manager } from '../../permissions.js';

// Chọn trang tổng quan phù hợp với vai trò tài khoản hiện tại.
function dashboard() {
  if (has_role('QUAN_TRI')) return admin_dashboard();
  if (has_role('GARA') && !manager()) return garage_dashboard();
  if (!manager() && !has_role('DIEU_PHOI')) {
    if (has_role('KE_TOAN')) return accountant_dashboard();
    if (has_role('TAI_XE')) return driver_dashboard();
  }
  return fleet_dashboard();
}

export { dashboard };
