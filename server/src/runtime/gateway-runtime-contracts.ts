import type { IncomingMessage, ServerResponse, OutgoingHttpHeaders } from 'node:http';
import type { Socket } from 'node:net';
import type { GatewayRouter } from '../routes/gateway-http.js';
import type { BackendRecord, BackendRepository, BackendState } from '../services/backend-contracts.js';
export interface RuntimeRequest extends IncomingMessage {requestId?: string; socket: Socket & {encrypted?: boolean}}
export interface RuntimeRow extends BackendRecord {group_ids?: readonly unknown[]; value?: BackendRecord; created_at?: unknown; createdAt?: unknown; deleted_at?: unknown; status_code?: number; response_status?: number}
export interface RuntimeState extends BackendState {policyTemplates: RuntimeRow[]; tlsProfiles: RuntimeRow[]; disguiseTemplates: RuntimeRow[]}
export interface RuntimeStore extends Omit<BackendRepository, 'collection'|'get'|'find'|'read'|'transact'> {
  collection(name: string): Promise<RuntimeRow[]>; find(name: string, filter?: (row: RuntimeRow)=>unknown): Promise<RuntimeRow[]>;
  get(name: string,id: unknown): Promise<RuntimeRow | null>; read(): Promise<RuntimeState>;
  transact<T>(fn:(state: RuntimeState)=>T|Promise<T>): Promise<T>; close?(): Promise<void>;
}
export interface RuntimeFailure {statusCode?: number; message?: string; name?: string}
export interface GatewayRuntime {routes: GatewayRouter; close(): Promise<void>; http: {host:string;port:number;requestTimeout:number;headersTimeout:number;keepAliveTimeout:number}}
export type RuntimeResponse=ServerResponse;
export type ResponseHeaders=Record<string, string | number | readonly string[]>;
export interface UsageBucket {t: string; bucket: string; model: unknown; count: number; request_count: number; tokens: number; input_tokens: number; output_tokens: number; cost: number; spend_usd: number}
export interface RankedBucket {label: unknown;v:number;cost:number}
export interface ComponentStatus extends BackendRecord {key:string;label:string;status:string;latency_ms:number|null;detail:unknown;error:unknown}
