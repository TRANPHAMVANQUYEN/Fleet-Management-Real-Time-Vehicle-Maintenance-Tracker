import { browser_expression } from './browser-evaluate.mjs';
import { spawn, spawnSync } from 'node:child_process';
import { mkdir,writeFile } from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';

const base_url = process.env.FLEET_URL || 'http://127.0.0.1:8000';
const chrome_path = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const output_path = path.resolve('tmp/assignment-review');
await mkdir(output_path,{ recursive:true });
const browser = spawn(chrome_path,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check',`--user-data-dir=${path.join(output_path,'chrome-assignment')}`,'--remote-debugging-port=9236','about:blank'],{ windowsHide:true,stdio:'ignore' });
// Tạm chờ trong kịch bản kiểm thử để đồng bộ với thao tác bất đồng bộ.
const sleep = milliseconds => new Promise(resolve => setTimeout(resolve,milliseconds));
let socket;
try {
  let targets;
  for (let attempt=0;attempt<50;attempt++) {
    try { targets = await (await fetch('http://127.0.0.1:9236/json')).json(); break; }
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
  await command('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
  await command('Network.enable');
  await command('Network.setCacheDisabled',{cacheDisabled:true});
  await command('Network.clearBrowserCookies');
  await command('Page.navigate',{url:`${base_url}/fontend/`});
  await wait_for('!!document.querySelector("#auth-form")');
  // Đăng nhập tài khoản dùng cho kịch bản kiểm thử và chờ giao diện sẵn sàng.
  async function login(username) {
    await evaluate(`document.querySelector('[name=username]').value=${JSON.stringify(username)}; document.querySelector('[name=password]').value='Fleet@123'; document.querySelector('#auth-form').requestSubmit();`);
    await wait_for('!!document.querySelector(".shell")');
  }
  // Đăng xuất tài khoản kiểm thử và chờ biểu mẫu đăng nhập xuất hiện.
  async function logout() {
    await evaluate('document.querySelector(".topbar [data-action=logout]").click()');
    await wait_for('!!document.querySelector("#auth-form")');
  }
  await login('driver3');
  await evaluate("location.hash='assignments'");
  await wait_for('!!document.querySelector("[data-action=confirm_assignment]")');
  const id=await evaluate('document.querySelector("[data-action=confirm_assignment]").dataset.id');
  assert.match(await evaluate('document.querySelector("#page-content").innerText'),/Chờ tài xế xác nhận/);
  assert.equal(await evaluate('!!document.querySelector("[data-action=finish_assignment]")'),false);
  await screenshot('driver-awaiting-confirmation.png');
  const handled=new Promise((resolve,reject)=>{
    // Tiếp nhận sự kiện mở hộp thoại JavaScript và phản hồi xác nhận trong kiểm thử.
    const listener=async event=>{
      if(JSON.parse(event.data).method!=='Page.javascriptDialogOpening') return;
      socket.removeEventListener('message',listener);
      try { await command('Page.handleJavaScriptDialog',{accept:false});resolve(); } catch(error) {reject(error);}
    };
    socket.addEventListener('message',listener);
  });
  await evaluate('setTimeout(()=>document.querySelector("[data-action=confirm_assignment]").click(),0)');
  await handled;
  assert.equal(await evaluate(`state.data.assignments.find(row=>String(row.ma)===${JSON.stringify(id)}).trang_thai`),'CHO_XAC_NHAN');
  await command('Emulation.setDeviceMetricsOverride',{width:375,height:812,deviceScaleFactor:1,mobile:true});
  assert.equal(await evaluate('document.documentElement.scrollWidth>innerWidth'),false);
  await screenshot('driver-awaiting-confirmation-375.png');
  await logout();
  await login('quanly');
  await evaluate("location.hash='assignments'");
  await wait_for('document.querySelector("nav a.active")?.hash==="#assignments"');
  assert.equal(await evaluate('!!document.querySelector("[data-action=confirm_assignment]")'),false);
  assert.equal(await evaluate(`!!document.querySelector('[data-action="finish_assignment"][data-id="${id}"]')`),false);
  await logout();
  await login('driver2');
  assert.equal(await evaluate(`state.data.assignments.some(row=>String(row.ma)===${JSON.stringify(id)})`),false);
  assert.deepEqual(errors,[]);
  await logout();
  console.log('PASS: tài xế được giao thấy nút nhận chuyến; hủy xác nhận không thay đổi dữ liệu; quản lý không xác nhận thay; tài xế khác không thấy chuyến; desktop/mobile không tràn ngang.');
  await command('Browser.close');
} finally {
  socket?.close(); browser.kill();
}