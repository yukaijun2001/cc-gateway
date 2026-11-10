export type NullableNumber = number | null;
export interface CpuTimes { idle: number; total: number; user: number; sys: number; irq: number }
export type NetworkCounters = Record<'rxBytes' | 'txBytes' | 'rxPackets' | 'txPackets' | 'rxErrors' | 'txErrors' | 'rxDropped' | 'txDropped', NullableNumber>;
export type DiskCounters = Record<'reads' | 'writes' | 'readSectors' | 'writeSectors' | 'ioMs' | 'readMs' | 'writeMs' | 'weightedIoMs', number>;
export interface DockerCliRow extends Record<string, unknown> { ID?: unknown; Id?: unknown; Names?: unknown; Name?: unknown; Image?: unknown; Command?: unknown; State?: unknown; Status?: unknown; CreatedAt?: unknown }
export interface DockerCpuStats { cpu_usage?: { total_usage?: number; percpu_usage?: unknown[] }; online_cpus?: number; system_cpu_usage?: number }
export interface DockerApiStats {
  cpu_stats?: DockerCpuStats; precpu_stats?: DockerCpuStats;
  memory_stats?: { stats?: { inactive_file?: number; cache?: number }; usage?: number; limit?: number };
  networks?: Record<string, Record<string, number>>;
  blkio_stats?: { io_service_bytes_recursive?: { op?: unknown; value?: unknown }[] };
  pids_stats?: { current?: number };
}
export interface DockerApiContainer { Id?: string; Names?: string[]; Image?: unknown; Command?: unknown; State?: unknown; Status?: unknown; Created?: unknown; Labels?: Record<string, string> }
export interface ContainerMetrics {
  cpu_percent: NullableNumber; memory_used_bytes: NullableNumber; memory_limit_bytes: NullableNumber; memory_percent: NullableNumber;
  network_rx_bytes: NullableNumber; network_tx_bytes: NullableNumber; block_read_bytes: NullableNumber; block_write_bytes: NullableNumber; pids: NullableNumber;
}
export interface ContainerRow extends ContainerMetrics {
  id: string; name: string; image: string; command: string; state: string; status: string; created_at: unknown;
  available: boolean; stats_error?: string; partial?: boolean; missing_metrics?: string[]; collected_at: string;
  compose_project?: string | null; compose_service?: string | null;
}
export interface ContainerPrevious { at: number; network_rx_bytes: NullableNumber; network_tx_bytes: NullableNumber }
export interface ContainerView extends ContainerRow {
  cpuPercent: NullableNumber; memoryUsedBytes: NullableNumber; memoryLimitBytes: NullableNumber; memoryPercent: NullableNumber; rxBytesPerSec: NullableNumber; txBytesPerSec: NullableNumber;
}
export interface PingResult { address: string; label: string; quality: string; lossPercent: number; rttAvgMs: NullableNumber; rttMinMs: NullableNumber; rttMaxMs: NullableNumber; packetsSent: number; packetsReceived: number; sampledAt: number }
export interface TracerouteResult { address: string; hops: { hop: number; address: string | null; latencyMs: NullableNumber; raw: string }[]; generatedAt: number; error: unknown }
/** Stored cache JSON is untrusted and checked by the original cache-hit guard. */
export interface MetricsCache { get(key: string): Promise<unknown>; set(key: string, value: unknown, ttlMs: number): Promise<unknown> }
