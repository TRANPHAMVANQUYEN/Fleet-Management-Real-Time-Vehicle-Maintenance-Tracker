import { browser_expression } from './browser-evaluate.mjs';
import { spawn } from 'node:child_process';
import { mkdir,writeFile } from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';

const base_url = process.env.FLEET_URL || 'http://127.0.0.1/vietfleet';
const chrome_path = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const output_path = path.resolve('tmp/admin-boundary-review');
await mkdir(output_path,{ recursive:true });
const browser = spawn(chrome_path,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check',`--user-data-dir=${path.join(output_path,'chrome-admin-boundary')}`,'--remote-debugging-port=9252','about:blank'],{ windowsHide:true,stdio:'ignore' });
// Tạm chờ trong kịch bản kiểm thử để đồng bộ với thao tác bất đồng bộ.
const sleep = milliseconds => new Promise(resolve => setTimeout(resolve,milliseconds));
let socket;
try {
  let targets;
  for (let attempt=0;attempt<50;attempt++) {
    try { targets = await (await fetch('http://127.0.0.1:9252/json')).json(); break; }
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

  await command('Runtime.enable');await command('Page.enable');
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
  // Điều hướng đến trang cần kiểm thử và chờ nội dung được hiển thị.
  async function navigate(page) {await evaluate(`location.hash=${JSON.stringify(page)}`);await wait_for(`state.page === ${JSON.stringify(page)}`);}
  // Gửi biểu mẫu đang mở và kiểm tra lỗi giao diện sau khi lưu.
  async function submit() {await evaluate(`document.querySelector('#modal-form').requestSubmit()`);await wait_for('!modal.open || !!modal.querySelector(".form-error").textContent');assert.equal(await evaluate('modal.open ? modal.querySelector(".form-error").textContent : ""'),'');}
  // Đọc các giá trị thống kê trên giao diện để so sánh với kết quả mong đợi.
  const totals=()=>evaluate('Array.from(document.querySelectorAll(".admin-stats .stat-value"),node=>node.textContent.trim())');
  await login('admin');
  assert.equal(await evaluate('document.querySelector("h1").textContent'),'Tổng quan hệ thống');
  assert.deepEqual(await evaluate('visible_pages().map(row=>row[0])'),['dashboard','system','system_roles','system_settings','system_audit','profile']);
  const original=await evaluate('state.data');
  for(const key of ['vehicles','assignments','requests','expenses','fuel','mileage','members','monitoring','schedules']) assert.equal(original[key],undefined,key);
  for(const action of ['form_vehicle','form_assignment','form_expense','form_request','form_mileage']) assert.equal(await evaluate(`!!document.querySelector('[data-action=${action}]')`),false,action);
  await screenshot('admin-live-desktop.png');
  for(const page of ['system','system_roles','system_settings','system_audit','profile']) {await navigate(page);assert.equal(await evaluate('document.documentElement.scrollWidth > innerWidth'),false);}
  for(const page of ['vehicles','drivers','members','assignments','mileage','fuel','expenses','maintenance','monitoring']) {await evaluate(`location.hash=${JSON.stringify(page)}`);await wait_for('state.page === "dashboard"');}
  const role=Object.fromEntries(original.roles.map(r=>[r.ky_hieu,r.ma]));
  // Tạo dữ liệu tài khoản trong bộ dữ liệu kiểm thử của kịch bản.
  const account=(ma,status,ids,name,extra={})=>({ma,trang_thai:status,role_ids:ids,ten_dang_nhap:name,ho_ten:name,thu_dien_tu:name+'@test.local',tao_luc:'2026-11-01 10:00:00',...extra});
  const mock={...original,accounts:[original.accounts.find(a=>a.ma===original.current_user.ma),account(9991001,'CHO_DUYET',null,'QA_pending'),account(9991002,'HOAT_DONG',null,'QA_missing_role'),account(9991003,'HOAT_DONG',String(role.TAI_XE),'QA_unlinked_driver'),account(9991004,'HOAT_DONG',String(role.GARA),'QA_unlinked_garage'),account(9991005,'KHOA',String(role.TAI_XE),'QA_locked'),account(9991006,'DA_XOA',String(role.QUAN_TRI),'QA_deleted'),account(9991007,'HOAT_DONG',[role.KE_TOAN,role.DIEU_PHOI].join(','),'QA_multi')],account_drivers:[{ma:9992001,ma_tai_khoan:null,ho_ten:'QA available driver'}]};
  const failures=[];
  let changed=0;
  socket.addEventListener('message',event=>{
    const message=JSON.parse(event.data);if(message.method!=='Fetch.requestPaused') return;
    (async()=>{
      const {requestId,request}=message.params;const action=new URL(request.url).searchParams.get('action');let response;
      if(action==='snapshot') response={ok:true,data:mock};
      else if(action==='system_audit') response={ok:true,data:{rows:mock.audit.slice(0,50),total:mock.audit.length,page:1}};
      else if(action==='save_system_account') {
        const input=JSON.parse(request.postData);const a=mock.accounts.find(row=>String(row.ma)===String(input.id));
        assert.ok(a);a.ho_ten=input.name;a.thu_dien_tu=input.email;a.trang_thai=input.status;a.role_ids=input.role_ids.join(',');a.ma_gara=input.garage_id || null;
        if(input.driver_id){a.ma_tai_xe=Number(input.driver_id);mock.account_drivers.find(d=>String(d.ma)===String(input.driver_id)).ma_tai_khoan=a.ma;}
        changed++;response={ok:true,data:{message:'Saved in memory'}};
      } else if(action==='save_system_setting') {
        const input=JSON.parse(request.postData);const setting=mock.settings.find(row=>row.khoa===input.key);setting.gia_tri=String(input.value);setting.nguoi_sua=mock.current_user.ho_ten;changed++;response={ok:true,data:{message:'Saved in memory'}};
      } else throw new Error('Unexpected intercepted request '+action);
      await command('Fetch.fulfillRequest',{requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'application/json; charset=utf-8'}],body:Buffer.from(JSON.stringify(response)).toString('base64')});
    })().catch(e=>failures.push(e.message));
  });
  await command('Fetch.enable',{patterns:['snapshot','system_audit','save_system_account','save_system_setting'].map(action=>({urlPattern:'*api.php?action='+action,requestStage:'Request'}))});
  await evaluate(`document.querySelector('[data-action=refresh]').click()`);await wait_for('state.data.accounts.some(a=>a.ma===9991001)');
  assert.deepEqual(await totals(),['7','5','1','1']);
  assert.equal(await evaluate('admin_overview(state.data).issues.length'),3);
  assert.equal(await evaluate('document.querySelector("#page-content").innerText.includes("QA_deleted")'),false);
  await screenshot('admin-tasks-desktop.png');
  for(const width of [390,768]) {await command('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:width===390});assert.equal(await evaluate('document.documentElement.scrollWidth > innerWidth'),false);await screenshot(`admin-tasks-${width}.png`);}
  await command('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
  await evaluate(`document.querySelector('[data-action=form_system_account][data-id="9991001"]').click()`);await wait_for('modal.open');
  await evaluate(`modal.querySelector('[name=role_${role.DIEU_PHOI}]').click()`);await submit();await wait_for('state.data.accounts.find(a=>a.ma===9991001).trang_thai === "HOAT_DONG"');
  assert.deepEqual(await totals(),['7','6','0','1']);
  await evaluate(`document.querySelector('[data-action=form_system_account][data-id="9991003"]').click()`);await wait_for('modal.open');
  await evaluate(`modal.querySelector('[name=driver_id]').value='9992001'`);await submit();await wait_for('admin_overview(state.data).issues.length === 2');
  await evaluate(`document.querySelector('[data-action=form_system_account][data-id="9991004"]').click()`);await wait_for('modal.open');
  await evaluate(`modal.querySelector('[name=garage_id]').value='${original.garages[0].ma}'`);await submit();await wait_for('admin_overview(state.data).issues.length === 1');
  await evaluate(`document.querySelector('[data-action=form_system_account][data-id="9991002"]').click()`);await wait_for('modal.open');
  await evaluate(`modal.querySelector('[name=role_${role.KE_TOAN}]').click()`);await submit();await wait_for('admin_overview(state.data).issues.length === 0');
  await evaluate(`document.querySelector('[data-action=form_system_setting][data-id=mat_ket_noi_giay]').click()`);await wait_for('modal.open');
  await evaluate(`modal.querySelector('[name=value]').value='180'`);await submit();await wait_for('state.data.settings.find(s=>s.khoa === "mat_ket_noi_giay").gia_tri === "180"');
  assert.equal(changed,5);await screenshot('admin-tasks-resolved.png');
  await navigate('system');
  assert.equal(await evaluate('document.querySelector("#system-accounts").innerText.includes("QA_deleted")'),false);
  await evaluate(`document.querySelector('#system-status').value='DA_XOA';document.querySelector('#system-status').dispatchEvent(new Event('change',{bubbles:true}))`);
  assert.equal(await evaluate('document.querySelectorAll("#system-accounts tbody tr").length'),1);
  await screenshot('admin-deleted-trace.png');
  await command('Fetch.disable');await evaluate(`document.querySelector('[data-action=logout]').click()`);await wait_for('!!document.querySelector("#auth-form")');
  await login('quanly');assert.equal(await evaluate('document.querySelector("h1").textContent'),'Tổng quan đội xe');assert.equal(await evaluate(`!!document.querySelector('nav a[href="#system"]')`),false);
  assert.deepEqual(errors,[]);assert.deepEqual(failures,[]);
  console.log('PASS Chrome: six admin-only menus; operating routes/data/buttons excluded; real overview; pending approvals and missing role/profile links; deleted trace; configuration edit; 1440/768/390 px; manager remains operational. Task fixtures stayed in memory.');
  await command('Browser.close');
} finally {socket?.close();browser.kill();}

