import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
const base=process.env.FLEET_URL || 'http://127.0.0.1/vietfleet';
// Tạo phiên gọi API kiểm thử, đăng nhập và duy trì cookie cùng mã CSRF.
async function client(username,password='Fleet@123') {
  let cookie='',csrf='';
  // Gửi yêu cầu API trong phiên kiểm thử và cập nhật cookie, mã CSRF khi có.
  async function call(action,input,token=csrf) {
    const response=await fetch(`${base}/backend/api.php?action=${action}`,{method:input === undefined ? 'GET':'POST',headers:{Cookie:cookie,'X-CSRF-Token':token,'Content-Type':'application/json'},body:input === undefined ? undefined:JSON.stringify(input)});
    cookie=response.headers.get('set-cookie')?.split(';')[0] || cookie;
    const result=await response.json(); if(result.data?.csrf) csrf=result.data.csrf;
    return {...result,status:response.status};
  }
  await call('session');
  if(username) { const result=await call('login',{username,password}); assert.equal(result.ok,true,`${username}: ${result.message || ''}`); }
  return call;
}
const username='qa_member_'+randomBytes(6).toString('hex');
const manager=await client('quanly'),other=await client('admin');
try {
  const before=(await manager('snapshot')).data.members;
  assert.equal((await other('snapshot')).data.members,undefined);
  for(const name of ['admin','dispatcher','accountant','driver2','garage']) {
    const call=await client(name);
    assert.equal((await call('snapshot')).data.members,undefined);
    for(const action of ['member_candidates','add_member','create_member','remove_member']) assert.equal((await call(action,{})).status,403);
    await call('logout',{});
  }
  const input={username,password:'Test@12345',name:'Member API QA',email:username+'@test.local',role:'KE_TOAN'};
  assert.equal((await manager('create_member',input,'invalid')).status,403);
  assert.equal((await manager('create_member',input)).ok,true);
  const rows=(await manager('snapshot')).data.members;
  assert.equal(rows.length,before.length+1);
  const account=rows.find(r=>r.ten_dang_nhap === username); assert.ok(account);
  const member=await client(username,'Test@12345');
  assert.equal((await member('member_candidates',{})).status,403);
  assert.equal((await other('snapshot')).data.members,undefined);
  assert.equal((await other('member_candidates',{})).status,403);
  assert.equal((await other('add_member',{account_id:account.ma})).ok,false);
  assert.equal((await other('remove_member',{account_id:account.ma})).status,403);
  assert.equal((await manager('remove_member',{account_id:account.ma})).ok,true);
  assert.equal((await member('snapshot')).ok,true,'Removing membership does not revoke account');
  assert.equal((await manager('member_candidates',{})).data.candidates.some(r=>r.ma === account.ma),true);
  const results=await Promise.all([manager('add_member',{account_id:account.ma}),manager('add_member',{account_id:account.ma})]);
  assert.equal(results.filter(r=>r.ok).length,1,'Concurrent add can have only one owner');
  assert.equal((await other('snapshot')).data.members,undefined);
  assert.equal((await manager('remove_member',{account_id:account.ma})).ok,true);
  assert.equal((await manager('snapshot')).data.members.length,before.length);
  assert.equal((await other('snapshot')).data.members,undefined);
  assert.equal((await manager('create_member',{...input,role:'QUAN_TRI'})).ok,false);
  console.log('PASS API: manager owns members; admin has no personal group; staff denied; both add paths; removal preserves account; duplicate ownership; CSRF; cannot create administrator.');
} finally {
  const cleanup=spawnSync(process.env.FLEET_PHP || 'C:\\xampp\\php\\php.exe',['scripts/cleanup-member-test.php',username],{encoding:'utf8',windowsHide:true});
  assert.equal(cleanup.status,0,cleanup.stderr);
  await manager('logout',{}); await other('logout',{});
}
