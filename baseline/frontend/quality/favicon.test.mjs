import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const root = new URL('../../../', import.meta.url);
const image = readFileSync(new URL('baseline/frontend/public/favicon.png', root));
const digest = createHash('sha256').update(image).digest('hex');

test('favicon preserves the supplied transparent 256px PNG byte-for-byte', () => {
  assert.equal(digest, '396314d285fac15a7ba4936fd40d65b9bc90b5754dc83fa55298aeecb73f4242');
  assert.equal(image.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.equal(image.readUInt32BE(16), 256);
  assert.equal(image.readUInt32BE(20), 256);
  assert.equal(image[25], 6, 'RGBA PNG retains transparency');
});

test('source and production HTML use the supplied icon with a cache-busting version', () => {
  const link = `<link rel="icon" type="image/png" sizes="256x256" href="/favicon.png?v=${digest.slice(0, 12)}"`;
  for (const path of ['index.html', 'dist/index.html']) {
    const html = readFileSync(new URL(path, root), 'utf8');
    assert.ok(html.includes(link), path);
    assert.equal((html.match(/rel="icon"/g) ?? []).length, 1);
    assert.ok(!html.includes('/favicon.svg'));
  }
  assert.deepEqual(readFileSync(new URL('dist/favicon.png', root)), image);
});

test('Docker build explicitly includes the replacement icon', () => {
  const source = readFileSync(new URL('docker/web.Dockerfile', root), 'utf8');
  assert.match(source, /COPY baseline\/frontend\/public\/favicon\.png \.\/baseline\/frontend\/public\/favicon\.png/);
});
