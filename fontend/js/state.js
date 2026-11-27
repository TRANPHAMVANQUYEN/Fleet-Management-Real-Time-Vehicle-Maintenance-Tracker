
const state = { user: null, csrf: '', data: null, page: 'dashboard', search: '', status: '', auto_refresh: true };
const system_state = { search: '', status: '', audit: { rows: [], total: 0, page: 1 }, filters: {} };
const member_state = { search:'', role:'' };
const accounting_period = { from:null, to:null };

export { state, system_state, member_state, accounting_period };
