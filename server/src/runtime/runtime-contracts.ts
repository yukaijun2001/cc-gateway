import type { RuntimeTlsProfile } from './account-runtime-protocol.js';
import type { UpstreamTimeouts } from '../domain/upstream-timeouts.js';

/** Interface to the existing transport implementation, not a second transport. */
export type RuntimeTransport = (url: string, options: RequestInit & { proxyUrl?: string; tlsProfile?: RuntimeTlsProfile; timeouts?: UpstreamTimeouts }) => Promise<Response>;
export interface RuntimeTransportModule { createCurlFetch(): RuntimeTransport; createUtlsFetch(): RuntimeTransport }
/** Preserve JavaScript optional property access for errors of unknown origin. */
export function errorProperty(value: unknown, key: string): unknown {
  return (value as Record<string, unknown> | null | undefined)?.[key];
}
