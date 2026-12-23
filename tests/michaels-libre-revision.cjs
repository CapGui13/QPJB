'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const revisions=require('../quizz-revisions-v17.js'),backup=require('../qpjb-progress-backup.js');
const {id,version}=revisions.MICHAELS_REVISION,saveKey='qpjb-sef-entrainement-v22',pendingKey=saveKey+':pending-reveal:'+id;
const html=fs.readFileSync(require('node:path').resolve(__dirname,'../quizz.html'),'utf8');
const take=(name,next)=>html.slice(html.indexOf('function '+name+'('),html.indexOf(next,html.indexOf('function '+name+'(')));
const actual=take('preserveMichaelsRevision','\npreserveMichaelsRevision();')+'\n'+take('revealStorageKey','function announceQuizChange')+'\n'+take('getRecord','function adaptiveLevel');
const oldRecord={seen:true,ok:true,attempts:7,correct:6,wrong:1,history:[{result:'correct',choice:'4♣'}],independentCorrect:6,lastResult:'correct'};
const oldPending=JSON.stringify({choicesShown:true,freeWrong:true,firstGuess:'2♠'}),unrelated={seen:true,ok:true,attempts:8,correct:7,wrong:1};
const original={[id]:oldRecord,'SEF-L27-001':unrelated};
const clone=x=>JSON.parse(JSON.stringify(x));
function setup(failure=false){
 const storage=new Map([[saveKey,JSON.stringify(original)],[pendingKey,oldPending]]);
 const ctx={QPJBRevisionsV17:revisions,saved:clone(original),saveKey,michaelsRevision:revisions.MICHAELS_REVISION,michaelsRevealKey:pendingKey,deck:[{id}],sessionStages:{},sessionType:'libre',fail:failure,storage,localStorage:{getItem:k=>storage.get(k)??null}};
 ctx.quizStorageSet=(k,v)=>{if(ctx.fail)throw Error('quota');storage.set(k,v)};
 ctx.quizStorageRemove=k=>storage.delete(k);
 vm.createContext(ctx);vm.runInContext(actual,ctx);
 return ctx;
}
function roundTrip(storage){
 const entries=[{key:saveKey,value:storage.get(saveKey)}];
 if(storage.has(pendingKey))entries.push({key:pendingKey,value:storage.get(pendingKey)});
 assert.deepEqual(backup.parse(JSON.stringify({format:backup.FORMAT,version:backup.VERSION,createdAt:new Date().toISOString(),entries})).entries,entries);
}
const c=setup();roundTrip(c.storage);assert(c.preserveMichaelsRevision());assert.equal(c.storage.has(pendingKey),false);
const r=c.saved[id];assert.deepEqual(clone(r.archivedPreRevision),oldRecord);assert.equal(r.archivedPendingReveal,oldPending);assert.equal(r.pedagogicalRevision,version);
assert.equal(r.attempts,7);assert.equal(r.correct,6);assert.equal(r.wrong,1);assert.equal(r.independentCorrect,6);assert.equal(r.seen,false);assert.equal(r.ok,false);assert.deepEqual(clone(c.saved['SEF-L27-001']),unrelated);
const encoded=c.storage.get(saveKey);assert(c.preserveMichaelsRevision());assert.equal(c.storage.get(saveKey),encoded);
assert.equal(c.stageAt(0).choicesShown,false);c.persistReveal(0,{freeWrong:true,firstGuess:'4♣'});assert.equal(JSON.parse(c.storage.get(pendingKey)).pedagogicalRevision,version);
c.sessionStages={};assert.equal(c.stageAt(0).firstGuess,'4♣');roundTrip(c.storage);
c.recordAttempt({id},'correct','2♠',{mode:'free'});assert.equal(c.saved[id].correct,7);assert.equal(c.saved[id].attempts,8);assert.equal(c.saved[id].independentCorrect,7);assert.equal(c.saved[id].history[0].choice,'4♣');
c.recordAttempt({id},'wrong','4♣');assert.equal(c.saved[id].wrong,2);assert.equal(c.saved[id].attempts,9);assert.equal(c.saved[id].correct,7);assert.deepEqual(clone(c.saved[id].archivedPreRevision),oldRecord);assert(c.preserveMichaelsRevision());roundTrip(c.storage);
const failed=setup(true);assert.equal(failed.preserveMichaelsRevision(),false);assert.equal(failed.stageAt(0).choicesShown,false);assert.deepEqual(clone(failed.saved),original);assert.equal(failed.storage.get(pendingKey),oldPending);
failed.persistReveal(0,{firstGuess:'4♣'});assert.equal(failed.storage.get(pendingKey),oldPending);failed.fail=false;assert(failed.preserveMichaelsRevision());assert.equal(failed.storage.has(pendingKey),false);assert.deepEqual(clone(failed.saved[id].archivedPreRevision),oldRecord);roundTrip(failed.storage);
console.log('PASS actual Libre migration/reveal/attempt functions, cumulative history, unrelated record, exact backup roundtrip and quota-failure retry');
// Historic legacy adaptive course uses its existing revision archive rather
// than treating the old 4♣ response as an error under the new key.
const P=require('../quizz-parcours.js'),data=require('./quizz-catalogue-live.cjs').readLive();
const meta=clone(require('../quizz-prerequis.js')),editorial=require('../quizz-editorial-s1.js');
const prepared=revisions.prepare(editorial.prepare(clone(data.exercises),meta),meta.byId),api=revisions.create(P,prepared,meta.byId);
const legacy=api.empty();legacy.revision='V19';legacy.course.completed=50;
const oldQ=prepared.find(q=>q.id===id),other=prepared.find(q=>q.id==='SEF-L27-001');
legacy.course.entries[id]={result:'correct',assisted:false,lastSession:49,due:52,seen:1,streak:1,family:id};
legacy.course.entries[other.id]={result:'correct',assisted:false,lastSession:49,due:52,seen:1,streak:1,family:other.id};
legacy.course.active={ids:[id,other.id],index:1,answers:{0:{result:'correct',choice:'4♣',assisted:false,hadFreeError:false}},createdAt:50};
const prior=P.load(legacy.course),migrated=api.load(legacy);
assert.equal(migrated.course.completed,prior.completed);assert.deepEqual(migrated.course.entries[other.id],prior.entries[other.id]);
assert.deepEqual(migrated.revisionArchive.entries[id],prior.entries[id]);assert.deepEqual(migrated.revisionArchive.active,prior.active);
assert(!Object.hasOwn(migrated.course.active.answers,'0'));assert.equal(migrated.course.active.index,0);assert(api.record(migrated,oldQ,'correct',0,'2♠'));
const raw=JSON.stringify(migrated),legacyKey='qpjb-sef-parcours-v22';
assert.equal(backup.parse(JSON.stringify({format:backup.FORMAT,version:backup.VERSION,createdAt:new Date().toISOString(),entries:[{key:legacyKey,value:raw}]})).entries[0].value,raw);
assert.deepEqual(api.load(raw).revisionArchive,migrated.revisionArchive);
console.log('PASS legacy adaptive archive and old active answer restart, preserved completed lessons/unrelated entries, new 2♠ and backup');
const v55Api=require('../v55-src/037.js').create(P,prepared,meta.byId);
const v55Old=clone(legacy);
v55Old.catchupHistory=[{after:50,answers:[{id,result:'correct',choice:'4♣',assisted:false,hadFreeError:false,firstGuess:null}]}];
v55Old.catchupActive=null;
const archived=v55Api.load(v55Old);
assert.deepEqual(archived.revisionArchive.catchup,{history:v55Old.catchupHistory,active:null});
assert.deepEqual(archived.revisionArchive.entries[id],prior.entries[id]);assert.equal(archived.course.completed,prior.completed);
assert.deepEqual(v55Api.load(JSON.stringify(archived)).revisionArchive,archived.revisionArchive);
console.log('PASS V55 legacy adaptive catchup archive retains exact previous response; archive remains importable');
