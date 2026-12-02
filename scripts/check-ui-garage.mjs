import { browser_expression } from './browser-evaluate.mjs';
import { spawn } from 'node:child_process';
import { mkdir,writeFile } from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';

const base_url = process.env.FLEET_URL || 'http://127.0.0.1/vietfleet';
const chrome_path = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const output_path = path.resolve('tmp/garage-review');
await mkdir(output_path,{ recursive:true });
const browser = spawn(chrome_path,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check',`--user-data-dir=${path.join(output_path,'chrome-garage')}`,'--remote-debugging-port=9248','about:blank'],{ windowsHide:true,stdio:'ignore' });
// Tạm chờ trong kịch bản kiểm thử để đồng bộ với thao tác bất đồng bộ.
const sleep = milliseconds => new Promise(resolve => setTimeout(resolve,milliseconds));
let socket;
try {
  let targets;
  for (let attempt=0;attempt<50;attempt++) {
    try { targets = await (await fetch('http://127.0.0.1:9248/json')).json(); break; }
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
    if (JSON.parse(event.data).method==='Page.javascriptDialogOpening') command('Page.handleJavaScriptDialog',{accept:true}).catch(()=>{});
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
  // Điều hướng đến trang cần kiểm thử và chờ nội dung được hiển thị.
  async function navigate(page) {
    await evaluate(`location.hash=${JSON.stringify(page)}`);
    await wait_for(`state.page === ${JSON.stringify(page)}`);
  }
  // Đọc các số liệu thống kê gara đang hiển thị trên trang.
  const stats=()=>evaluate('Array.from(document.querySelectorAll(".garage-stats .stat-value"),node=>node.textContent.trim())');
  // Lấy danh sách tiêu đề khu vực trong trang để kiểm tra bố cục.
  const headings=()=>evaluate('Array.from(document.querySelectorAll("#page-content h2"),node=>node.textContent)');
  await login('garage');
  assert.equal(await evaluate('document.querySelector("h1").textContent'),'Tổng quan gara');
  assert.deepEqual(await evaluate('visible_pages().map(row=>row[0])'),['dashboard','profile','maintenance']);
  const original=await evaluate('state.data');
  assert.ok(original.current_garage?.ten);
  assert.equal(await evaluate('document.querySelector("#page-content").innerText.includes("Chi phí")'),false);
  if (!original.requests.length) {
    assert.deepEqual(await stats(),['0','0','0','0']);
    assert.equal(await evaluate('!!document.querySelector(".garage-empty")'),true);
  }
  await screenshot('garage-live-desktop.png');
  for(const page of ['expenses','assignments','vehicles','members','monitoring','system']) {
    await evaluate(`location.hash=${JSON.stringify(page)}`);
    await wait_for('state.page === "dashboard"');
  }
  await navigate('maintenance');
  assert.equal(await evaluate('document.querySelector("h1").textContent'),'Công việc bảo dưỡng');
  assert.equal((await headings()).includes('Lịch bảo dưỡng định kỳ'),false);
  assert.equal(await evaluate('!!document.querySelector("[data-action=form_request],[data-action=form_rule]")'),false);
  await screenshot('garage-maintenance-desktop.png');
  await navigate('dashboard');

  // In-memory HTTP responses exercise populated UI and button wiring without DB writes.
  // The PHP test executes the actual controller transitions in a rolled-back transaction.
  const garage_id=original.current_garage.ma;
  // Tạo dữ liệu yêu cầu bảo dưỡng cho các trạng thái giao diện gara cần kiểm tra.
  const record=(ma,status,order,extra={})=>({ma,ma_xe:ma,bien_so:'QA-GARA-'+String(ma).slice(-2),hang_muc:'Kiểm tra hệ thống phanh',mo_ta:'Kiểm tra an toàn <script>window.untrusted=true</script>',ma_gara:garage_id,gara:original.current_garage.ten,trang_thai:status,trang_thai_lenh:order,ma_lenh:order ? ma : null,trang_thai_lich_hen:'DA_XAC_NHAN',muc_do:'BINH_THUONG',bat_dau:'2026-11-25 10:00:00',ket_thuc:'2026-11-25 14:00:00',tiep_nhan_luc:order ? '2026-11-25 10:05:00' : null,hoan_thanh_luc:null,ban_giao_luc:null,ket_qua:null,...extra});
  const mock={...original,updated_at:'2026-11-25T12:00:00+07:00',requests:[
    record(99900001,'DA_DAT_LICH',null,{muc_do:'KHAN_CAP'}),
    record(99900002,'DANG_THUC_HIEN','DANG_THUC_HIEN',{ket_thuc:'2026-11-25 11:00:00'}),
    record(99900003,'DANG_THUC_HIEN','CHO_BAN_GIAO',{hoan_thanh_luc:'2026-11-25 11:30:00',ket_qua:'Đã thay má phanh, kiểm tra an toàn.'}),
    record(99900004,'HOAN_TAT','HOAN_TAT',{hoan_thanh_luc:'2026-11-20 11:00:00',ban_giao_luc:'2026-11-21 10:00:00',ket_qua:'Đã sửa xong và bàn giao.'}),
    record(99900005,'HOAN_TAT','HOAN_TAT',{ban_giao_luc:'2026-10-21 10:00:00'}),
    record(99900006,'DA_DAT_LICH',null,{bat_dau:'2026-11-26 10:00:00',ket_thuc:'2026-11-26 14:00:00'}),
    record(99900007,'DA_DAT_LICH',null,{ma_gara:999999,bien_so:'FOREIGN-GARAGE'}),
  ]};
  const transitions=[];
  const interception_errors=[];
  socket.addEventListener('message',event=>{
    const message=JSON.parse(event.data);
    if(message.method!=='Fetch.requestPaused') return;
    const {requestId,request}=message.params;
    (async()=>{
      const action=new URL(request.url).searchParams.get('action');
      let response;
      let status=200;
      if(action==='snapshot') response={ok:true,data:mock};
      else {
        const input=JSON.parse(request.postData || '{}');
        const row=mock.requests.find(r=>String(r.ma)===String(input.id));
        transitions.push(input);
        if(row && input.step==='receive' && row.trang_thai==='DA_DAT_LICH') {
          row.trang_thai='DANG_THUC_HIEN';row.trang_thai_lenh='DANG_THUC_HIEN';row.ma_lenh=row.ma;row.tiep_nhan_luc='2026-11-25 12:00:00';
          response={ok:true,data:{message:'Received'}};
        } else if(row && input.step==='complete' && row.trang_thai_lenh==='DANG_THUC_HIEN' && input.result) {
          row.trang_thai_lenh='CHO_BAN_GIAO';row.hoan_thanh_luc='2026-11-25 12:01:00';row.ket_qua=input.result;
          response={ok:true,data:{message:'Completed'}};
        } else {status=422;response={ok:false,message:'Unexpected test transition'};}
      }
      await command('Fetch.fulfillRequest',{requestId,responseCode:status,responseHeaders:[{name:'Content-Type',value:'application/json; charset=utf-8'}],body:Buffer.from(JSON.stringify(response)).toString('base64')});
    })().catch(error=>interception_errors.push(error.message));
  });
  await command('Fetch.enable',{patterns:[{urlPattern:'*api.php?action=snapshot',requestStage:'Request'},{urlPattern:'*api.php?action=transition',requestStage:'Request'}]});
  await evaluate(`document.querySelector('[data-action=refresh]').click()`);
  await wait_for('state.data.requests.some(row=>row.ma===99900001)');
  assert.deepEqual(await stats(),['2','1','1','1']);
  assert.equal(await evaluate('document.querySelector("#page-content").innerText.includes("FOREIGN-GARAGE")'),false);
  assert.equal(await evaluate('!!window.untrusted'),false);
  const work_headings=await headings();
  for(const title of ['Việc cần chú ý','Lịch hẹn chờ tiếp nhận','Công việc đang thực hiện','Xe chờ bàn giao','Đã bàn giao trong tháng']) assert.ok(work_headings.includes(title));
  assert.equal(await evaluate('!!document.querySelector("[data-action=approve],[data-action=form_booking],[data-action=form_handover],[data-action=form_assignment]")'),false);
  await screenshot('garage-populated-desktop.png');
  await evaluate(`Array.from(document.querySelectorAll('.garage-description summary')).find(node=>node.textContent==='Xem kết quả sửa chữa').click()`);
  await screenshot('garage-repair-result.png');
  for(const width of [390,768]) {
    await command('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:width===390});
    assert.equal(await evaluate('document.documentElement.scrollWidth > innerWidth'),false,`Page overflow ${width}`);
    await screenshot(`garage-${width}.png`);
  }
  await command('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
  await evaluate(`setTimeout(()=>document.querySelector('[data-action=receive][data-id="99900001"]').click(),0)`);
  await wait_for('state.data.requests.find(row=>row.ma===99900001).trang_thai_lenh === "DANG_THUC_HIEN"');
  assert.deepEqual(await stats(),['1','2','1','1']);
  await evaluate(`document.querySelector('[data-action=form_complete][data-id="99900001"]').click()`);
  await wait_for('modal.open');
  await evaluate(`modal.querySelector('[name=result]').value='Đã kiểm tra và thay phụ tùng từ Tổng quan gara.';document.querySelector('#modal-form').requestSubmit()`);
  await wait_for('!modal.open && state.data.requests.find(row=>row.ma===99900001).trang_thai_lenh === "CHO_BAN_GIAO"');
  assert.deepEqual(await stats(),['1','1','2','1']);
  assert.deepEqual(transitions.map(t=>t.step),['receive','complete']);
  await screenshot('garage-after-completion.png');
  await command('Fetch.disable');
  await evaluate(`document.querySelector('[data-action=refresh]').click()`);
  await wait_for('!state.data.requests.some(row=>row.ma===99900001)');
  await evaluate(`document.querySelector('[data-action=logout]').click()`);
  await wait_for('!!document.querySelector("#auth-form")');
  await login('quanly');
  assert.equal(await evaluate('document.querySelector("h1").textContent'),'Tổng quan đội xe');
  assert.equal(await evaluate('!!document.querySelector(".garage-stats")'),false);
  await navigate('maintenance');
  assert.ok((await headings()).includes('Lịch bảo dưỡng định kỳ'));
  assert.deepEqual(errors,[]);
  assert.deepEqual(interception_errors,[]);
  console.log('PASS Chrome: live garage identity/empty state; three role-specific menus; irrelevant sections/hash routes hidden; populated fixture stages and month count; receive/complete HTTP wiring; safe text; 1440/768/390 px; manager pages preserved. HTTP test fixtures stayed in memory.');
  await command('Browser.close');
} finally { socket?.close(); browser.kill(); }

