import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
const php=process.env.FLEET_PHP || 'C:\\xampp\\php\\php.exe';
// Gọi công cụ PHP để tạo hoặc dọn dữ liệu phục vụ kịch bản kiểm thử.
function fixture(action){const r=spawnSync(php,['scripts/pending-race-fixture.php',action],{encoding:'utf8',windowsHide:true});assert.equal(r.status,0,r.stderr || r.stdout);return r.stdout;}
// Chạy một tiến trình PHP để thực hiện thao tác kiểm thử trên phân công.
function run(actor,action,input){const r=spawnSync(php,['scripts/pending-race-worker.php','run',actor,action,JSON.stringify(input)],{encoding:'utf8',windowsHide:true,timeout:15000});assert.equal(r.status,0,r.stderr);return JSON.parse(r.stdout.trim().split('RESULT ').at(-1));}
const children=[];
// Chạy và tạm dừng tiến trình nghiệp vụ tại điểm đồng bộ để kiểm thử thao tác đồng thời.
async function gate(actor,action,input){
  const child=spawn(php,['scripts/pending-race-worker.php','gate',actor,action,JSON.stringify(input)],{windowsHide:true,stdio:['pipe','pipe','pipe']});children.push(child);
  let output='',error='';let ready;
  const waiting=new Promise(resolve=>{ready=resolve;});
  child.stdout.on('data',chunk=>{output+=chunk;if(output.includes('READY\n')) ready(true);});child.stderr.on('data',chunk=>{error+=chunk;});
  const result=new Promise((resolve,reject)=>child.on('exit',code=>{ready(false);code===0 ? resolve(JSON.parse(output.trim().split('RESULT ').at(-1))) : reject(new Error(error || output));}));
  result.catch(()=>{});
  const timer=setTimeout(()=>child.kill(),15000);
  assert.equal(await waiting,true,'Worker must pause after initial database read');
  return {child,result:result.finally(()=>clearTimeout(timer)),resume:()=>child.stdin.end('continue\n')};
}
const data=JSON.parse(fixture('create'));
try {
  let job=await gate('driver2','confirm_assignment',{id:data.trips[0].id,revision:data.trips[0].revision});
  assert.equal(run('dispatcher','update_assignment',data.trips[0]).ok,true);job.resume();
  let result=await job.result;assert.equal(result.ok,false);assert.equal(result.status,409);
  console.log('PASS race: stale old driver cannot accept a concurrently reassigned vehicle/driver.');
  job=await gate('dispatcher','update_assignment',data.trips[1]);
  assert.equal(run('driver2','confirm_assignment',{id:data.trips[1].id,revision:data.trips[1].revision}).ok,true);job.resume();
  result=await job.result;assert.equal(result.ok,false);assert.equal(result.status,409);
  console.log('PASS race: confirmation committed while edit was open prevents edit.');
  job=await gate('dispatcher','delete_assignment',{id:data.trips[2].id,revision:data.trips[2].revision});
  assert.equal(run('driver2','confirm_assignment',{id:data.trips[2].id,revision:data.trips[2].revision}).ok,true);job.resume();
  result=await job.result;assert.equal(result.ok,false);assert.equal(result.status,409);
  console.log('PASS race: confirmation committed while deletion was open prevents deletion.');
  job=await gate('dispatcher','update_assignment',data.trips[3]);
  assert.equal(run('dispatcher','assign',data.trips[3]).ok,true);job.resume();
  result=await job.result;assert.equal(result.ok,false);assert.match(result.message,/Trùng lịch/);
  console.log('PASS race: edit rechecks a conflicting assignment committed after its initial read.');
} finally {
  for(const child of children) if(child.exitCode===null) child.kill();
  await new Promise(resolve=>setTimeout(resolve,100));fixture('cleanup');
}
