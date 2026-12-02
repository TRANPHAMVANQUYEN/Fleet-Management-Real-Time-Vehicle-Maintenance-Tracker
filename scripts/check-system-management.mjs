import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
const base = process.env.FLEET_URL || 'http://127.0.0.1/vietfleet';
// Tạo phiên gọi API kiểm thử, đăng nhập và duy trì cookie cùng mã CSRF.
async function client(username, password = 'Fleet@123') {
  let cookie = '', csrf = '';
  // Gửi yêu cầu API trong phiên kiểm thử và cập nhật cookie, mã CSRF khi có.
  async function call(action, input, token = csrf) {
    const response = await fetch(`${base}/backend/api.php?action=${action}`, { method:input === undefined ? 'GET' : 'POST', headers:{ Cookie:cookie,'X-CSRF-Token':token,'Content-Type':'application/json' },body:input === undefined ? undefined : JSON.stringify(input) });
    cookie = response.headers.get('set-cookie')?.split(';')[0] || cookie;
    const result = await response.json();
    if (result.data?.csrf) csrf = result.data.csrf;
    return { ...result,status:response.status };
  }
  await call('session');
  if (username) { const login = await call('login',{ username,password }); assert.equal(login.ok,true,`${username}: ${login.message || ''}`); }
  return call;
}
const username = 'qa_system_' + randomBytes(6).toString('hex');
const admin = await client('admin');
try {
  const data = (await admin('snapshot')).data;
  for (const key of ['vehicles','assignments','mileage','fuel','expenses','requests','schedules','monitoring','drivers','members']) assert.equal(data[key],undefined,`Admin must not receive ${key}`);
  for (const action of ['save_vehicle','archive_vehicle','save_driver','save_document','assign','update_assignment','delete_assignment','finish_assignment','confirm_assignment','log_mileage','record_fuel','create_request','transition','save_rule','record_expense','reconcile','report_incident','resolve_incident','lock_driver_account','unlock_driver_account','delete_driver_account','member_candidates','add_member','create_member','remove_member']) assert.equal((await admin(action,{})).status,403,`Admin forbidden: ${action}`);
  const roles = Object.fromEntries(data.roles.map(r=>[r.ky_hieu,r.ma]));
  for (const user of ['quanly','dispatcher','accountant','driver2','garage']) {
    const call = await client(user);
    const snapshot = (await call('snapshot')).data;
    for (const key of ['accounts','settings','role_permissions','account_drivers']) assert.equal(snapshot[key],undefined);
    for (const action of ['save_system_account','save_system_setting','system_audit']) assert.equal((await call(action,{})).status,403);
    await call('logout',{});
  }
  const anonymous = await client();
  assert.equal((await anonymous('system_audit',{})).status,401);
  const input = { username,password:'Test@12345',name:'System API QA',email:username+'@test.local',status:'HOAT_DONG',role_ids:[roles.KE_TOAN] };
  assert.equal((await admin('save_system_account',input,'wrong-token')).status,403);
  assert.equal((await admin('save_system_account',input)).ok,true);
  const account = (await admin('snapshot')).data.accounts.find(a=>a.ten_dang_nhap === username);
  assert.ok(account);
  const session = await client(username,'Test@12345');
  assert.equal((await session('system_audit',{})).status,403);
  input.id = account.ma;
  input.role_ids = [roles.QUAN_TRI,roles.KE_TOAN];
  assert.equal((await admin('save_system_account',input)).ok,true);
  assert.equal((await session('system_audit',{})).ok,true,'Grant is effective in existing session');
  input.role_ids = [roles.KE_TOAN];
  assert.equal((await admin('save_system_account',input)).ok,true);
  assert.equal((await session('system_audit',{})).status,403,'Revocation is effective in existing session');
  input.status = 'KHOA';
  assert.equal((await admin('save_system_account',input)).ok,true);
  assert.equal((await session('snapshot')).status,401);
  assert.equal((await anonymous('login',{ username,password:'Test@12345' })).ok,false);
  input.status = 'HOAT_DONG';
  assert.equal((await admin('save_system_account',input)).ok,true);
  assert.equal((await anonymous('login',{ username,password:'Test@12345' })).ok,true);
  input.status = 'DA_XOA';
  assert.equal((await admin('save_system_account',input)).ok,true);
  assert.equal((await anonymous('snapshot')).status,401);
  const log = (await admin('system_audit',{ action:'UPDATE_SYSTEM_ACCOUNT' })).data;
  const entry = log.rows.find(row=>String(row.ma_ban_ghi) === String(account.ma));
  assert.ok(entry && JSON.parse(entry.noi_dung).after.status === 'DA_XOA');
  assert.equal((await admin('save_system_setting',{ key:'mui_gio_luu',value:12 })).ok,false);
  assert.equal((await admin('system_audit',{ from:'2026-12-01',to:'2026-01-01' })).ok,false);
  console.log('PASS API: all five non-admin roles denied; CSRF; create account; grant/revoke effective in existing session; lock/unlock/delete; audit details.');
} finally {
  const cleanup = spawnSync(process.env.FLEET_PHP || 'C:\\xampp\\php\\php.exe',['scripts/cleanup-system-test.php',username],{ encoding:'utf8',windowsHide:true });
  assert.equal(cleanup.status,0,cleanup.stderr);
  await admin('logout',{});
}
