import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
const php=process.env.FLEET_PHP || 'C:\\xampp\\php\\php.exe';
const base=process.env.FLEET_URL || 'http://127.0.0.1/vietfleet';
// Gọi công cụ PHP để tạo hoặc dọn dữ liệu phục vụ kịch bản kiểm thử.
function fixture(action){const inDocker=process.env.FLEET_TEST_DOCKER==='1';const r=spawnSync(inDocker?'docker':php,inDocker?['compose','exec','-T','web','php','scripts/pending-race-fixture.php',action]:['scripts/pending-race-fixture.php',action],{encoding:'utf8',windowsHide:true});assert.equal(r.status,0,r.stderr || r.stdout);return r.stdout;}
// Tạo phiên gọi API kiểm thử, đăng nhập và duy trì cookie cùng mã CSRF.
async function client(username){let cookie='',csrf='';/* Gửi yêu cầu API trong phiên kiểm thử và cập nhật cookie, mã CSRF khi có. */ async function call(action,input,token=csrf){const r=await fetch(`${base}/backend/api.php?action=${action}`,{method:input===undefined?'GET':'POST',headers:{Cookie:cookie,'Content-Type':'application/json','X-CSRF-Token':token},body:input===undefined?undefined:JSON.stringify(input)});cookie=r.headers.get('set-cookie')?.split(';')[0] || cookie;const result=await r.json();if(result.data?.csrf)csrf=result.data.csrf;return {...result,status:r.status};}await call('session');assert.equal((await call('login',{username,password:'Fleet@123'})).ok,true);return call;}
const data=JSON.parse(fixture('create'));const sessions=[];
try {
  const dispatcher=await client('dispatcher'),manager=await client('quanly'),old=await client('driver2'),next=await client('driver3');sessions.push(dispatcher,manager,old,next);
  for(const name of ['admin','accountant','garage','driver2']) {const call=await client(name);sessions.push(call);for(const action of ['update_assignment','delete_assignment'])assert.equal((await call(action,{})).status,403);}
  assert.equal((await dispatcher('update_assignment',data.trips[0],'invalid')).status,403);
  assert.equal((await dispatcher('update_assignment',data.trips[0])).ok,true);
  const trip=(await dispatcher('snapshot')).data.assignments.find(row=>row.ma===data.trips[0].id);
  assert.equal(trip.ma_xe,data.trips[0].vehicle_id);assert.equal(trip.ma_tai_xe,data.trips[0].driver_id);assert.notEqual(trip.revision,data.trips[0].revision);
  assert.equal((await dispatcher('delete_assignment',{id:trip.ma,revision:data.trips[0].revision})).status,409);
  assert.equal((await old('snapshot')).data.assignments.some(row=>row.ma===trip.ma),false);
  assert.equal((await next('snapshot')).data.assignments.some(row=>row.ma===trip.ma),true);
  assert.equal((await old('confirm_assignment',{id:trip.ma,revision:trip.revision})).status,403);
  assert.equal((await next('confirm_assignment',{id:trip.ma,revision:trip.revision})).ok,true);
  assert.equal((await dispatcher('update_assignment',{...data.trips[0],revision:trip.revision})).status,409);
  assert.equal((await dispatcher('delete_assignment',{id:trip.ma,revision:trip.revision})).status,409);
  assert.equal((await dispatcher('delete_assignment',{id:data.trips[1].id,revision:data.trips[1].revision})).ok,true);
  assert.equal((await dispatcher('snapshot')).data.assignments.find(row=>row.ma===data.trips[1].id).trang_thai,'DA_HUY');
  assert.equal((await old('confirm_assignment',{id:data.trips[1].id,revision:data.trips[1].revision})).ok,false);
  assert.equal((await manager('update_assignment',data.trips[2])).ok,true);
  const revised=(await manager('snapshot')).data.assignments.find(row=>row.ma===data.trips[2].id);
  assert.equal((await manager('delete_assignment',{id:revised.ma,revision:revised.revision})).ok,true);
  console.log('PASS HTTP: edit/reassign, new driver visibility/acceptance, delete as cancellation, stale revision, confirmed-state protection, role boundaries and CSRF.');
} finally {for(const call of sessions)await call('logout',{});fixture('cleanup');}
