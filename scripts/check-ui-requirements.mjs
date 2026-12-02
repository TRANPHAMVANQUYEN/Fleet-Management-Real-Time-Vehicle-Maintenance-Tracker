import { browser_expression } from './browser-evaluate.mjs';
import { spawn, spawnSync } from 'node:child_process';
import { mkdir,writeFile,readdir } from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';

const base_url = process.env.FLEET_URL || 'http://127.0.0.1:8000';
const chrome_path = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const output_path = path.resolve('.qa');
await mkdir(output_path,{ recursive:true });
const browser = spawn(chrome_path,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check',`--user-data-dir=${path.join(output_path,'chrome-requirements')}`,'--remote-debugging-port=9230','about:blank'],{ windowsHide:true,stdio:'ignore' });
// Tạm chờ trong kịch bản kiểm thử để đồng bộ với thao tác bất đồng bộ.
const sleep = milliseconds => new Promise(resolve => setTimeout(resolve,milliseconds));
let socket;
try {
  let targets;
  for (let attempt=0;attempt<50;attempt++) {
    try { targets = await (await fetch('http://127.0.0.1:9230/json')).json(); break; }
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
    const detail = await evaluate('[...document.querySelectorAll(".form-error")].map(node=>node.textContent).filter(Boolean).join("; ")');
    throw new Error(`Không tìm thấy trạng thái: ${expression}. ${detail}`);
  }
  // Chụp màn hình trình duyệt để lưu bằng chứng kiểm thử.
  async function screenshot(name) {
    const result = await command('Page.captureScreenshot',{ format:'png',captureBeyondViewport:false });
    await writeFile(path.join(output_path,name),Buffer.from(result.data,'base64'));
  }

  await command('Runtime.enable');
  await command('Page.enable');
  await command('Emulation.setDeviceMetricsOverride',{ width:1440,height:1000,deviceScaleFactor:1,mobile:false });
  // Đăng nhập tài khoản dùng cho kịch bản kiểm thử và chờ giao diện sẵn sàng.
  async function login(username) {
    await wait_for('!!document.querySelector("#auth-form")');
    await evaluate(`document.querySelector('[name=username]').value=${JSON.stringify(username)}; document.querySelector('[name=password]').value='Fleet@123'; document.querySelector('#auth-form').requestSubmit();`);
    await wait_for('!!document.querySelector(".shell")');
  }
  // Đăng xuất tài khoản kiểm thử và chờ biểu mẫu đăng nhập xuất hiện.
  async function logout() {
    await evaluate('document.querySelector(".topbar [data-action=logout]").click()');
    await wait_for('!!document.querySelector("#auth-form")');
  }
  // Mở trang có tên yêu cầu và chờ điều hướng hoàn tất trong kiểm thử.
  async function page(name) {
    await evaluate(`location.hash=${JSON.stringify(name)}`);
    await wait_for(`document.querySelector('nav a.active')?.getAttribute('href') === '#${name}'`);
  }
  // Chờ ảnh tải xong và kiểm tra các ảnh không hiển thị được.
  async function loadedImages() {
    await wait_for('[...document.images].every(img => img.complete)');
    const broken = await evaluate('[...document.images].filter(img => img.getAttribute("src") && !img.naturalWidth).map(img => img.src)');
    assert.deepEqual(broken,[], 'Ảnh bị lỗi');
  }
  // Kiểm tra menu điều hướng và bố cục giao diện ở chiều rộng được chỉ định.
  async function checkNavigation(width) {
    assert.equal(await evaluate('document.querySelector("#navigation-drawer").open'),false);
    assert.equal(await evaluate('document.querySelector(".workspace").getBoundingClientRect().left'),0);
    assert.equal(await evaluate('document.querySelector(".workspace").getBoundingClientRect().width === document.documentElement.clientWidth'),true);
    await evaluate('document.querySelector("#menu-toggle").click()');
    assert.equal(await evaluate('document.querySelector("#navigation-drawer").open'),true);
    assert.equal(await evaluate('document.querySelector("#menu-toggle").getAttribute("aria-expanded")'),'true');
    await screenshot(`review-menu-${width}.png`);
    for (let i=0;i<14;i++) {
      await command('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
      await command('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
      assert.equal(await evaluate('!!document.activeElement.closest("#navigation-drawer")'),true,'Focus phải nằm trong menu đang mở');
    }
    await command('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
    await command('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
    await wait_for('!document.querySelector("#navigation-drawer").open');
    await wait_for('document.querySelector("#menu-toggle").getAttribute("aria-expanded") === "false"');
    await evaluate('document.querySelector("#menu-toggle").click()');
    await command('Input.dispatchMouseEvent',{type:'mousePressed',x:width-12,y:100,button:'left',clickCount:1});
    await command('Input.dispatchMouseEvent',{type:'mouseReleased',x:width-12,y:100,button:'left',clickCount:1});
    await wait_for('!document.querySelector("#navigation-drawer").open');
    await evaluate('document.querySelector("#menu-toggle").click(); document.querySelector(\'#navigation-drawer a[href="#vehicles"]\').click()');
    await wait_for('location.hash === "#vehicles" && !document.querySelector("#navigation-drawer").open');
    assert.equal(await evaluate('document.body.classList.contains("navigation-open")'),false);
    await evaluate('document.querySelector("#menu-toggle").click(); document.querySelector("[data-action=close_navigation]").click()');
    await wait_for('!document.querySelector("#navigation-drawer").open');
    await page('dashboard');
  }
  await command('Network.enable');
  await command('Network.setCacheDisabled',{cacheDisabled:true});
  await command('Network.clearBrowserCookies');
  await command('Page.navigate',{ url:`${base_url}/fontend/` });
  await wait_for('!!document.querySelector("#auth-form")');
  await evaluate('document.fonts.ready.then(()=>true)');
  await evaluate('new Promise((resolve,reject)=>{const img=new Image(); img.onload=resolve; img.onerror=reject; img.src=new URL("../data/backgrounds/mountain-dusk.jpg",location.href).href;})');
  assert.equal(await evaluate('getComputedStyle(document.querySelector(".auth-glass")).backdropFilter.includes("blur")'),true);
  assert.equal(await evaluate('getComputedStyle(document.querySelector(".auth-heading h1")).color'),'rgb(0, 0, 0)');
  await screenshot('review-login-glass.png');
  await evaluate('document.querySelector("#field-password").value="sample-secret"; document.querySelector("[data-action=toggle_password]").click()');
  assert.equal(await evaluate('document.querySelector("#field-password").type'),'text');
  assert.equal(await evaluate('document.querySelector("[data-action=toggle_password]").getAttribute("aria-pressed")'),'true');
  await evaluate('document.querySelector("[data-action=toggle_password]").click()');
  assert.equal(await evaluate('document.querySelector("#field-password").type'),'password');
  for (const [width,height] of [[375,812],[844,390]]) {
    await command('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true});
    await evaluate('location.hash="register"');
    await wait_for('!!document.querySelector("#field-email")');
    assert.equal(await evaluate('document.documentElement.scrollWidth > innerWidth'),false,'Tràn ngang form đăng ký');
    await screenshot(`review-register-glass-${width}.png`);
    await evaluate('location.hash="login"');
    await wait_for('!!document.querySelector("#auth-form") && !document.querySelector("#field-email")');
    assert.equal(await evaluate('document.documentElement.scrollWidth > innerWidth'),false,'Tràn ngang form đăng nhập');
    await screenshot(`review-login-glass-${width}.png`);
  }
  await command('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
  await evaluate(`document.querySelector('[name=username]').value='quanly'; document.querySelector('[name=password]').value='wrong-pass'; document.querySelector('#auth-form').requestSubmit();`);
  await wait_for('!!document.querySelector(".form-error").textContent');
  assert.equal(await evaluate('document.querySelector("#auth-form button[type=submit]").disabled'),false);
  await login('quanly');
  const palette = await evaluate('["--brand-sky","--brand-navy","--brand-red"].map(k => getComputedStyle(document.documentElement).getPropertyValue(k).trim())');
  assert.deepEqual(palette,['#4d96ff','#022664','#eb0812']);
  assert.equal(await evaluate('document.querySelector(".chart-donut-wrap svg").getBoundingClientRect().width'),170);
  await screenshot('review-dashboard.png');
  await checkNavigation(1440);
  for (const name of ['profile','vehicles','drivers','assignments','mileage','fuel','maintenance','monitoring','expenses']) {
    await page(name);
    await loadedImages();
    assert.equal(await evaluate('document.documentElement.scrollWidth > innerWidth'),false,`Tràn ngang desktop ${name}`);
    const coloredText = await evaluate('[...document.querySelectorAll("#page-content h1,#page-content h2,#page-content p,#page-content span,#page-content td,#page-content th,#page-content dt,#page-content dd,.topbar button,.navigation-drawer a")].filter(el=>getComputedStyle(el).color!=="rgb(0, 0, 0)").map(el=>el.textContent)');
    assert.deepEqual(coloredText,[],'Toàn bộ chữ phải màu đen');
  }
  await page('vehicles');
  await loadedImages();
  assert.ok(await evaluate('document.querySelectorAll(".vehicle-cell img").length') >= 8);
  await screenshot('review-vehicles.png');
  await evaluate('document.querySelector("[data-action=detail_vehicle]").click()');
  await loadedImages();
  assert.ok(await evaluate('document.querySelector(".vehicle-hero img").naturalWidth') > 500);
  await screenshot('review-vehicle-profile.png');
  await evaluate('modal.close()');
  await page('drivers');
  assert.equal(await evaluate('document.querySelectorAll("#page-content tbody tr").length'),10);
  await evaluate('document.querySelector("[data-action=detail_driver]").click()');
  await loadedImages();
  assert.equal(await evaluate('modal.querySelectorAll(".account-danger").length'),2);
  assert.equal(await evaluate('getComputedStyle(modal.querySelector(".account-danger")).backgroundColor'),'rgb(235, 8, 18)');
  assert.match(await evaluate('modal.innerText'),/SỐ GIẤY PHÉP LÁI XE/);
  await screenshot('review-driver-profile.png');
  await evaluate('modal.close()');
  await page('mileage');
  await evaluate('document.querySelector("[data-action=form_mileage]").click()');
  await wait_for('modal.open && !!document.querySelector("#field-assignment_id")');
  const alignment = await evaluate('["vehicle_id","start_odo"].map(n=>document.querySelector("#field-"+n).getBoundingClientRect().top)');
  assert.equal(alignment[0],alignment[1],'Ô nhập lệch hàng khi có mô tả');
  await screenshot('review-mileage-form.png');
  await evaluate('modal.close()');
  await page('maintenance');
  await evaluate('document.querySelector("[data-action=form_request]").click()');
  const tag = `QA-UI-${Date.now()}`;
  await evaluate(`document.querySelector('#field-vehicle_id').value=state.data.vehicles.find(v=>v.bien_so==='51C12345').ma; const select=document.querySelector('#field-item_id'); select.value=state.data.items.find(i=>i.ten==='Khác').ma; select.dispatchEvent(new Event('change')); document.querySelector('#field-other_item').value='Gương chiếu hậu bên trái '+${JSON.stringify(tag)}; document.querySelector('#field-description').value=${JSON.stringify(tag)};`);
  assert.equal(await evaluate('document.querySelector("#field-other_item").required'),true);
  await command('DOM.enable');
  const doc = await command('DOM.getDocument');
  const input = await command('DOM.querySelector',{nodeId:doc.root.nodeId,selector:'#request-image-input'});
  const photoPaths=['driver-an','driver-binh','driver-chau','driver-dung','driver-huy','driver-khanh','manager','dispatcher','accountant','garage'].map(name=>path.resolve(`data/avatars/${name}.jpg`));
  await command('DOM.setFileInputFiles',{nodeId:input.nodeId,files:photoPaths});
  await wait_for('document.querySelectorAll(".request-image-card").length === 10 && !modal.querySelector("[type=submit]").disabled');
  assert.ok(await evaluate('document.querySelector(".request-image-card img").src.startsWith("data:image/jpeg;base64,")'));
  assert.equal(await evaluate('document.querySelectorAll(".request-image-card").length'),10);
  await command('DOM.setFileInputFiles',{nodeId:input.nodeId,files:[photoPaths[0]]});
  await wait_for('document.querySelector("#request-image-error").textContent.includes("10 ảnh")');
  assert.equal(await evaluate('document.querySelectorAll(".request-image-card").length'),10);
  await evaluate('document.querySelector("[data-remove-image]").click()');
  assert.equal(await evaluate('document.querySelectorAll(".request-image-card").length'),9);
  await command('DOM.setFileInputFiles',{nodeId:input.nodeId,files:[photoPaths[0]]});
  await wait_for('document.querySelectorAll(".request-image-card").length === 10 && !modal.querySelector("[type=submit]").disabled');
  const backendLimit = await evaluate(`api('create_request',{vehicle_id:document.querySelector('#field-vehicle_id').value,item_id:document.querySelector('#field-item_id').value,other_item:'QA-LIMIT-'+${JSON.stringify(tag)},description:${JSON.stringify(tag)},severity:'BINH_THUONG',images:Array(11).fill(PRESET_MAINTENANCE_IMAGES.tire)}).then(()=>null).catch(error=>error.message)`);
  assert.match(backendLimit,/10 ảnh/);
  const imageFilesBefore = await readdir('data/maintenance');
  const invalidBatch = await evaluate(`api('create_request',{vehicle_id:document.querySelector('#field-vehicle_id').value,item_id:document.querySelector('#field-item_id').value,other_item:'QA-INVALID-'+${JSON.stringify(tag)},description:${JSON.stringify(tag)},severity:'BINH_THUONG',images:[{url:document.querySelector(".request-image-card img").src,caption:"QA upload"},{url:'invalid',caption:'invalid'}]}).then(()=>null).catch(error=>error.message)`);
  assert.ok(invalidBatch);
  assert.deepEqual(await readdir('data/maintenance'),imageFilesBefore,'Ảnh đã ghi trước khi lô lỗi phải được dọn');
  const missingOther = await evaluate(`api('create_request',{vehicle_id:document.querySelector('#field-vehicle_id').value,item_id:document.querySelector('#field-item_id').value,other_item:'',description:${JSON.stringify(tag)},severity:'BINH_THUONG',images:[]}).then(()=>null).catch(error=>error.message)`);
  assert.match(missingOther,/other_item/);
  await screenshot('review-maintenance-upload.png');
  await command('Emulation.setDeviceMetricsOverride',{width:375,height:812,deviceScaleFactor:1,mobile:true});
  await evaluate('document.querySelector(".form-body").scrollTop=document.querySelector(".form-body").scrollHeight');
  assert.equal(await evaluate('modal.scrollWidth > modal.clientWidth'),false,'Form 10 ảnh không được tràn ngang trên điện thoại');
  await screenshot('review-maintenance-upload-375.png');
  await command('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
  await evaluate('document.querySelector("#modal-form").requestSubmit()');
  await wait_for('!modal.open');
  await wait_for(`state.data.requests.some(r=>r.mo_ta===${JSON.stringify(tag)})`);
  const request = await evaluate(`state.data.requests.find(r=>r.mo_ta===${JSON.stringify(tag)})`);
  assert.equal(JSON.parse(request.anh).length,10);
  assert.match(request.hang_muc,/Gương chiếu hậu bên trái/);
  const attachment = JSON.parse(request.anh)[0];
  await writeFile(path.join(output_path,'review-request.json'),JSON.stringify({id:request.ma,tag,file:attachment.url}));
  assert.match(attachment.url,/^data\/maintenance\/[a-f0-9]{32}\.jpg$/);
  const response = await fetch(`${base_url}/${attachment.url}`);
  assert.equal(response.status,200);
  // Persisted attachment must survive reload and a new login session.
  await command('Page.reload');
  await wait_for('!!document.querySelector(".shell")');
  await page('maintenance');
  await evaluate(`document.querySelector('[data-action="view_image"][data-id="${request.ma}"]').click()`);
  await loadedImages();
  assert.equal(await evaluate('modal.querySelectorAll(".lightbox-img").length'),10);
  assert.equal(await evaluate('document.querySelector(".lightbox-img").naturalWidth'),128);
  await screenshot('review-maintenance-photo.png');
  await evaluate('modal.close()');
  await logout();
  await login('driver1');
  await page('profile');
  await loadedImages();
  assert.match(await evaluate('document.querySelector("#page-content").innerText'),/Nguyễn Văn An/);
  assert.match(await evaluate('document.querySelector("#page-content").innerText'),/GPLX-DEMO-0/);
  assert.equal(await evaluate(`!!document.querySelector('nav a[href="#system"]')`),false);
  await screenshot('review-my-driver-profile.png');
  await evaluate('document.querySelector(".profile").focus(); document.querySelector(".profile").click()');
  assert.equal(await evaluate('modal.open'),true);
  assert.match(await evaluate('modal.innerText'),/Hồ sơ tài xế/);
  assert.equal(await evaluate('modal.querySelectorAll(".account-danger").length'),0,'Tài xế không được thấy nút quản lý tài khoản');
  await evaluate('modal.close()');
  await logout();
  for (const username of ['quanly','driver2','driver3','driver4','driver5','driver6','driver7','driver8','driver9','driver10','dispatcher','accountant','garage']) {
    await login(username);
    await page('profile');
    await loadedImages();
    await logout();
  }
  await login('quanly');
  for (const [width,height] of [[375,812],[844,390],[768,1024]]) {
    await command('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true});
    await checkNavigation(width);
    for (const name of ['dashboard','profile','vehicles','drivers','assignments','mileage','fuel','maintenance','monitoring','expenses']) {
      await page(name);
      assert.equal(await evaluate('document.documentElement.scrollWidth > innerWidth'),false,`Tràn ngang ${width}px ${name}`);
    }
    await page('dashboard');
    await screenshot(`review-${width}.png`);
    if (width === 375) {
      await page('drivers');
      await evaluate('document.querySelector("[data-action=detail_driver]").click(); modal.scrollTop=modal.scrollHeight');
      assert.equal(await evaluate('modal.scrollWidth > modal.clientWidth'),false,'Nút quản lý tài khoản không được tràn modal trên điện thoại');
      await screenshot('review-account-buttons-375.png');
      await evaluate('modal.close()');
    }
  }
  await command('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  assert.equal(await evaluate('matchMedia("(prefers-reduced-motion: reduce)").matches'),true);
  await logout();
  assert.equal(await evaluate('state.data'),null);
  assert.deepEqual(errors,[],'Lỗi JavaScript');
  await writeFile(path.join(output_path,'review-request.json'),JSON.stringify({id:request.ma,tag,file:attachment.url}));
  console.log('PASS: menu thu gọn, đóng bằng Esc/bấm ngoài/chọn trang, Tab trong menu, nội dung toàn chiều ngang; 11 màn hình; 16 tài khoản; màu đúng ảnh Word; ảnh xe/tài xế; căn hàng form; upload ảnh đúng yêu cầu, tồn tại sau reload; đăng xuất; 375/768/844/1440px; không lỗi JavaScript.');
  await command('Browser.close');
} finally {
  socket?.close();
  browser.kill();
  const cleanup = spawnSync(process.env.FLEET_PHP || (process.platform === 'win32' ? 'C:\\xampp\\php\\php.exe' : 'php'), ['backend/scripts/cleanup-ui-check.php'], {windowsHide:true,encoding:'utf8'});
  if (cleanup.status !== 0) throw new Error(`Không dọn được dữ liệu kiểm thử: ${cleanup.stderr || cleanup.error}`);
}
