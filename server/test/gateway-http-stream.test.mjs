import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from '../node_modules/express/index.js';
import { createGatewayHttpRouter } from '../dist/routes/gateway-http.js';

await test('Express route layer preserves case, exact paths, HEAD and unconsumed streaming bodies',async t=>{
 const observed=[];
 const json=(res,status,value)=>{res.statusCode=status;res.setHeader('content-type','application/json');res.end(res.req.method==='HEAD'?'':JSON.stringify(value));};
 const error=(res,status,code,message=code)=>json(res,status,{error:message});
 const app=express();
 app.use(createGatewayHttpRouter({
   host:'127.0.0.1',port:3000,requestTimeoutMs:1000,upstreamTimeoutMs:2000,
   applyHttpHeaders(){},auditRequest(){},requestOrigin:()=>null,corsAllowed:()=>true,json,error,
   backendError:(_res,cause)=>{throw cause;},storeRead:async()=>({}),cachePing:async()=> 'PONG',
   workerStatus:()=>({initialized:true,enabled:false,running:false}),
   messages:async(req,res,countTokens)=>{assert.equal(req.readableEnded,false);let data='';for await(const chunk of req)data+=chunk;observed.push({url:req.url,body:data,countTokens});res.writeHead(200,{'content-type':'text/event-stream'});res.write('event: message_start\ndata: {"type":"message_start"}\n\n');res.end('event: message_stop\ndata: {"type":"message_stop"}\n\n');},
   models:async(_req,res)=>json(res,200,{data:[]}),kibana:async(_req,res,url)=>json(res,200,{path:url.pathname}),
   console:{auth:{},clients:{},management:{}},
 }));
 const server=http.createServer(app);await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 t.after(()=>new Promise(resolve=>server.close(resolve)));const base='http://127.0.0.1:'+server.address().port;
 for(const pathname of ['/healthz','/readyz']){const r=await fetch(base+pathname,{method:'HEAD'});assert.equal(r.status,200);assert.equal(await r.text(),'');}
 for(const pathname of ['/HEALTHZ','/healthz/','/v1/messages/','/V1/messages','/admin/kibana','/api/auth/callback'])assert.equal((await fetch(base+pathname)).status,404,pathname);
 assert.equal((await fetch(base+'/healthz',{method:'POST'})).status,405);
 assert.equal((await fetch(base+'/admin/kibana/api/status')).status,200);
 for(const pathname of ['/v1/messages','/api/v1/messages/count_tokens']){
   const r=await fetch(base+pathname,{method:'POST',headers:{'content-type':'application/json'},body:'{"messages":[],"stream":true}'});
   assert.equal(r.status,200);assert.match(r.headers.get('content-type'),/event-stream/);assert.match(await r.text(),/message_start[\s\S]*message_stop/);
 }
 assert.deepEqual(observed,[{url:'/v1/messages',body:'{"messages":[],"stream":true}',countTokens:false},{url:'/api/v1/messages/count_tokens',body:'{"messages":[],"stream":true}',countTokens:true}]);
});

await test('raw HTTP targets retain WHATWG dot-segment routing without double decoding or query mutation', async t => {
  const audit = [];
  const json = (res, status, value) => {
    res.statusCode = status;
    res.setHeader('content-type', 'application/json');
    res.end(res.req.method === 'HEAD' ? '' : JSON.stringify(value));
  };
  const error = (res, status, code, message = code) => json(res, status, { error: message });
  const projection = req => ({ url: req.url, originalUrl: req.originalUrl, method: req.method });
  const app = express();
  app.use(createGatewayHttpRouter({
    host: '127.0.0.1', port: 3000, requestTimeoutMs: 2000, upstreamTimeoutMs: 2000,
    applyHttpHeaders() {}, auditRequest(req) { audit.push(projection(req)); },
    requestOrigin: () => null, corsAllowed: () => true, json, error,
    backendError: (_res, cause) => { throw cause; }, storeRead: async () => ({}), cachePing: async () => 'PONG',
    workerStatus: () => ({ initialized: true, enabled: false, running: false }),
    messages: async (req, res, countTokens) => {
      let body = ''; for await (const chunk of req) body += chunk;
      json(res, 200, { ...projection(req), countTokens, body });
    },
    models: async (req, res) => json(res, 200, projection(req)),
    kibana: async (req, res, url) => json(res, 200, { ...projection(req), pathname: url.pathname, search: url.search }),
    console: {
      json, error, requestOrigin: () => null, corsAllowed: () => true,
      auth: { json, readAuthMethods: async () => ['magic_code'] }, clients: {}, management: {},
    },
  }));
  app.use((req, res) => json(res, 404, projection(req)));
  const server = http.createServer(app);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const raw = (path, method = 'GET', body) => new Promise((resolve, reject) => {
    const req = http.request({ hostname: '127.0.0.1', port: server.address().port, path, method }, res => {
      let text = ''; res.on('data', chunk => { text += chunk; });
      res.on('end', () => resolve({ status: res.statusCode, body: text ? JSON.parse(text) : '' }));
    });
    req.on('error', reject); req.end(body);
  });
  for (const path of ['/x/../healthz', '/x/%2e%2e/healthz', '/x/.%2e/healthz', '/x\\..\\healthz']) {
    assert.equal((await raw(path)).status, 200, path);
    assert.equal((await raw(path, 'POST')).status, 405, path + ' preserves method');
    assert.equal((await raw(path, 'HEAD')).body, '', path + ' preserves HEAD');
  }
  assert.deepEqual((await raw('/api/a/../auth/methods')).body, { methods: ['magic_code'] });
  const queries = ['?q=a%2Fb&q=%252e%252e&space=hello+world&empty=', '?', ''];
  for (const query of queries) {
    const path = '/v1/x/../models' + query;
    assert.deepEqual(await raw(path), { status: 200, body: { url: '/v1/models' + query, originalUrl: path, method: 'GET' } });
  }
  const messagePath = '/api/v1/x/../messages/count_tokens?x=%2f';
  assert.deepEqual(await raw(messagePath, 'POST', '{"messages":[]}'), {
    status: 200,
    body: { url: '/api/v1/messages/count_tokens?x=%2f', originalUrl: messagePath, method: 'POST', countTokens: true, body: '{"messages":[]}' },
  });
  const kibanaPath = '/admin/kibana/a/../api/%252e%252e/%2F?x=%2B&x=+';
  assert.deepEqual((await raw(kibanaPath)).body, {
    url: '/admin/kibana/api/%252e%252e/%2F?x=%2B&x=+', originalUrl: kibanaPath, method: 'GET',
    pathname: '/admin/kibana/api/%252e%252e/%2F', search: '?x=%2B&x=+',
  });
  // Percent-encoded slashes and twice-encoded dot segments are not decoded.
  // Unknown routes, including the SPA callback, retain the raw URL on fallback.
  for (const path of ['/v1%2Fmodels', '/v1/%252e%252e/models', '/%68ealthz', '/encoded/%252e%252e/%2F', '/encoded/%invalid', '/a/../api/auth/callback']) {
    assert.deepEqual(await raw(path), { status: 404, body: { url: path, originalUrl: path, method: 'GET' } }, path);
  }
  assert.ok(audit.length > 0);
  for (const entry of audit) assert.equal(entry.url, entry.originalUrl, 'access log retains original raw request target');
});
