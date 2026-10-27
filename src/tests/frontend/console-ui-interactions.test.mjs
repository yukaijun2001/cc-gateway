import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const parts = await Promise.all(['077-cK.js','138-oJ.js','139-hJ.js','276-fee.js'].map(n => readFile(new URL(`../../source/parts/${n}`, import.meta.url), 'utf8')));
const elements = v => !v || typeof v !== 'object' ? [] : [...(v.type ? [v] : []), ...Object.values(v).flatMap(elements)];
const jsx = (type,props) => ({type,props});
const context = vm.createContext({
 s:{jsx,jsxs:jsx,Fragment:'Fragment'}, x:{}, Error, URL, URLSearchParams, Date, setTimeout:()=>0,
 window:{setTimeout:()=>0,clearTimeout(){},confirm:()=>true,open(){}},
 vJ:()=>({authKind:'oauth',inferenceBackend:'docker'}), Yy:[], Ur:{max_sessions:5}, DB:{},
 Rp:v=>Number(v)||1, Bd:()=>null, Jw:v=>v, St:{confirm:async()=>true,alert:async()=>{}},Zo:Error,
 Md:async()=>{},cF:()=>null,SQ:()=>null,Pd:v=>v,
 V:async()=>({items:[],proxies:[]}),
});
context.p = context.x;
context.n = context.s;
Object.assign(context, {
 Vk: () => ({active:false, starting:false, start(){}, dismiss(){}}),
 wV: kind => ({authKind: kind === 'api_key' ? 'api_key' : 'oauth', inferenceBackend: kind === 'oauth_docker' ? 'docker' : 'native'}),
 Bk: () => false, H0: () => ({identity:'Claude identity', action:'保留'}),
 s_: () => '2027-01-01T00:00', La: {}, Qr: {}, VB: {}, Qp: v => Number(v) || 1,
 Jk: v => v, jk: () => false, yd(){}, tee: () => null, Dn(){},
 Q: async () => ({items:[], proxies:[]}), F:'F', ir:'ir', te:'te', ge:'ge', he:'he', At:{confirm:async()=>true,alert:async()=>{}},
 fJ: 'fJ', fj: (v) => v, gT: v => v, LZ: v => v.status || 'failed', Iv: () => false,
 e6: () => [], QF: () => ({entries:[],invalidLines:[]}), ZF: () => ({entries:[],invalidLines:[]}), L0: () => ({}),
 Fv: () => true,
 iee: ['基础','授权','参数','确认','结果'], c3: () => ({stepLabel:'步骤'}),
 _r:'_r', Pf:'Pf', Yk:'Yk', bt:'bt', ge:'ge', he:'he', hx:'hx', ir:'ir', te:'te', F:'F', nt:'nt',
  // Keep the mode catalogue identical to source/parts/258-t6.js.  The
  // component renders the current build's labels and fields, so this test
  // should not retain the removed oauth_token/Refresh Token variant.
  t6: (provider, backend) => provider === 'openai' ? [{value:'new',label:'新登录'}] : [
    {value:'new',label:'新登录'},
    ...(backend === 'native' ? [
      {value:'setup_token',label:'自动 OAT'},
      {value:'access_token',label:'手动 OAT'},
      {value:'si_token',label:'SI 会话 Token'},
    ] : []),
    {value:'import',label:'导入 RT / AT'},
    {value:'session_key',label:'导入 SK'},
    ...(backend === 'native' ? [{value:'session_key_si',label:'SK → SI'}] : []),
  ],
 Ia: Error, Ni: () => ({}),
});
for(const src of parts) for(const m of src.matchAll(/s\.jsxs?\(([A-Za-z_$][\w$]*),/g)) if(!(m[1] in context)) context[m[1]]=m[1];
parts.forEach(src=>vm.runInContext(src,context));
function mount(){
 const cells=[]; let cursor=0,dirty=false, pending=[];
 const slot=()=>cursor++;
 context.x.useState=init=>{const i=slot();if(!cells[i])cells[i]={value:typeof init==='function'?init():init};return [cells[i].value,v=>{const next=typeof v==='function'?v(cells[i].value):v;if(!Object.is(next,cells[i].value)){cells[i].value=next;dirty=true;}}];};
 const changed=(a,b)=>!a||!b||a.length!==b.length||a.some((v,i)=>!Object.is(v,b[i]));
 context.x.useMemo=(fn,deps)=>{const i=slot();if(!cells[i]||changed(cells[i].deps,deps))cells[i]={value:fn(),deps};return cells[i].value;};
 context.x.useCallback=(fn,deps)=>context.x.useMemo(()=>fn,deps);
 context.x.useRef=init=>context.x.useMemo(()=>({current:init}),[]);
 context.x.useEffect=(fn,deps)=>{const i=slot();if(!cells[i]||changed(cells[i].deps,deps)){const old=cells[i];cells[i]={deps};pending.push(()=>{old?.cleanup?.();cells[i].cleanup=fn();});}};
 return ()=>{let tree;for(let pass=0;pass<15;pass++){dirty=false;cursor=0;pending=[];tree=vm.runInContext('fee({open:true,onClose(){},onSuccess(){},groups:[],canSwitchBackend:true,groupSelectionRequired:false,vendorLimitedPolicy:false})',context);pending.forEach(fn=>fn());if(!dirty)return tree;}throw Error('render did not settle');};
}
const render=mount();
const button=(tree,label)=>elements(tree).find(n=>n.props?.children===label&&n.props.onClick);
button(render(),'下一步 →').props.onClick();
const modes=['new','setup_token','access_token','si_token','import','session_key','session_key_si'];
for(const mode of modes){
 let tree=render(); const selector=elements(tree).find(n=>n.props?.options?.some(v=>v.value==='setup_token'));
 assert.ok(selector,'seven OAuth modes must render'); selector.props.onChange(mode);
 tree=render();const selected=elements(tree).find(n=>n.props?.options?.some(v=>v.value==='setup_token'));
 assert.equal(selected.props.value,mode,`OAuth mode ${mode} must persist after effects`);
 const fields=elements(tree).map(n=>n.props?.label).filter(Boolean);
 const expected={new:'授权链接',setup_token:'授权链接',access_token:'OAT Token',si_token:'SI Token',import:'refresh_token',session_key:'SK / Session Key',session_key_si:'SK / Session Key'}[mode];
 assert.ok(fields.includes(expected),`${mode} must display ${expected}`);
}
// The current account-creation slice does not expose the old FQ/ZQ helpers.
// Session Key imports use the shared oT payload builder from 256-oT.js.
const sessionKeyHelper = await readFile(new URL('../../source/parts/256-oT.js', import.meta.url), 'utf8');
vm.runInContext(sessionKeyHelper, context);
const payload = vm.runInContext(`oT({
  sessionKeys:['sk-test'],
  policy:{},
  outboundProxyMode:'direct',
  inferenceBackend:'docker'
})`, context);
assert.equal(JSON.stringify(payload), JSON.stringify({
  session_keys:['sk-test'],
  proxy_source:{mode:'direct'},
  inference_backend:'docker'
}));
console.log('PASS: 7 OAuth buttons persist after React effects, render correct fields, and submit Docker payloads');

// Exercise the real account-list usage hook: the current page hydrates model
// usage through W4 after the account ids are available.
const usageSource = await readFile(new URL('../../source/parts/164-W4.js', import.meta.url), 'utf8');
const usageCalls = [];
const pendingEffects = [];
let usageState = null;
const usageContext = vm.createContext({
  p: {
    useRef: value => ({current: value}),
    useState: initial => [initial, value => { usageState = typeof value === 'function' ? value(usageState) : value; }],
    useEffect: effect => pendingEffects.push(effect),
  },
  Q: async (url, options) => {
    usageCalls.push({url, options});
    return {accounts: {'test-account': {requests: 1}}, summary: {requests: 1}, generated_at: '2027-01-01T00:00:00Z'};
  },
  URLSearchParams,
  AbortController,
});
vm.runInContext(usageSource, usageContext);
const initialUsage = vm.runInContext("W4(['test-account'], '', true, 0)", usageContext);
assert.equal(initialUsage.loading, true, 'usage hook must start in loading state');
for (const effect of pendingEffects) await effect();
await new Promise(resolve => setTimeout(resolve, 0));
assert.equal(usageCalls.length, 1, 'initial account list must request model usage');
assert.equal(usageCalls[0].url, '/admin/oauth-accounts/model-usage?ids=test-account');
assert.equal(usageState.value.accounts['test-account'].requests, 1);
console.log('PASS: initial account list automatically hydrates model usage');
