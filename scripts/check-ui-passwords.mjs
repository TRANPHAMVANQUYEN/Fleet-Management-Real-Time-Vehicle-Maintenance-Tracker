import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { browser_expression } from './browser-evaluate.mjs';

const base = (process.env.FLEET_URL || 'http://127.0.0.1/vietfleet').replace(/\/$/,'');
const output = path.resolve('tmp/password-review');
await mkdir(output,{recursive:true});
const browser = spawn(process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',[
  '--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check',
  `--user-data-dir=${path.join(output,'chrome')}`,'--remote-debugging-port=9267','about:blank',
],{windowsHide:true,stdio:'ignore'});
const sleep = ms => new Promise(resolve=>setTimeout(resolve,ms));
let socket;
try {
  let targets;
  for (let i=0;i<50;i++) {
    try { targets=await (await fetch('http://127.0.0.1:9267/json')).json(); break; }
    catch { await sleep(200); }
  }
  assert.ok(targets,'Chrome started');
  socket = new WebSocket(targets.find(row=>row.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{socket.addEventListener('open',resolve,{once:true});socket.addEventListener('error',reject,{once:true});});
  const pending = new Map(), errors = [];
  let sequence=0;
  socket.addEventListener('message',event=>{
    const result=JSON.parse(event.data);
    if (result.id) {
      const task=pending.get(result.id); if(!task)return; pending.delete(result.id);
      if(result.error)task.reject(new Error(result.error.message));else task.resolve(result.result);
    }
    if(result.method === 'Runtime.exceptionThrown') errors.push(result.params.exceptionDetails.exception?.description || result.params.exceptionDetails.text);
  });
  function command(method,params={}) {
    return new Promise((resolve,reject)=>{
      const id=++sequence;
      const timer=setTimeout(()=>{pending.delete(id);reject(new Error(method+' timeout'));},15000);
      pending.set(id,{resolve:r=>{clearTimeout(timer);resolve(r);},reject:e=>{clearTimeout(timer);reject(e);}});
      socket.send(JSON.stringify({id,method,params}));
    });
  }
  async function evaluate(expression) {
    const result=await command('Runtime.evaluate',{expression:browser_expression(expression),returnByValue:true,awaitPromise:true});
    if(result.exceptionDetails)throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result.value;
  }
  async function wait(expression) {
    for(let i=0;i<80;i++){if(await evaluate(expression))return;await sleep(100);}
    throw new Error('UI condition timed out: '+expression);
  }
  async function screenshot(name) {
    const result=await command('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
    await writeFile(path.join(output,name+'.png'),Buffer.from(result.data,'base64'));
  }
  await command('Page.enable'); await command('Runtime.enable');
  await command('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
  await command('Page.navigate',{url:base+'/fontend/'});
  await wait('!!document.querySelector("#field-username")');
  for(const username of ['admin','quanly','dispatcher','accountant','garage','driver2']) {
    await evaluate(`(async()=>{
      if(globalThis.passwordRealFetch)window.fetch=globalThis.passwordRealFetch;
      await api('session');
      const result=await api('login',{username:${JSON.stringify(username)},password:'Fleet@123'});
      state.user=result.user; await load_data(false); state.page='profile'; location.hash='profile'; render_shell();
      globalThis.passwordCalls=[];
      globalThis.passwordRealFetch=window.fetch;
      window.fetch=async(url,options)=>{
        const action=new URL(url,location.href).searchParams.get('action');
        if(!['change_password','reset_password'].includes(action))return passwordRealFetch(url,options);
        const input=JSON.parse(options.body); passwordCalls.push({action,input});
        const bad=input.current_password==='Wrong@123';
        return new Response(JSON.stringify(bad?{ok:false,message:'Mật khẩu hiện tại không đúng.'}:{ok:true,data:{message:'Đã đổi mật khẩu.'}}),{status:bad?422:200,headers:{'Content-Type':'application/json'}});
      };
    })()`);
    await wait('!!document.querySelector("[data-action=form_change_password]")');
    await evaluate('document.querySelector("[data-action=form_change_password]").click()');
    await wait('modal.open && !!modal.querySelector("[name=current_password]")');
    assert.equal(await evaluate('modal.querySelector("[name=current_password]").autocomplete'),'current-password');
    await evaluate(`modal.querySelector('[name=current_password]').value='Wrong@123';modal.querySelector('[name=new_password]').value='NewPassword@123';modal.querySelector('[name=confirm_password]').value='Mismatch@123';modal.querySelector('form').requestSubmit()`);
    await wait('modal.querySelector(".form-error").textContent.includes("khớp")');
    assert.equal(await evaluate('passwordCalls.length'),0);
    await evaluate(`modal.querySelector('[name=confirm_password]').value='NewPassword@123';modal.querySelector('form').requestSubmit()`);
    await wait('modal.querySelector(".form-error").textContent.includes("hiện tại")');
    assert.equal(await evaluate('document.activeElement === modal.querySelector(".form-error")'),true);
    if(username==='admin')await screenshot('own-password-desktop');
    if(username==='driver2') {
      await command('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
      assert.equal(await evaluate('modal.getBoundingClientRect().width <= innerWidth'),true);
      await screenshot('own-password-mobile');
      await command('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
    }
    await evaluate(`modal.querySelector('[name=current_password]').value='Fleet@123';modal.querySelector('form').requestSubmit()`);
    await wait('!modal.open');
    assert.equal(await evaluate('passwordCalls.at(-1).action'),'change_password');
    assert.equal(await evaluate('passwordCalls.at(-1).input.account_id'),undefined);
    if(['admin','quanly'].includes(username)) {
      await evaluate(`location.hash=${JSON.stringify(username==='admin'?'system':'members')};render_shell()`);
      await wait('!!document.querySelector("[data-action=form_reset_password]")');
      await evaluate(`globalThis.passwordTarget=document.querySelector('[data-action=form_reset_password]').dataset.id;document.querySelector('[data-action=form_reset_password]').click()`);
      await wait('modal.open && !!modal.querySelector("[name=new_password]")');
      assert.equal(await evaluate('!!modal.querySelector("[name=current_password]")'),false);
      await screenshot(username+'-reset-password');
      await evaluate(`modal.querySelector('[name=new_password]').value='ResetPassword@123';modal.querySelector('[name=confirm_password]').value='ResetPassword@123';modal.querySelector('form').requestSubmit()`);
      await wait('!modal.open');
      assert.equal(await evaluate('String(passwordCalls.at(-1).input.account_id) === passwordTarget'),true);
    }
    if(username==='driver2') {
      await evaluate('document.querySelector("[data-action=my_profile]").click()');
      await wait('modal.open && !!modal.querySelector("[data-action=form_change_password]")');
      await evaluate('modal.querySelector("[data-action=form_change_password]").click()');
      await wait('!!modal.querySelector("[name=current_password]")');
      await evaluate('modal.close()');
    }
    await evaluate(`(async()=>{window.fetch=passwordRealFetch;await api('logout',{});state.user=null;state.data=null;location.hash='login'})()`);
    console.log('PASS password UI: '+username);
  }
  assert.deepEqual(errors,[]);
  console.log('PASS: six profile forms, admin/member reset, errors, submit, mobile layout. Password writes mocked; no real password changed.');
} finally {
  if(socket?.readyState === WebSocket.OPEN)socket.close();
  browser.kill();
}
