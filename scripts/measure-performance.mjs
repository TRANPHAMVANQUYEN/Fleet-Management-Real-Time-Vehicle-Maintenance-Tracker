import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

const args = process.argv.slice(2);
const value = (flag, fallback) => args.includes(flag) ? args[args.indexOf(flag) + 1] : fallback;
const url = value('--url', process.env.FLEET_URL);
const out = value('--out', '.qa/performance.json');
const concurrency = Number(value('--users', '100'));
const rounds = Number(value('--rounds', '2'));
if (!/^vietfleet-qa-[a-f0-9]{12}$/.test(process.env.COMPOSE_PROJECT_NAME || '') || process.env.FLEET_TEST_DOCKER !== '1'
  || !/^http:\/\/127\.0\.0\.1:\d+$/.test(url || '') || !Number.isInteger(concurrency) || concurrency < 1 || concurrency > 100
  || !Number.isInteger(rounds) || rounds < 1 || rounds > 10) throw new Error('Use isolated ops.mjs verify; users 1..100, rounds 1..10');
async function client() {
  let cookie = '';
  async function request(action, input, csrf) {
    const started = performance.now();
    const response = await fetch(`${url}/backend/api.php?action=${action}`, {
      method: input ? 'POST' : 'GET', headers: { Cookie: cookie, 'Content-Type': 'application/json', 'X-CSRF-Token': csrf || '' },
      body: input ? JSON.stringify(input) : undefined, signal: AbortSignal.timeout(60000),
    });
    cookie = response.headers.get('set-cookie')?.split(';')[0] || cookie;
    const body = await response.json();
    if (!response.ok || !body.ok) throw new Error(`HTTP ${response.status}`);
    return { data: body.data, duration_ms: performance.now() - started };
  }
  const session = await request('session');
  const auth = await request('login', { username: 'quanly', password: 'Fleet@123' }, session.data.csrf);
  return { snapshot: () => request('snapshot'), logout: () => request('logout', {}, auth.data.csrf) };
}
const clients = [], durations = [], errors = [];
let vehicles = 0;
try {
  // Phiên độc lập để tránh khóa PHP Session làm sai phép đo đồng thời.
  for (let i = 0; i < concurrency; i++) clients.push(await client());
  const started = performance.now();
  for (let round = 0; round < rounds; round++) {
    await Promise.all(clients.map(async user => {
      try { const result = await user.snapshot(); vehicles = result.data.vehicles.length; durations.push(result.duration_ms); }
      catch (error) { errors.push(error.message); }
    }));
  }
  durations.sort((a,b) => a-b);
  const p95 = durations.length ? durations[Math.ceil(durations.length * .95) - 1] : null;
  const report = { checked_at: new Date().toISOString(), target: 'GET snapshot as manager', vehicles, users: concurrency, rounds,
    requests: concurrency * rounds, successful: durations.length, errors, elapsed_ms: performance.now() - started,
    p50_ms: durations.length ? durations[Math.ceil(durations.length*.5)-1] : null, p95_ms: p95,
    max_ms: durations.at(-1) ?? null, p95_under_2s: errors.length === 0 && p95 !== null && p95 <= 2000,
    limitations: 'Short synthetic API test; no browser rendering, device ingest, long running stability, or production capacity claim.' };
  await mkdir(dirname(out), { recursive: true }); await writeFile(out, JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report));
  if (errors.length) process.exitCode = 1;
} finally { await Promise.allSettled(clients.map(user => user.logout())); }
