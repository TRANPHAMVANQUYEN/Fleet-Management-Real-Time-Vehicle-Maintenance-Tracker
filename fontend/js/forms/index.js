import { show_assignments_form } from '../pages/assignments.js';
import { show_drivers_form } from '../pages/drivers.js';
import { show_expenses_form } from '../pages/expenses.js';
import { show_fuel_form } from '../pages/fuel.js';
import { show_maintenance_form } from '../pages/maintenance.js';
import { show_members_form } from '../pages/members.js';
import { show_mileage_form } from '../pages/mileage.js';
import { show_monitoring_form } from '../pages/monitoring.js';
import { show_password_form } from '../pages/passwords.js';
import { show_system_form } from '../pages/system.js';
import { show_vehicles_form } from '../pages/vehicles.js';

const form_handlers = {
  form_change_password: show_password_form,
  form_reset_password: show_password_form,
  form_create_member: show_members_form,
  form_system_account: show_system_form,
  form_system_setting: show_system_form,
  form_approve_account: show_system_form,
  form_vehicle: show_vehicles_form,
  form_document: show_vehicles_form,
  form_driver: show_drivers_form,
  form_assignment: show_assignments_form,
  form_edit_assignment: show_assignments_form,
  form_mileage: show_mileage_form,
  form_fuel: show_fuel_form,
  form_request: show_maintenance_form,
  form_scheduled_request: show_maintenance_form,
  form_booking: show_maintenance_form,
  form_complete: show_maintenance_form,
  form_handover: show_maintenance_form,
  form_rule: show_maintenance_form,
  form_incident: show_monitoring_form,
  form_expense: show_expenses_form,
};

// Chuyển hành động mở biểu mẫu đến hàm xử lý tương ứng.
function form_action(action, id) {
  return form_handlers[action]?.(action, id);
}

export { form_action };
