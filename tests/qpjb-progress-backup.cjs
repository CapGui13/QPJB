'use strict';
const assert=require('node:assert/strict');
const api=require('../qpjb-progress-backup.js');
const {EPOCH,INFLIGHT}=api;
function storage(initial={}){
 const m=new Map(Object.entries(initial));const s={m,fail:null,key:i=>[...m.keys()][i]??null,get length(){return m.size;},getItem:k=>m.get(k)??null,
   setItem(k,v){if(s.fail?.(k,v))throw Error('quota');m.set(k,String(v));},removeItem:k=>m.delete(k)};return s;
}
const raw=v=>JSON.stringify(v);
const training='QPJB_TRAINING_QCM_V1',free='qpjb-sef-entrainement-v22',guided='qpjb-sef-parcours-v22',prefixed='qpjb-preview-v55:';
const fixed=prefixed+'qpjb-fixed-interface-v53',archive=prefixed+'qpjb-sef-parcours-v25-avant-import-2026-12-22T13-45-09-000Z';
const legacy='qpjb-sef-entrainement-01',proto='qpjb-fixed-interface-v3',v2='qpjb-v2-eleve-65-pedago-r1';
const course={version:1,completed:0,entries:{},journal:[],active:null};
const fixedData=require('../v55-src/039.json');
const currentIds=fixedData.program.blocks[0].ids;
const actualFixed={schema:'QPJB_FIXE_INTERFACE_1',planId:fixedData.program.id,history:[],active:{kind:'main',ids:currentIds,answers:[{id:currentIds[0],mode:'free',choice:fixedData.cards[currentIds[0]].answer,firstGuess:null}],draft:null}};
const protoIds=fixedData.legacyProgram.blocks[0].ids;
const actualProto={schema:'QPJB_FIXE_PROTO_1',planId:fixedData.legacyProgram.id,history:[{kind:'main',ids:protoIds,answers:protoIds.map(id=>({id,mode:'choice',choice:fixedData.cards[id].answer}))}],active:null};

const baseline={
 [training]:raw({'EN-1m-001':{done:true,ok:true,attempts:3,history:[{ok:true,at:'2026-12-20'}],_syncVisits:['a','b']},'SRC-BH-001-S01-01':{done:true,validated:false}}),
 [free]:raw({'SEF-001-1':{seen:true,ok:false,attempts:1,history:[{result:'wrong',choice:'1♦'}]}}),
 [guided]:raw({schema:'QPJB_V15_LOCAL',revision:'V19',course,reviews:[],reviewActive:null,extra:{keep:true}}),
 [fixed]:raw(actualFixed),
 [archive]:raw(course),
 [legacy]:raw({'SEF-002-3':{seen:true,ok:true}}),
 [proto]:raw(actualProto),
 [v2]:raw({schema:2,contentVersion:'QPJB-V2-65-19A-20261120-R1',engineState:{},completed:[],nextSession:1}),
 ['qpjb-fixed-interface-v53:revealed:'+raw([0,'main',['SEF-001-1'],0])]:'1',
 ['qpjb-sef-entrainement-v22:pending-reveal:SEF-001-1']:raw({choicesShown:true,freeWrong:false,firstGuess:null}),
 'gh-token':'not exported','unrelated':'untouched','qpjb-catalogue-cache':'skip', [EPOCH]:'old',
};
for(const v of Object.values(fixedData).filter(x=>x?.id&&x.blocks)){
 const candidate={format:api.FORMAT,version:api.VERSION,createdAt:new Date().toISOString(),entries:[{key:fixed,value:raw({schema:'QPJB_FIXE_INTERFACE_1',planId:v.id,history:[],active:{kind:'main',ids:v.blocks[0].ids,answers:[],draft:null}})}]};
 assert.equal(api.parse(raw(candidate)).entries.length,1);
}
const s=storage(baseline), snap=api.capture(s), file=api.stringify(snap), p=api.parse(file);
assert.deepEqual(api.parse(api.exportSnapshot(s)).entries,snap.entries,'Normal export retains every family');
const partial=storage({[training]:baseline[training],[INFLIGHT]:'crash'});
assert.throws(()=>api.exportSnapshot(partial),/interrompue/,'Cannot export a partially restored snapshot');
assert.equal(api.capture(partial).entries.length,1,'Recovery preview still captures incomplete state internally');
const changing=storage(baseline),originalGet=changing.getItem;let epochReads=0;
changing.getItem=k=>{if(k===EPOCH&&++epochReads===2)changing.setItem(EPOCH,'racing-restore');return originalGet(k)};
assert.throws(()=>api.exportSnapshot(changing),/changé/,'Concurrent restoration invalidates export');

assert.equal(p.entries.length,10);
assert(!file.includes('gh-token')&&!file.includes('not exported')&&!file.includes(EPOCH));
assert.deepEqual(p.entries,snap.entries,'same raw values, metadata and archive preserved');
const dst=storage({'unrelated':'local', [training]:'{}',[prefixed+'qpjb-sef-entrainement-v25']:'{}',[EPOCH]:'before'});
const prev=api.plan(dst,p);
assert.equal(prev.removed,1);
assert.deepEqual(api.applyLocked(dst,p,JSON.stringify(prev.previous.entries),'new'),{changed:11});
assert.equal(dst.getItem(EPOCH),'new');assert.equal(dst.getItem(INFLIGHT),null);
assert.deepEqual(api.capture(dst).entries,p.entries);
assert.equal(dst.getItem('unrelated'),'local');
assert.equal(dst.getItem(prefixed+'qpjb-sef-entrainement-v25'),null);
const bad=x=>{assert.throws(()=>api.parse(raw(x)));};
bad({...p,entries:[...p.entries,{key:'gh-token',value:'"test"'}]});
bad({...p,entries:[...p.entries,p.entries[0]]});
bad({...p,entries:[{key:training,value:'{"__proto__":{"done":true}}'}]});
bad({...p,entries:[{key:training,value:'{"EN-1":{"done":"yes"}}'}]});
bad({...p,entries:[{key:fixed,value:raw({schema:'QPJB_FIXE_INTERFACE_1',planId:'x',history:[],active:{kind:'main',ids:['junk'],answers:[]}})}]});
bad({...p,entries:[{key:fixed,value:raw({...actualFixed,planId:'test-only'})}]});
bad({...p,entries:[{key:fixed,value:raw({...actualFixed,active:{...actualFixed.active,ids:currentIds.slice().reverse()}})}]});
bad({...p,entries:[{key:fixed,value:raw({...actualFixed,active:{...actualFixed.active,answers:[{id:currentIds[0],mode:'free',choice:'fake',firstGuess:null}]}})}]});
bad({...p,entries:[{key:fixed,value:raw({...actualFixed,history:[actualFixed.active],active:null})}]});

bad({...p,entries:[{key:guided,value:raw({version:1,completed:-1,entries:{}})}]});
bad({...p,version:2});
const stale=api.capture(dst);dst.setItem(training,'{}');
assert.throws(()=>api.applyLocked(dst,p,raw(stale.entries),'not-written'),/changé/);assert.equal(dst.getItem(EPOCH),'new');
const prior=api.capture(dst),oldEntries=prior.entries;let quota=true;dst.fail=(k)=>k===training&&quota?(quota=false,true):false;
assert.throws(()=>api.applyLocked(dst,p,raw(oldEntries),'fail'),/annulée/);
assert.deepEqual(api.capture(dst).entries,oldEntries);assert.equal(dst.getItem(EPOCH),'new');assert.equal(dst.getItem(INFLIGHT),null);
dst.fail=null;
dst.setItem(INFLIGHT,'interrupted');
assert.throws(()=>api.applyLocked(dst,p,raw(api.capture(dst).entries),'no'),/interrompue/);
api.applyLocked(dst,p,raw(api.capture(dst).entries),'recovered',true);
assert.equal(dst.getItem(INFLIGHT),null);assert.equal(dst.getItem(EPOCH),'recovered');assert.deepEqual(api.capture(dst).entries,p.entries);
const empty=api.capture(storage());api.applyLocked(dst,empty,raw(api.capture(dst).entries),'empty');
assert.equal(api.capture(dst).entries.length,0);assert.equal(dst.getItem('unrelated'),'local');
console.log('PASS QPJB global backup: all storage families, exact restore, malformed keys/data, stale preview, quota rollback, interrupted recovery');

// The domain's existing static backup gate also exercises the revised key.
require('./v55-key-revision.cjs');
require('./michaels-libre-revision.cjs');
