import type { ResourceTransport } from './resource-transport.ts';
export interface GatewayWorkers { configuredWorkers?: number; workers?: number; effective?: number; role?: string; workerIndex?: number; error?: string | null; [field: string]: unknown }
export interface GatewayConfiguration { status?: string; oauth?: string; pool?: string; default_profile?: string | null; clients?: string[]; detail?: string | null; error?: string | null; upstream?: string | null; [field: string]: unknown }
export function createSystemApi({ requestJson }: ResourceTransport) {
  return {
    gateway: () => requestJson<GatewayConfiguration>('/admin/system/gateway'),
    workers: () => requestJson<GatewayWorkers>('/admin/system/gateway/workers'),
    setWorkers: (workers: number) => requestJson<GatewayWorkers>('/admin/system/gateway/workers', { method: 'POST', body: JSON.stringify({ workers }) }),
  };
}
