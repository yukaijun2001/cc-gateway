import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFileSync, readdirSync } from 'node:fs';
import { gunzipSync, brotliDecompressSync } from 'node:zlib';

// Opt-in integration check against a built nginx image or the local preview.
// Requests use node:http directly, so proxy variables and automatic response
// decompression cannot hide a wrong MIME type or content-encoding header.
const base = process.env.FRONTEND_DELIVERY_TEST_URL;
const directory = new URL('../../../dist/assets/', import.meta.url);
function get(path, encoding = 'identity') {
  return new Promise((resolve, reject) => {
    const request = http.get(new URL(path, base), { headers: { 'accept-encoding': encoding } }, response => {
      const chunks = [];
      response.on('data', chunk => chunks.push(chunk));
      response.on('end', () => resolve({ status: response.statusCode, headers: response.headers, body: Buffer.concat(chunks) }));
      response.on('error', reject);
    });
    request.on('error', reject);
    request.setTimeout(10_000, () => request.destroy(new Error('Static delivery check timed out')));
  });
}

for (const extension of ['js', 'css']) {
  for (const [accepted, expected] of [['br', 'br'], ['gzip', 'gzip'], ['identity', undefined], ['br;q=0,gzip;q=0', undefined]]) {
    test(`${extension} delivery ${accepted}: decoded bytes, MIME, Vary, immutable cache`, { skip: !base }, async () => {
      const files = readdirSync(directory).filter(name => name.endsWith('.' + extension));
      assert.equal(files.length, 1, 'single application bundle');
      const result = await get('/assets/' + files[0], accepted);
      assert.equal(result.status, 200);
      assert.equal(result.headers['content-encoding'], expected);
      assert.match(result.headers['content-type'], extension === 'js' ? /^application\/javascript/ : /^text\/css/);
      assert.match(result.headers.vary, /Accept-Encoding/i);
      assert.match(result.headers['cache-control'], /max-age=31536000/);
      assert.match(result.headers['cache-control'], /immutable/);
      const decoded = expected === 'br' ? brotliDecompressSync(result.body) : expected === 'gzip' ? gunzipSync(result.body) : result.body;
      assert.deepEqual(decoded, readFileSync(new URL(files[0], directory)));
    });
  }
}
for (const path of ['/', '/admin/accounts', '/index.html', '/build-manifest.json']) {
  test(`${path}: non-stale entry document`, { skip: !base }, async () => {
    const result = await get(path);
    assert.equal(result.status, 200);
    assert.match(result.headers['cache-control'], /no-store/);
  });
}
test('unknown hashed assets are not replaced by SPA HTML', { skip: !base }, async () => {
  assert.equal((await get('/assets/does-not-exist.js', 'br')).status, 404);
});
test('nginx forwards the real authentication-methods API', { skip: !base }, async () => {
  const result = await get('/api/auth/methods');
  assert.equal(result.status, 200);
  assert.match(result.headers['content-type'], /^application\/json/);
  assert.ok(JSON.parse(result.body.toString()));
});
