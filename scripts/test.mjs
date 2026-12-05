import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const source=await readFile('build/worker.mjs','utf8');
const {default:worker}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
for (const path of ['/','/app.js','/style.css','/archive.js','/archive.css','/activity.json','/assets/favicon.png','/missing']) {
 const r=await worker.fetch(new Request('https://example.com'+path));
 assert.equal(r.status,path==='/missing'?404:200);assert.equal(r.headers.get('x-content-type-options'),'nosniff');assert.ok(r.headers.get('content-security-policy').includes("frame-ancestors 'none'"));assert.equal(r.headers.get('strict-transport-security'),'max-age=15552000');
 if(path!=='/missing')assert.ok((await r.arrayBuffer()).byteLength>0);
}
assert.equal((await worker.fetch(new Request('https://example.com',{method:'POST'}))).status,405);
assert.equal((await worker.fetch(new Request('https://example.com',{method:'HEAD'}))).body,null);
console.log('Security headers, assets, HTML, JSON, HEAD, 404 and method checks passed');

for(const path of ['/app.js','/archive.css','/library.mjs','/activity.json']) assert.equal((await worker.fetch(new Request('https://example.com'+path))).headers.get('cache-control'),'no-cache');
assert.equal((await worker.fetch(new Request('https://example.com/missing',{method:'HEAD'}))).body,null);
assert.equal((await worker.fetch(new Request('https://example.com/%',{method:'HEAD'}))).status,400);
console.log('Unversioned resource revalidation and HEAD error responses passed');
