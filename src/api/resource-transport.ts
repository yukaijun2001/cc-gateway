import type { RequestOptions } from './client.ts';

/** Injectable transport used by resources and the existing RTK request thunks. */
export interface ResourceTransport {
  requestJson<T = unknown>(path: string, options?: RequestOptions): Promise<T>;
  requestText(path: string, options?: RequestOptions): Promise<string>;
}
export interface MutationResult { ok?: boolean; [field: string]: unknown }
export interface ItemsResult<T> { items?: T[]; total?: number; [field: string]: unknown }
export type JsonValue = null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue | undefined };

export type JsonObject = { [key: string]: JsonValue | undefined };
/** Segments keep caller encoding; query values are not decoded/re-encoded. */
export type ResourceSegment = string | number;
