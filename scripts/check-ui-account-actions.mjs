import { browser_expression } from './browser-evaluate.mjs';
import { spawn, spawnSync } from 'node:child_process';
import { mkdir,writeFile } from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';

const base_url = process.env.FLEET_URL || 'http://127.0.0.1:8000';
const chrome_path = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const output_path = path.resolve('.qa');
await mkdir(output_path,{ recursive:true });
const browser = spawn(chrome_path,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check',`--user-data-dir=${path.join(output_path,'chrome-account-actions')}`,'--remote-debugging-port=9232','about:blank'],{ windowsHide:true,stdio:'ignore' });
// Tạm chờ trong kịch bản kiểm thử để đồng bộ với thao tác bất đồng bộ.
const sleep = milliseconds => new Promise(resolve => setTimeout(resolve,milliseconds));
let socket;
try {
  let targets;
  for (let attempt=0;attempt<50;attempt++) {
    try { targets = await (await fetch('http://127.0.0.1:9232/json')).json(); break; }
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
  const php=process.env.FLEET_PHP || 'C:\\xampp\\php\\php.exe';
  // Gọi công cụ PHP để tạo hoặc dọn dữ liệu phục vụ kịch bản kiểm thử.
  function fixture(action) {
    const result=spawnSync(php,['scripts/account-test-fixture.php',action],{encoding:'utf8',windowsHide:true});
    if(result.status!==0) throw new Error(result.stderr || result.stdout);
    return result.stdout;
  }
  const [test] = JSON.parse(fixture('create'));
  try {
    await command('Network.enable');
  await command('Network.setCacheDisabled',{cacheDisabled:true});
  await command('Network.clearBrowserCookies');
  await command('Page.navigate',{url:`${base_url}/fontend/`});
    await wait_for('!!document.querySelector("#auth-form")');
    await evaluate(`document.querySelector('[name=username]').value='quanly'; document.querySelector('[name=password]').value='Fleet@123'; document.querySelector('#auth-form').requestSubmit();`);
    await wait_for('!!document.querySelector(".shell")');
    await evaluate(`location.hash='drivers'`);
    await wait_for('!!document.querySelector("[data-action=detail_driver]")');
    await evaluate(`document.querySelector('[data-action="detail_driver"][data-id="${test.driver_id}"]').click()`);
    // Thực hiện thao tác kiểm thử và xử lý hộp thoại xác nhận theo lựa chọn yêu cầu.
    async function respond(action,accept) {
      const handled=new Promise((resolve,reject)=>{
        // Tiếp nhận sự kiện mở hộp thoại JavaScript và phản hồi xác nhận trong kiểm thử.
        const listener=async event=>{
          if(JSON.parse(event.data).method!=='Page.javascriptDialogOpening') return;
          socket.removeEventListener('message',listener);
          try {await command('Page.handleJavaScriptDialog',{accept});resolve();} catch(error){reject(error);}
        };
        socket.addEventListener('message',listener);
      });
      await evaluate(`setTimeout(()=>document.querySelector('[data-action="${action}"]').click(),0)`);
      await handled;
    }
    await respond('lock_driver_account',false);
    assert.equal(await evaluate('!!modal.querySelector("[data-action=lock_driver_account]")'),true);
    await respond('lock_driver_account',true);
    await wait_for('!!modal.querySelector("[data-action=unlock_driver_account]")');
    assert.match(await evaluate('modal.innerText'),/Đã khóa/);
    await screenshot('review-account-locked.png');
    await respond('unlock_driver_account',true);
    await wait_for('!!modal.querySelector("[data-action=lock_driver_account]") && !modal.querySelector("[data-action=lock_driver_account]").disabled');
    await respond('delete_driver_account',false);
    assert.equal(await evaluate('modal.querySelector("[data-action=delete_driver_account]").disabled'),false);
    await respond('delete_driver_account',true);
    await wait_for('!!modal.querySelector(".account-note") && modal.querySelector("[data-action=delete_driver_account]").disabled');
    assert.match(await evaluate('modal.innerText'),/Đã xóa tài khoản/);
    await screenshot('review-account-deleted.png');
    assert.deepEqual(errors,[]);
    console.log('PASS: click khóa/mở khóa/xóa thật từ hồ sơ tài xế kiểm thử, hủy xác nhận không đổi dữ liệu, cập nhật nhãn và trạng thái nút đúng.');
  } finally { fixture('cleanup'); }
  await command('Browser.close');
} finally {
  socket?.close();
  browser.kill();
}
