import { browser_expression } from './browser-evaluate.mjs';
import { spawn } from 'node:child_process';
import { mkdir,writeFile } from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';

const base_url = process.env.FLEET_URL || 'http://127.0.0.1:8000';
const chrome_path = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const output_path = path.resolve('.qa');
await mkdir(output_path,{ recursive:true });
const browser = spawn(chrome_path,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check',`--user-data-dir=${path.join(output_path,'chrome-profile')}`,'--remote-debugging-port=9227','about:blank'],{ windowsHide:true,stdio:'ignore' });
// Tạm chờ trong kịch bản kiểm thử để đồng bộ với thao tác bất đồng bộ.
const sleep = milliseconds => new Promise(resolve => setTimeout(resolve,milliseconds));
let socket;
try {
  let targets;
  for (let attempt=0;attempt<50;attempt++) {
    try { targets = await (await fetch('http://127.0.0.1:9227/json')).json(); break; }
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
  await command('Runtime.enable');
  await command('Page.enable');
  await command('Emulation.setDeviceMetricsOverride',{ width:1440,height:1000,deviceScaleFactor:1,mobile:false });
  await command('Network.enable');
  await command('Network.setCacheDisabled',{cacheDisabled:true});
  await command('Network.clearBrowserCookies');
  await command('Page.navigate',{ url:`${base_url}/fontend/` });
  await wait_for('!!document.querySelector("#auth-form")');
  await screenshot('login.png');
  await evaluate(`document.querySelector('[name=username]').value='quanly'; document.querySelector('[name=password]').value='Fleet@123'; document.querySelector('#auth-form').requestSubmit();`);
  await wait_for('!!document.querySelector(".shell")');
  assert.match(await evaluate('document.body.innerText'),/Tổng quan đội xe/);
  await screenshot('dashboard.png');
  for (const page of ['vehicles','drivers','assignments','mileage','fuel','maintenance','monitoring','expenses']) {
    await evaluate(`location.hash=${JSON.stringify(page)}`);
    await wait_for(`document.querySelector('nav a.active')?.getAttribute('href') === '#${page}'`);
    assert.equal(await evaluate('document.documentElement.scrollWidth > innerWidth'),false,`Tràn ngang: ${page}`);
  }
  await evaluate("location.hash='vehicles'");
  await wait_for('!!document.querySelector("#vehicle-search")');
  await evaluate(`const search=document.querySelector('#vehicle-search'); search.value='51C12345'; search.dispatchEvent(new Event('input',{bubbles:true}));`);
  assert.equal(await evaluate('document.querySelectorAll("#vehicle-table tbody tr").length'),1);
  await evaluate('document.querySelector("[data-action=form_vehicle]").click()');
  await wait_for('document.querySelector("#modal").open');
  assert.equal(await evaluate('document.querySelectorAll("#modal-form label").length'),7);
  await evaluate('document.querySelector("#modal").close()');
  // Open every manager form without saving business records.
  for (const action of ['form_vehicle','form_document','form_driver','form_assignment','form_mileage','form_fuel','form_request','form_booking','form_complete','form_handover','form_rule','form_incident','form_expense','form_create_member']) {
    await evaluate(`import(new URL('js/forms/index.js',location.href).href).then(({form_action})=>form_action(${JSON.stringify(action)},''))`);
    await wait_for('modal.open && !!document.querySelector("#modal-form")');
    assert.ok(await evaluate('modal.querySelectorAll("input,select,textarea").length'),action);
    if (action === 'form_request') {
      await evaluate(`document.querySelector('[data-preset=tire]').click()`);
      assert.equal(await evaluate('document.querySelectorAll(".request-image-card").length'),1);
      await evaluate(`document.querySelector('[data-remove-image]').click()`);
      assert.equal(await evaluate('document.querySelectorAll(".request-image-card").length'),0);
      await command('DOM.enable');
      const doc = await command('DOM.getDocument');
      const input = await command('DOM.querySelector',{nodeId:doc.root.nodeId,selector:'#request-image-input'});
      await command('DOM.setFileInputFiles',{nodeId:input.nodeId,files:[path.resolve('data/avatars/driver-an.jpg')]});
      await wait_for('document.querySelectorAll(".request-image-card").length === 1 && !modal.querySelector("[type=submit]").disabled');
      assert.equal(await evaluate('document.querySelector(".request-image-card img").src.startsWith("data:image/jpeg;base64,")'),true);
      await evaluate(`document.querySelector('[data-remove-image]').click()`);
    }
    await evaluate('modal.close()');
  }
  await evaluate("location.hash='maintenance'");
  await wait_for('!!document.querySelector("[data-action=form_request]")');
  await screenshot('maintenance.png');
  await command('Emulation.setDeviceMetricsOverride',{ width:390,height:844,deviceScaleFactor:1,mobile:true });
  await evaluate("location.hash='dashboard'");
  await wait_for('document.querySelector("nav a.active")?.getAttribute("href") === "#dashboard"');
  assert.equal(await evaluate('document.documentElement.scrollWidth > innerWidth'),false,'Tràn ngang trên điện thoại');
  await screenshot('mobile.png');
  assert.deepEqual(errors,[]);
  console.log('PASS: đăng nhập, điều hướng 10 màn hình, tìm xe, 14 biểu mẫu quản lý, thêm/xóa ảnh minh họa và ảnh tải lên, desktop/mobile; không có lỗi JavaScript. Không lưu biểu mẫu nghiệp vụ. Ảnh tại .qa/.');
  await command('Browser.close');
} finally {
  socket?.close();
  browser.kill();
}
