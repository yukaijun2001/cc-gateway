import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const root = new URL('../../../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');

test('local start/stop shell scripts parse and retain independent service lifecycle', () => {
  execFileSync('bash', ['-n', new URL('start.sh', root).pathname, new URL('stop.sh', root).pathname]);
  const start = read('start.sh'), stop = read('stop.sh');
  assert.match(start, /PORT="\$\{PORT:-3000\}"/);
  assert.match(start, /LOCAL_API_PORT="\$\{LOCAL_API_PORT:-3001\}"/);
  assert.ok(start.includes('PUBLIC_BASE_URL="${PUBLIC_BASE_URL:-$BASE_URL}"'));
  assert.ok(start.includes('CORS_ORIGINS="${CORS_ORIGINS:-$BASE_URL}"'));
  assert.match(start, /npm --prefix "\$ROOT_DIR\/server" run build/);
  assert.match(start, /npm --prefix "\$APP_DIR" run build/);
  assert.ok(start.indexOf('npm --prefix "$ROOT_DIR/server" run build') < start.indexOf('start_infra || exit 1'));
  assert.match(start, /for package_dir in "\$ROOT_DIR" "\$ROOT_DIR\/server" "\$APP_DIR"/);
  assert.match(start, /JWT_SECRET_FILE="\$DATA_DIR\/\.jwt-secret"/);
  assert.match(start, /flag: 'wx', mode: 0o600/);
  assert.match(start, /"\$\{NODE_ENV:-development\}" != "production"/);
  assert.match(stop, /stop_web\nstop_server\nstop_sidecar\nstop_webhook_receiver\nstop_infra/);
});

test('Vite local proxy preserves SPA callbacks and forwards the existing API/data endpoints', () => {
  const config = read('vite.config.ts');
  for (const path of ['"/api"', '"/v1"', '"/_console/ws"']) assert.ok(config.includes(path), path);
  assert.ok(config.includes('"/api/auth/callback"'));
  assert.ok(config.includes('return "/index.html"'));
  assert.ok(config.includes('healthz$|readyz$|admin/kibana/'));
  assert.ok(config.includes('changeOrigin: false'));
});
