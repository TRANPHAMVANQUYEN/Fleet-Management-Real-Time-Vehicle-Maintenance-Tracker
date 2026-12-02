import { browser_expression } from './browser-evaluate.mjs';
import { spawn, spawnSync } from 'node:child_process';
import { mkdir,writeFile } from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';

const base_url = process.env.FLEET_URL || 'http://127.0.0.1:8000';
const chrome_path = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const output_path = path.resolve('tmp/mileage-review');
await mkdir(output_path,{ recursive:true });
const browser = spawn(chrome_path,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check',`--user-data-dir=${path.join(output_path,'chrome-mileage')}`,'--remote-debugging-port=9238','about:blank'],{ windowsHide:true,stdio:'ignore' });
// Tạm chờ trong kịch bản kiểm thử để đồng bộ với thao tác bất đồng bộ.
const sleep = milliseconds => new Promise(resolve => setTimeout(resolve,milliseconds));
let socket;
try {
  let targets;
  for (let attempt=0;attempt<50;attempt++) {
    try { targets = await (await fetch('http://127.0.0.1:9238/json')).json(); break; }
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
    await evaluate("location.hash='mileage'");
    await wait_for('document.querySelector("nav a.active")?.hash==="#mileage"');
  }
  // Đăng xuất tài khoản kiểm thử và chờ biểu mẫu đăng nhập xuất hiện.
  async function logout() {
    await evaluate('document.querySelector(".topbar [data-action=logout]").click()');
    await wait_for('!!document.querySelector("#auth-form")');
  }
  await login('quanly');
  const count=await evaluate('state.data.vehicles.length');
  assert.ok(count>=8);
  assert.equal(await evaluate('document.querySelectorAll("#page-content table:first-of-type tbody tr").length')>=count,true);
  await evaluate('state.data.vehicles[0].odo_hien_tai=-999; document.querySelector("[data-action=form_mileage]").click()');
  await wait_for('modal.open && !!document.querySelector("#field-assignment_id")');
  assert.equal(await evaluate('document.querySelector("#field-start_odo").readOnly'),true);
  assert.equal(await evaluate('document.querySelector("#field-vehicle_id").options.length'),count+1);
  assert.equal(await evaluate('Number(document.querySelector("#field-start_odo").value)===Number(state.data.vehicles[0].odo_hien_tai)'),true);
  assert.equal(await evaluate('document.querySelector("#field-assignment_id").required'),false);
  const positions=await evaluate('["start_odo","end_odo","assignment_id"].map(name=>{const r=document.querySelector("#field-"+name).getBoundingClientRect();return {x:r.x,y:r.y}})');
  assert.ok(positions[2].x>positions[1].x);
  assert.equal(positions[2].y,positions[1].y);
  await evaluate('const select=document.querySelector("#field-vehicle_id"); select.value=state.data.vehicles[1].ma; select.dispatchEvent(new Event("change"));');
  assert.equal(await evaluate('Number(document.querySelector("#field-start_odo").value)===Number(state.data.vehicles[1].odo_hien_tai)'),true);
  await screenshot('mileage-manager-form.png');
  await command('Emulation.setDeviceMetricsOverride',{width:375,height:812,deviceScaleFactor:1,mobile:true});
  assert.equal(await evaluate('modal.scrollWidth>modal.clientWidth'),false);
  await screenshot('mileage-manager-form-375.png');
  await evaluate('modal.close()');
  await logout();
  await login('driver3');
  assert.ok(await evaluate('state.data.vehicles.length')<count);
  await screenshot('mileage-driver.png');
  const canRecord=await evaluate('state.data.assignments.some(row=>["DA_XAC_NHAN","DANG_THUC_HIEN"].includes(row.trang_thai) && new Date(row.bat_dau.replace(" ","T"))<=new Date() && new Date(row.ket_thuc.replace(" ","T"))>=new Date())');
  await evaluate('document.querySelector("[data-action=form_mileage]").click()');
  await wait_for('modal.open && !!document.querySelector("#field-assignment_id")');
  assert.equal(await evaluate('document.querySelector("#field-start_odo").readOnly'),true);
  assert.equal(await evaluate('document.querySelector("#field-assignment_id").required'),true);
  if(!canRecord) assert.equal(await evaluate('modal.querySelector("[type=submit]").disabled'),true);
  await screenshot('mileage-driver-form-375.png');
  await evaluate('modal.close()');
  await logout();
  assert.deepEqual(errors,[]);
  console.log('PASS: quản trị xem/chọn toàn xe, km đầu mới nhất và chỉ đọc, đổi xe cập nhật công tơ, chọn chuyến đúng vị trí; tài xế chỉ xem xe được giao và không ghi khi chưa có chuyến hợp lệ; desktop/mobile. Không ghi thay dữ liệu thực tế.');
  await command('Browser.close');
} finally { socket?.close(); browser.kill(); }