import type { NullableNumber, CpuTimes, NetworkCounters, DiskCounters, DockerCliRow, DockerApiStats, DockerApiContainer, ContainerMetrics, ContainerRow, ContainerPrevious, ContainerView, PingResult, TracerouteResult, MetricsCache } from './host-metrics-contracts.js';
const errorFields = (cause: unknown) => cause as { message?: unknown; stdout?: unknown; stderr?: unknown } | null | undefined;
import os from "node:os";
import path from "node:path";
import { execFile } from "node:child_process";
import { readFile, readdir, statfs } from "node:fs/promises";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const LINUX = process.platform === "linux";
const MAC = process.platform === "darwin";
const history: ReturnType<typeof toSeriesPoint>[] = [];
const pingHistory: {sampledAtMs: number; results: PingResult[]}[] = [];
const previousContainers = new Map<string, ContainerPrevious>();
const METRICS_CACHE_TTL_MS = 1000;
let previousCpu: CpuTimes[] | null = null;
let previousNet: NetworkCounters | null = null;
let previousDisk: DiskCounters | null = null;
let previousSampleAt = 0;
let traceroutes: TracerouteResult[] = [];
let tracerouteStartedAt = 0;
let tracerouteRunning = false;

const number = (value: unknown, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

function enabled(value: unknown, fallback: boolean) {
  if (value === undefined || value === "") return fallback;
  return ["1", "true", "yes", "on"].includes(String(value).trim().toLowerCase());
}

function dockerMetricsEnabled(env = process.env) {
  // Keep the adapter opt-in for unit-test and host-only installations. The
  // project launcher enables it when the local Docker CLI is available; a
  // deployment can explicitly disable it with DOCKER_METRICS_ENABLED=false.
  return enabled(env.DOCKER_METRICS_ENABLED, false);
}

function dockerBinary(env = process.env) {
  return String(env.DOCKER_BIN || "docker").trim() || "docker";
}

function parseDockerNumber(value: unknown) {
  if (value == null || !/^[\s0-9.eE+%-]+$/.test(String(value))) return null;
  const n = Number(String(value).replace(/%/g, "").trim());
  return Number.isFinite(n) ? n : null;
}

function parseBytes(value: unknown) {
  const match = /^\s*([0-9.]+)\s*([KMGTPE]?i?B)?\s*$/i.exec(String(value ?? ""));
  if (!match) return null;
  const unit = String(match[2] || "B").toUpperCase();
  const exponent = unit === "B" ? 0 : Math.max(0, "KMGTPE".indexOf(unit[0]!) + 1);
  return Number(match[1]) * (unit.includes("IB") ? 1024 ** exponent : 1000 ** exponent);
}

function parsePercent(value: unknown) {
  const n = parseDockerNumber(value);
  return n == null ? null : Math.max(0, n);
}

function parseMemoryPair(value: unknown) {
  const [used, limit] = String(value ?? "").split("/").map((part) => part.trim());
  return { usedBytes: parseBytes(used), limitBytes: parseBytes(limit) };
}

function parseDockerJsonLines(stdout: unknown): DockerCliRow[] {
  return String(stdout || "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map((line) => {
    try { return JSON.parse(line); } catch { return null; }
  }).filter(Boolean);
}

function containerView(row: ContainerRow, source: string): ContainerView {
  const now = Date.now();
  const key = `${source}:${row.id}`;
  const previous = previousContainers.get(key);
  const elapsed = previous ? (now - previous.at) / 1000 : 0;
  const rate = (field: "network_rx_bytes" | "network_tx_bytes") => row.available && previous && elapsed > 0 && row[field] != null && previous[field] != null && row[field] >= previous[field]
    ? (row[field] - previous[field]) / elapsed : null;
  const view = {
    ...row,
    cpuPercent: row.cpu_percent,
    memoryUsedBytes: row.memory_used_bytes,
    memoryLimitBytes: row.memory_limit_bytes,
    memoryPercent: row.memory_percent,
    rxBytesPerSec: rate("network_rx_bytes"),
    txBytesPerSec: rate("network_tx_bytes"),
  };
  if (row.available) previousContainers.set(key, { at: now, network_rx_bytes: row.network_rx_bytes, network_tx_bytes: row.network_tx_bytes });
  else previousContainers.delete(key);
  for (const [id, sample] of previousContainers) if (now - sample.at > 10 * 60 * 1000) previousContainers.delete(id);
  return view;
}

function containersResult(containers: ContainerView[], adapter: string) {
  const running = containers.filter((row) => row.state === "running");
  const failed = running.filter((row) => !row.available);
  const available = !running.length || failed.length < running.length;
  return {
    available, containers, collected_at: new Date().toISOString(), adapter,
    partial: failed.length > 0 || containers.some((row) => row.partial),
    ...(!available ? { reason: "docker_stats_unavailable" } : {}),
  };
}

async function dockerContainersSnapshot() {
  if (!dockerMetricsEnabled()) return { available: false, containers: [], reason: "docker_metrics_disabled" };
  const apiUrl = String(process.env.DOCKER_METRICS_URL || "").trim();
  if (apiUrl) return dockerApiContainersSnapshot(apiUrl);
  const docker = dockerBinary();
  try {
    const { stdout: ps } = await execFileAsync(docker, ["ps", "-a", "--format", "{{json .}}"], { timeout: 2500, maxBuffer: 4 * 1024 * 1024 });
    const listed = parseDockerJsonLines(ps);
    let stats = "", statsError: string | null = null;
    try {
      ({ stdout: stats } = await execFileAsync(docker, ["stats", "--no-stream", "--all", "--format", "{{json .}}"], { timeout: 5000, maxBuffer: 8 * 1024 * 1024 }));
    } catch (cause) {
      statsError = String(errorFields(cause)?.stderr || errorFields(cause)?.message || "docker_stats_failed").trim().slice(0, 200);
    }
    const statRows = parseDockerJsonLines(stats);
    const byName = new Map(statRows.map((row) => [String(row.Name || row.ID || ""), row]));
    const byId = new Map(statRows.map((row) => [String(row.ID || ""), row]));
    const containers = listed.map((row) => {
      const id = String(row.ID || row.Id || "");
      const name = String(row.Names || row.Name || id);
      const state = String(row.State || "unknown").toLowerCase();
      const stat = state === "running" ? (byName.get(name) || byId.get(id) || {}) : {};
      const memory = parseMemoryPair(stat.MemUsage);
      const network = String(stat.NetIO || "").split("/").map((part) => part.trim());
      const block = String(stat.BlockIO || "").split("/").map((part) => part.trim());
      const cpuPercent = parsePercent(stat.CPUPerc);
      const available = state === "running" && cpuPercent != null && memory.usedBytes != null && memory.limitBytes != null;
      return containerView({
        id,
        name,
        image: String(row.Image || ""),
        command: String(row.Command || ""),
        state,
        status: String(row.Status || ""),
        created_at: row.CreatedAt || null,
        available,
        ...(!available ? { stats_error: state === "running" ? (statsError || "docker_stats_missing") : "container_not_running" } : {}),
        cpu_percent: cpuPercent,
        memory_used_bytes: memory.usedBytes,
        memory_limit_bytes: memory.limitBytes,
        memory_percent: parsePercent(stat.MemPerc),
        network_rx_bytes: parseBytes(network[0]),
        network_tx_bytes: parseBytes(network[1]),
        block_read_bytes: parseBytes(block[0]),
        block_write_bytes: parseBytes(block[1]),
        pids: parseDockerNumber(stat.PIDs),
        collected_at: new Date().toISOString(),
      }, `cli:${docker}`);
    });
    return containersResult(containers, "docker-cli");
  } catch (cause) {
    const message = String(errorFields(cause)?.stderr || errorFields(cause)?.message || "docker_metrics_failed").trim().slice(0, 500);
    return { available: false, containers: [], reason: "docker_unavailable", error: message, adapter: "docker-cli" };
  }
}

function dockerApiHeaders(): Record<string, string> {
  const token = String(process.env.DOCKER_METRICS_TOKEN || "").trim();
  return token ? { authorization: `Bearer ${token}` } : {};
}

async function dockerApiGet(baseUrl: string, pathname: string): Promise<unknown> {
  const url = new URL(pathname, baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`);
  const response = await fetch(url, {
    method: "GET",
    headers: dockerApiHeaders(),
    signal: AbortSignal.timeout(4500),
  });
  if (!response.ok) throw new Error(`docker_api_http_${response.status}`);
  return response.json();
}

function dockerApiStatsRow(container: DockerApiContainer, stats: DockerApiStats | null | undefined, source: string, statsError: string | null = null) {
  const realNumber = (value: unknown) => typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
  const cpu = stats?.cpu_stats || {};
  const previousCpu = stats?.precpu_stats || {};
  const cpuValues = [cpu?.cpu_usage?.total_usage, previousCpu?.cpu_usage?.total_usage, cpu?.system_cpu_usage, previousCpu?.system_cpu_usage].map(realNumber);
  const cpuCount = realNumber(cpu?.online_cpus) || cpu?.cpu_usage?.percpu_usage?.length || null;
  const cpuDelta = (cpuValues[0] as number) - (cpuValues[1] as number);
  const systemDelta = (cpuValues[2] as number) - (cpuValues[3] as number);
  const cpuPercent = cpuValues.every((value) => value != null) && cpuCount && cpuDelta >= 0 && systemDelta > 0 ? (cpuDelta / systemDelta) * cpuCount * 100 : null;
  const memoryStats = stats?.memory_stats || {};
  const cache = number(memoryStats?.stats?.inactive_file) || number(memoryStats?.stats?.cache);
  const memoryUsed = realNumber(memoryStats.usage) == null ? null : Math.max(0, (memoryStats.usage as number) - cache);
  const memoryLimit = realNumber(memoryStats.limit);
  const networks = stats?.networks && typeof stats.networks === "object" ? Object.values(stats.networks) : null;
  const networkBytes = (field: string) => networks && networks.every((row) => realNumber(row?.[field]) != null) ? networks.reduce((total, row) => total + row[field]!, 0) : null;
  const blockRows = stats?.blkio_stats?.io_service_bytes_recursive;
  const bytesFor = (ops: string) => Array.isArray(blockRows) ? blockRows.filter((row) => String(row.op || "").toLowerCase() === ops)
    .reduce((total, row) => total + number(row.value), 0) : null;
  const available = cpuPercent != null && memoryUsed != null && memoryLimit != null;
  const metrics = {
    cpu_percent: cpuPercent,
    memory_used_bytes: memoryUsed,
    memory_limit_bytes: memoryLimit,
    memory_percent: (memoryLimit as number) > 0 && memoryUsed != null ? memoryUsed / memoryLimit! * 100 : null,
    network_rx_bytes: networkBytes("rx_bytes"),
    network_tx_bytes: networkBytes("tx_bytes"),
    block_read_bytes: bytesFor("read"),
    block_write_bytes: bytesFor("write"),
    pids: realNumber(stats?.pids_stats?.current),
  };
  const missing = Object.keys(metrics).filter((key) => metrics[key as keyof ContainerMetrics] == null);
  return containerView({
    id: String(container.Id || "").slice(0, 12),
    name: String(container.Names?.[0] || container.Id || "").replace(/^\//, ""),
    image: String(container.Image || ""),
    command: String(container.Command || ""),
    state: String(container.State || "unknown").toLowerCase(),
    status: String(container.Status || ""),
    compose_project: container.Labels?.["com.docker.compose.project"] || null,
    compose_service: container.Labels?.["com.docker.compose.service"] || null,
    created_at: container.Created ? new Date(number(container.Created) * 1000).toISOString() : null,
    available,
    partial: missing.length > 0,
    missing_metrics: missing,
    ...(!available || statsError ? { stats_error: statsError || "docker_stats_missing" } : {}),
    ...metrics,
    collected_at: new Date().toISOString(),
  }, source);
}

/**
 * Read-only Docker Engine API adapter used in container deployments. The URL
 * should point at an allow-listed socket proxy (GET only), not the raw Docker
 * socket: Docker's socket grants control of the host even when mounted ro.
 */
async function dockerApiContainersSnapshot(baseUrl: string) {
  try {
    const listed = await dockerApiGet(baseUrl, "/containers/json?all=1");
    if (!Array.isArray(listed)) throw new Error("docker_api_invalid_container_list");
    const containers = await Promise.all(listed.map(async (container) => {
      if (String(container.State || "").toLowerCase() !== "running") return dockerApiStatsRow(container, {}, baseUrl, "container_not_running");
      try {
        const stats = await dockerApiGet(baseUrl, `/containers/${encodeURIComponent(container.Id as string)}/stats?stream=false`);
        return dockerApiStatsRow(container, stats as DockerApiStats, baseUrl);
      } catch (cause) {
        return dockerApiStatsRow(container, {}, baseUrl, String(errorFields(cause)?.message || "stats_unavailable").slice(0, 200));
      }
    }));
    return containersResult(containers, "docker-engine-readonly-api");
  } catch (cause) {
    const message = String(errorFields(cause)?.message || "docker_metrics_failed").trim().slice(0, 500);
    return { available: false, containers: [], reason: "docker_unavailable", error: message, adapter: "docker-engine-readonly-api" };
  }
}

export function hostMetricsEnabled(env = process.env) {
  return enabled(env.HOST_METRICS_ENABLED, env.NODE_ENV !== "production");
}

function cpuTimes() {
  return os.cpus().map((cpu) => {
    const times = cpu.times || {};
    const idle = number(times.idle);
    const total = number(times.user) + number(times.nice) + number(times.sys) + idle + number(times.irq);
    return { idle, total, user: number(times.user) + number(times.nice), sys: number(times.sys), irq: number(times.irq) };
  });
}

function cpuSnapshot(now: number) {
  const current = cpuTimes();
  const previous = previousCpu;
  let perCorePercent;
  let breakdown;
  let usagePercent;
  if (previous && current.length && previous.length === current.length && current[0]!.total > previous[0]!.total) {
    perCorePercent = current.map((row, index) => {
      const total = row.total - previous[index]!.total;
      return total > 0 ? Math.max(0, Math.min(100, (1 - (row.idle - previous[index]!.idle) / total) * 100)) : 0;
    });
    const sum = (field: keyof CpuTimes) => current.reduce((total, row, index) => total + Math.max(0, row[field] - previous[index]![field]), 0);
    const total = current.reduce((total, row, index) => total + Math.max(0, row.total - previous[index]!.total), 0);
    const user = sum("user"), sys = sum("sys"), irq = sum("irq");
    const idle = current.reduce((total, row, index) => total + Math.max(0, row.idle - previous[index]!.idle), 0);
    usagePercent = total > 0 ? (total - idle) / total * 100 : 0;
    breakdown = {
      userPercent: total > 0 ? user / total * 100 : 0,
      systemPercent: total > 0 ? sys / total * 100 : 0,
      irqPercent: total > 0 ? irq / total * 100 : 0,
      iowaitPercent: null,
      stealPercent: null,
      idlePercent: total > 0 ? idle / total * 100 : 100,
    };
  } else {
    perCorePercent = [];
    usagePercent = 0;
    let user = 0, sys = 0, irq = 0, idle = 0, total = 0;
    for (const row of current) {
      total += row.total; user += row.user; sys += row.sys; irq += row.irq; idle += row.idle;
      perCorePercent.push(row.total > 0 ? Math.max(0, Math.min(100, (1 - row.idle / row.total) * 100)) : 0);
    }
    usagePercent = total > 0 ? (total - idle) / total * 100 : 0;
    breakdown = {
      userPercent: total > 0 ? user / total * 100 : 0,
      systemPercent: total > 0 ? sys / total * 100 : 0,
      irqPercent: total > 0 ? irq / total * 100 : 0,
      iowaitPercent: null,
      stealPercent: null,
      idlePercent: total > 0 ? idle / total * 100 : 100,
    };
  }
  previousCpu = current;
  const [loadAvg1, loadAvg5, loadAvg15] = os.loadavg();
  return {
    usagePercent,
    perCorePercent,
    breakdown,
    loadAvg1,
    loadAvg5,
    loadAvg15,
    coreCount: current.length,
    sampledAt: now,
  };
}

function parseSize(value: unknown, unit: unknown) {
  const n = number(String(value).replace(/,/g, ""));
  return n * ({ b: 1, k: 1024, kb: 1024, m: 1024 ** 2, mb: 1024 ** 2, g: 1024 ** 3, gb: 1024 ** 3, t: 1024 ** 4, tb: 1024 ** 4 }[String(unit || "").toLowerCase() as "b"] || 1);
}

async function swapInfo() {
  if (LINUX) {
    try {
      const text = await readFile("/proc/meminfo", "utf8");
      const total = number(/SwapTotal:\s+(\d+)/.exec(text)?.[1]) * 1024;
      const free = number(/SwapFree:\s+(\d+)/.exec(text)?.[1]) * 1024;
      if (total <= 0) return null;
      return { totalBytes: total, usedBytes: total - free, freeBytes: free, usagePercent: (total - free) / total * 100 };
    } catch {
      return null;
    }
  }
  if (MAC) {
    try {
      const { stdout } = await execFileAsync("sysctl", ["-n", "vm.swapusage"], { timeout: 1500 });
      const total = parseSize(/total\s*=\s*([\d.]+)([KMGT])/.exec(stdout)?.[1], /total\s*=\s*[\d.]+([KMGT])/.exec(stdout)?.[1]);
      const used = parseSize(/used\s*=\s*([\d.]+)([KMGT])/.exec(stdout)?.[1], /used\s*=\s*[\d.]+([KMGT])/.exec(stdout)?.[1]);
      if (total <= 0) return null;
      return { totalBytes: total, usedBytes: used, freeBytes: Math.max(0, total - used), usagePercent: used / total * 100 };
    } catch {
      return null;
    }
  }
  return null;
}

async function memorySnapshot() {
  const totalBytes = os.totalmem();
  const freeBytes = os.freemem();
  const usedBytes = Math.max(0, totalBytes - freeBytes);
  let cachedBytes: NullableNumber = null, buffersBytes: NullableNumber = null, sReclaimableBytes: NullableNumber = null, anonBytes: NullableNumber = null, shmemBytes: NullableNumber = null, dirtyBytes: NullableNumber = null, writebackBytes: NullableNumber = null, availableBytes = freeBytes;
  if (LINUX) {
    try {
      const info = Object.fromEntries((await readFile("/proc/meminfo", "utf8")).split(/\n/).map((line) => {
        const match = /^([^:]+):\s+(\d+)(?:\s+kB)?/.exec(line);
        return match ? [match[1], number(match[2]) * 1024] : null;
      }).filter((row): row is [string, number] => Boolean(row)));
      cachedBytes = info.Cached ?? null;
      buffersBytes = info.Buffers ?? null;
      sReclaimableBytes = info.SReclaimable ?? null;
      anonBytes = info.AnonPages ?? null;
      shmemBytes = info.Shmem ?? null;
      dirtyBytes = info.Dirty ?? null;
      writebackBytes = info.Writeback ?? null;
      availableBytes = info.MemAvailable ?? freeBytes;
    } catch {}
  }
  return {
    totalBytes,
    usedBytes,
    freeBytes,
    availableBytes,
    usagePercent: totalBytes > 0 ? usedBytes / totalBytes * 100 : 0,
    cachedBytes,
    buffersBytes,
    sReclaimableBytes,
    anonBytes,
    shmemBytes,
    dirtyBytes,
    writebackBytes,
    swap: await swapInfo(),
  };
}

export function parseNetstatMac(text: string) {
  const rows = new Map<string, NetworkCounters>();
  for (const line of text.split(/\n/)) {
    const columns = line.trim().split(/\s+/);
    if (columns.length < 10 || columns[0] === "Name") continue;
    const [name, , network] = columns;
    if (!network?.startsWith("<Link") || /^lo\d/.test(name!)) continue;
    // Some link rows have an empty Address column; the seven counters at
    // the end are stable in both shapes (Ipkts...Obytes, Coll).
    const [ipkts, ierrs, ibytes, opkts, oerrs, obytes] = columns.slice(-7);
    rows.set(name!, {
      rxBytes: number(ibytes),
      txBytes: number(obytes),
      rxPackets: number(ipkts),
      txPackets: number(opkts),
      rxErrors: number(ierrs),
      txErrors: number(oerrs),
      rxDropped: null,
      txDropped: null,
    });
  }
  return rows;
}

async function networkSnapshot(now: number) {
  const totals: NetworkCounters = { rxBytes: 0, txBytes: 0, rxPackets: 0, txPackets: 0, rxErrors: 0, txErrors: 0, rxDropped: 0, txDropped: 0 };
  let available = false;
  if (LINUX) {
    try {
      const text = await readFile("/proc/net/dev", "utf8");
      available = true;
      for (const line of text.split(/\n/).slice(2)) {
        const [name, values] = line.split(":");
        if (!name || /^\s*lo\s*$/.test(name)) continue;
        const parts = values!.trim().split(/\s+/).map((value) => number(value));
        totals.rxBytes! += parts[0]!; totals.rxPackets! += parts[1]!; totals.rxErrors! += parts[2]!; totals.rxDropped! += parts[3]!;
        totals.txBytes! += parts[8]!; totals.txPackets! += parts[9]!; totals.txErrors! += parts[10]!; totals.txDropped! += parts[11]!;
      }
    } catch {}
  } else if (MAC) {
    try {
      const { stdout } = await execFileAsync("netstat", ["-ibn"], { timeout: 2500, maxBuffer: 2 * 1024 * 1024 });
      available = true;
      for (const row of parseNetstatMac(stdout).values()) {
        for (const key of (Object.keys(totals) as (keyof NetworkCounters)[])) totals[key]! += row[key] || 0;
      }
    } catch {}
  }
  if (!available) for (const key of (Object.keys(totals) as (keyof NetworkCounters)[])) totals[key] = null;
  if (MAC) totals.rxDropped = totals.txDropped = null;
  const elapsed = previousNet ? Math.max(0.001, (now - previousSampleAt) / 1000) : 1;
  const rate = (key: keyof NetworkCounters) => available && previousNet?.[key] != null && totals[key] != null ? Math.max(0, totals[key] - previousNet[key]) / elapsed : null;
  const result = {
    available,
    ...(!available ? { reason: "network_counters_unavailable" } : {}),
    ...totals,
    rxBytesPerSec: rate("rxBytes"),
    txBytesPerSec: rate("txBytes"),
    rxPacketsPerSec: rate("rxPackets"),
    txPacketsPerSec: rate("txPackets"),
    rxErrorsPerSec: rate("rxErrors"),
    txErrorsPerSec: rate("txErrors"),
    rxDroppedPerSec: rate("rxDropped"),
    txDroppedPerSec: rate("txDropped"),
    rxErrorsTotal: totals.rxErrors,
    txErrorsTotal: totals.txErrors,
    rxDroppedTotal: totals.rxDropped,
    txDroppedTotal: totals.txDropped,
  };
  previousNet = available ? totals : null;
  return result;
}

async function diskSnapshot(now: number) {
  const devices = [];
  const totals: DiskCounters = { reads: 0, writes: 0, readSectors: 0, writeSectors: 0, ioMs: 0, readMs: 0, writeMs: 0, weightedIoMs: 0 };
  if (LINUX) {
    try {
      const text = await readFile("/proc/diskstats", "utf8");
      for (const line of text.split(/\n/)) {
        const columns = line.trim().split(/\s+/);
        if (columns.length < 14) continue;
        const name = columns[2]!;
        if (!/^(sd[a-z]+|vd[a-z]+|nvme\d+n\d+|mmcblk\d+)$/i.test(name)) continue;
        const row = { name, reads: number(columns[3]), readSectors: number(columns[5]), readMs: number(columns[6]), ioMs: number(columns[12]), writes: number(columns[7]), writeSectors: number(columns[9]), writeMs: number(columns[10]), weightedIoMs: number(columns[13]) };
        devices.push(row);
        for (const key of (Object.keys(totals) as (keyof DiskCounters)[])) totals[key] += row[key];
      }
    } catch {}
  }
  const available = devices.length > 0;
  const hasInterval = available && previousDisk != null;
  const elapsed = previousDisk ? Math.max(0.001, (now - previousSampleAt) / 1000) : 1;
  const delta = (key: keyof DiskCounters) => previousDisk ? Math.max(0, totals[key] - previousDisk[key]) : 0;
  const readBytesPerSec = delta("readSectors") * 512 / elapsed;
  const writeBytesPerSec = delta("writeSectors") * 512 / elapsed;
  const readIops = delta("reads") / elapsed;
  const writeIops = delta("writes") / elapsed;
  const result = {
    available,
    ...(!available ? { reason: LINUX ? "disk_counters_unavailable" : "disk_counters_unsupported" } : {}),
    devices,
    readBytesPerSec: hasInterval ? readBytesPerSec : null,
    writeBytesPerSec: hasInterval ? writeBytesPerSec : null,
    readIops: hasInterval ? readIops : null,
    writeIops: hasInterval ? writeIops : null,
    readLatencyMs: hasInterval ? (delta("reads") ? delta("readMs") / delta("reads") : 0) : null,
    writeLatencyMs: hasInterval ? (delta("writes") ? delta("writeMs") / delta("writes") : 0) : null,
    utilPercent: hasInterval ? delta("ioMs") / (elapsed * 1000) / devices.length * 100 : null,
    queueDepth: hasInterval ? delta("weightedIoMs") / (elapsed * 1000) : null,
  };
  previousDisk = available ? totals : null;
  return result;
}

async function tcpSnapshot() {
  let currEstab: NullableNumber = 0, timeWait: NullableNumber = 0;
  let available = false;
  if (LINUX) {
    for (const source of ["/proc/net/tcp", "/proc/net/tcp6"]) {
      try {
        const text = await readFile(source, "utf8");
        available = true;
        for (const line of text.split(/\n/).slice(1)) {
          const state = line.trim().split(/\s+/)[3];
          if (state === "01") currEstab += 1;
          if (state === "06") timeWait += 1;
        }
      } catch {}
    }
  } else {
    try {
      const { stdout } = await execFileAsync("netstat", ["-an"], { timeout: 2500, maxBuffer: 4 * 1024 * 1024 });
      available = true;
      for (const line of stdout.split(/\n/)) {
        if (/\bESTABLISHED\b/.test(line)) currEstab += 1;
        if (/\bTIME_WAIT\b/.test(line)) timeWait += 1;
      }
    } catch {}
  }
  if (!available) currEstab = timeWait = null;
  let fdAllocated = null;
  try { fdAllocated = (await readdir(LINUX ? "/proc/self/fd" : "/dev/fd")).length; } catch {}
  return {
    tcp: { available, currEstab, timeWait, retransPercent: null, retransSegsPerSec: null, retransSegsTotal: null, listenOverflowsPerSec: null, listenDropsPerSec: null, listenOverflowsTotal: null, listenDropsTotal: null, synRetransPerSec: null, activeOpensPerSec: null, passiveOpensPerSec: null, attemptFailsPerSec: null, estabResetsPerSec: null, outRstsPerSec: null },
    sockets: { tcpInUse: null, tcpTimeWait: timeWait, tcpOrphan: null, tcpAlloc: null, fdAllocated, fdMax: null, socketsUsed: null },
  };
}

async function diskCapacity() {
  try {
    const info = await statfs(path.parse(process.cwd()).root || "/");
    const totalBytes = info.blocks * info.bsize;
    const freeBytes = info.bavail * info.bsize;
    return { totalBytes, freeBytes, usedBytes: totalBytes - freeBytes, usagePercent: totalBytes > 0 ? (totalBytes - freeBytes) / totalBytes * 100 : null };
  } catch {
    return null;
  }
}

function toSeriesPoint(now: number, current: {
 cpu: ReturnType<typeof cpuSnapshot>; memory: Awaited<ReturnType<typeof memorySnapshot>>; network: Awaited<ReturnType<typeof networkSnapshot>>;
 diskIo: Awaited<ReturnType<typeof diskSnapshot>>; tcp: Awaited<ReturnType<typeof tcpSnapshot>>['tcp']; sockets: Awaited<ReturnType<typeof tcpSnapshot>>['sockets'];
 system: { procsRunning: null; procsBlocked: null };
}) {
  const sumKnown = (...values: NullableNumber[]) => values.every((value) => value != null) ? values.reduce((sum, value) => sum + value, 0) : null;
  return {
    t: now,
    cpu: current.cpu.usagePercent,
    mem: current.memory.usagePercent,
    swap: current.memory.swap?.usagePercent ?? null,
    netRx: current.network.rxBytesPerSec,
    netTx: current.network.txBytesPerSec,
    diskRead: current.diskIo.readBytesPerSec,
    diskWrite: current.diskIo.writeBytesPerSec,
    psiCpu: null,
    psiIo: null,
    psiMem: null,
    load1: current.cpu.loadAvg1,
    procRun: current.system.procsRunning,
    procBlock: current.system.procsBlocked,
    ctxt: null,
    cpuUser: current.cpu.breakdown.userPercent,
    cpuSys: current.cpu.breakdown.systemPercent,
    cpuWait: current.cpu.breakdown.iowaitPercent,
    cpuSteal: current.cpu.breakdown.stealPercent,
    memAnon: current.memory.anonBytes,
    memCache: sumKnown(current.memory.cachedBytes, current.memory.buffersBytes, current.memory.sReclaimableBytes),
    swapIn: null,
    swapOut: null,
    majFault: null,
    diskRIops: current.diskIo.readIops,
    diskWIops: current.diskIo.writeIops,
    diskRLat: current.diskIo.readLatencyMs,
    diskWLat: current.diskIo.writeLatencyMs,
    diskUtil: current.diskIo.utilPercent,
    diskQueue: current.diskIo.queueDepth,
    netErr: sumKnown(current.network.rxErrorsPerSec, current.network.txErrorsPerSec),
    netDrop: sumKnown(current.network.rxDroppedPerSec, current.network.txDroppedPerSec),
    tcpEstab: current.tcp.currEstab,
    tcpTimeWait: current.sockets.tcpTimeWait,
    tcpRetransPct: null,
    tcpRetrans: null,
    tcpOverflow: null,
    oom: null,
  };
}

function hostMetricsScope() {
  const scope = process.env.HOST_METRICS_SCOPE === "container" ? "container" : "host";
  return {
    scope,
    scope_note: scope === "container"
      ? "容器内采集：CPU、内存、负载和磁盘 IO 为内核/虚拟机可见值；网络与 TCP 为当前网络命名空间；磁盘容量为容器挂载文件系统。容器资源用量以 Docker 指标为准。"
      : "本机采集：CPU、内存与磁盘 IO 来自操作系统，网络与 TCP 来自当前网络命名空间；文件描述符数量仅统计网关进程。",
    metric_sources: {
      cpu: "kernel-visible",
      memory: "kernel-visible",
      diskIo: "kernel-visible-block-devices",
      system: "kernel-visible",
      disk: scope === "container" ? "container-mounted-filesystem" : "root-filesystem",
      network: "current-network-namespace",
      tcp: "current-network-namespace",
      file_descriptors: "gateway-process",
      containers: "docker-engine",
    },
  };
}

export async function hostMetricsView({ cache = null }: { cache?: MetricsCache | null } = {}) {
  const now = Date.now();
  const scope = hostMetricsScope();
  const hostname = os.hostname();
  if (!hostMetricsEnabled()) {
    return { generated_at: new Date(now).toISOString(), current: { host: { available: false, ...scope }, containers: { available: false, containers: [], reason: "host_metrics_disabled" } }, series: [] };
  }
  const cacheKey = `host-metrics:v1:${encodeURIComponent(hostname)}:${scope.scope}`;
  if (cache) {
    try {
      const cached = await cache.get(cacheKey) as { generated_at?: string; current?: {host?: {hostname?: string; scope?: string; available?: boolean}}; series?: unknown[] } | null | undefined;
      const age = now - Date.parse(cached?.generated_at as string);
      if (cached?.current?.host?.hostname === hostname && cached.current.host.scope === scope.scope && cached.current.host.available && Array.isArray(cached.series) && age >= 0 && age < METRICS_CACHE_TTL_MS) return cached;
    } catch {
      // Cache outages must never suppress a fresh, real metrics sample.
    }
  }
  const [memory, network, diskIo, tcp, capacity, containers] = await Promise.all([memorySnapshot(), networkSnapshot(now), diskSnapshot(now), tcpSnapshot(), diskCapacity(), dockerContainersSnapshot()]);
  const cpu = cpuSnapshot(now);
  const host = {
    available: true,
    ...scope,
    cpu,
    memory,
    disk: capacity,
    diskIo,
    network,
    pressure: null,
    tcp: tcp.tcp,
    sockets: tcp.sockets,
    system: {
      uptimeSeconds: Math.floor(os.uptime()),
      procsRunning: null,
      procsBlocked: null,
      contextSwitchesPerSec: null,
    },
    vm: null,
    hostname,
    platform: `${os.platform()} ${os.release()}`,
    architecture: os.arch(),
  };
  const point = toSeriesPoint(now, host);
  if (!history.length || now - history.at(-1)!.t >= Math.max(900, previousSampleAt ? now - previousSampleAt : 1000)) history.push(point);
  const cutoff = now - 2 * 60 * 60 * 1000;
  while (history.length && history[0]!.t < cutoff) history.shift();
  previousSampleAt = now;
  const snapshot = {
    generated_at: new Date(now).toISOString(),
    current: { host, containers },
    series: history.map((row) => ({ ...row })),
  };
  if (cache) {
    try { await cache.set(cacheKey, snapshot, METRICS_CACHE_TTL_MS); } catch {}
  }
  return snapshot;
}

function pingArgs(target: string) {
  return MAC ? ["-c", "3", "-W", "1000", target] : ["-c", "3", "-W", "1", target];
}

function parsePing(stdout: string, target: string, label: string): PingResult {
  const loss = number(/([\d.]+)%\s+packet loss/.exec(stdout)?.[1], 100);
  const stats = /(?:min\/avg\/max\/(?:mdev|stddev))\s*=\s*([\d.]+)\/([\d.]+)\/([\d.]+)\/([\d.]+)/.exec(stdout);
  const rttMinMs = stats ? number(stats[1]) : null;
  const rttAvgMs = stats ? number(stats[2]) : null;
  const rttMaxMs = stats ? number(stats[3]) : null;
  const transmitted = number(/(\d+)\s+packets transmitted/.exec(stdout)?.[1], 0);
  const received = number(/(\d+)\s+(?:packets )?received/.exec(stdout)?.[1], 0);
  const quality = loss >= 100 ? "down" : loss > 5 || (rttAvgMs ?? 0) > 200 ? "degraded" : "ok";
  return { address: target, label, quality, lossPercent: loss, rttAvgMs, rttMinMs, rttMaxMs, packetsSent: transmitted, packetsReceived: received, sampledAt: Date.now() };
}

async function runTraceroute(target: string): Promise<TracerouteResult> {
  try {
    const { stdout } = await execFileAsync("traceroute", ["-m", "12", "-q", "1", "-w", "1", target], { timeout: 12000, maxBuffer: 1024 * 1024 });
    const hops = [];
    for (const line of stdout.split(/\n/).slice(1)) {
      const match = /^\s*(\d+)\s+(.+)$/.exec(line);
      if (!match) continue;
      const hop = match[2]!.trim();
      const latency = /([\d.]+)\s*ms/.exec(hop)?.[1];
      const address = hop.split(/\s+/).find((part) => /^[0-9a-f:.]+$/i.test(part)) || null;
      hops.push({ hop: number(match[1]), address, latencyMs: latency == null ? null : number(latency), raw: hop });
    }
    return { address: target, hops, generatedAt: Date.now(), error: null };
  } catch (cause) {
    return { address: target, hops: [], generatedAt: Date.now(), error: errorFields(cause)?.message || "traceroute_failed" };
  }
}

export async function networkQualityView() {
  const available = hostMetricsEnabled();
  const pingIntervalMs = Math.max(5000, number(process.env.NETWORK_QUALITY_PING_INTERVAL_MS, 60000));
  const tracerouteIntervalMs = Math.max(60000, number(process.env.NETWORK_QUALITY_TRACEROUTE_INTERVAL_MS, 300000));
  if (!available) return { available: false, pingIntervalMs, tracerouteIntervalMs, ping: { results: [] }, pingSeries: [], traceroutes: [] };
  const targets = String(process.env.NETWORK_QUALITY_TARGETS || "1.1.1.1:Cloudflare,8.8.8.8:Google")
    .split(",").map((item) => item.trim()).filter(Boolean).map((item) => {
      const [address, ...label] = item.split(":");
      return { address: address!, label: label.join(":") || address! };
    });
  const results = await Promise.all(targets.map(async ({ address, label }) => {
    try {
      const { stdout, stderr } = await execFileAsync("ping", pingArgs(address), { timeout: 5000, maxBuffer: 1024 * 1024 });
      return parsePing(`${stdout}\n${stderr}`, address, label);
    } catch (cause) {
      const output = `${errorFields(cause)?.stdout || ""}\n${errorFields(cause)?.stderr || ""}`;
      return parsePing(output, address, label);
    }
  }));
  const sampledAtMs = Date.now();
  pingHistory.push({ sampledAtMs, results });
  const cutoff = sampledAtMs - 2 * 60 * 60 * 1000;
  while (pingHistory.length && pingHistory[0]!.sampledAtMs < cutoff) pingHistory.shift();
  if (enabled(process.env.NETWORK_QUALITY_TRACEROUTE_ENABLED, false) && !tracerouteRunning && sampledAtMs - tracerouteStartedAt >= tracerouteIntervalMs) {
    tracerouteRunning = true;
    tracerouteStartedAt = sampledAtMs;
    void Promise.all(targets.map(({ address }) => runTraceroute(address))).then((rows) => { traceroutes = rows; }).finally(() => { tracerouteRunning = false; });
  }
  return {
    available: true,
    pingIntervalMs,
    tracerouteIntervalMs,
    ping: { results },
    pingSeries: pingHistory.map((row) => ({ ...row, results: row.results.map((item) => ({ ...item })) })),
    traceroutes,
  };
}

