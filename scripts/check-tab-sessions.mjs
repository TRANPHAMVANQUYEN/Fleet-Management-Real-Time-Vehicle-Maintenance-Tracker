import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

if (process.env.FLEET_TEST_DOCKER !== '1' || !/^vietfleet-qa-[a-f0-9]{12}$/.test(process.env.COMPOSE_PROJECT_NAME || '')) throw new Error('Use isolated ops.mjs verify');
const base = process.env.FLEET_URL;
const jar = new Map();
let count = 0;
function check(value, message) { assert.ok(value, message); count++; }
function fixture(mode, prefix) {
  const result = spawnSync('docker', ['compose', 'exec', '-T', 'web', 'php', '/dev/stdin', mode, ...(prefix ? [prefix] : [])], {
    input: readFileSync('scripts/check-passwords.php'), encoding: 'utf8', windowsHide: true,
  });
  assert.equal(result.status, 0, result.stderr || result.stdout);
  return result.stdout;
}
function tab(id = randomBytes(16).toString('hex')) {
  let csrf = '';
  return {
    id, token: () => csrf,
    async call(action, input, token = csrf) {
      const response = await fetch(`${base}/backend/api.php?action=${action}`, {
        method: input === undefined ? 'GET' : 'POST', headers: {
          Cookie: [...jar].map(([name, value]) => `${name}=${value}`).join('; '),
          'Content-Type': 'application/json', 'X-Fleet-Tab': id, 'X-CSRF-Token': token,
        }, body: input === undefined ? undefined : JSON.stringify(input),
      });
      for (const cookie of response.headers.getSetCookie()) {
        const pair = cookie.split(';')[0]; const index = pair.indexOf('=');
        jar.set(pair.slice(0, index), pair.slice(index + 1));
        check(/httponly/i.test(cookie) && /samesite=lax/i.test(cookie), 'Session cookie security flags');
      }
      const result = await response.json();
      if (result.data?.csrf) csrf = result.data.csrf;
      return { ...result, status: response.status };
    },
  };
}
const f = JSON.parse(fixture('fixture'));
const prefix = f.admin.username.replace(/_admin$/, '');
const tabs = [];
try {
  const preflight = await fetch(`${base}/backend/api.php?action=session`, { method: 'OPTIONS', headers: {
    Origin: 'http://127.0.0.1:5500', 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'X-Fleet-Tab, X-CSRF-Token',
  } });
  check(preflight.status === 204 && preflight.headers.get('access-control-allow-headers')?.includes('X-Fleet-Tab'), 'Live Server permits tab header');
  check(preflight.headers.get('access-control-allow-credentials') === 'true', 'Live Server keeps credentialed sessions');
  check((await fetch(`${base}/backend/api.php`, { method: 'OPTIONS', headers: { Origin: 'https://untrusted.invalid' } })).status === 403, 'Untrusted preflight rejected');
  for (const role of ['admin', 'manager', 'dispatcher', 'accountant', 'driver', 'garage']) {
    const page = tab(); tabs.push(page);
    check((await page.call('session')).data.user === null, 'New tab starts signed out');
    const login = await page.call('login', { username: f[role].username, password: 'Password@123' });
    check(login.ok && Number(login.data.user.ma) === Number(f[role].ma), `Login ${role}`);
  }
  const [admin, manager, , , driver] = tabs;
  for (let i = 0; i < tabs.length; i++) {
    const role = ['admin', 'manager', 'dispatcher', 'accountant', 'driver', 'garage'][i];
    check(Number((await tabs[i].call('session')).data.user.ma) === Number(f[role].ma), 'Identity survives other logins');
    check((await tabs[i].call('snapshot')).ok, 'Own snapshot accessible');
  }
  check((await admin.call('assign', {})).status === 403, 'Admin cannot dispatch');
  check((await driver.call('save_system_setting', {})).status === 403, 'Driver cannot administer');
  check((await manager.call('change_password', {}, admin.token())).status === 403, 'CSRF from another tab rejected');
  const guest = tab(); tabs.push(guest);
  await guest.call('session');
  check((await guest.call('snapshot')).status === 401, 'Fresh tab does not inherit account from cookies');
  check((await tab('invalid').call('session')).status === 400, 'Invalid tab header rejected');
  check((await tab('').call('session')).status === 400, 'Empty tab header does not select legacy session');

  const sameDriver = tab(); tabs.push(sameDriver);
  await sameDriver.call('session');
  await sameDriver.call('login', { username: f.driver.username, password: 'Password@123' });
  const change = await driver.call('change_password', { current_password: 'Password@123', new_password: 'Tabbed@12345', confirm_password: 'Tabbed@12345' });
  check(change.ok, 'Self password change works');
  check((await driver.call('snapshot')).ok, 'Changing tab remains signed in');
  check((await sameDriver.call('snapshot')).status === 401, 'Other tab of same account revoked after password change');
  check((await admin.call('snapshot')).ok && (await manager.call('snapshot')).ok, 'Other accounts remain signed in');

  const secondManager = tab(); tabs.push(secondManager);
  await secondManager.call('session');
  await secondManager.call('login', { username: f.manager.username, password: 'Password@123' });
  check((await admin.call('reset_password', { account_id: f.manager.ma, new_password: 'ResetTabbed@12345', confirm_password: 'ResetTabbed@12345' })).ok, 'Admin reset works');
  check((await manager.call('snapshot')).status === 401 && (await secondManager.call('snapshot')).status === 401, 'Reset revokes all target account tabs');
  check((await admin.call('snapshot')).ok, 'Reset leaves admin tab intact');
  check((await admin.call('logout', {})).ok, 'Logout own tab');
  check((await admin.call('snapshot')).status === 401, 'Logged out tab denied');
  check((await driver.call('snapshot')).ok, 'Logout does not affect other account tab');
  check((await driver.call('change_password', {}, driver.token())).status === 422, 'Other tab retains valid CSRF after logout');
  check([...jar.keys()].filter(name => name.startsWith('fleetops_tab_')).length === tabs.length, 'Distinct HttpOnly cookie per tab');
  console.log(`PASS: ${count} tab-session HTTP assertions with one shared browser cookie jar.`);
} finally {
  for (const page of tabs) await page.call('logout', {}).catch(() => {});
  fixture('cleanup', prefix);
}
