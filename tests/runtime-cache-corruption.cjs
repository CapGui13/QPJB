'use strict';
// Run against a real built public archive (HTTP localhost), in a fresh profile.
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const base=process.argv[2]||'http://127.0.0.1:8765/QPJB/';
const engine=process.env.PW_BROWSER||'chromium';
const key='/QPJB/entrainement/training-bidding-presentation.js?v=20261222-bidding';
(async()=>{
 const browser=await ({chromium,webkit})[engine].launch({headless:true,args:engine==='chromium'?['--no-sandbox']:[],...(process.env.PW_EXECUTABLE?{executablePath:process.env.PW_EXECUTABLE}:{})});
 try{
  const c=await browser.newContext(),p=await c.newPage();
  // Isolate deliberate corruption from concurrent automatic home prewarming.
  // On a constrained connection only this test's explicit worker messages can
  // download/repair a runtime payload; the ordinary integrity check is unchanged.
  await p.addInitScript(()=>Object.defineProperty(navigator,'connection',{configurable:true,value:{effectiveType:'2g',saveData:true}}));
  await p.goto(base,{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>navigator.serviceWorker.controller);
  assert.equal(await p.locator('#training-frame').getAttribute('src'),'about:blank','No automatic module open during deliberately corrupted cache test');
  const message=(type)=>p.evaluate(type=>new Promise((resolve,reject)=>{const channel=new MessageChannel(),timer=setTimeout(()=>reject(Error(type+' timeout')),90000);channel.port1.onmessage=e=>{clearTimeout(timer);resolve(e.data.ok)};navigator.serviceWorker.controller.postMessage({type},[channel.port2])}),type);
  assert(await message('QPJB_PREFETCH_OFFLINE'));assert(await message('QPJB_CHECK_OFFLINE'));
  const genuine=await p.evaluate(async key=>{const cache=await caches.open((await caches.keys()).find(n=>n.startsWith('qpjb-v133-runtime-')));const r=await cache.match(key),hash=await crypto.subtle.digest('SHA-256',await r.arrayBuffer());await cache.put(key,new Response('corrupted',{status:200,headers:{'Content-Type':'application/javascript'}}));return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('')},key);
  assert.equal(await message('QPJB_CHECK_OFFLINE'),false,'A cached but corrupted payload is not ready');
  await c.setOffline(true);
  assert.equal(await p.evaluate(async key=>{try{return (await fetch(key)).ok}catch(_){return false}},key),false,'Never execute corrupted cached runtime');
  await c.setOffline(false);
  assert(await message('QPJB_PREFETCH_OFFLINE'),'Restore corrupt entry on next prefetch');
  assert(await message('QPJB_CHECK_OFFLINE'));
  const repaired=await p.evaluate(async key=>{const cache=await caches.open((await caches.keys()).find(n=>n.startsWith('qpjb-v133-runtime-')));const r=await cache.match(key),hash=await crypto.subtle.digest('SHA-256',await r.arrayBuffer());return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('')},key);
  assert.equal(repaired,genuine);
  // A failed warm request used to fall back to an unchecked exact cache hit.
  // Poison both canonical and exact V55 aliases while offline: neither may
  // be delivered as a successful response, even if its HTTP status is 200.
  const canonical='/QPJB/quizz-parcours-fixe-preview.html?v=55-ui3';
  const alias='/QPJB/quizz-parcours-fixe-preview.html?embedded=1&rev=corrupt-warm-regression';
  await p.evaluate(async ({canonical,alias})=>{
    const cache=await caches.open((await caches.keys()).find(n=>n.startsWith('qpjb-v133-runtime-')));
    for(const k of [canonical,alias])await cache.put(k,new Response('corrupt V55',{status:200,headers:{'Content-Type':'text/html'}}));
  },{canonical,alias});
  await c.setOffline(true);
  assert.equal(await p.evaluate(async alias=>{try{return (await fetch(alias,{headers:{'X-QPJB-Prewarm':'1'}})).status}catch(_){return 503}},alias),503,'Corrupt warm fallback must refuse unverified HTML');
  await c.setOffline(false);
  assert(await message('QPJB_PREFETCH_OFFLINE'),'Repair V55 canonical after connectivity returns');
  assert(await message('QPJB_CHECK_OFFLINE'));
  console.log('RUNTIME_CACHE_CORRUPTION_PASS',engine);await c.close();
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
