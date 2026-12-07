import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const base = (process.env.FLEET_URL || 'http://127.0.0.1/vietfleet').replace(/\/$/, '');
const out = resolve('.qa/tab-sessions');
await mkdir(out, { recursive: true });
const profile = await mkdtemp(join(tmpdir(), 'vietfleet-tab-browser-'));
const chrome = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const browser = spawn(chrome, [
  ...(process.env.FLEET_BROWSER_HEADLESS === '1' ? ['--headless=new'] : []),
  '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--disable-popup-blocking',
  `--user-data-dir=${profile}`, '--remote-debugging-port=0', 'about:blank',
], { windowsHide: process.env.FLEET_BROWSER_HEADLESS === '1', stdio: 'ignore' });
const sleep = ms => new Promise(done => setTimeout(done, ms));
let socket, sequence = 0, count = 0;
const pending = new Map(), pages = [], exceptions = [];
const check = (value, message) => { assert.ok(value, message); count++; };
try {
  let port;
  for (let i = 0; i < 100; i++) {
    try { port = (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0]; break; }
    catch { await sleep(100); }
  }
  check(port, 'Chrome started');
  const version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
  socket = new WebSocket(version.webSocketDebuggerUrl);
  await new Promise((done, fail) => { socket.addEventListener('open', done, { once: true }); socket.addEventListener('error', fail, { once: true }); });
  socket.addEventListener('message', event => {
    const result = JSON.parse(event.data);
    if (result.id) {
      const task = pending.get(result.id); if (!task) return;
      pending.delete(result.id); clearTimeout(task.timer);
      if (result.error) task.reject(new Error(result.error.message)); else task.resolve(result.result);
    }
    if (result.method === 'Runtime.exceptionThrown') exceptions.push(result.params.exceptionDetails.exception?.description || result.params.exceptionDetails.text);
  });
  function command(method, params = {}, sessionId) {
    return new Promise((done, fail) => {
      const id = ++sequence;
      const timer = setTimeout(() => { pending.delete(id); fail(new Error(method + ' timed out')); }, 20000);
      pending.set(id, { resolve: done, reject: fail, timer });
      socket.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
    });
  }
  async function attach(targetId) {
    const { sessionId } = await command('Target.attachToTarget', { targetId, flatten: true });
    const page = { targetId, sessionId }; pages.push(page);
    await command('Page.enable', {}, sessionId); await command('Runtime.enable', {}, sessionId);
    return page;
  }
  async function evaluate(page, expression) {
    const result = await command('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }, page.sessionId);
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result.value;
  }
  async function wait(page, expression) {
    for (let i = 0; i < 100; i++) {
      if (await evaluate(page, expression).catch(() => false)) return;
      await sleep(100);
    }
    throw new Error('UI condition failed: ' + expression);
  }
  async function create() {
    const { targetId } = await command('Target.createTarget', { url: 'about:blank' });
    const page = await attach(targetId);
    await command('Page.navigate', { url: base + '/fontend/' }, page.sessionId);
    await wait(page, '!!document.querySelector("#auth-form")');
    return page;
  }
  const identity = page => evaluate(page, `(async()=>{
    const {api,API_URL}=await import('./js/api.js');
    const {tab_id}=await import('./js/tab-session.js');
    const session=await api('session');
    return {username:session.user?.ten_dang_nhap||null,id:await tab_id(API_URL),role:document.querySelector('.profile-info small')?.textContent||null};
  })()`);
  async function login(page, username) {
    await wait(page, '!!document.querySelector("#auth-form")');
    await evaluate(page, `document.querySelector('#field-username').value=${JSON.stringify(username)};document.querySelector('#field-password').value='Fleet@123';document.querySelector('#auth-form').requestSubmit()`);
    await wait(page, '!!document.querySelector(".profile-info small")');
    check((await identity(page)).username === username, `UI login ${username}`);
  }
  async function screenshot(page, name) {
    await command('Page.bringToFront', {}, page.sessionId);
    const shot = await command('Page.captureScreenshot', { format: 'png' }, page.sessionId);
    await writeFile(join(out, name + '.png'), Buffer.from(shot.data, 'base64'));
  }
  const admin = await create(); await login(admin, 'admin');
  const manager = await create(); await login(manager, 'quanly');
  const driver = await create(); await login(driver, 'driver2');
  for (const [page, name] of [[admin, 'admin'], [manager, 'quanly'], [driver, 'driver2']]) {
    check((await identity(page)).username === name, 'Three different accounts in same Chrome profile');
    await screenshot(page, name);
  }
  const before = await identity(admin);
  await command('Page.reload', {}, admin.sessionId);
  await wait(admin, '!!document.querySelector(".profile-info small")');
  const after = await identity(admin);
  check(after.username === 'admin' && after.id === before.id, 'Reload retains own account/tab');

  const existing = new Set((await command('Target.getTargets')).targetInfos.map(target => target.targetId));
  await evaluate(admin, 'window.open(location.href,"_blank");true');
  let duplicateTarget;
  for (let i = 0; i < 100; i++) {
    duplicateTarget = (await command('Target.getTargets')).targetInfos.find(target => target.type === 'page' && !existing.has(target.targetId));
    if (duplicateTarget) break; await sleep(100);
  }
  check(duplicateTarget, 'Opened tab with opener (copied sessionStorage)');
  const duplicate = await attach(duplicateTarget.targetId);
  await wait(duplicate, '!!document.querySelector("#auth-form")');
  const fresh = await identity(duplicate);
  check(fresh.id !== before.id && fresh.username === null, 'Copied tab does not inherit admin identity');
  await login(duplicate, 'accountant');
  check((await identity(admin)).username === 'admin', 'Login in copied tab preserves original');
  await screenshot(duplicate, 'copied-tab-accountant');
  await evaluate(manager, 'document.querySelector("[data-action=logout]").click()');
  await wait(manager, '!!document.querySelector("#auth-form")');
  check((await identity(manager)).username === null, 'Manager tab logged out');
  check((await identity(admin)).username === 'admin', 'Admin unaffected by manager logout');
  check((await identity(driver)).username === 'driver2', 'Driver unaffected by manager logout');
  check((await identity(duplicate)).username === 'accountant', 'Accountant unaffected by manager logout');
  await login(manager, 'garage');
  check((await identity(admin)).username === 'admin' && (await identity(driver)).username === 'driver2', 'Relogin to a different role stays isolated');
  await screenshot(manager, 'relogin-garage');
  check(exceptions.length === 0, 'No browser JavaScript exceptions');
  const cookies = (await command('Network.getAllCookies', {}, admin.sessionId)).cookies.filter(cookie => cookie.name.startsWith('fleetops_tab_'));
  check(cookies.length === 4 && cookies.every(cookie => cookie.httpOnly && cookie.sameSite === 'Lax'), 'Four separate protected tab cookies');
  await writeFile(join(out, 'results.json'), JSON.stringify({ checked_at: new Date().toISOString(), assertions: count, passed: true,
    scenarios: ['three accounts', 'reload', 'copied sessionStorage/new tab', 'independent logout', 'different-role relogin', 'HttpOnly cookies'], exceptions }, null, 2));
  console.log(`PASS: ${count} browser checks across four tabs in one Chrome profile. Screenshots: ${out}`);
  await command('Browser.close').catch(() => {});
} finally {
  socket?.close(); browser.kill();
}
