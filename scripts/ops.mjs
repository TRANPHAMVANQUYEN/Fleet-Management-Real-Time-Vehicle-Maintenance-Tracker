import { spawn } from 'node:child_process';
import { createReadStream, createWriteStream } from 'node:fs';
import { mkdir, readFile, writeFile, stat } from 'node:fs/promises';
import { createHash, randomBytes } from 'node:crypto';
import { pipeline } from 'node:stream/promises';
import { resolve, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(root);
const args = process.argv.slice(2);
const command = args.shift();
function option(name, fallback) {
  const i = args.indexOf(name);
  if (i < 0) return fallback;
  if (!args[i + 1] || args[i + 1].startsWith('--')) throw new Error(`Missing ${name}`);
  const value = args[i + 1]; args.splice(i, 2); return value;
}
const reportDir = resolve(root, '.qa/operations', new Date().toISOString().replace(/[:.]/g, '-') + '-' + randomBytes(3).toString('hex'));
const dbShell = 'export MYSQL_PWD="$MARIADB_ROOT_PASSWORD"; exec mariadb --user=root --batch --skip-column-names "$MARIADB_DATABASE"';
const dumpShell = 'export MYSQL_PWD="$MARIADB_ROOT_PASSWORD"; exec mariadb-dump --user=root --single-transaction --routines --events --triggers --hex-blob --skip-comments "$MARIADB_DATABASE"';

// Dùng argv và stream nhị phân, không chuyển SQL/tar qua shell hoặc pipeline PowerShell.
export async function run(bin, argv, options = {}) {
  const child = spawn(bin, argv, { cwd: root, env: options.env || process.env, windowsHide: true,
    stdio: ['pipe', 'pipe', 'pipe'] });
  let stdout = '', stderr = '';
  const completion = new Promise((done, fail) => {
    child.on('error', fail);
    child.on('close', code => code === 0 ? done() : fail(new Error(`${bin} ${argv[0]} failed (${code}): ${stderr.slice(-3000)}`)));
  });
  child.stderr.on('data', chunk => { stderr = (stderr + chunk.toString()).slice(-8000); });
  if (!options.output) child.stdout.on('data', chunk => { stdout += chunk.toString(); });
  const streams = [];
  if (options.output) streams.push(pipeline(child.stdout, createWriteStream(options.output, { flags: 'wx' })));
  if (options.input) streams.push(pipeline(createReadStream(options.input), child.stdin));
  else { child.stdin.on('error', () => {}); child.stdin.end(options.text || ''); }
  try { await Promise.all([completion, ...streams]); }
  catch (error) { child.kill(); throw error; }
  return stdout.trim();
}
const docker = (argv, options) => run('docker', argv, options);
async function sha(path) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(path)) hash.update(chunk);
  return hash.digest('hex');
}
async function tableCounts(id) {
  const names = (await docker(['exec', '-i', id, 'sh', '-c', dbShell], { text: "SHOW FULL TABLES WHERE Table_type='BASE TABLE';" }))
    .split('\n').filter(Boolean).map(line => line.split('\t')[0]).sort();
  if (!names.length || names.some(name => !/^[a-zA-Z0-9_]+$/.test(name))) throw new Error('Unexpected database schema');
  const sql = names.map(name => `SELECT '${name}',COUNT(*) FROM \`${name}\``).join(' UNION ALL ') + ';';
  const rows = await docker(['exec', '-i', id, 'sh', '-c', dbShell], { text: sql });
  return Object.fromEntries(rows.split('\n').map(line => { const [name, count] = line.split('\t'); return [name, Number(count)]; }));
}
async function dataFingerprint(web) {
  const image = await docker(['inspect', '--format', '{{.Image}}', web]);
  const result = await docker(['run', '--rm', '--network', 'none', '--volumes-from', `${web}:ro`, '--entrypoint', 'sh', image,
    '-c', 'cd /var/www/html/data && find . -type f -exec sha256sum {} \\; | LC_ALL=C sort']);
  return createHash('sha256').update(result).digest('hex');
}
async function container(project, service, file = resolve(root, 'compose.yaml'), env = process.env) {
  const id = await run('docker', ['compose', '-f', file, '-p', project, 'ps', '-q', service], { env });
  if (!/^[a-f0-9]{12,64}$/.test(id)) throw new Error(`Expected one running ${service} for ${project}`);
  return id;
}
async function backup(project, destination, file = resolve(root, 'compose.yaml'), env = process.env) {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(project)) throw new Error('Invalid project');
  const web = await container(project, 'web', file, env), db = await container(project, 'db', file, env);
  const outputDir = resolve(destination);
  await mkdir(dirname(outputDir), { recursive: true });
  await mkdir(outputDir); // Không ghi đè backup đã tồn tại.
  let paused = false;
  try {
    console.log('Temporarily pausing web while copying database and uploads.');
    await docker(['pause', web]); paused = true;
    await docker(['exec', db, 'sh', '-c', dumpShell], { output: join(outputDir, 'database.sql') });
    const image = await docker(['inspect', '--format', '{{.Image}}', web]);
    await docker(['run', '--rm', '--network', 'none', '--volumes-from', `${web}:ro`, '--entrypoint', 'tar', image,
      '-C', '/var/www/html/data', '-czf', '-', '.'], { output: join(outputDir, 'uploads.tar.gz') });
    const manifest = {
      format: 1, created_at: new Date().toISOString(), source_project: project,
      consistency: 'web-paused; SQL single transaction; assumes no other database writers',
      tables: await tableCounts(db), uploads_fingerprint: await dataFingerprint(web),
      files: { 'database.sql': await sha(join(outputDir, 'database.sql')), 'uploads.tar.gz': await sha(join(outputDir, 'uploads.tar.gz')) },
    };
    await writeFile(join(outputDir, 'manifest.json'), JSON.stringify(manifest, null, 2));
    console.log(`Backup complete: ${outputDir}`);
    return outputDir;
  } finally { if (paused) await docker(['unpause', web]); }
}
async function validateBackup(path) {
  const manifest = JSON.parse(await readFile(join(path, 'manifest.json'), 'utf8'));
  if (manifest.format !== 1 || !manifest.tables || !manifest.uploads_fingerprint) throw new Error('Invalid backup manifest');
  for (const name of ['database.sql', 'uploads.tar.gz']) {
    if (!(await stat(join(path, name))).isFile() || await sha(join(path, name)) !== manifest.files?.[name]) throw new Error(`Backup checksum mismatch: ${name}`);
  }
  return manifest;
}
async function sandbox(operation) {
  const project = 'vietfleet-qa-' + randomBytes(6).toString('hex');
  const file = resolve(root, 'docker/compose.verify.yaml');
  const env = { ...process.env, COMPOSE_FILE: file, COMPOSE_PROJECT_NAME: project,
    FLEET_QA_ROOT_PASSWORD: randomBytes(24).toString('hex'), FLEET_QA_DB_PASSWORD: randomBytes(24).toString('hex') };
  const compose = (argv) => run('docker', ['compose', '-f', file, '-p', project, ...argv], { env });
  await mkdir(reportDir, { recursive: true });
  try {
    console.log(`Creating isolated project ${project}`);
    console.log(await compose(['build', 'web']));
    console.log(await compose(['up', '-d', '--wait', '--wait-timeout', '180', 'db']));
    const db = await container(project, 'db', file, env);
    const load = path => docker(['exec', '-i', db, 'sh', '-c', dbShell], { input: path });
    const startWeb = async () => {
      console.log(await compose(['up', '-d', '--wait', '--wait-timeout', '120', 'web']));
      const web = await container(project, 'web', file, env);
      const port = await compose(['port', 'web', '80']);
      const url = 'http://' + port;
      const response = await fetch(url + '/backend/health.php');
      if (response.status !== 200 || (await response.json()).ok !== true) throw new Error('Health endpoint failed');
      return { web, url };
    };
    return await operation({ project, env, db, compose, load, startWeb });
  } finally {
    // Chỉ dọn project ngẫu nhiên do lệnh này tạo, không đụng volume VietFleet.
    if (!/^vietfleet-qa-[a-f0-9]{12}$/.test(project)) throw new Error('Unsafe cleanup target');
    console.log(await compose(['down', '-v', '--remove-orphans']));
  }
}
async function restoreIntoSandbox(path, context) {
  const manifest = await validateBackup(path);
  await context.load(join(path, 'database.sql'));
  // Tạo container chưa chạy Apache trước khi khôi phục ảnh.
  await context.compose(['create', 'web']);
  const web = await run('docker', ['compose', '-f', context.env.COMPOSE_FILE, '-p', context.project, 'ps', '-aq', 'web'], { env: context.env });
  const image = await docker(['inspect', '--format', '{{.Image}}', web]);
  // Chỉ xóa dữ liệu ảnh mặc định trong volume mới của sandbox.
  await docker(['run', '--rm', '--network', 'none', '--volumes-from', web, '--entrypoint', 'sh', image,
    '-c', 'find /var/www/html/data -mindepth 1 -maxdepth 1 -exec rm -rf -- {} \\;']);
  // Chặn đường dẫn vượt thư mục, liên kết và tệp đặc biệt trong bản sao lưu.
  const list = await docker(['run', '--rm', '--network', 'none', '-i', '--entrypoint', 'tar', image, '-tzf', '-'], { input: join(path, 'uploads.tar.gz') });
  if (list.split('\n').some(name => name.startsWith('/') || name.split('/').includes('..'))) throw new Error('Unsafe archive path');
  const types = await docker(['run', '--rm', '--network', 'none', '-i', '--entrypoint', 'tar', image, '-tvzf', '-'], { input: join(path, 'uploads.tar.gz') });
  if (types.split('\n').some(line => line && !['-', 'd'].includes(line[0]))) throw new Error('Unsupported archive entry');
  await docker(['run', '--rm', '--network', 'none', '-i', '--volumes-from', web, '--entrypoint', 'tar', image,
    '-C', '/var/www/html/data', '--no-same-owner', '-xzf', '-'], { input: join(path, 'uploads.tar.gz') });
  await docker(['run', '--rm', '--network', 'none', '--volumes-from', web, '--entrypoint', 'chown', image,
    '-R', 'www-data:www-data', '/var/www/html/data']);
  const actual = await tableCounts(context.db);
  if (JSON.stringify(actual) !== JSON.stringify(manifest.tables)) throw new Error('Restored table counts differ');
  if (await dataFingerprint(web) !== manifest.uploads_fingerprint) throw new Error('Restored file contents differ');
  const started = await context.startWeb();
  await smoke(started.url);
  return { tables: Object.keys(actual).length, checksums: 'matched', health: 'passed', login_snapshot: 'passed', ...started };
}
async function smoke(url) {
  let cookie = '';
  async function request(action, input, csrf) {
    const response = await fetch(`${url}/backend/api.php?action=${action}`, { method: input ? 'POST' : 'GET',
      headers: { Cookie: cookie, 'Content-Type': 'application/json', 'X-CSRF-Token': csrf || '' }, body: input ? JSON.stringify(input) : undefined });
    cookie = response.headers.get('set-cookie')?.split(';')[0] || cookie;
    const body = await response.json();
    if (!response.ok || !body.ok) throw new Error('Recovery smoke test failed: ' + action);
    return body.data;
  }
  const session = await request('session');
  const username = process.env.FLEET_SMOKE_USER || 'quanly';
  const password = process.env.FLEET_SMOKE_PASSWORD || 'Fleet@123';
  const auth = await request('login', { username, password }, session.csrf);
  await request('snapshot');
  await request('logout', {}, auth.csrf);
}
async function main() {
  if (command === 'backup') {
    const project = option('--project', 'vietfleet');
    const out = option('--out', join(root, 'backups', new Date().toISOString().replace(/[:.]/g, '-')));
    if (args.length) throw new Error('Unknown options');
    await backup(project, out);
  } else if (command === 'recover') {
    const path = resolve(option('--backup', ''));
    if (args.length) throw new Error('Unknown options');
    await validateBackup(path);
    const result = await sandbox(ctx => restoreIntoSandbox(path, ctx));
    delete result.web; delete result.url;
    await writeFile(join(reportDir, 'recovery.json'), JSON.stringify({ checked_at: new Date().toISOString(), ...result }, null, 2));
    console.log('PASS recovery; report: ' + reportDir);
  } else if (command === 'verify') {
    if (args.length) throw new Error('Unknown options');
    let recoveryBackup;
    await sandbox(async ctx => {
      const original = await readFile('database/quan_ly_doi_xe.sql', 'utf8');
      const normalized = original.split('\n').map(line => line.startsWith('CREATE ') && line.includes('VIEW `v_giam_sat_xe`') ? line.replace(/1\)\)\)  ;\r?$/, '1))  ;') : line)
        .join('\n').replace('FROM `moc``moc`', 'FROM `moc`').replace('FROM `moc` AS `m``m`', 'FROM `moc` AS `m`');
      const sql = join(reportDir, 'fixture.sql'); await writeFile(sql, normalized);
      await ctx.load(sql);
      await docker(['exec', '-i', ctx.db, 'sh', '-c', dbShell], { text: 'CREATE TABLE _vietfleet_qa_guard (marker INT PRIMARY KEY); INSERT INTO _vietfleet_qa_guard VALUES (1);' });
      const { url } = await ctx.startWeb();
      const env = { ...ctx.env, FLEET_URL: url, FLEET_TEST_DOCKER: '1' };
      console.log(await run(process.execPath, ['scripts/check-all.mjs', '--integration'], { env }));
      if (process.env.FLEET_UI_TABS === '1') {
        console.log(await run(process.execPath, ['scripts/check-ui-tab-sessions.mjs'], { env }));
      }
      console.log(await ctx.compose(['exec', '-T', 'web', 'php', 'scripts/performance-fixture.php', '1000']));
      console.log(await run(process.execPath, ['scripts/measure-performance.mjs', '--url', url, '--out', join(reportDir, 'performance.json')], { env }));
      await ctx.compose(['stop', 'db']);
      const unavailable = await fetch(url + '/backend/health.php');
      if (unavailable.status !== 503 || await unavailable.text() !== '{"ok":false}') throw new Error('Health must return generic 503 when database is unavailable');
      await ctx.compose(['up', '-d', '--wait', '--wait-timeout', '120', 'db']);
      const available = await fetch(url + '/backend/health.php');
      if (available.status !== 200 || await available.text() !== '{"ok":true}') throw new Error('Health did not recover');
      const privateConfig = await fetch(url + '/backend/config/config.php');
      if (privateConfig.status !== 403) throw new Error('Private backend files exposed');
      await writeFile(join(reportDir, 'health.json'), JSON.stringify({ available: 200, database_down: 503, recovered: 200, private_config: 403 }, null, 2));
      recoveryBackup = await backupSandbox(ctx, join(reportDir, 'backup'));
    });
    const result = await sandbox(ctx => restoreIntoSandbox(recoveryBackup, ctx));
    delete result.web; delete result.url;
    await writeFile(join(reportDir, 'recovery.json'), JSON.stringify({ checked_at: new Date().toISOString(), ...result }, null, 2));
    console.log('PASS isolated checks and recovery; report: ' + reportDir);
  } else {
    throw new Error('Usage: node scripts/ops.mjs backup [--project vietfleet] [--out path] | recover --backup path | verify');
  }
}
async function backupSandbox(ctx, destination) {
  // Dùng cùng luồng sao lưu với file Compose riêng của sandbox.
  return backup(ctx.project, destination, ctx.env.COMPOSE_FILE, ctx.env);
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
