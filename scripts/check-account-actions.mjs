import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
const php = process.env.FLEET_PHP || 'C:\\xampp\\php\\php.exe';
const base = process.env.FLEET_URL || 'http://127.0.0.1:8000';
// Gọi công cụ PHP để tạo hoặc dọn dữ liệu phục vụ kịch bản kiểm thử.
function fixture(action) {
  const result = spawnSync(php,['scripts/account-test-fixture.php',action],{encoding:'utf8',windowsHide:true});
  if (result.status !== 0) throw new Error(result.stderr || result.stdout);
  return result.stdout;
}
// Tạo phiên gọi API kiểm thử, đăng nhập và duy trì cookie cùng mã CSRF.
async function client(username,password='Fleet@123') {
  let cookie='',csrf='';
  // Gửi yêu cầu API trong phiên kiểm thử và cập nhật cookie, mã CSRF khi có.
  async function call(action,input,token=csrf) {
    const res = await fetch(`${base}/backend/api.php?action=${action}`,{method:input===undefined?'GET':'POST',headers:{Cookie:cookie,'Content-Type':'application/json','X-CSRF-Token':token},body:input===undefined?undefined:JSON.stringify(input)});
    cookie=res.headers.get('set-cookie')?.split(';')[0] || cookie;
    const result=await res.json();
    if(result.data?.csrf) csrf=result.data.csrf;
    return {...result,status:res.status};
  }
  await call('session');
  if(username) assert.equal((await call('login',{username,password})).ok,true);
  return call;
}
const [test,privileged] = JSON.parse(fixture('create'));
try {
  const admin=await client('admin'), manager=await client('quanly'), dispatcher=await client('dispatcher');
  const driver=await client(test.username,'Test@12345');
  assert.equal((await dispatcher('lock_driver_account',{id:test.driver_id})).status,403);
  assert.equal((await driver('delete_driver_account',{id:test.driver_id})).status,403);
  assert.equal((await admin('lock_driver_account',{id:test.driver_id},'invalid')).status,403);
  assert.equal((await manager('lock_driver_account',{id:privileged.driver_id})).status,403);
  assert.equal((await admin('delete_driver_account',{id:privileged.driver_id})).status,403);
  assert.equal((await admin('lock_driver_account',{id:99999999})).ok,false);
  assert.equal((await manager('lock_driver_account',{id:test.driver_id})).ok,true);
  assert.equal((await driver('snapshot')).status,401,'Phiên đang đăng nhập phải bị chặn khi khóa');
  const anonymous=await client();
  assert.equal((await anonymous('login',{username:test.username,password:'Test@12345'})).ok,false);
  let row=(await manager('snapshot')).data.drivers.find(d=>d.ma===test.driver_id);
  assert.equal(row.trang_thai_tai_khoan,'KHOA'); assert.equal(row.hoat_dong,0);
  assert.equal((await manager('unlock_driver_account',{id:test.driver_id})).ok,true);
  const renewed=await client(test.username,'Test@12345');
  assert.equal((await renewed('snapshot')).ok,true);
  assert.equal((await manager('delete_driver_account',{id:test.driver_id})).ok,true);
  assert.equal((await renewed('snapshot')).status,401,'Tài khoản đã xóa không được dùng phiên cũ');
  assert.equal((await anonymous('login',{username:test.username,password:'Test@12345'})).ok,false);
  assert.equal((await admin('unlock_driver_account',{id:test.driver_id})).ok,false);
  const data=(await manager('snapshot')).data;
  row=data.drivers.find(d=>d.ma===test.driver_id);
  assert.equal(row.trang_thai_tai_khoan,'DA_XOA'); assert.equal(row.hoat_dong,0);
  assert.ok(data.assignments.some(a=>a.ma_tai_xe===test.driver_id),'Giữ lịch sử phân công');
  const audit=(await admin('snapshot')).data.audit;
  for(const action of ['LOCK','UNLOCK','DELETE']) assert.ok(audit.some(a=>a.hanh_dong===`${action}_DRIVER_ACCOUNT` && Number(a.ma_ban_ghi)===test.account_id));
  console.log('PASS: khóa/mở khóa/xóa mềm; chặn đăng nhập và phiên cũ; phân quyền, CSRF; giữ hồ sơ/lịch sử và nhật ký. Chỉ dùng tài khoản kiểm thử tạm.');
} finally { fixture('cleanup'); }
