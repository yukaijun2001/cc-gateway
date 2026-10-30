import type { ResourceTransport, MutationResult } from './resource-transport.ts';
export interface ConsoleBootstrapUsage {
  model: string;
  inputTokens: number;
  outputTokens: number;
  cacheReadInputTokens: number;
  cacheCreationInputTokens: number;
  sdkAttempts: number;
}
export interface ConsoleSessionRecord {
  index: number;
  gatewaySessionId: string;
  state: string;
  generation: number;
  alive?: boolean;
  pid?: number | null;
  serverPort?: number | null;
  workdir?: string | null;
  bootstrapUsage?: ConsoleBootstrapUsage;
  lastError?: { code: string; message: string } | null;
  ready?: boolean;
  [field: string]: unknown;
}
export interface ConsoleSessions { sessions?: ConsoleSessionRecord[]; [field: string]: unknown }
export interface ConsoleTicket { ticket?: string; expires_at?: string; [field: string]: unknown }
export interface ConsoleLogRecord {
  id?: string;
  _wid?: string;
  time: string;
  status?: string | number | null;
  resStatus?: number | string | null;
  model?: string;
  mode?: string;
  inTokens?: number;
  outTokens?: number;
  method?: string;
  url?: string;
  scope?: string;
  msg?: string;
  path?: string;
  durationMs?: number;
  level?: string;
  preview?: string;
  truncated?: boolean;
  len?: number;
  [field: string]: unknown;
}
export type LogQuery = Record<string, string | number | boolean | null | undefined>;
const base = (id: string) => `/admin/docker-console/${id}`;
function suffix(query: LogQuery) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) if (value != null && value !== '') params.set(key, String(value));
  const text = params.toString();
  return text ? `&${text}` : '';
}
export function createDockerConsoleApi({ requestJson, requestText }: ResourceTransport) {
  // Original per-console blob promise LRU: successful entries remain reusable;
  // rejected promises evict themselves. Keep key and ordering semantics intact.
  const blobs = new Map<string, Promise<string>>();
  return {
    sessions: (id: string) => requestJson<ConsoleSessions>(`${base(id)}/sessions`),
    restartSession: (id: string, session: string | number) => requestJson<MutationResult>(`${base(id)}/sessions/${session}/restart`, { method: 'POST' }),
    removeSession: (id: string, session: string | number) => requestJson<MutationResult>(`${base(id)}/sessions/${session}/remove`, { method: 'POST' }),
    restartContainer: (id: string) => requestJson<MutationResult>(`${base(id)}/container/restart`, { method: 'POST' }),
    ticket: (id: string) => requestJson<ConsoleTicket>(`${base(id)}/ws-ticket`, { method: 'POST' }),
    logs: (id: string, session: string, kind: string, query: LogQuery = {}) => requestJson<ConsoleLogRecord[]>(`${base(id)}/logs/${kind}?session=${encodeURIComponent(session)}${suffix(query)}`),
    log: (id: string, session: string, kind: string, item: string) => requestJson<ConsoleLogRecord>(`${base(id)}/logs/${kind}/${item}?session=${encodeURIComponent(session)}`),
    blob(id: string, session: string, item: string): Promise<string> {
      const key = `${id}:${session}:${item}`;
      const cached = blobs.get(key);
      if (cached) { blobs.delete(key); blobs.set(key, cached); return cached; }
      const pending = requestText(`${base(id)}/logs/blobs/${item}?session=${encodeURIComponent(session)}`, { headers: { Accept: 'text/plain' } });
      pending.catch(() => blobs.delete(key)); blobs.set(key, pending);
      while (blobs.size > 200) { const oldest = blobs.keys().next().value; if (oldest === undefined) break; blobs.delete(oldest); }
      return pending;
    },
  };
}
