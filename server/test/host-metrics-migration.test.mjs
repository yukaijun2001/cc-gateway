import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';

const before = JSON.parse(await readFile(new URL('./fixtures/host-metrics-before-typescript.json', import.meta.url), 'utf8'));
const after = await readFile(new URL('../dist/domain/host-metrics.js', import.meta.url), 'utf8');
const base = Date.UTC(2026, 9, 30, 1, 2, 3);
let nextFixture = 0;
const clone = value => structuredClone(value);
const jsonLines = rows => rows.map(row => JSON.stringify(row)).join('\n');
const fail = message => { throw new Error(message); };

// Only dependency imports and process/clock globals are substituted. Both
// implementations execute the same frozen platform samples and command outputs.
async function fixture(source, platform = 'linux', env = {}) {
  const state = { now: base, sample: 0, filesFail: false, commands: [], env: { HOST_METRICS_ENABLED: 'true', DOCKER_METRICS_ENABLED: 'false', NETWORK_QUALITY_TARGETS: '127.0.0.1:Local', ...env } };
  const macNet = () => `Name Mtu Network Address Ipkts Ierrs Ibytes Opkts Oerrs Obytes Coll\nlo0 16384 <Link#1> 90 0 9999 90 0 9999 0\nen0 1500 <Link#4> aa:bb 10 1 ${1000 + state.sample * 400} 20 2 ${2000 + state.sample * 600} 0\nen0 1500 192.0.2 192.0.2.2 10 1 1000 20 2 2000 0\nbridge0 1500 <Link#5> 3 0 200 4 0 300 0`;
  const mem = 'MemTotal: 8192 kB\nMemAvailable: 4096 kB\nCached: 32 kB\nBuffers: 16 kB\nSReclaimable: 8 kB\nAnonPages: 24 kB\nShmem: 4 kB\nDirty: 2 kB\nWriteback: 1 kB\nSwapTotal: 1024 kB\nSwapFree: 256 kB\nmalformed\n';
  const read = async name => {
    if (state.filesFail) throw new Error('fixture inaccessible');
    if (name === '/proc/meminfo') return mem;
    if (name === '/proc/net/dev') return `Inter-| Receive | Transmit\n face |bytes packets errs drop fifo frame compressed multicast|bytes packets errs drop fifo colls carrier compressed\n lo: 99999 99 0 0 0 0 0 0 99999 99 0 0 0 0 0 0\n eth0: ${1000 + state.sample * 500} ${10 + state.sample * 3} 1 2 0 0 0 0 ${2000 + state.sample * 1000} ${20 + state.sample * 4} 3 4 0 0 0 0`;
    if (name === '/proc/diskstats') return `8 0 sda ${10 + state.sample * 2} 0 ${100 + state.sample * 10} ${20 + state.sample * 6} ${20 + state.sample * 4} 0 ${200 + state.sample * 20} ${30 + state.sample * 8} 0 ${40 + state.sample * 12} ${50 + state.sample * 16}\n8 1 sda1 999 0 999 999 999 0 999 999 0 999 999\n7 0 loop0 999 0 999 999 999 0 999 999 0 999 999`;
    if (name === '/proc/net/tcp') return 'header\n 0: local remote 01\n 1: local remote 06\n';
    if (name === '/proc/net/tcp6') return 'header\n 0: local remote 01\n';
    throw new Error(`Unexpected read ${name}`);
  };
  state.execute = async (file, args) => {
    if (file === 'sysctl') return { stdout: 'total = 1024.00M used = 256.00M free = 768.00M', stderr: '' };
    if (file === 'netstat' && args[0] === '-ibn') return { stdout: macNet(), stderr: '' };
    if (file === 'netstat' && args[0] === '-an') return { stdout: 'tcp connection ESTABLISHED\ntcp connection TIME_WAIT\n', stderr: '' };
    if (file === 'ping') return { stdout: '3 packets transmitted, 3 received, 0% packet loss\nrtt min/avg/max/mdev = 1.0/2.0/3.0/0.5 ms', stderr: '' };
    throw new Error(`Unexpected command ${file} ${args.join(' ')}`);
  };
  const execute = async (file, args, options) => { state.commands.push({ file, args, options }); return state.execute(file, args, options); };
  class Clock extends Date { constructor(...args) { super(...(args.length ? args : [state.now])); } static now() { return state.now; } }
  const dependencies = {
    os: { cpus: () => [0, 1].map(() => ({ times: { user: 100 + state.sample * 20, nice: 10, sys: 50 + state.sample * 10, idle: 840 + state.sample * 70, irq: 0 } })), loadavg: () => [1, 2, 3], totalmem: () => 8 * 1024 * 1024, freemem: () => 2 * 1024 * 1024, hostname: () => 'fixture-host', platform: () => platform, release: () => 'fixture-release', arch: () => 'arm64', uptime: () => 86400.99 },
    path, execFile: execute, promisify: fn => fn, readFile: read, readdir: async () => state.filesFail ? fail('fd unavailable') : ['0', '1', '2', '3'], statfs: async () => state.filesFail ? fail('statfs unavailable') : ({ blocks: 1000, bavail: 250, bsize: 4096 }),
    process: { platform, env: state.env, cwd: () => '/fixture/project' }, Date: Clock,
    fetch: (...args) => state.fetch ? state.fetch(...args) : fail('Unexpected network access'), AbortSignal,
  };
  const key = `__hostMetricsFixture${++nextFixture}`;
  globalThis[key] = dependencies;
  const code = `const {os,path,execFile,promisify,readFile,readdir,statfs,process,Date,fetch,AbortSignal} = globalThis[${JSON.stringify(key)}];\n` + source.replace(/^import .* from ["']node:[^"']+["'];\r?\n/gm, '');
  try { return { api: await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`), state }; }
  finally { delete globalThis[key]; }
}

async function differential(run, platform = 'linux', env = {}) {
  const outputs = [];
  for (const source of [before, after]) outputs.push(await run(await fixture(source, platform, env)));
  assert.deepEqual(outputs[1], outputs[0]);
  return outputs[1];
}

test('host enabled flags, disabled DTOs and macOS Link row parser retain exact results', async () => {
  const outputs = await differential(async ({ api }) => ({
    flags: [undefined, '', '0', 'false', '1', 'true', 'YES', ' on ', 'off'].flatMap(value => ['production', 'test'].map(NODE_ENV => api.hostMetricsEnabled({ NODE_ENV, HOST_METRICS_ENABLED: value }))),
    host: await api.hostMetricsView(), network: await api.networkQualityView(),
    netstat: [...api.parseNetstatMac('Name Mtu Network Address Ipkts Ierrs Ibytes Opkts Oerrs Obytes Coll\nen0 1500 <Link#4> aa:bb 10 1 1000 20 2 2000 0\nbridge0 1500 <Link#5> 3 0 200 4 0 300 0\nlo0 1500 <Link#1> 9 0 900 9 0 900 0\nen0 1500 192.0.2 192.0.2.2 999 0 999 999 0 999 0\nbad line')],
  }), 'darwin', { HOST_METRICS_ENABLED: 'false', HOST_METRICS_SCOPE: 'container' });
  assert.equal(outputs.host.current.host.scope, 'container');
  assert.equal(outputs.host.current.containers.reason, 'host_metrics_disabled');
  assert.deepEqual(outputs.netstat.map(([name]) => name), ['en0', 'bridge0']);
  assert.equal(outputs.netstat[1][1].rxBytes, 200);
});

test('Linux CPU, proc memory/network/disk/TCP, unavailable values and history match across intervals', async () => {
  const rows = await differential(async ({ api, state }) => {
    const values = [await api.hostMetricsView()];
    state.now += 2000; state.sample++;
    values.push(await api.hostMetricsView());
    state.now += 100; values.push(await api.hostMetricsView());
    state.now += 2 * 60 * 60 * 1000 + 1; state.sample++; state.filesFail = true;
    values.push(await api.hostMetricsView());
    return values;
  });
  assert.equal(rows[0].current.host.network.rxBytesPerSec, null);
  assert.equal(rows[1].current.host.network.rxBytesPerSec, 250);
  assert.equal(rows[1].current.host.diskIo.readBytesPerSec, 2560);
  assert.equal(rows[1].current.host.cpu.usagePercent, 30);
  assert.equal(rows[1].current.host.tcp.currEstab, 2);
  assert.equal(rows[1].current.host.memory.cachedBytes, 32768);
  assert.equal(rows[1].current.host.memory.swap.usagePercent, 75);
  assert.equal(rows[2].series.length, 2);
  assert.equal(rows[3].series.length, 1);
  assert.equal(rows[3].current.host.disk, null);
  assert.equal(rows[3].current.host.network.rxBytes, null);
  assert.equal(rows[3].current.host.tcp.currEstab, null);
});

test('macOS netstat/sysctl command contract, rates, swap and unsupported disk values match', async () => {
  const result = await differential(async ({ api, state }) => {
    const first = await api.hostMetricsView(); state.now += 2000; state.sample++;
    const second = await api.hostMetricsView();
    return { first, second, commands: state.commands };
  }, 'darwin');
  assert.equal(result.first.current.host.network.rxBytes, 1200);
  assert.equal(result.second.current.host.network.rxBytesPerSec, 200);
  assert.equal(result.second.current.host.network.rxDropped, null);
  assert.equal(result.second.current.host.memory.swap.usedBytes, 256 * 1024 * 1024);
  assert.equal(result.second.current.host.diskIo.reason, 'disk_counters_unsupported');
  assert.deepEqual(result.commands.map(row => row.file), ['sysctl', 'netstat', 'netstat', 'sysctl', 'netstat', 'netstat']);
});

test('metrics cache retains TTL, identity/scope guards, fallback and cache outage behavior', async () => {
  const result = await differential(async ({ api, state }) => {
    const events = [], rows = [];
    let stored = null, broken = false;
    const cache = { get: async key => { events.push(['get', key]); if (broken) throw new Error('cache down'); return stored; }, set: async (key, value, ttl) => { events.push(['set', key, ttl]); if (broken) throw new Error('cache down'); stored = value; } };
    const initial = await api.hostMetricsView({ cache }); rows.push(clone(initial));
    state.now += 500; const hit = await api.hostMetricsView({ cache }); assert.equal(hit, stored); rows.push(clone(hit));
    state.now += 500; rows.push(clone(await api.hostMetricsView({ cache })));
    for (const field of ['hostname', 'scope', 'available']) {
      stored = clone(stored); stored.current.host[field] = field === 'available' ? false : 'other';
      rows.push(clone(await api.hostMetricsView({ cache })));
    }
    stored = { ...stored, series: 'invalid' }; rows.push(clone(await api.hostMetricsView({ cache })));
    stored = { ...stored, generated_at: new Date(state.now + 100).toISOString() }; rows.push(clone(await api.hostMetricsView({ cache })));
    broken = true; rows.push(clone(await api.hostMetricsView({ cache })));
    return { events, rows };
  }, 'linux', { HOST_METRICS_SCOPE: 'container' });
  assert.equal(result.events.filter(row => row[0] === 'get').length, 9);
  assert.equal(result.events.filter(row => row[0] === 'set').length, 8);
  assert.ok(result.events.filter(row => row[0] === 'set').every(row => row[1] === 'host-metrics:v1:fixture-host:container' && row[2] === 1000));
  assert.equal(result.rows.at(-1).current.host.available, true);
});

test('Docker CLI parsing, rates, stopped containers, partial errors and command limits match', async () => {
  const result = await differential(async ({ api, state }) => {
    let failure = '';
    const hostExecute = state.execute;
    state.execute = async (file, args, options) => {
      if (file !== '/fixture/docker') return hostExecute(file, args, options);
      if (failure === 'ps') throw Object.assign(new Error('ps failed'), { stderr: 'daemon unavailable' });
      if (args[0] === 'ps') return { stdout: jsonLines([{ ID: 'a', Names: 'running', State: 'running' }, { ID: 'b', Names: 'stopped', State: 'exited' }, { ID: 'c', Names: 'missing', State: 'running' }]) + '\nnot json\n', stderr: '' };
      if (failure === 'stats') throw Object.assign(new Error('stats failed'), { stderr: 'stats unavailable' });
      return { stdout: jsonLines([{ ID: 'a', Name: 'running', CPUPerc: '12.5%', MemUsage: '2MiB / 8MiB', MemPerc: '25%', NetIO: `${1 + state.sample}MB / ${2 + state.sample}MB`, BlockIO: '2kB / 4KiB', PIDs: '3' }]), stderr: '' };
    };
    const rows = [(await api.hostMetricsView()).current.containers];
    state.now += 2000; state.sample++;
    rows.push((await api.hostMetricsView()).current.containers);
    failure = 'stats'; rows.push((await api.hostMetricsView()).current.containers);
    failure = 'ps'; rows.push((await api.hostMetricsView()).current.containers);
    return { rows, commands: state.commands.filter(row => row.file === '/fixture/docker') };
  }, 'linux', { DOCKER_METRICS_ENABLED: 'yes', DOCKER_BIN: '/fixture/docker' });
  assert.equal(result.rows[0].partial, true);
  assert.equal(result.rows[0].containers[0].memory_used_bytes, 2 * 1024 * 1024);
  assert.equal(result.rows[1].containers[0].rxBytesPerSec, 500000);
  assert.equal(result.rows[1].containers[1].stats_error, 'container_not_running');
  assert.equal(result.rows[2].reason, 'docker_stats_unavailable');
  assert.equal(result.rows[3].error, 'daemon unavailable');
  assert.deepEqual(result.commands[0], { file: '/fixture/docker', args: ['ps', '-a', '--format', '{{json .}}'], options: { timeout: 2500, maxBuffer: 4 * 1024 * 1024 } });
});

test('Docker read-only API uses real loopback HTTP and preserves auth, paths, deltas and failures', async t => {
  let phase = 0, requests = [];
  const server = http.createServer((req, res) => {
    requests.push({ method: req.method, url: req.url, authorization: req.headers.authorization });
    res.setHeader('content-type', 'application/json');
    if (phase === 2) { res.end('{}'); return; }
    if (phase === 3) { res.statusCode = 503; res.end('{}'); return; }
    if (req.url === '/containers/json?all=1') { res.end(JSON.stringify([{ Id: 'aaaaaaaaaaaa123', Names: ['/running'], State: 'running', Created: 1700000000 }, { Id: 'bbbbbbbbbbbb123', Names: ['/stopped'], State: 'exited' }, { Id: 'cccccccccccc123', State: 'running' }])); return; }
    if (req.url.startsWith('/containers/cccc')) { res.statusCode = 500; res.end('{}'); return; }
    res.end(JSON.stringify({ cpu_stats: { cpu_usage: { total_usage: 300 }, system_cpu_usage: 1000, online_cpus: 4 }, precpu_stats: { cpu_usage: { total_usage: 100 }, system_cpu_usage: 200 }, memory_stats: { usage: 2048, limit: 4096, stats: { inactive_file: 512, cache: 1000 } }, networks: { eth0: { rx_bytes: 1000 + phase * 1000, tx_bytes: 2000 + phase * 2000 } }, blkio_stats: { io_service_bytes_recursive: [{ op: 'Read', value: 512 }, { op: 'Write', value: 1024 }] }, pids_stats: { current: 3 } }));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => { server.closeAllConnections(); server.close(resolve); }));
  const url = `http://127.0.0.1:${server.address().port}`;
  const result = await differential(async ({ api, state }) => {
    state.fetch = fetch; phase = 0; requests = [];
    const rows = [(await api.hostMetricsView()).current.containers];
    phase = 1; state.now += 2000; rows.push((await api.hostMetricsView()).current.containers);
    phase = 2; rows.push((await api.hostMetricsView()).current.containers);
    phase = 3; rows.push((await api.hostMetricsView()).current.containers);
    return { rows, requests: clone(requests) };
  }, 'linux', { DOCKER_METRICS_ENABLED: 'true', DOCKER_METRICS_URL: url, DOCKER_METRICS_TOKEN: 'fixture-only-token' });
  assert.equal(result.rows[0].containers[0].cpu_percent, 100);
  assert.equal(result.rows[0].containers[0].memory_used_bytes, 1536);
  assert.equal(result.rows[1].containers[0].rxBytesPerSec, 500);
  assert.equal(result.rows[0].containers[1].stats_error, 'container_not_running');
  assert.equal(result.rows[0].containers[2].stats_error, 'docker_api_http_500');
  assert.equal(result.rows[2].error, 'docker_api_invalid_container_list');
  assert.equal(result.rows[3].error, 'docker_api_http_503');
  assert.ok(result.requests.every(row => row.method === 'GET' && row.authorization === 'Bearer fixture-only-token'));
  assert.equal(result.requests.filter(row => row.url.includes('bbbb')).length, 0);
});

test('network quality Linux/macOS ping arguments, partial-loss errors, history and traceroute match', async () => {
  for (const platform of ['linux', 'darwin']) {
    const result = await differential(async ({ api, state }) => {
      state.execute = async (file, args) => {
        const target = args.at(-1);
        if (file === 'traceroute') {
          if (target === '127.0.0.2') throw new Error('fixture trace unavailable');
          return { stdout: 'traceroute to local\n 1 127.0.0.1 0.5 ms\n 2 *\n', stderr: '' };
        }
        if (target === '127.0.0.2') throw Object.assign(new Error('partial loss'), { stdout: '3 packets transmitted, 2 received, 33.3% packet loss\nrtt min/avg/max/mdev = 1.0/210.0/300.0/5.0 ms' });
        return { stdout: '3 packets transmitted, 3 packets received, 0% packet loss\nround-trip min/avg/max/stddev = 1.0/2.0/3.0/0.5 ms', stderr: '' };
      };
      const first = await api.networkQualityView();
      await new Promise(resolve => setImmediate(resolve));
      state.now += 5000;
      const second = await api.networkQualityView();
      state.now += 2 * 60 * 60 * 1000 + 1;
      const third = await api.networkQualityView();
      return { first, second, third, commands: state.commands };
    }, platform, { NETWORK_QUALITY_TARGETS: '127.0.0.1:Local:one,127.0.0.2:Local two', NETWORK_QUALITY_TRACEROUTE_ENABLED: 'true', NETWORK_QUALITY_PING_INTERVAL_MS: '1', NETWORK_QUALITY_TRACEROUTE_INTERVAL_MS: '1' });
    assert.equal(result.first.ping.results[0].quality, 'ok');
    assert.equal(result.first.ping.results[1].quality, 'degraded');
    assert.equal(result.first.ping.results[0].label, 'Local:one');
    assert.equal(result.second.traceroutes[0].hops[0].latencyMs, 0.5);
    assert.equal(result.second.traceroutes[1].error, 'fixture trace unavailable');
    assert.equal(result.third.pingSeries.length, 1);
    assert.equal(result.first.pingIntervalMs, 5000);
    assert.equal(result.first.tracerouteIntervalMs, 60000);
    assert.deepEqual(result.commands[0].args, ['-c', '3', '-W', platform === 'darwin' ? '1000' : '1', '127.0.0.1']);
  }
});

test('compiled host metrics collects actual local operating-system data without Docker or probes', async () => {
  const original = { HOST_METRICS_ENABLED: process.env.HOST_METRICS_ENABLED, DOCKER_METRICS_ENABLED: process.env.DOCKER_METRICS_ENABLED };
  process.env.HOST_METRICS_ENABLED = 'true'; process.env.DOCKER_METRICS_ENABLED = 'false';
  try {
    const api = await import('../dist/domain/host-metrics.js');
    const view = await api.hostMetricsView();
    assert.equal(view.current.host.available, true);
    assert.ok(view.current.host.cpu.coreCount > 0);
    assert.ok(view.current.host.memory.totalBytes > 0);
    assert.ok(view.current.host.hostname.length > 0);
    assert.equal(view.current.containers.reason, 'docker_metrics_disabled');
    assert.ok(view.series.length > 0);
    assert.equal(new Date(view.generated_at).toISOString(), view.generated_at);
  } finally { for (const [key, value] of Object.entries(original)) if (value === undefined) delete process.env[key]; else process.env[key] = value; }
});
