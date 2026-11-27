import { state } from './state.js';

const has_role = (...roles) => state.user?.roles.some(role => roles.includes(role));
const manager = () => !has_role('QUAN_TRI') && has_role('QUAN_LY');
const can_operate = () => !has_role('QUAN_TRI') && has_role('QUAN_LY','TAI_XE');
const can_dispatch = () => !has_role('QUAN_TRI') && has_role('QUAN_LY','DIEU_PHOI');
const can_finance = () => !has_role('QUAN_TRI') && has_role('QUAN_LY','KE_TOAN');

export { has_role, manager, can_operate, can_dispatch, can_finance };
