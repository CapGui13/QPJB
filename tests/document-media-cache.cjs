'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'service-worker.js'), 'utf8');
const activeCache=source.match(/const CACHE = '([^']+)'/)[1];
const staleCaches=['qpjb-v127-quizz-navigation1','qpjb-v126-quizz-recovery1','qpjb-old'].filter(name=>name!==activeCache);
const handlers = {};
const origin = 'https://capgui13.github.io';
const prefix = origin + '/QPJB/';
const {webcrypto,createHash} = require('node:crypto');
const digest = createHash('sha256').update('fresh').digest('hex');
const saved = new Map(), appSaved = new Map(), deleted=[];
let calls = 0, offline = false;
const key = req => typeof req === 'string' ? new URL(req,origin).href : req.url;
function mockCache(store) { return {
  async match(req,opts) {
    if (opts?.ignoreSearch) {
      const match = [...store.keys()].find(k => k.split('?')[0] === key(req).split('?')[0]);
      return match && store.get(match).clone();
    }
    return store.get(key(req))?.clone();
  },
  async put(req, response) { store.set(key(req), response.clone()); }
}; }
const media=mockCache(saved), app=mockCache(appSaved);
const sandbox=vm.createContext({
  self: {location:{origin}, clients:{claim:async()=>{}}, addEventListener:(name, fn) => { handlers[name]=fn; }},
  caches: {open:async name=>name==='qpjb-media-v1'?media:app,
    keys:async()=>['qpjb-media-v1',activeCache,...staleCaches], delete:async name=>{deleted.push(name);return true;}},
  URL, Response, AbortSignal, crypto:webcrypto, Uint8Array, ArrayBuffer,
  fetch: async(req)=>{ calls++; if(offline) throw Error('offline');
    const url=key(req);
    return new Response('fresh',{headers:{'content-type':url.endsWith('.webp')?'image/webp':url.endsWith('.js')?'application/javascript':'image/png'}});
  }
});
vm.runInContext(source,sandbox);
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
  sandbox.originalUrl=original;
  assert.equal(vm.runInContext('mediaKind(new URL(originalUrl))',sandbox),'original','original URL recognized');
  assert.equal(await vm.runInContext("verifiedMedia(new Response('fresh'),new URL(originalUrl),'original')",sandbox),true,'original checksum verified');
  for(const url of [thumb,original]) {
    const before=calls;
    assert.equal(await (await load(url)).text(),'fresh');
    assert.equal(await (await load(url)).text(),'fresh');
    assert(saved.has(url),'versioned response must be in dedicated cache: '+url);
    assert.equal(calls,before+1,'versioned media should hit cache immediately: '+url);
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
  assert.equal((await warm(false)).ok,false,'missing original must not be reported offline-ready');
  assert.equal(calls,prefetchBefore,'offline readiness check must not contact network');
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
  const missingSplash=prefix+'media/splash/v1-'+'e'.repeat(40)+'.js';
  const fallback=await load(missingSplash,{destination:'script'});
  assert.equal(fallback.status,200,'optional splash loads an empty fallback when offline');
  assert.equal(await fallback.text(),'');
  assert.match(fallback.headers.get('content-type'),/javascript/);
  assert(!saved.has(missingSplash)&&!appSaved.has(missingSplash),'fallback must never pollute caches');
  assert.equal(await (await load(splash,{destination:'script'})).text(),'fresh','cached splash remains intact');
  await assert.rejects(load(prefix+'required.js',{destination:'script'}),/offline/,'essential script failures are not suppressed');
  offline=false;
  assert.equal(await (await load(missingSplash,{destination:'script'})).text(),'fresh');
  assert(saved.has(missingSplash),'real splash must recover on reconnect');
  assert.equal(load(thumb,{cache:'no-store'}),undefined,'explicit bypass remains intact');
  await new Promise(resolve=>handlers.activate({waitUntil:p=>p.then(resolve)}));
  assert.deepEqual(deleted,staleCaches,'application update must preserve the dedicated media cache');
  console.log('DOCUMENT_MEDIA_CACHE_PASS');
})().catch(err=>{console.error(err);process.exitCode=1;});
