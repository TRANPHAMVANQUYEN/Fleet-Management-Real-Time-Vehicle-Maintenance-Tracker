import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const base = (process.env.FLEET_URL || 'http://127.0.0.1/vietfleet').replace(/\/$/,'');
const docker = process.env.FLEET_TEST_DOCKER === '1';
const php = process.env.PHP_BIN || 'C:\\xampp\\php\\php.exe';
function fixture(mode, prefix) {
  const args = [mode,...(prefix ? [prefix] : [])];
  const result = docker
    ? spawnSync('docker',['compose','exec','-T','web','php','/dev/stdin',...args],{input:readFileSync('scripts/check-passwords.php'),encoding:'utf8',windowsHide:true})
    : spawnSync(php,['scripts/check-passwords.php',...args],{encoding:'utf8',windowsHide:true});
  assert.equal(result.status,0,result.stderr || result.stdout);
  return result.stdout;
}
let count = 0;
function check(ok, message) { assert.ok(ok,message); count++; }
function password(value) { return {new_password:value,confirm_password:value}; }
async function client(username, secret = 'Password@123') {
  let cookie = '', csrf = '';
  async function request(action, input, token) {
    const response = await fetch(`${base}/backend/api.php?action=${action}`,{
      method:input === undefined ? 'GET' : 'POST',
      headers:{Cookie:cookie,'Content-Type':'application/json','X-CSRF-Token':token ?? csrf},
      body:input === undefined ? undefined : JSON.stringify(input),
    });
    cookie = response.headers.get('set-cookie')?.split(';')[0] || cookie;
    const result = await response.json();
    if (result.data?.csrf) csrf = result.data.csrf;
    return {...result,status:response.status};
  }
  check((await request('session')).ok,'Guest session');
  if (username) check((await request('login',{username,password:secret})).ok,'Login '+username);
  return request;
}
async function denied(request, action, input, status, token) {
  const result = await request(action,input,token);
  check(result.ok === false && result.status === status,`${action} expected ${status}, received ${result.status}: ${result.message}`);
}

const f = JSON.parse(fixture('fixture'));
const prefix = f.admin.username.replace(/_admin$/,'');
const secrets = Object.fromEntries(Object.keys(f).map(key=>[key,'Password@123']));
try {
  const guest = await client();
  await denied(guest,'change_password',password('Guest@1234'),401);
  await denied(guest,'reset_password',{account_id:f.outsider.ma,...password('Guest@1234')},401);
  const sessions = {};
  for (const name of ['admin','manager','dispatcher','accountant','driver','garage']) {
    const request = await client(f[name].username);
    const other = await client(f[name].username);
    const input = {current_password:secrets[name],...password('Self@123_'+name)};
    await denied(request,'change_password',input,403,'invalid-csrf');
    await denied(request,'change_password',{...input,current_password:'Wrong@123'},422);
    await denied(request,'change_password',{...input,confirm_password:'Mismatch@123'},422);
    if (name === 'driver') {
      for (const bad of ['short','x'.repeat(73),'ế'.repeat(25),'Null\0@123']) await denied(request,'change_password',{current_password:secrets[name],...password(bad)},422);
      await denied(request,'change_password',{current_password:secrets[name],...password(secrets[name])},422);
    }
    check((await request('change_password',{...input,account_id:f.outsider.ma})).ok,'Self change '+name);
    secrets[name] = input.new_password;
    check((await request('snapshot')).ok,'Current session retained '+name);
    await denied(other,'snapshot',undefined,401);
    check((await other('session')).data.user === null,'Old session user cleared '+name);
    const attempt = await client();
    await denied(attempt,'login',{username:f[name].username,password:'Password@123'},422);
    await client(f[name].username,secrets[name]);
    sessions[name] = request;
  }
  await client(f.outsider.username); // The injected self-change target was ignored.
  for (const name of ['dispatcher','accountant','driver','garage']) await denied(sessions[name],'reset_password',{account_id:f.outsider.ma,...password('Illegal@123')},403);
  for (const name of ['admin','peer','outsider','manager']) await denied(sessions.manager,'reset_password',{account_id:f[name].ma,...password('Illegal@123')},403);
  await denied(sessions.admin,'reset_password',{account_id:f.outsider.ma,...password('Reset@123')},403,'invalid-csrf');
  for (const name of ['dispatcher','accountant','driver','garage']) {
    const input = {account_id:f[name].ma,...password('Managed@123_'+name)};
    check((await sessions.manager('reset_password',input)).ok,'Manager resets member '+name);
    await denied(sessions[name],'snapshot',undefined,401);
    secrets[name] = input.new_password;
    await client(f[name].username,secrets[name]);
  }
  check((await sessions.manager('remove_member',{account_id:f.driver.ma})).ok,'Remove test member');
  await denied(sessions.manager,'reset_password',{account_id:f.driver.ma,...password('Removed@123')},403);
  for (const name of ['admin','manager','peer','outsider','driver']) {
    const input = {account_id:f[name].ma,...password('AdminReset@123_'+name)};
    check((await sessions.admin('reset_password',input)).ok,'Admin resets '+name);
    secrets[name] = input.new_password;
    check((await sessions.admin('snapshot')).ok,'Admin session retained');
    await client(f[name].username,secrets[name]);
  }
  await denied(sessions.manager,'snapshot',undefined,401);
  const peer = await client(f.peer.username,secrets.peer);
  check((await peer('change_password',{current_password:secrets.peer,...password('  Spaced@123  ')})).ok,'Whitespace password change');
  await client(f.peer.username,'  Spaced@123  ');
  const data = (await sessions.admin('snapshot')).data;
  const logs = data.audit.filter(row=>['CHANGE_OWN_PASSWORD','RESET_ACCOUNT_PASSWORD'].includes(row.hanh_dong) && Object.values(f).some(a=>Number(a.ma) === Number(row.ma_tai_khoan)));
  check(logs.length > 0 && logs.every(row=>row.noi_dung === null),'Password audit excludes secrets');
  const body = JSON.stringify(data);
  check(!body.includes('mat_khau_bam') && !body.includes('password_stamp'),'No authentication hashes exposed');
  console.log(`PASS: ${count} password HTTP assertions at ${base}.`);
} finally {
  console.log(fixture('cleanup',prefix).trim());
}
