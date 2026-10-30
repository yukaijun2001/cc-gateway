import { openSecret } from './integrations.js';
import http from 'node:http';
import https from 'node:https';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
// Keep the existing runtime workspace's ESM dependencies; do not install duplicates.
const runtimeRequire = createRequire(new URL('../../../src/package.json', import.meta.url));
type ProxyAgentConstructor = new (url: URL) => http.Agent;
const { HttpProxyAgent } = await import(pathToFileURL(runtimeRequire.resolve('http-proxy-agent')).href) as { HttpProxyAgent: ProxyAgentConstructor };
const { HttpsProxyAgent } = await import(pathToFileURL(runtimeRequire.resolve('https-proxy-agent')).href) as { HttpsProxyAgent: ProxyAgentConstructor };
const { SocksProxyAgent } = await import(pathToFileURL(runtimeRequire.resolve('socks-proxy-agent')).href) as { SocksProxyAgent: ProxyAgentConstructor };
export type ProxyRecord = Record<string, unknown>;
export interface ProxyRequestOptions extends Omit<RequestInit, 'headers'> { proxyUrl?: string; headers?: http.OutgoingHttpHeaders }
export interface ProxyObservation extends Record<string, unknown> { ok: boolean; health_status: string; latency_ms: number; http_status: number | null }
const errorField = (cause: unknown) => cause as { message?: unknown; name?: unknown } | null | undefined;
import { TolerantHttpProxyAgent } from './http-connect-agent.js';

export const PROXY_SCHEMES = new Set(['http:','https:','socks4:','socks4a:','socks5:','socks5h:']);

function isLoopbackOrPrivateHost(hostname: unknown) {
 const host=String(hostname||'').toLowerCase().replace(/^\[|\]$/g,'');
 if(host==='localhost'||host==='::1'||host==='0.0.0.0')return true;
 if(/^127\./.test(host)||/^10\./.test(host)||/^192\.168\./.test(host))return true;
 return /^172\.(1[6-9]|2\d|3[0-1])\./.test(host);
}

function noProxyMatches(hostname: unknown, value: unknown) {
 for(const raw of String(value||'').split(',').map(v=>v.trim()).filter(Boolean)){
  if(raw==='*')return true;
  const entry=raw.replace(/^\./,'').replace(/:\d+$/,'').toLowerCase();
  const host=String(hostname||'').toLowerCase();
  if(host===entry||host.endsWith(`.${entry}`))return true;
 }
 return false;
}

/** Use the operator's standard proxy environment for external upstreams.
 * Loopback and private test servers stay direct, which keeps local mocks
 * deterministic while production traffic follows HTTPS_PROXY/ALL_PROXY. */
export function environmentProxyUrl(targetUrl: string | URL, env = process.env) {
 let parsed;
 try { parsed = new URL(targetUrl); } catch { return undefined; }
 const hostname = parsed.hostname;
 if (isLoopbackOrPrivateHost(hostname)) return undefined;
 if (noProxyMatches(hostname, env.NO_PROXY || env.no_proxy)) return undefined;
 const candidates = parsed.protocol === 'https:'
  ? [env.HTTPS_PROXY, env.https_proxy, env.ALL_PROXY, env.all_proxy]
  : [env.HTTP_PROXY, env.http_proxy, env.ALL_PROXY, env.all_proxy];
 return candidates.map(value => String(value || '').trim()).find(Boolean);
}

export async function transportRequest(url: string | URL, options: ProxyRequestOptions = {}, timeoutMs = 8000): Promise<Response> {
 const {proxyUrl: requestedProxyUrl, ...requestOptions} = options;
 const proxyUrl = requestedProxyUrl || environmentProxyUrl(url);
 if (!proxyUrl) return fetch(url,{redirect:'manual',...requestOptions,signal:AbortSignal.timeout(timeoutMs)} as RequestInit);
 const target=new URL(url), proxy=new URL(proxyUrl);
 if(!PROXY_SCHEMES.has(proxy.protocol)) throw Error('unsupported_proxy_scheme');
 const agent=proxy.protocol.startsWith('socks')
  ? new SocksProxyAgent(proxy)
  : target.protocol==='https:'
   ? proxy.protocol==='http:' ? new TolerantHttpProxyAgent(proxy) : new HttpsProxyAgent(proxy)
   : new HttpProxyAgent(proxy);
 try {
  return await new Promise<Response>((resolve,reject)=>{
   const request=(target.protocol==='https:'?https:http).request(target,{method:requestOptions.method||'GET',headers:requestOptions.headers,agent},res=>{
    const chunks: Buffer[]=[];let size=0;
    res.on('data',chunk=>{size+=chunk.length;if(size>8*1024*1024){request.destroy(Error('upstream_response_too_large'));return;}chunks.push(chunk);});
    res.on('error',reject);res.on('end',()=>{try {const headers=new Headers();for(const [key,value] of Object.entries(res.headers))for(const item of Array.isArray(value)?value:[value])if(item!==undefined)headers.append(key,item);resolve(new Response([204,205,304].includes(res.statusCode as number)||requestOptions.method==='HEAD'?null:Buffer.concat(chunks),{status:res.statusCode,headers}));}catch(error){reject(error);}});
   });
   const timer=setTimeout(()=>request.destroy(Error('upstream_timeout')),timeoutMs);
   request.once('close',()=>clearTimeout(timer));request.on('error',reject);
   if(requestOptions.body)request.write(requestOptions.body as string | Uint8Array);request.end();
  });
 } finally { agent.destroy(); }
}

export function proxyConnectionUrl(proxy: ProxyRecord) {
 const value=openSecret(proxy.url_enc)||proxy.url||proxy.proxy_url||`${proxy.scheme||'http'}://${proxy.host}:${proxy.port||80}`;
 const url=new URL(value as string);
 if(!PROXY_SCHEMES.has(url.protocol))throw Error('unsupported_proxy_scheme');
 if(proxy.username)url.username=proxy.username as string;if(proxy.password)url.password=proxy.password as string;
 return url.toString();
}

export async function probeProxy(proxy: ProxyRecord): Promise<ProxyObservation> {
 const start=Date.now();
 try {
  const response=await transportRequest(process.env.PROXY_TEST_URL||'https://www.cloudflare.com/cdn-cgi/trace',{proxyUrl:proxyConnectionUrl(proxy)},Number(process.env.PROXY_TEST_TIMEOUT_MS)||5000);
  const text=await response.text(); const fields=Object.fromEntries(text.split('\n').map(v=>v.split('=')));
  const ok=response.ok;
  return {ok,status:ok?'healthy':'unhealthy',health_status:ok?'healthy':'unhealthy',http_status:response.status,latency_ms:Date.now()-start,observed_ip:fields.ip||null,cloudflare_ok:ok&&Boolean(fields.colo),cloudflare_colo:fields.colo||null,error:ok?null:`upstream_http_${response.status}`};
 } catch(cause) {return {ok:false,status:'unhealthy',health_status:'unhealthy',latency_ms:Date.now()-start,http_status:null,error:`经代理连接上游失败：${errorField(cause)?.message||'proxy_connection_failed'}`};}
}

function positiveNumber(value: unknown, fallback: number) {
 const parsed=Number(value);
 return Number.isFinite(parsed)&&parsed>0?parsed:fallback;
}

async function qualityLatency(proxyUrl: string) {
 const target=String(process.env.PROXY_QUALITY_LATENCY_URL||'https://api.anthropic.com/v1/models').trim();
 const timeout=positiveNumber(process.env.PROXY_QUALITY_LATENCY_TIMEOUT_MS,3000);
 const started=Date.now();
 const response=await transportRequest(target,{
  method:'GET',
  headers:{accept:'application/json','user-agent':'claude-console-proxy-quality/1.0'},
  proxyUrl,
 },timeout);
 await response.arrayBuffer().catch(()=>new ArrayBuffer(0));
 // Any HTTP response proves that the proxy can carry a request to the
 // configured upstream. Authentication/status is deliberately not part of the
 // network-quality score.
 if(response.status>=500)throw Error(`upstream_http_${response.status}`);
 return Date.now()-started;
}

async function qualityUpload(proxyUrl: string) {
 const target=String(process.env.PROXY_QUALITY_UPLOAD_URL||'https://speed.cloudflare.com/__up').trim();
 const bytes=Math.max(1,Math.trunc(positiveNumber(process.env.PROXY_QUALITY_UPLOAD_BYTES,512*1024)));
 const timeout=positiveNumber(process.env.PROXY_QUALITY_UPLOAD_TIMEOUT_MS,20000);
 const payload=Buffer.alloc(bytes,0x63);
 const started=Date.now();
 const response=await transportRequest(target,{
  method:'POST',
  headers:{
   accept:'*/*',
   'content-type':'application/octet-stream',
   'content-length':String(payload.length),
   'user-agent':'claude-console-proxy-quality/1.0',
  },
  body:payload,
  proxyUrl,
 },timeout);
 await response.arrayBuffer().catch(()=>new ArrayBuffer(0));
 const elapsed=Math.max(1,Date.now()-started);
 if(response.status<200||response.status>=300)throw Error(`upload_http_${response.status}`);
 return {upload_kbps:bytes/1024/(elapsed/1000),elapsed_ms:elapsed,bytes};
}

/**
 * The observed quality mode performs three real network operations through the
 * selected proxy: Cloudflare reachability, an independent upstream latency
 * sample, and a fixed-size upload sample. Endpoints and thresholds are
 * deployment-configurable so the same implementation can be verified against a
 * local HTTP upstream without fabricating measurements.
 */
export async function probeProxyQuality(proxy: ProxyRecord, options: {proxyUrl?: string}={}) {
 const connectivity=await probeProxy(proxy);
 const checkedAt=new Date().toISOString();
 if(!connectivity.ok)return {
  ...connectivity,
  quality_ok:false,
  upstream_latency_ms:null,
  upload_kbps:null,
  quality_error:connectivity.error||'Cloudflare 连通性测试失败',
  quality_checked_at:checkedAt,
 };
 let proxyUrl;
 try { proxyUrl=options.proxyUrl||proxyConnectionUrl(proxy); }
 catch(cause) {
  return {...connectivity,quality_ok:false,upstream_latency_ms:null,upload_kbps:null,quality_error:errorField(cause)?.message||'代理地址无效',quality_checked_at:checkedAt};
 }
 const maxLatency=positiveNumber(process.env.PROXY_QUALITY_MAX_LATENCY_MS,3000);
 const minUpload=positiveNumber(process.env.PROXY_QUALITY_MIN_UPLOAD_KBPS,80);
 const errors=[];
 let upstreamLatency=null;
 let upload=null;
 try { upstreamLatency=await qualityLatency(proxyUrl); }
 catch(cause) { errors.push(errorField(cause)?.name==='TimeoutError'||/timeout/i.test(String(errorField(cause)?.message))?'上游延迟测试超时':`上游延迟测试失败：${errorField(cause)?.message||'unknown'}`); }
 try { upload=await qualityUpload(proxyUrl); }
 catch(cause) { errors.push(errorField(cause)?.name==='TimeoutError'||/timeout/i.test(String(errorField(cause)?.message))?'上传测速超时':`上传测速失败：${errorField(cause)?.message||'unknown'}`); }
 if(upstreamLatency!=null&&upstreamLatency>maxLatency)errors.push(`上游延迟 ${upstreamLatency}ms 超过 ${maxLatency}ms`);
 if(upload&&upload.upload_kbps<minUpload)errors.push(`上传速度 ${upload.upload_kbps.toFixed(1)}KB/s 低于 ${minUpload}KB/s`);
 const qualityOk=errors.length===0;
 return {
  ...connectivity,
  quality_ok:qualityOk,
  upstream_latency_ms:upstreamLatency,
  upload_kbps:upload?Number(upload.upload_kbps.toFixed(2)):null,
  upload_elapsed_ms:upload?.elapsed_ms??null,
  upload_bytes:upload?.bytes??null,
  quality_error:qualityOk?null:errors.join('；'),
  quality_checked_at:checkedAt,
  thresholds:{max_upstream_latency_ms:maxLatency,min_upload_kbps:minUpload},
 };
}
