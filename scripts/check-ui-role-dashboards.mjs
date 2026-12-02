import { browser_expression } from './browser-evaluate.mjs';
import { spawn } from 'node:child_process';
import { mkdir,writeFile } from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';

const base_url = process.env.FLEET_URL || 'http://127.0.0.1/vietfleet';
const chrome_path = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const output_path = path.resolve('tmp/role-dashboard-review');
await mkdir(output_path,{ recursive:true });
const browser = spawn(chrome_path,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check',`--user-data-dir=${path.join(output_path,'chrome-role-dashboards')}`,'--remote-debugging-port=9250','about:blank'],{ windowsHide:true,stdio:'ignore' });
// Tạm chờ trong kịch bản kiểm thử để đồng bộ với thao tác bất đồng bộ.
const sleep = milliseconds => new Promise(resolve => setTimeout(resolve,milliseconds));
let socket;
try {
  let targets;
  for (let attempt=0;attempt<50;attempt++) {
    try { targets = await (await fetch('http://127.0.0.1:9250/json')).json(); break; }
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

  socket.addEventListener('message',event=>{
    if(JSON.parse(event.data).method==='Page.javascriptDialogOpening') command('Page.handleJavaScriptDialog',{accept:true}).catch(()=>{});
  });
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
  // Đăng xuất tài khoản kiểm thử và chờ biểu mẫu đăng nhập xuất hiện.
  async function logout() {
    await evaluate(`document.querySelector('[data-action=logout]').click()`);
    await wait_for('!!document.querySelector("#auth-form")');
  }
  // Kích hoạt nút làm mới dữ liệu trên giao diện đang kiểm thử.
  async function refresh() {await evaluate(`document.querySelector('[data-action=refresh]').click()`);}
  // Kiểm tra tràn ngang và chụp bằng chứng giao diện ở các kích thước màn hình nhỏ.
  async function mobile(prefix) {
    for(const width of [390,768]) {
      await command('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:width===390});
      assert.equal(await evaluate('document.documentElement.scrollWidth > innerWidth'),false,`${prefix} overflow ${width}`);
      await screenshot(`${prefix}-${width}.png`);
    }
    await command('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
  }
  // Gửi biểu mẫu đang mở và kiểm tra lỗi giao diện sau khi lưu.
  async function submit() {
    await evaluate(`document.querySelector('#modal-form').requestSubmit()`);
    await wait_for('!modal.open || !!modal.querySelector(".form-error").textContent');
    assert.equal(await evaluate('modal.open ? modal.querySelector(".form-error").textContent : ""'),'');
  }
  let mock=null;
  const operations=[];
  const intercept_errors=[];
  // Mock only business HTTP while testing populated states; no UI-test DB writes.
  socket.addEventListener('message',event=>{
    const message=JSON.parse(event.data);
    if(message.method!=='Fetch.requestPaused') return;
    (async()=>{
      const {requestId,request}=message.params;
      const action=new URL(request.url).searchParams.get('action');
      if(!mock || ['session','login','logout'].includes(action)) {await command('Fetch.continueRequest',{requestId});return;}
      let response;
      if(action==='snapshot') response={ok:true,data:mock};
      else {
        const input=JSON.parse(request.postData || '{}');operations.push({action,input});
        if(action==='confirm_assignment') {const trip=mock.assignments.find(row=>String(row.ma)===String(input.id));trip.trang_thai='DA_XAC_NHAN';trip.xac_nhan_luc=mock.updated_at;}
        else if(action==='create_request') {
          const row={ma:9910100,ma_xe:Number(input.vehicle_id),bien_so:'QA-DRIVER-A',ma_nguoi_tao:mock.current_user.ma,hang_muc:'QA request',mo_ta:input.description,trang_thai:'CHO_DUYET',tao_luc:mock.updated_at,muc_do:'BINH_THUONG'};
          mock.my_requests.unshift(row);mock.requests.unshift(row);
        } else if(action==='reconcile') mock.expenses.find(row=>String(row.ma)===String(input.id)).doi_soat=1;
        else if(action!=='record_fuel') throw new Error('Unexpected business operation: '+action);
        response={ok:true,data:{message:'Test operation complete'}};
      }
      await command('Fetch.fulfillRequest',{requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'application/json; charset=utf-8'}],body:Buffer.from(JSON.stringify(response)).toString('base64')});
    })().catch(error=>intercept_errors.push(error.message));
  });
  await command('Fetch.enable',{patterns:[{urlPattern:'*api.php?action=*',requestStage:'Request'}]});
  await login('driver2');
  assert.equal(await evaluate('document.querySelector("h1").textContent'),'Tổng quan tài xế');
  assert.equal(await evaluate('document.querySelector("#page-content").innerText.includes("Chi phí tháng này")'),false);
  await screenshot('driver-live.png');
  const driver=await evaluate('state.data');
  const owner=driver.current_user.ma,driver_id=driver.my_driver.ma;
  const now=Date.parse(driver.updated_at);
  // Định dạng mốc thời gian kiểm thử tương thích với dữ liệu ngày giờ hệ thống.
  const dbtime=offset=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).format(new Date(now+offset));
  // Tạo dữ liệu phân công trong bộ dữ liệu kiểm thử giao diện tài xế.
  const trip=(ma,car,status,start,end,extra={})=>({ma,ma_xe:car,ma_tai_xe:driver_id,bien_so:car===9910001 ? 'QA-DRIVER-A':'QA-DRIVER-B',ca_chuyen:'QA personal trip',trang_thai:status,bat_dau:dbtime(start),ket_thuc:dbtime(end),...extra});
  mock={...driver,vehicles:[{ma:9910001,bien_so:'QA-DRIVER-A',trang_thai:'SAN_SANG',odo_hien_tai:100,so_km_tich_luy:100},{ma:9910002,bien_so:'QA-DRIVER-B',trang_thai:'SAN_SANG',odo_hien_tai:200,so_km_tich_luy:200}],assignments:[trip(9910001,9910001,'CHO_XAC_NHAN',-3600000,3600000),trip(9910002,9910002,'CHO_XAC_NHAN',86400000,90000000),trip(9910003,9910001,'CHO_XAC_NHAN',-7200000,-3600000),trip(9910004,9910002,'DA_XAC_NHAN',-3600000,3600000,{ma_tai_xe:driver_id+100})],schedules:[],inspections:[],my_requests:[{ma:9910090,ma_nguoi_tao:owner,bien_so:'QA-DRIVER-A',hang_muc:'Own request',mo_ta:'OWN REQUEST',trang_thai:'CHO_DUYET',tao_luc:dbtime(-1000)},{ma:9910091,ma_nguoi_tao:owner+100,bien_so:'QA-DRIVER-A',hang_muc:'Other request',mo_ta:'FOREIGN AUTHOR REQUEST',trang_thai:'CHO_DUYET',tao_luc:dbtime(-1000)}],requests:[]};
  await refresh();await wait_for('state.data.assignments.some(row=>row.ma===9910001)');
  assert.equal(await evaluate('document.querySelectorAll(".driver-quick-actions button:disabled").length'),4);
  assert.equal(await evaluate('document.querySelector("#page-content").innerText.includes("FOREIGN AUTHOR REQUEST")'),false);
  assert.equal(await evaluate(`!!document.querySelector('[data-action=confirm_assignment][data-id="9910003"]')`),false);
  await evaluate(`setTimeout(()=>document.querySelector('[data-action=confirm_assignment][data-id="9910001"]').click(),0)`);
  await wait_for('document.querySelectorAll(".driver-quick-actions button:disabled").length === 0');
  await screenshot('driver-ready-desktop.png');await mobile('driver-ready');
  await evaluate(`document.querySelector('.driver-quick-actions [data-action=form_mileage]').click()`);
  await wait_for('modal.open');
  assert.equal(await evaluate(`modal.querySelector('[name=start_odo]').readOnly`),true);
  assert.equal(await evaluate(`modal.querySelector('[name=vehicle_id]').value`),'9910001');
  assert.equal(await evaluate(`modal.querySelector('[name=assignment_id]').value`),'9910001');
  await evaluate('modal.close()');
  await evaluate(`document.querySelector('.driver-quick-actions [data-action=form_fuel]').click()`);await wait_for('modal.open');
  assert.equal(await evaluate(`modal.querySelectorAll('[name=vehicle_id] option[value]:not([value=""])').length`),1);
  await evaluate(`modal.querySelector('[name=vehicle_id]').value='9910001';modal.querySelector('[name=litres]').value='10';modal.querySelector('[name=amount]').value='200000';modal.querySelector('[name=reference]').value='QA-IN-MEMORY';`);
  await submit();
  await evaluate(`document.querySelector('.driver-quick-actions [data-action=form_request]').click()`);await wait_for('modal.open');
  const item=driver.items.find(row=>row.ten!=='Khác').ma;
  await evaluate(`modal.querySelector('[name=vehicle_id]').value='9910001';modal.querySelector('[name=item_id]').value='${item}';modal.querySelector('[name=description]').value='New own dashboard request'`);
  await submit();await wait_for('state.data.my_requests.some(row=>row.ma===9910100)');
  assert.ok(operations.some(row=>row.action==='record_fuel' && row.input.vehicle_id==='9910001'));
  assert.ok(operations.some(row=>row.action==='create_request'));
  mock={...mock,assignments:[],my_requests:[],requests:[]};
  await refresh();await wait_for('state.data.assignments.length === 0');
  assert.equal(await evaluate('document.querySelectorAll(".driver-quick-actions button:disabled").length'),4);
  await screenshot('driver-unassigned.png');
  mock=null;await logout();

  await login('accountant');
  assert.equal(await evaluate('document.querySelector("h1").textContent'),'Tổng quan kế toán');
  await screenshot('accountant-live.png');
  const accountant=await evaluate('state.data');
  const month=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit'}).format(new Date(accountant.updated_at));
  // Tạo dữ liệu khoản chi để kiểm tra tổng hợp và hiển thị kế toán.
  const expense=(ma,day,amount,status,car=9920001)=>({ma,ma_xe:car,bien_so:car===9920001?'QA-FIN-A':'QA-FIN-B',ma_loai:accountant.expense_types[0].ma,loai:accountant.expense_types[0].ten,phat_sinh_luc:`${month}-${day} 10:00:00`,so_tien:String(amount),doi_soat:status,ma_nguon:'QA-IN-MEMORY-'+ma});
  mock={...accountant,vehicles:[{ma:9920001,bien_so:'QA-FIN-A'},{ma:9920002,bien_so:'QA-FIN-B'}],mileage:[],expenses:[expense(9920001,'02',1000,1),expense(9920002,'03',2000,0),expense(9920003,'05',3000,0,9920002)]};
  await refresh();await wait_for('state.data.expenses.some(row=>row.ma===9920001)');
  // Đọc các giá trị thống kê trên giao diện để so sánh với kết quả mong đợi.
  const totals=()=>evaluate(`Array.from(document.querySelectorAll('.accountant-stats .stat-value'),node=>node.textContent.replace(/[^0-9]/g,''))`);
  assert.deepEqual(await totals(),['6000','1000','5000','2']);
  assert.equal(await evaluate('!!document.querySelector("[data-action=form_assignment],[data-action=form_request],[data-action=form_mileage]")'),false);
  await screenshot('accountant-ready-desktop.png');await mobile('accountant-ready');
  await evaluate(`document.querySelector('[data-action=form_expense]').click()`);await wait_for('modal.open');
  await evaluate('modal.close()');
  await evaluate(`setTimeout(()=>document.querySelector('[data-action=reconcile][data-id="9920002"]').click(),0)`);
  await wait_for('state.data.expenses.find(row=>row.ma===9920002).doi_soat === 1');
  assert.deepEqual(await totals(),['6000','3000','3000','1']);
  // Capture CSV in memory; suppress the anchor download for this test only.
  await evaluate(`window.savedCreate=URL.createObjectURL;URL.createObjectURL=blob=>{window.exportBlob=blob;return savedCreate(blob)};window.savedClick=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(this.download){window.exportFilename=this.download;return;}return savedClick.call(this)};document.querySelector('[data-action=export_csv]').click()`);
  await wait_for('!!window.exportBlob');
  const csv=await evaluate('window.exportBlob.text()');
  assert.ok(csv.includes('"QA-FIN-A","3000"'));assert.equal(csv.includes('"QA-FIN-B","3000"'),false);
  await evaluate('URL.createObjectURL=savedCreate;HTMLAnchorElement.prototype.click=savedClick');
  await evaluate(`document.querySelector('#report-from').value='${month}-04';document.querySelector('#report-from').dispatchEvent(new Event('change',{bubbles:true}))`);
  await evaluate(`document.querySelector('#report-to').value='${month}-05';document.querySelector('#report-to').dispatchEvent(new Event('change',{bubbles:true}))`);
  assert.deepEqual(await totals(),['3000','0','3000','1']);
  await evaluate(`document.querySelector('#report-to').value='${month}-02';document.querySelector('#report-to').dispatchEvent(new Event('change',{bubbles:true}))`);
  assert.equal(await evaluate('!!document.querySelector("#page-content [role=alert]")'),true);
  assert.equal(await evaluate('document.querySelector("[data-action=export_csv]").disabled'),true);
  await evaluate(`document.querySelector('#report-to').value='${month}-05';document.querySelector('#report-to').dispatchEvent(new Event('change',{bubbles:true}));location.hash='expenses'`);
  await wait_for('state.page === "expenses"');
  assert.equal(await evaluate('document.querySelector("#report-from").value'),month+'-04');
  assert.equal(await evaluate('document.querySelector("#report-to").value'),month+'-05');
  mock=null;await logout();
  await command('Fetch.disable');
  for(const user of ['admin','dispatcher']) {await login(user);assert.equal(await evaluate('document.querySelector("h1").textContent'),user==='admin' ? 'Tổng quan hệ thống' : 'Tổng quan đội xe');await logout();}
  await login('garage');assert.equal(await evaluate('document.querySelector("h1").textContent'),'Tổng quan gara');await logout();
  assert.deepEqual(errors,[]);assert.deepEqual(intercept_errors,[]);
  console.log('PASS Chrome: real role-specific pages; populated and unassigned driver states; confirm and quick-action wiring; own-request filtering; accounting totals, reconciliation, dates, CSV and report period; desktop/mobile; admin/dispatcher/garage preserved. Business fixtures and CSV stayed in memory.');
  await command('Browser.close');
} finally {socket?.close();browser.kill();}

