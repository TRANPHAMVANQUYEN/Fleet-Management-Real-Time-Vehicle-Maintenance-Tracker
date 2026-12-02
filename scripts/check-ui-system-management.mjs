import { browser_expression } from './browser-evaluate.mjs';
import { spawn, spawnSync } from 'node:child_process';
import { mkdir,writeFile } from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';

const base_url = process.env.FLEET_URL || 'http://127.0.0.1/vietfleet';
const test_username = 'qa_system_' + (await import('node:crypto')).randomBytes(6).toString('hex');
const chrome_path = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const output_path = path.resolve('tmp/system-admin-review');
await mkdir(output_path,{ recursive:true });
const browser = spawn(chrome_path,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check',`--user-data-dir=${path.join(output_path,'chrome-system-admin')}`,'--remote-debugging-port=9244','about:blank'],{ windowsHide:true,stdio:'ignore' });
// Tạm chờ trong kịch bản kiểm thử để đồng bộ với thao tác bất đồng bộ.
const sleep = milliseconds => new Promise(resolve => setTimeout(resolve,milliseconds));
let socket;
try {
  let targets;
  for (let attempt=0;attempt<50;attempt++) {
    try { targets = await (await fetch('http://127.0.0.1:9244/json')).json(); break; }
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
    const message = JSON.parse(event.data);
    if (message.method === 'Page.javascriptDialogOpening') command('Page.handleJavaScriptDialog',{ accept:true }).catch(()=>{});
  });
  await command('Runtime.enable');
  await command('Page.enable');
  await command('Emulation.setDeviceMetricsOverride',{ width:1440,height:1000,deviceScaleFactor:1,mobile:false });
  await command('Network.enable');
  await command('Network.setCacheDisabled',{cacheDisabled:true});
  await command('Network.clearBrowserCookies');
  await command('Page.navigate',{ url:`${base_url}/fontend/` });
  await wait_for('!!document.querySelector("#auth-form")');
  // Đăng nhập tài khoản dùng cho kịch bản kiểm thử và chờ giao diện sẵn sàng.
  async function login(username) {
    await evaluate(`document.querySelector('[name=username]').value=${JSON.stringify(username)}; document.querySelector('[name=password]').value='Fleet@123'; document.querySelector('#auth-form').requestSubmit();`);
    await wait_for('!!document.querySelector(".shell")');
  }
  // Điều hướng đến trang cần kiểm thử và chờ nội dung được hiển thị.
  async function navigate(page) {
    await evaluate(`location.hash=${JSON.stringify(page)}`);
    await wait_for(`document.querySelector('nav a.active')?.getAttribute('href') === '#${page}'`);
  }
  // Gửi biểu mẫu đang mở và kiểm tra lỗi giao diện sau khi lưu.
  async function submit() {
    await evaluate(`document.querySelector('#modal-form').requestSubmit()`);
    await wait_for('!modal.open || !!modal.querySelector(".form-error").textContent');
    const error = await evaluate('modal.open ? modal.querySelector(".form-error").textContent : ""');
    assert.equal(error,'');
    await wait_for('!modal.open');
  }
  await login('admin');
  assert.equal(await evaluate('document.querySelector("h1").textContent'),'Tổng quan hệ thống');
  assert.deepEqual(await evaluate('visible_pages().map(row=>row[0])'),['dashboard','system','system_roles','system_settings','system_audit','profile']);
  assert.equal(await evaluate('state.data.vehicles'),undefined);
  assert.equal(await evaluate(`document.querySelectorAll('nav a[href="#system"],nav a[href^="#system_"]').length`),4);
  assert.ok(await evaluate(`document.querySelector('nav .nav-label')?.textContent === 'Quản trị hệ thống'`));
  for (const page of ['system','system_roles','system_settings','system_audit']) {
    await navigate(page);
    assert.equal(await evaluate('document.documentElement.scrollWidth > innerWidth'),false,`Overflow ${page}`);
    await screenshot(`${page}-desktop.png`);
  }
  await navigate('system');
  await evaluate(`document.querySelector('[data-action=form_system_account][data-id=""]').click()`);
  await wait_for('modal.open');
  const roles = await evaluate('Object.fromEntries(state.data.roles.map(r=>[r.ky_hieu,r.ma]))');
  await evaluate(`document.querySelector('[name=username]').value=${JSON.stringify(test_username)}; document.querySelector('[name=password]').value='Test@12345'; document.querySelector('[name=name]').value='System UI QA'; document.querySelector('[name=email]').value=${JSON.stringify(test_username+'@test.local')}; document.querySelector('[name=role_${roles.KE_TOAN}]').click();`);
  assert.equal(await evaluate('document.querySelector("#system-driver-field").hidden'),true);
  await screenshot('create-account.png');
  await submit();
  await wait_for(`state.data.accounts.some(a=>a.ten_dang_nhap===${JSON.stringify(test_username)})`);
  const id = await evaluate(`state.data.accounts.find(a=>a.ten_dang_nhap===${JSON.stringify(test_username)}).ma`);
  await evaluate(`document.querySelector('#system-search').value=${JSON.stringify(test_username)}; document.querySelector('#system-search').dispatchEvent(new Event('input',{bubbles:true}))`);
  assert.equal(await evaluate('document.querySelectorAll("#system-accounts tbody tr").length'),1);
  await evaluate(`document.querySelector('[data-action=form_system_account][data-id="${id}"]').click()`);
  await wait_for('modal.open');
  await evaluate(`document.querySelector('[name=role_${roles.QUAN_TRI}]').click()`);
  await submit();
  await wait_for(`state.data.accounts.find(a=>a.ma===${id}).role_ids.split(',').includes('${roles.QUAN_TRI}')`);
  await screenshot('multiple-roles.png');
  // Removing the current administrator's own admin role must fail.
  const self_id = await evaluate('state.user.ma');
  await evaluate(`document.querySelector('#system-search').value=''; document.querySelector('#system-search').dispatchEvent(new Event('input',{bubbles:true})); document.querySelector('[data-action=form_system_account][data-id="${self_id}"]').click()`);
  await wait_for('modal.open');
  await evaluate(`document.querySelector('[name=role_${roles.KE_TOAN}]').click(); document.querySelector('[name=role_${roles.QUAN_TRI}]').click(); document.querySelector('#modal-form').requestSubmit()`);
  await wait_for('!!modal.querySelector(".form-error").textContent');
  assert.match(await evaluate('modal.querySelector(".form-error").textContent'),/chính mình/);
  await screenshot('self-admin-protected.png');
  await evaluate('modal.close()');
  // Save through the real form while preserving the user's existing setting.
  await navigate('system_settings');
  await evaluate(`document.querySelector('[data-action=form_system_setting][data-id=mat_ket_noi_giay]').click()`);
  await wait_for('modal.open');
  await screenshot('setting-form.png');
  await submit();
  await navigate('system_audit');
  await evaluate(`document.querySelector('#system-audit-filter [name=action]').value='UPDATE_SYSTEM_ACCOUNT'; document.querySelector('#system-audit-filter').requestSubmit()`);
  await wait_for('system_state.filters.action === "UPDATE_SYSTEM_ACCOUNT"');
  assert.ok(await evaluate(`system_state.audit.rows.some(r=>String(r.ma_ban_ghi)==='${id}')`));
  await screenshot('filtered-audit.png');
  // Exercise real pagination when there are more than 50 audit records.
  await evaluate(`document.querySelector('[data-action=audit_reset]').click()`);
  await wait_for('!system_state.filters.action');
  if (await evaluate('system_state.audit.total > 50')) {
    await evaluate(`document.querySelector('[data-action=audit_next]').click()`);
    await wait_for('system_state.audit.page === 2');
    await evaluate(`document.querySelector('[data-action=audit_previous]').click()`);
    await wait_for('system_state.audit.page === 1');
  }
  // Soft-delete only the temporary test account through the admin form.
  await navigate('system');
  await evaluate(`document.querySelector('[data-action=form_system_account][data-id="${id}"]').click()`);
  await wait_for('modal.open');
  await evaluate(`document.querySelector('[name=status]').value='DA_XOA'; document.querySelector('#modal-form').requestSubmit()`);
  await wait_for('!modal.open');
  await wait_for(`state.data.accounts.find(a=>a.ma===${id}).trang_thai === 'DA_XOA'`);
  for (const page of ['system','system_roles','system_settings','system_audit']) {
    await command('Emulation.setDeviceMetricsOverride',{ width:390,height:844,deviceScaleFactor:1,mobile:true });
    await navigate(page);
    assert.equal(await evaluate('document.documentElement.scrollWidth > innerWidth'),false,`Mobile overflow ${page}`);
    await screenshot(`${page}-mobile.png`);
  }
  await evaluate(`document.querySelector('[data-action=logout]').click()`);
  await wait_for('!!document.querySelector("#auth-form")');
  await login('quanly');
  assert.equal(await evaluate(`document.querySelectorAll('nav a[href="#system"],nav a[href^="#system_"]').length`),0);
  await evaluate(`location.hash='system_settings'`);
  await wait_for('state.page === "dashboard"');
  await evaluate(`document.querySelector('[data-action=logout]').click()`);
  await wait_for('!!document.querySelector("#auth-form")');
  assert.deepEqual(errors,[]);
  console.log('PASS UI: six system-admin menu entries; account create/edit/multiple roles/delete; self-admin guard; configuration save; audit filters/pagination; management pages at 1440/390 px; non-admin menu/hash blocked; no JavaScript errors.');
  await command('Browser.close');
} finally {
  socket?.close();
  browser.kill();
  const result = spawnSync(process.env.FLEET_PHP || 'C:\\xampp\\php\\php.exe',['scripts/cleanup-system-test.php',test_username],{encoding:'utf8',windowsHide:true});
  assert.equal(result.status,0,result.stderr);
}
