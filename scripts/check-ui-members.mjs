import { browser_expression } from './browser-evaluate.mjs';
import { spawn, spawnSync } from 'node:child_process';
import { mkdir,writeFile } from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';

const base_url = process.env.FLEET_URL || 'http://127.0.0.1/vietfleet';
const test_username = 'qa_member_' + (await import('node:crypto')).randomBytes(6).toString('hex');
const chrome_path = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const output_path = path.resolve('tmp/members-review');
await mkdir(output_path,{ recursive:true });
const browser = spawn(chrome_path,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check',`--user-data-dir=${path.join(output_path,'chrome-members')}`,'--remote-debugging-port=9246','about:blank'],{ windowsHide:true,stdio:'ignore' });
// Tạm chờ trong kịch bản kiểm thử để đồng bộ với thao tác bất đồng bộ.
const sleep = milliseconds => new Promise(resolve => setTimeout(resolve,milliseconds));
let socket;
try {
  let targets;
  for (let attempt=0;attempt<50;attempt++) {
    try { targets = await (await fetch('http://127.0.0.1:9246/json')).json(); break; }
    catch { await sleep(200); }
  }
  if (!targets) throw new Error('Không khởi động được Chrome để kiểm tra.');
  const target = targets.find(row => row.type === 'page');
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve,reject) => { socket.addEventListener('open',resolve,{ once:true }); socket.addEventListener('error',reject,{ once:true }); });
  let next_id = 0;
  const pending = new Map();
  const errors = [];
  socket.addEventListener('message',event => {
    const message = JSON.parse(event.data);
    if (message.id) {
      const handlers = pending.get(message.id);
      if (!handlers) return;
      pending.delete(message.id);
      if (message.error) handlers.reject(new Error(message.error.message));
      else handlers.resolve(message.result);
    }
    if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.text + ': ' + (message.params.exceptionDetails.exception?.description || ''));
  });
  // Gửi lệnh Chrome DevTools và chờ phản hồi hoặc báo lỗi quá thời gian.
  function command(method,params = {}) {
    return new Promise((resolve,reject) => {
      const id = ++next_id;
      const timeout = setTimeout(() => { pending.delete(id); reject(new Error(`Quá thời gian: ${method}`)); },10000);
      pending.set(id,{ resolve:value => { clearTimeout(timeout); resolve(value); },reject:error => { clearTimeout(timeout); reject(error); } });
      socket.send(JSON.stringify({ id,method,params }));
    });
  }
  // Thực thi biểu thức kiểm thử trong trang trình duyệt và trả về kết quả.
  async function evaluate(expression) {
    const response = await command('Runtime.evaluate',{ expression:browser_expression(expression),returnByValue:true,awaitPromise:true });
    if (response.exceptionDetails) throw new Error(response.exceptionDetails.exception?.description || 'Lỗi JavaScript');
    return response.result.value;
  }
  // Chờ điều kiện giao diện thỏa mãn hoặc dừng kiểm thử khi quá thời gian.
  async function wait_for(expression) {
    for (let attempt=0;attempt<60;attempt++) {
      if (await evaluate(expression)) return;
      await sleep(100);
    }
    throw new Error(`Không tìm thấy trạng thái: ${expression}`);
  }
  // Chụp màn hình trình duyệt để lưu bằng chứng kiểm thử.
  async function screenshot(name) {
    const result = await command('Page.captureScreenshot',{ format:'png',captureBeyondViewport:false });
    await writeFile(path.join(output_path,name),Buffer.from(result.data,'base64'));
  }

  socket.addEventListener('message', event => {
    if (JSON.parse(event.data).method === 'Page.javascriptDialogOpening') command('Page.handleJavaScriptDialog',{accept:true}).catch(()=>{});
  });
  await command('Runtime.enable'); await command('Page.enable');
  await command('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
  await command('Network.enable');
  await command('Network.setCacheDisabled',{cacheDisabled:true});
  await command('Network.clearBrowserCookies');
  await command('Page.navigate',{url:`${base_url}/fontend/`});
  await wait_for('!!document.querySelector("#auth-form")');
  // Đăng nhập tài khoản dùng cho kịch bản kiểm thử và chờ giao diện sẵn sàng.
  async function login(username) {
    await evaluate(`document.querySelector('[name=username]').value=${JSON.stringify(username)};document.querySelector('[name=password]').value='Fleet@123';document.querySelector('#auth-form').requestSubmit()`);
    await wait_for('!!document.querySelector(".shell")');
  }
  // Đăng xuất tài khoản kiểm thử và chờ biểu mẫu đăng nhập xuất hiện.
  async function logout() {
    await evaluate(`document.querySelector('[data-action=logout]').click()`);
    await wait_for('!!document.querySelector("#auth-form")');
  }
  // Điều hướng đến trang cần kiểm thử và chờ nội dung được hiển thị.
  async function navigate() {
    await evaluate(`location.hash='members'`);
    await wait_for(`state.page === 'members' && !!document.querySelector('h1')`);
  }
  // Gửi biểu mẫu đang mở và kiểm tra lỗi giao diện sau khi lưu.
  async function submit() {
    await evaluate(`document.querySelector('#modal-form').requestSubmit()`);
    await wait_for('!modal.open || !!modal.querySelector(".form-error").textContent');
    assert.equal(await evaluate('modal.open ? modal.querySelector(".form-error").textContent : ""'),'');
  }
  await login('quanly');
  assert.equal(await evaluate(`!!document.querySelector('nav a[href="#members"]')`),true);
  await navigate();
  const baseline=await evaluate('state.data.members.length');
  if (!baseline) assert.equal(await evaluate('!!document.querySelector(".member-empty")'),true);
  await screenshot('members-initial-desktop.png');
  await evaluate(`document.querySelector('[data-action=form_create_member]').click()`);
  await wait_for('modal.open');
  assert.equal(await evaluate('document.querySelector("#member-driver-fields").hidden'),true);
  await evaluate(`document.querySelector('[name=name]').value='Member UI QA';document.querySelector('[name=email]').value=${JSON.stringify(test_username+'@test.local')};document.querySelector('[name=username]').value=${JSON.stringify(test_username)};document.querySelector('[name=password]').value='Test@12345';document.querySelector('[name=role]').value='KE_TOAN';document.querySelector('[name=role]').dispatchEvent(new Event('change'))`);
  await screenshot('create-member-desktop.png');
  await submit();
  await wait_for(`state.data.members.some(m=>m.ten_dang_nhap===${JSON.stringify(test_username)})`);
  const id=await evaluate(`state.data.members.find(m=>m.ten_dang_nhap===${JSON.stringify(test_username)}).ma`);
  assert.equal(await evaluate('document.querySelectorAll("#member-list tbody tr").length'),baseline+1);
  await screenshot('members-list-desktop.png');
  await evaluate(`document.querySelector('#member-search').value=${JSON.stringify(test_username)};document.querySelector('#member-search').dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#member-role').value='TAI_XE';document.querySelector('#member-role').dispatchEvent(new Event('change',{bubbles:true}))`);
  assert.equal(await evaluate('document.querySelectorAll("#member-list tbody tr").length'),0);
  await evaluate(`document.querySelector('#member-role').value='';document.querySelector('#member-role').dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('[data-action=remove_member][data-id="${id}"]').click()`);
  await wait_for(`state.data.members.length === ${baseline}`);
  await evaluate(`document.querySelector('[data-action=form_add_member]').click()`);
  await wait_for('modal.open');
  assert.equal(await evaluate(`!!modal.querySelector('option[value="${id}"]')`),true);
  await evaluate(`modal.querySelector('[name=account_id]').value='${id}'`);
  await submit();
  await wait_for(`state.data.members.length === ${baseline+1}`);
  await command('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  assert.equal(await evaluate('document.documentElement.scrollWidth > innerWidth'),false);
  await screenshot('members-list-mobile.png');
  await evaluate(`document.querySelector('[data-action=form_create_member]').click()`);
  await wait_for('modal.open');
  await evaluate(`modal.querySelector('[name=role]').value='TAI_XE';modal.querySelector('[name=role]').dispatchEvent(new Event('change'))`);
  assert.equal(await evaluate('modal.querySelector("#member-driver-fields").hidden'),false);
  assert.equal(await evaluate('modal.querySelector("#member-driver-fields").disabled'),false);
  assert.equal(await evaluate('modal.scrollWidth > modal.clientWidth'),false);
  await screenshot('driver-member-mobile.png');
  await evaluate('modal.close()');
  await logout();
  await login('admin');
  assert.equal(await evaluate(`!!document.querySelector('nav a[href="#members"]')`),false);
  assert.equal(await evaluate('state.data.members'),undefined);
  await logout();
  await login('accountant');
  assert.equal(await evaluate(`!!document.querySelector('nav a[href="#members"]')`),false);
  await evaluate(`location.hash='members'`);
  await wait_for(`state.page === 'dashboard'`);
  await logout();
  assert.deepEqual(errors,[]);
  console.log('PASS UI: manager-only member menu, existing members preserved, create/filter/remove/re-add temporary member, driver form, admin/accountant have no member menu, desktop/mobile without overflow or JavaScript errors.');
  await command('Browser.close');
} finally {
  socket?.close(); browser.kill();
  const cleanup=spawnSync(process.env.FLEET_PHP || 'C:\\xampp\\php\\php.exe',['scripts/cleanup-member-test.php',test_username],{encoding:'utf8',windowsHide:true});
  assert.equal(cleanup.status,0,cleanup.stderr);
}

