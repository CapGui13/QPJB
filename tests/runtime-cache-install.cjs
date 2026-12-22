'use strict';
// Exercise the actual install event, not an implementation-specific cache.addAll string.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const crypto=require('node:crypto');
const source=fs.readFileSync(path.join(__dirname,'..','service-worker.js'),'utf8');
const shell=['/QPJB/','/QPJB/site-update.js?v=1','/QPJB/qpjb-progress-backup.js?v=1',
 '/QPJB/manifest.json?v=8','/QPJB/qpjb-logo-fixed.svg?v=1','/QPJB/qpjb-design-tokens.css?v=20261029e',
 '/QPJB/entrainement/','/QPJB/entrainement/qp-training-corrige.html',
 '/QPJB/entrainement/training-core.css?v=20261113bh039m01','/QPJB/entrainement/training-integrated.css?v=20261030z',
 '/QPJB/entrainement/training-data-bootstrap.js?v=20261219-integrated',
 '/QPJB/entrainement/training-originals-integration.js?v=20261219-integrated','/QPJB/entrainement/training-app.js?v=20261219-integrated'];
const goodOptional='/QPJB/entrainement/training-data-bidding.js?v=20261219-integrated';
const badOptional='/QPJB/entrainement/training-data-play.js?v=20261219-integrated';
const origin='https://example.test',goodBytes=resource=>'example verified content '+resource;
const key=resource=>{let k=new URL(resource,origin).pathname.slice('/QPJB/'.length);return !k||k.endsWith('/')?k+'index.html':k};
const hashes=Object.fromEntries([...shell,goodOptional,badOptional].map(r=>[key(r),crypto.createHash('sha256').update(goodBytes(r)).digest('hex')]));
const stamped=source.replace('const RUNTIME_HASHES = null;',`const RUNTIME_HASHES = ${JSON.stringify(hashes)};`);
assert.notEqual(stamped,source,'test executes worker with hashed resources');
async function install({prior=false,broken=null}={}){
 const handlers={},all=new Map(),network=[],writes=[];let skipped=false;
 const old=new Map(),fresh=new Map();all.set('qpjb-v132',old);all.set('qpjb-v133-runtime-source',fresh);all.set('qpjb-media-v1',new Map());
 if(prior){old.set(shell[0],goodBytes(shell[0]));old.set(goodOptional,goodBytes(goodOptional));old.set(badOptional,'corrupt old bytes');}
 function cache(name){if(!all.has(name))all.set(name,new Map());const map=all.get(name);return {async match(resource){if(!map.has(resource))return undefined;return new Response(map.get(resource))},async put(resource,response){writes.push([name,resource]);map.set(resource,await response.text())}}}
 vm.runInNewContext(stamped,{URL,Response,Map,Set,Date,Uint8Array,crypto:crypto.webcrypto,
  self:{location:{origin},addEventListener:(name,fn)=>handlers[name]=fn,async skipWaiting(){skipped=true}},
  caches:{open:async name=>cache(name),keys:async()=>[...all.keys()]},
  fetch:async(resource,options)=>{network.push([resource,options.cache]);return new Response(resource===broken?'bad network bytes':goodBytes(resource))}
 });
 let pending;handlers.install({waitUntil(p){pending=p}});assert(pending,'install must wait for shell');
 if(broken){await assert.rejects(pending,/version incohérente/);assert.equal(skipped,false,'corrupted shell must never activate');return;}
 await pending;assert.equal(skipped,true,'verified shell activates');
 assert.deepEqual(network.map(x=>x[0]),prior?shell.slice(1):shell,'only missing essential shell resources are fetched before activation');
 assert(network.every(x=>x[1]==='reload'),'fresh shell misses bypass HTTP cache');
 assert.deepEqual([...fresh.keys()].sort(),[...shell,...(prior?[goodOptional]:[])].sort(),'unchanged downloaded optional content is reused; missing or corrupted optional content is not fetched at install');
 for(const [resource,bytes] of fresh)assert.equal(bytes,goodBytes(resource),resource);
 assert.equal(fresh.has(badOptional),false,'corrupt prior optional bytes rejected');
 assert.equal(writes.some(([name])=>name==='qpjb-media-v1'),false,'media cache preserved');
}
(async()=>{await install();await install({prior:true});await install({broken:shell[1]});console.log('RUNTIME_CACHE_INSTALL_PASS: cold small shell, exact verified reuse, corrupt optional rejected, corrupt shell blocks activation')})().catch(err=>{console.error(err);process.exitCode=1});
