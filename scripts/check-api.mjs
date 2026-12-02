import assert from 'node:assert/strict';

const base_url = process.env.FLEET_URL || 'http://127.0.0.1:8000';
// Tạo phiên gọi API kiểm thử, đăng nhập và duy trì cookie cùng mã CSRF.
async function client(username, password = 'Fleet@123') {
  let cookie = '';
  let csrf = '';
  // Gửi yêu cầu API kiểm thử với phiên và mã CSRF rồi trả về phản hồi.
  async function request(action, input, token = csrf) {
    const response = await fetch(`${base_url}/backend/api.php?action=${action}`, {
      method: input === undefined ? 'GET' : 'POST',
      headers: { Cookie:cookie, 'Content-Type':'application/json', 'X-CSRF-Token':token },
      body: input === undefined ? undefined : JSON.stringify(input),
    });
    cookie = response.headers.get('set-cookie')?.split(';')[0] || cookie;
    const result = await response.json();
    if (result.data?.csrf) csrf = result.data.csrf;
    return { ...result,status:response.status };
  }
  assert.equal((await request('session')).ok,true);
  if (username) assert.equal((await request('login',{ username,password })).ok,true);
  return request;
}

const anonymous = await client();
assert.equal((await anonymous('snapshot')).status,401);
const admin = await client('quanly');
assert.equal((await admin('record_expense',{},'invalid')).status,403);
const initial = await admin('snapshot');
assert.equal(initial.ok,true);
const data = initial.data;
assert.ok(data.vehicles.length > 0);
const vehicle = data.vehicles.find(row => row.trang_thai === 'SAN_SANG');
assert.ok(vehicle);
const invalid_mileage = await admin('log_mileage',{ vehicle_id:vehicle.ma,start_odo:vehicle.odo_hien_tai,end_odo:Number(vehicle.odo_hien_tai)-1 });
assert.equal(invalid_mileage.ok,false);
const fuel = data.fuel.find(row => row.ma_xe === vehicle.ma);
if (fuel) {
  assert.equal((await admin('record_fuel',{ vehicle_id:vehicle.ma,litres:10,amount:200000,reference:fuel.ma_nguon,full_tank:true })).ok,false);
}
const assignment = data.assignments.find(row => ['DA_XAC_NHAN','DANG_THUC_HIEN'].includes(row.trang_thai));
if (assignment) {
  assert.equal((await admin('assign',{ vehicle_id:assignment.ma_xe,driver_id:assignment.ma_tai_xe,start:assignment.bat_dau.slice(0,19),end:assignment.ket_thuc.slice(0,19),route:'Kiểm tra trùng lịch' })).ok,false);
}
const driver = await client('driver2');
assert.equal((await driver('save_vehicle',{})).status,403);
const driver_data = (await driver('snapshot')).data;
assert.equal(driver_data.expenses.length,0);
assert.equal(driver_data.accounts,undefined);
assert.ok(driver_data.vehicles.length < data.vehicles.length);
const other_vehicle = data.vehicles.find(row => !driver_data.vehicles.some(assigned => assigned.ma === row.ma));
assert.equal((await driver('log_mileage',{ vehicle_id:other_vehicle.ma,start_odo:other_vehicle.odo_hien_tai,end_odo:Number(other_vehicle.odo_hien_tai)+1 })).ok,false);
const accountant = await client('accountant');
assert.equal((await accountant('transition',{ id:1,step:'approve' })).status,403);
const final = (await admin('snapshot')).data;
assert.equal(final.mileage.length,data.mileage.length);
assert.equal(final.fuel.length,data.fuel.length);
assert.equal(final.expenses.length,data.expenses.length);
assert.equal(final.assignments.length,data.assignments.length);
console.log('PASS: đăng nhập, CSRF, phân quyền, phạm vi tài xế, km lùi, phiếu trùng, trùng lịch và rollback.');
