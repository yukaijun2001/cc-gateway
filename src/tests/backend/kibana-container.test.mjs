import assert from 'node:assert/strict';
import http from 'node:http';
import { once } from 'node:events';
import { gzipSync } from 'node:zlib';
import { proxyKibanaRequest, kibanaFramePolicy } from '../../backend/kibana-adapter.mjs';
const requests=[];
const kibanaPolicy="script-src 'report-sample' 'self'; worker-src 'report-sample' 'self' blob:; style-src 'report-sample' 'self' 'unsafe-inline'";
const server=http.createServer((req,res)=>{
  requests.push({url:req.url,headers:req.headers});
  if(req.url.startsWith('/base/redirect')) {
    res.writeHead(302,{location:'/base/app/discover?test=1','set-cookie':'should-not-reach-gateway=1'});res.end();return;
  }
  if(req.url==='/base/app/discover') {
    res.writeHead(200,{'content-type':'text/html','content-security-policy':kibanaPolicy,'content-security-policy-report-only':"script-src 'self'; frame-ancestors 'none'"});
    res.end('<!doctype html><html><body>Kibana fixture</body></html>');return;
  }
  res.writeHead(200,{'content-type':'application/json','content-encoding':'gzip'});
  res.end(gzipSync(JSON.stringify({ok:true,url:req.url})));
});
server.listen(0,'127.0.0.1');await once(server,'listening');
const config={configured:true,url:`http://127.0.0.1:${server.address().port}`,upstreamBasePath:'/base',basePath:'/admin/kibana',timeoutMs:2000};
try {
  const r=await proxyKibanaRequest('/admin/kibana/api/search?batch=1&q=abc',{config,headers:{authorization:'Bearer gateway-only',cookie:'session=gateway-only'}});
  assert.equal(r.status,200);assert.equal(JSON.parse(r.body).url,'/base/api/search?batch=1&q=abc');
  assert.equal(requests[0].headers.authorization,undefined);assert.equal(requests[0].headers.cookie,undefined);
  assert.equal(requests[0].headers['accept-encoding'],'identity');assert.equal(r.headers['content-encoding'],undefined);
  const basic=await proxyKibanaRequest('/admin/kibana/api/status',{config:{...config,username:'kibana-test',password:'test'},headers:{authorization:'Bearer gateway-only'}});
  assert.equal(basic.status,200);assert.equal(requests[1].headers.authorization,`Basic ${Buffer.from('kibana-test:test').toString('base64')}`);
  const red=await proxyKibanaRequest('/admin/kibana/redirect',{config});
  assert.equal(red.headers.location,'/admin/kibana/app/discover?test=1');assert.equal(red.headers['set-cookie'],undefined);
  const html=await proxyKibanaRequest('/admin/kibana/app/discover',{config});
  assert.equal(html.headers['content-security-policy'],kibanaPolicy);
  assert.equal(html.headers['content-security-policy-report-only'],"script-src 'self'; frame-ancestors 'none'");
  assert.equal(kibanaFramePolicy(kibanaPolicy),`${kibanaPolicy}; frame-ancestors 'self'`);
  assert.equal(kibanaFramePolicy("script-src 'self'; frame-ancestors 'none'"),"script-src 'self'; frame-ancestors 'self'");
  assert.equal(kibanaFramePolicy("script-src 'self', default-src 'self'; frame-ancestors 'none'"),"script-src 'self'; frame-ancestors 'self', default-src 'self'; frame-ancestors 'self'");
  assert.doesNotMatch(kibanaFramePolicy().match(/(?:^|;\s*)script-src[^;]*/)[0],/unsafe-inline|unsafe-eval/);
  assert.match(kibanaFramePolicy(),/worker-src 'report-sample' 'self' blob:/);
  console.log('Kibana container proxy: PASS (query, compression, credentials, redirect, HTML CSP preservation, strict fallback)');
} finally {server.closeAllConnections();await new Promise(r=>server.close(r));}
