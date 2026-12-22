'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const code = fs.readFileSync(path.join(__dirname,'..','site-update.js'),'utf8');

const storage=new Map(),events={};
let clock=100000,sha='a'.repeat(40),reloads=0,swUpdates=0;
let checks=0,online=true,hidden=false,inQuiz=false,inGuided=false,loadingGuided=false,interval=null,manifestUnavailable=false;
let worker=null,controller=null,expectedRuntime=null;
class TestChannel{constructor(){const one={onmessage:null,close(){}};this.port1=one;this.port2={postMessage(data){queueMicrotask(()=>one.onmessage?.({data}))}}}}
const runtimeWorker=(state,runtime)=>({state,postMessage(_m,ports){ports[0].postMessage({type:'QPJB_RUNTIME_VERSION',runtime})}});
const tick=()=>new Promise(resolve=>setImmediate(()=>setImmediate(resolve)));
const context={
  location:{protocol:'https:',reload(){reloads++}},
  window:{addEventListener(name,fn){events[name]=fn}},
  document:{
    get hidden(){return hidden},
    getElementById(id){assert.equal(id,'vquizz');return {style:{display:(inGuided||loadingGuided)?'block':'none'},classList:{contains(name){assert.equal(name,'is-session');return inGuided}},querySelector(){return {hidden:!loadingGuided}}}},
    get body(){return {classList:{contains(name){
      assert.equal(name,'qpjb-training-in-quiz');return inQuiz;
    }}}},
    addEventListener(name,fn){events[name]=fn}
  },
  navigator:{
    get onLine(){return online},
    serviceWorker:{get controller(){return controller},async getRegistration(scope){
      assert.equal(scope,'/QPJB/');return {get installing(){return worker?.state==='installing'?worker:null},get active(){return worker},async update(){swUpdates++}};
    }}
  },
  sessionStorage:{
    getItem(k){return storage.get(k)||null},
    setItem(k,v){storage.set(k,v)}
  },
  Date:{now(){return clock}},
  AbortController,setTimeout,clearTimeout,MessageChannel:TestChannel,
  setInterval(fn,ms){assert.equal(ms,180000);interval=fn;return 1},
  async fetch(url,opts){
    assert.equal(url,'/QPJB/site-version.json');
    assert.equal(opts.cache,'no-store');
    checks++;
    return {ok:!manifestUnavailable,async json(){return {revision:sha,runtime:expectedRuntime}}};
  }
};
(async()=>{
  vm.runInNewContext(code,context,{filename:'site-update.js'});
  await tick();
  assert.equal(reloads,0,'Initial page records a baseline');
  assert.equal(checks,1,'Only one request per check');
  sha='b'.repeat(40); clock+=180000;interval();await tick();
  assert.equal(reloads,1,'A newly published version triggers a reload');
  assert.equal(swUpdates,1,'The service worker is updated before reload');
  assert.equal(storage.get('qpjb-auto-refresh'),'1','Reload restores the current route');
  clock+=180000;interval();await tick();
  assert.equal(reloads,1,'The same deployment cannot cause a reload loop');
  inQuiz=true;sha='c'.repeat(40);clock+=180000;interval();await tick();
  assert.equal(reloads,1,'A newly published version does not interrupt a quiz');
  inQuiz=false;events['qpjb-training-safe-update']();await tick();
  assert.equal(reloads,2,'Leaving the exercise applies the pending update');
  online=false;sha='d'.repeat(40);clock+=180000;interval();await tick();
  assert.equal(reloads,2,'Offline mode does not reload');
  online=true;hidden=true;events.visibilitychange();await tick();
  assert.equal(reloads,2,'Hidden tabs do not reload');
  hidden=false;events.visibilitychange();await tick();
  assert.equal(reloads,3,'Returning to the tab detects a new deployment');
  manifestUnavailable=true;sha='e'.repeat(40);clock+=180000;interval();await tick();
  assert.equal(reloads,3,'Unavailable version file does not interrupt the session');
  manifestUnavailable=false;inGuided=true;clock+=180000;interval();await tick();
  assert.equal(reloads,3,'A new revision must not interrupt a guided/free quiz session');
  inGuided=false;loadingGuided=true;events['qpjb-training-safe-update']();await tick();
  assert.equal(reloads,3,'Pending version waits while an embedded quiz loads');
  loadingGuided=false;events['qpjb-training-safe-update']();await tick();
  assert.equal(reloads,4,'The pending guided revision applies once the session has ended');
  // A new release cannot be considered adopted before its service worker
  // has actually taken control. A redundant install must not reload.
  worker={state:'installing'};sha='f'.repeat(40);clock+=180000;interval();await tick();
  assert.equal(reloads,4,'Wait for new controller');
  worker.state='activated';controller=worker;
  await new Promise(resolve=>setTimeout(resolve,150));
  assert.equal(reloads,5,'Activation completes the deferred reload');
  worker={state:'redundant'};sha='1'.repeat(40);clock+=180000;interval();await tick();
  assert.equal(reloads,5,'Failed worker install cannot adopt the release');
  assert.equal(storage.get('qpjb-pages-release-v2'),'f'.repeat(40));
  worker={state:'activated'};controller=worker;events.online();await tick();
  assert.equal(reloads,6,'A later successful installation can retry');
  // The actual active worker fingerprint, not just revision.json, proves
  // adoption. A legacy page may already have written the newer revision.
  expectedRuntime='a'.repeat(64);sha='2'.repeat(40);
  controller=runtimeWorker('activated','b'.repeat(64));
  worker=runtimeWorker('installing',expectedRuntime);
  storage.set('qpjb-pages-release-v2',sha);storage.set('qpjb-pages-reloaded-v2',sha);
  clock+=180000;interval();await tick();
  assert.equal(reloads,6,'A superficially updated revision with old controller cannot reload yet');
  worker.state='activated';controller=worker;await new Promise(resolve=>setTimeout(resolve,150));
  assert.equal(reloads,7,'Legacy migration retries despite existing revision marker');
  assert.equal(storage.get('qpjb-pages-runtime-v1'),expectedRuntime);
  assert.equal(storage.get('qpjb-pages-runtime-expected-v1'),expectedRuntime);
  clock+=180000;interval();await tick();
  assert.equal(reloads,7,'A verified runtime does not cause a reload loop');
  console.log(JSON.stringify({result:'PASS',checks,reloads,swUpdates}));
})().catch(err=>{console.error(err);process.exitCode=1});
