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
// Exercise the actual stamped worker with exact runtime bytes. No HTTP timing,
// browser routing or mocked success flags: requests and cached bytes are counted.
async function trainingRuntimePrewarm(){
  const stamp='a'.repeat(64),otherRuntime='b'.repeat(64);
  const bidding=[
    prefix+'entrainement/training-data-bidding.js?v=20261219-integrated',
    prefix+'entrainement/training-bidding-presentation.js?v=20261222-bidding',
    prefix+'entrainement/training-originals-data.js?v=20261219-integrated'
  ];
  const trainingHtml=prefix+'entrainement/qp-training-corrige.html';
  const fixed=prefix+'quizz-parcours-fixe-preview.html?v=55-ui3';
  const alias=prefix+'quizz-parcours-fixe-preview.html?embedded=1&rev=55-recovery1&runtime='+stamp;
  const bytes=url=>'verified payload '+new URL(key(url)).pathname;
  const hashes=Object.fromEntries([...bidding,trainingHtml,fixed].map(url=>[
    new URL(url).pathname.slice('/QPJB/'.length),createHash('sha256').update(bytes(url)).digest('hex')
  ]));
  const stamped=source.replace(activeCache,'qpjb-v133-runtime-'+stamp)
    .replace('const RUNTIME_HASHES = null;',`const RUNTIME_HASHES = ${JSON.stringify(hashes)};`);
  assert.notEqual(stamped,source);
  const events={},stored=new Map(),network=[];
  const cache=mockCache(stored);
  let disconnected=false,badNetwork=false;
  vm.runInNewContext(stamped,{
    self:{location:{origin},addEventListener:(name,fn)=>events[name]=fn},
    caches:{open:async()=>cache},URL,Response,Headers,AbortSignal,crypto:webcrypto,
    Uint8Array,ArrayBuffer,setTimeout,
    fetch:async(req,options)=>{
      const url=key(req);network.push({url,cache:options?.cache});
      if(disconnected)throw Error('offline synthetic');
      return new Response(badNetwork?'corrupt network payload':bytes(url));
    }
  });
  const message=(type,runtime)=>{let task;events.message({data:{type,runtime},waitUntil:p=>{task=p}});return task};
  const get=(url,options={})=>{let response;events.fetch({
    request:{url,method:'GET',cache:'default',mode:'cors',destination:'script',headers:new Headers(),...options},
    respondWith:p=>{response=p}
  });return response};
  const loadText=async(url,options)=>await (await get(url,options)).text();

  assert.equal(message('QPJB_PREFETCH_BIDDING',otherRuntime),undefined,
    'an old worker must not prewarm for a different runtime');
  assert.equal(network.length,0);
  await Promise.all([message('QPJB_PREFETCH_BIDDING',stamp),message('QPJB_PREFETCH_BIDDING',stamp)]);
  assert.deepEqual(network.map(x=>x.url).sort(),[...bidding].sort(),
    'two simultaneous requests fetch exactly the three bidding modules, not play, images, or Quiz');
  assert(network.every(x=>x.cache==='reload'),'prewarm verifies fresh bytes');
  for(const url of bidding)assert.equal(await (await cache.match(url)).text(),bytes(url));
  const before=network.length;
  await message('QPJB_PREFETCH_BIDDING',stamp);
  assert.equal(network.length,before,'verified prewarm is reused without a second network request');

  // The actual offline preparation can arrive concurrently with a targeted warm.
  for(const url of bidding)stored.delete(url);
  const overlap=network.length;
  await Promise.all([message('QPJB_PREFETCH_BIDDING',stamp),message('QPJB_PREFETCH_OFFLINE')]);
  for(const url of bidding)assert.equal(network.slice(overlap).filter(x=>x.url===url).length,1,
    'offline/targeted warm share the in-flight verified fetch: '+url);

  const hitBefore=network.length;
  for(const url of bidding)assert.equal(await loadText(url),bytes(url));
  // Query for an adopted runtime uses the verified canonical training shell.
  await cache.put(trainingHtml,new Response(bytes(trainingHtml)));
  assert.equal(await loadText(trainingHtml+'?embedded=1&runtime='+stamp,{mode:'navigate',destination:'document'}),bytes(trainingHtml));
  assert.equal(network.length,hitBefore,'current-runtime Enchères assets use the exact verified cache');
  for(const cacheMode of ['reload','no-cache']){
    const n=network.length;
    assert.equal(await loadText(bidding[0],{cache:cacheMode}),bytes(bidding[0]));
    assert.equal(network.length,n+1,'explicit '+cacheMode+' must consult the network');
  }
  const mismatchBefore=network.length;
  assert.equal(await loadText(trainingHtml+'?embedded=1&runtime='+otherRuntime,{mode:'navigate',destination:'document'}),bytes(trainingHtml));
  assert.equal(network.length,mismatchBefore+1,'mismatched runtime keeps navigation network-first');

  await cache.put(bidding[0],new Response('corrupt cache payload'));
  const corruptBefore=network.length;
  assert.equal(await loadText(bidding[0]),bytes(bidding[0]),'corrupt cache must be repaired from verified network bytes');
  assert.equal(network.length,corruptBefore+1);
  assert.equal(await (await cache.match(bidding[0])).text(),bytes(bidding[0]));
  await cache.put(bidding[0],new Response('corrupt cache payload'));
  badNetwork=true;
  assert.equal((await get(bidding[0])).status,503,'corrupt network and cache must not be served');
  badNetwork=false;
  await cache.put(bidding[0],new Response(bytes(bidding[0])));
  disconnected=true;
  const offlineBefore=network.length;
  assert.equal(await loadText(bidding[0]),bytes(bidding[0]));
  assert.equal(network.length,offlineBefore,'verified current runtime remains available offline');
  await cache.put(bidding[0],new Response('corrupt offline bytes'));
  await assert.rejects(get(bidding[0]),/offline synthetic/,'corrupt essential resource cannot be accepted offline');
  disconnected=false;

  // Preserve the established Quiz one-use, canonical verified warm response.
  await cache.put(fixed,new Response(bytes(fixed)));
  const quizBefore=network.length;
  assert.equal(await loadText(alias,{mode:'cors',headers:new Headers({'X-QPJB-Prewarm':'1'})}),bytes(fixed));
  assert.equal(await loadText(alias,{mode:'navigate',destination:'document'}),bytes(fixed));
  assert.equal(network.length,quizBefore,'Quiz verified warm response is still available for the first navigation');
  assert.equal(await loadText(alias,{mode:'navigate',destination:'document'}),bytes(fixed));
  assert.equal(network.length,quizBefore+1,'Quiz warm is single-use; subsequent navigation revalidates');
  console.log('TRAINING_RUNTIME_PREWARM_PASS: exact three-module warm, shared offline fetch, verified hit, reload, mismatch, corruption, offline and Quiz single-use');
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
  await trainingRuntimePrewarm();
  console.log('DOCUMENT_MEDIA_CACHE_PASS');
})().catch(err=>{console.error(err);process.exitCode=1;});
