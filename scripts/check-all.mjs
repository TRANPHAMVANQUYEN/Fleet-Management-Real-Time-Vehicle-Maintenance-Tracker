import { spawnSync } from 'node:child_process';
import { readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(root);
const mode = process.argv[2] || '--static';
const results = [];
function execute(label, command, args) {
  const started = Date.now();
  const result = spawnSync(command, args, { encoding: 'utf8', windowsHide: true, maxBuffer: 16 * 1024 * 1024 });
  const passed = result.status === 0 && !result.error;
  results.push({ name: label, passed, duration_ms: Date.now() - started, output: result.stdout || '', error: result.error?.message || result.stderr || '' });
  if (!passed) console.error(`FAIL ${label}: ${result.error?.message || result.stderr || result.stdout}`);
  return passed;
}
function files(dir, suffix) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? files(path, suffix) : path.endsWith(suffix) ? [path] : [];
  });
}
try {
  if (mode === '--static') {
    const php = process.env.PHP_BIN || 'php';
    for (const file of [...files('backend', '.php'), ...files('scripts', '.php')]) execute(file, php, ['-l', file]);
    for (const file of [...files('fontend/js', '.js'), ...files('scripts', '.mjs')]) execute(file, process.execPath, ['--check', file]);
  } else if (mode === '--unit') {
    execute('operational log redaction', process.env.PHP_BIN || 'php', ['scripts/check-operational-log.php']);
  } else if (mode === '--integration') {
    if (process.env.FLEET_TEST_DOCKER !== '1' || !/^vietfleet-qa-[a-f0-9]{12}$/.test(process.env.COMPOSE_PROJECT_NAME || '')
      || resolve(process.env.COMPOSE_FILE || '') !== resolve('docker/compose.verify.yaml')) {
      throw new Error('Integration suite only runs in the isolated sandbox: node scripts/ops.mjs verify');
    }
    for (const file of ['check-passwords.php', 'check-pending-assignments.php']) execute(file, 'docker', ['compose', 'exec', '-T', 'web', 'php', '-d', 'output_buffering=1048576', 'scripts/' + file]);
    for (const file of ['check-passwords.mjs', 'check-pending-api.mjs', 'check-tab-sessions.mjs']) execute(file, process.execPath, ['scripts/' + file]);
  } else throw new Error('Use --static, --unit or --integration');
} catch (error) {
  results.push({ name: 'suite', passed: false, error: error.message });
} finally {
  mkdirSync('.qa', { recursive: true });
  const name = mode === '--integration' ? 'integration-results.json' : mode === '--unit' ? 'unit-results.json' : 'static-results.json';
  writeFileSync(join('.qa', name), JSON.stringify({ checked_at: new Date().toISOString(), mode, results }, null, 2));
  const failed = results.filter(row => !row.passed).length;
  console.log(`${results.length - failed}/${results.length} checks passed; report: .qa/${name}`);
  if (failed) process.exitCode = 1;
}
