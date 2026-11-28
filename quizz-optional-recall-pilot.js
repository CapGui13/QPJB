'use strict';
// Experimental isolated module. No dependency on DOM, localStorage or guided writes.
// Consumers must provide the actual guided snapshot and catalogue revision.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.QPJBOptionalRecallPilot=api;})(typeof globalThis==='object'?globalThis:this,function(){
 const schema='QPJB_OPTIONAL_RECALL_PILOT_1',cadence=10,limit=4,min=2;
 const slot=s=>Number.isInteger(s)&&s>=10&&s<=60&&s%cadence===0;
 const good=a=>a.result==='correct'&&!a.assisted&&!a.hadFreeError;
 const validRevision=r=>typeof r==='string'&&r.length>0&&r.length<=100;
 const empty=revision=>{if(!validRevision(revision))throw Error('Missing catalogue revision');return {schema,revision,active:null,history:[]};};
 const answerOK=a=>a&&['correct','wrong','skipped'].includes(a.result)&&typeof a.assisted==='boolean'&&typeof a.hadFreeError==='boolean'&&(a.choice===null||typeof a.choice==='string'&&a.choice.length<=100);
 function load(raw,revision){
  let x=typeof raw==='string'?JSON.parse(raw):JSON.parse(JSON.stringify(raw));
  if(!x||x.schema!==schema||x.revision!==revision||!validRevision(revision)||!Array.isArray(x.history))throw Error('Invalid or obsolete optional recall save');
  const seen=new Set(),idsOK=a=>Array.isArray(a)&&a.length>=min&&a.length<=limit&&new Set(a).size===a.length&&a.every(id=>typeof id==='string'&&id.length>0&&id.length<=100);
  for(const h of x.history){
   if(!h||!slot(h.session)||seen.has(h.session)||!['completed','declined'].includes(h.status))throw Error('Invalid optional recall history');
   seen.add(h.session);
   if(h.status==='completed'&&(!idsOK(h.ids)||!Array.isArray(h.answers)||h.answers.length!==h.ids.length||!h.answers.every(answerOK)))throw Error('Invalid optional recall answers');
   if(h.status==='declined'&&((h.ids||[]).length||(h.answers||[]).length))throw Error('Declined recall cannot contain answers');
  }
  if(x.active){const a=x.active;if(!slot(a.session)||seen.has(a.session)||!idsOK(a.ids)||!Array.isArray(a.answers)||a.answers.length>a.ids.length||!a.answers.every(answerOK))throw Error('Invalid active optional recall');}
  return x;
 }
 function eligibleSlot(guided,save){return !!guided&&!guided.active&&slot(guided.completed)&&!save.active&&!save.history.some(h=>h.session===guided.completed);}
 function plan(guided,save,ex,meta,api){
  if(!eligibleSlot(guided,save))return [];
  const s=guided.completed,byId=new Map(ex.map(q=>[q.id,q])),fam=q=>q.caseFamily||q.id,concept=q=>meta[q.id]?.concept;
  const normal=new Map(),observed=new Map(),optional=new Map(),usedIds=new Set(),usedFamilies=new Set(),byConcept=new Map();
  function add(map,c,a){if(!map.has(c))map.set(c,[]);map.get(c).push(a);}
  function observe(map,a,session){
   const q=byId.get(a.id),c=q&&concept(q);
   if(!c||!['correct','wrong'].includes(a.result))return;
   const v={...a,session,difficulty:q.difficulty};add(map,c,v);add(observed,c,v);usedIds.add(q.id);usedFamilies.add(fam(q));
  }
  for(const event of guided.journal||[])if(event.mode==='parcours'&&event.session<=s)for(const a of event.answers||[])observe(normal,a,event.session);
  for(const h of save.history)if(h.status==='completed'&&h.session<s)h.ids.forEach((id,i)=>observe(optional,{id,...h.answers[i]},h.session));
  for(const q of ex){const c=concept(q);if(c)add(byConcept,c,q);}
  const diag=new Map(api.adaptiveDiagnostics(guided,ex).map(d=>[d.concept,d])),targets=[];
  for(const [c,arr] of observed){
   const g=normal.get(c)||[],proof=g.filter(good),latest=g.at(-1),last=Math.max(...arr.map(x=>x.session)),lastOptional=optional.get(c)?.at(-1);
   if(!proof.length||!latest||!good(latest)||diag.get(c)?.fragile||s-last<5||lastOptional&&!good(lastOptional)&&lastOptional.session>=latest.session)continue;
   targets.push({c,age:s-last,once:new Set(arr.map(x=>x.session)).size===1,maxDifficulty:Math.min(diag.get(c)?.target??1,Math.max(...proof.map(a=>a.difficulty)))});
  }
  targets.sort((a,b)=>Number(b.once)-Number(a.once)||b.age-a.age||a.c.localeCompare(b.c));
  const cards=[],families=new Set();
  for(const t of targets){
   if(cards.length>=limit)break;
   const pool=(byConcept.get(t.c)||[]).filter(q=>q.difficulty<=t.maxDifficulty&&!families.has(fam(q))&&(!q.id.startsWith('SEF-EDITORIAL-')||usedIds.has(q.id)));
   pool.sort((a,b)=>Number(usedFamilies.has(fam(a)))-Number(usedFamilies.has(fam(b)))||Number(usedIds.has(a.id))-Number(usedIds.has(b.id))||a.difficulty-b.difficulty||a.id.localeCompare(b.id));
   const q=pool.find(q=>api.eligibility(q,guided,ex).eligible);
   if(q){cards.push(q.id);families.add(fam(q));}
  }
  return cards.length>=min?cards:[];
 }
 function begin(guided,save,ex,meta,api){
  if(save.active)return resume(guided,save,ex);
  const ids=plan(guided,save,ex,meta,api);if(!ids.length)return [];
  save.active={session:guided.completed,ids,answers:[]};return resume(guided,save,ex);
 }
 function resume(guided,save,ex){
  if(!save.active||guided.active||guided.completed!==save.active.session)return [];
  const byId=new Map(ex.map(q=>[q.id,q]));const cards=save.active.ids.map(id=>byId.get(id));
  if(cards.some(q=>!q))throw Error('Optional recall catalogue mismatch');
  return cards;
 }
 function record(guided,save,ex,position,choice,{assisted=false,hadFreeError=false,skipped=false}={}){
  const cards=resume(guided,save,ex),a=save.active;
  if(!a||position!==a.answers.length||!cards[position])return false;
  const q=cards[position];if(!skipped&&!q.choices.includes(choice)&&!(typeof choice==='string'&&/^(?:[1-7](?:♣|♦|♥|♠|SA)|Passe|Contre|Surcontre)$/.test(choice)))return false;
  a.answers.push({result:skipped?'skipped':choice===q.answer?'correct':'wrong',choice:skipped?null:choice,assisted:!!assisted,hadFreeError:!!hadFreeError});return true;
 }
 function finish(guided,save){
  const a=save.active;if(!a||guided.active||guided.completed!==a.session||a.answers.length!==a.ids.length)return false;
  save.history.push({session:a.session,status:'completed',ids:a.ids.slice(),answers:a.answers.map(x=>({...x}))});save.active=null;return true;
 }
 function decline(guided,save){
  if(!eligibleSlot(guided,save))return false;
  save.history.push({session:guided.completed,status:'declined',ids:[],answers:[]});return true;
 }
 function abandon(save){if(!save.active)return false;const a=save.active;save.history.push({session:a.session,status:'declined',ids:[],answers:[]});save.active=null;return true;}
 return Object.freeze({schema,empty,load,plan,begin,resume,record,finish,decline,abandon});
});
