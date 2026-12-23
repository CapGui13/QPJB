'use strict';
// Run the real grading, history and feedback functions against the edited data.
// Browser coverage is provided separately by training-pedagogical-revisions.cjs.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,'entrainement',name),'utf8');
const app=read('training-app.js'),sandbox={D:{},saved:{},redoAttempt:null,redoAnswered:false,activeVisitId:null,id:'',syncId:(()=>{let i=0;return()=>String(++i)})(),update:()=>true,esc:String,pedagogicText:String,formatPlayAnalysis:String,postSolutionAlternatives:()=>''};
vm.createContext(sandbox);
vm.runInContext(read('training-data-bidding.js'),sandbox);
vm.runInContext(read('training-bidding-presentation.js')+'\nD.bidding=D.bidding.map(x=>({...x,presentation:QPJB_BIDDING_PRESENTATION[x.id]}));',sandbox);
for(const name of ['normalizeTrainingBid','biddingChoices','biddingBidCorrect','persistResult','recordAnswer','visibleAnswer','correctDisplay']){
 const start=app.indexOf('function '+name+'(');
 const end=app.indexOf('\nfunction ',start+1);
 assert(start>=0&&end>start,'missing '+name);
 let source=app.slice(start,end);
 // Function declarations can be followed by unrelated constants/comments.
 // Trim to the last balanced declaration using a parser-free anchored line.
 const nextNonFunction=source.indexOf('\nconst ');
 if(nextNonFunction>0)source=source.slice(0,nextNonFunction);
 vm.runInContext(source,sandbox);
}
for(const c of [{id:'EN-BH-084-04',old:'Non',current:'Peut-être'},{id:'EN-2sa-001',old:'3SA',current:'4♠'}]){
 sandbox.id=c.id;sandbox.c=c;sandbox.x=sandbox.D.bidding.find(x=>x.id===c.id);
 const seed={done:true,ok:true,validated:true,attempts:2,pick:c.old,history:[{pick:c.old,ok:true,at:'2026-01-01'}]};
 sandbox.saved[c.id]=JSON.parse(JSON.stringify(seed));sandbox.redoAttempt=seed;sandbox.redoAnswered=false;
 assert.equal(vm.runInContext('biddingBidCorrect(x,c.old)',sandbox),false);
 assert.equal(vm.runInContext('biddingBidCorrect(x,c.current)',sandbox),true);
 assert(vm.runInContext('biddingChoices(x).includes(c.current)',sandbox));
 const html=vm.runInContext('correctDisplay(x)',sandbox);
 assert.match(html,/Bonne réponse/);assert.match(html,/Réponse attendue désormais/);
 assert.deepEqual(sandbox.saved[c.id],seed);
 sandbox.redoAttempt=null;
 vm.runInContext('recordAnswer(id,c.current,biddingBidCorrect(x,c.current))',sandbox);
 const corrected=JSON.parse(JSON.stringify(sandbox.saved[c.id]));
 assert.equal(corrected.attempts,3);assert.equal(corrected.history[0].pick,c.old);assert.equal(corrected.history[0].ok,true);
 assert.deepEqual([corrected.history.at(-1).pick,corrected.history.at(-1).ok],[c.current,true]);
 vm.runInContext('recordAnswer(id,c.old,biddingBidCorrect(x,c.old))',sandbox);
 assert.equal(sandbox.saved[c.id].validated,true);assert.equal(sandbox.saved[c.id].history.at(-1).ok,false);
 console.log('PASS revised grading, old result and history '+c.id);
}
