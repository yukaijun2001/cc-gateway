import type { VendorScopeIdentity } from './vendor-scope.js';
import type { ConsoleRecord, ConsoleObjectView, ConsoleStore, UsageNormalizer, ConsoleUsageApiContext, PublicKeyUsageApiContext, AccountDtoOptions, UsageSummary, TimelineBucket, ConsoleUsageBucket, NormalizedConsoleLog, AccountConsoleView, AccountListStats } from './console-data-contracts.js';
import { createHash } from 'node:crypto';
import { priceModelUsage } from './default-model-pricing.js';
import { liveGatewaySessions, liveGatewayLeases } from './gateway-sessions.js';
import type { GatewayRow } from './claude-gateway-contracts.js';
import { isBlockedRequest, normalizeRequestOutcome } from './request-outcome.js';
import { personalRequestLogPage, personalTodayRange } from './personal-request-logs.js';
import { isGenericUpstreamMessage, withRequestErrorDiagnostics } from './upstream-error-diagnostics.js';

/** DTOs shared by the four console pages. Counts come from persisted requests. */
const num=(v: unknown)=>Number.isFinite(Number(v))?Number(v):0;
async function replicaSummary(store: ConsoleStore, key: string, user: VendorScopeIdentity | null | undefined) {
 if(typeof store?.find!=='function')return null;
 const rows=await store.find('settings',row=>row.key==='replica_summaries');
 const row=rows.find(item=>user?.role==='admin'||(item.owner_user_id&&item.owner_user_id===user?.id));
 const value=row?.value;
 return value&&typeof value==='object'?(value as ConsoleRecord)[key]??null:null;
}
/** Profile shapes vary between OAuth profile and organization endpoints. */
export function consoleSubscription(value: unknown,organization?: ConsoleRecord): ConsoleRecord {
 const info=(value&&typeof value==='object'&&!Array.isArray(value)?value:{}) as ConsoleRecord;
 const type=String(info.plan||info.subscription_type||info.type||organization?.organization_type||'unknown').toLowerCase();
 const plan=['free','pro','max','team','enterprise'].find(v=>type===v||type===`claude_${v}`)||'unknown';
 return {...info,plan};
}
function fableQuota(quota: ConsoleObjectView | null | undefined) {
 const scoped=quota?.limits?.find(v=>v.kind==='weekly_scoped'&&v.scope?.model?.display_name?.trim().toLowerCase()==='fable');
 return scoped?{utilization:scoped.percent,resets_at:scoped.resets_at,is_active:scoped.is_active}:quota?.seven_day_fable??quota?.seven_day_opus??null;
}
function consoleQuota(quota: ConsoleObjectView | null | undefined) {
 if(!quota)return null;
 const fable=fableQuota(quota);
 return fable&&!quota.limits?.some(v=>v.kind==='weekly_scoped'&&v.scope?.model?.display_name?.trim().toLowerCase()==='fable')?{...quota,limits:[...(quota.limits||[]),{kind:'weekly_scoped',scope:{model:{display_name:'fable'}},percent:fable.utilization,resets_at:fable.resets_at,is_active:fable.is_active??true}]}:quota;
}
function positiveMultiplier(value: unknown) {
 const parsed=Number(value);
 return Number.isFinite(parsed)&&parsed>0?parsed:null;
}
export function consoleLog(row: ConsoleRecord, fallbackMultiplier: unknown=null): NormalizedConsoleLog {
 row=withRequestErrorDiagnostics(normalizeRequestOutcome(row));
 const cacheRead=num(row.cache_read??row.cache_read_input_tokens);
 const cacheWrite=num(row.cache_write??row.cache_creation_input_tokens);
 const totalTokens=num(row.total_tokens??(num(row.input_tokens)+num(row.output_tokens)+cacheRead+cacheWrite));
 const mode=row.billing_mode_source==='upstream'&&row.billing_mode==='batch'?'batch':row.upstream_speed==='fast'?'fast':'standard';
 const priced=row.billing_evaluation_failed===true?{matched:false,official_usd:0}:priceModelUsage(row.request_model||row.model||row.billed_model, {...row, cache_read_input_tokens:cacheRead, cache_creation_input_tokens:cacheWrite},mode);
 const storedOfficial=num(row.cost_official??row.cost_official_usd);
 const storedSpend=num(row.cost??row.cost_usd??row.spend_usd);
 const savedMultiplier=positiveMultiplier(row.billing_multiplier);
 const activeMultiplier=savedMultiplier??positiveMultiplier(fallbackMultiplier)??1;
 const settled=storedSpend>0;
 const costOfficial=storedOfficial>0?storedOfficial:(priced.matched?priced.official_usd:0);
 const cost=settled?storedSpend:(priced.matched?Math.round((costOfficial*activeMultiplier+Number.EPSILON)*1e6)/1e6:costOfficial);
 const billedMultiplier=savedMultiplier??(settled&&costOfficial>0?storedSpend/costOfficial:(priced.matched&&!settled?activeMultiplier:null));
 return {...row,created_at:row.created_at||row.createdAt,status_code:row.status_code??row.response_status,response_status:row.response_status??row.status_code,cache_read:cacheRead,cache_write:cacheWrite,total_tokens:totalTokens,cost,cost_official:costOfficial,billing_multiplier:billedMultiplier,request_model:row.request_model||row.model,billed_model:row.billed_model||row.model,account_id:row.account_id||row.oauth_account_id};
}
export function usageIdentity(row: ConsoleRecord | null | undefined) {
 const account=row?.account_id||row?.oauth_account_id||'';
 const model=row?.request_model||row?.model||'';
 const read=row?.cache_read??row?.cache_read_input_tokens??'';
 const write=row?.cache_write??row?.cache_creation_input_tokens??'';
 // Do not key only on trace_id. The persisted usage copy of a request log
 // frequently has no trace, so a trace-only key bills that request twice.
 return [row?.user_id||'', row?.client_id||'', account, model, row?.created_at||'', row?.input_tokens??'', row?.output_tokens??'', read, write].join('|');
}
/** Fallback billing multiplier per client, as applied by consoleUsageRows. */
export function consoleClientMultipliers(clients: unknown, groups: unknown): Map<unknown, number> {
 const multiplierByGroup=new Map((Array.isArray(groups)?groups:[]).map(group=>[group?.id, positiveMultiplier(group?.cost_multiplier)??1]));
 return new Map((Array.isArray(clients)?clients:[]).map(client=>[client?.id, multiplierByGroup.get(client?.group_id)??1]));
}
interface UsageQuery { since?: string | number | Date | null; until?: string | number | Date | null; userId?: string | null; clientId?: string | null; accountIds?: string[] | null; unassignedUserId?: string | null }
export function consoleUsageRows(store: ConsoleStore, options?: UsageQuery): Promise<NormalizedConsoleLog[]>;
export function consoleUsageRows<T extends ConsoleRecord>(store: ConsoleStore, options: UsageQuery & { normalize: UsageNormalizer<T> }): Promise<T[]>;
export function consoleUsageRows(store: ConsoleStore, options?: UsageQuery & { normalize?: UsageNormalizer }): Promise<ConsoleRecord[]>;
export async function consoleUsageRows(store: ConsoleStore, { normalize = consoleLog, since = null, until = null, userId = null, clientId = null, accountIds = null, unassignedUserId = null, limit = null, cursorAt = null, cursorId = null }: { normalize?: UsageNormalizer; since?: string | number | Date | null; until?: string | number | Date | null; userId?: string | null; clientId?: string | null; accountIds?: string[] | null; unassignedUserId?: string | null; limit?: number | null; cursorAt?: string | null; cursorId?: string | null } = {}): Promise<ConsoleRecord[]> {
 const [clients, groups] = await Promise.all([
  typeof store.collection==='function'?store.collection('clients').catch(()=>[]):[],
  typeof store.collection==='function'?store.collection('groups').catch(()=>[]):[],
 ]);
 const multiplierByClient=consoleClientMultipliers(clients, groups);
 const query = { since, until, userId, clientId, accountIds, unassignedUserId, limit, cursorAt, cursorId };
 const rawLogs = store.historyWindow ? await store.historyWindow('logs', query) : await store.collection('logs');
 const rawUsage = store.historyWindow ? await store.historyWindow('usage', query) : await store.collection('usage');
 const seen=new Set<string>();
 const rows=[];
 // A completed request persists both a log and a usage row. Prefer the log so
 // status and block fields survive, and skip the matching usage copy.
 for (const row of [...rawLogs, ...rawUsage]) {
  const normalized=normalize(row, multiplierByClient.get(row?.client_id));
  const identity=usageIdentity(normalized);
  if (seen.has(identity)) continue;
  seen.add(identity);
  rows.push(normalized);
 }
 return rows;
}
export function usageSummary(rows: ConsoleRecord[]): UsageSummary {
 const summary={requests:0,tokens:0,input_tokens:0,output_tokens:0,cache_read:0,cache_write:0,cost:0,official_cost:0,weighted_multiplier:0,opus:0,fable:0};
 for(const row of rows){
  const requests=num(row.request_count??1);
  const cost=num(row.cost);
  const official=num(row.cost_official)>0?num(row.cost_official):cost;
  const multiplier=positiveMultiplier(row.billing_multiplier)??(official>0?cost/official:null);
  summary.requests+=requests;
  summary.tokens+=num(row.total_tokens);
  summary.input_tokens+=num(row.input_tokens);
  summary.output_tokens+=num(row.output_tokens);
  summary.cache_read+=num(row.cache_read);
  summary.cache_write+=num(row.cache_write);
  summary.cost+=cost;
  summary.official_cost+=official;
  if(multiplier!==null) summary.weighted_multiplier+=official*multiplier;
  const model=String(row.request_model||'').toLowerCase();
  if(model.includes('opus'))summary.opus+=cost;
  if(model.includes('fable'))summary.fable+=cost;
 }
 return summary;
}
function cacheHitRate(summary: UsageSummary) {
 const denominator=summary.input_tokens+summary.cache_read+summary.cache_write;
 return denominator?summary.cache_read/denominator:null;
}
export function todaySummary(rows: ConsoleRecord[]) {
 const midnight=new Date();midnight.setHours(0,0,0,0);const day=midnight.getTime();
 const today=usageSummary(rows.filter(v=>Date.parse((v.created_at) as string)>=day));
 const period=(n: number)=>usageSummary(rows.filter(v=>Date.parse((v.created_at) as string)>=day-(n-1)*86400000));
 const rate=cacheHitRate(today);
 const multiplier=today.official_cost>0?today.weighted_multiplier/today.official_cost:(today.requests?1:null);
 return {total_cost:today.cost,total_cost_7d:period(7).cost,total_cost_30d:period(30).cost,avg_multiplier:multiplier,request_count:today.requests,cache_hit_rate_upstream:rate,cache_hit_rate_client:rate,upstream_cache_read:today.cache_read,upstream_cache_write:today.cache_write,client_cache_read:today.cache_read,client_cache_write:today.cache_write,generated_at:new Date().toISOString()};
}
export function accountConsoleView(input: ConsoleRecord,rows: ConsoleRecord[]=[],templateRecords: ConsoleRecord[]=[]): AccountConsoleView {
 const account=input as ConsoleObjectView, templates=templateRecords as ConsoleObjectView[];
 const template=templates.find(v=>v.id===(account.cc_template_id||account.disguise_template_id));
 const mine=rows.filter(v=>v.account_id===account.id);const hasCapturedUsage=mine.length>0;
 const capturedStats=account.stats&&typeof account.stats==='object'?account.stats:{};
 const today=hasCapturedUsage?todaySummary(mine):{
  ...todaySummary([]),
  request_count:num(account.req_24h??capturedStats.daily_req),
  total_cost:num(capturedStats.daily_cost),
  input_tokens:num(capturedStats.daily_input_tokens),
  output_tokens:num(capturedStats.daily_output_tokens),
  total_tokens:num(capturedStats.daily_tok),
 };
 const now=Date.now();
 // todaySummary() keeps the /today-summary contract shape, which has no token
 // totals, so the day's tokens must be derived from the same rows. Undefined
 // here crashed the detail drawer on stats.daily_tok.toLocaleString().
 const dayStart=new Date();dayStart.setHours(0,0,0,0);
 const todayTokens=hasCapturedUsage?usageSummary(mine.filter(v=>Date.parse((v.created_at) as string)>=dayStart.getTime())).tokens:num(capturedStats.daily_tok);
 const recent=mine.filter(v=>Date.parse((v.created_at) as string)>=now-86400000),leases=(account.gateway_leases||[]).filter(v=>Number(v.expires_at)>now),quota=consoleQuota(account.claude_utilization||account.stats?.claude_utilization||null);
 const hasSessions=Array.isArray(account.gateway_sessions),sessionCount=hasSessions?sessionSlotsView(account,now).slots.length:leases.length||num(capturedStats.active_sessions);
 const cooldownUntil=account.cooldown_until??account.stats?.cooldown_until;
 const cooldown=cooldownUntil?Date.parse((cooldownUntil) as string)>now:account.stats?.cooldown===true;
 const fable=fableQuota(quota),fableCooldownUntil=account.stats?.fable5_cooldown_until;
 // The account pool card reads `usage_windows.cost_*` and `usage_windows.req_*`
 // directly. Include the same cost-window projection returned by the dedicated
 // usage-windows endpoint so a captured/new account does not render "未加载"
 // until the operator manually clicks "刷新本页用量".
 const officialQuotaStatus=account.official_quota_status&&typeof account.official_quota_status==='object'&&!Array.isArray(account.official_quota_status)?account.official_quota_status as ConsoleObjectView:null;
 const officialStatus=String(officialQuotaStatus?.five_hour??'')==='disabled'?{official_quota_status:officialQuotaStatus}:{};
 return {...account,usage_windows:usageWindowEntry(account,rows),disguise_status:template?"learned":"not_learned",subscription_info:consoleSubscription(account.subscription_info),req_24h:hasCapturedUsage?usageSummary(recent).requests:num(account.req_24h),ok_24h:hasCapturedUsage?recent.filter(v=>(v.status_code as number)>=200&&(v.status_code as number)<400).length:num(account.ok_24h),limited_24h:hasCapturedUsage?recent.filter(v=>v.status_code===429).length:num(account.limited_24h),can_manage:true,credential_kind:account.credential_kind||(account.refresh_token_fingerprint?'oauth':'long_lived_access'),oauth_credential_kind:account.credential_kind==='session_inference'?'session_access':account.credential_kind||(account.refresh_token_fingerprint?'oauth':'long_lived_access'),stats:{...account.stats,...officialStatus,disguise:{learned:Boolean(template),template_id:template?.id??null,template_name:template?.name??null,template_source:template?.source??null,learned_at:template?(Number(template.learned_at??0)||null):null,tools_count:template?.tools?.length??template?.tools_count??template?.config?.tools?.length??0},claude_utilization:quota,claude_utilization_updated_at:account.usage_updated_at||account.stats?.claude_utilization_updated_at||null,daily_req:hasCapturedUsage?today.request_count:num(capturedStats.daily_req??account.req_24h),daily_tok:todayTokens,daily_cost:hasCapturedUsage?today.total_cost:num(capturedStats.daily_cost),tpm:hasCapturedUsage?usageSummary(mine.filter(v=>Date.parse((v.created_at) as string)>now-60000)).tokens:num(capturedStats.tpm),rpm:hasCapturedUsage?mine.filter(v=>Date.parse((v.created_at) as string)>now-60000).length:num(capturedStats.rpm),concurrent:hasSessions?leases.length:leases.length||num(capturedStats.concurrent),active_sessions:sessionCount,session_slots:{used:hasSessions?sessionCount:leases.length||num(capturedStats.session_slots?.used),max:num(account.max_sessions??account.policy?.max_sessions??capturedStats.session_slots?.max)},cooldown,cooldown_until:cooldownUntil||null,cooldown_remaining_seconds:cooldownUntil?Math.max(0,Math.ceil((Date.parse((cooldownUntil) as string)-now)/1000)):num(account.stats?.cooldown_remaining_seconds),fable5_available:!cooldown&&!(fableCooldownUntil?Date.parse((fableCooldownUntil) as string)>now:account.stats?.fable5_cooldown)&&Boolean(fable&&(fable.is_active===false||Number.isFinite(Number(fable.utilization))&&Number(fable.utilization)<100)),...account.usage?{input_tokens:num(account.usage.input_tokens),output_tokens:num(account.usage.output_tokens)}:{}}};
}

/** Persistent sessions include idle bindings. Legacy in-flight leases remain
 * readable without fabricating their unknown clients or historical events. */
export function sessionSlotsView(input: ConsoleRecord,now=Date.now()) {
 const account=input as ConsoleObjectView;
 const leases=(Array.isArray(account.gateway_leases)?account.gateway_leases:[]).filter(v=>Number(v.expires_at)>now);
 // Observed target: an account without an explicit cap reports null, never 0/10.
 const rawMax=account.max_sessions??account.policy?.max_sessions;
 const maxSessions=rawMax===null||rawMax===undefined||rawMax===''?null:Number(rawMax);
 const sessions=Array.isArray(account.gateway_sessions)?liveGatewaySessions(input as GatewayRow,now):null;
 const active=new Set(liveGatewayLeases(input as GatewayRow,now).map(lease=>lease.session_slot_id));
 const slots=sessions?[...sessions.map(session=>({
  slot_index:session.slot_index,status:active.has(session.id)?'active':'idle',derived_session_id:session.derived_session_id,
  reuse_count:num(session.reuse_count),created_at:session.created_at,last_used_at:session.last_used_at,
  bound_clients:session.bound_clients.filter(value=>typeof value==='string'),expires_at:new Date(session.expires_at).toISOString(),
 })),...leases.filter(lease=>!sessions.some(session=>session.id===lease.session_slot_id)).map((lease,index)=>({
  slot_index:Math.max(0,...sessions.map(session=>session.slot_index))+index+1,status:'active',derived_session_id:lease.derived_session_id??null,
  reuse_count:num(lease.reuse_count),created_at:lease.created_at??null,last_used_at:lease.last_used_at??null,
  bound_clients:Array.isArray(lease.bound_clients)?lease.bound_clients.filter(value=>typeof value==='string'):[],expires_at:new Date(Number(lease.expires_at)).toISOString(),
 }))].sort((a,b)=>a.slot_index-b.slot_index):leases.map((v,index)=>({
  slot_index:index+1,status:'active',derived_session_id:v.derived_session_id??null,
  reuse_count:num(v.reuse_count),created_at:v.created_at??null,last_used_at:v.last_used_at??null,
  bound_clients:Array.isArray(v.bound_clients)?v.bound_clients.filter(v=>typeof v==='string'):[],
  expires_at:new Date(Number(v.expires_at)).toISOString(),
 }));
 return {max_sessions:Number.isFinite(maxSessions)?maxSessions:null,slots,history:Array.isArray(account.session_history)?account.session_history as unknown[]:[]};
}

export function filterConsoleAccounts(inputs: ConsoleRecord[],params: URLSearchParams,now=Date.now()): ConsoleRecord[] {
 const rows=inputs as ConsoleObjectView[];
 // Target parity (probed 2026-10-25): `query` matches name + email only
 // (case-insensitive substring); ids/account_uuid are not searched.  Unknown
 // `status` values behave like `all` and `token_error` matches health_status.
 const q=String(params.get('query')??'').trim().toLowerCase(),group=params.get('group'),owner=params.get('owner'),status=params.get('status');
 const reset=(row: ConsoleObjectView,key: string)=>{const raw=key==='fable5_reset'?fableQuota(row.stats?.claude_utilization)?.resets_at:key==='cooldown'?row.stats?.cooldown_until:row.stats?.claude_utilization?.[key==='five_hour_reset'?'five_hour':'seven_day']?.resets_at;const value=Date.parse((raw) as string);return Number.isFinite(value)?value:null;};
 const windows: Record<string, number>={'15m':900000,'1h':3600000,'2h':7200000,'3h':10800000,'4h':14400000,'5h':18000000};
 // Target semantics (probed 2026-10-25): only the six known windows filter;
 // `all`, empty and any unrecognised value ("24h", "bogus") disable the filter
 // entirely.  Treating an unknown value as a zero-width window would wrongly
 // drop every row.
 const recovery=(row: ConsoleObjectView,param: string,key: string)=>{const window=params.get(param);if(!window||window==='all'||!(window in windows))return true;const fable=fableQuota(row.stats?.claude_utilization);const values=key==='cooldown'?[row.stats?.cooldown?reset(row,key):null,row.recovery_state==='cooldown'?Date.parse((row.next_recovery_at) as string):null]:[row.stats?.fable5_cooldown?Date.parse((row.stats.fable5_cooldown_until) as string):null,fable?.is_active!==false&&num(fable?.utilization)>=100?reset(row,key):null];const known=values.filter(Number.isFinite) as number[],at=known.length?Math.max(...known):null;return row.status==='active'&&at!==null&&at>now&&at<=now+windows[window]!;};
 const selected=rows.filter(row=>{
  if(q&&![row.name,row.email].join(' ').toLowerCase().includes(q))return false;
  if(group&&(group==='__none__'?Boolean(row.group_ids?.length||row.group_id):!row.group_ids?.includes(group)&&row.group_id!==group))return false;
  if(owner&&(owner==='__platform__'?Boolean(row.owner_user_id):row.owner_user_id!==owner))return false;
  if(status==='available'&&(row.status!=='active'||row.stats!.cooldown||row.health_status==='unhealthy'))return false;
  if(status==='fable_available'&&(row.status!=='active'||!row.stats!.fable5_available))return false;
  if(status==='cooldown'&&!row.stats!.cooldown)return false;
  // The console exposes exactly these ten values.  Anything else ("bogus",
  // "failed", "healthy", ...) is not a filter and the target returns every row.
  const known=['all','available','fable_available','active','cooldown','disabled','error','token_error','revoked','identity_verification_required'];
  if(status&&!known.includes(status)){/* unknown value: no status filter */}
  else{
   if(['revoked','token_error','identity_verification_required'].includes(status as string)&&row.health_status!==status)return false;
   if(status&&status!=='all'&&!['available','fable_available','cooldown','revoked','token_error','identity_verification_required'].includes(status as string)&&row.status!==status)return false;
  }
  return recovery(row,'recovery_window','cooldown')&&recovery(row,'fable_recovery_window','fable5_reset');
 });
 const key=params.get('sort')||'created_at',direction=params.get('direction')==='asc'?1:-1;
 const value=(row: ConsoleObjectView)=>key==='name'?String(row.name||'').toLowerCase():key==='status'?row.status:key==='today_cost'?row.stats!.daily_cost:['rpm','concurrent'].includes(key)?row.stats![key]:key==='slots'?row.stats!.active_sessions:key==='success'?row.req_24h?(row.ok_24h as number)/(row.req_24h as number):-1:['created_at','last_used'].includes(key)?(Date.parse((row[key==='last_used'?'last_used_at':key]) as string)||null):['five_hour_reset','seven_day_reset','fable5_reset'].includes(key)?reset(row,key):row[key]??0;
 return selected.sort((a,b)=>{const av=value(a),bv=value(b);return av===null&&bv!==null?1:av!==null&&bv===null?-1:(av as number)<(bv as number)?-direction:(av as number)>(bv as number)?direction:0;});
}
export function modelUsage(rows: ConsoleRecord[],accountIds: unknown[]) {
 const midnight=new Date();midnight.setHours(0,0,0,0);const now=Date.now();
 const view=(selected: ConsoleRecord[])=>{
  const sums=usageSummary(selected),windows: Record<string, { opus: number; fable: number }>={};
  for(const [key,start] of [['today',midnight.getTime()],['five_hour',now-5*3600000],['seven_day',now-7*86400000],['thirty_day',now-30*86400000]] as [string, number][]){const window=usageSummary(selected.filter(v=>Date.parse((v.created_at) as string)>=start));windows[key]={opus:window.opus,fable:window.fable};}
  return {opus_cost:sums.opus,fable_cost:sums.fable,cost:sums.cost,opus:sums.opus,fable:sums.fable,...windows};
 };
 const ids=new Set(accountIds);
 const accounts=Object.fromEntries<ReturnType<typeof view>>(accountIds.map(id=>[id as PropertyKey,view(rows.filter(v=>v.account_id===id))]));
 // An empty visible-account scope means this operator owns no accounts.
 // It must not fall back to every usage row, or a newly created agent sees
 // other operators' Opus/Fable spend on an empty account pool.
 const scoped=rows.filter(v=>ids.has(v.account_id));
 const hasUsage = scoped.some((row) => num(row.cost) || num(row.request_count??1));
 return {accounts,summary:hasUsage ? view(scoped) : null,generated_at:hasUsage ? new Date().toISOString() : null};
}
export function effectiveCapacity(inputs: ConsoleRecord[]) {
 const accounts=inputs as ConsoleObjectView[];
 const eligible=accounts.filter(v=>v.status==='active'&&v.health_status!=='unhealthy'&&!(v.cooldown_until&&Date.parse((v.cooldown_until) as string)>Date.now()));
 const quota=(account: ConsoleObjectView,model: string)=>{const value=account.claude_utilization||account.stats?.claude_utilization;const usage=model==='fable'?(value?.seven_day_opus??value?.seven_day_fable??value?.seven_day):(value?.seven_day_sonnet??value?.seven_day);return usage?(1-Math.min(100,Math.max(0,num(usage.utilization??usage.used_percent)))/100):null;};
 const known=eligible.filter(v=>quota(v,'other')!==null);const missing=eligible.length-known.length;
 return {eligible_accounts:eligible.length,counted_accounts:known.length,missing_quota_accounts:missing,quota_detail_failures:eligible.filter(v=>v.last_usage_error).length,effective_fable_accounts:known.length?known.reduce((n,v)=>n+(quota(v,'fable')??0),0):eligible.length?null:0,effective_non_fable_accounts:known.length?known.reduce((n,v)=>n+quota(v,'other')!,0):eligible.length?null:0,collected_at:new Date().toISOString(),oldest_utilization_updated_at:known.map(v=>v.usage_updated_at).filter(Boolean).sort()[0]||null};
}
/**
 * 公开 Key 用量查询：`/api/public/key-usage`、`/api/public/key-usage/timeline`
 * 与 `/api/public/key-usage/logs`。
 *
 * 契约来源不是猜测，而是前端 bundle 的调用侧与消费侧代码：
 *   - 请求体：`HK`（timeline，bundle 16660）发送
 *     `{token, granularity, since|until|created_at, model?}`；
 *     `UK`（logs，bundle 16669）发送
 *     `{token, limit:50, since|until|created_at, model?, cursor_at?, cursor_id?}`。
 *   - timeline 响应：`bundle 16885` 只读 `buckets`；`16960-17010` 逐桶读
 *     `t / model / count / tokens / input_tokens / output_tokens /
 *      cache_read / cache_write / cost`，用 `t` 当横轴并排序。
 *   - logs 响应：`bundle 16910-16930` 读 `items` 与 `cursor`；翻页时
 *     `UK` 读 `cursor.createdAt` 与 `cursor.id`，所以游标对象必须是这两个键。
 *   - 详情行读：`billed_model / block_reason / block_source /
 *     response_status / first_token_ms / latency_ms / streaming /
 *     retry_count / error_message / total_tokens / billing_multiplier`。
 *   - 429 响应：`$K`（bundle 16610）只读 `retry_after`。
 *
 * 目标站实测：无效 token → 404 `{"error":"not_found"}`；同一 IP 连发超限 →
 * 429 `{"error":"rate_limited","retry_after":N}`。因此成功体必须是该 client
 * 自己的真实用量，不能是一份固定的假数据。
 */
const keyUsageHits = new Map<string, { count: number; resetAt: number; penaltyUntil: number; strikes: number }>();
const KEY_USAGE_WINDOW_MS = 60_000;
/**
 * 目标站逐秒实测（2026-10-25，同一 IP，先等计数器清空）：
 *   #1..#4 → 404（放行），#5 → 429 retry_after=59，#6 → 429 retry_after=57，
 *   之后 +24s→41、+40s→25、+55s→10 线性递减，+70s 回到 404。
 * 即：60 秒窗口内允许 4 次，第 5 次起罚，罚期到点自动解除；解除后若立刻再
 * 越界，罚期升级到 300 秒（+86s 时实测 retry_after=285）。罚期不会因为
 * 罚期内继续请求而被延长，倒计时也不重置——所以这里保存固定 deadline。
 */
const KEY_USAGE_LIMIT = 4;
const KEY_USAGE_ESCALATED_MS = 300_000;
const KEY_USAGE_WINDOWS = { "5h": 5 * 3600_000, "7d": 7 * 86400_000 };
const KEY_USAGE_SHANGHAI_MS = 8 * 3600_000;

function keyUsageRetryAfter(ip: string, nowMs: number) {
 const current = keyUsageHits.get(ip) ?? { count: 0, resetAt: 0, penaltyUntil: 0, strikes: 0 };
 keyUsageHits.set(ip, current);
 // 罚期内只回报剩余秒数，绝不延长、绝不重置。
 if (current.penaltyUntil > nowMs) {
  return Math.max(1, Math.ceil((current.penaltyUntil - nowMs) / 1000));
 }
 if (current.resetAt <= nowMs) {
  current.count = 0;
  current.resetAt = nowMs + KEY_USAGE_WINDOW_MS;
  // 罚期结束且过了整整一个窗口，才把“升级过的罚期”降回 60 秒。
  if (current.penaltyUntil && nowMs - current.penaltyUntil > KEY_USAGE_WINDOW_MS) current.strikes = 0;
 }
 current.count += 1;
 if (current.count > KEY_USAGE_LIMIT) {
  current.strikes += 1;
  current.penaltyUntil = nowMs + (current.strikes > 1 ? KEY_USAGE_ESCALATED_MS : KEY_USAGE_WINDOW_MS);
  current.count = 0;
  return Math.max(1, Math.ceil((current.penaltyUntil - nowMs) / 1000));
 }
 return 0;
}

function keyUsageClientToken(token: unknown) {
 return createHash("sha256").update(String(token)).digest("hex");
}

/** `rows` 已是 consoleLog 归一化后的行（含 request_model/status_code 等别名）。 */
function keyUsageWindows(rows: ConsoleRecord[], nowMs: number, client: ConsoleRecord | null | undefined) {
 const summarize = (selected: ConsoleRecord[]) => {
  const summary = usageSummary(selected);
  const value: { requests: number; tokens: number; cost: number; remaining_usd?: number } = {
   requests: summary.requests,
   tokens: summary.tokens,
   cost: Number(summary.cost.toFixed(6)),
  };
  const quota = client?.quota_usd;
  // 未设置额度时目标前端走 `FK(null) === "__unlimited__"` 分支显示“无限”，
  // 所以无配额必须省略该字段而不是填 0。
  if (quota !== null && quota !== undefined && quota !== "") {
   value.remaining_usd = Math.max(0, Number((num(quota) - summary.cost).toFixed(6)));
  }
  return value;
 };
 const inWindow = (sinceMs: number) => rows.filter((row) => {
  const at = Date.parse((row.created_at ?? "") as string);
  return Number.isFinite(at) && at >= sinceMs && at <= nowMs;
 });
 return {
  "5h": summarize(inWindow(nowMs - KEY_USAGE_WINDOWS["5h"])),
  "7d": summarize(inWindow(nowMs - KEY_USAGE_WINDOWS["7d"])),
  total: summarize(rows),
 };
}

/**
 * `k4()`（bundle 16636）构造的时间过滤：两段都传则按先后排序，只传一端则
 * `created_at` 单点或 `since`+`until`，都不传则用范围默认值。粒度只接受
 * `hour`/`day`；桶边界按 +08:00 切分（与 `/api/me/usage` 一致）。
 */
function keyUsageRange(input: ConsoleRecord | null | undefined, nowMs: number) {
 const granularity = String(input?.granularity ?? "") === "hour" ? "hour" : "day";
 const width = granularity === "hour" ? 3600_000 : 86400_000;
 const parse = (value: unknown) => {
  const text = String(value ?? "").trim();
  if (!text) return null;
  const at = Date.parse(text);
  return Number.isFinite(at) ? at : null;
 };
 const exact = parse(input?.created_at);
 if (exact !== null) return { granularity, width, since: exact, until: exact + 999 };
 let since = parse(input?.since);
 let until = parse(input?.until);
 if (since === null && until === null) {
  since = nowMs - 86400_000;
  until = nowMs;
 }
 if (since === null) since = until! - 30 * 86400_000;
 if (until === null) until = nowMs;
 if (since > until) [since, until] = [until, since];
 return { granularity, width, since, until };
}

function keyUsageBucketStart(timestamp: number, width: number) {
 return Math.floor((timestamp + KEY_USAGE_SHANGHAI_MS) / width) * width - KEY_USAGE_SHANGHAI_MS;
}

function keyUsageTimeline(rows: ConsoleRecord[], input: ConsoleRecord, nowMs: number) {
 const { granularity, width, since, until } = keyUsageRange(input, nowMs);
 const model = String(input?.model ?? "").trim();
 const buckets = new Map<string, TimelineBucket>();
 for (const row of rows) {
  const at = Date.parse((row.created_at ?? "") as string);
  if (!Number.isFinite(at) || at < since || at > until) continue;
  const rowModel = String(row.request_model ?? row.model ?? "");
  if (model && rowModel !== model) continue;
  const t = new Date(keyUsageBucketStart(at, width)).toISOString();
  const key = `${t}|${rowModel}`;
  const bucket = buckets.get(key) ?? {
   t,
   model: rowModel,
   count: 0,
   tokens: 0,
   input_tokens: 0,
   output_tokens: 0,
   cache_read: 0,
   cache_write: 0,
   cost: 0,
  };
  bucket.count += num(row.request_count ?? 1);
  bucket.tokens += num(row.total_tokens);
  bucket.input_tokens += num(row.input_tokens);
  bucket.output_tokens += num(row.output_tokens);
  bucket.cache_read += num(row.cache_read);
  bucket.cache_write += num(row.cache_write);
  bucket.cost += num(row.cost);
  buckets.set(key, bucket);
 }
 const list = [...buckets.values()]
  .map((bucket) => ({ ...bucket, cost: Number(bucket.cost.toFixed(6)) }))
  .sort((a, b) => a.t.localeCompare(b.t) || a.model.localeCompare(b.model));
 return { buckets: list };
}

/** 明细行字段名取自 bundle 17050-17700 的读取点，不多带臆想字段。 */
function keyUsageLogRow(row: ConsoleRecord) {
 return {
  id: row.id ?? row.trace_id ?? null,
  trace_id: row.trace_id ?? row.id ?? null,
  created_at: row.created_at ?? null,
  request_model: row.request_model ?? row.model ?? null,
  billed_model: row.billed_model ?? null,
  model_pattern: row.model_pattern ?? null,
  block_reason: row.block_reason ?? null,
  block_source: row.block_source ?? null,
  response_status: row.response_status ?? row.status_code ?? null,
  input_tokens: num(row.input_tokens),
  output_tokens: num(row.output_tokens),
  cache_write: num(row.cache_write),
  cache_read: num(row.cache_read),
  total_tokens: num(row.total_tokens),
  cost: Number(num(row.cost).toFixed(6)),
  first_token_ms: row.first_token_ms ?? null,
  latency_ms: row.latency_ms ?? null,
  streaming: row.streaming ?? null,
  retry_count: num(row.retry_count),
  billing_multiplier: row.billing_multiplier ?? null,
  input_mtok: row.input_mtok ?? null,
  output_mtok: row.output_mtok ?? null,
  cache_read_mtok: row.cache_read_mtok ?? null,
  cache_write_mtok: row.cache_write_mtok ?? null,
  cache_write_1h: row.cache_write_1h ?? null,
  cache_write_1h_mtok: row.cache_write_1h_mtok ?? null,
  consumed_subscription_id: row.consumed_subscription_id ?? null,
  consumed_plan_type: row.consumed_plan_type ?? null,
  consumed_plan_name: row.consumed_plan_name ?? null,
  consumed_balance_after: row.consumed_balance_after ?? null,
  current_balance: row.current_balance ?? null,
  error_message: row.error_message ?? null,
  upstream_error_message: row.upstream_error_message ?? null,
  error_diagnostics: row.error_diagnostics ?? null,
 };
}

function keyUsageLogs(rows: ConsoleRecord[], input: ConsoleRecord, nowMs: number) {
 const { since, until } = keyUsageRange(input, nowMs);
 const model = String(input?.model ?? "").trim();
 const limit = Math.max(1, Math.min(200, Number(input?.limit) || 50));
 const cursorAt = String(input?.cursor_at ?? "").trim();
 const cursorId = String(input?.cursor_id ?? "").trim();
 const filtered = rows.filter((row) => {
  const at = Date.parse((row.created_at ?? "") as string);
  if (!Number.isFinite(at) || at < since || at > until) return false;
  if (model && String(row.request_model ?? row.model ?? "") !== model) return false;
  return true;
 });
 const idOf = (row: ConsoleRecord) => String(row.id ?? row.trace_id ?? "");
 filtered.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)) || idOf(b).localeCompare(idOf(a)));
 const after = cursorAt
  ? filtered.filter((row) => String(row.created_at) < cursorAt || (String(row.created_at) === cursorAt && idOf(row) < cursorId))
  : filtered;
 const page = after.slice(0, limit);
 const last = page.at(-1);
 return {
  items: page.map(keyUsageLogRow),
  // 前端 UK() 读 cursor.createdAt / cursor.id，键名不能换成 cursor_at/cursor_id。
  cursor: after.length > limit && last ? { createdAt: last.created_at, id: last.id ?? last.trace_id } : null,
 };
}

async function keyUsageLookup(ctx: PublicKeyUsageApiContext) {
 const { req, res, url, store, json, error, readJson } = ctx;
 const p = url.pathname.replace(/^\/api/, "");
 if (!p.startsWith("/public/key-usage")) return false;
 if (req.method !== "POST") return error(res, 405, "method_not_allowed");
 const ip = String(req.headers?.["x-forwarded-for"] ?? "").split(",")[0]!.trim() || req.socket?.remoteAddress || "unknown";
 const nowMs = Date.now();
 const retryAfter = keyUsageRetryAfter(ip, nowMs);
 if (retryAfter) return json(res, 429, { error: "rate_limited", retry_after: retryAfter });
 let body;
 try { body = await readJson(req); } catch { return error(res, 400, "invalid_request", "Invalid request body"); }
 const token = String(body?.token ?? "").trim();
 if (!token) return json(res, 404, { error: "not_found" });
 const clients = await store.collection("clients");
 const client = clients.find((row) => row.token_hash === keyUsageClientToken(token) && row.status === "active" && !row.deleted_at);
 if (!client) return json(res, 404, { error: "not_found" });
 const rows = (await consoleUsageRows(store, { clientId: String(client.id) })).filter((row) => row.client_id === client.id);
 if (p === "/public/key-usage") {
  return json(res, 200, {
   client: {
    name: client.name ?? "",
    status: client.status ?? "",
    created_at: client.created_at ?? null,
   },
   windows: keyUsageWindows(rows, nowMs, client),
  });
 }
 if (p === "/public/key-usage/timeline") return json(res, 200, keyUsageTimeline(rows, body ?? {}, nowMs));
 if (p === "/public/key-usage/logs") return json(res, 200, keyUsageLogs(rows, body ?? {}, nowMs));
 return error(res, 404, "not_found", "Endpoint not found");
}

export async function handlePublicKeyUsageApi(ctx: PublicKeyUsageApiContext) { return keyUsageLookup(ctx); }

export async function handleConsoleUsageApi(ctx: ConsoleUsageApiContext) {
 const {req,res,url,store,u,json,error}=ctx;const p=url.pathname.replace(/^\/api/,'');
 if(!['/me/logs','/me/usage'].includes(p)||req.method!=='GET')return false;
 const hasRangeFilters=['since','until','created_at','preset','client_id','model','owner_user_id','cursor','cursor_id','cursor_at'].some(key=>url.searchParams.has(key));
 if(p==='/me/usage'){
  const captured=await replicaSummary(store,'usage',u);
  if(captured&&(url.searchParams.get('range')==='all'||(!hasRangeFilters&&!url.searchParams.has('range'))))return json(res,200,captured);
 }
 // A saved summary may contain a cursor unrelated to persisted request logs.
 // First and subsequent pages must use the same live source.
 if(p==='/me/logs')return personalRequestLogPage(ctx, consoleLog);
 const params=url.searchParams;
 const range=params.get('range');
 const today=personalTodayRange(params);
 const since=params.get('since')||today?.since||(range==='7d'?new Date(Date.now()-7*86400000).toISOString():range==='30d'?new Date(Date.now()-30*86400000).toISOString():range==='24h'?new Date(Date.now()-86400000).toISOString():null);
 const until=params.get('until')||today?.until||null;
 const exact=params.get('created_at');
 const historySince=exact||since;
 const historyUntil=exact?new Date(Date.parse(exact)+999).toISOString():until;
 const accounts=await (store.accountDirectory?store.accountDirectory():store.collection('oauthAccounts'));
 const owner=params.get('owner_user_id');
 const scopedAccounts=u.role==='vendor'||owner?accounts.filter(account=>(u.role!=='vendor'||!account.deleted_at)
   &&(!owner||account.owner_user_id===owner)&&(u.role!=='vendor'||account.owner_user_id===u.id||u.can_view_pool_accounts===true&&!account.owner_user_id))
   .map(account=>String(account.id)):null;
 const unassignedUserId=u.role==='vendor'?(!owner||owner===u.id?String(u.id):null):owner;
 const usageQuery={since:historySince,until:historyUntil,userId:u.role==='admin'||u.role==='vendor'?null:String(u.id),clientId:params.get('client_id'),accountIds:scopedAccounts,unassignedUserId,limit:null,cursorAt:params.get('cursor_at'),cursorId:params.get('cursor_id')||params.get('cursor')};
 const allRows=await consoleUsageRows(store,usageQuery);
 const usageClientIds=new Map<unknown, unknown>();
 if(p==='/me/usage'){
  const capturedUsage=await replicaSummary(store,'usage',u);
  for(const bucket of (capturedUsage as ConsoleObjectView | null)?.buckets||[])if(bucket.client_name&&bucket.client_id&&!usageClientIds.has(bucket.client_name))usageClientIds.set(bucket.client_name,bucket.client_id);
 }
 const accountOwners=new Map(accounts.map(row=>[row.id,row.owner_user_id]));
 const accountById=new Map(accounts.map(row=>[row.id,row]));
 const ownerOf=(row: ConsoleRecord)=>row.account_id||row.oauth_account_id?accountOwners.get(row.account_id||row.oauth_account_id)??null:row.user_id;
 const visibleAccount=(row: ConsoleRecord)=>{
  const accountId=row.account_id||row.oauth_account_id;
  if(!accountId) return ownerOf(row)===u.id;
  const account=accountById.get(accountId);
  if(!account||account.deleted_at) return false;
  // 未勾选“查看总可用账号”时，供应商各级都只能看到自己名下账号的用量。
  return account.owner_user_id===u.id||(u.can_view_pool_accounts===true&&!account.owner_user_id);
 };
 // 普通用户和观察员只看自己令牌产生的记录。观察员的账号池是只读视图，不能把全站用量混进个人用量页。
 let rows=u.role==='admin'?allRows:(u.role==='vendor'?allRows.filter(visibleAccount):allRows.filter(v=>v.user_id===u.id));
 if(p==='/me/usage'&&usageClientIds.size)rows=rows.map(row=>row.client_id?row:{...row,client_id:usageClientIds.get(row.client_name)||null});
 if(exact)rows=rows.filter(v=>Date.parse((v.created_at) as string)>=Date.parse(exact)&&Date.parse((v.created_at) as string)<Date.parse(exact)+1000);
 if(since)rows=rows.filter(v=>Date.parse((v.created_at) as string)>=Date.parse(since));if(until)rows=rows.filter(v=>Date.parse((v.created_at) as string)<=Date.parse(until));
 for(const [param,field] of [['client_id','client_id'],['model','request_model']] as [string, string][])if(params.get(param))rows=rows.filter(v=>(field==='model'?v.request_model||v.model:v[field])===params.get(param));
 if(params.get('owner_user_id'))rows=rows.filter(v=>ownerOf(v)===params.get('owner_user_id'));
 if(params.get('blocked')==='true')rows=rows.filter(isBlockedRequest);
 const buckets=new Map<string, ConsoleUsageBucket>();const day=params.get('granularity')==='day'||['7d','30d'].includes(range as string),width=day?86400000:3600000;
 for(const row of rows){const timestamp=Date.parse((row.created_at) as string);if(!Number.isFinite(timestamp))continue;const t=new Date(Math.floor((timestamp+28800000)/width)*width-28800000).toISOString();const key=`${t}|${row.client_id}|${row.request_model}`;const bucket=buckets.get(key)||{t,timestamp:t,client_id:row.client_id??null,client_name:row.client_name||row.client_id||'Claude',model:row.request_model||row.model||'unknown',requests:0,request_count:0,count:0,tokens:0,total_tokens:0,input_tokens:0,output_tokens:0,cache_read:0,cache_write:0,cost:0,spend_usd:0,blocked:0};bucket.requests+=num(row.request_count??1);bucket.tokens+=num(row.total_tokens);bucket.input_tokens+=num(row.input_tokens);bucket.output_tokens+=num(row.output_tokens);bucket.cache_read+=num(row.cache_read);bucket.cache_write+=num(row.cache_write);bucket.cost+=num(row.cost);bucket.blocked+=Number(isBlockedRequest(row));bucket.request_count=bucket.requests;bucket.count=bucket.requests;bucket.total_tokens=bucket.tokens;bucket.spend_usd=bucket.cost;buckets.set(key,bucket);}
 const projected = [...buckets.values()].map(v => ({
  t: v.t,
  client_id: v.client_id,
  client_name: v.client_name,
  model: v.model,
  count: v.requests,
  tokens: v.tokens,
  input_tokens: v.input_tokens,
  output_tokens: v.output_tokens,
  cache_read: v.cache_read,
  cache_write: v.cache_write,
  cost: v.cost,
  blocked: v.blocked,
 })).sort((a,b)=>a.t.localeCompare(b.t));
 return json(res,200,{buckets:projected});
}

export function accountCostWindows(account: ConsoleRecord, rows: ConsoleRecord[]) {
 const mine=rows.filter(v=>v.account_id===account.id),result: Record<string, number>={};
 for(const [label,duration] of [['5h',5*3600000],['7d',7*86400000],['30d',30*86400000]] as [string, number][]){
  const selected=mine.filter(v=>Date.parse((v.created_at) as string)>=Date.now()-duration),sum=usageSummary(selected);
  result[`req_${label}`]=sum.requests;result[`tokens_${label}`]=sum.tokens;result[`cost_${label}`]=sum.cost;
  result[`cost_official_${label}`]=selected.reduce((n,v)=>n+num(v.cost_official),0);
  result[`cache_credit_loss_${label}`]=selected.reduce((n,v)=>n+num(v.cache_credit_loss),0);
 }return result;
}

/**
 * The pool/list projection of the same numbers. The account card endpoint
 * (`/admin/oauth-accounts`, `/admin/oauth-accounts/{id}/usage-windows`,
 * `/admin/oauth-accounts/usage-windows`) is a narrower DTO than the detail
 * drawer's `cost_windows`: only the three counters per window, nine keys total.
 * Keeping both projections explicit prevents the wider detail keys from
 * leaking into the card payload.
 */
export function usageWindowEntry(account: ConsoleRecord, rows: ConsoleRecord[]) {
 const mine=rows.filter(v=>v.account_id===account.id),result: Record<string, number>={};
 for(const [label,duration] of [['5h',5*3600000],['7d',7*86400000],['30d',30*86400000]] as [string, number][]){
  const selected=mine.filter(v=>Date.parse((v.created_at) as string)>=Date.now()-duration),sum=usageSummary(selected);
  result[`req_${label}`]=sum.requests;result[`tokens_${label}`]=sum.tokens;result[`cost_${label}`]=sum.cost;
 }return result;
}

// --- Target account DTO ----------------------------------------------------
// Key sets, value types and enum names below were captured from
// GET /api/admin/oauth-accounts and /api/admin/oauth-accounts/{id} on
// 2026-10-25. The live
// console renders exactly these shapes; local-only fields must not leak into
// the response and every target field must be present.

const TARGET_HEALTH = new Set(["healthy", "cooldown", "token_error", "failed", "revoked", "unknown"]);
const asText = (value: unknown) => value == null ? null : String(value);
const asCount = (value: unknown) => String(Math.max(0, Math.trunc(num(value))));
const asMoney = (value: unknown) => num(value).toFixed(4);
function epochMs(value: unknown) {
  // The target emits the epoch-millisecond string "0" when an account has no
  // recorded credential expiry; null is never sent on the wire.
  if (value == null || value === "") return "0";
  const raw = String(value);
  if (/^\d+$/.test(raw)) return raw;
  const parsed = Date.parse((raw) as string);
  return Number.isFinite(parsed) ? String(parsed) : "0";
}

function targetHealthStatus(account: ConsoleObjectView | null | undefined, view: ConsoleObjectView | null | undefined) {
  const declared = String(account?.health_status ?? "");
  if (TARGET_HEALTH.has(declared)) return declared;
  if (view?.stats?.cooldown) return "cooldown";
  if (account?.error_code === "invalid_token" || account?.last_probe_status === "unauthorized") return "token_error";
  if (account?.status === "revoked") return "revoked";
  if (account && account.status !== "active") return "failed";
  return "healthy";
}

function targetFailureKind(account: ConsoleObjectView | null | undefined, view: ConsoleObjectView | null | undefined) {
  if (account?.failure_kind) return account.failure_kind;
  if (view?.stats?.cooldown) return "rate_limit";
  if (account?.disabled_at || (account && account.status !== "active")) return "terminal";
  return null;
}

function targetSubscription(account: ConsoleObjectView | null | undefined) {
  const info = account?.subscription_info && typeof account.subscription_info === "object" ? account.subscription_info : {};
  const normalized = consoleSubscription(info);
  return {
    plan: asText(normalized.plan ?? "unknown"),
    source: asText(info.source ?? "oauth_profile"),
    seat_tier: info.seat_tier ?? null,
    checked_at: info.checked_at ?? account?.usage_updated_at ?? null,
    fable_access: info.fable_access ?? null,
    extra_usage_enabled: Boolean(info.extra_usage_enabled),
  };
}

function targetCanonicalIdentity(account: ConsoleObjectView | null | undefined) {
  const identity = account?.canonical_identity && typeof account.canonical_identity === "object" ? account.canonical_identity : {};
  return {
    email: asText(account?.email ?? identity.email),
    device_id: asText(account?.device_id ?? identity.device_id),
    account_uuid: asText(account?.account_uuid ?? identity.account_uuid),
  };
}

function targetTemplateFields(account: ConsoleObjectView | null | undefined, templates: ConsoleRecord[]) {
  const template = templates.find((item) => item.id === account?.cc_template_id || item.id === account?.disguise_template_id) || null;
  return {
    cc_template_id: asText(account?.cc_template_id ?? template?.id),
    cc_template_name: asText(template?.name),
    cc_template_source: asText(template?.source),
    cc_template_updated_at: template?.updated_at ?? null,
  };
}

function targetGroupFields(account: ConsoleObjectView | null | undefined, groups: ConsoleRecord[]) {
  const knownIds = new Set(groups.map((item) => item.id));
  const sourceIds = Array.isArray(account?.group_ids) ? account.group_ids : (account?.group_id ? [account.group_id] : []);
  const ids = sourceIds.filter((id) => knownIds.has(id));
  const groupId = knownIds.has(account?.group_id) ? account!.group_id : ids[0] ?? null;
  const group = groupId ? groups.find((item) => item.id === groupId) : null;
  return { group_id: groupId, group_name: asText(group?.name), group_ids: ids };
}

function targetProxyFields(account: ConsoleObjectView | null | undefined) {
  return {
    outbound_proxy_id: account?.outbound_proxy_id ?? null,
    outbound_proxy_record_id: account?.outbound_proxy_record_id ?? null,
    outbound_proxy_name: account?.outbound_proxy_name ?? null,
    outbound_proxy_status: account?.outbound_proxy_status ?? null,
    outbound_proxy_health_status: account?.outbound_proxy_health_status ?? null,
    outbound_proxy_cooldown_until: account?.outbound_proxy_cooldown_until ?? null,
    proxy_block_reason: account?.proxy_block_reason ?? null,
  };
}

function targetTotals(rows: ConsoleRecord[], accountId: unknown) {
  const mine = rows.filter((row) => row.account_id === accountId);
  const sum = usageSummary(mine);
  return { requests: asCount(sum.requests), tokens: asCount(sum.tokens), cost: asMoney(sum.cost) };
}

function targetListStats(view: ConsoleObjectView | null | undefined): AccountListStats {
  const stats = view?.stats && typeof view.stats === "object" ? view.stats : {};
  return {
    concurrent: num(stats.concurrent),
    rpm: num(stats.rpm),
    tpm: num(stats.tpm),
    daily_req: num(stats.daily_req),
    daily_tok: num(stats.daily_tok),
    daily_cost: num(stats.daily_cost),
    active_sessions: num(stats.active_sessions),
    cooldown: Boolean(stats.cooldown),
    cooldown_reason: stats.cooldown_reason ?? null,
    cooldown_until: stats.cooldown_until ?? null,
    cooldown_remaining_seconds: num(stats.cooldown_remaining_seconds),
    fable5_cooldown: Boolean(stats.fable5_cooldown),
    fable5_cooldown_reason: stats.fable5_cooldown_reason ?? null,
    fable5_cooldown_until: stats.fable5_cooldown_until ?? null,
    fable5_cooldown_remaining_seconds: num(stats.fable5_cooldown_remaining_seconds),
    fable5_available: stats.fable5_available ?? null,
    errors: num(stats.errors),
    anthropic_limits: stats.anthropic_limits ?? null,
    anthropic_limits_updated_at: stats.anthropic_limits_updated_at ?? null,
    claude_utilization: stats.claude_utilization ?? null,
    claude_utilization_updated_at: stats.claude_utilization_updated_at ?? null,
    openai_codex_usage: stats.openai_codex_usage ?? null,
    openai_codex_usage_updated_at: stats.openai_codex_usage_updated_at ?? null,
    disguise: stats.disguise ?? { learned: false, tools_count: 0 },
    session_slots: stats.session_slots ?? { used: 0 },
  };
}

function targetDetailStats(view: ConsoleObjectView | null | undefined) {
  const stats: Omit<AccountListStats, 'disguise' | 'session_slots'> & Partial<Pick<AccountListStats, 'disguise' | 'session_slots'>> = targetListStats(view);
  delete stats.disguise;
  delete stats.session_slots;
  return stats;
}

function accountErrorMessage(account: ConsoleRecord, includeUsageError = true) {
 const raw = asText(account?.last_error ?? account?.error_message ?? (includeUsageError ? account?.last_usage_error : null));
 if (!raw) return raw;
 // Account errors can also come from identity/usage probes. Never attach an
 // older inference diagnostic merely because those probes also said Error.
 const currentUpstream = account.error_code === 'upstream_error' && raw === asText(account.error_message);
 const usage = account.usage && typeof account.usage === 'object' && !Array.isArray(account.usage) ? account.usage as ConsoleRecord : null;
 const usageStatus = Number(usage?.last_status_code);
 const matchedUsage = (account.error_code == null || account.error_code === 'upstream_error')
  && (account.last_error != null || account.error_message != null) && raw === asText(usage?.last_error)
  && Number.isInteger(usageStatus) && usageStatus >= 400 && usageStatus <= 599;
 if (!currentUpstream && !matchedUsage) return raw;
 const saved = currentUpstream ? account.error_diagnostics : null;
 const projected = withRequestErrorDiagnostics({ error_message: raw, upstream_error_message: currentUpstream ? account.upstream_error_message : null,
  error_diagnostics: saved, status_code: matchedUsage ? usageStatus : null, block_source: 'up' });
 // Old accounts may retain only the original Error without status or body.
 return asText(projected.error_message) === raw && isGenericUpstreamMessage(raw)
  ? `上游返回错误，未保存具体错误原因。\n原始消息：${raw}` : asText(projected.error_message);
}

export function accountListDto(viewInput: ConsoleRecord, accountInput: ConsoleRecord, { groups = [], templates = [], rows = [] }: AccountDtoOptions = {}) {
  const view=viewInput as ConsoleObjectView, account=accountInput as ConsoleObjectView;
  const totals = targetTotals(rows, account?.id ?? view?.id);
  return {
    id: view.id,
    name: asText(view.name),
    account_type: asText(view.account_type),
    subscription_info: targetSubscription(account),
    status: view.status,
    health_status: targetHealthStatus(account, view),
    auth_kind: asText(view.auth_kind),
    provider: asText(view.provider),
    inference_backend: asText(view.inference_backend),
    proxy_generation: asText(account?.proxy_generation ?? "1"),
    token_revision: asText(account?.token_revision ?? "1"),
    oauth_credential_kind: account?.credential_kind === "session_inference" ? "session_key" : "refresh_token",
    canonical_identity: targetCanonicalIdentity(account),
    outbound_proxy_id: account?.outbound_proxy_id ?? null,
    owner_user_id: view.owner_user_id ?? null,
    group_id: targetGroupFields(account, groups).group_id,
    group_name: targetGroupFields(account, groups).group_name,
    group_ids: targetGroupFields(account, groups).group_ids,
    outbound_proxy_record_id: account?.outbound_proxy_record_id ?? null,
    outbound_proxy_name: account?.outbound_proxy_name ?? null,
    outbound_proxy_status: account?.outbound_proxy_status ?? null,
    outbound_proxy_health_status: account?.outbound_proxy_health_status ?? null,
    outbound_proxy_cooldown_until: account?.outbound_proxy_cooldown_until ?? null,
    total_requests: totals.requests,
    total_tokens: totals.tokens,
    total_cost: totals.cost,
    expires_at: epochMs(account?.expires_at ?? account?.token_expires_at),
    last_used_at: view.last_used_at ?? null,
    last_error: accountErrorMessage(account),
    disabled_at: account?.disabled_at ?? null,
    created_at: view.created_at ?? null,
    updated_at: view.updated_at ?? null,
    failure_kind: targetFailureKind(account, view),
    recovery_state: account?.recovery_state ?? (view?.stats?.cooldown ? "cooldown" : "none"),
    recovery_attempts: num(account?.recovery_attempts),
    next_recovery_at: account?.next_recovery_at ?? null,
    ...targetTemplateFields(account, templates),
    proxy_block_reason: account?.proxy_block_reason ?? null,
    email: asText(view.email),
    usage_windows: view.usage_windows ?? {},
    req_24h: num(view.req_24h),
    ok_24h: num(view.ok_24h),
    limited_24h: num(view.limited_24h),
    stats: targetListStats(view),
    can_manage: Boolean(view.can_manage),
  };
}

export function accountDetailDto(viewInput: ConsoleRecord, accountInput: ConsoleRecord, { groups = [], templates = [], rows = [] }: AccountDtoOptions = {}) {
  const view=viewInput as ConsoleObjectView, account=accountInput as ConsoleObjectView;
  const totals = targetTotals(rows, account?.id ?? view?.id);
  const group = targetGroupFields(account, groups);
  const proxy = targetProxyFields(account);
  return {
    id: view.id,
    owner_user_id: view.owner_user_id ?? null,
    name: asText(view.name),
    account_type: asText(view.account_type),
    subscription_info: targetSubscription(account),
    status: view.status,
    health_status: targetHealthStatus(account, view),
    auth_kind: asText(view.auth_kind),
    provider: asText(view.provider),
    inference_backend: asText(view.inference_backend),
    proxy_generation: asText(account?.proxy_generation ?? "1"),
    token_revision: asText(account?.token_revision ?? "1"),
    oauth_credential_kind: account?.credential_kind === "session_inference" ? "session_key" : "refresh_token",
    api_base_url: account?.api_base_url ?? null,
    simulate_fingerprint: Boolean(account?.simulate_fingerprint),
    canonical_identity: targetCanonicalIdentity(account),
    outbound_proxy_id: proxy.outbound_proxy_id,
    si_auto_refresh_available: Boolean(account?.si_auto_refresh_available),
    si_auto_refresh_error: account?.si_auto_refresh_error ?? null,
    outbound_proxy_record_id: proxy.outbound_proxy_record_id,
    outbound_proxy_name: proxy.outbound_proxy_name,
    outbound_proxy_status: proxy.outbound_proxy_status,
    outbound_proxy_health_status: proxy.outbound_proxy_health_status,
    outbound_proxy_cooldown_until: proxy.outbound_proxy_cooldown_until,
    group_id: group.group_id,
    group_name: group.group_name,
    group_ids: group.group_ids,
    total_requests: totals.requests,
    total_tokens: totals.tokens,
    total_cost: totals.cost,
    expires_at: epochMs(account?.expires_at ?? account?.token_expires_at),
    last_used_at: view.last_used_at ?? null,
    last_error: accountErrorMessage(account),
    disabled_at: account?.disabled_at ?? null,
    failure_kind: targetFailureKind(account, view),
    recovery_state: account?.recovery_state ?? (view?.stats?.cooldown ? "cooldown" : "none"),
    recovery_attempts: num(account?.recovery_attempts),
    next_recovery_at: account?.next_recovery_at ?? null,
    created_at: view.created_at ?? null,
    updated_at: view.updated_at ?? null,
    proxy_block_reason: proxy.proxy_block_reason,
    ...(account?.inference_backend === "docker" && account?.docker_machine_auth_code
      ? { docker_machine_auth_code: account.docker_machine_auth_code }
      : {}),
  };
}

export function accountDetailStats(view: ConsoleRecord) {
  return targetDetailStats(view);
}

/**
 * Body of a successful `PATCH /admin/oauth-accounts/{id}`.
 *
 * 2026-10-25 目标站实测（wutong_admin，账号 318fdcd4）：成功响应是**账号对象**
 * 本身，28 个键，不含 `account` 包装、不含 stats/cost_windows，也不含
 * `group_ids` / `owner_user_id` / `subscription_info` 这些只在详情 DTO 出现的字段。
 */
export function accountPatchDto(viewInput: ConsoleRecord, accountInput: ConsoleRecord, { groups = [], templates = [], rows = [] }: AccountDtoOptions = {}) {
  const view=viewInput as ConsoleObjectView, account=accountInput as ConsoleObjectView;
  const group = targetGroupFields(account, groups);
  const identity = targetCanonicalIdentity(account);
  const totals = targetTotals(rows, account?.id ?? view?.id);
  const template = account?.cc_template_id
    ? templates.find((item) => item.id === account.cc_template_id)
    : null;
  return {
    id: view.id,
    name: asText(view.name),
    status: view.status,
    health_status: targetHealthStatus(account, view),
    account_type: asText(view.account_type),
    auth_kind: asText(view.auth_kind),
    provider: asText(view.provider),
    inference_backend: asText(view.inference_backend),
    proxy_generation: asText(account?.proxy_generation ?? "1"),
    token_revision: asText(account?.token_revision ?? "1"),
    expires_at: epochMs(account?.expires_at ?? account?.token_expires_at),
    outbound_proxy_id: account?.outbound_proxy_id ?? null,
    docker_machine_auth_code: account?.docker_machine_auth_code ?? null,
    canonical_identity: identity,
    group_id: group.group_id,
    cc_template_id: template?.id ?? account?.cc_template_id ?? null,
    total_requests: totals.requests,
    total_tokens: totals.tokens,
    total_cost: totals.cost,
    last_used_at: view.last_used_at ?? null,
    last_error: accountErrorMessage(account, false),
    disabled_at: account?.disabled_at ?? null,
    failure_kind: targetFailureKind(account, view),
    recovery_state: account?.recovery_state ?? (view?.stats?.cooldown ? "cooldown" : "none"),
    recovery_attempts: num(account?.recovery_attempts),
    next_recovery_at: account?.next_recovery_at ?? null,
    created_at: view.created_at ?? null,
    updated_at: view.updated_at ?? null,
  };
}
