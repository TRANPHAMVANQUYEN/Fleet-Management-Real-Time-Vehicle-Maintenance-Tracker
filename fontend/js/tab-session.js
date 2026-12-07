const identities = new Map();
const valid = value => /^[a-f0-9]{32}$/.test(value || '');
const random_id = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');

// Không lưu mật khẩu, PHP Session ID hoặc CSRF token trong bộ nhớ dùng chung.
async function claim(namespace) {
  const key = `vietfleet.tab:${namespace}`;
  let stored;
  try { stored = sessionStorage.getItem(key); } catch { /* Dùng mã trong bộ nhớ khi storage bị chặn. */ }
  let id = valid(stored) ? stored : random_id();
  let release = () => {};
  if (navigator.locks?.request) {
    // Web Lock ngăn hai tab dùng cùng mã khi sessionStorage được sao chép.
    for (let attempt = 0; attempt < 4; attempt++) {
      let ready;
      const granted = new Promise(resolve => { ready = resolve; });
      const lifetime = new Promise(resolve => { release = resolve; });
      navigator.locks.request(`vietfleet.tab:${namespace}:${id}`, { ifAvailable: true }, async lock => {
        ready(Boolean(lock));
        if (lock) await lifetime;
      }).catch(() => ready(false));
      if (await granted) break;
      id = random_id();
    }
  } else {
    // Trình duyệt không có Web Locks: tài liệu mới dùng mã mới, reload giữ mã cũ.
    if (performance.getEntriesByType('navigation')[0]?.type !== 'reload') id = random_id();
  }
  try { sessionStorage.setItem(key, id); } catch { /* Không làm hỏng đăng nhập khi storage bị chặn. */ }
  window.addEventListener('pagehide', () => {
    release();
    identities.delete(namespace);
  }, { once: true });
  return id;
}

function tab_id(namespace) {
  if (!identities.has(namespace)) identities.set(namespace, claim(namespace));
  return identities.get(namespace);
}

// Khi khôi phục trang từ bfcache, khởi tạo lại tài khoản trước khi thao tác tiếp.
if (typeof window !== 'undefined') window.addEventListener('pageshow', event => {
  if (event.persisted) location.reload();
});

export { tab_id };
