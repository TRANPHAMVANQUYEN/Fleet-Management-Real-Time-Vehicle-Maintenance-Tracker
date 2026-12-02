import { state } from './state.js';

// Kiểm tra người dùng hiện tại có ít nhất một vai trò được yêu cầu.
const has_role = (...roles) => state.user?.roles.some(role => roles.includes(role));
// Kiểm tra quyền quản lý đội xe và loại trừ tài khoản quản trị hệ thống.
const manager = () => !has_role('QUAN_TRI') && has_role('QUAN_LY');
// Kiểm tra quyền ghi nhận vận hành của quản lý hoặc tài xế.
const can_operate = () => !has_role('QUAN_TRI') && has_role('QUAN_LY','TAI_XE');
// Kiểm tra quyền phân công của quản lý hoặc điều phối viên.
const can_dispatch = () => !has_role('QUAN_TRI') && has_role('QUAN_LY','DIEU_PHOI');
// Kiểm tra quyền thao tác chi phí của quản lý hoặc kế toán.
const can_finance = () => !has_role('QUAN_TRI') && has_role('QUAN_LY','KE_TOAN');

export { has_role, manager, can_operate, can_dispatch, can_finance };
