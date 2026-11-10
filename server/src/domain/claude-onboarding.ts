type ObservationStore=Pick<BackendRepository,'get' | 'update' | 'collection'>;
type ObservationResult={response: Response | null; body: (BackendRecord & {account?: BackendRecord}) | null; error?: unknown};

const DISABLED_QUOTA_STATES = new Set(['disabled', 'inactive', 'unlimited', 'not_applicable', 'not_available', 'removed', 'cancelled', 'canceled']);
const ACTIVE_QUOTA_STATES = new Set(['active', 'enabled', 'allowed', 'limited']);

function quotaState(value: unknown): 'active' | 'disabled' | null {
 const normalized=String(value??'').trim().toLowerCase().replace(/[ -]+/g,'_');
 if (DISABLED_QUOTA_STATES.has(normalized)) return 'disabled';
 if (ACTIVE_QUOTA_STATES.has(normalized)) return 'active';
 return null;
}

/** Only explicit upstream fields prove that Anthropic removed a window. */
function officialFiveHourStatus(body: BackendRecord, response: Response | null): 'active' | 'disabled' | 'unknown' {
 if (Object.hasOwn(body,'five_hour') && body.five_hour === null) return 'disabled';
 const window=body.five_hour&&typeof body.five_hour==='object'&&!Array.isArray(body.five_hour) ? body.five_hour as BackendRecord : null;
 const explicitStates=[window?.status,window?.state,window?.quota_status,body.five_hour_status,body.five_hour_state]
  .map(quotaState).find(Boolean) as 'active'|'disabled'|undefined;
 if (explicitStates) return explicitStates;
 for (const value of [window?.is_active,window?.enabled,window?.active,body.five_hour_enabled,body.five_hour_active]) {
  if (value === false) return 'disabled';
  if (value === true) return 'active';
 }
 if (Object.hasOwn(body,'five_hour_limit')) return body.five_hour_limit == null ? 'disabled' : 'active';
 const header=response?.headers.get('anthropic-ratelimit-unified-5h-status')?.trim().toLowerCase();
 if (header) return DISABLED_QUOTA_STATES.has(header) ? 'disabled' : ACTIVE_QUOTA_STATES.has(header) ? 'active' : 'unknown';
 if (window && (Object.hasOwn(window,'utilization') || Object.hasOwn(window,'used_percent') || Object.hasOwn(window,'resets_at'))) return 'active';
 return 'unknown';
}
import type { BackendRecord, BackendRepository } from '../services/backend-contracts.js';
import type { OAuthImportState, OnboardingInput, OnboardingOptions, ClaudeIdentity, SessionTokenInfo, ProxyBinding, OAuthResult, OAuthToken, OAuthFailure } from './oauth-account-contracts.js';
import {consoleSubscription} from './console-data.js';
import { availableProxies, proxyBindingLimit } from './outbound-proxies.js';
import { randomUUID, randomBytes, createHash } from 'node:crypto';
import { createPkcePair, oauthAuthorizeUrl, oauthConfig, oauthExchange, oauthFingerprintForTemplate, oauthRefresh, openSecret, sealSecret, requestJson, oauthRequestOptions, claudeOAuthControlPlaneHeaders } from './integrations.js';
import { importClaudeOAuthToken, OAuthTokenImportError, rejectCredentialMutation } from './oauth-token-import.js';
import { makeId, publicOAuthAccount, withTimestamps, isClaudeProvider } from './schema.js';
import { proxyConnectionUrl } from './proxy-transport.js';

function fail(code: string,message: string,status=400): never {throw new OAuthTokenImportError(status,code,message);}
const fingerprint=(v: string)=>createHash('sha256').update(v).digest('hex').slice(0,16);
const time=()=>new Date().toISOString();
const DEFAULT_ACCOUNT_NAME='Claude OAuth account';
const emailAccountName=(email: unknown)=>String(email||'').split('@')[0]!.trim();
const objectValue=(value: unknown): BackendRecord=>value&&typeof value==='object'&&!Array.isArray(value)?value as BackendRecord:{};
const shouldDeriveName=(name: unknown)=>!String(name??'').trim()||String(name).trim()===DEFAULT_ACCOUNT_NAME;

/** Normalize the profile shapes returned by Claude OAuth and by local fixtures. */
function profileIdentity(body: unknown): ClaudeIdentity | null {
 const root=objectValue(body);
 if(root.error)return null;
 const account=objectValue(root.account);
 const organization=objectValue(root.organization??account.organization);
 const email=String(root.email??account.email??'').trim();
 const accountUuid=root.account_uuid??account.uuid??account.account_uuid??root.id??null;
 if(!email&&!accountUuid)return null;
 return {
  email,
  account_uuid:accountUuid,
  organization_uuid:root.organization_uuid??root.organization_id??organization.uuid??organization.id??null,
  subscription_info:consoleSubscription(root.subscription_info??root.subscription??account.subscription_info??account.subscription??null,organization),
 };
}

async function fetchClaudeIdentity({accessToken,proxyUrl,oauthFingerprint='project'}: {accessToken: string; proxyUrl?: string; oauthFingerprint?: string}) {
 if(!accessToken)return null;
 const endpoint=process.env.OAUTH_USERINFO_URL||process.env.OAUTH_USERINFO_ENDPOINT||'https://api.anthropic.com/api/oauth/profile';
 try {
  // Match CLIProxyAPI/Claude Code's Axios-shaped control-plane request. The
  // roles lookup is advisory, but issuing it here keeps the login sequence
  // compatible with the native client and gives upstream the same companion
  // request pattern after token exchange.
  const oauthTransport=oauthRequestOptions(endpoint,{env:process.env,proxyUrl,method:'GET',oauthFingerprint},Number(process.env.OAUTH_TIMEOUT_MS)||8000);
  const result=await requestJson(endpoint,{headers:claudeOAuthControlPlaneHeaders(accessToken),method:'GET',proxyUrl},oauthTransport);
  const rolesEndpoint=process.env.OAUTH_ROLES_URL||process.env.OAUTH_CLAUDE_CLI_ROLES_URL||'https://api.anthropic.com/api/oauth/claude_cli/roles';
  if(rolesEndpoint&&rolesEndpoint!==endpoint){
   const rolesTransport=oauthRequestOptions(rolesEndpoint,{env:process.env,proxyUrl,method:'GET',oauthFingerprint},Number(process.env.OAUTH_TIMEOUT_MS)||8000);
   await requestJson(rolesEndpoint,{headers:claudeOAuthControlPlaneHeaders(accessToken),method:'GET',proxyUrl},rolesTransport);
  }
  return result.response?.ok?profileIdentity(result.body):null;
 } catch { return null; }
}

/** Keep actionable upstream diagnostics without copying JSON/HTML that could
 * contain credentials. A local Key allowlist never decides organization OAuth. */
function observationFailure(result: ObservationResult,kind: string) {
 const status=result.response?.status??null;
 const body=objectValue(result.body),upstream=objectValue(body.error);
 const rawType=typeof body.error==='string'?body.error:upstream.type;
 const knownTypes=new Set(['permission_error','authentication_error','authorization_error','invalid_request_error','rate_limit_error','overloaded_error','api_error','invalid_scope','insufficient_scope','invalid_token']);
 const upstreamType=typeof rawType==='string'&&knownTypes.has(rawType)?rawType:null;
 const rawMessage=upstream.message??body.message??body.error;
 const rawId=result.response?.headers.get('request-id')||result.response?.headers.get('x-request-id')||body.request_id;
 const requestId=typeof rawId==='string'&&/^[A-Za-z0-9._:-]{1,128}$/.test(rawId)?rawId:null;
 const detail={observation:kind,upstream_status:status,upstream_request_id:requestId,...upstreamType?{upstream_error:upstreamType}:{}};
 const label=kind==='identity'?'账号资料':'官方用量';
 if(result.response&&!result.response.ok&&typeof rawMessage==='string'&&/OAuth authentication is currently not allowed for this organization\.?/i.test(rawMessage)) {
  return new OAuthTokenImportError(502,'oauth_organization_not_allowed',`Claude 上游当前不允许该组织使用 OAuth 认证（HTTP ${status}），请检查账号所属组织及 OAuth 使用权限`,detail);
 }
 if(!result.response) {
  const timedOut=result.error==='upstream_timeout';
  return new OAuthTokenImportError(timedOut?504:502,timedOut?'claude_observation_timeout':'claude_observation_network_error',timedOut?`读取 Claude ${label}超时，请检查服务器出口和账号代理`:`无法连接 Claude ${label}接口，请检查服务器网络、DNS 和账号代理`,detail);
 }
 if(status===401)return new OAuthTokenImportError(502,'claude_observation_unauthorized',`Claude ${label}接口拒绝凭据（HTTP 401），请刷新 Token 或重新授权`,detail);
 if(status===403)return new OAuthTokenImportError(502,'claude_observation_forbidden',`Claude ${label}接口拒绝访问（HTTP 403），请核对 OAuth 权限、账号组织和出口访问策略`,detail);
 if(status===429)return new OAuthTokenImportError(502,'claude_observation_rate_limited',`Claude ${label}接口返回 HTTP 429（请求受限），请稍后重试；这不代表模型调用额度已耗尽`,detail);
 if(!result.response.ok)return new OAuthTokenImportError(502,'claude_observation_failed',`Claude ${label}接口返回 HTTP ${status}，请核对上游服务状态`,detail);
 return new OAuthTokenImportError(502,'claude_observation_invalid_response',`Claude ${label}接口未返回可识别的数据，请检查接口配置及响应格式`,detail);
}

function jwtClaims(token: unknown): BackendRecord | null {
 try {
  const parts=String(token||'').split('.');
  if(parts.length!==3)return null;
  const value=JSON.parse(Buffer.from(parts[1]!,'base64url').toString('utf8'));
  return value&&typeof value==='object'&&!Array.isArray(value)?value:null;
 } catch { return null; }
}

function identityFromClaims(claims: BackendRecord = {}) {
 if(!claims||typeof claims!=='object')return null;
 const account=(claims.account&&typeof claims.account==='object'?claims.account:{}) as BackendRecord;
 const organization=(claims.organization&&typeof claims.organization==='object'?claims.organization:{}) as BackendRecord;
 const accountUuid=claims.account_uuid??claims.accountUuid??claims.sub??account.uuid??account.id??null;
 const organizationUuid=claims.organization_uuid??claims.organizationUuid??claims.org_uuid??claims.org_id??organization.uuid??organization.id??null;
 const email=String(claims.email??account.email??'').trim();
 if(!accountUuid&&!organizationUuid&&!email)return null;
 return {email,account_uuid:accountUuid,organization_uuid:organizationUuid,subscription_info:null};
}

/**
 * A reauthorization may replace credentials only for the same upstream
 * identity. Never let a token for a different account silently take over an
 * existing local account's id, owner, proxy or usage history.
 */
function assertSameIdentity(account: BackendRecord | null | undefined, identity: ClaudeIdentity | null) {
 if(!account)return;
 const boundAccount=account.account_uuid??null;
 const boundOrganization=account.organization_uuid??null;
 const nextAccount=identity?.account_uuid??null;
 const nextOrganization=identity?.organization_uuid??null;
 if(boundAccount&&nextAccount&&String(boundAccount)!==String(nextAccount))fail('account_identity_mismatch','新凭据的账号 UUID 与当前账号不一致',409);
 if(boundOrganization&&nextOrganization&&String(boundOrganization)!==String(nextOrganization))fail('organization_identity_mismatch','新凭据的组织 UUID 与当前账号不一致',409);
 if((boundAccount||boundOrganization)&&!nextAccount&&!nextOrganization)fail('identity_verification_required','上游未返回账号 UUID 或组织 UUID，无法校验已绑定身份',409);
}

function siDetails(token: string): SessionTokenInfo | null {
 const claims=jwtClaims(token);
 if(!claims)return null;
 if(Number.isFinite(claims.exp)&&(claims.exp as number)*1000<=Date.now())fail('invalid_token_expiry','SI Token 已到期');
 return {
  account_uuid:claims.account_uuid??claims.accountUuid??claims.sub??null,
  organization_uuid:claims.organization_uuid??claims.organizationUuid??claims.org_uuid??claims.org_id??null,
  workspace_uuid:claims.workspace_uuid??claims.workspaceUuid??null,
  session_id:claims.session_id??claims.sessionId??claims.sid??null,
  environment_kind:claims.environment_kind??claims.environmentKind??null,
  role:claims.role??null,
  issued_at:Number.isFinite(claims.iat)?new Date((claims.iat as number)*1000).toISOString():null,
  expires_at:Number.isFinite(claims.exp)?new Date((claims.exp as number)*1000).toISOString():null,
 };
}

async function fetchIdentityForToken({token,proxyUrl,siInfo=null}: {token: string; proxyUrl?: string; siInfo?: SessionTokenInfo | null}): Promise<ClaudeIdentity | null> {
 const identity=await fetchClaudeIdentity({accessToken:token,proxyUrl});
 if(identity)return identity;
 if(siInfo&&(siInfo.account_uuid||siInfo.organization_uuid))return {
  email:'',
  account_uuid:siInfo.account_uuid,
  organization_uuid:siInfo.organization_uuid,
  subscription_info:null,
 };
 return null;
}

async function sessionKeyToSessionToken(sessionKey: string, proxy: ProxyBinding) {
 const endpoint=String(process.env.CLAUDE_SI_CONVERSION_URL||'').trim();
 if(!endpoint)fail('si_conversion_not_configured','未配置 SK → SI 上游端点',503);
 const base=(process.env.CLAUDE_SESSION_API_BASE||'https://claude.ai').replace(/\/$/,'');
 const result=await requestJson(endpoint,{
  method:'POST',
  headers:{accept:'application/json','content-type':'application/json',...(sessionKey?{cookie:`sessionKey=${sessionKey}`}:{})},
  body:JSON.stringify({session_key:sessionKey,base_url:base}),
  ...proxy,
 });
 if(result.error)fail('si_conversion_unavailable','SK → SI 上游不可用',502);
 if(!result.response?.ok)fail('si_conversion_failed',`SK → SI 转换失败（HTTP ${result.response?.status??'unknown'}）`,502);
 const body=(result.body&&typeof result.body==='object'?result.body:{}) as BackendRecord;
 const token=String(body.si_token??body.access_token??body.token??'').trim();
 if(!token)fail('si_conversion_invalid_response','SK → SI 上游未返回 SI Token',502);
 return token;
}

export function validateOnboardingInput(input: OnboardingInput, route: string) {
 const metadata={...input};
 if(route==='import-by-session-key/proxy-preview'){
  if(!Number.isInteger(input.session_key_count)||input.session_key_count!<1||input.session_key_count!>500)fail('invalid_batch','请填写 1–500 条 Session Key');
  delete metadata.session_key_count;
 }
 if(route==='exchange'||route==='reauthorize/exchange'){delete metadata.authorization_code;delete metadata.code_verifier;}
 if(route==='import-by-session-key/batch') {
  // Target ordering: emptiness before format, with the batch field named in
  // the message and no code-style prefix.
  if(!Array.isArray(input.session_keys)||!input.session_keys.length)fail('session_keys_empty','session_keys cannot be empty');
  if(input.session_keys.length>500)fail('session_keys_too_many','session_keys must contain at most 500 entries');
  if(input.session_keys.some(v=>typeof v!=='string'||v.length>16384||/[\s;\r\n]/.test(v)))fail('invalid_session_key','Session Key 格式错误');
  delete metadata.session_keys;
 }
 if(route==='import-access-token/batch'){
  // Access-token batches require a shared expiry; the target checks it before
  // looking at items, which is why an empty body reports expires_at.
  const expires=Number(input.expires_at);
  if(!Number.isFinite(expires)||expires<=Date.now())fail('invalid_expires_at','expires_at must be a future Unix timestamp in milliseconds');
  if(!Array.isArray(input.items)||!input.items.length)fail('items_empty','items cannot be empty');
  if(input.items.length>500)fail('items_too_many','items must contain at most 500 entries');
  for(const item of input.items){
   if(!item||typeof item!=='object'||typeof item.access_token!=='string')fail('invalid_batch_item','Token 格式错误');
   const {access_token,...rest}=item;rejectCredentialMutation(rest);
  }
  delete metadata.items;
 }
 if(route==='import-si-token/batch'){
  if(!Array.isArray(input.items)||!input.items.length)fail('items_empty','items cannot be empty');
  if(input.items.length>500)fail('items_too_many','items must contain at most 500 entries');
  for(const item of input.items){
   if(!item||typeof item!=='object'||typeof item.access_token!=='string')fail('invalid_batch_item','Token 格式错误');
   const {access_token,...rest}=item;rejectCredentialMutation(rest);
  }
  delete metadata.items;
 }
 rejectCredentialMutation(metadata);
}

export async function resolveAccountProxy(store: Pick<BackendRepository, 'collection' | 'get'>,input: OnboardingInput,index=0): Promise<ProxyBinding> {
 let id=input.outbound_proxy_id;
 const source=input.proxy_source;
 if(source?.mode==='existing')id=source.existing_ids?.[0];
 if(source?.mode==='assigned')id=source.assigned_ids?.[index];
 const auto=source?.mode==='auto'||input.outbound_proxy_mode==='auto';
 // An explicitly prebound/assigned proxy must remain pinned, even when the
 // account's eventual binding mode is auto. Re-select only unbound auto work.
 if(auto&&!(id&&(['existing','assigned'].includes(source?.mode!)||(input.id&&!source)))){
  const candidates=await availableProxies(store,{excludeIds:[source?.exclude_ids?.[index]].filter(Boolean),accountId:input.id});
  id=candidates.find(v=>v.id===source?.preferred_ids?.[index])?.id||candidates[index%candidates.length]?.id;
  if(!id)fail('proxy_unavailable','没有可用代理');
 }
 if(!id&&input.outbound_proxy_mode==='manual')fail('proxy_unavailable','指定代理模式下必须选择代理');
 if(!id)return {outbound_proxy_mode:'direct',outbound_proxy_id:null,proxyUrl:undefined};
 const proxy=await store.get('outboundProxies',id);
 if(!proxy||proxy.deleted_at||proxy.status!=='active')fail('proxy_unavailable','所选代理已停用或不存在');
 const bound=(await store.collection('oauthAccounts')).filter(v=>!v.deleted_at&&v.status!=='archived'&&v.id!==input.id&&v.outbound_proxy_id===id).length;
 const limit=await proxyBindingLimit(store);if(!input.id&&limit&&bound>=limit)fail('proxy_capacity_exceeded','所选代理绑定数已达上限',409);
 return {outbound_proxy_mode:auto?'auto':'manual',outbound_proxy_id:id,proxyUrl:proxyConnectionUrl(proxy)};
}

export async function startClaudeAuthorization({store,user,input={},accountId=null}: OnboardingOptions) {
 const state=randomBytes(16).toString('hex'), pkce=createPkcePair();
 const encrypted=sealSecret(pkce.verifier);
 if(!encrypted)fail('token_encryption_not_configured','OAuth 凭据加密尚未配置',503);
 const flow=input.oauth_flow==='setup_token'?'setup_token':'login';
 const result=oauthAuthorizeUrl('anthropic',state,{oauthFlow:flow,codeChallenge:pkce.challenge,codeChallengeMethod:pkce.method}) as {ok: boolean; code?: string; message?: string; url: string; expires_in: number; redirect_uri: string; scope: string};
 if(!result.ok)fail(result.code!,result.message!,503);
 await store.insert('oauthStates',withTimestamps({id:makeId('ostate_'),state,provider:'anthropic',owner_user_id:user?.id,account_id:accountId,oauth_flow:flow,redirect_uri:result.redirect_uri,scope:result.scope,code_verifier:encrypted,expires_at:new Date(Date.now()+600000).toISOString(),claimed_at:null,consumed_at:null},{create:true}));
 return {url:result.url,state,expires_in:result.expires_in,oauth_flow:flow};
}

async function releaseOAuthClaim(store: BackendRepository,id: unknown) {
 try {
  await store.update('oauthStates',id,row=>{
   if(row&&!row.consumed_at)row.claimed_at=null;
   return row;
  });
 } catch {}
}

// Only return known error identifiers and our own messages. Upstream JSON/HTML
// may echo the authorization code, PKCE verifier or tokens and must not be
// exposed by the API, worker results or logs.
function oauthExchangeFailure(exchanged: OAuthResult) {
 const status=Number.isInteger(exchanged.http_status)?exchanged.http_status!:null;
 const body=exchanged.body as {error?: string | {type?: string}} | undefined;
 const rawError=typeof body?.error==='string'?body.error:body?.error?.type;
 const knownErrors=new Set(['invalid_grant','invalid_request','invalid_client','unauthorized_client','unsupported_grant_type','invalid_scope','access_denied','rate_limit_error','server_error','temporarily_unavailable']);
 const upstreamError=knownErrors.has(rawError!)?rawError:null;
 let message='OAuth Token 交换失败，请重新生成授权链接后重试';
 if(exchanged.code==='oauth_timeout')message='连接 OAuth 服务超时，请检查服务器网络或所选代理后重试；若授权码已使用，请重新生成授权链接';
 else if(exchanged.code==='oauth_network_error')message='无法连接 OAuth 服务，请检查服务器网络、DNS 或所选代理后重试；若授权码已使用，请重新生成授权链接';
 else if(exchanged.code==='oauth_invalid_response')message='OAuth 服务未返回有效的 Access Token，请检查 Token 端点配置并重新授权';
 else if(status===429)message='OAuth Token 端点返回 HTTP 429（请求受限），可能与服务端限速或出口访问策略有关，不代表账号额度耗尽；请稍后重试并核对出口';
 else if(status!==null&&status>=500)message=`OAuth 上游服务暂时不可用（HTTP ${status}），请稍后重试`;
 else if(status===403)message='OAuth 上游拒绝访问（HTTP 403），请检查云服务器出口 IP、地区可用性及所选代理';
 else if(status===401||['invalid_client','unauthorized_client'].includes(upstreamError!))message='OAuth 客户端认证失败，请检查客户端 ID 及 Token 端点配置后重新授权';
 else if(status===400||upstreamError==='invalid_grant')message='OAuth 授权码或授权参数无效，可能已过期、已使用或与当前授权链接不匹配；请使用最新生成的链接重新授权';
 else if(status)message=`OAuth Token 交换失败（HTTP ${status}），请检查端点配置并重新授权`;
 return new OAuthTokenImportError(exchanged.code==='oauth_timeout'?504:502,exchanged.code||'oauth_exchange_failed',message,{upstream_status:status,...upstreamError?{upstream_error:upstreamError}:{}});
}

export async function exchangeClaudeAuthorization({store,user,input,account=null}: OnboardingOptions & {input: OnboardingInput}) {
 const selectedTemplateId=String(input.cc_template_id||account?.cc_template_id||'').trim();
 const selectedTemplate=selectedTemplateId?await store.get('disguiseTemplates',selectedTemplateId):null;
 const oauthFingerprint=oauthFingerprintForTemplate(selectedTemplate);
 let code=String(input.code||input.authorization_code||'').trim(), state=String(input.pending_state||input.state||'').trim();
 try {const url=new URL(code);code=url.searchParams.get('code')||'';const callbackState=url.searchParams.get('state');if(state&&callbackState&&state!==callbackState)fail('oauth_state_invalid','授权状态不匹配');state=callbackState||state;}catch(cause){if(cause instanceof OAuthTokenImportError)throw cause;}
 if(code.includes('#')) {const [raw,callbackState]=code.split('#');if(state&&callbackState!==state)fail('oauth_state_invalid','授权状态不匹配');code=raw!;state=callbackState!;}
 if(!state||!code)fail('oauth_state_invalid','请使用最新授权链接返回的 code#state');
 // Atomically claim a state. A failed upstream exchange releases the claim so
 // the same unspent authorization code can be retried; a completed exchange
 // consumes it permanently.
 const pending=await store.transact(rawDb=>{
  const db=rawDb as OAuthImportState;
  const row=db.oauthStates.find(v=>v.state===state);
  if(row&&!isClaudeProvider(row.provider))fail('unsupported_provider','Only Claude/Anthropic provider accounts are supported');
  if(!row||row.consumed_at||Date.parse(row.expires_at as string)<=Date.now()||row.owner_user_id!==user?.id||(row.account_id||null)!==(account?.id||null))fail('oauth_state_invalid','授权状态已使用、过期或不匹配');
  const claimAge=row.claimed_at?Date.now()-Date.parse(row.claimed_at as string):Infinity;
  if(Number.isFinite(claimAge)&&claimAge<120000)fail('oauth_state_in_use','授权状态正在处理中');
  row.claimed_at=time();return structuredClone(row);
 });
 let tokenExchangeCompleted=false;
 try {
  const codeVerifier=openSecret(pending.code_verifier);
  if(!codeVerifier)fail('oauth_verifier_unavailable','授权校验信息无法解密，可能是服务重启或更新后加密密钥发生变化；请确认所有服务使用同一持久化密钥，再重新生成授权链接',409);
  const proxy=await resolveAccountProxy(store,{...(account||{}),...input});
  const flow=pending.oauth_flow==='setup_token'?'setup_token':'login';
  const exchanged=await oauthExchange({code,state,codeVerifier,redirectUri:pending.redirect_uri||undefined,proxyUrl:proxy.proxyUrl,oauthFlow:flow,oauthFingerprint,...flow==='setup_token'?{expiresIn:31536000}:{}}) as OAuthResult;
  if(!exchanged.ok)throw oauthExchangeFailure(exchanged as OAuthResult);
  tokenExchangeCompleted=true;
  await store.update('oauthStates',pending.id,row=>({...row,claimed_at:null,consumed_at:time()}));
  const identity=flow==='login'?await fetchClaudeIdentity({accessToken:exchanged.token!.access_token,proxyUrl:proxy.proxyUrl,oauthFingerprint}):null;
  if(account){
   assertSameIdentity(account,identity);
   const token=exchanged.token!;
   const next=await store.update('oauthAccounts',account.id,old=>{
    const derivedName=identity?.email&&shouldDeriveName(old.name)?emailAccountName(identity.email):null;
    return {...old,access_token_enc:sealSecret(token.access_token),refresh_token_enc:token.refresh_token?sealSecret(token.refresh_token):null,credential_kind:flow==='setup_token'?'long_lived_access':'oauth',oauth_flow:flow,access_token_fingerprint:fingerprint(token.access_token),refresh_token_fingerprint:token.refresh_token?fingerprint(token.refresh_token):null,token_expires_at:token.expires_in?new Date(Date.now()+Number(token.expires_in)*1000).toISOString():null,token_revision:(Number(old.token_revision)||0)+1,error:null,error_code:null,error_message:null,probe_error:null,status:old.status==='disabled'?'disabled':'active',...(identity?{email:identity.email||old.email,account_uuid:identity.account_uuid??old.account_uuid,organization_uuid:identity.organization_uuid??old.organization_uuid,subscription_info:identity.subscription_info??old.subscription_info,last_identity_at:time()}:{}),...(derivedName?{name:derivedName,label:derivedName}:{}),updated_at:time()};
   });
   return {ok:true,exchanged:true,account:publicOAuthAccount(next)};
  }
  const {proxyUrl,...binding}=proxy;
  const metadata=Object.fromEntries(Object.entries(input).filter(([key])=>!["authorization_code","code_verifier","code","pending_state","state","oauth_flow","redirect_uri"].includes(key)));
  const explicitName=String(input.name??input.label??'').trim();
  const derivedName=!explicitName&&identity?.email?emailAccountName(identity.email):null;
  const imported=await importClaudeOAuthToken({store,user,input:{...metadata,...binding,access_token:exchanged.token!.access_token,refresh_token:exchanged.token!.refresh_token||'',expires_in:exchanged.token!.expires_in,overwrite_existing:true,...(identity?.email?{email:identity.email}:{}),...(identity?.account_uuid?{account_uuid:identity.account_uuid}:{}),...(identity?.organization_uuid?{organization_uuid:identity.organization_uuid}:{}),...(identity?.subscription_info?{subscription_info:identity.subscription_info}:{})}});
  const {account:importedAccount,...result}=imported;
  const next=await store.update('oauthAccounts',importedAccount.id,v=>({...v,credential_kind:flow==='setup_token'?'long_lived_access':'oauth',oauth_flow:flow,...(identity?{email:identity.email||v.email,account_uuid:identity!.account_uuid??v.account_uuid,organization_uuid:identity!.organization_uuid??v.organization_uuid,subscription_info:identity!.subscription_info??v.subscription_info,last_identity_at:time()}:{}),...(derivedName?{name:derivedName,label:derivedName}:{}),updated_at:time()}));
  return {...result,...publicOAuthAccount(next)};
 } catch(cause) {
  if(!tokenExchangeCompleted)await releaseOAuthClaim(store,pending.id);
  throw cause;
 }
}

/**
 * Replace the credentials of an existing account for the "重新授权" dialog.
 * The account record itself and every operational field (owner, group, proxy,
 * policy, template, enabled/disabled state, cooldown and history) stay put.
 */
export async function reauthorizeClaudeAccount({store,user,input={},account,mode='import'}: OnboardingOptions) {
 if(!account)fail('not_found','OAuth account not found',404);
 // The console route is `/reauthorize/si`, while the service names the
 // credential kind `si_token`. Normalize the route alias here so the HTTP
 // adapter and direct callers share one behavior.
 const normalizeMode=(value: unknown)=>{
  const normalized=String(value||'import').trim().toLowerCase();
  return normalized==='si'?'si_token':normalized;
 };
 const resolvedMode=normalizeMode(mode);
 const requestedMode=normalizeMode(input.mode||resolvedMode);
 const effectiveMode=resolvedMode==='import'?requestedMode:resolvedMode;
 const proxy=await resolveAccountProxy(store,{...account,...input});
 const proxyUrl=proxy.proxyUrl;
 const flow=account.oauth_flow==='setup_token'||account.credential_kind==='long_lived_access'?'setup_token':'login';
 let accessToken='';
 let refreshToken='';
 let expiresAt: string | null=null;
 let oauthFlow=flow;
 let credentialKind='oauth';
 let identity: ClaudeIdentity | null=null;
 let siInfo: SessionTokenInfo | null=null;
 let refreshed=false;

 if(effectiveMode==='import'){
  const suppliedAccess=String(input.access_token??'').trim();
  const suppliedRefresh=String(input.refresh_token??'').trim();
  if(!suppliedAccess&&!suppliedRefresh)fail('oauth_token_required','请填写 Refresh Token 或 Access Token');
  if(suppliedRefresh){
   const refreshedToken=await oauthRefresh(suppliedRefresh,{...proxy,oauthFlow:flow}) as OAuthResult;
   if(!refreshedToken.ok)fail(refreshedToken.code||'oauth_refresh_failed','Refresh Token 兑换新凭据失败',502);
   accessToken=String(refreshedToken.token!.access_token||'');
   refreshToken=String(refreshedToken.token!.refresh_token||suppliedRefresh);
   expiresAt=refreshedToken.token!.expires_in?new Date(Date.now()+Number(refreshedToken.token!.expires_in)*1000).toISOString():null;
   refreshed=true;
  }else{
   accessToken=suppliedAccess;
   refreshToken=suppliedRefresh;
  }
  if(!accessToken)fail('oauth_token_required','上游未返回 Access Token');
  if(input.expires_at&&!expiresAt){
   const parsed=Number(input.expires_at);
   if(Number.isFinite(parsed))expiresAt=new Date(parsed<1e12?parsed*1000:parsed).toISOString();
  }
  identity=await fetchIdentityForToken({token:accessToken,proxyUrl});
  credentialKind=flow==='setup_token'?'long_lived_access':'oauth';
 }else if(effectiveMode==='access_token'){
  accessToken=String(input.access_token??'').trim();
  if(!accessToken)fail('oauth_token_required','请填写 OAT');
  if(input.expires_at){
   const parsed=Number(input.expires_at);
   if(!Number.isFinite(parsed)||parsed<=Date.now())fail('invalid_token_expiry','请填写有效的 OAT 到期时间');
   expiresAt=new Date(parsed<1e12?parsed*1000:parsed).toISOString();
  }
  identity=await fetchIdentityForToken({token:accessToken,proxyUrl});
  credentialKind='long_lived_access';
 }else if(effectiveMode==='si_token'){
  accessToken=String(input.access_token??'').trim();
  if(!accessToken)fail('oauth_token_required','请填写 SI Token');
  siInfo=siDetails(accessToken);
  expiresAt=siInfo?.expires_at||null;
  identity=await fetchIdentityForToken({token:accessToken,proxyUrl,siInfo});
  credentialKind='session_access';
 }else if(effectiveMode==='session_key'||effectiveMode==='session_key_si'){
  const sessionKey=String(input.session_key??'').trim();
  if(!sessionKey)fail('session_key_required','请填写 Session Key');
  if(effectiveMode==='session_key_si'){
   accessToken=await sessionKeyToSessionToken(sessionKey,{proxyUrl});
   siInfo=siDetails(accessToken);
   expiresAt=siInfo?.expires_at||null;
   identity=await fetchIdentityForToken({token:accessToken,proxyUrl,siInfo});
   credentialKind='session_access';
  }else{
   const token=await exchangeSessionKey(sessionKey,{proxyUrl});
   accessToken=String(token.access_token||'');
   refreshToken=String(token.refresh_token||'');
   expiresAt=token.expires_in?new Date(Date.now()+Number(token.expires_in)*1000).toISOString():null;
   identity=await fetchIdentityForToken({token:accessToken,proxyUrl});
   credentialKind='oauth';
  }
 }else{
  fail('invalid_reauthorization_mode','不支持的重新授权方式');
 }

 assertSameIdentity(account,identity);
 const accessEnc=sealSecret(accessToken);
 const refreshEnc=refreshToken?sealSecret(refreshToken):null;
 if(!accessEnc||(refreshToken&&!refreshEnc))fail('token_encryption_not_configured','OAuth 凭据加密尚未配置',503);
 const changed=fingerprint(accessToken)!==account.access_token_fingerprint||(refreshToken&&fingerprint(refreshToken)!==account.refresh_token_fingerprint);
 const next=await store.update('oauthAccounts',account.id,old=>{
  const derivedName=identity?.email&&shouldDeriveName(old.name)?emailAccountName(identity.email):null;
  return {
   ...old,
   access_token_enc:accessEnc,
   refresh_token_enc:refreshEnc??old.refresh_token_enc??null,
   access_token_fingerprint:fingerprint(accessToken),
   refresh_token_fingerprint:refreshToken?fingerprint(refreshToken):old.refresh_token_fingerprint??null,
   token_expires_at:expiresAt??old.token_expires_at??null,
   credential_kind:credentialKind,
   oauth_flow:oauthFlow,
   auth_kind:'oauth',
   credential_present:true,
   token_revision:(Number(old.token_revision)||0)+(changed?1:0),
   error:null,
   error_code:null,
   error_message:null,
   probe_error:null,
   status:old.status==='disabled'?'disabled':'active',
   ...(refreshed?{last_refresh_at:time()}:{}),
   ...(identity?{
    email:identity.email||old.email,
    account_uuid:identity.account_uuid??old.account_uuid,
    organization_uuid:identity.organization_uuid??old.organization_uuid,
    subscription_info:identity.subscription_info??old.subscription_info,
    last_identity_at:time(),
   }:{}),
   ...(siInfo?{si_token_info:siInfo,si_credential:true}:{}),
   ...(derivedName?{name:derivedName,label:derivedName}:{}),
   updated_at:time(),
  };
 });
 return {
  ok:true,
  status:'updated',
  credential_changed:changed,
  oauth_flow:oauthFlow,
  usage_fetched:false,
  account:publicOAuthAccount(next),
 };
}

export async function refreshClaudeAccount({store,account}: {store: ObservationStore; account: BackendRecord}): Promise<BackendRecord> {
 let pending=accountRefreshes.get(store);
 if(!pending){pending=new Map();accountRefreshes.set(store,pending);}
 if(pending.has(account.id))return pending.get(account.id)!;
 const operation=(async()=>{
  const current=await store.get('oauthAccounts',account.id)||account;
  if(current.access_token_enc&&account.access_token_enc&&current.access_token_enc!==account.access_token_enc&&openSecret(current.access_token_enc))return {ok:true,status:'refreshed',account:publicOAuthAccount(current),access_token:{masked:'***',changed:true},refresh_token:{masked:null,changed:true}};
  const refreshToken=openSecret(current.refresh_token_enc);
  if(!refreshToken)fail('refresh_token_missing','该账号没有 Refresh Token，请重新授权',409);
  const proxy=await resolveAccountProxy(store,current);
  const flow=current.oauth_flow==='setup_token'||current.credential_kind==='long_lived_access'?'setup_token':'login';
  const result=await oauthRefresh(refreshToken,{...proxy,oauthFlow:flow}) as OAuthResult;
  if(!result.ok)fail(result.code||'oauth_refresh_failed','刷新 Token 失败，上游未返回有效凭据',502);
  const token=result.token!;
  const next=await store.update('oauthAccounts',current.id,v=>({...v,access_token_enc:sealSecret(token.access_token),refresh_token_enc:token.refresh_token?sealSecret(token.refresh_token):v.refresh_token_enc,access_token_fingerprint:fingerprint(token.access_token),refresh_token_fingerprint:token.refresh_token?fingerprint(token.refresh_token):v.refresh_token_fingerprint,token_expires_at:token.expires_in?new Date(Date.now()+Number(token.expires_in)*1000).toISOString():v.token_expires_at,oauth_flow:flow,last_refresh_at:time(),updated_at:time()}));
  return {ok:true,status:'refreshed',account:publicOAuthAccount(next),access_token:{masked:'***',changed:true},refresh_token:{masked:token.refresh_token?'***':null,changed:Boolean(token.refresh_token)}};
 })();
 pending.set(account.id,operation);
 try{return await operation;}finally{if(pending.get(account.id)===operation)pending.delete(account.id);}
}

const accountRefreshes=new WeakMap<ObservationStore, Map<unknown, Promise<BackendRecord>>>();

async function exchangeSessionKey(key: string,proxy: ProxyBinding): Promise<OAuthToken> {
 const base=process.env.CLAUDE_SESSION_API_BASE||'https://claude.ai';
 const headers={accept:'application/json','content-type':'application/json',cookie:`sessionKey=${key}`};
 const orgs=await requestJson(`${base}/api/organizations`,{headers,...proxy});
 if(!orgs.response?.ok||!Array.isArray(orgs.body)||!orgs.body[0]?.uuid)fail('account_session_invalid','Session Key 无效或账号没有组织',502);
 const pkce=createPkcePair(),state=randomUUID(), cfg=oauthConfig();
 const authorize=await requestJson(`${base}/api/oauth/claude_cli/authorize`,{method:'POST',headers,...proxy,body:JSON.stringify({client_id:cfg.clientId,redirect_uri:cfg.redirectUri,response_type:'code',scope:cfg.scopes,state,code_challenge:pkce.challenge,code_challenge_method:pkce.method,organization_uuid:(orgs.body as BackendRecord[])[0]!.uuid})});
 if(!authorize.response?.ok)fail('session_authorization_failed','Session Key 授权失败，需要重新登录 Claude',502);
 const authorized=authorize.body as {code?: string; redirect_uri?: string} | null;
 let code: string | null | undefined=authorized?.code;
 if(!code&&authorized?.redirect_uri){const url=new URL(authorized.redirect_uri);code=url.searchParams.get('code');if(url.searchParams.get('state')!==state)fail('oauth_state_invalid','Session Key 授权状态不匹配');}
 if(!code)fail('session_authorization_failed','Claude 未返回授权码',502);
 const exchanged=await oauthExchange({code,state,codeVerifier:pkce.verifier,proxyUrl:proxy.proxyUrl}) as OAuthResult;
 if(!exchanged.ok)fail('oauth_exchange_failed','Session Key 换取 OAuth Token 失败',502);
 return exchanged.token!;
}

export async function importClaudeBatch({store,user,input,kind,onboardingQueueId=null}: OnboardingOptions & {input: OnboardingInput; kind: string}) {
 const entries: Array<BackendRecord & {key?: string; access_token?: string; name?: unknown}>=kind==='session_key'?input.session_keys!.map((key,i)=>({key,name:`${input.name_prefix||'claude-'}${i+1}`})):input.items!;
 const results: BackendRecord[]=[];
 for(const [index,entry] of entries.entries()){
  let binding: ProxyBinding={};
  try {
   binding=await resolveAccountProxy(store,input,index);
   let token: OAuthToken,expiry=input.expires_at;
   if(kind==='session_key')token=await exchangeSessionKey(entry.key!,{proxyUrl:binding.proxyUrl});
   else {
    const access=entry.access_token!;
    if(kind==='access_token'&&!/^sk-ant-oat01-[A-Za-z0-9_-]{20,}$/.test(access))fail('invalid_oat','OAT 格式错误');
    if(kind==='si_token'){
     if(!/^sk-ant-si-[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(access))fail('invalid_si_token','SI Token 格式错误');
     let claims;try{claims=JSON.parse(Buffer.from(access.split('.')[1]!,'base64url').toString());}catch{fail('invalid_si_token','SI Token 到期信息无效');}
     if(!Number.isFinite(claims.exp)||(claims.exp as number)*1000<=Date.now())fail('invalid_token_expiry','SI Token 已到期');expiry=(claims.exp as number)*1000;
    }
    if(kind==='access_token'&&(!Number.isFinite(Number(expiry))||Number(expiry)<=Date.now()))fail('invalid_token_expiry','请填写有效到期时间');
    const checked=await requestJson(process.env.CLAUDE_TOKEN_TEST_URL||process.env.CLAUDE_PROBE_URL||'https://api.anthropic.com/v1/models',{headers:{authorization:`Bearer ${access}`,'anthropic-version':'2023-06-01','anthropic-beta':'oauth-2025-04-20'},proxyUrl:binding.proxyUrl});
    if(!checked.response?.ok)fail('oauth_token_rejected','Token 验证失败，请检查凭据和代理',502);
    token={access_token:access};
   }
   const {proxyUrl,...proxyFields}=binding;
   const imported=await importClaudeOAuthToken({store,user,onboardingQueueId,input:{...Object.fromEntries(Object.entries(input).filter(([k])=>!['items','session_keys','proxy_source','expires_at','name_prefix'].includes(k))),...proxyFields,name:entry.name,access_token:token.access_token,refresh_token:token.refresh_token||'',...(token.expires_in?{expires_in:token.expires_in}:expiry?{expires_at:expiry}:{})}});
   if(kind!=='session_key')await store.update('oauthAccounts',imported.account.id,v=>({...v,credential_kind:kind==='si_token'?'session_inference':'long_lived_access'}));
   results.push({index,ok:true,status:'imported',account_id:imported.account.id,name:imported.account.name,account:imported.account,proxy_id:binding.outbound_proxy_id});
  } catch(caught){const cause=caught as OAuthFailure; results.push({index,ok:false,status:cause.code==='account_already_exists'?'duplicate':'failed',duplicate:cause.code==='account_already_exists',...(cause.code==='account_already_exists'?{account_id:(cause.detail?.existing as BackendRecord | undefined)?.id??null}:{}),error:cause instanceof OAuthTokenImportError?cause.message:'导入失败',code:cause.code||'import_failed',proxy_id:binding.outbound_proxy_id||null});}
 }
 const ok=results.filter(v=>v.ok).length,duplicate=results.filter(v=>v.duplicate).length;
 return {ok,success:ok,total:results.length,duplicate,failed:results.length-ok-duplicate,status:ok?'imported':'failed',results};
}

export async function readClaudeObservation({store,account,kind}: {store: ObservationStore; account: BackendRecord; kind: string}) {
 let current=await store.get('oauthAccounts',account.id)||account;
 let token=openSecret(current.access_token_enc);
 const expiresAt=Date.parse((current.token_expires_at||'') as string);
 if(current.refresh_token_enc&&(!token||(Number.isFinite(expiresAt)&&expiresAt<=Date.now()+30000))){
  await refreshClaudeAccount({store,account:current});
  current=await store.get('oauthAccounts',account.id)||current;
  token=openSecret(current.access_token_enc);
 }
 if(!token)fail('oauth_token_missing','账号没有 Access Token，请先刷新或重新授权',409);
 const proxy=await resolveAccountProxy(store,current);
 const endpoint=kind==='identity'?(process.env.OAUTH_USERINFO_URL||process.env.OAUTH_USERINFO_ENDPOINT||'https://api.anthropic.com/api/oauth/profile'):(process.env.CLAUDE_USAGE_URL||'https://api.anthropic.com/api/oauth/usage');
 const templateId=current.cc_template_id||current.disguise_template_id;
 const template=templateId?(await store.collection('disguiseTemplates')).find(row=>row.id===templateId):null;
 const oauthFingerprint=oauthFingerprintForTemplate(template);
 const request=(accessToken: string)=>requestJson(endpoint,{method:'GET',headers:{...claudeOAuthControlPlaneHeaders(accessToken),'anthropic-beta':'oauth-2025-04-20'},proxyUrl:proxy.proxyUrl},
  oauthRequestOptions(endpoint,{env:process.env,proxyUrl:proxy.proxyUrl,method:'GET',oauthFingerprint},Number(process.env.OAUTH_TIMEOUT_MS)||8000));
 let result=await request(token) as ObservationResult;
 if(result.response?.status===401&&current.refresh_token_enc){
  await refreshClaudeAccount({store,account:current});
  current=await store.get('oauthAccounts',account.id)||current;
  token=openSecret(current.access_token_enc);
  if(token)result=await request(token) as ObservationResult;
 }
 if(!result.response?.ok||!result.body||typeof result.body!=='object'||Array.isArray(result.body)||result.body.error||!(kind==='identity'?(result.body.email||result.body.account?.email||result.body.account_uuid||result.body.account?.uuid||result.body.id):Object.keys(result.body).some(k=>/^five_hour|^seven_day/.test(k))))throw observationFailure(result,kind);
 const body=result.body,identity=kind==='identity'?profileIdentity(body):null;
 if(kind==='identity'&&!identity)throw observationFailure(result,kind);
 const next=await store.update('oauthAccounts',account.id,v=>{
 if(kind!=='identity'){
  const status=officialFiveHourStatus(body,result.response);
  const next: BackendRecord={...v,claude_utilization:body,usage_updated_at:time(),last_usage_error:null,updated_at:time()};
  if(status==='disabled') next.official_quota_status={five_hour:'disabled',checked_at:time(),source:'claude_usage'};
  else delete next.official_quota_status;
  return next;
 }
  const email=identity!.email||v.email;
  const derivedName=shouldDeriveName(v.name)?emailAccountName(email):null;
  return {...v,email,account_uuid:identity!.account_uuid??v.account_uuid,organization_uuid:identity!.organization_uuid??v.organization_uuid,subscription_info:identity!.subscription_info??v.subscription_info,last_identity_at:time(),...(derivedName?{name:derivedName,label:derivedName}:{}),updated_at:time()};
 });
 return {ok:true,status:'updated',account:publicOAuthAccount(next),subscription_info:publicOAuthAccount(next).subscription_info,usage:kind==='usage'?publicOAuthAccount(next).claude_utilization:undefined,access_token_masked:'***'};
}
