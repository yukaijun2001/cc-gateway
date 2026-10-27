import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const script = fileURLToPath(new URL('../scripts/redpanda-init.sh', import.meta.url));
const mock = `#!/bin/sh
set -eu
printf '%s\\n' "$*" >> "$MOCK_STATE/calls"
case "$1 $2" in
  'cluster info')
    [ "$MOCK_MODE" != cluster-failure ] || exit 20
    ;;
  'topic describe')
    if [ "$MOCK_MODE" = existing ]; then exit 0; fi
    if [ -f "$MOCK_STATE/created" ] && [ "$MOCK_MODE" != verify-failure ]; then exit 0; fi
    exit 21
    ;;
  'topic create')
    [ "$MOCK_MODE" != create-failure ] || exit 22
    touch "$MOCK_STATE/created"
    ;;
  *) exit 99 ;;
esac
`;

function run({ mode = 'new', topic } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'redpanda-init-test-'));
  try {
    const bin = join(root, 'bin');
    mkdirSync(bin);
    writeFileSync(join(bin, 'rpk'), mock, { mode: 0o755 });
    const env = { ...process.env, PATH: `${bin}:${process.env.PATH}`, MOCK_STATE: root, MOCK_MODE: mode };
    delete env.KAFKA_TOPIC;
    if (topic !== undefined) env.KAFKA_TOPIC = topic;
    const result = spawnSync('/bin/sh', [script], { env, encoding: 'utf8', timeout: 5000 });
    assert.ifError(result.error);
    return {
      ...result,
      calls: existsSync(join(root, 'calls')) ? readFileSync(join(root, 'calls'), 'utf8').trimEnd().split('\n') : [],
    };
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

const info = 'cluster info --brokers redpanda:9092';
const describe = topic => `topic describe ${topic} --brokers redpanda:9092`;
const create = topic => `topic create ${topic} --brokers redpanda:9092 --partitions 1 --replicas 1`;

test('creates a missing local topic and verifies it before succeeding', () => {
  const result = run({ topic: 'console.events-01' });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(result.calls, [info, describe('console.events-01'), create('console.events-01'), describe('console.events-01')]);
});

test('retains an existing topic without creating, deleting, or resetting it', () => {
  const result = run({ mode: 'existing', topic: 'existing-topic' });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(result.calls, [info, describe('existing-topic')]);
  assert.match(result.stdout, /already exists; retained/);
});

test('cluster connection failure stops before topic mutation', () => {
  const result = run({ mode: 'cluster-failure' });
  assert.notEqual(result.status, 0);
  assert.deepEqual(result.calls, [info]);
});

test('failed creation is a failure and does not continue to verification', () => {
  const result = run({ mode: 'create-failure' });
  assert.notEqual(result.status, 0);
  assert.deepEqual(result.calls, [info, describe('claude-console.events'), create('claude-console.events')]);
});

test('failed post-create verification does not report successful initialization', () => {
  const result = run({ mode: 'verify-failure' });
  assert.notEqual(result.status, 0);
  assert.deepEqual(result.calls, [info, describe('claude-console.events'), create('claude-console.events'), describe('claude-console.events')]);
});

for (const topic of [undefined, '']) {
  test(`uses the default topic when KAFKA_TOPIC is ${topic === undefined ? 'unset' : 'empty'}`, () => {
    const result = run({ topic });
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(result.calls, [info, describe('claude-console.events'), create('claude-console.events'), describe('claude-console.events')]);
  });
}

test('accepts valid symbols and the 249-character boundary', () => {
  for (const topic of ['A_Z.0-9', 'a'.repeat(249)]) {
    const result = run({ topic });
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(result.calls, [info, describe(topic), create(topic), describe(topic)]);
  }
});

for (const topic of ['.', '..', '-topic', 'with space', 'path/topic', 'semi;colon', 'line\nbreak', '中文', 'a'.repeat(250)]) {
  test(`rejects invalid topic ${JSON.stringify(topic.length > 20 ? `${topic.slice(0, 8)}… (${topic.length} characters)` : topic)} before calling rpk`, () => {
    const result = run({ topic });
    assert.notEqual(result.status, 0);
    assert.deepEqual(result.calls, []);
    assert.match(result.stderr, /Invalid local Kafka topic name|exceeds 249 characters/);
  });
}
