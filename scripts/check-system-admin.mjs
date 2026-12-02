import assert from 'node:assert/strict';
const base = process.env.FLEET_URL || 'http://127.0.0.1:8000';
// Tạo phiên API đã đăng nhập để kiểm tra chức năng quản trị hệ thống.
async function login(username) {
  let cookie='',csrf='';
  // Gửi yêu cầu API trong phiên kiểm thử và cập nhật cookie, mã CSRF khi có.
  async function call(action,input) {
    const response=await fetch(`${base}/backend/api.php?action=${action}`,{method:input===undefined?'GET':'POST',headers:{Cookie:cookie,'X-CSRF-Token':csrf,'Content-Type':'application/json'},body:input===undefined?undefined:JSON.stringify(input)});
    cookie=response.headers.get('set-cookie')?.split(';')[0] || cookie;
    const result=await response.json();
    if(result.data?.csrf) csrf=result.data.csrf;
    return {...result,status:response.status};
  }
  await call('session');
  const result=await call('login',{username,password:'Fleet@123'});
  assert.equal(result.ok,true);
  return {call,user:result.data.user};
}
const admin=await login('admin');
assert.deepEqual(admin.user.roles,['QUAN_TRI']);
const data=(await admin.call('snapshot')).data;
for(const key of ['accounts','roles','audit']) assert.ok(Array.isArray(data[key]));
assert.equal((await fetch(`${base}/${admin.user.avatar_url}`)).status,200);
// Invalid IDs exercise authorization without approving or changing any account.
assert.equal((await admin.call('approve_account',{id:0,role_id:0})).status,422);
const manager=await login('quanly');
assert.deepEqual(manager.user.roles,['QUAN_LY']);
const management=(await manager.call('snapshot')).data;
for(const key of ['accounts','roles','audit']) assert.equal(management[key],undefined);
assert.equal((await manager.call('approve_account',{id:0,role_id:0})).status,403);
await admin.call('logout',{}); await manager.call('logout',{});
console.log('PASS: admin đăng nhập, chỉ có vai trò QUAN_TRI; quanly chỉ có QUAN_LY và không có quyền quản trị hệ thống.');
