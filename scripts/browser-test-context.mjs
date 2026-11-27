// Browser tests import module state explicitly; production code exposes no globals.
export { state, system_state, member_state, accounting_period } from '../fontend/js/state.js';
export { app, modal } from '../fontend/js/dom.js';
export { API_URL, api } from '../fontend/js/api.js';
export { PRESET_MAINTENANCE_IMAGES } from '../fontend/js/config.js';
export { visible_pages, load_data, render_shell, render_page } from '../fontend/js/shell.js';
export { admin_overview } from '../fontend/js/pages/dashboards/admin-data.js';
export { driver_overview } from '../fontend/js/pages/dashboards/driver-data.js';
export { accounting_overview } from '../fontend/js/pages/dashboards/accountant-data.js';
export { garage_workload } from '../fontend/js/pages/dashboards/garage-data.js';
export { has_role, manager, can_operate, can_dispatch, can_finance } from '../fontend/js/permissions.js';
