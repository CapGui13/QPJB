'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'service-worker.js'), 'utf8');
const handlers = {};
const origin = 'https://capgui13.github.io';
const prefix = origin + '/QPJB/';
const {webcrypto,createHash} = require('node:crypto');
const digest = createHash('sha256').update('fresh').digest('hex');
const saved = new Map();
let calls = 0, offline = false;
const key = req => typeof req === 'string' ? new URL(req,origin).href : req.url;
const cache = {
  async match(req,opts) {
    if (opts?.ignoreSearch) {
      const match = [...saved.keys()].find(k => k.split('?')[0] === key(req).split('?')[0]);
      return match && saved.get(match).clone();
    }
    return saved.get(key(req))?.clone();
  },
  async put(req, response) { saved.set(key(req), response.clone()); }
};
vm.runInNewContext(source, {
  self: {location:{origin}, addEventListener:(name, fn) => { handlers[name]=fn; }},
  caches: {open:async()=>cache}, URL, Response, AbortSignal, crypto:webcrypto, Uint8Array,
  fetch: async(req)=>{ calls++; if(offline) throw Error('offline');
    const url=key(req);
    return new Response('fresh',{headers:{'content-type':url.endsWith('.webp')?'image/webp':url.endsWith('.js')?'application/javascript':'image/png'}});
  }
});
function load(url, opts={}) {
  let response;
  handlers.fetch({request:{url, method:'GET', cache:'default', destination:'image', ...opts},
    respondWith: p => {response=p;}});
  return response;
}
(async()=>{
  const thumb=prefix+'media/thumbs/v1-'+digest+'.webp';
  const original=prefix+'Docs/01.png?v='+digest;
  const legacy=prefix+'Docs/01.png';
  for(const url of [thumb,original]) {
    const before=calls;
    assert.equal(await (await load(url)).text(),'fresh');
    assert.equal(await (await load(url)).text(),'fresh');
    assert.equal(calls,before+1,'versioned media should hit cache immediately');
  }
  await load(original,{cache:'reload'});
  assert.equal(calls,3);
  await load(legacy); await load(legacy);
  assert.equal(calls,5,'unversioned originals must still check network');
  const catalogue=prefix+'catalogue.json';
  await load(catalogue,{destination:''}); await load(catalogue,{destination:''});
  assert.equal(calls,7,'catalogue freshness must be unchanged');
  const splash=prefix+'media/splash/v1-'+'d'.repeat(40)+'.js';
  const splashBefore=calls;
  await load(splash,{destination:'script'}); await load(splash,{destination:'script'});
  assert.equal(calls,splashBefore+1,'versioned splash should be cached');
  const mismatched=prefix+'Docs/01.png?v='+'c'.repeat(64);
  await load(mismatched); await load(mismatched);
  assert(!saved.has(mismatched),'a mismatched document version must not enter the cache');
  // Reprendre seulement les ressources manquantes, sans ouvrir de document.
  const second=prefix+'Docs/02.png?v='+digest;
  const warm=async(download=true)=>new Promise(resolve=>{
    handlers.message({data:{type:'QPJB_PREFETCH_DOCUMENTS',images:[{fullUrl:original,thumb},{fullUrl:second,thumb}],splash,download},
      ports:[{postMessage:resolve}],waitUntil:()=>{}});
  });
  const prefetchBefore=calls;
  assert.equal((await warm()).ok,true);
  assert(saved.has(second));
  assert.equal(calls,prefetchBefore+1);
  assert.equal((await warm()).ok,true);
  assert.equal(calls,prefetchBefore+1,'unchanged images must not be downloaded twice');
  offline=true;
  assert.equal((await warm(false)).ok,true);
  const before=calls;
  assert.equal(await (await load(thumb)).text(),'fresh');
  assert.equal(calls,before);
  const updated=prefix+'Docs/01.png?v='+'b'.repeat(64);
  assert.equal((await load(updated)).status,204,'must not serve older content for a new digest');
  assert.equal(load(thumb,{cache:'no-store'}),undefined,'explicit bypass remains intact');
  console.log('DOCUMENT_MEDIA_CACHE_PASS');
})().catch(err=>{console.error(err);process.exitCode=1;});
