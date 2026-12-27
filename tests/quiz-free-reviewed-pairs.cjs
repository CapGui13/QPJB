'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const raw=JSON.parse(read('quizz.html').match(/<script[^>]+id="training-data"[^>]+>(.*?)<\/script>/s)[1]);
const meta=require('../quizz-prerequis.js'),E=require('../quizz-editorial-s1.js'),R=require('../quizz-revisions-v17.js'),F=require('../quizz-fixed-free.js'),backup=require('../qpjb-progress-backup.js');
const all=R.prepare(E.prepare(raw.exercises,meta),meta.byId),catalogue=F.create(all,E.isVariant),byId=new Map(catalogue.cards.map(q=>[q.id,q]));
assert.equal(byId.size,3105);assert.equal(catalogue.select().length,3097);assert.equal(Object.keys(F.coverage).length,780);assert.equal(Object.keys(F.archiveCoverage).length,523);
for(const [id,target] of Object.entries({...F.coverage,...F.archiveCoverage,...F.legacyCoverage})){
 assert.equal(catalogue.resolve(id),target);assert(byId.has(target),id);
}
assert.equal(Object.keys(F.representatives).length,8);
const correct={seen:true,ok:true,lastResult:'correct',attempts:2,correct:2,wrong:0,last:'2026-12-20T11:00:00.000Z'},wrong={seen:true,ok:false,lastResult:'wrong',attempts:1,correct:0,wrong:1,last:'2026-12-21T11:00:00.000Z'};
const records={},pending=new Set(),select=(saved={},p=()=>false)=>new Set(catalogue.select(saved,p).map(x=>x.id));
for(const [a,b] of Object.entries(F.representatives)){
 const qa=byId.get(a),qb=byId.get(b);assert(qa&&qb);
 for(const field of ['hand','answer','choices','theme','difficulty','visibleContext','visibleAuction','explain'])assert.deepEqual(qa[field],qb[field],a+' '+field);
 for(const [saved,p,expected] of [[{},()=>false,b],[{[a]:wrong},()=>false,a],[{[b]:correct},()=>false,b],[{[a]:wrong,[b]:correct},()=>false,a],[{[a]:correct,[b]:wrong},()=>false,b],[{[a]:{seen:true,ok:false},[b]:{seen:true,ok:true}},()=>false,a],[{[a]:{seen:true,ok:true},[b]:{seen:true,ok:false}},()=>false,b],[{[b]:correct},id=>id===a,a],[{[a]:wrong},id=>id===b,b]]){
  const before=JSON.stringify(saved),ids=select(saved,p);assert.equal(ids.size,3097);assert(ids.has(expected));assert(!(ids.has(a)&&ids.has(b)));assert.equal(JSON.stringify(saved),before);
 }
 records[a]=wrong;records[b]=correct;pending.add(a);
}
for(const id of ['SEF-Q400-C-061','QPJB-V47-S20Q1','SEF-Q685-D-011','SEF-ED-CONV-SEF-Q685-D-011']) assert(select().has(id),id);
for(const id of ['QPJB-V38-S25Q7','V1-M3-005'])assert.match(byId.get(id).visibleContext,/Landyk faible.*5–4.*Contre punitif/);
for(const id of ['QPJB-V38-S45Q4','QPJB-V38-S45Q5'])assert.match(byId.get(id).visibleContext,/bicolores précisés.*après un soutien mineur adverse/);
assert.match(byId.get('QPJB-V38-S50Q2').visibleContext,/bilan de levées.*quatre clés.*Dame/);assert.match(byId.get('SEF-L02-E-16').visibleContext,/fit huitième/);
const storage=()=>{const m=new Map();return {get length(){return m.size},key:i=>[...m.keys()][i],getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}},source=storage(),target=storage(),key='qpjb-sef-entrainement-v22';
source.setItem(key,JSON.stringify(records));for(const id of pending)source.setItem(key+':pending-reveal:'+id,JSON.stringify({choicesShown:true,freeWrong:true,firstGuess:'Passe'}));
const snapshot=backup.parse(backup.exportSnapshot(source)),preview=JSON.stringify(backup.capture(target).entries);backup.applyLocked(target,snapshot,preview,'reviewed-pairs');
assert.deepEqual(backup.capture(target).entries,backup.capture(source).entries);assert.equal(Object.keys(JSON.parse(target.getItem(key))).length,16);
const before=JSON.stringify(backup.capture(target).entries);select(JSON.parse(target.getItem(key)),id=>JSON.parse(target.getItem(key+':pending-reveal:'+id)||'null')?.choicesShown===true);assert.equal(JSON.stringify(backup.capture(target).entries),before);
console.log('PASS 3105 retained IDs, 3097 selectable, 780+523 mapping references, 72 selection scenarios, 16 historic records and 8 pending reveals restored losslessly');
