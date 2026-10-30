import type {KeyUsageSummary,KeyUsageTimelineQuery,KeyUsageLogsQuery,KeyUsageResponse,KeyUsageTimelineResponse,KeyUsageLogResponse} from '../pages/key-usage/key-usage-types.ts';
export type KeyUsageFetch = (url: string, options: RequestInit) => Promise<Response>;
/** Preserve anonymous response status/body handling without console-session headers or refreshes. */
export function createPublicKeyUsageApi(fetch: KeyUsageFetch = (url,options) => globalThis.fetch(url,options)) {
  function post<T>(path: string, body: object): Promise<KeyUsageResponse<T>> {
    return fetch(path,{method: 'POST',headers: {'Content-Type': 'application/json'},body: JSON.stringify(body)});
  }
  return {
    lookup: (body: {token: string}) => post<KeyUsageSummary>('/api/public/key-usage',body),
    timeline: (body: KeyUsageTimelineQuery) => post<KeyUsageTimelineResponse>('/api/public/key-usage/timeline',body),
    logs: (body: KeyUsageLogsQuery) => post<KeyUsageLogResponse>('/api/public/key-usage/logs',body),
  };
}
export const publicKeyUsageResources = createPublicKeyUsageApi();
