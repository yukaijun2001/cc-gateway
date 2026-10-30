import type { ManagedProxy, ProxyAccount, ProxyActor, ProxyStore, ProxyInput, ProxyContext } from './proxy-management-contracts.js';
import { makeId, withTimestamps } from './schema.js';
import { sealSecret } from './integrations.js';
import { OAuthTokenImportError } from './oauth-token-import.js';
import { probeProxy, proxyConnectionUrl, PROXY_SCHEMES } from './proxy-transport.js';
import { startProxyTestRun } from './proxy-test-runs.js';
const stamp=()=>new Date().toISOString();
const fail: (message: string, code?: string, status?: number) => never = (message,code='invalid_proxy',status=400)=>{throw new OAuthTokenImportError(status,code,message);};
const visible=(row: ManagedProxy,user: ProxyActor)=>user?.role==='admin'||row.owner_user_id===user?.id||row.vendor_ids?.includes(user?.id);
const writable=(row: ManagedProxy,user: ProxyActor)=>user?.role==='admin'||row.owner_user_id===user?.id;

/** Accept the import textarea's scheme-less host:port[:username:password]
 * form as well as a complete proxy URL.  The target UI advertises both. */
export function proxyImportUrl(value: unknown){
 const line=String(value??'').trim();
 if(!line)fail('代理协议或地址无效');
 if(/^[a-z][a-z0-9+.-]*:\/\//i.test(line))return line;
 let host: string,rest: string;
 if(line.startsWith('[')){
  const end=line.indexOf(']');
  if(end<0||line[end+1]!==':')fail('代理协议或地址无效');
  host=line.slice(0,end+1);rest=line.slice(end+2);
 }else{
  const separator=line.indexOf(':');
  if(separator<=0)fail('代理协议或地址无效');
  host=line.slice(0,separator);rest=line.slice(separator+1);
  if(host.includes(':')||/[\s/@?#]/.test(host))fail('代理协议或地址无效');
 }
 const match=/^(\d{1,5})(?::(.*))?$/.exec(rest);
 if(!match)fail('代理协议或地址无效');
 const port=Number(match[1]);
 if(!Number.isInteger(port)||port<1||port>65535)fail('代理协议或地址无效');
 const credentials=match[2];
 if(credentials===undefined||credentials==='')return `http://${host}:${port}/`;
 const separator=credentials.indexOf(':');
 if(separator<=0||separator===credentials.length-1)fail('代理协议或地址无效');
 let url: URL;
 try{url=new URL(`http://${host}:${port}/`);}catch{fail('代理协议或地址无效');}
 url.username=credentials.slice(0,separator);
 url.password=credentials.slice(separator+1);
 return url.toString();
}
export async function proxyBindingLimit(store: { collection(name: 'settings'): Promise<ProxyInput[]> }){return Math.max(0,Number((await store.collection('settings')).find(v=>v.key==='outbound_proxy_max_accounts_per_proxy')?.value)||0);}
export function proxyView(proxy: ManagedProxy,accounts: ProxyAccount[]=[],limit=0){
 let parsed;try{parsed=new URL(proxyConnectionUrl(proxy));}catch{parsed=new URL('http://invalid');}
 const bound=accounts.filter(v=>!v.deleted_at&&v.status!=='archived'&&v.outbound_proxy_id===proxy.id).length;
 const {url_enc,password,url,proxy_url,...rest}=proxy;
 parsed.password='';parsed.username='';
 return {...rest,url:parsed.toString(),display_url:parsed.toString(),scheme:parsed.protocol.slice(0,-1),host:parsed.hostname,port:Number(parsed.port)||(parsed.protocol==='https:'?443:80),has_credentials:Boolean(url_enc||password),vendor_ids:proxy.vendor_ids||[],status:proxy.status||'active',health_status:proxy.health_status||'unknown',last_health_latency_ms:proxy.last_test?.latency_ms??null,success_count:Number(proxy.success_count)||0,fail_count:Number(proxy.fail_count)||0,bound_account_count:bound,bound_account_limit:limit,max_accounts:limit,at_bound_account_limit:limit>0&&bound>=limit,selectable:proxy.status==='active'&&proxy.health_status!=='unhealthy'&&!(limit>0&&bound>=limit),assignment_locked:Boolean(proxy.assignment_locked)};
}
export async function availableProxies(store: { collection(name: 'settings' | 'oauthAccounts' | 'outboundProxies'): Promise<ProxyInput[]> },{excludeIds=[],accountId=null}: {excludeIds?: unknown[]; accountId?: unknown}={}){
 const accounts=(await store.collection('oauthAccounts')).filter(v=>v.id!==accountId),limit=await proxyBindingLimit(store);
 return (await store.collection('outboundProxies') as ManagedProxy[]).filter(v=>!v.deleted_at&&!excludeIds.includes(v.id)&&proxyView(v,accounts,limit).selectable);
}
function normalize(input: ProxyInput,old: Partial<ManagedProxy>={}): Omit<ManagedProxy, 'id'>{
 let url: URL;try{
  const raw=input.url||input.proxy_url;
  url=new URL(raw?proxyImportUrl(raw):(input.host?`${input.scheme||'http'}://${input.host}:${input.port||80}`:proxyConnectionUrl(old)));
 }catch(cause){if(cause instanceof OAuthTokenImportError)throw cause;fail('请输入有效的代理 URL');}
 if(!PROXY_SCHEMES.has(url.protocol)||!url.hostname||url.search||url.hash||!['','/'].includes(url.pathname))fail('代理协议或地址无效');
 // The edit form receives a sanitized URL. Retain stored authentication when
 // it submits that same endpoint without explicitly changing credentials.
 if(old.url_enc && !url.username && !url.password && input.username===undefined && input.password===undefined){
  const previous=new URL(proxyConnectionUrl(old));
  if(previous.protocol===url.protocol&&previous.hostname===url.hostname&&previous.port===url.port){url.username=previous.username;url.password=previous.password;}
 }
 if(input.username!==undefined)url.username=input.username as string;if(input.password!==undefined)url.password=input.password as string;
 const status=input.status??old.status??'active';if(!['active','disabled'].includes(status as string))fail('代理状态无效');
 const credentials=Boolean(url.username||url.password);const encrypted=credentials?sealSecret(url.toString()):null;
 if(credentials&&!encrypted)fail('代理凭据加密尚未配置','token_encryption_not_configured',503);
 const plain=new URL(url);plain.username='';plain.password='';
 const {password,username,proxy_url,...metadata}=old;
 return {...metadata,name:String(input.name??old.name??`${url.hostname}:${url.port||80}`),url:plain.toString(),url_enc:encrypted,status: status as string,updated_at:stamp()};
}
async function testAndSave(store: ProxyStore,row: ManagedProxy,{disable=false,retest=false}={}){
 let observation=await probeProxy(row),retested=false,recovered=false;
 if(retest&&!observation.ok){retested=true;await new Promise(resolve=>setTimeout(resolve,2000));observation=await probeProxy(row);recovered=observation.ok;}
 const next=await store.update('outboundProxies',row.id,v=>({...v,status:disable&&!observation.ok?'disabled':v.status,health_status:observation.health_status,last_test_at:stamp(),last_test_ok:observation.ok,last_test:{...observation,tested_at:stamp()},success_count:(Number(v.success_count)||0)+(observation.ok?1:0),fail_count:(Number(v.fail_count)||0)+(observation.ok?0:1),updated_at:stamp()}));
 return {proxy_id:row.id,id:row.id,name:row.name,...observation,status:next.status,retested,recovered_on_retest:recovered};
}
export async function handleOutboundProxyApi(ctx: ProxyContext,p: string){
 const {req,res,url,store,u,json,error,readJson}=ctx;
 if(p!=='/admin/outbound-proxies'&&!p.startsWith('/admin/outbound-proxies/'))return false;
 const tail=p.slice('/admin/outbound-proxies'.length).split('/').filter(Boolean).map(decodeURIComponent);
 // Vendor-account matrix captured from the target on 2026-10-25:
 //   GET  /admin/outbound-proxies                     200 (own rows only)
 //   POST /admin/outbound-proxies                     403
 //   GET  /admin/outbound-proxies/test-runs/latest    200
 //   POST /admin/outbound-proxies/test-runs           202
 //   GET  /admin/outbound-proxies/test-runs           403
 //   *    /admin/outbound-proxies/{id}(/...)          403 except PATCH/DELETE/test 404
 // Every denied vendor call answers {"error":"Not available for vendor accounts"}.
 const vendorDenied=()=>json(res,403,{error:'Not available for vendor accounts'});
 const isVendor=u?.role==='vendor';
 if(isVendor&&!tail.length&&['POST','PUT','PATCH','DELETE'].includes(req.method!))return vendorDenied();
 // A vendor may only read the collection and POST/GET test-runs.  Any per-id
 // GET (including vendor-grants) is supplier-forbidden, while writes on a
 // concrete id keep the target's 404 for unknown proxies.
 if(isVendor&&tail.length&&req.method==='GET'&&tail[0]!=='test-runs')return vendorDenied();
 const accounts=await store.collection('oauthAccounts'),limit=await proxyBindingLimit(store);
 const view=(row: ManagedProxy)=>({...proxyView(row,accounts,limit),is_owner:writable(row,u)});
 if(!tail.length&&req.method==='GET'){
  let rows=(await store.collection('outboundProxies')).filter(v=>!v.deleted_at&&visible(v,u)).map(view);
  if(url.searchParams.get('available_for_binding')==='1')rows=rows.filter(v=>v.selectable||v.id===url.searchParams.get('include_proxy_id'));
  const q=(url.searchParams.get('q')||'').toLowerCase();if(q)rows=rows.filter(v=>[v.id,v.name,v.host].join(' ').toLowerCase().includes(q));
  for(const key of ['status','health_status','scheme'])if(url.searchParams.get(key))rows=rows.filter(v=>v[key as keyof typeof v]===url.searchParams.get(key));
  const page=Math.max(1,Number(url.searchParams.get('page'))||1),size=Math.max(1,Math.min(1000,Number(url.searchParams.get('limit'))||50));
  return json(res,200,{proxies:rows.slice((page-1)*size,page*size),total:rows.length,page,limit:size});
 }
 if(!tail.length&&['POST','PUT'].includes(req.method!)){
  const input=await readJson(req);const row=withTimestamps({ ...normalize(input),id:makeId('proxy_'),vendor_ids:u.role==='admin'?(input.vendor_ids||[]) as unknown[]:[],owner_user_id:u.role==='admin'?input.owner_user_id||null:u.id,assignment_locked:Boolean(input.proxy_assign_once)},{create:true});
  await store.insert('outboundProxies',row);return json(res,201,view(row as ManagedProxy));
 }
 if(tail[0]==='import'&&req.method==='POST'){
  const input=await readJson(req),lines=String(input.text||'').split(/\r?\n/),proxies=[],errors=[];
  // The target rejects an empty import body before any proxy parsing.
  if(!String(input.text||'').trim())return json(res,400,{error:'text is required'});
  if(lines.length>1000)fail('一次最多导入 1000 条代理');
  for(const [index,raw] of lines.entries()){
   const line=raw.trim();if(!line)continue;
   try{
    const row=withTimestamps({...normalize({url:line}),id:makeId('proxy_'),vendor_ids:[],owner_user_id:u.role==='admin'?input.owner_user_id||null:u.id},{create:true});
    const observation=await probeProxy(row);
    if(!observation.ok){errors.push({line:index+1,input:line,error:observation.error});continue;}
    Object.assign(row,{health_status:observation.health_status,last_test_at:stamp(),last_test_ok:true,last_test:{...observation,tested_at:stamp()},success_count:1,fail_count:0});
    await store.insert('outboundProxies',row);proxies.push(row);
   }catch(cause){errors.push({line:index+1,input:line,error:cause instanceof OAuthTokenImportError?cause.message:'代理导入失败'});}
  }
  return json(res,200,{imported:proxies.length,failed:errors.length,errors,tested:true});
 }
 if(tail[0]==='delete-batch'&&req.method==='POST'){
  const input=await readJson(req),ids=Array.isArray(input?.ids)?input.ids:[],action=input?.account_action||'archive';
  // Target shape (probed 2026-10-25): `ids` is required and the body always
  // carries `rejected_proxy_ids`; an unreachable id list is a 409 with the
  // offending ids, not a silent partial delete.
  if(!ids.length)return json(res,400,{error:'ids is required',rejected_proxy_ids:[]});
  const known=await store.collection('outboundProxies');
  const rejected=ids.filter(id=>!known.some(v=>v.id===id&&!v.deleted_at&&writable(v,u)));
  if(rejected.length)return json(res,409,{error:'some proxies are missing or not accessible',rejected_proxy_ids:rejected});
  if(!['archive','reassign'].includes(action as string))fail('账号处理方式无效');
  let deleted=0,archived_accounts=0,reassigned_accounts=0;
  await store.transact(db=>{
   const targets=db.outboundProxies.filter(v=>ids.includes(v.id)&&!v.deleted_at&&writable(v,u));const targetIds=new Set(targets.map(v=>v.id));
   for(const account of db.oauthAccounts.filter(v=>!v.deleted_at&&targetIds.has(v.outbound_proxy_id!))){
    if(action==='archive'){account.status='archived';account.deleted_at=stamp();archived_accounts++;}
    else{const replacement=db.outboundProxies.find(v=>!v.deleted_at&&!targetIds.has(v.id)&&visible(v,u)&&proxyView(v,db.oauthAccounts,limit).selectable);if(!replacement)fail('没有可用代理，删除未执行','proxy_unavailable',409);account.outbound_proxy_id=replacement.id;account.outbound_proxy_mode='auto';reassigned_accounts++;}
    account.updated_at=stamp();
   }
   for(const row of targets){row.status='deleted';row.deleted_at=stamp();row.updated_at=stamp();deleted++;}
  });return json(res,200,{ok:true,deleted,archived_accounts,reassigned_accounts,ids});
 }
 if(['test-all','test-all-disable-failed'].includes(tail[0]!)&&req.method==='POST'){
  await readJson(req);
  const disable=tail[0]==='test-all-disable-failed';
  return startProxyTestRun(ctx,{mode:'connectivity',scope:disable?'active':'all',concurrency:20,disable_failed:disable});
 }
 // Target proxy 404s use the flat `{"error"}` envelope, not the generic
 // `{error,message}` one.
 const proxyNotFound=()=>json(res,404,{error:'Proxy not found'});
 const row=await store.get('outboundProxies',tail[0]);if(!row||row.deleted_at||!visible(row,u))return proxyNotFound();
 if(req.method!=='GET'&&!writable(row,u))return proxyNotFound();
 if(tail.length===1&&req.method==='GET')return json(res,200,view(row as ManagedProxy));
 if(tail.length===1&&req.method==='PATCH'){const input=await readJson(req);return json(res,200,view(await store.update('outboundProxies',row.id,()=>normalize(input,row) as ManagedProxy)));}
 if(tail.length===1&&req.method==='DELETE'){
  if(accounts.some(v=>!v.deleted_at&&v.outbound_proxy_id===row.id))return error(res,409,'proxy_in_use','请使用批量删除选择账号处理方式');
  await store.update('outboundProxies',row.id,v=>({...v,status:'deleted',deleted_at:stamp()}));return json(res,200,{ok:true,id:row.id,status:'deleted'});
 }
 if(tail[1]==='test'&&req.method==='POST')return json(res,200,await testAndSave(store,row));
 if(tail[1]==='vendor-grants'&&req.method==='GET')return json(res,200,{items:row.vendor_ids||[],vendor_ids:row.vendor_ids||[],assignment_locked:Boolean(row.assignment_locked),proxy_id:row.id});
 if(tail[1]==='vendor-grants'&&req.method==='PUT'){
  const b=await readJson(req);const next=await store.update('outboundProxies',row.id,v=>({...v,vendor_ids:Array.isArray(b.vendor_ids)?b.vendor_ids:[],assignment_locked:Boolean(b.proxy_assign_once),updated_at:stamp()}));return json(res,200,{items:next.vendor_ids,vendor_ids:next.vendor_ids,assignment_locked:next.assignment_locked,proxy_id:row.id});
 }
 return error(res,405,'method_not_allowed');
}
