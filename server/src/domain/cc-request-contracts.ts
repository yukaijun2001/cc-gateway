export type RewriteRecord = Record<string, unknown>;
export type ToolMapping = Map<string, string>;
export interface RewriteInput {
  payload: unknown;
  account?: RewriteRecord | null;
  template?: RewriteRecord | null;
  inboundHeaders?: RewriteRecord | null;
  options?: unknown;
  countTokens?: boolean;
}
export interface RewriteResult {
  payload: RewriteRecord;
  headers: Record<string, string>;
  toolMapping: ToolMapping;
  restoreKeys: boolean;
  mode: string;
  rewritten: boolean;
}
export interface RewriteRule extends RewriteRecord { find: string; flags: string }
/** Internal views of the legacy unvalidated JSON operations. These do not
 * coerce or validate persisted/request data; runtime checks remain in-place. */
export interface RewritePayloadView extends RewriteRecord {
  max_tokens?: number;
  thinking?: (RewriteRecord & { budget_tokens?: number }) | null;
  messages?: Array<RewriteRecord & { content?: RewriteRecord[] }>;
  tools?: RewriteRecord[];
  system?: unknown;
}
export interface RewriteTemplateView extends RewriteRecord {
  tools?: RewriteRecord[];
  system_blocks?: RewriteRecord[];
}
