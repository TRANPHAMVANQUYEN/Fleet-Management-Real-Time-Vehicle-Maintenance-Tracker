import { browser_expression } from './browser-evaluate.mjs';
import { spawn } from 'node:child_process';
import { mkdir,writeFile } from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';

const base_url = process.env.FLEET_URL || 'http://127.0.0.1/vietfleet';
const chrome_path = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const output_path = path.resolve('tmp/pending-assignment-review');
await mkdir(output_path,{ recursive:true });
const browser = spawn(chrome_path,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check',`--user-data-dir=${path.join(output_path,'chrome-pending-assignments')}`,'--remote-debugging-port=9254','about:blank'],{ windowsHide:true,stdio:'ignore' });
// Tạm chờ trong kịch bản kiểm thử để đồng bộ với thao tác bất đồng bộ.
const sleep = milliseconds => new Promise(resolve => setTimeout(resolve,milliseconds));
let socket;
try {
  let targets;
  for (let attempt=0;attempt<50;attempt++) {
    try { targets = await (await fetch('http://127.0.0.1:9254/json')).json(); break; }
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

  let accept=true, dialogs=0;
  socket.addEventListener('message',event=>{if(JSON.parse(event.data).method==='Page.javascriptDialogOpening'){dialogs++;command('Page.handleJavaScriptDialog',{accept}).catch(()=>{});}});
  await command('Runtime.enable');await command('Page.enable');
  await command('Network.enable');await command('Network.setCacheDisabled',{cacheDisabled:true});
  await command('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
  await command('Network.enable');
  await command('Network.setCacheDisabled',{cacheDisabled:true});
  await command('Network.clearBrowserCookies');
  await command('Page.navigate',{url:`${base_url}/fontend/`});await wait_for('!!document.querySelector("#auth-form")');
  // Đăng nhập tài khoản dùng cho kịch bản kiểm thử và chờ giao diện sẵn sàng.
  async function login(name){await evaluate(`document.querySelector('[name=username]').value=${JSON.stringify(name)};document.querySelector('[name=password]').value='Fleet@123';document.querySelector('#auth-form').requestSubmit()`);await wait_for('!!document.querySelector(".shell")');}
  await login('dispatcher');await evaluate(`location.hash='assignments'`);await wait_for('state.page === "assignments"');
  assert.deepEqual(errors,[]);
  assert.equal(await evaluate(`!!document.querySelector('[data-action=refresh]')`),true,await evaluate('document.querySelector("#page-content").innerText'));
  const original=await evaluate('state.data');const now=Date.parse(original.updated_at);
  // Tạo mốc thời gian kiểm thử theo độ lệch và múi giờ Việt Nam.
  const stamp=offset=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).format(new Date(now+offset));
  // Tạo bản ghi đầu vào cho các trường hợp kiểm thử của kịch bản.
  const row=(ma,status,extra={})=>({ma,ma_xe:9994001,ma_tai_xe:9995001,bien_so:'QA-PENDING-A',ho_ten:'QA Driver A',ca_chuyen:'QA original trip',bat_dau:stamp(3600000)+'.000000',ket_thuc:stamp(7200000)+'.000000',trang_thai:status,xac_nhan_luc:null,revision:'a'.repeat(64),...extra});
  const mock={...original,vehicles:[...original.vehicles,{ma:9994001,bien_so:'QA-PENDING-A',trang_thai:'SAN_SANG'},{ma:9994002,bien_so:'QA-PENDING-B',trang_thai:'SAN_SANG'}],drivers:[...original.drivers,...[1,2].map(i=>({ma:9995000+i,ho_ten:'QA Driver '+(i===1?'A':'B'),hoat_dong:1,ma_tai_khoan:9996000+i,trang_thai_tai_khoan:'HOAT_DONG',vai_tro_tai_khoan:'TAI_XE'}))],assignments:[row(9993001,'CHO_XAC_NHAN'),row(9993002,'DA_XAC_NHAN',{xac_nhan_luc:stamp(0)}),row(9993003,'DANG_THUC_HIEN',{xac_nhan_luc:stamp(0)}),row(9993004,'HOAN_TAT',{xac_nhan_luc:stamp(0)}),row(9993005,'DA_HUY',{ly_do_huy:'QA cancelled'}),row(9993006,'CHO_XAC_NHAN',{bat_dau:stamp(-7200000)+'.000000',ket_thuc:stamp(-3600000)+'.000000'}),row(9993007,'CHO_XAC_NHAN',{xac_nhan_luc:stamp(0)})]};
  const calls=[];const failures=[];
  socket.addEventListener('message',event=>{
    const message=JSON.parse(event.data);if(message.method!=='Fetch.requestPaused')return;
    (async()=>{
      const {requestId,request}=message.params;const action=new URL(request.url).searchParams.get('action');let response;let code=200;
      if(action==='snapshot')response={ok:true,data:mock};
      else {
        const input=JSON.parse(request.postData);calls.push({action,input});const trip=mock.assignments.find(r=>String(r.ma)===String(input.id));
        if(!trip || trip.trang_thai!=='CHO_XAC_NHAN' || trip.xac_nhan_luc || trip.revision!==input.revision){code=409;response={ok:false,message:'Phân công đã thay đổi hoặc tài xế đã nhận chuyến. Vui lòng tải lại dữ liệu.'};}
        else if(action==='update_assignment'){
          Object.assign(trip,{ma_xe:Number(input.vehicle_id),ma_tai_xe:Number(input.driver_id),ca_chuyen:input.route,bat_dau:input.start.replace('T',' ')+'.000000',ket_thuc:input.end.replace('T',' ')+'.000000',bien_so:'QA-PENDING-B',ho_ten:'QA Driver B',revision:'b'.repeat(64)});response={ok:true,data:{message:'Updated'}};
        }else if(action==='delete_assignment'){trip.trang_thai='DA_HUY';trip.ly_do_huy='Xóa phân công trước khi tài xế xác nhận nhận chuyến';trip.revision='c'.repeat(64);response={ok:true,data:{message:'Cancelled'}};}
        else throw new Error('Unexpected test action '+action);
      }
      await command('Fetch.fulfillRequest',{requestId,responseCode:code,responseHeaders:[{name:'Content-Type',value:'application/json; charset=utf-8'}],body:Buffer.from(JSON.stringify(response)).toString('base64')});
    })().catch(error=>failures.push(error.message));
  });
  await command('Fetch.enable',{patterns:['snapshot','update_assignment','delete_assignment'].map(action=>({urlPattern:'*api.php?action='+action,requestStage:'Request'}))});
  await evaluate(`document.querySelector('[data-action=refresh]').click()`);await wait_for('state.data.assignments.some(r=>r.ma===9993001)');
  for(const id of [9993001,9993006]) for(const action of ['form_edit_assignment','delete_assignment']) assert.equal(await evaluate(`!!document.querySelector('[data-action=${action}][data-id="${id}"]')`),true);
  for(const id of [9993002,9993003,9993004,9993005,9993007]) assert.equal(await evaluate(`!!document.querySelector('[data-action=form_edit_assignment][data-id="${id}"],[data-action=delete_assignment][data-id="${id}"]')`),false);
  await screenshot('pending-actions-desktop.png');
  await evaluate(`document.querySelector('[data-action=form_edit_assignment][data-id="9993001"]').click()`);await wait_for('modal.open');
  assert.equal(await evaluate(`modal.querySelector('[name=vehicle_id]').value`),'9994001');assert.equal(await evaluate(`modal.querySelector('[name=driver_id]').value`),'9995001');assert.equal(await evaluate(`modal.querySelector('[name=route]').value`),'QA original trip');
  await evaluate(`modal.querySelector('[name=vehicle_id]').value='9994002';modal.querySelector('[name=driver_id]').value='9995002';modal.querySelector('[name=route]').value='QA edited route';modal.querySelector('[name=start]').value=${JSON.stringify(stamp(10800000).replace(' ','T'))};modal.querySelector('[name=end]').value=${JSON.stringify(stamp(14400000).replace(' ','T'))}`);
  await screenshot('edit-pending-desktop.png');
  await command('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});assert.equal(await evaluate('modal.scrollWidth > modal.clientWidth'),false);await screenshot('edit-pending-mobile.png');
  await evaluate(`document.querySelector('#modal-form').requestSubmit()`);await wait_for('!modal.open && state.data.assignments.find(r=>r.ma===9993001).revision === "'+ 'b'.repeat(64)+'"');
  assert.equal(calls[0].input.revision,'a'.repeat(64));assert.equal(calls[0].input.vehicle_id,'9994002');assert.equal(calls[0].input.driver_id,'9995002');
  assert.equal(await evaluate('state.data.assignments.find(r=>r.ma===9993001).trang_thai'),'CHO_XAC_NHAN');
  assert.equal(await evaluate('document.documentElement.scrollWidth > innerWidth'),false);await screenshot('pending-actions-mobile.png');
  accept=false;const before_dialog=dialogs;await evaluate(`setTimeout(()=>document.querySelector('[data-action=delete_assignment][data-id="9993001"]').click(),0)`);
  for(let i=0;i<60 && dialogs===before_dialog;i++)await sleep(50);
  assert.equal(dialogs,before_dialog+1);await wait_for(`!document.querySelector('[data-action=delete_assignment][data-id="9993001"]').disabled`);
  assert.equal(calls.filter(call=>call.action==='delete_assignment').length,0,'Cancel confirmation sends no delete');
  accept=true;await evaluate(`setTimeout(()=>document.querySelector('[data-action=delete_assignment][data-id="9993001"]').click(),0)`);await wait_for('state.data.assignments.find(r=>r.ma===9993001).trang_thai === "DA_HUY"');
  assert.equal(calls.find(call=>call.action==='delete_assignment').input.revision,'b'.repeat(64));assert.equal(await evaluate(`!!document.querySelector('[data-action=form_edit_assignment][data-id="9993001"]')`),false);
  await command('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
  await evaluate(`document.querySelector('[data-action=form_edit_assignment][data-id="9993006"]').click()`);await wait_for('modal.open');
  mock.assignments.find(r=>r.ma===9993006).trang_thai='DA_XAC_NHAN';mock.assignments.find(r=>r.ma===9993006).xac_nhan_luc=stamp(0);
  await evaluate(`modal.querySelector('[name=start]').value=${JSON.stringify(stamp(3600000).replace(' ','T'))};modal.querySelector('[name=end]').value=${JSON.stringify(stamp(7200000).replace(' ','T'))};document.querySelector('#modal-form').requestSubmit()`);await wait_for('!!modal.querySelector(".form-error").textContent');
  assert.match(await evaluate('modal.querySelector(".form-error").textContent'),/tài xế đã nhận/);await screenshot('edit-rejected-after-acceptance.png');
  await evaluate('modal.close()');await command('Fetch.disable');
  await evaluate(`document.querySelector('[data-action=logout]').click()`);await wait_for('!!document.querySelector("#auth-form")');await login('driver2');await evaluate(`location.hash='assignments'`);await wait_for('state.page === "assignments"');
  assert.equal(await evaluate('!!document.querySelector("[data-action=form_edit_assignment],[data-action=delete_assignment]")'),false);
  assert.deepEqual(errors,[]);assert.deepEqual(failures,[]);
  console.log('PASS Chrome: edit/delete only before receipt; expired pending editable; prefilled vehicle/driver/time/route; changed schedule remains pending; revision included; delete confirmation cancel/accept; 409 after driver acceptance; driver has no controls; desktop/mobile. Business fixtures stayed in memory.');
  await command('Browser.close');
}finally{socket?.close();browser.kill();}

