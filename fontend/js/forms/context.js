import { api } from '../api.js';
import { field } from '../dialogs.js';
import { driver_overview } from '../pages/dashboards/driver-data.js';
import { has_role, manager } from '../permissions.js';
import { state } from '../state.js';

function create_form_context(action) {
  const data = state.data;
  const driver_quick_action = state.page === 'dashboard' && has_role('TAI_XE') && !manager() && ['form_fuel','form_incident','form_request'].includes(action);
  const active_vehicle_ids = driver_quick_action ? new Set(driver_overview(data,state.user.ma).active.map(row=>String(row.ma_xe))) : null;
  const vehicle_options = (data.vehicles || []).filter(row => row.trang_thai !== 'NGUNG_SU_DUNG' && (!active_vehicle_ids || active_vehicle_ids.has(String(row.ma)))).map(row => [row.ma,row.bien_so]);
  const vehicle_field = value => field('vehicle_id','Phương tiện','select',{ options:vehicle_options, value });
  const item_field = value => field('item_id','Hạng mục','select',{ options:(data.items || []).map(row => [row.ma,row.ten]), value });
  const group_field = value => field('group_id','Đội xe','select',{ options:(data.groups || []).map(row => [row.ma,row.ten]), value: value || data.groups?.[0]?.ma });
  const today = new Date().toLocaleDateString('sv-SE');
  const submit = (api_action, extra = {}) => input => api(api_action,{ ...input,...extra });

  return { data, vehicle_options, vehicle_field, item_field, group_field, today, submit };
}

export { create_form_context };
