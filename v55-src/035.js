/* M02 VP2 — pure semantic classification. No selector, storage, calendar or difficulty changes.
 * Browser: embed this file in a script; QPJBVP2Roles.createClassifier(registry).
 * Node: require('./classify.cjs').createClassifier(registry).
 * `reason` is restricted to VP1's persisted vocabulary; richer proof is ephemeral. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.QPJBVP2Roles=api;})(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
const SHA='8d52f9d8d48bd978575bb09012038e091de5e9baefafaa26cafcd83ad7cc6523';
const SUITS=['♠','♥','♦','♣'], idx=s=>SUITS.indexOf(s), validResult=a=>a&&['correct','wrong'].includes(a.result), weak=a=>a?.result==='wrong'||a?.assisted===true||a?.hadFreeError===true;
const norm=s=>String(s??'').replace(/[\uFE0E\uFE0F]/g,'').replace(/\s+/g,' ').trim();
const stripped=s=>norm(s).replace(/\s*\([^)]*\)/g,'').trim();
const bids=q=>(q.auction||[]).map(stripped), has=(q,s)=>bids(q).includes(s), answer=q=>norm(q.answer), regular=q=>['4333','4432','5332'].includes([...(q.shape||[])].sort((a,b)=>b-a).join(''));
const hasChoice=(q,s)=>Array.isArray(q.choices)&&q.choices.map(norm).includes(s);
const fingerprint=q=>JSON.stringify([q.id,q.hand,q.h,q.shape,q.auction,q.answer,[...(q.choices||[])].sort(),q.context,q.explain]);
const samePhysical=(a,b)=>a&&b&&a.answer===b.answer&&a.h===b.h&&JSON.stringify([a.hand,a.h,a.shape,a.auction,a.answer,[...(a.choices||[])].sort(),a.context])===JSON.stringify([b.hand,b.h,b.shape,b.auction,b.answer,[...(b.choices||[])].sort(),b.context]);
function conceptOf(q,ctx){return ctx.prerequisites?.[q.id]?.concept??ctx.prerequisites?.byId?.[q.id]?.concept??q.concept;}
function stageOf(q,ctx){return ctx.prerequisites?.[q.id]?.stage??ctx.prerequisites?.byId?.[q.id]?.stage??q.stage;}
function baseKey(q,ctx){const c=conceptOf(q,ctx),stage=stageOf(q,ctx);if(!c||!Number.isInteger(stage)||!Array.isArray(q.auction)||!q.answer)return null;return JSON.stringify([c,stage,answer(q),bids(q)]);}
// Do not use difficulty, question ID novelty, or concept alone as semantic evidence.
const names={'pique':0,'píque':0,'cœur':1,'coeur':1,'carreau':2,'trèfle':3,'trefle':3};
function trump(q){const t=[...(q.auction||[]),q.context||''].join(' ');const m=t.match(/atout\s+(Pique|Cœur|Coeur|Carreau|Trèfle|Trefle|[♠♥♦♣])/iu);if(!m)return -1;return SUITS.includes(m[1])?idx(m[1]):names[m[1].toLowerCase()]??-1;}
function keyCount(q){const t=trump(q);if(t<0||!Array.isArray(q.hand)||q.hand.length!==4)return null;return q.hand.reduce((n,s)=>n+Number(s.includes('A')),0)+Number(q.hand[t].includes('R'));}
function controlSource(q){const suit=idx(answer(q).slice(-1)),h=q.hand?.[suit];if(suit<0||!Array.isArray(h))return null;if(h.includes('A'))return 'As-premier-tour';if(!h.length)return 'chicane-premier-tour';if(h.includes('R'))return 'Roi-deuxieme-tour';if(h.length===1)return 'singleton-deuxieme-tour';return null;}
function directOpening(q){return (q.auction||[]).length===0||((q.auction||[]).length===1&&has(q,'Adversaire : Passe'));}
function ownMajorFit(q){const b=bids(q);if(b.length!==1)return -1;const m=b[0].match(/^Partenaire : 1([♠♥])$/);return m?idx(m[1]):-1;}
function openingPassThreshold(q,ctx){return conceptOf(q,ctx)==='ouv.passe'&&directOpening(q)&&answer(q)==='Passe'&&q.h===11&&(q.shape||[]).length===4&&Math.max(...q.shape)<=5;}
// Explicit, mechanically checkable facets. These certify the distinguishing feature,
// not the correctness of every unreviewed card or the player's mastery.
function facets(q,ctx){
 const c=conceptOf(q,ctx),a=answer(q),b=bids(q),s=q.shape||[],h=q.h,keys=[];if(s.length!==4||!Number.isFinite(h))return keys;
 const add=(rule,value='yes')=>keys.push({rule,value});
 if(c==='chelem.cles'&&/^5[♣♦♥♠]$/.test(a)&&b.some(x=>x==='Partenaire : 4SA')){const n=keyCount(q);if(n!==null)add('rkcb_nombre',a+'|'+n);}
 if(c==='chelem.controles'&&/^4[♦♥]$/.test(a)&&b.includes('Partenaire : 4♣')&&b.includes('Vous : 3♠')){const source=controlSource(q);if(source)add('controle_source',a+'|'+source);}
 if(c==='fortes.relais'&&a==='2♦'&&b.length===1&&b[0]==='Partenaire : 2♣'){
  // The cutoffs here are for finding earlier contrasting examples, never for bridge eligibility.
  add('relais_chicane',s[2]===0?'chicane':'avec-carreau');add('relais_tres_fort',h>=16?'fort-chelem':'autre');
 }
 if(c==='intervenir.base'&&a==='Passe'&&b.length===1&&/^Adversaire : 1[♥♠]$/.test(b[0])){const t=idx(b[0].slice(-1)),other=1-t;if(s[other]>=5&&h<=5&&!(q.hand?.[other]||[]).some(x=>['A','R','D','V'].includes(x)))add('intervention_longueur_seule','longueur-sans-force');else add('intervention_longueur_seule','autre');}
 const t=ownMajorFit(q);
 if(t>=0&&c==='majeur.soutien'&&a==='2'+SUITS[t]){
  add('soutien_neuvieme_atout',s[t]>=4?'quatre-ou-plus':'trois');
  if(t===1)add('fit_priorite_sur_majeure',s[1]>=3&&s[0]>=4&&hasChoice(q,'1♠')?'fit-avant-pique':'sans-conflit');
 }
 if(c==='michaels.reponse'&&/^2[♥♠]$/.test(a)&&b.some(x=>/^Adversaire : 1[♣♦]$/.test(x))&&b.includes('Partenaire : 2♦')){
  add('michaels_preference_nette',s[0]===s[1]?'egalite':'preference-nette');
 }
 if(c==='mineur.base'&&b.length===1&&b[0]==='Partenaire : 1♣'&&/^1[♥♠]$/.test(a)){
  add('walsh_priorite_majeure',s[idx(a[1])]>=4&&s[2]>=4&&hasChoice(q,'1♦')?'carreau-concurrent':'sans-conflit');
 }
 if((c==='ouv.majeure'||c==='barrage.ouverture')&&directOpening(q)&&/^1[♥♠]$/.test(a)){
  const t=idx(a[1]);add('ouverture_constructive_six',s[t]>=6&&hasChoice(q,'2'+a[1])?'six-contre-barrage':'autre');
  add('ouverture_seuil_hl',h<12&&h+Math.max(0,s[t]-4)>=13?'seuil-franchi-par-L':'force-H');
 }
 if(c==='ouv.sa1'&&directOpening(q)&&a==='1SA'&&h>=15&&h<=17&&regular(q))add('ouverture_1sa_mineure_cinq',Math.max(s[2],s[3])===5?'mineure-cinq':'sans-mineure-cinq');
 if(c==='red.bicolore'&&b.length===2&&b[0]==='Vous : 1♣'&&b[1]==='Partenaire : 1♦'&&/^1[♥♠]$/.test(a)&&s[idx(a[1])]===4)add('redemande_majeure_vs_sa',regular(q)&&h>=12&&h<=14&&hasChoice(q,'1SA')?'sa-possible':'sa-exclu-ou-autre');
 if(c==='sa1.stayman'&&b.length===1&&b[0]==='Partenaire : 1SA'&&a==='2♣')add('stayman_manche_vs_invitation',h>=10?'manche':'invitation');
 if(c==='sa2.stayman'&&b.length===1&&b[0]==='Partenaire : 2SA'&&a==='3♣')add('stayman_deux_majeures',s[0]===4&&s[1]===4?'deux-quatriemes':'autre');
 if(c==='sa1.texas_mineur'&&a==='3♣'&&b[0]==='Partenaire : 1SA'&&s[2]>=6)add('texas_mineur_partielle',h<=7&&/Passe/i.test(q.explain||'')?'partielle':'autre');
 if(openingPassThreshold(q,ctx))add('seuil_ouverture_s5q8','11H-sous-seuil');
 return keys;
}
const facetFor=(q,ctx,rule)=>facets(q,ctx).find(x=>x.rule===rule)?.value??null;
function historyRows(history,ctx){
 const course=history?.course??history; const done=course?.completed;
 if(!Number.isInteger(done)||done<0||done>65)return {valid:false,complete:false,done:null,rows:[],issues:['completed invalide']};
 const revs=ctx.reviews??history?.reviews;const issues=[],rows=[],counts=new Map(),rc=new Map();
 const take=(list,at,mode)=>{
  if(!Array.isArray(list)){issues.push(mode+' réponses absentes '+at);return;}
  if(list.length!==10||new Set(list.map(a=>a?.id)).size!==10||list.some(a=>!validResult(a)||typeof a.id!=='string'||typeof a.assisted!=='boolean'))issues.push(mode+' réponses incomplètes '+at);
  for(let i=0;i<list.length;i++){const a=list[i];if(validResult(a)&&typeof a.id==='string')rows.push({id:a.id,at,position:i+1,mode,result:a.result,assisted:a.assisted===true,hadFreeError:a.hadFreeError===true,weak:weak(a),source:'journal'});}
 };
 if(!Array.isArray(course.journal)&&done>0)issues.push('journal absent ou invalide');
 for(const e of Array.isArray(course.journal)?course.journal:[]){if(e?.mode!=='parcours'||!Number.isInteger(e.session)||e.session<1||e.session>done)continue;counts.set(e.session,(counts.get(e.session)||0)+1);take(e.answers,e.session,'parcours');}
 const requiredReviews=Math.max(0,Math.floor(done/5)-(ctx.review===true&&done>0&&done%5===0?1:0));
 if(requiredReviews&&!Array.isArray(revs))issues.push('révisions historiques absentes');
 for(const r of Array.isArray(revs)?revs:[]){if(!Number.isInteger(r?.after)||r.after<5||r.after%5!==0||r.after>requiredReviews*5)continue;rc.set(r.after,(rc.get(r.after)||0)+1);take(r.answers,r.after,'revision_generale');}
 for(let n=1;n<=done;n++)if(counts.get(n)!==1)issues.push('cours absent/dupliqué '+n);
 for(let n=1;n<=requiredReviews;n++)if(rc.get(n*5)!==1)issues.push('révision absente/dupliquée '+n);
 // Exact legacy entry is positive exposure evidence, never absence or mastery evidence.
 for(const [id,e] of Object.entries(course.entries||{})){
  if(rows.some(r=>r.id===id)||!validResult(e)||!(e.seen>0)||Number.isFinite(e.lastSession)&&e.lastSession>done)continue;
  rows.push({id,at:Number.isInteger(e.lastSession)?e.lastSession:null,position:null,mode:'legacy_entry',result:e.result,assisted:e.assisted===true,hadFreeError:e.hadFreeError===true,weak:weak(e),source:'entries'});
  issues.push('entrée sans journal '+id);
 }
 rows.sort((a,b)=>(a.at??-1)-(b.at??-1)||Number(a.mode==='revision_generale')-Number(b.mode==='revision_generale')||(a.position??0)-(b.position??0));
 return {valid:true,complete:issues.length===0,done,rows,issues};
}
function createClassifier(registry){
 if(!registry||registry.base_sha256!==SHA||!Array.isArray(registry.pairs))throw Error('M02: registre/base incompatible');
 const pairIndex=new Map(), rulesByTarget=new Map();
 for(const p of registry.pairs){if(!['revision','contrast','blocked'].includes(p.verdict))throw Error('M02: verdict invalide');const k=p.target+'\0'+p.prior;if(pairIndex.has(k))throw Error('M02: couple dupliqué');pairIndex.set(k,p);if(!rulesByTarget.has(p.target))rulesByTarget.set(p.target,new Set());if(p.verdict==='contrast')rulesByTarget.get(p.target).add(p.rule);}
 const verifiedCard=q=>!Object.prototype.hasOwnProperty.call(registry.fingerprints,q.id)||registry.fingerprints[q.id]===fingerprint(q);
 function classify(question,history,context={}){
  const q=question,ctx=context||{}, h=ctx.preparedHistory??historyRows(history,ctx), id=q?.id;
  const evidence={decision:id??null,course:h.done===null?null:h.done+1,protected:h.done!==null&&h.done<3,completeHistory:h.complete,historyIssues:h.issues,prior:[],contrasts:[],uncertain:[],sameSessionDuplicates:[],status:null,usable:false};
  const result=(kind,reason,status,usable)=>({kind,reason,evidence:{...evidence,status,usable,certified:status==='verified_recall'||status==='verified_contrast'}});
  const hold=(status)=>result('revision','rappel_nouvelle_situation',status,false);
  if(!q||typeof id!=='string'||!h.valid)return hold('invalid_input');
  if(ctx.baseSha256!==SHA)return hold('base_unverified');
  const cards=ctx.exercises instanceof Map?ctx.exercises:new Map((Array.isArray(ctx.exercises)?ctx.exercises:[]).filter(x=>x&&typeof x.id==='string').map(x=>[x.id,x]));
  const keyFor=x=>ctx.preparedKeys?.get(x.id)??baseKey(x,ctx);
  const facetsFor=x=>ctx.preparedFacets?.get(x.id)??facets(x,ctx);
  const facetValue=(x,r)=>facetsFor(x).find(f=>f.rule===r)?.value??null;
  const currentKey=keyFor(q);if(!currentKey)return hold('metadata_missing');
  if(!verifiedCard(q))return hold('target_changed_reaudit');
  const ruleSet=rulesByTarget.get(id)||new Set();const targetFacets=facetsFor(q);
  // For any candidate with a registered contrast rule, inspect the entire prior history,
  // not just the native suspect list, including general reviews.
  let missing=0;const same=[], contrast=[], uncertain=[];
  const proof=(r,card,extra)=>({...r,hand:card?.hand??null,auction:card?.auction??null,answer:card?.answer??null,...extra});
  for(const r of h.rows){
   if(r.id===id){same.push(proof(r,q,{rule:'exact_id',reason:'même QCM déjà tenté'}));continue;}
   const p=cards.get(r.id);if(!p){missing++;continue;}
   const relation=pairIndex.get(id+'\0'+r.id), priorKey=keyFor(p);
   if(relation&&!verifiedCard(p)){uncertain.push(proof(r,p,{rule:relation.rule,pair:relation.pair,reason:'antécédent modifié, preuve à revalider'}));continue;}
   if(samePhysical(q,p)&&conceptOf(q,ctx)===conceptOf(p,ctx)&&stageOf(q,ctx)===stageOf(p,ctx)){same.push(proof(r,p,{rule:'same_physical_card',reason:'main, enchères, réponse et choix identiques'}));continue;}
   if(relation?.verdict==='revision'){same.push(proof(r,p,{rule:relation.rule,pair:relation.pair,reason:relation.reason}));continue;}
   if(relation?.verdict==='blocked'){uncertain.push(proof(r,p,{rule:relation.rule,pair:relation.pair,reason:relation.reason}));continue;}
   if(relation?.verdict==='contrast'){
    const f=facetValue(q,relation.rule),g=facetValue(p,relation.rule);
    if(f!==null&&g!==null&&f!==g){contrast.push(proof(r,p,{rule:relation.rule,pair:relation.pair,targetFacet:f,priorFacet:g,reason:relation.reason}));continue;}
    if(f!==null&&f===g){same.push(proof(r,p,{rule:relation.rule,pair:relation.pair,targetFacet:f,priorFacet:g,reason:'facette déjà rencontrée; aucun crédit nouveau'}));continue;}
    uncertain.push(proof(r,p,{rule:relation.rule,pair:relation.pair,reason:'contraste non confirmé par les champs effectifs'}));continue;
   }
   // Match a specific audited facet (including another ID not in the native suspect list).
   // Different base keys are not equated except the explicit opening threshold and
   // cross-colour examples of a previously learned contrast; never equate a whole concept.
   const relevant=targetFacets.filter(f=>ruleSet.has(f.rule)||f.rule==='seuil_ouverture_s5q8');
   let comparable=false;
   for(const f of relevant){const g=facetValue(p,f.rule);if(g===null)continue;comparable=true;
    if(g===f.value){same.push(proof(r,p,{rule:f.rule,targetFacet:f.value,priorFacet:g,reason:'même facette déterminante attestée dans l’historique'}));break;}
    if(priorKey===currentKey)contrast.push(proof(r,p,{rule:f.rule,targetFacet:f.value,priorFacet:g,reason:'facettes différentes; à corroborer par un couple explicite'}));
   }
   if(priorKey===currentKey&&!comparable)uncertain.push(proof(r,p,{rule:'same_native_decision_unreviewed',nativeKeyMatch:typeof q.nativeRecallKey==='string'&&q.nativeRecallKey===p.nativeRecallKey,reason:'même décision native normalisée mais couple non expertisé; ne pas en faire un faux nouveau'}));
  }
  evidence.prior=same;evidence.contrasts=contrast;evidence.uncertain=uncertain;
  if(missing){evidence.historyIssues=[...evidence.historyIssues,`${missing} cartes historiques absentes du catalogue fourni`];evidence.completeHistory=false;}
  for(const item of ctx.selected||[]){const p=typeof item==='string'?cards.get(item):item;if(!p)continue;const rel=pairIndex.get(id+'\0'+p.id);if(p.id===id||rel?.verdict==='revision'||samePhysical(q,p)||baseKey(p,ctx)===currentKey)evidence.sameSessionDuplicates.push(p.id);}
  if(same.length){const last=same.at(-1),reason=last.weak?'rappel_erreur_aide':last.id===id?'rappel_question':'rappel_nouvelle_situation';return result('revision',reason,'verified_recall',true);}
  if(uncertain.length){
   // Outside the reviewed candidate set only: preserve an already-native ordinary
   // recall with a real matching VP1 key. This is a conservative quota role, not
   // a pedagogical certification or permission to introduce a decision in R.
   if(ctx.review!==true&&ctx.nativeSelection?.kind==='revision'&&!rulesByTarget.has(id)&&!contrast.length&&uncertain.every(p=>p.rule==='same_native_decision_unreviewed')&&uncertain.some(p=>p.nativeKeyMatch)){
    const witnesses=uncertain.filter(p=>p.nativeKeyMatch),last=witnesses.at(-1);
    evidence.prior=witnesses;evidence.certified=false;
    return result('revision',last.weak?'rappel_erreur_aide':'rappel_nouvelle_situation','conservative_native_recall',true);
   }
   return hold('unresolved_equivalence');
  }
  if(!evidence.completeHistory)return hold('incomplete_history');
  if(contrast.some(p=>Number.isInteger(p.pair))){return result('nouveau','contraste_v48','verified_contrast',true);}
  if(contrast.length)return hold('contrast_without_reviewed_pair');
  // No known exposure in the inspected history. This is a conservative fallback,
  // not a claim that the other catalogue decisions have all been semantically audited.
  const native=ctx.nativeSelection;
  if(native?.kind==='revision')return hold('native_recall_without_semantic_witness');
  return result('nouveau','nouveau_qcm','no_known_prior_outside_review',true);
 }
 return Object.freeze({classify});
}
return Object.freeze({createClassifier,facets,baseKey,historyRows,keyCount,controlSource,fingerprint,baseSha256:SHA});
});

/* VP2 M03 — standalone, no state writes, no selection or mastery changes. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.QPJBVP2Recall=api;})(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
const weak=a=>a.result!=='correct'||!!a.assisted||!!a.hadFreeError;
const cmp=(a,b)=>a<b?-1:a>b?1:0;
const hand=q=>Array.isArray(q.hand)&&q.hand.length===4?JSON.stringify(q.hand.map(s=>[...s].sort())):null;
const family=q=>q.caseFamily||q.id;
const slot=(course,review=false)=>course*2+(review?1:0);
const nextReview=course=>Math.ceil(course/5)*5;
function prepareHistory(history,context){
  const state=history.course||history,completed=state.completed;
  if(!Number.isInteger(completed)||completed<0||completed>65)throw Error('M03: completed invalide');
  if(typeof context.decisionKey!=='function'||!Array.isArray(context.exercises))throw Error('M03: catalogue effectif et décision requis');
  const lookup=new Map(context.exercises.map(q=>[q.id,q]));
  const byDecision=new Map(),ignored=[];
  function read(answers,course,review){
    if(!Array.isArray(answers)||answers.length!==10||new Set(answers.map(a=>a.id)).size!==10){ignored.push({course,review,reason:'bloc incomplet ou dupliqué'});return;}
    for(const [position,a] of answers.entries()){
      const q=lookup.get(a.id),key=q&&context.decisionKey(q);
      if(!q||typeof key!=='string'||!key||!['correct','wrong','skipped'].includes(a.result)){ignored.push({course,review,id:a.id,reason:'preuve indisponible'});continue;}
      if(!byDecision.has(key))byDecision.set(key,[]);
      byDecision.get(key).push({id:q.id,course,review,position:position+1,slot:slot(course,review),family:family(q),hand:hand(q),weak:weak(a),result:a.result,assisted:!!a.assisted,hadFreeError:!!a.hadFreeError});
    }
  }
  const events=(state.journal||[]).filter(e=>e.mode==='parcours'&&Number.isInteger(e.session)&&e.session>=1&&e.session<=completed);
  const reviews=history.reviews||context.reviews||[];
  for(const n of [...new Set(events.map(e=>e.session))].sort((a,b)=>a-b)){
    const es=events.filter(e=>e.session===n);if(es.length===1)read(es[0].answers,n,false);else ignored.push({course:n,reason:'journal ambigu'});
  }
  for(const n of [...new Set(reviews.filter(r=>Number.isInteger(r.after)&&r.after>=5&&r.after%5===0&&r.after<=completed).map(r=>r.after))].sort((a,b)=>a-b)){
    const rs=reviews.filter(r=>r.after===n);if(rs.length===1)read(rs[0].answers,n,true);else ignored.push({course:n,review:true,reason:'révision ambiguë'});
  }
  for(const rows of byDecision.values())rows.sort((a,b)=>a.slot-b.slot||a.position-b.position);
  return {completed,byDecision,ignored};
}
function rankRecall(q,history,context){
  const p=context.prepared||prepareHistory(history,context),course=context.course??p.completed+1,review=!!context.review;
  if(p.completed!==(history.course||history).completed)throw Error('M03: historique préparé périmé');
  if(!Number.isInteger(course)||course<1||course>65||course!==(review?p.completed:p.completed+1))throw Error('M03: créneau incompatible avec historique');
  const key=context.decisionKey(q),rows=(p.byDecision.get(key)||[]).filter(r=>r.slot<slot(course,review));
  const ordinary=rows.filter(r=>!r.review),last=rows.at(-1),lastWeak=rows.findLast(r=>r.weak);
  // Repeated correct attempts in the SAME block do not erase an error there.
  const clean=rows.filter(r=>!r.weak&&(!lastWeak||r.slot>lastWeak.slot));
  const lastClean=clean.at(-1),unresolved=!!lastWeak&&!lastClean;
  const lastError=lastWeak?{course:lastWeak.course,review:lastWeak.review,id:lastWeak.id,result:lastWeak.result,assisted:lastWeak.assisted,hadFreeError:lastWeak.hadFreeError}:null;
  const age=last?Math.max(0,course-last.course):null;
  const distinctBlocks=new Set(clean.map(r=>r.slot)).size,distinctFamilies=new Set(clean.map(r=>r.family)).size,distinctHands=new Set(clean.map(r=>r.hand).filter(Boolean)).size;
  const selected=context.selected||[];const local=selected.some(x=>context.decisionKey(x)===key),localFamily=selected.some(x=>family(x)===family(q));
  const exact=rows.some(r=>r.id===q.id),sameHand=!!hand(q)&&rows.some(r=>r.hand===hand(q)),sameFamily=rows.some(r=>r.family===family(q));
  const obligation=(context.obligations||[]).find(d=>d.decision===key);
  const protectedRecall=unresolved||!!obligation;
  const eligibility=context.eligibility?.(q);const eligible=eligibility===true||eligibility?.eligible===true;
  const evidence={decision:key,attempts:rows.length,ordinaryAttempts:ordinary.length,autonomous:clean.length,distinctBlocks,distinctFamilies,distinctHands,age,lastError,lastAttempt:last||null,exact,sameHand,sameFamily,local,localFamily,unresolved,obligation:obligation||null};
  // Maintenance spacing is a priority policy, NOT the native mastery threshold.
  const gap=distinctBlocks>=3&&distinctFamilies>=2&&distinctHands>=2?5:distinctBlocks>=2?4:3;
  const deferUntil=unresolved?course:obligation?Math.max(course,obligation.dueCourse||course):Math.min(66,(last?.course??course)+gap);
  const out=(score,reason,useful)=>({score,reason,protected:protectedRecall,deferUntil,useful,eligible,evidence});
  if(typeof key!=='string'||!key||!ordinary.length)return out(-100000,'decision_non_enseignee_ou_non_prouvee',false);
  if(!eligible)return out(-100000,'prerequis_ou_eligibilite_non_prouvee',false);
  if(selected.some(x=>x.id===q.id)||local||localFamily)return out(-100000,'doublon_local',false);
  if(unresolved)return out(1000+Math.min(65,age||0)*3+(exact?0:20)+(sameHand?0:15)+(sameFamily?0:5),'erreur_ou_aide_non_remediee',true);
  if(obligation&&(!obligation.dueCourse||obligation.dueCourse<=course))return out(800+Math.min(65,age||0)*2+(exact?0:10),'report_prioritaire',true);
  if(age<gap)return out(-100-(gap-age)*20-(exact?15:0)-(sameHand?10:0),'rappel_trop_recent',false);
  const relevance=context.relevance?.(q);
  const bonus=Number.isFinite(relevance)?Math.max(0,Math.min(20,relevance)):0;
  const score=100+Math.min(65,age)*4-Math.min(60,distinctBlocks*12)-(exact?25:0)-(sameHand?20:0)-(sameFamily?10:0)+bonus;
  return out(score,'entretien_espace',true);
}
// Enumerate protected historical witnesses even if the eligible pool is empty.
function rankPending(history,context){
  const p=context.prepared||prepareHistory(history,context);
  const byId=new Map(context.exercises.map(q=>[q.id,q]));
  const ids=new Set([...p.byDecision.values()].flatMap(rows=>rows.map(r=>r.id)));
  for(const d of context.obligations||[])for(const q of context.exercises)if(context.decisionKey(q)===d.decision)ids.add(q.id);
  const ranked=[...ids].map(id=>rankRecall(byId.get(id),history,{...context,prepared:p})).filter(r=>r.protected);
  for(const d of context.obligations||[])if(!ranked.some(r=>r.evidence.decision===d.decision))ranked.push({score:-100000,reason:'obligation_sans_carte_qualifiee',protected:true,deferUntil:d.dueCourse||context.course||p.completed+1,useful:false,eligible:false,evidence:{decision:d.decision,ordinaryAttempts:0,unresolved:false,obligation:d}});
  return ranked;
}
// Plan only: does not select or persist. Caller provides eligible, semantic recall candidates,
// selected final recall cards and quota; no future eligibility claim.
function planReports(ranked,selected,context){
  const {course,maxRevisions}=context;if(!Number.isInteger(course)||course<1||course>65||![0,1,2,3].includes(maxRevisions))throw Error('M03: contexte report invalide');
  if(selected.length>maxRevisions)throw Error('M03: quota dépassé');
  const done=new Set(selected.map(r=>r.evidence.decision));if(done.size!==selected.length||selected.some(r=>!r.useful||!r.eligible))throw Error('M03: sélection rappel invalide');
  const map=new Map();
  for(const r of ranked){const k=r.evidence.decision;if(!r.protected||done.has(k)||!k)continue;const old=map.get(k);if(!old||r.score>old.score)map.set(k,r);}
  return [...map.values()].sort((a,b)=>b.score-a.score||cmp(a.evidence.decision,b.evidence.decision)).map(r=>{
    const due=Math.max(course,r.deferUntil||course),after=nextReview(due),taught=r.evidence.ordinaryAttempts>0,dest=taught&&due<=65?{kind:'revision_generale',number:after/5,after,conditional:true}:null;
    return {decision:r.evidence.decision,originCourse:r.evidence.obligation?.originCourse??r.evidence.lastError?.course??course,dueCourse:due,reason:r.evidence.unresolved?'erreur_ou_aide_non_remediee':'obligation_reportee',candidateId:r.evidence.lastError?.id||r.evidence.lastAttempt?.id||null,disposition:!taught?'bloque_decision_non_enseignee':dest?'a_reexaminer':'bloque_fin_parcours',nextOrdinary:taught&&course<65?Math.max(course+1,due)<=65?Math.max(course+1,due):null:null,destination:dest,notGuaranteed:true};
  });
}
// Exact four-card equivalence reviewed on effective VP1, not a global suit normalization.
const supportIds=new Set(['SEF-EDITORIAL-S2-V2-08','SEF-020-1','SEF-Q26-M1-010','SEF-Q400-A-035']);
function vp1DecisionKey(q,nativeKey){return supportIds.has(q.id)?'M03:mineur.soutien.simple.irregulier.sans-majeure':nativeKey(q);}
return Object.freeze({prepareHistory,rankRecall,rankPending,planReports,vp1DecisionKey});
});

/* QPJB VP2/M04 — lecture seule, sans accès au catalogue, au temps ou au profil.
 * CommonJS (tests) / global QPJBVP2M04 (intégration par M01).
 * Le quota est un plafond; l'éligibilité, les objectifs et I05 restent natifs. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.QPJBVP2M04=api;
})(typeof globalThis==='object'?globalThis:this,function(){
  'use strict';
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const validLevel=n=>Number.isInteger(n)&&n>=1&&n<=5;
  const validResult=a=>a&&['correct','wrong','skipped'].includes(a.result);
  const weak=a=>validResult(a)&&(a.result!=='correct'||a.assisted===true||a.hadFreeError===true);
  // Un ancien enregistrement sans preuve explicite n'est pas une réussite autonome.
  const clean=a=>validResult(a)&&a.result==='correct'&&a.assisted===false&&a.hadFreeError===false;
  function block(rows,kind,session,duplicate=false){
    const answers=Array.isArray(rows)?rows:[];
    const ids=new Map();let malformed=duplicate||answers.length!==10;
    for(const a of answers){
      if(!validResult(a)||typeof a.id!=='string'||!a.id){malformed=true;continue;}
      if(ids.has(a.id)){malformed=true;continue;}
      ids.set(a.id,a);
    }
    const unique=[...ids.values()];
    const independent=unique.filter(clean).length,weakCount=unique.filter(weak).length;
    const unknown=Math.max(0,10-independent-weakCount);
    return {kind,session,complete:!malformed&&unknown===0,independent,weak:weakCount,unknown,
      weakIds:unique.filter(weak).map(a=>a.id),families:unique.filter(clean).map(a=>a.family).filter(f=>typeof f==='string'&&f),
      levels:unique.map(a=>a.difficulty).filter(validLevel)};
  }
  function collect(rows,key,filter){
    const map=new Map(),duplicates=new Set();
    if(Array.isArray(rows))for(const r of rows){
      if(!r||!filter(r))continue;
      if(map.has(r[key]))duplicates.add(r[key]);
      else map.set(r[key],r);
    }
    return {map,duplicates};
  }
  function policy(history,context={}){
    const state=history?.course??history;
    if(!state||!Number.isInteger(state.completed)||state.completed<0||state.completed>65)throw new TypeError('M04: completed invalide');
    const completed=state.completed;
    // history may be a course state or the V17 envelope; explicit context wins.
    const reviews=context.reviewHistory??history?.reviews;
    const courses=collect(state.journal,'session',r=>r.mode==='parcours'&&Number.isInteger(r.session)&&r.session>=1&&r.session<=completed);
    const rs=collect(reviews,'after',r=>Number.isInteger(r.after)&&r.after>=5&&r.after<=completed&&r.after%5===0);
    const ordered=[],ordinary=[];
    for(let i=1;i<=completed;i++){
      const c=block(courses.map.get(i)?.answers,'course',i,courses.duplicates.has(i));
      ordered.push(c);ordinary.push(c);
      if(i%5===0)ordered.push(block(rs.map.get(i)?.answers,'review',i,rs.duplicates.has(i)));
    }
    const last=ordinary.at(-1),latest=ordered.at(-1),recent=ordered.slice(-2),last3=ordinary.slice(-3);
    const historicalWeak=ordered.reduce((n,b)=>n+b.weak,0);
    const completeHistory=ordered.every(b=>b.complete);
    const recentEvidenceComplete=ordered.filter(b=>b.session>=Math.max(1,completed-2)).every(b=>b.complete);
    // Les entrées anciennes sont une preuve faible datée, pas une preuve de réussite.
    // Ne jamais les additionner à un bloc déjà renseigné (consolidation vs parcours).
    const legacyWeakIds=[];
    if(!recentEvidenceComplete&&!state.active){
      const knownIds=new Set(recent.flatMap(b=>b.weakIds));
      for(const [id,r] of Object.entries(state.entries||{})){
        if(weak(r)&&Number.isInteger(r.lastSession)&&r.lastSession>=Math.max(0,completed-1)&&r.lastSession<=completed&&!knownIds.has(id))legacyWeakIds.push(id);
      }
    }
    const recentWeak=recent.reduce((n,b)=>n+b.weak,0);
    const observedRecentWeak=recentWeak+legacyWeakIds.length;
    const reviewWeak=latest?.kind==='review'&&latest.weak>0;
    // Une erreur isolée en cours n'est pas une difficulté persistante.
    // Une erreur en R est un signal spécifique de réactivation d'un acquis.
    const needsRecallCapacity=observedRecentWeak>=2||reviewWeak;
    const maxRevisions=needsRecallCapacity?3:2;
    const reasons=[needsRecallCapacity?'difficultes_recentes_observees':'plafond_standard'];
    const severe=Math.max(latest?.weak??0,last?.weak??0)>=5||legacyWeakIds.length>=5;
    const struggle=severe||Math.max(latest?.weak??0,last?.weak??0)>=3||recent.length===2&&recent.every(b=>b.weak>=2)||legacyWeakIds.length>=3;
    const distinctFamilies=new Set(last3.flatMap(b=>b.families)).size;
    const sustained=last3.length===3&&last3.every(b=>b.complete&&b.independent>=8)&&(last?.independent??0)>=9&&distinctFamilies>=2;
    // La préférence n'est jamais un crédit de maîtrise ou une autorisation de calendrier.
    let automatic=severe?-2:struggle?-1:sustained&&recentEvidenceComplete&&!needsRecallCapacity?1:0;
    if(!completeHistory)reasons.push('historique_incomplet');
    if(reviewWeak)reasons.push('erreur_revision_recente');
    if(severe)reasons.push('difficulte_forte');else if(struggle)reasons.push('difficulte_repetee');else if(automatic>0)reasons.push('succes_autonomes_repetes');
    const votes=new Map();
    for(const f of Array.isArray(state.difficultyFeedback)?state.difficultyFeedback:[]){
      if(f&&Number.isInteger(f.session)&&f.session>=1&&f.session<=completed&&['increase','same','decrease'].includes(f.choice))votes.set(f.session,f.choice);
    }
    let requested=0;
    for(const [,v] of [...votes].sort((a,b)=>a[0]-b[0]))requested=clamp(requested+(v==='increase'?1:v==='decrease'?-1:0),-4,4);
    // Même cumul de votes que V37, avec préférence effective bornée. Le choix
    // 'same' conserve le réglage. Aucune hausse ne prime sur un signal fragile.
    let effective=clamp(automatic+requested,-2,2);
    const independent=last?.independent??0;
    const positiveCeiling=(!recentEvidenceComplete||reviewWeak||struggle||!last?.complete||independent<8)?0:independent<10?1:2;
    if(effective>positiveCeiling)effective=positiveCeiling;
    if(struggle)effective=Math.min(effective,automatic);
    if(requested!==0)reasons.push(requested>0?'demande_hausse':'demande_baisse');
    if(requested>0&&effective<Math.min(2,automatic+requested))reasons.push('hausse_limitee_par_preuves');
    const active=!!state.active||!!history?.reviewActive||context.active===true;
    const protectedCourse=completed<3;
    const apply=!active&&!protectedCourse&&completed<65&&context.review!==true;
    if(!apply){effective=0;reasons.push(active?'seance_active':protectedCourse?'S1_S3_protegees':completed>=65?'parcours_termine':'revision_generale');}
    const sorted=(last?.levels??[]).slice().sort((a,b)=>a-b);
    const reference=validLevel(context.nativeTarget)?context.nativeTarget:sorted.length?sorted[Math.floor((sorted.length-1)/2)]:1;
    return {maxRevisions,targetDifficulty:clamp(reference+effective,1,5),reason:reasons.join(';'),
      apply,requested,effective,automatic,independent,lookahead:0,referenceDifficulty:reference,
      evidence:{completed,completeHistory,recentEvidenceComplete,historicalWeak,recentWeak,legacyWeakIds,reviewWeak,distinctFamilies,
        recent:recent.map(({kind,session,complete,independent,weak,unknown})=>({kind,session,complete,independent,weak,unknown})),
        lastThree:last3.map(({session,complete,independent,weak})=>({session,complete,independent,weak}))}};
  }
  // Appeler APRÈS filtre natif (jamais une règle d'éligibilité), à l'intérieur
  // d'une strate comparable; un rappel protégé ou une notion localement fragile
  // ne reçoit aucun bonus de hausse. Aucun quota ni classement n'est appliqué ici.
  function targetFor(decision,nativeTarget,{recall=false,fragile=false}={}){
    if(!validLevel(nativeTarget))throw new TypeError('M04: cible native invalide');
    if(!decision||!Number.isInteger(decision.effective)||Math.abs(decision.effective)>2)throw new TypeError('M04: décision invalide');
    const offset=decision.apply?(recall||fragile?Math.min(0,decision.effective):decision.effective):0;
    return clamp(nativeTarget+offset,1,5);
  }
  function difficultyScore(question,decision,nativeTarget,flags={}){
    if(!validLevel(question?.difficulty))throw new TypeError('M04: difficulté carte invalide');
    const target=targetFor(decision,nativeTarget,flags);
    // Coefficients VP1, appliqués au seul terme de proximité de niveau.
    const weight=decision.apply&&decision.effective!==0&&!flags.recall&&!flags.fragile?110:48;
    return -weight*Math.abs(question.difficulty-target);
  }
  return Object.freeze({policy,targetFor,difficultyScore});
});


(function(){
 const registry={"base_sha256":"8d52f9d8d48bd978575bb09012038e091de5e9baefafaa26cafcd83ad7cc6523","source":"VP1 préparé via scripts 1..26, QPJBEditorialS1.prepare puis QPJBRevisionsV17.prepare","pairs":[{"target":"SEF-Q400-A-081","prior":"SEF-V4-001-1","verdict":"revision","rule":"fit_simple_refus","reason":"12 H, cinq Cœurs, même distribution 5-3-3-2, même décision de passer sur soutien simple ; mêmes propositions. | Revue VP1 réutilisée; carte effective contrôlée.","pair":0},{"target":"SEF-Q685-A-140","prior":"SEF-Q400-A-099","verdict":"revision","rule":"fit_2sa_refus","reason":"Même refus de l’invitation à 3♥ avec une ouverture minimale peu offensive; aucun changement de branche.","pair":1},{"target":"SEF-Q685-A-140","prior":"SEF-V486-007","verdict":"revision","rule":"fit_2sa_refus","reason":"Même refus de l’invitation à 3♥ avec une ouverture minimale peu offensive; aucun changement de branche.","pair":2},{"target":"SEF-Q685-A-143","prior":"SEF-V486-008","verdict":"revision","rule":"fit_2sa_acceptation","reason":"Même acceptation de l’invitation fittée; six atouts/17 H renforcent une décision déjà prise avec 15 H et une courte.","pair":3},{"target":"SEF-V4-003-3","prior":"SEF-Q685-A-151","verdict":"revision","rule":"fit_simple_refus","reason":"Même minimum, 12 H et cinq Cœurs, même Passe sur soutien simple; doubleton déplacé.","pair":4},{"target":"SEF-V4-003-3","prior":"SEF-V4-001-1","verdict":"revision","rule":"fit_simple_refus","reason":"Même minimum, 12 H et cinq Cœurs, même Passe sur soutien simple; doubleton déplacé.","pair":5},{"target":"SEF-Q685-C-133","prior":"SEF-Q685-C-132","verdict":"revision","rule":"competitif_2sa","reason":"Même trois atouts et zone 11–15 HLD après intervention; la borne haute reste dans une zone déjà enseignée, pas de nouveau choix.","pair":6},{"target":"SEF-Q685-C-140","prior":"SEF-Q400-C-089","verdict":"revision","rule":"competitif_2sa","reason":"Même trois atouts et zone 11–15 HLD après intervention; la borne haute reste dans une zone déjà enseignée, pas de nouveau choix.","pair":7},{"target":"SEF-Q685-C-145","prior":"SEF-Q685-C-144","verdict":"revision","rule":"surcontre_positif","reason":"Même Surcontre positif ≥10 H; deux ou trois atouts ne permettent pas le Truscott à quatre atouts dans les choix.","pair":8},{"target":"SEF-Q685-C-156","prior":"V1-M3-006","verdict":"revision","rule":"partielle_naturelle","reason":"Même six Cœurs faibles, 2♥ naturel non forcing; aucun changement de traitement.","pair":9},{"target":"SEF-V3-074-2","prior":"SEF-V3-075-2","verdict":"revision","rule":"soutien_competitif_simple","reason":"Même trois atouts et zone 6–10 HLD, soutien simple après intervention; variation des points D/L à l’intérieur de la zone.","pair":10},{"target":"SEF-V3-080-1","prior":"SEF-Q400-C-050","verdict":"revision","rule":"soutien_competitif_simple","reason":"Même trois atouts et zone 6–10 HLD, soutien simple après intervention; variation des points D/L à l’intérieur de la zone.","pair":11},{"target":"SEF-V3-081-3","prior":"SEF-Q685-C-132","verdict":"revision","rule":"competitif_2sa","reason":"Trois atouts, 11–15 HLD, même 2SA fitté; la courte ne constitue pas un arrêt et ce soutien ne le promet pas.","pair":12},{"target":"SEF-V3-081-3","prior":"SEF-Q685-C-133","verdict":"revision","rule":"competitif_2sa","reason":"Trois atouts, 11–15 HLD, même 2SA fitté; la courte ne constitue pas un arrêt et ce soutien ne le promet pas.","pair":13},{"target":"SEF-Q400-C-068","prior":"SEF-V3-094-1","verdict":"revision","rule":"barrage_ouverture_constructive","reason":"Six Cœurs, force d’ouverture 13 HL ou davantage; 1♥ et non deux faible; le seuil est déjà illustré, même décision.","pair":14},{"target":"SEF-Q400-C-069","prior":"SEF-Q685-C-163","verdict":"revision","rule":"deux_faible","reason":"Six cartes majeures de qualité, 6–10 H et pas de majeure annexe quatrième; même deux faible.","pair":15},{"target":"SEF-Q685-C-095","prior":"SEF-V3-091-1","verdict":"revision","rule":"deux_faible","reason":"Six cartes majeures de qualité, 6–10 H et pas de majeure annexe quatrième; même deux faible.","pair":16},{"target":"SEF-Q685-C-097","prior":"SEF-Q26-M5-005","verdict":"revision","rule":"barrage_interdit_majeure_annexe","reason":"Quatre Piques annexes interdisent déjà le deux faible Cœur; mauvaise qualité et vulnérabilité défavorable renforcent le même Passe, sans nouvelle décision nécessaire.","pair":17},{"target":"SEF-Q685-C-099","prior":"V2-M5-016","verdict":"revision","rule":"barrage_trois","reason":"Sept Piques, 6 H, vulnérabilité favorable : même barrage 3♠.","pair":18},{"target":"SEF-Q685-C-163","prior":"V2-M5-015","verdict":"revision","rule":"deux_faible","reason":"Six Piques, 6 H dans la longue, même 2♠ faible; distribution annexe déplacée.","pair":19},{"target":"SEF-Q685-C-164","prior":"SEF-V3-094-1","verdict":"revision","rule":"barrage_ouverture_constructive","reason":"Six Cœurs et force supérieure au deux faible : même 1♥ constructif.","pair":20},{"target":"SEF-V3-091-2","prior":"SEF-Q685-C-095","verdict":"revision","rule":"deux_faible","reason":"Même six cartes et zone 6–10 H; extrémités de la zone ne changent pas le traitement, variation de main.","pair":21},{"target":"SEF-V3-095-1","prior":"SEF-Q685-C-163","verdict":"revision","rule":"deux_faible","reason":"Même six cartes et zone 6–10 H; extrémités de la zone ne changent pas le traitement, variation de main.","pair":22},{"target":"SEF-V44-046","prior":"SEF-Q400-C-072","verdict":"revision","rule":"barrage_trois","reason":"Sept Trèfles et vulnérabilité favorable, même barrage naturel de 3♣; qualité/force dans la zone.","pair":23},{"target":"SEF-Q400-D-086","prior":"SEF-Q400-D-085","verdict":"contrast","rule":"rkcb_nombre","reason":"Nombre réel de clés différent dans un même code ambigu (0/3 ou 1/4) : calcul distinct, pas simple changement d’honneurs. À créditer uniquement si le nombre cible n’a jamais été exercé.","pair":24},{"target":"SEF-Q400-D-086","prior":"SEF-Q685-D-098","verdict":"contrast","rule":"rkcb_nombre","reason":"Nombre réel de clés différent dans un même code ambigu (0/3 ou 1/4) : calcul distinct, pas simple changement d’honneurs. À créditer uniquement si le nombre cible n’a jamais été exercé.","pair":25},{"target":"SEF-Q400-D-086","prior":"SEF-V45-050","verdict":"contrast","rule":"rkcb_nombre","reason":"Nombre réel de clés différent dans un même code ambigu (0/3 ou 1/4) : calcul distinct, pas simple changement d’honneurs. À créditer uniquement si le nombre cible n’a jamais été exercé.","pair":26},{"target":"SEF-Q400-D-086","prior":"SEF-V45-054","verdict":"revision","rule":"rkcb_nombre","reason":"Trois clés dans les deux mains, 5♣; substitution Roi d’atout/As dans la même règle de comptage déjà illustrée.","pair":27},{"target":"SEF-Q400-D-087","prior":"SEF-V45-052","verdict":"revision","rule":"rkcb_deux_sans_dame","reason":"Deux clés et pas de Dame d’atout dans les deux mains; 5♥, permutation de l’atout et composition du compte sans nouveau code.","pair":28},{"target":"SEF-Q400-D-089","prior":"SEF-Q400-D-088","verdict":"contrast","rule":"rkcb_nombre","reason":"Nombre réel de clés différent dans un même code ambigu (0/3 ou 1/4) : calcul distinct, pas simple changement d’honneurs. À créditer uniquement si le nombre cible n’a jamais été exercé.","pair":29},{"target":"SEF-Q400-D-097","prior":"SEF-L32-004","verdict":"revision","rule":"quantitatif_max","reason":"17 H, maximum de 1SA, acceptation du 4SA quantitatif à 6SA; pas un Blackwood dans les deux cas.","pair":30},{"target":"SEF-Q685-D-100","prior":"SEF-PN26-M1-036","verdict":"contrast","rule":"rkcb_nombre","reason":"Nombre réel de clés différent dans un même code ambigu (0/3 ou 1/4) : calcul distinct, pas simple changement d’honneurs. À créditer uniquement si le nombre cible n’a jamais été exercé.","pair":31},{"target":"SEF-Q685-D-100","prior":"SEF-Q400-D-088","verdict":"revision","rule":"rkcb_une","reason":"Une clé effective dans les deux mains, 5♦, même règle quatre As + Roi d’atout; les Rois annexes ne comptent pas.","pair":32},{"target":"SEF-Q685-D-100","prior":"SEF-V45-055","verdict":"revision","rule":"rkcb_une","reason":"Une clé effective dans les deux mains, 5♦, même règle quatre As + Roi d’atout; les Rois annexes ne comptent pas.","pair":33},{"target":"SEF-Q685-D-101","prior":"SEF-PN26-M1-036","verdict":"revision","rule":"rkcb_quatre","reason":"Quatre clés dans les deux mains, même 5♦ et même atout Cœur; même liste d’honneurs clés.","pair":34},{"target":"SEF-Q685-D-109","prior":"SEF-V483-002","verdict":"contrast","rule":"controle_source","reason":"Contrôle économique au même palier, mais source réellement différente (As/Roi/singleton/chicane) ou tour de contrôle différent; le mécanisme de contrôle par coupe ou honneur est la facette, à créditer seulement s’il est inédit.","pair":35},{"target":"SEF-Q685-D-109","prior":"SEF-V483-003","verdict":"contrast","rule":"controle_source","reason":"Contrôle économique au même palier, mais source réellement différente (As/Roi/singleton/chicane) ou tour de contrôle différent; le mécanisme de contrôle par coupe ou honneur est la facette, à créditer seulement s’il est inédit.","pair":36},{"target":"SEF-Q685-D-111","prior":"SEF-V483-005","verdict":"contrast","rule":"controle_source","reason":"Contrôle économique au même palier, mais source réellement différente (As/Roi/singleton/chicane) ou tour de contrôle différent; le mécanisme de contrôle par coupe ou honneur est la facette, à créditer seulement s’il est inédit.","pair":37},{"target":"SEF-Q685-D-111","prior":"SEF-V483-006","verdict":"revision","rule":"controle_roi","reason":"Même Roi de Cœur, pas de contrôle Carreau; saut de 4♦ vers 4♥ déjà travaillé; longueur Carreau sans effet.","pair":38},{"target":"SEF-Q685-D-111","prior":"SEF-V483-007","verdict":"contrast","rule":"controle_source","reason":"Contrôle économique au même palier, mais source réellement différente (As/Roi/singleton/chicane) ou tour de contrôle différent; le mécanisme de contrôle par coupe ou honneur est la facette, à créditer seulement s’il est inédit.","pair":39},{"target":"SEF-Q685-D-118","prior":"SEF-Q26-M6-009","verdict":"revision","rule":"splinter_courte","reason":"11 H, quatre Piques et singleton Carreau, même Splinter 4♦ et mêmes propositions. | Revue VP1 réutilisée; carte effective contrôlée.","pair":40},{"target":"SEF-V45-050","prior":"SEF-V45-054","verdict":"contrast","rule":"rkcb_nombre","reason":"Nombre réel de clés différent dans un même code ambigu (0/3 ou 1/4) : calcul distinct, pas simple changement d’honneurs. À créditer uniquement si le nombre cible n’a jamais été exercé.","pair":41},{"target":"SEF-V45-051","prior":"SEF-PN26-M1-036","verdict":"contrast","rule":"rkcb_nombre","reason":"Nombre réel de clés différent dans un même code ambigu (0/3 ou 1/4) : calcul distinct, pas simple changement d’honneurs. À créditer uniquement si le nombre cible n’a jamais été exercé.","pair":42},{"target":"SEF-V45-051","prior":"SEF-Q685-D-100","verdict":"revision","rule":"rkcb_une","reason":"Une seule clé, réponse 5♦; la formule compte As et Roi d’atout, pas les Rois annexes.","pair":43},{"target":"SEF-V45-051","prior":"SEF-V45-055","verdict":"revision","rule":"rkcb_une","reason":"Une seule clé, réponse 5♦; la formule compte As et Roi d’atout, pas les Rois annexes.","pair":44},{"target":"SEF-V45-054","prior":"SEF-Q400-D-085","verdict":"contrast","rule":"rkcb_nombre","reason":"Nombre réel de clés différent dans un même code ambigu (0/3 ou 1/4) : calcul distinct, pas simple changement d’honneurs. À créditer uniquement si le nombre cible n’a jamais été exercé.","pair":45},{"target":"SEF-V45-054","prior":"SEF-V45-050","verdict":"contrast","rule":"rkcb_nombre","reason":"Nombre réel de clés différent dans un même code ambigu (0/3 ou 1/4) : calcul distinct, pas simple changement d’honneurs. À créditer uniquement si le nombre cible n’a jamais été exercé.","pair":46},{"target":"SEF-V45-055","prior":"SEF-PN26-M1-036","verdict":"contrast","rule":"rkcb_nombre","reason":"Nombre réel de clés différent dans un même code ambigu (0/3 ou 1/4) : calcul distinct, pas simple changement d’honneurs. À créditer uniquement si le nombre cible n’a jamais été exercé.","pair":47},{"target":"SEF-V483-002","prior":"SEF-V483-001","verdict":"contrast","rule":"controle_source","reason":"Le Roi de Carreau de deuxième tour remplace l’As de Carreau de premier tour, avec As de Cœur également disponible. Cette opposition apprend l’égalité de traitement des contrôles et la priorité du contrôle économique. | Revue VP1 réutilisée; carte effective contrôlée.","pair":48},{"target":"SEF-V483-002","prior":"SEF-V483-003","verdict":"contrast","rule":"controle_source","reason":"Contrôle économique au même palier, mais source réellement différente (As/Roi/singleton/chicane) ou tour de contrôle différent; le mécanisme de contrôle par coupe ou honneur est la facette, à créditer seulement s’il est inédit.","pair":49},{"target":"SEF-V483-003","prior":"SEF-Q685-D-106","verdict":"contrast","rule":"controle_source","reason":"Contrôle économique au même palier, mais source réellement différente (As/Roi/singleton/chicane) ou tour de contrôle différent; le mécanisme de contrôle par coupe ou honneur est la facette, à créditer seulement s’il est inédit.","pair":50},{"target":"SEF-V483-003","prior":"SEF-V483-001","verdict":"contrast","rule":"controle_source","reason":"Contrôle économique au même palier, mais source réellement différente (As/Roi/singleton/chicane) ou tour de contrôle différent; le mécanisme de contrôle par coupe ou honneur est la facette, à créditer seulement s’il est inédit.","pair":51},{"target":"SEF-V483-003","prior":"SEF-V483-002","verdict":"contrast","rule":"controle_source","reason":"Contrôle économique au même palier, mais source réellement différente (As/Roi/singleton/chicane) ou tour de contrôle différent; le mécanisme de contrôle par coupe ou honneur est la facette, à créditer seulement s’il est inédit.","pair":52},{"target":"SEF-V483-004","prior":"SEF-Q685-D-106","verdict":"contrast","rule":"controle_source","reason":"Contrôle économique au même palier, mais source réellement différente (As/Roi/singleton/chicane) ou tour de contrôle différent; le mécanisme de contrôle par coupe ou honneur est la facette, à créditer seulement s’il est inédit.","pair":53},{"target":"SEF-V483-004","prior":"SEF-V483-001","verdict":"contrast","rule":"controle_source","reason":"Contrôle économique au même palier, mais source réellement différente (As/Roi/singleton/chicane) ou tour de contrôle différent; le mécanisme de contrôle par coupe ou honneur est la facette, à créditer seulement s’il est inédit.","pair":54},{"target":"SEF-V483-004","prior":"SEF-V483-002","verdict":"contrast","rule":"controle_source","reason":"Contrôle économique au même palier, mais source réellement différente (As/Roi/singleton/chicane) ou tour de contrôle différent; le mécanisme de contrôle par coupe ou honneur est la facette, à créditer seulement s’il est inédit.","pair":55},{"target":"SEF-V483-004","prior":"SEF-V483-003","verdict":"contrast","rule":"controle_source","reason":"Contrôle économique au même palier, mais source réellement différente (As/Roi/singleton/chicane) ou tour de contrôle différent; le mécanisme de contrôle par coupe ou honneur est la facette, à créditer seulement s’il est inédit.","pair":56},{"target":"SEF-V483-006","prior":"SEF-V483-005","verdict":"contrast","rule":"controle_source","reason":"Le Roi de Cœur remplace l’As de Cœur en contrôle de deuxième tour, et les Carreaux restent sans contrôle. Contraste pertinent premier/deuxième tour dans la même séquence. | Revue VP1 réutilisée; carte effective contrôlée.","pair":57},{"target":"SEF-V483-007","prior":"SEF-V483-005","verdict":"contrast","rule":"controle_source","reason":"Contrôle économique au même palier, mais source réellement différente (As/Roi/singleton/chicane) ou tour de contrôle différent; le mécanisme de contrôle par coupe ou honneur est la facette, à créditer seulement s’il est inédit.","pair":58},{"target":"SEF-V483-007","prior":"SEF-V483-006","verdict":"contrast","rule":"controle_source","reason":"Contrôle économique au même palier, mais source réellement différente (As/Roi/singleton/chicane) ou tour de contrôle différent; le mécanisme de contrôle par coupe ou honneur est la facette, à créditer seulement s’il est inédit.","pair":59},{"target":"SEF-Q400-C-037","prior":"SEF-V3-068-4","verdict":"revision","rule":"contre_reponse_saut","reason":"Quatre Piques et 8–10 H sur contre d’appel; même saut 2♠, la mineure cinquième ne modifie pas cette priorité.","pair":60},{"target":"SEF-Q400-C-040","prior":"SEF-Q685-C-042","verdict":"revision","rule":"contre_reponse_min","reason":"Réponse obligatoire naturelle au plus bas palier, force insuffisante pour un saut; longueur et force varient sans changer la décision.","pair":61},{"target":"SEF-Q685-C-160","prior":"SEF-V3-057-1","verdict":"revision","rule":"contre_reponse_min","reason":"Réponse obligatoire naturelle au plus bas palier, force insuffisante pour un saut; longueur et force varient sans changer la décision.","pair":62},{"target":"SEF-V3-060-2","prior":"SEF-Q685-C-080","verdict":"revision","rule":"contre_reponse_min","reason":"Réponse obligatoire naturelle au plus bas palier, force insuffisante pour un saut; longueur et force varient sans changer la décision.","pair":63},{"target":"SEF-Q400-B-100","prior":"SEF-Q685-B-146","verdict":"revision","rule":"drury_init","reason":"Même Drury après Passe pour interroger l’ouverture en troisième avec soutien constructif; la zone HLD reste admissible avec trois ou quatre atouts.","pair":64},{"target":"SEF-Q400-B-100","prior":"SEF-V4-098-1","verdict":"revision","rule":"drury_init","reason":"Même Drury après Passe pour interroger l’ouverture en troisième avec soutien constructif; la zone HLD reste admissible avec trois ou quatre atouts.","pair":65},{"target":"SEF-Q685-B-159","prior":"SEF-Q400-B-086","verdict":"revision","rule":"drury_trois","reason":"Même 2♥ sur 2♦ d’attente, trois atouts dans l’accord QPJB; 3♥ en montrerait quatre.","pair":66},{"target":"SEF-V4-100-3","prior":"SEF-Q685-B-150","verdict":"revision","rule":"drury_sans_fit","reason":"Même 1SA économique après Passe sans fit ni longueur suffisante pour une réponse au palier de deux; non-forcing.","pair":67},{"target":"SEF-Q685-D-001","prior":"SEF-V45-022","verdict":"revision","rule":"quatrieme_repetition_faible","reason":"Six Cœurs faibles, répétition NF plutôt que quatrième couleur forcing; mêmes besoins de force.","pair":68},{"target":"SEF-V486-026","prior":"SEF-Q400-D-018","verdict":"revision","rule":"quatrieme_3sa","reason":"Même 3SA sans fit avec arrêt confirmé après quatrième couleur; 12 vs 13 H ne change pas la décision dans ces choix. Réserve éditoriale sur minimum cumulé à 24 H, déjà explicitée dans la carte.","pair":69},{"target":"SEF-Q685-D-018","prior":"SEF-V45-005","verdict":"contrast","rule":"relais_chicane","reason":"0 H et chicane Carreau avec cinq Cœurs : le relais artificiel ne promet ni point ni carte à Carreau, même quand une réponse naturelle à Cœur paraît tentante. Contraste extrême explicite, non une simple variation de H.","pair":70},{"target":"SEF-Q685-D-019","prior":"SEF-Q400-D-026","verdict":"contrast","rule":"relais_tres_fort","reason":"18 H avec ambitions de chelem et des alternatives naturelles/SA : le relais reste obligatoire même à cette force, avant toute description. Facette du relais avec main de chelem, non simple variation dans une même zone.","pair":71},{"target":"SEF-Q685-D-019","prior":"SEF-V45-005","verdict":"contrast","rule":"relais_tres_fort","reason":"18 H avec ambitions de chelem et des alternatives naturelles/SA : le relais reste obligatoire même à cette force, avant toute description. Facette du relais avec main de chelem, non simple variation dans une même zone.","pair":72},{"target":"SEF-Q685-D-019","prior":"SEF-V45-006","verdict":"contrast","rule":"relais_tres_fort","reason":"18 H avec ambitions de chelem et des alternatives naturelles/SA : le relais reste obligatoire même à cette force, avant toute description. Facette du relais avec main de chelem, non simple variation dans une même zone.","pair":73},{"target":"SEF-Q685-D-162","prior":"SEF-Q400-D-032","verdict":"revision","rule":"fort_2d_sa","reason":"24–26 H réguliers après 2♦ forcing de manche et réponse négative, même redemande 2SA; manche obligatoire.","pair":74},{"target":"SEF-V45-003","prior":"SEF-Q400-D-025","verdict":"revision","rule":"fort_2c_unicolore","reason":"Même unicolore majeur fort sixième, 2♣ fort indéterminé puis majeure; transposition naturelle sans nouvelle convention.","pair":75},{"target":"SEF-V45-003","prior":"SEF-V45-004","verdict":"revision","rule":"fort_2c_unicolore","reason":"Même unicolore majeur fort sixième, 2♣ fort indéterminé puis majeure; transposition naturelle sans nouvelle convention.","pair":76},{"target":"SEF-V45-006","prior":"SEF-V45-005","verdict":"revision","rule":"relais_obligatoire","reason":"2♦ obligatoire sans condition de force ni de longueur, même 2♣ fort indéterminé; 12 H ne crée pas une branche de réponse nouvelle.","pair":77},{"target":"SEF-V45-007","prior":"SEF-Q685-D-161","verdict":"revision","rule":"fort_2c_sa","reason":"22 ou 23 H réguliers : même redemande 2SA après 2♣–2♦.","pair":78},{"target":"V1-M5-003","prior":"SEF-Q400-D-032","verdict":"revision","rule":"fort_2d_sa","reason":"24 ou 26 H réguliers : même redemande 2SA après 2♦–2♥, forcing de manche.","pair":79},{"target":"V2-M6-013","prior":"SEF-Q685-D-156","verdict":"revision","rule":"fort_2c_ouverture_sa","reason":"22–23 H réguliers, même 2♣ fort indéterminé puis 2SA; pas ouverture de 2SA.","pair":80},{"target":"V2-M6-013","prior":"SEF-V45-001","verdict":"revision","rule":"fort_2c_ouverture_sa","reason":"22–23 H réguliers, même 2♣ fort indéterminé puis 2SA; pas ouverture de 2SA.","pair":81},{"target":"SEF-L27-002","prior":"V2-M4-019","verdict":"revision","rule":"intervention_max","reason":"17 et 18 HL appartiennent à la même plage d’intervention naturelle 1♠, déjà explicitement limitée à 18 HL; même alternative contre.","pair":82},{"target":"SEF-Q400-C-001","prior":"SEF-V3-027-2","verdict":"revision","rule":"intervention_naturelle","reason":"Cinq Cœurs et force utile, 1♥ naturel plutôt que contre; variation de force et de répartition.","pair":83},{"target":"SEF-Q400-C-006","prior":"SEF-V3-051-3","verdict":"contrast","rule":"intervention_longueur_seule","reason":"La longueur passe de quatre à cinq Piques (longueur formellement suffisante) mais 3 H et aucun honneur dans la longue : c’est la force/qualité qui interdit 1♠. Branche plus discriminante que quatre petits Piques.","pair":84},{"target":"SEF-Q400-C-028","prior":"SEF-V3-050-1","verdict":"revision","rule":"contre_appel","reason":"Singleton adverse et trois couleurs libres quatrièmes, 12–14 H; même Contre d’appel.","pair":85},{"target":"SEF-Q685-C-007","prior":"SEF-Q400-C-012","verdict":"revision","rule":"intervention_sur_barrage","reason":"Cinq ou six beaux Piques et force suffisante sur 2♥ faible, même 2♠ naturel sans saut.","pair":86},{"target":"SEF-Q685-C-028","prior":"V2-M4-014","verdict":"revision","rule":"contre_appel","reason":"Courte adverse et deux majeures quatrièmes, même contre d’appel; le singleton n’est pas obligatoire.","pair":87},{"target":"SEF-Q685-C-076","prior":"SEF-Q685-C-006","verdict":"revision","rule":"passe_sur_barrage","reason":"Après revue de la main entière et des choix : 6/7 H, aucune couleur libre cinquième, 2♠ faible en vulnérabilité défavorable. 3♥ et 2SA sont présents dans les deux choix et inadmissibles dans les deux mains. L’accent du commentaire diffère (force SA contre longueur Cœur), sans véritable branche de décision ni confrontation à un seuil. Rappel conservateur, pas de crédit nouveau.","pair":88},{"target":"SEF-V3-027-2","prior":"SEF-V3-028-1","verdict":"revision","rule":"intervention_naturelle","reason":"Même cinq Cœurs et force dans la plage naturelle, 1♥; l’arrêt éventuel ne suffit pas à 1SA sans 16 HL.","pair":89},{"target":"SEF-V3-028-1","prior":"SEF-V3-027-2","verdict":"revision","rule":"intervention_naturelle","reason":"Même cinq Cœurs et force dans la plage naturelle, 1♥; l’arrêt éventuel ne suffit pas à 1SA sans 16 HL.","pair":90},{"target":"SEF-V3-047-4","prior":"SEF-Q400-C-026","verdict":"revision","rule":"contre_appel","reason":"Courte dans la couleur adverse, soutien des autres couleurs et force d’ouverture; même contre d’appel.","pair":91},{"target":"SEF-V3-049-2","prior":"SEF-Q685-C-029","verdict":"revision","rule":"contre_appel","reason":"Courte dans la couleur adverse, soutien des autres couleurs et force d’ouverture; même contre d’appel.","pair":92},{"target":"SEF-V3-051-3","prior":"SEF-Q400-C-006","verdict":"revision","rule":"intervention_force","reason":"Antécédent cinq Piques sans force : quatre Piques et 4 H ne crée pas un nouveau problème, Passe a fortiori.","pair":93},{"target":"SEF-V44-035","prior":"SEF-Q400-C-002","verdict":"revision","rule":"intervention_naturelle","reason":"Même intervention naturelle avec une longue majeure suffisante et force adaptée, pas de changement de traitement par variation 5/6 cartes.","pair":94},{"target":"SEF-V470-010","prior":"SEF-Q400-C-012","verdict":"revision","rule":"intervention_naturelle","reason":"Même intervention naturelle avec une longue majeure suffisante et force adaptée, pas de changement de traitement par variation 5/6 cartes.","pair":95},{"target":"SEF-027-2","prior":"SEF-028-1","verdict":"contrast","rule":"soutien_neuvieme_atout","reason":"Quatre atouts au lieu de trois, +2 D pour le neuvième atout explicitement utilisé dans le calcul HLD. Un approfondissement seulement si aucun autre exercice de ce calcul n’a été rencontré.","pair":96},{"target":"SEF-027-2","prior":"V2-M1-046","verdict":"revision","rule":"soutien_neuvieme_atout","reason":"Même quatre Piques, 6 H, doubleton et 9 HLD; déjà exercé.","pair":97},{"target":"SEF-029-2","prior":"SEF-PN26-M1-021","verdict":"revision","rule":"soutien_insuffisant","reason":"Toujours moins de 6 HLD malgré fit; quatre atouts et 1 H restent très loin du seuil, aucun choix supplémentaire justifié.","pair":98},{"target":"SEF-C-006","prior":"SEF-028-1","verdict":"revision","rule":"soutien_simple","reason":"Trois atouts et minimum du soutien simple, déjà exercé dans la zone 6–10 HLD; antécédent avec quatre ne rend pas la version plus simple nouvelle.","pair":99},{"target":"SEF-C-006","prior":"SEF-N053-1","verdict":"revision","rule":"soutien_simple","reason":"Trois atouts et minimum du soutien simple, déjà exercé dans la zone 6–10 HLD; antécédent avec quatre ne rend pas la version plus simple nouvelle.","pair":100},{"target":"SEF-C-006","prior":"V2-M1-046","verdict":"revision","rule":"soutien_simple","reason":"Trois atouts et minimum du soutien simple, déjà exercé dans la zone 6–10 HLD; antécédent avec quatre ne rend pas la version plus simple nouvelle.","pair":101},{"target":"SEF-N050-2","prior":"SEF-026-3","verdict":"revision","rule":"soutien_neuvieme_atout","reason":"6 H, quatre Cœurs, 3-4-3-3, 8 HLD : même soutien simple ; seule la disposition des honneurs change. | Revue VP1 réutilisée; carte effective contrôlée.","pair":102},{"target":"SEF-N050-2","prior":"SEF-N048-3","verdict":"contrast","rule":"soutien_neuvieme_atout","reason":"Quatre atouts au lieu de trois, +2 D pour le neuvième atout explicitement utilisé dans le calcul HLD. Un approfondissement seulement si aucun autre exercice de ce calcul n’a été rencontré.","pair":103},{"target":"SEF-N050-2","prior":"SEF-PN26-M1-005","verdict":"contrast","rule":"soutien_neuvieme_atout","reason":"Quatre atouts au lieu de trois, +2 D pour le neuvième atout explicitement utilisé dans le calcul HLD. Un approfondissement seulement si aucun autre exercice de ce calcul n’a été rencontré.","pair":104},{"target":"SEF-N050-2","prior":"SEF-Q685-A-079","verdict":"revision","rule":"soutien_neuvieme_atout","reason":"Quatre Cœurs et 8 HLD dans les deux cas, bonus de neuvième atout déjà exercé.","pair":105},{"target":"SEF-N055-1","prior":"SEF-028-1","verdict":"contrast","rule":"soutien_neuvieme_atout","reason":"Quatre atouts au lieu de trois, +2 D pour le neuvième atout explicitement utilisé dans le calcul HLD. Un approfondissement seulement si aucun autre exercice de ce calcul n’a été rencontré.","pair":106},{"target":"SEF-N056-1","prior":"SEF-Q685-A-136","verdict":"revision","rule":"soutien_2sa_fitte","reason":"Exactement trois Piques, zone invitante 11–12 HLD : même 2SA fitté.","pair":107},{"target":"SEF-N057-2","prior":"SEF-030-1","verdict":"revision","rule":"soutien_reponse_insuffisante","reason":"Force insuffisante malgré le fit ou une majeure quatrième, même Passe; le seuil reste le point décisif, pas la répartition des petits honneurs.","pair":108},{"target":"SEF-N069-1","prior":"SEF-N068-1","verdict":"revision","rule":"soutien_reponse_insuffisante","reason":"Force insuffisante malgré le fit ou une majeure quatrième, même Passe; le seuil reste le point décisif, pas la répartition des petits honneurs.","pair":109},{"target":"SEF-PN26-M1-005","prior":"SEF-N048-1","verdict":"contrast","rule":"fit_priorite_sur_majeure","reason":"Trois Cœurs et quatre Piques avec 1♠ réellement envisageable : le fit Cœur établi prime sur la recherche d’un fit Pique; ce conflit n’existe pas dans l’antécédent sans quatre Piques.","pair":110},{"target":"SEF-PN26-M1-006","prior":"SEF-V410-022","verdict":"revision","rule":"reponse_pique_sans_fit","reason":"7 H, deux Cœurs, quatre Piques et quatre Carreaux. Même priorité de la majeure quatrième sur 1♥, pas de fit Cœur, même force. La possibilité de passer au lieu de 2♣ dans les choix ne change pas la notion. | Revue VP1 réutilisée; carte effective contrôlée.","pair":111},{"target":"SEF-PN26-M1-006","prior":"SEF-V49-013","verdict":"revision","rule":"reponse_pique_sans_fit","reason":"Pas de fit Cœur, quatre Piques ou plus, même 1♠ naturel; variation de longueur/force sans nouveau traitement.","pair":112},{"target":"SEF-Q400-A-037","prior":"SEF-026-1","verdict":"contrast","rule":"fit_priorite_sur_majeure","reason":"Trois Cœurs et quatre Piques avec 1♠ réellement envisageable : le fit Cœur établi prime sur la recherche d’un fit Pique; ce conflit n’existe pas dans l’antécédent sans quatre Piques.","pair":113},{"target":"SEF-Q400-A-037","prior":"SEF-N048-3","verdict":"contrast","rule":"fit_priorite_sur_majeure","reason":"Trois Cœurs et quatre Piques avec 1♠ réellement envisageable : le fit Cœur établi prime sur la recherche d’un fit Pique; ce conflit n’existe pas dans l’antécédent sans quatre Piques.","pair":114},{"target":"SEF-Q400-A-037","prior":"SEF-N049-3","verdict":"contrast","rule":"fit_priorite_sur_majeure","reason":"Trois Cœurs et quatre Piques avec 1♠ réellement envisageable : le fit Cœur établi prime sur la recherche d’un fit Pique; ce conflit n’existe pas dans l’antécédent sans quatre Piques.","pair":115},{"target":"SEF-Q400-A-037","prior":"SEF-PN26-M1-005","verdict":"revision","rule":"fit_priorite_sur_majeure","reason":"Même conflit : trois Cœurs, quatre Piques, priorité au fit établi; déjà enseigné.","pair":116},{"target":"SEF-Q400-A-037","prior":"SEF-Q685-A-079","verdict":"contrast","rule":"fit_priorite_sur_majeure","reason":"Trois Cœurs et quatre Piques avec 1♠ réellement envisageable : le fit Cœur établi prime sur la recherche d’un fit Pique; ce conflit n’existe pas dans l’antécédent sans quatre Piques.","pair":117},{"target":"SEF-Q400-A-037","prior":"SEF-V49-010","verdict":"contrast","rule":"fit_priorite_sur_majeure","reason":"Trois Cœurs et quatre Piques avec 1♠ réellement envisageable : le fit Cœur établi prime sur la recherche d’un fit Pique; ce conflit n’existe pas dans l’antécédent sans quatre Piques.","pair":118},{"target":"SEF-Q400-A-044","prior":"SEF-030-1","verdict":"revision","rule":"soutien_insuffisant","reason":"3 H, trois Piques, distribution régulière ; même insuffisance pour soutenir. Mêmes propositions. | Revue VP1 réutilisée; carte effective contrôlée.","pair":119},{"target":"SEF-Q400-A-045","prior":"SEF-026-3","verdict":"revision","rule":"soutien_simple","reason":"Même zone 6–10 HLD et soutien simple; trois atouts + doubleton au lieu de quatre ou main régulière n’ouvre pas une nouvelle branche de soutien; même choix final.","pair":120},{"target":"SEF-Q400-A-045","prior":"SEF-N048-3","verdict":"revision","rule":"soutien_simple","reason":"Même zone 6–10 HLD et soutien simple; trois atouts + doubleton au lieu de quatre ou main régulière n’ouvre pas une nouvelle branche de soutien; même choix final.","pair":121},{"target":"SEF-Q400-A-045","prior":"SEF-N050-2","verdict":"revision","rule":"soutien_simple","reason":"Même zone 6–10 HLD et soutien simple; trois atouts + doubleton au lieu de quatre ou main régulière n’ouvre pas une nouvelle branche de soutien; même choix final.","pair":122},{"target":"SEF-Q400-A-045","prior":"SEF-PN26-M1-005","verdict":"revision","rule":"soutien_simple","reason":"Même zone 6–10 HLD et soutien simple; trois atouts + doubleton au lieu de quatre ou main régulière n’ouvre pas une nouvelle branche de soutien; même choix final.","pair":123},{"target":"SEF-Q400-A-045","prior":"SEF-Q685-A-079","verdict":"revision","rule":"soutien_simple","reason":"Même zone 6–10 HLD et soutien simple; trois atouts + doubleton au lieu de quatre ou main régulière n’ouvre pas une nouvelle branche de soutien; même choix final.","pair":124},{"target":"SEF-Q400-A-046","prior":"SEF-027-2","verdict":"revision","rule":"soutien_neuvieme_atout","reason":"6 H, quatre Piques, doubleton Trèfle, 9 HLD. Même soutien simple face à 1♠. | Revue VP1 réutilisée; carte effective contrôlée.","pair":125},{"target":"SEF-Q400-A-046","prior":"SEF-028-1","verdict":"contrast","rule":"soutien_neuvieme_atout","reason":"Quatre atouts au lieu de trois, +2 D pour le neuvième atout explicitement utilisé dans le calcul HLD. Un approfondissement seulement si aucun autre exercice de ce calcul n’a été rencontré.","pair":126},{"target":"SEF-Q400-A-046","prior":"V2-M1-046","verdict":"revision","rule":"soutien_neuvieme_atout","reason":"Quatre Piques, 6 H et 9 HLD dans les deux mains : même calcul.","pair":127},{"target":"SEF-Q400-A-096","prior":"SEF-PN26-M1-023","verdict":"revision","rule":"soutien_2sa_fitte","reason":"Trois Cœurs, 11–12 HLD : 2SA fitté invitant, déjà exercé; différence de composition du total sans changer de branche.","pair":128},{"target":"SEF-Q400-A-096","prior":"SEF-Q685-A-131","verdict":"revision","rule":"soutien_2sa_fitte","reason":"Trois Cœurs, 11–12 HLD : 2SA fitté invitant, déjà exercé; différence de composition du total sans changer de branche.","pair":129},{"target":"SEF-Q400-A-097","prior":"SEF-PN26-M1-022","verdict":"revision","rule":"soutien_2sa_fitte","reason":"12 HLD, exactement trois Cœurs, quatre Trèfles ; même 2SA fitté invitant et mêmes propositions. | Revue VP1 réutilisée; carte effective contrôlée.","pair":130},{"target":"SEF-Q685-A-063","prior":"SEF-V410-022","verdict":"revision","rule":"reponse_pique_sans_fit","reason":"Quatre ou cinq Piques et force suffisante sans fit Cœur, même 1♠ naturel.","pair":131},{"target":"SEF-Q685-A-079","prior":"SEF-PN26-M1-005","verdict":"contrast","rule":"soutien_neuvieme_atout","reason":"Quatre Cœurs, calcul 5 H +2 D +1 D =8 HLD, au lieu du fit à trois atouts avec Piques concurrents. Nouvelle facette seulement si le bonus du neuvième atout n’a jamais été utilisé.","pair":132},{"target":"SEF-V44-010","prior":"SEF-Q685-A-075","verdict":"revision","rule":"soutien_invitation_quatre","reason":"Quatre Piques et 12 HLD, même 3♠ invitant; doubleton/singleton compense les H.","pair":133},{"target":"SEF-V49-013","prior":"SEF-PN26-M1-006","verdict":"revision","rule":"reponse_pique_sans_fit","reason":"Même 1♠ naturel sur 1♥ sans fit Cœur, avec quatre cartes au moins; cinquième carte ne change pas la réponse immédiate.","pair":134},{"target":"SEF-V49-013","prior":"SEF-Q685-A-064","verdict":"revision","rule":"reponse_pique_sans_fit","reason":"Même 1♠ naturel sur 1♥ sans fit Cœur, avec quatre cartes au moins; cinquième carte ne change pas la réponse immédiate.","pair":135},{"target":"SEF-V49-013","prior":"SEF-V410-022","verdict":"revision","rule":"reponse_pique_sans_fit","reason":"Même 1♠ naturel sur 1♥ sans fit Cœur, avec quatre cartes au moins; cinquième carte ne change pas la réponse immédiate.","pair":136},{"target":"V2-M1-046","prior":"SEF-028-1","verdict":"contrast","rule":"soutien_neuvieme_atout","reason":"Quatre atouts au lieu de trois, +2 D pour le neuvième atout explicitement utilisé dans le calcul HLD. Un approfondissement seulement si aucun autre exercice de ce calcul n’a été rencontré.","pair":137},{"target":"SEF-C2-007","prior":"SEF-Q400-D-062","verdict":"revision","rule":"michaels_deux_majeures","reason":"Sur 1♦, 2♦ Michaël : deux majeures au moins cinquièmes; 5–5/6–5 sans changement de code.","pair":138},{"target":"SEF-Q400-D-068","prior":"SEF-Q685-D-088","verdict":"revision","rule":"michaels_preference_pique","reason":"Même préférence économique à Pique avec 4/5 cartes, pas de saut demandé; neuf ou dix atouts garantis, même réponse.","pair":139},{"target":"SEF-Q685-D-077","prior":"SEF-Q400-D-061","verdict":"revision","rule":"michaels_deux_majeures","reason":"Sur 1♣, 2♦ Michaël pour deux majeures au moins cinquièmes; même code avec 5–5 ou 6–5.","pair":140},{"target":"SEF-Q685-D-077","prior":"SEF-V45-041","verdict":"revision","rule":"michaels_deux_majeures","reason":"Sur 1♣, 2♦ Michaël pour deux majeures au moins cinquièmes; même code avec 5–5 ou 6–5.","pair":141},{"target":"SEF-Q685-D-080","prior":"SEF-Q400-D-066","verdict":"revision","rule":"michaels_coeur_trefle","reason":"Sur 1♠, 2♠ montre Cœur–Trèfle au moins 5–5, 3♣ autre mineure; même code.","pair":142},{"target":"SEF-Q685-D-087","prior":"SEF-V477-001","verdict":"revision","rule":"michaels_preference_coeur","reason":"Préférence nette à Cœur (4/5 contre 2/1), même 2♥ économique, pas de nouvelle branche.","pair":143},{"target":"SEF-Q685-D-087","prior":"SEF-V477-003","verdict":"contrast","rule":"michaels_preference_nette","reason":"Choix d’une majeure réellement plus longue au lieu d’un arbitrage à égalité au palier économique : le même 2♥ résulte de deux critères différents. Ne créditer qu’en l’absence de préférence nette antérieure.","pair":144},{"target":"SEF-V45-041","prior":"SEF-Q400-D-061","verdict":"revision","rule":"michaels_deux_majeures","reason":"Sur 1♣, même 2♦ artificiel, deux majeures au moins cinquièmes.","pair":145},{"target":"SEF-V45-041","prior":"SEF-Q685-D-077","verdict":"revision","rule":"michaels_deux_majeures","reason":"Sur 1♣, même 2♦ artificiel, deux majeures au moins cinquièmes.","pair":146},{"target":"SEF-V45-044","prior":"SEF-Q400-D-066","verdict":"revision","rule":"michaels_coeur_trefle","reason":"Même cue-bid 2♠ pour Cœur–Trèfle au moins 5–5, 3♣ désignerait Cœur–Carreau.","pair":147},{"target":"SEF-V45-044","prior":"SEF-Q685-D-080","verdict":"revision","rule":"michaels_coeur_trefle","reason":"Même cue-bid 2♠ pour Cœur–Trèfle au moins 5–5, 3♣ désignerait Cœur–Carreau.","pair":148},{"target":"SEF-V45-049","prior":"SEF-Q685-D-085","verdict":"revision","rule":"michaels_absence_bicolore","reason":"Une seule majeure cinquième ou plus, aucune seconde cinquième, intervention naturelle 1♠; pas de Michaël.","pair":149},{"target":"SEF-V477-001","prior":"SEF-V477-003","verdict":"contrast","rule":"michaels_preference_nette","reason":"Choix d’une majeure réellement plus longue au lieu d’un arbitrage à égalité au palier économique : le même 2♥ résulte de deux critères différents. Ne créditer qu’en l’absence de préférence nette antérieure.","pair":150},{"target":"SEF-V477-002","prior":"SEF-Q685-D-088","verdict":"revision","rule":"michaels_preference_pique","reason":"Quatre/cinq Piques, préférence nette, même 2♠ simple; variation neuf/dix atouts garantis.","pair":151},{"target":"SEF-V477-007","prior":"SEF-Q685-D-090","verdict":"revision","rule":"michaels_preference_coeur","reason":"Sur Michaël Cœur–Trèfle, même préférence minimale 3♥ avec quatre/cinq Cœurs, pas d’invitation.","pair":152},{"target":"SEF-015-1","prior":"SEF-Q400-A-026","verdict":"revision","rule":"reponse_majeure_mineure","reason":"Quatre Cœurs et force suffisante, réponse 1♥ sur 1♣; priorité majeure et forcing un tour déjà enseignés.","pair":153},{"target":"SEF-015-1","prior":"V2-M1-032","verdict":"revision","rule":"reponse_majeure_mineure","reason":"Quatre Cœurs et force suffisante, réponse 1♥ sur 1♣; priorité majeure et forcing un tour déjà enseignés.","pair":154},{"target":"SEF-N041-2","prior":"SEF-Q685-A-054","verdict":"revision","rule":"reponse_1sa_mineure","reason":"Main sans majeure quatrième, force insuffisante pour 2/1, même 1SA limité plutôt que soutien mineur; changement de longueur ne change pas le choix.","pair":155},{"target":"SEF-Q400-A-032","prior":"SEF-020-3","verdict":"revision","rule":"reponse_1sa_mineure","reason":"Main sans majeure quatrième, force insuffisante pour 2/1, même 1SA limité plutôt que soutien mineur; changement de longueur ne change pas le choix.","pair":156},{"target":"SEF-Q685-A-042","prior":"SEF-Q685-A-048","verdict":"revision","rule":"reponse_majeure_sur_fit_mineur","reason":"Antécédent avait aussi fit Carreau et 2♦ proposé, donc priorité majeure déjà travaillée; la différence une/deux majeures ne crée pas ici un nouveau choix.","pair":157},{"target":"SEF-Q685-A-044","prior":"SEF-019-1","verdict":"contrast","rule":"walsh_priorite_majeure","reason":"Quatre Piques ET quatre Carreaux, 1♦ proposé : priorité de la majeure sur 1♣ jusqu’à 12 HL, plutôt que réponse naturelle Carreau. L’antécédent ne présente pas les deux couleurs concurrentes.","pair":158},{"target":"SEF-Q685-A-044","prior":"SEF-N025-1","verdict":"contrast","rule":"walsh_priorite_majeure","reason":"Quatre Piques ET quatre Carreaux, 1♦ proposé : priorité de la majeure sur 1♣ jusqu’à 12 HL, plutôt que réponse naturelle Carreau. L’antécédent ne présente pas les deux couleurs concurrentes.","pair":159},{"target":"SEF-Q685-A-056","prior":"SEF-N041-2","verdict":"revision","rule":"reponse_1sa_mineure","reason":"Même 1SA limité sans majeure quatrième sur 1♦, force insuffisante pour 2♣; pas de nouveau traitement.","pair":160},{"target":"SEF-V49-004","prior":"SEF-N046-3","verdict":"revision","rule":"reponse_carreau","reason":"Cinq Carreaux, pas de majeure quatrième, même 1♦ sur 1♣; variation de force 8–10 HL.","pair":161},{"target":"SEF-Q400-D-045","prior":"SEF-C2-002","verdict":"revision","rule":"multilandy_pique_mineure","reason":"Cinq Piques et une mineure quatrième, 2♠ Multi-Landy sans préciser la mineure; substitution ♣/♦ explicitement permise.","pair":162},{"target":"SEF-Q400-D-048","prior":"SEF-Q685-D-047","verdict":"revision","rule":"landy_preference_coeur","reason":"Préférence nette Cœur sur Landy, 2♥ au moindre coût, même réponse avec quatre ou cinq cartes.","pair":163},{"target":"SEF-Q685-D-050","prior":"SEF-Q400-D-049","verdict":"revision","rule":"landy_relais","reason":"Majeures de longueurs égales, 2♦ relais artificiel; 2–2 au lieu de 3–3 ne modifie pas le traitement de l’absence de préférence.","pair":164},{"target":"SEF-V479-001","prior":"SEF-Q685-D-047","verdict":"revision","rule":"landy_preference_coeur","reason":"Quatre ou cinq Cœurs, préférence nette, même 2♥ non forcing.","pair":165},{"target":"SEF-V479-003","prior":"SEF-Q400-D-049","verdict":"revision","rule":"landy_relais","reason":"3–3 en majeures, pas de préférence, même relais artificiel 2♦.","pair":166},{"target":"V2-M5-026","prior":"SEF-C2-002","verdict":"revision","rule":"multilandy_pique_mineure","reason":"Cinq Piques et mineure quatrième, même 2♠ Multi-Landy; nature de la mineure cachée ne change pas le code.","pair":167},{"target":"SEF-002-3","prior":"SEF-Q685-B-004","verdict":"revision","rule":"ouverture_1sa","reason":"15 H réguliers, même distribution 4-3-3-3, même seuil et mêmes propositions ; déplacer les honneurs ne change pas la décision. | Revue VP1 réutilisée; carte effective contrôlée.","pair":168},{"target":"SEF-003-1","prior":"SEF-N019-1","verdict":"revision","rule":"ouverture_1sa_mineure_cinq","reason":"Main régulière de 15–17 H avec mineure cinquième, 1SA prioritaire; autre mineure et force dans la zone ne modifient pas la règle.","pair":169},{"target":"SEF-003-1","prior":"SEF-Q400-B-002","verdict":"revision","rule":"ouverture_1sa_mineure_cinq","reason":"Main régulière de 15–17 H avec mineure cinquième, 1SA prioritaire; autre mineure et force dans la zone ne modifient pas la règle.","pair":170},{"target":"SEF-003-1","prior":"V2-M1-006","verdict":"revision","rule":"ouverture_1sa_mineure_cinq","reason":"Main régulière de 15–17 H avec mineure cinquième, 1SA prioritaire; autre mineure et force dans la zone ne modifient pas la règle.","pair":171},{"target":"SEF-004-1","prior":"SEF-EDITORIAL-S1-V15-20H","verdict":"revision","rule":"ouverture_2sa","reason":"20–21 H réguliers, même 2SA, pas de nouveau seuil.","pair":172},{"target":"SEF-N011-2","prior":"SEF-N012-1","verdict":"revision","rule":"meilleure_mineure_plus_longue","reason":"Trèfles plus longs que Carreaux, ouverture 1♣, même règle de longueur; 4–3 ou 3–2.","pair":173},{"target":"SEF-PN26-M1-004","prior":"SEF-Q400-A-010","verdict":"revision","rule":"meilleure_mineure_44","reason":"14 H, mineures 4-4, aucune majeure cinquième, Trèfles plus beaux que Carreaux. Même règle de meilleure mineure à égalité, la permutation des longueurs majeures ne change rien. | Revue VP1 réutilisée; carte effective contrôlée.","pair":174},{"target":"SEF-Q26-M1-002","prior":"SEF-EDITORIAL-S1-V5-07","verdict":"revision","rule":"seuil_ouverture_s5q8","reason":"11 H +1 L =12 HL, inférieur à 12 H ou 13 HL. Le seuil a déjà été travaillé sur 11 H réguliers en S1; VP2 tranche explicitement : révision, pas contraste.","pair":175},{"target":"SEF-Q26-M1-003","prior":"SEF-EDITORIAL-S1-V5-07","verdict":"revision","rule":"seuil_ouverture","reason":"11 H sans point L, Passe, même seuil que S1.","pair":176},{"target":"SEF-Q400-A-023","prior":"SEF-Q26-M1-004","verdict":"revision","rule":"seuil_ouverture_deuxieme","reason":"11 H et majeure cinquième, 12 HL en deuxième position : même Passe, simple miroir Cœur/Pique.","pair":177},{"target":"SEF-Q400-D-021","prior":"V2-M6-013","verdict":"revision","rule":"fort_2c_ouverture_sa","reason":"22–23 H réguliers, ouverture 2♣ fort puis 2SA, même décision indépendamment de la rubrique.","pair":178},{"target":"SEF-Q685-A-009","prior":"SEF-013-1","verdict":"revision","rule":"seuil_ouverture","reason":"Force très sous le seuil d’ouverture, même Passe; singleton ne rapporte pas de D avant fit et, à ces forces, aucun calcul n’atteint le seuil.","pair":179},{"target":"SEF-Q685-A-009","prior":"SEF-N023-1","verdict":"revision","rule":"seuil_ouverture","reason":"Force très sous le seuil d’ouverture, même Passe; singleton ne rapporte pas de D avant fit et, à ces forces, aucun calcul n’atteint le seuil.","pair":180},{"target":"SEF-Q685-A-035","prior":"SEF-Q400-A-022","verdict":"contrast","rule":"ouverture_constructive_six","reason":"Six Cœurs et quatre Piques, 2♥ de barrage proposé : force d’ouverture et longue sixième, pas un deux faible ni choix du plus cher à égalité (5–5 antérieur).","pair":181},{"target":"SEF-Q685-B-002","prior":"SEF-001-2","verdict":"contrast","rule":"ouverture_1sa_mineure_cinq","reason":"La mineure cinquième pourrait faire choisir 1♦, mais la distribution reste régulière et 1SA est prioritaire. L’antécédent sans mineure cinquième n’exerce pas ce conflit.","pair":182},{"target":"SEF-Q685-B-002","prior":"SEF-003-2","verdict":"revision","rule":"ouverture_1sa_mineure_cinq","reason":"Cinq Carreaux, main régulière 15–17 H dans les deux cas, même arbitrage contre 1♦.","pair":183},{"target":"SEF-Q685-B-002","prior":"SEF-N017-2","verdict":"contrast","rule":"ouverture_1sa_mineure_cinq","reason":"La mineure cinquième pourrait faire choisir 1♦, mais la distribution reste régulière et 1SA est prioritaire. L’antécédent sans mineure cinquième n’exerce pas ce conflit.","pair":184},{"target":"SEF-Q685-B-002","prior":"SEF-N018-3","verdict":"contrast","rule":"ouverture_1sa_mineure_cinq","reason":"La mineure cinquième pourrait faire choisir 1♦, mais la distribution reste régulière et 1SA est prioritaire. L’antécédent sans mineure cinquième n’exerce pas ce conflit.","pair":185},{"target":"SEF-Q685-B-002","prior":"SEF-N019-1","verdict":"revision","rule":"ouverture_1sa_mineure_cinq","reason":"Cinq Carreaux réguliers à 16/17 H, même ouverture 1SA.","pair":186},{"target":"SEF-Q685-B-002","prior":"SEF-Q685-B-004","verdict":"contrast","rule":"ouverture_1sa_mineure_cinq","reason":"La mineure cinquième pourrait faire choisir 1♦, mais la distribution reste régulière et 1SA est prioritaire. L’antécédent sans mineure cinquième n’exerce pas ce conflit.","pair":187},{"target":"SEF-Q685-B-002","prior":"V2-M1-006","verdict":"revision","rule":"ouverture_1sa_mineure_cinq","reason":"Mineure cinquième dans les deux mains, même 1SA; ♣/♦ ne modifie pas le traitement.","pair":188},{"target":"SEF-Q685-B-002","prior":"V2-M1-007","verdict":"contrast","rule":"ouverture_1sa_mineure_cinq","reason":"La mineure cinquième pourrait faire choisir 1♦, mais la distribution reste régulière et 1SA est prioritaire. L’antécédent sans mineure cinquième n’exerce pas ce conflit.","pair":189},{"target":"SEF-V44-003","prior":"SEF-007-1","verdict":"contrast","rule":"ouverture_seuil_hl","reason":"11 H et six Cœurs, 13 HL atteints grâce à deux points L : ouverture malgré H inférieur à 12; l’antécédent 12 H n’exigeait pas de franchir le seuil par les L.","pair":190},{"target":"SEF-044-1","prior":"SEF-V49-018","verdict":"revision","rule":"redemande_1sa","reason":"12–14 H réguliers sur 1♣–1♠, 1SA; quatre ou cinq Trèfles, deux ou trois Piques, aucun fit garanti. R1 doit compter comme rappel après S5.","pair":191},{"target":"SEF-N106-1","prior":"SEF-V49-021","verdict":"revision","rule":"redemande_soutien_simple","reason":"Quatre Cœurs, 12–16 HLD, même 2♥ soutien; variation interne de force.","pair":192},{"target":"SEF-Q400-A-064","prior":"SEF-Q685-A-113","verdict":"contrast","rule":"redemande_majeure_vs_sa","reason":"Main régulière et 1SA effectivement envisageable sur 1♣–1♦, mais quatre Cœurs prioritaires; l’antécédent avec chicane excluait déjà SA. Conflit de choix plus discriminant.","pair":193},{"target":"SEF-Q685-A-102","prior":"SEF-Q685-A-100","verdict":"revision","rule":"redemande_1sa","reason":"12–14 H réguliers 5–3–3–2 et cinq Carreaux, même 1SA plutôt que répétition des cinq Carreaux.","pair":194},{"target":"SEF-Q685-A-106","prior":"SEF-050-2","verdict":"revision","rule":"redemande_repetition","reason":"Après 1SA non forcing QPJB, six Piques et ouverture minimum, même répétition simple 2♠; 3♠/2SA surestiment.","pair":195},{"target":"SEF-Q685-A-112","prior":"SEF-Q400-A-064","verdict":"revision","rule":"redemande_majeure","reason":"Quatre Cœurs sur 1♣–1♦ : 1♥ naturel prioritaire. Cinq Trèfles ne crée pas de nouveau traitement de la décision déjà vue.","pair":196},{"target":"SEF-Q685-A-112","prior":"SEF-Q685-A-113","verdict":"revision","rule":"redemande_majeure","reason":"Quatre Cœurs sur 1♣–1♦ : 1♥ naturel prioritaire. Cinq Trèfles ne crée pas de nouveau traitement de la décision déjà vue.","pair":197},{"target":"SEF-Q685-A-125","prior":"SEF-Q400-A-067","verdict":"revision","rule":"bicolore_economique","reason":"Cinq Cœurs et quatre Trèfles, même bicolore économique à 2♣ sur 1♠; trois Piques ne constituent pas le soutien quatrième.","pair":198},{"target":"SEF-Q685-C-069","prior":"SEF-V471-004","verdict":"revision","rule":"redemande_libre","reason":"Six Carreaux et absence d’arrêt Pique, même répétition libre à 2♦; variation de forme annexe.","pair":199},{"target":"SEF-V49-020","prior":"SEF-045-1","verdict":"revision","rule":"redemande_2sa_saut","reason":"18 H réguliers après 1♦–1♠, même saut 2SA (18–19 H). La cinquième mineure ne change pas le choix déjà opposé à 2♦.","pair":200},{"target":"SEF-V4-044-1","prior":"SEF-Q685-C-015","verdict":"revision","rule":"reponse_intervention_sa","reason":"1SA non forcing avec arrêt dans la couleur adverse, sans fit majeur, même zone de force; qualité de l’arrêt sans effet.","pair":201},{"target":"SEF-Q400-C-080","prior":"SEF-V4-048-1","verdict":"revision","rule":"reveil_naturel","reason":"Cinq Cœurs et 8–13 HL en réveil, même intervention 1♥.","pair":202},{"target":"SEF-V4-066-1","prior":"SEF-Q685-C-116","verdict":"revision","rule":"reveil_passe","reason":"Force et longueur libre insuffisantes pour réveil, même Passe; honneurs dans couleur adverse renforcent la prudence.","pair":203},{"target":"SEF-V4-084-1","prior":"SEF-Q685-B-138","verdict":"revision","rule":"roudi_max_fit","reason":"14 H, trois Piques, même séquence de Roudi, mêmes quatre propositions, même réponse maximum 2♠. | Revue VP1 réutilisée; carte effective contrôlée.","pair":204},{"target":"SEF-L01-D-04","prior":"SEF-Q400-D-060","verdict":"revision","rule":"rubensohl_suite_sa","reason":"Cinq Cœurs et arrêt Pique après Texas Rubensohl rectifié, même 3SA de manche et correction possible à 4♥.","pair":205},{"target":"SEF-Q400-D-057","prior":"SEF-Q685-D-070","verdict":"revision","rule":"texas_impossible_reponse","reason":"Quatre Piques après Texas impossible sur 2♥, 3♠ prioritaire malgré arrêt Cœur; 15/17 H sans nouvelle décision.","pair":206},{"target":"SEF-Q685-D-057","prior":"SEF-V486-017","verdict":"revision","rule":"contre_artificiel_conventions","reason":"Même accord QPJB sur Contre artificiel mineure–majeure, Stayman ou Texas conservé respectivement; les mains respectent déjà le même code dans l’antécédent.","pair":207},{"target":"SEF-Q685-D-058","prior":"SEF-V486-018","verdict":"revision","rule":"contre_artificiel_conventions","reason":"Même accord QPJB sur Contre artificiel mineure–majeure, Stayman ou Texas conservé respectivement; les mains respectent déjà le même code dans l’antécédent.","pair":208},{"target":"SEF-Q685-D-070","prior":"SEF-Q400-D-057","verdict":"revision","rule":"texas_impossible_reponse","reason":"Quatre Piques malgré arrêt Cœur, même 3♠ en réponse au Texas impossible; force dans la zone de 1SA.","pair":209},{"target":"SEF-031-1","prior":"SEF-Q685-B-015","verdict":"revision","rule":"sa1_seuil_partielle","reason":"6 H réguliers face à 15–17, pas de manche, même Passe.","pair":210},{"target":"SEF-038-1","prior":"SEF-V44-016","verdict":"revision","rule":"texas_majeur_faible","reason":"Cinq ou six Piques faibles, même Texas 2♥ suivi de Passe; aucune nouvelle branche.","pair":211},{"target":"SEF-039-2","prior":"SEF-N084-1","verdict":"revision","rule":"texas_majeur_manche","reason":"Cinq Cœurs, force de manche, même Texas 2♦ puis 3SA avec choix final de l’ouvreur.","pair":212},{"target":"SEF-L37-004","prior":"SEF-Q400-B-047","verdict":"revision","rule":"texas_carreau_rectification","reason":"Deux Carreaux chez l’ouvreur, même rectification obligatoire 3♦, sans modulation; mains/choix proches.","pair":213},{"target":"SEF-PN26-M1-034","prior":"SEF-N101-3","verdict":"revision","rule":"stayman_2sa_une","reason":"Quatre Piques face à 20–21 H, force de manche, même 3♣ Stayman, pas de Texas sans cinquième.","pair":214},{"target":"SEF-Q400-B-020","prior":"SEF-034-1","verdict":"contrast","rule":"stayman_manche_vs_invitation","reason":"9 H d’invitation contre 10 H de manche : même 2♣ mais objectif et continuation différents. La carte ne doit recevoir un crédit que si cette branche force de manche n’a jamais été enseignée.","pair":215},{"target":"SEF-Q400-B-048","prior":"SEF-L37-004","verdict":"revision","rule":"texas_carreau_rectification","reason":"Rectification obligatoire 3♦, déjà enseignée avec deux Carreaux : avec quatre et maximum le code reste inchangé, même règle.","pair":216},{"target":"SEF-Q685-B-012","prior":"SEF-N090-1","verdict":"revision","rule":"sa1_invitation","reason":"9 H réguliers, aucune majeure quatrième ; mêmes quatre choix et même seuil invitant 2SA. | Revue VP1 réutilisée; carte effective contrôlée.","pair":217},{"target":"SEF-Q685-B-027","prior":"SEF-N101-3","verdict":"contrast","rule":"stayman_deux_majeures","reason":"Deux majeures quatrièmes contre une seule face à 2SA : recherche des deux fits 4–4, branche différente de recherche même si le code 3♣ est commun.","pair":218},{"target":"SEF-Q685-B-038","prior":"SEF-N104-1","verdict":"revision","rule":"texas_2sa","reason":"Cinq Cœurs et force de manche face à 2SA, même 3♦ et même traitement de rectification garantissant trois atouts.","pair":219},{"target":"SEF-Q685-B-116","prior":"SEF-PN26-M1-011","verdict":"revision","rule":"texas_mineur_partielle","reason":"Longue Carreau et 3 H, 3♣ Texas puis Passe sur 3♦; six/sept cartes sans nouvelle décision.","pair":220},{"target":"SEF-Q685-B-116","prior":"SEF-Q26-M2-006","verdict":"contrast","rule":"texas_mineur_partielle","reason":"3 H et six Carreaux : Texas pour jouer une partielle (puis Passe), alors que l’antécédent à 13 H emploie le même code pour décrire une longue avant de préciser une courte. Continuation et objectif réellement différents.","pair":221},{"target":"SEF-Q685-D-170","prior":"SEF-Q26-M2-014","verdict":"revision","rule":"gambling_passe_ou_corrige","reason":"Sept ou huit Trèfles maîtres après 3SA Gambling, même Passe sur 4♣ passe-ou-corrige, accord au moins sept.","pair":222},{"target":"SEF-052-3","prior":"SEF-052-1","verdict":"revision","rule":"second_repetition_faible","reason":"Cinq Cœurs face à 12–14 H, même répétition 2♥ naturelle non forcing, partielle; variation 6–8 H et répartition annexe.","pair":223},{"target":"SEF-052-3","prior":"SEF-Q400-A-075","verdict":"revision","rule":"second_repetition_faible","reason":"Cinq Cœurs face à 12–14 H, même répétition 2♥ naturelle non forcing, partielle; variation 6–8 H et répartition annexe.","pair":224},{"target":"SEF-L17-009","prior":"SEF-Q685-D-011","verdict":"revision","rule":"troisieme_fit_manche","reason":"Cinq Piques et fit 5–3 révélé par troisième couleur forcing, 13–14 H et même conclusion 4♠.","pair":225},{"target":"SEF-Q400-A-075","prior":"SEF-052-1","verdict":"revision","rule":"second_repetition_faible","reason":"Cinq Cœurs face à 12–14 H, même 2♥ NF de partielle.","pair":226},{"target":"SEF-Q685-B-042","prior":"SEF-V3-006-3","verdict":"revision","rule":"stayman_sans_fit_manche","reason":"Après 2♦ négatif au Stayman, force de manche et aucun fit majeur, même conclusion 3SA.","pair":227},{"target":"SEF-Q685-B-042","prior":"SEF-V3-008-2","verdict":"revision","rule":"stayman_sans_fit_manche","reason":"Après 2♦ négatif au Stayman, force de manche et aucun fit majeur, même conclusion 3SA.","pair":228},{"target":"SEF-Q685-B-044","prior":"SEF-L25-003","verdict":"revision","rule":"stayman_contre_arret","reason":"Quatre Cœurs et As de Trèfle, même 2♥ sur Stayman contré pour recevoir l’entame, accord QPJB.","pair":229},{"target":"SEF-Q685-B-050","prior":"SEF-V3-024-1","verdict":"revision","rule":"stayman_2sa_fit","reason":"6 H, quatre Piques face à 2SA puis 3♠ au Stayman ; même manche 4♠. L’erreur précédente rend le rappel justifié, pas nouveau. | Revue VP1 réutilisée; carte effective contrôlée.","pair":230},{"target":"SEF-Q685-B-053","prior":"SEF-V3-018-1","verdict":"revision","rule":"texas_six_manche","reason":"Six Cœurs et force de manche, fit certain même rectification à deux atouts, même 4♥.","pair":231},{"target":"SEF-V3-008-2","prior":"SEF-Q685-B-042","verdict":"revision","rule":"stayman_sans_fit_manche","reason":"Pas de fit majeur après 2♦ négatif, 11–12 H et même 3SA de manche, transposition naturelle des majeures.","pair":232},{"target":"SEF-V3-008-2","prior":"SEF-V3-006-3","verdict":"revision","rule":"stayman_sans_fit_manche","reason":"Pas de fit majeur après 2♦ négatif, 11–12 H et même 3SA de manche, transposition naturelle des majeures.","pair":233},{"target":"SEF-Q400-A-035","prior":"SEF-EDITORIAL-S2-V2-08","verdict":"revision","rule":"soutien_mineur_simple","reason":"S2Q8 : cinq Carreaux, singleton Cœur, même soutien simple plutôt que SA. Le Passe adverse explicite ne change pas la décision.","pair":234},{"target":"SEF-Q400-A-035","prior":"SEF-020-1","verdict":"revision","rule":"soutien_mineur_simple","reason":"S5Q1 : soutien simple de la mineure, singleton Cœur, zone 6–10 HLD ; transposition Trèfle/Carreau et six/cinq cartes.","pair":235},{"target":"SEF-Q400-A-035","prior":"SEF-Q26-M1-010","verdict":"revision","rule":"soutien_mineur_simple","reason":"R1Q10 : cinq Carreaux, singleton Cœur, 7 H/9 HLD, même enchère 2♦ et mêmes alternatives.","pair":236},{"target":"SEF-033-1","prior":"SEF-Q685-B-010","verdict":"revision","rule":"soutien_mineur_simple","reason":"S4Q9 et S5Q2 : exactement 10 H réguliers sans majeure quatrième, 25–27 H face à 1SA, même 3SA et mêmes quatre choix ; distribution annexe déplacée.","pair":237},{"target":"SEF-020-1","prior":"SEF-EDITORIAL-S2-V2-08","verdict":"revision","rule":"soutien_mineur_simple","reason":"S2Q8 et S5Q1 : même soutien simple de mineure dans une main irrégulière, zone de soutien simple ; variation de mineure et longueur.","pair":238},{"target":"SEF-020-1","prior":"SEF-N031-2","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":239},{"target":"SEF-020-1","prior":"SEF-Q26-M1-010","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":240},{"target":"SEF-020-1","prior":"SEF-Q400-A-035","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":241},{"target":"SEF-020-1","prior":"SEF-Q685-A-036","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":242},{"target":"SEF-020-1","prior":"SEF-Q685-A-037","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":243},{"target":"SEF-020-1","prior":"V2-M1-030","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":244},{"target":"SEF-020-1","prior":"V2-M1-031","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":245},{"target":"SEF-044-1","prior":"SEF-N117-1","verdict":"revision","rule":"M05-red.base.1SA-premiere-zone","reason":"Redemande régulière 12–14 H, sans fit majeur établi; ne pas inverser le contraste 5 contre 6 cartes. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":246},{"target":"SEF-044-1","prior":"SEF-N124-1","verdict":"revision","rule":"M05-red.base.1SA-premiere-zone","reason":"Redemande régulière 12–14 H, sans fit majeur établi; ne pas inverser le contraste 5 contre 6 cartes. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":247},{"target":"SEF-044-1","prior":"SEF-Q400-A-052","verdict":"revision","rule":"M05-red.base.1SA-premiere-zone","reason":"Redemande régulière 12–14 H, sans fit majeur établi; ne pas inverser le contraste 5 contre 6 cartes. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":248},{"target":"SEF-048-1","prior":"SEF-N121-1","verdict":"revision","rule":"M05-red.base.repetition-simple-6-cartes","reason":"Redemande simple de la couleur sixième en première zone après réponse au palier 1; hors 1SA NF et 2 sur 1. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":249},{"target":"SEF-048-1","prior":"SEF-N132-1","verdict":"revision","rule":"M05-red.base.repetition-simple-6-cartes","reason":"Redemande simple de la couleur sixième en première zone après réponse au palier 1; hors 1SA NF et 2 sur 1. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":250},{"target":"SEF-048-1","prior":"SEF-N133-2","verdict":"revision","rule":"M05-red.base.repetition-simple-6-cartes","reason":"Redemande simple de la couleur sixième en première zone après réponse au palier 1; hors 1SA NF et 2 sur 1. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":251},{"target":"SEF-048-1","prior":"SEF-V410-003","verdict":"revision","rule":"M05-red.base.repetition-simple-6-cartes","reason":"Redemande simple de la couleur sixième en première zone après réponse au palier 1; hors 1SA NF et 2 sur 1. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":252},{"target":"SEF-048-1","prior":"SEF-V49-036","verdict":"revision","rule":"M05-red.base.repetition-simple-6-cartes","reason":"Redemande simple de la couleur sixième en première zone après réponse au palier 1; hors 1SA NF et 2 sur 1. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":253},{"target":"SEF-EDITORIAL-S2-V2-08","prior":"SEF-020-1","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":254},{"target":"SEF-EDITORIAL-S2-V2-08","prior":"SEF-N031-2","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":255},{"target":"SEF-EDITORIAL-S2-V2-08","prior":"SEF-Q26-M1-010","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":256},{"target":"SEF-EDITORIAL-S2-V2-08","prior":"SEF-Q400-A-035","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":257},{"target":"SEF-EDITORIAL-S2-V2-08","prior":"SEF-Q685-A-036","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":258},{"target":"SEF-EDITORIAL-S2-V2-08","prior":"SEF-Q685-A-037","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":259},{"target":"SEF-EDITORIAL-S2-V2-08","prior":"V2-M1-030","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":260},{"target":"SEF-EDITORIAL-S2-V2-08","prior":"V2-M1-031","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":261},{"target":"SEF-L23-006","prior":"SEF-Q685-B-106","verdict":"revision","rule":"M05-sa2.texas.reponse.sans-3-atouts","reason":"Sur Texas après 2SA, 3SA sans troisième atout. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":262},{"target":"SEF-N008-2","prior":"SEF-PN26-M1-004","verdict":"revision","rule":"M05-ouv.mineure.egalite-4-4","reason":"En ouverture, 4-4 en mineures, zone minimale sans majeure cinquième : 1♦, indépendamment de la qualité. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":263},{"target":"SEF-N008-2","prior":"SEF-Q400-A-010","verdict":"revision","rule":"M05-ouv.mineure.egalite-4-4","reason":"En ouverture, 4-4 en mineures, zone minimale sans majeure cinquième : 1♦, indépendamment de la qualité. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":264},{"target":"SEF-N031-2","prior":"SEF-020-1","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":265},{"target":"SEF-N031-2","prior":"SEF-EDITORIAL-S2-V2-08","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":266},{"target":"SEF-N031-2","prior":"SEF-Q26-M1-010","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":267},{"target":"SEF-N031-2","prior":"SEF-Q400-A-035","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":268},{"target":"SEF-N031-2","prior":"SEF-Q685-A-036","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":269},{"target":"SEF-N031-2","prior":"SEF-Q685-A-037","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":270},{"target":"SEF-N031-2","prior":"V2-M1-030","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":271},{"target":"SEF-N031-2","prior":"V2-M1-031","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":272},{"target":"SEF-N117-1","prior":"SEF-044-1","verdict":"revision","rule":"M05-red.base.1SA-premiere-zone","reason":"Redemande régulière 12–14 H, sans fit majeur établi; ne pas inverser le contraste 5 contre 6 cartes. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":273},{"target":"SEF-N117-1","prior":"SEF-N124-1","verdict":"revision","rule":"M05-red.base.1SA-premiere-zone","reason":"Redemande régulière 12–14 H, sans fit majeur établi; ne pas inverser le contraste 5 contre 6 cartes. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":274},{"target":"SEF-N117-1","prior":"SEF-Q400-A-052","verdict":"revision","rule":"M05-red.base.1SA-premiere-zone","reason":"Redemande régulière 12–14 H, sans fit majeur établi; ne pas inverser le contraste 5 contre 6 cartes. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":275},{"target":"SEF-N117-1","prior":"SEF-V49-018","verdict":"revision","rule":"M05-red.base.1SA-premiere-zone","reason":"Redemande régulière 12–14 H, sans fit majeur établi; ne pas inverser le contraste 5 contre 6 cartes. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":276},{"target":"SEF-N121-1","prior":"SEF-048-1","verdict":"revision","rule":"M05-red.base.repetition-simple-6-cartes","reason":"Redemande simple de la couleur sixième en première zone après réponse au palier 1; hors 1SA NF et 2 sur 1. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":277},{"target":"SEF-N121-1","prior":"SEF-N132-1","verdict":"revision","rule":"M05-red.base.repetition-simple-6-cartes","reason":"Redemande simple de la couleur sixième en première zone après réponse au palier 1; hors 1SA NF et 2 sur 1. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":278},{"target":"SEF-N121-1","prior":"SEF-N133-2","verdict":"revision","rule":"M05-red.base.repetition-simple-6-cartes","reason":"Redemande simple de la couleur sixième en première zone après réponse au palier 1; hors 1SA NF et 2 sur 1. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":279},{"target":"SEF-N121-1","prior":"SEF-V410-003","verdict":"revision","rule":"M05-red.base.repetition-simple-6-cartes","reason":"Redemande simple de la couleur sixième en première zone après réponse au palier 1; hors 1SA NF et 2 sur 1. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":280},{"target":"SEF-N121-1","prior":"SEF-V49-036","verdict":"revision","rule":"M05-red.base.repetition-simple-6-cartes","reason":"Redemande simple de la couleur sixième en première zone après réponse au palier 1; hors 1SA NF et 2 sur 1. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":281},{"target":"SEF-N132-1","prior":"SEF-048-1","verdict":"revision","rule":"M05-red.base.repetition-simple-6-cartes","reason":"Redemande simple de la couleur sixième en première zone après réponse au palier 1; hors 1SA NF et 2 sur 1. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":282},{"target":"SEF-N132-1","prior":"SEF-N121-1","verdict":"revision","rule":"M05-red.base.repetition-simple-6-cartes","reason":"Redemande simple de la couleur sixième en première zone après réponse au palier 1; hors 1SA NF et 2 sur 1. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":283},{"target":"SEF-N132-1","prior":"SEF-N133-2","verdict":"revision","rule":"M05-red.base.repetition-simple-6-cartes","reason":"Redemande simple de la couleur sixième en première zone après réponse au palier 1; hors 1SA NF et 2 sur 1. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":284},{"target":"SEF-N132-1","prior":"SEF-V410-003","verdict":"revision","rule":"M05-red.base.repetition-simple-6-cartes","reason":"Redemande simple de la couleur sixième en première zone après réponse au palier 1; hors 1SA NF et 2 sur 1. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":285},{"target":"SEF-N132-1","prior":"SEF-V49-036","verdict":"revision","rule":"M05-red.base.repetition-simple-6-cartes","reason":"Redemande simple de la couleur sixième en première zone après réponse au palier 1; hors 1SA NF et 2 sur 1. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":286},{"target":"SEF-N133-2","prior":"SEF-048-1","verdict":"revision","rule":"M05-red.base.repetition-simple-6-cartes","reason":"Redemande simple de la couleur sixième en première zone après réponse au palier 1; hors 1SA NF et 2 sur 1. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":287},{"target":"SEF-N133-2","prior":"SEF-N121-1","verdict":"revision","rule":"M05-red.base.repetition-simple-6-cartes","reason":"Redemande simple de la couleur sixième en première zone après réponse au palier 1; hors 1SA NF et 2 sur 1. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":288},{"target":"SEF-N133-2","prior":"SEF-N132-1","verdict":"revision","rule":"M05-red.base.repetition-simple-6-cartes","reason":"Redemande simple de la couleur sixième en première zone après réponse au palier 1; hors 1SA NF et 2 sur 1. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":289},{"target":"SEF-N133-2","prior":"SEF-V410-003","verdict":"revision","rule":"M05-red.base.repetition-simple-6-cartes","reason":"Redemande simple de la couleur sixième en première zone après réponse au palier 1; hors 1SA NF et 2 sur 1. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":290},{"target":"SEF-N133-2","prior":"SEF-V49-036","verdict":"revision","rule":"M05-red.base.repetition-simple-6-cartes","reason":"Redemande simple de la couleur sixième en première zone après réponse au palier 1; hors 1SA NF et 2 sur 1. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":291},{"target":"SEF-PN26-M1-001","prior":"SEF-PN26-M1-002","verdict":"revision","rule":"M05-ouv.mineure.egalite-3-3","reason":"En ouverture, 3-3 en mineures, 12–14 H sans majeure cinquième : 1♣, pas de différence de décision. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":292},{"target":"SEF-PN26-M1-001","prior":"SEF-Q400-A-009","verdict":"revision","rule":"M05-ouv.mineure.egalite-3-3","reason":"En ouverture, 3-3 en mineures, 12–14 H sans majeure cinquième : 1♣, pas de différence de décision. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":293},{"target":"SEF-PN26-M1-002","prior":"SEF-PN26-M1-001","verdict":"revision","rule":"M05-ouv.mineure.egalite-3-3","reason":"En ouverture, 3-3 en mineures, 12–14 H sans majeure cinquième : 1♣, pas de différence de décision. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":294},{"target":"SEF-PN26-M1-002","prior":"SEF-Q400-A-009","verdict":"revision","rule":"M05-ouv.mineure.egalite-3-3","reason":"En ouverture, 3-3 en mineures, 12–14 H sans majeure cinquième : 1♣, pas de différence de décision. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":295},{"target":"SEF-PN26-M1-004","prior":"SEF-N008-2","verdict":"revision","rule":"M05-ouv.mineure.egalite-4-4","reason":"En ouverture, 4-4 en mineures, zone minimale sans majeure cinquième : 1♦, indépendamment de la qualité. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":296},{"target":"SEF-Q26-M1-010","prior":"SEF-020-1","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":297},{"target":"SEF-Q26-M1-010","prior":"SEF-EDITORIAL-S2-V2-08","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":298},{"target":"SEF-Q26-M1-010","prior":"SEF-N031-2","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":299},{"target":"SEF-Q26-M1-010","prior":"SEF-Q400-A-035","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":300},{"target":"SEF-Q26-M1-010","prior":"SEF-Q685-A-036","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":301},{"target":"SEF-Q26-M1-010","prior":"SEF-Q685-A-037","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":302},{"target":"SEF-Q26-M1-010","prior":"V2-M1-030","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":303},{"target":"SEF-Q26-M1-010","prior":"V2-M1-031","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":304},{"target":"SEF-Q26-M2-008","prior":"SEF-Q685-B-102","verdict":"revision","rule":"M05-sa2.texas.reponse.avec-3-atouts","reason":"Sur Texas après 2SA, rectification dans la majeure avec au moins trois atouts. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":305},{"target":"SEF-Q400-A-009","prior":"SEF-PN26-M1-001","verdict":"revision","rule":"M05-ouv.mineure.egalite-3-3","reason":"En ouverture, 3-3 en mineures, 12–14 H sans majeure cinquième : 1♣, pas de différence de décision. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":306},{"target":"SEF-Q400-A-009","prior":"SEF-PN26-M1-002","verdict":"revision","rule":"M05-ouv.mineure.egalite-3-3","reason":"En ouverture, 3-3 en mineures, 12–14 H sans majeure cinquième : 1♣, pas de différence de décision. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":307},{"target":"SEF-Q400-A-010","prior":"SEF-N008-2","verdict":"revision","rule":"M05-ouv.mineure.egalite-4-4","reason":"En ouverture, 4-4 en mineures, zone minimale sans majeure cinquième : 1♦, indépendamment de la qualité. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":308},{"target":"SEF-Q400-A-010","prior":"SEF-PN26-M1-004","verdict":"revision","rule":"M05-ouv.mineure.egalite-4-4","reason":"En ouverture, 4-4 en mineures, zone minimale sans majeure cinquième : 1♦, indépendamment de la qualité. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":309},{"target":"SEF-Q400-A-035","prior":"SEF-N031-2","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":310},{"target":"SEF-Q400-A-035","prior":"SEF-Q685-A-036","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":311},{"target":"SEF-Q400-A-035","prior":"SEF-Q685-A-037","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":312},{"target":"SEF-Q400-A-035","prior":"V2-M1-030","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":313},{"target":"SEF-Q400-A-035","prior":"V2-M1-031","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":314},{"target":"SEF-Q400-A-052","prior":"SEF-044-1","verdict":"revision","rule":"M05-red.base.1SA-premiere-zone","reason":"Redemande régulière 12–14 H, sans fit majeur établi; ne pas inverser le contraste 5 contre 6 cartes. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":315},{"target":"SEF-Q400-A-052","prior":"SEF-N117-1","verdict":"revision","rule":"M05-red.base.1SA-premiere-zone","reason":"Redemande régulière 12–14 H, sans fit majeur établi; ne pas inverser le contraste 5 contre 6 cartes. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":316},{"target":"SEF-Q400-A-052","prior":"SEF-N124-1","verdict":"revision","rule":"M05-red.base.1SA-premiere-zone","reason":"Redemande régulière 12–14 H, sans fit majeur établi; ne pas inverser le contraste 5 contre 6 cartes. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":317},{"target":"SEF-Q400-A-052","prior":"SEF-V49-018","verdict":"revision","rule":"M05-red.base.1SA-premiere-zone","reason":"Redemande régulière 12–14 H, sans fit majeur établi; ne pas inverser le contraste 5 contre 6 cartes. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":318},{"target":"SEF-Q400-A-072","prior":"SEF-Q685-A-129","verdict":"revision","rule":"M05-second.base.apres-soutien-passe","reason":"Sur soutien simple de l’ouvreur, passer avec force insuffisante pour inviter. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":319},{"target":"SEF-Q400-A-072","prior":"SEF-V411-021","verdict":"revision","rule":"M05-second.base.apres-soutien-passe","reason":"Sur soutien simple de l’ouvreur, passer avec force insuffisante pour inviter. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":320},{"target":"SEF-Q400-A-072","prior":"SEF-V49-022","verdict":"revision","rule":"M05-second.base.apres-soutien-passe","reason":"Sur soutien simple de l’ouvreur, passer avec force insuffisante pour inviter. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":321},{"target":"SEF-Q685-A-036","prior":"SEF-020-1","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":322},{"target":"SEF-Q685-A-036","prior":"SEF-EDITORIAL-S2-V2-08","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":323},{"target":"SEF-Q685-A-036","prior":"SEF-N031-2","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":324},{"target":"SEF-Q685-A-036","prior":"SEF-Q26-M1-010","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":325},{"target":"SEF-Q685-A-036","prior":"SEF-Q400-A-035","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":326},{"target":"SEF-Q685-A-036","prior":"SEF-Q685-A-037","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":327},{"target":"SEF-Q685-A-036","prior":"V2-M1-030","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":328},{"target":"SEF-Q685-A-036","prior":"V2-M1-031","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":329},{"target":"SEF-Q685-A-037","prior":"SEF-020-1","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":330},{"target":"SEF-Q685-A-037","prior":"SEF-EDITORIAL-S2-V2-08","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":331},{"target":"SEF-Q685-A-037","prior":"SEF-N031-2","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":332},{"target":"SEF-Q685-A-037","prior":"SEF-Q26-M1-010","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":333},{"target":"SEF-Q685-A-037","prior":"SEF-Q400-A-035","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":334},{"target":"SEF-Q685-A-037","prior":"SEF-Q685-A-036","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":335},{"target":"SEF-Q685-A-037","prior":"V2-M1-030","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":336},{"target":"SEF-Q685-A-037","prior":"V2-M1-031","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":337},{"target":"SEF-Q685-A-129","prior":"SEF-Q400-A-072","verdict":"revision","rule":"M05-second.base.apres-soutien-passe","reason":"Sur soutien simple de l’ouvreur, passer avec force insuffisante pour inviter. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":338},{"target":"SEF-Q685-A-129","prior":"SEF-V411-021","verdict":"revision","rule":"M05-second.base.apres-soutien-passe","reason":"Sur soutien simple de l’ouvreur, passer avec force insuffisante pour inviter. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":339},{"target":"SEF-Q685-A-129","prior":"SEF-V49-022","verdict":"revision","rule":"M05-second.base.apres-soutien-passe","reason":"Sur soutien simple de l’ouvreur, passer avec force insuffisante pour inviter. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":340},{"target":"SEF-Q685-A-170","prior":"SEF-V423-002","verdict":"revision","rule":"M05-apres_fit.essai.suite.cible.accepte","reason":"Acceptation de l’essai de manche ciblé avec complément et haut de zone. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":341},{"target":"SEF-Q685-B-102","prior":"SEF-Q26-M2-008","verdict":"revision","rule":"M05-sa2.texas.reponse.avec-3-atouts","reason":"Sur Texas après 2SA, rectification dans la majeure avec au moins trois atouts. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":342},{"target":"SEF-Q685-B-106","prior":"SEF-L23-006","verdict":"revision","rule":"M05-sa2.texas.reponse.sans-3-atouts","reason":"Sur Texas après 2SA, 3SA sans troisième atout. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":343},{"target":"SEF-V3-002-1","prior":"SEF-V3-004-1","verdict":"revision","rule":"M05-sa1.stayman.suite.manche-avec-fit","reason":"Conclure à la manche sur un fit majeur confirmé par Stayman et la force suffisante. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":344},{"target":"SEF-V3-004-1","prior":"SEF-V3-002-1","verdict":"revision","rule":"M05-sa1.stayman.suite.manche-avec-fit","reason":"Conclure à la manche sur un fit majeur confirmé par Stayman et la force suffisante. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":345},{"target":"SEF-V410-003","prior":"SEF-048-1","verdict":"revision","rule":"M05-red.base.repetition-simple-6-cartes","reason":"Redemande simple de la couleur sixième en première zone après réponse au palier 1; hors 1SA NF et 2 sur 1. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":346},{"target":"SEF-V410-003","prior":"SEF-N121-1","verdict":"revision","rule":"M05-red.base.repetition-simple-6-cartes","reason":"Redemande simple de la couleur sixième en première zone après réponse au palier 1; hors 1SA NF et 2 sur 1. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":347},{"target":"SEF-V410-003","prior":"SEF-N132-1","verdict":"revision","rule":"M05-red.base.repetition-simple-6-cartes","reason":"Redemande simple de la couleur sixième en première zone après réponse au palier 1; hors 1SA NF et 2 sur 1. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":348},{"target":"SEF-V410-003","prior":"SEF-N133-2","verdict":"revision","rule":"M05-red.base.repetition-simple-6-cartes","reason":"Redemande simple de la couleur sixième en première zone après réponse au palier 1; hors 1SA NF et 2 sur 1. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":349},{"target":"SEF-V410-003","prior":"SEF-V49-036","verdict":"revision","rule":"M05-red.base.repetition-simple-6-cartes","reason":"Redemande simple de la couleur sixième en première zone après réponse au palier 1; hors 1SA NF et 2 sur 1. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":350},{"target":"SEF-V411-006","prior":"SEF-V412-001","verdict":"revision","rule":"M05-red.base.soutien-a-saut","reason":"Soutien à saut de la majeure quatrième du répondant en deuxième zone (17–19 HLD). Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":351},{"target":"SEF-V411-021","prior":"SEF-Q400-A-072","verdict":"revision","rule":"M05-second.base.apres-soutien-passe","reason":"Sur soutien simple de l’ouvreur, passer avec force insuffisante pour inviter. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":352},{"target":"SEF-V411-021","prior":"SEF-Q685-A-129","verdict":"revision","rule":"M05-second.base.apres-soutien-passe","reason":"Sur soutien simple de l’ouvreur, passer avec force insuffisante pour inviter. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":353},{"target":"SEF-V411-021","prior":"SEF-V49-022","verdict":"revision","rule":"M05-second.base.apres-soutien-passe","reason":"Sur soutien simple de l’ouvreur, passer avec force insuffisante pour inviter. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":354},{"target":"SEF-V412-001","prior":"SEF-V411-006","verdict":"revision","rule":"M05-red.base.soutien-a-saut","reason":"Soutien à saut de la majeure quatrième du répondant en deuxième zone (17–19 HLD). Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":355},{"target":"SEF-V416-006","prior":"SEF-V423-003","verdict":"revision","rule":"M05-apres_fit.essai.suite.cible.refuse","reason":"Refus de l’essai de manche dans une couleur avec soutien minimum et absence de complément. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":356},{"target":"SEF-V416-006","prior":"V2-M3-034","verdict":"revision","rule":"M05-apres_fit.essai.suite.cible.refuse","reason":"Refus de l’essai de manche dans une couleur avec soutien minimum et absence de complément. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":357},{"target":"SEF-V423-002","prior":"SEF-Q685-A-170","verdict":"revision","rule":"M05-apres_fit.essai.suite.cible.accepte","reason":"Acceptation de l’essai de manche ciblé avec complément et haut de zone. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":358},{"target":"SEF-V423-003","prior":"SEF-V416-006","verdict":"revision","rule":"M05-apres_fit.essai.suite.cible.refuse","reason":"Refus de l’essai de manche dans une couleur avec soutien minimum et absence de complément. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":359},{"target":"SEF-V423-003","prior":"V2-M3-034","verdict":"revision","rule":"M05-apres_fit.essai.suite.cible.refuse","reason":"Refus de l’essai de manche dans une couleur avec soutien minimum et absence de complément. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":360},{"target":"SEF-V49-018","prior":"SEF-044-1","verdict":"revision","rule":"M05-red.base.1SA-premiere-zone","reason":"Redemande régulière 12–14 H, sans fit majeur établi; ne pas inverser le contraste 5 contre 6 cartes. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":361},{"target":"SEF-V49-018","prior":"SEF-N117-1","verdict":"revision","rule":"M05-red.base.1SA-premiere-zone","reason":"Redemande régulière 12–14 H, sans fit majeur établi; ne pas inverser le contraste 5 contre 6 cartes. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":362},{"target":"SEF-V49-018","prior":"SEF-N124-1","verdict":"revision","rule":"M05-red.base.1SA-premiere-zone","reason":"Redemande régulière 12–14 H, sans fit majeur établi; ne pas inverser le contraste 5 contre 6 cartes. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":363},{"target":"SEF-V49-018","prior":"SEF-Q400-A-052","verdict":"revision","rule":"M05-red.base.1SA-premiere-zone","reason":"Redemande régulière 12–14 H, sans fit majeur établi; ne pas inverser le contraste 5 contre 6 cartes. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":364},{"target":"SEF-V49-022","prior":"SEF-Q400-A-072","verdict":"revision","rule":"M05-second.base.apres-soutien-passe","reason":"Sur soutien simple de l’ouvreur, passer avec force insuffisante pour inviter. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":365},{"target":"SEF-V49-022","prior":"SEF-Q685-A-129","verdict":"revision","rule":"M05-second.base.apres-soutien-passe","reason":"Sur soutien simple de l’ouvreur, passer avec force insuffisante pour inviter. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":366},{"target":"SEF-V49-022","prior":"SEF-V411-021","verdict":"revision","rule":"M05-second.base.apres-soutien-passe","reason":"Sur soutien simple de l’ouvreur, passer avec force insuffisante pour inviter. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":367},{"target":"SEF-V49-036","prior":"SEF-048-1","verdict":"revision","rule":"M05-red.base.repetition-simple-6-cartes","reason":"Redemande simple de la couleur sixième en première zone après réponse au palier 1; hors 1SA NF et 2 sur 1. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":368},{"target":"SEF-V49-036","prior":"SEF-N121-1","verdict":"revision","rule":"M05-red.base.repetition-simple-6-cartes","reason":"Redemande simple de la couleur sixième en première zone après réponse au palier 1; hors 1SA NF et 2 sur 1. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":369},{"target":"SEF-V49-036","prior":"SEF-N132-1","verdict":"revision","rule":"M05-red.base.repetition-simple-6-cartes","reason":"Redemande simple de la couleur sixième en première zone après réponse au palier 1; hors 1SA NF et 2 sur 1. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":370},{"target":"SEF-V49-036","prior":"SEF-N133-2","verdict":"revision","rule":"M05-red.base.repetition-simple-6-cartes","reason":"Redemande simple de la couleur sixième en première zone après réponse au palier 1; hors 1SA NF et 2 sur 1. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":371},{"target":"SEF-V49-036","prior":"SEF-V410-003","verdict":"revision","rule":"M05-red.base.repetition-simple-6-cartes","reason":"Redemande simple de la couleur sixième en première zone après réponse au palier 1; hors 1SA NF et 2 sur 1. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":372},{"target":"V2-M1-030","prior":"SEF-020-1","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":373},{"target":"V2-M1-030","prior":"SEF-EDITORIAL-S2-V2-08","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":374},{"target":"V2-M1-030","prior":"SEF-N031-2","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":375},{"target":"V2-M1-030","prior":"SEF-Q26-M1-010","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":376},{"target":"V2-M1-030","prior":"SEF-Q400-A-035","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":377},{"target":"V2-M1-030","prior":"SEF-Q685-A-036","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":378},{"target":"V2-M1-030","prior":"SEF-Q685-A-037","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":379},{"target":"V2-M1-030","prior":"V2-M1-031","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":380},{"target":"V2-M1-031","prior":"SEF-020-1","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":381},{"target":"V2-M1-031","prior":"SEF-EDITORIAL-S2-V2-08","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":382},{"target":"V2-M1-031","prior":"SEF-N031-2","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":383},{"target":"V2-M1-031","prior":"SEF-Q26-M1-010","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":384},{"target":"V2-M1-031","prior":"SEF-Q400-A-035","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":385},{"target":"V2-M1-031","prior":"SEF-Q685-A-036","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":386},{"target":"V2-M1-031","prior":"SEF-Q685-A-037","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":387},{"target":"V2-M1-031","prior":"V2-M1-030","verdict":"revision","rule":"M05-mineur.soutien.simple-irregulier","reason":"Soutien simple non forcing dans une mineure avec jeu irrégulier et force limitée; la mineure et la courte changent sans modifier la règle. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":388},{"target":"V2-M3-034","prior":"SEF-V416-006","verdict":"revision","rule":"M05-apres_fit.essai.suite.cible.refuse","reason":"Refus de l’essai de manche dans une couleur avec soutien minimum et absence de complément. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":389},{"target":"V2-M3-034","prior":"SEF-V423-003","verdict":"revision","rule":"M05-apres_fit.essai.suite.cible.refuse","reason":"Refus de l’essai de manche dans une couleur avec soutien minimum et absence de complément. Antécédent M05 qualifié sur cartes effectives, direction respectée.","pair":390},{"target":"SEF-Q26-M2-017","prior":"SEF-L32-004","verdict":"revision","rule":"quantitatif_max","reason":"17 H réguliers, maximum de 1SA, acceptation du 4SA quantitatif sans fit à 6SA; quatre cartes en mineure ou en majeure sans incidence sur cette décision. Audit VP3 S65.","pair":391}],"fingerprints":{"SEF-001-2":"[\"SEF-001-2\",[[\"R\",\"D\",\"3\"],[\"A\",\"D\",\"6\"],[\"V\",\"5\",\"4\",\"2\"],[\"A\",\"8\",\"4\"]],16,[3,3,4,3],[],\"1SA\",[\"1SA\",\"1♣\",\"1♦\",\"2SA\"],\"Vous êtes donneur. Personne n’a encore enchéri. Quelle est votre décision ?\",\"16 H réguliers → 1SA (15–17 H).\"]","SEF-002-3":"[\"SEF-002-3\",[[\"A\",\"R\",\"8\",\"6\"],[\"D\",\"8\",\"5\"],[\"R\",\"10\",\"6\"],[\"R\",\"6\",\"5\"]],15,[4,3,3,3],[],\"1SA\",[\"1SA\",\"1♠\",\"1♣\",\"2SA\"],\"Vous êtes donneur. Personne n’a encore enchéri. Quelle est votre décision ?\",\"15 H réguliers → 1SA (15–17 H).\"]","SEF-003-1":"[\"SEF-003-1\",[[\"R\",\"V\",\"6\"],[\"7\",\"4\"],[\"A\",\"R\",\"D\",\"8\",\"4\"],[\"A\",\"6\",\"3\"]],17,[3,2,5,3],[],\"1SA\",[\"1SA\",\"1♦\",\"2SA\",\"Passe\"],\"Vous êtes donneur. Personne n’a encore enchéri. Quelle est votre décision ?\",\"17 H réguliers, cinq Carreaux → 1SA (15–17 H), malgré la mineure cinquième.\"]","SEF-003-2":"[\"SEF-003-2\",[[\"10\",\"9\",\"7\"],[\"A\",\"V\"],[\"A\",\"D\",\"8\",\"7\",\"4\"],[\"R\",\"V\",\"2\"]],15,[3,2,5,3],[],\"1SA\",[\"1SA\",\"1♦\",\"2SA\",\"Passe\"],\"Vous êtes donneur. Personne n’a encore enchéri. Quelle est votre décision ?\",\"15 H réguliers, cinq Carreaux → 1SA (15–17 H), malgré la mineure cinquième.\"]","SEF-004-1":"[\"SEF-004-1\",[[\"R\",\"V\",\"10\",\"4\"],[\"R\",\"D\",\"3\"],[\"A\",\"D\",\"6\"],[\"A\",\"D\",\"7\"]],21,[4,3,3,3],[],\"2SA\",[\"1SA\",\"1♠\",\"2SA\",\"2♣\"],\"Vous êtes donneur. Personne n’a encore enchéri. Quelle est votre décision ?\",\"21 H réguliers → 2SA (20–21 H).\"]","SEF-007-1":"[\"SEF-007-1\",[[\"9\",\"7\"],[\"A\",\"V\",\"7\",\"4\",\"3\"],[\"R\",\"V\",\"7\",\"2\"],[\"R\",\"10\"]],12,[2,5,4,2],[],\"1♥\",[\"1SA\",\"1♥\",\"1♦\",\"Passe\"],\"Vous êtes donneur. Personne n’a encore enchéri. Quelle est votre décision ?\",\"12 H et cinq Cœurs : ouverture de 1♥.\"]","SEF-013-1":"[\"SEF-013-1\",[[\"V\",\"9\",\"8\",\"3\"],[\"R\",\"10\",\"4\"],[\"R\",\"8\",\"4\"],[\"8\",\"5\",\"2\"]],7,[4,3,3,3],[],\"Passe\",[\"1SA\",\"1♠\",\"1♣\",\"Passe\"],\"Vous êtes donneur. Personne n’a encore enchéri. Quelle est votre décision ?\",\"7 H réguliers → Passe (seuil d’ouverture : 12 H ou 13 HL).\"]","SEF-015-1":"[\"SEF-015-1\",[[\"9\",\"5\",\"2\"],[\"R\",\"10\",\"9\",\"3\"],[\"R\",\"D\",\"10\"],[\"8\",\"4\",\"2\"]],8,[3,4,3,3],[\"Partenaire : 1♣\"],\"1♥\",[\"1SA\",\"1♥\",\"2♣\",\"Passe\"],\"Votre partenaire ouvre de 1♣ et les adversaires passent. Quelle est votre réponse selon le SEF ?\",\"8 H, quatre ♥ → 1♥, recherche du fit majeur, forcing un tour et illimitée pour un répondant non passé.\"]","SEF-019-1":"[\"SEF-019-1\",[[\"R\",\"7\",\"4\",\"3\",\"2\"],[\"R\",\"3\"],[\"10\",\"7\",\"5\"],[\"D\",\"10\",\"7\"]],8,[5,2,3,3],[\"Partenaire : 1♣\"],\"1♠\",[\"1SA\",\"1♠\",\"2♣\",\"Passe\"],\"Votre partenaire ouvre de 1♣ et les adversaires passent. Quelle est votre réponse selon le SEF ?\",\"8 H, cinq ♠ (9 HL) → 1♠, recherche prioritaire du fit majeur, forcing un tour pour un répondant non passé.\"]","SEF-020-1":"[\"SEF-020-1\",[[\"R\",\"9\",\"2\"],[\"5\"],[\"8\",\"7\",\"3\"],[\"D\",\"V\",\"9\",\"8\",\"6\",\"4\"]],6,[3,1,3,6],[\"Partenaire : 1♣\"],\"2♣\",[\"1SA\",\"2♣\",\"3♣\",\"Passe\"],\"Votre partenaire ouvre de 1♣, les adversaires passent. Quelle est votre réponse ?\",\"6 H, six ♣, singleton ♥ : 10 HLD sur fit minimal, sans recompter la longueur d’atout → 2♣, soutien simple (6–10 HLD), NF.\"]","SEF-020-3":"[\"SEF-020-3\",[[\"10\",\"3\",\"2\"],[\"D\",\"9\"],[\"A\",\"10\",\"2\"],[\"10\",\"7\",\"6\",\"5\",\"2\"]],6,[3,2,3,5],[\"Partenaire : 1♣\"],\"1SA\",[\"1SA\",\"2♣\",\"3♣\",\"Passe\"],\"Votre partenaire ouvre de 1♣ et les adversaires passent. Quelle est votre réponse selon le SEF ?\",\"6 H réguliers (3–2–3–5), sans majeure quatrième ni quatre ♦ → 1SA limité de recours ; cinq ♣ n’imposent pas le soutien.\"]","SEF-026-1":"[\"SEF-026-1\",[[\"5\",\"4\",\"2\"],[\"A\",\"6\",\"3\",\"2\"],[\"V\",\"10\",\"2\"],[\"R\",\"7\",\"2\"]],8,[3,4,3,3],[\"Partenaire : 1♥\"],\"2♥\",[\"1SA\",\"1♠\",\"2♥\",\"Passe\"],\"Votre partenaire ouvre de 1♥ et les adversaires passent. Quelle est votre réponse ?\",\"Quatre ♥ : 8 H + 2 D (neuvième atout) = 10 HLD → 2♥, maximum du soutien simple ; soutien invitant dès 11 HLD.\"]","SEF-026-3":"[\"SEF-026-3\",[[\"10\",\"8\",\"6\"],[\"D\",\"9\",\"6\",\"5\"],[\"V\",\"10\",\"7\"],[\"R\",\"5\",\"4\"]],6,[3,4,3,3],[\"Partenaire : 1♥\"],\"2♥\",[\"1SA\",\"1♠\",\"2♥\",\"Passe\"],\"Votre partenaire ouvre de 1♥ et les adversaires passent. Quelle est votre réponse ?\",\"Quatre ♥ : 6 H + 2 D (neuvième atout) = 8 HLD → 2♥, soutien simple (6–10 HLD).\"]","SEF-027-2":"[\"SEF-027-2\",[[\"10\",\"9\",\"8\",\"3\"],[\"D\",\"V\",\"10\"],[\"V\",\"10\",\"9\",\"7\"],[\"D\",\"3\"]],6,[4,3,4,2],[\"Partenaire : 1♠\"],\"2♠\",[\"1SA\",\"2♠\",\"3♠\",\"Passe\"],\"Votre partenaire ouvre de 1♠ et les adversaires passent. Quelle est votre réponse ?\",\"Quatre ♠ : 6 H + 2 D (neuvième atout) + 1 D (doubleton ♣) = 9 HLD → 2♠ ; 3♠ surestimerait la force.\"]","SEF-028-1":"[\"SEF-028-1\",[[\"10\",\"6\",\"5\"],[\"V\",\"6\",\"5\"],[\"A\",\"V\",\"7\",\"2\"],[\"D\",\"4\",\"2\"]],8,[3,3,4,3],[\"Partenaire : 1♠\"],\"2♠\",[\"1SA\",\"2♠\",\"3♠\",\"Passe\"],\"Votre partenaire ouvre de 1♠ et les adversaires passent. Quelle est votre réponse ?\",\"8 H et trois ♠ face aux cinq promis (8 HLD) → 2♠, soutien simple avec trois atouts au moins.\"]","SEF-029-2":"[\"SEF-029-2\",[[\"9\",\"8\",\"7\"],[\"9\",\"6\",\"4\",\"3\"],[\"V\",\"9\",\"5\"],[\"10\",\"9\",\"4\"]],1,[3,4,3,3],[\"Partenaire : 1♥\"],\"Passe\",[\"1SA\",\"2♥\",\"3♥\",\"Passe\"],\"Votre partenaire ouvre de 1♥ et les adversaires passent. Quelle est votre réponse ?\",\"Quatre ♥ : 1 H + 2 D (neuvième atout) = 3 HLD → Passe, force insuffisante malgré le fit neuvième.\"]","SEF-030-1":"[\"SEF-030-1\",[[\"D\",\"4\",\"2\"],[\"8\",\"7\",\"3\"],[\"V\",\"10\",\"5\",\"2\"],[\"9\",\"8\",\"4\"]],3,[3,3,4,3],[\"Partenaire : 1♠\"],\"Passe\",[\"1SA\",\"2♠\",\"3♠\",\"Passe\"],\"Votre partenaire ouvre de 1♠ et les adversaires passent. Quelle est votre réponse ?\",\"3 H réguliers et trois ♠ → Passe : force insuffisante pour 2♠ malgré le fit.\"]","SEF-031-1":"[\"SEF-031-1\",[[\"10\",\"9\",\"6\"],[\"10\",\"7\",\"6\"],[\"D\",\"V\",\"8\",\"3\"],[\"R\",\"10\",\"5\"]],6,[3,3,4,3],[\"Partenaire : 1SA\"],\"Passe\",[\"2SA\",\"2♣\",\"2♦\",\"Passe\"],\"Votre partenaire ouvre de 1SA (15–17 H) et les adversaires passent. Quelle est votre réponse selon le SEF ?\",\"6 H réguliers face à 15–17 H, soit 21–23 H → Passe, sans perspective de manche.\"]","SEF-033-1":"[\"SEF-033-1\",[[\"6\",\"5\",\"4\"],[\"9\",\"5\",\"4\"],[\"A\",\"7\",\"3\",\"2\"],[\"A\",\"D\",\"8\"]],10,[3,3,4,3],[\"Partenaire : 1SA\"],\"3SA\",[\"2SA\",\"2♣\",\"3SA\",\"Passe\"],\"Votre partenaire ouvre de 1SA (15–17 H) et les adversaires passent. Quelle est votre réponse selon le SEF ?\",\"10 H sans majeure quatrième, au moins 25 H face à 1SA → 3SA.\"]","SEF-034-1":"[\"SEF-034-1\",[[\"10\",\"7\",\"6\",\"2\"],[\"A\",\"V\",\"4\"],[\"7\",\"4\",\"2\"],[\"R\",\"V\",\"4\"]],9,[4,3,3,3],[\"Partenaire : 1SA\"],\"2♣\",[\"2SA\",\"2♣\",\"2♥\",\"3SA\"],\"Votre partenaire ouvre de 1SA (15–17 H) et les adversaires passent. Quelle est votre réponse selon le SEF ?\",\"9 H et quatre ♠ → 2♣ Stayman, recherche du fit 4–4 avant l’invitation à la majeure ou à SA.\"]","SEF-038-1":"[\"SEF-038-1\",[[\"D\",\"7\",\"6\",\"3\",\"2\"],[\"D\",\"10\",\"9\"],[\"D\",\"9\",\"6\"],[\"9\",\"6\"]],6,[5,3,3,2],[\"Partenaire : 1SA\"],\"2♥\",[\"2♠\",\"2♥\",\"2♦\",\"Passe\"],\"Votre partenaire ouvre de 1SA (15–17 H) et les adversaires passent. Quelle est votre réponse selon le SEF ?\",\"6 H et cinq ♠ → 2♥ Texas ♠, puis Passe sur 2♠, partielle jouée par l’ouvreur.\"]","SEF-039-2":"[\"SEF-039-2\",[[\"V\",\"9\",\"6\"],[\"A\",\"10\",\"5\",\"3\",\"2\"],[\"R\",\"10\",\"4\"],[\"D\",\"6\"]],10,[3,5,3,2],[\"Partenaire : 1SA\"],\"2♦\",[\"2♣\",\"2♥\",\"2♦\",\"3SA\"],\"Votre partenaire ouvre de 1SA (15–17 H) et les adversaires passent. Quelle est votre réponse selon le SEF ?\",\"10 H et cinq ♥ → 2♦ Texas ♥, puis 3SA sur 2♥ ; 4♥ avec au moins trois atouts chez l’ouvreur, sinon 3SA.\"]","SEF-044-1":"[\"SEF-044-1\",[[\"V\",\"9\",\"5\"],[\"R\",\"D\",\"4\"],[\"A\",\"6\",\"3\"],[\"D\",\"10\",\"9\",\"6\"]],12,[3,3,3,4],[\"Vous : 1♣\",\"Partenaire : 1♠\"],\"1SA\",[\"1SA\",\"2SA\",\"2♠\",\"2♣\"],\"Vous avez ouvert de 1♣ et votre partenaire a répondu 1♠. Quelle est votre redemande ?\",\"12 H réguliers, trois Piques, fit non assuré → 1SA (12–14 H).\"]","SEF-045-1":"[\"SEF-045-1\",[[\"9\",\"6\",\"5\"],[\"A\",\"R\",\"9\"],[\"A\",\"D\",\"9\",\"7\"],[\"R\",\"D\",\"8\"]],18,[3,3,4,3],[\"Vous : 1♦\",\"Partenaire : 1♠\"],\"2SA\",[\"1SA\",\"2SA\",\"2♠\",\"2♦\"],\"Vous avez ouvert de 1♦ et votre partenaire a répondu 1♠. Quelle est votre redemande ?\",\"18 H réguliers, trois Piques → 2SA à saut (18–19 H), plutôt que 1SA (12–14 H).\"]","SEF-050-2":"[\"SEF-050-2\",[[\"R\",\"9\",\"7\",\"6\",\"5\",\"3\"],[\"D\",\"3\"],[\"A\",\"6\",\"3\"],[\"A\",\"4\"]],13,[6,2,3,2],[\"Vous : 1♠\",\"Partenaire : 1SA\"],\"2♠\",[\"2SA\",\"2♠\",\"2♥\",\"3♠\"],\"Vous avez ouvert de 1♠ et votre partenaire a répondu 1SA. Quelle est votre redemande ? (En SEF, la réponse de 1SA est non forcing.)\",\"13 H, six Piques après 1SA non forcing → 2♠, répétition simple ; 3♠ montrerait davantage de force.\"]","SEF-052-1":"[\"SEF-052-1\",[[\"8\",\"6\",\"2\"],[\"D\",\"V\",\"9\",\"6\",\"4\"],[\"V\",\"9\",\"6\"],[\"A\",\"4\"]],8,[3,5,3,2],[\"Partenaire : 1♣\",\"Vous : 1♥\",\"Partenaire : 1SA\"],\"2♥\",[\"2SA\",\"2♥\",\"3SA\",\"Passe\"],\"Après 1♣ – 1♥ – 1SA, c'est à vous de reparler. Quelle est votre enchère selon le SEF ?\",\"8 H, cinq Cœurs face à 12–14 H réguliers → 2♥, proposition de partielle non forcing.\"]","SEF-052-3":"[\"SEF-052-3\",[[\"V\",\"6\",\"3\"],[\"R\",\"9\",\"8\",\"6\",\"2\"],[\"9\",\"8\",\"4\"],[\"D\",\"7\"]],6,[3,5,3,2],[\"Partenaire : 1♣\",\"Vous : 1♥\",\"Partenaire : 1SA\"],\"2♥\",[\"2SA\",\"2♣\",\"2♥\",\"Passe\"],\"Après 1♣ – 1♥ – 1SA, c'est à vous de reparler. Quelle est votre enchère selon le SEF ?\",\"6 H, cinq Cœurs face à 12–14 H → 2♥, partielle non forcing ; avec quatre Cœurs seulement et une main régulière, Passe serait préférable.\"]","SEF-C-006":"[\"SEF-C-006\",[[\"V\",\"9\",\"3\"],[\"D\",\"8\",\"4\",\"2\"],[\"R\",\"7\",\"5\"],[\"10\",\"8\",\"4\"]],6,[3,4,3,3],[\"Partenaire : 1♠\"],\"2♠\",[\"1SA\",\"2♠\",\"3♠\",\"Passe\"],\"Votre partenaire ouvre de 1♠ et les adversaires passent. Quelle est votre réponse selon le SEF ?\",\"Trois ♠ face aux cinq promis, 6 HLD → 2♠, minimum du soutien simple (6–10 HLD).\"]","SEF-C2-002":"[\"SEF-C2-002\",[[\"A\",\"V\",\"10\",\"9\",\"6\"],[\"7\",\"4\"],[\"R\",\"D\",\"8\",\"5\"],[\"D\",\"9\"]],12,[5,2,4,2],[\"Adversaire : 1SA (15-17 H)\"],\"2♠\",[\"2♠\",\"2♣\",\"2♦\",\"3♦\"],\"L'adversaire ouvre de 1SA (15–17 H). Vous jouez le Multi-Landy retenu dans le parcours QPJB. Personne n'est vulnérable. Quelle est votre enchère ?\",\"12 H, cinq ♠ et quatre ♦ → 2♠ Multi-Landy, bicolore ♠–mineure ; 2♦ décrirait une majeure sixième seule.\"]","SEF-C2-007":"[\"SEF-C2-007\",[[\"R\",\"V\",\"10\",\"9\",\"5\"],[\"D\",\"V\",\"10\",\"9\",\"7\"],[\"A\",\"4\"],[\"6\"]],11,[5,5,2,1],[\"Adversaire : 1♦\"],\"2♦\",[\"2SA\",\"2♥\",\"2♦\",\"Contre\"],\"L'adversaire ouvre de 1♦. Vous jouez les Michaels précisés ; vulnérabilité favorable. Quelle est votre intervention ?\",\"Deux majeures cinquièmes → 2♦, cue-bid Michaël précisé sur 1♦, montrant les deux majeures.\"]","SEF-EDITORIAL-S1-V15-20H":"[\"SEF-EDITORIAL-S1-V15-20H\",[[\"A\",\"D\",\"4\"],[\"R\",\"7\",\"3\"],[\"A\",\"D\",\"9\",\"5\"],[\"A\",\"V\",\"6\"]],20,[3,3,4,3],[],\"2SA\",[\"1SA\",\"1♥\",\"1♦\",\"2SA\"],\"Vous êtes donneur en première position. Personne n’a encore enchéri. Quelle est votre décision ?\",\"20 H réguliers, sans majeure cinquième → 2SA (20–21 H).\"]","SEF-EDITORIAL-S1-V5-07":"[\"SEF-EDITORIAL-S1-V5-07\",[[\"R\",\"V\",\"8\",\"4\"],[\"D\",\"9\",\"7\",\"3\"],[\"A\",\"8\",\"5\"],[\"V\",\"6\"]],11,[4,4,3,2],[],\"Passe\",[\"1SA\",\"1♣\",\"1♦\",\"Passe\"],\"Vous êtes donneur en première position. Personne n’a encore enchéri. Quelle est votre décision ?\",\"11 H réguliers, sans point L → Passe (seuil : 12 H ou 13 HL).\"]","SEF-EDITORIAL-S2-V2-08":"[\"SEF-EDITORIAL-S2-V2-08\",[[\"A\",\"8\",\"4\"],[\"R\"],[\"V\",\"10\",\"7\",\"6\",\"3\"],[\"10\",\"8\",\"6\",\"3\"]],8,[3,1,5,4],[\"Partenaire : 1♦\",\"Adversaire : Passe\"],\"2♦\",[\"1SA\",\"1♠\",\"2♦\",\"Passe\"],\"Le partenaire ouvre de 1♦, les adversaires passent. Quelle réponse ?\",\"8 H, cinq ♦ et singleton ♥ → 2♦ plutôt que 1SA : soutien de la mineure dans une main irrégulière.\"]","SEF-L01-D-04":"[\"SEF-L01-D-04\",[[\"A\",\"R\",\"7\"],[\"D\",\"10\",\"9\",\"6\",\"5\"],[\"D\",\"8\",\"4\"],[\"9\",\"8\"]],11,[3,5,3,2],[\"Partenaire : 1SA (15–17 H)\",\"Adversaire : 2♠ (naturel)\",\"Vous : 3♦ (Texas Cœur)\",\"Partenaire : 3♥ (rectification du Texas)\"],\"3SA\",[\"3SA\",\"4SA\",\"4♥\",\"Passe\"],\"Vous jouez le Rubensohl. Quelle manche proposez-vous ?\",\"11 H, cinq ♥ et arrêt ♠ → 3SA après rectification obligatoire du Texas faible ou fort ; l’ouvreur pourra corriger à 4♥ avec le fit.\"]","SEF-L17-009":"[\"SEF-L17-009\",[[\"A\",\"D\",\"10\",\"9\",\"5\"],[\"R\",\"V\",\"6\"],[\"A\",\"8\",\"4\"],[\"7\",\"3\"]],14,[5,3,3,2],[\"Partenaire : 1♣\",\"Vous : 1♠\",\"Partenaire : 2♣\",\"Vous : 2♦ (troisième couleur forcing)\",\"Partenaire : 2♠ (trois cartes à Pique)\"],\"4♠\",[\"2SA\",\"3♠\",\"3♣\",\"4♠\"],\"Les adversaires passent. Quelle est votre enchère avec la main affichée ?\",\"14 H, cinq Piques face aux trois révélés par la troisième couleur forcing → 4♠ : fit huitième et force de manche.\"]","SEF-L25-003":"[\"SEF-L25-003\",[[\"R\",\"V\",\"6\"],[\"A\",\"10\",\"9\",\"4\"],[\"R\",\"D\",\"8\"],[\"A\",\"8\",\"3\"]],17,[3,4,3,3],[\"Vous : 1SA (15–17 H)\",\"Adversaire : Passe\",\"Partenaire : 2♣ (Stayman)\",\"Adversaire : Contre (d'entame, indiquant des Trèfles)\"],\"2♥\",[\"2♥\",\"2♦\",\"Passe\",\"Surcontre\"],\"Après votre 1SA, le Stayman du partenaire est contré pour l'entame Trèfle. Quelle est votre enchère selon le traitement QPJB ?\",\"Quatre ♥ et l’As de ♣ → 2♥ sur Stayman contré pour recevoir l’entame ♣. Sans arrêt ♣, Passe (accord QPJB).\"]","SEF-L27-002":"[\"SEF-L27-002\",[[\"A\",\"R\",\"D\",\"10\",\"9\"],[\"3\"],[\"A\",\"R\",\"7\",\"5\"],[\"V\",\"6\",\"5\"]],17,[5,1,4,3],[\"Adversaire : 1♥ (ouverture naturelle)\"],\"1♠\",[\"1♠\",\"2♠\",\"Contre\",\"Passe\"],\"L’adversaire de droite ouvre de 1♥. Quelle intervention choisissez-vous ?\",\"18 HL et cinq beaux ♠ → 1♠ naturel, possible jusqu’à 18 HL (SEF 2024). Contre toute distribution dès 19 HL ; 2♠ à saut ne montre pas cette force.\"]","SEF-L32-004":"[\"SEF-L32-004\",[[\"A\",\"R\",\"7\",\"4\"],[\"D\",\"10\",\"8\"],[\"R\",\"V\",\"9\"],[\"A\",\"8\",\"2\"]],17,[4,3,3,3],[\"Vous : 1SA (ouverture, 15–17 H)\",\"Adversaire : Passe\",\"Partenaire : 4SA (quantitatif, sans fit agréé)\",\"Adversaire : Passe\"],\"6SA\",[\"5SA\",\"6SA\",\"6♠\",\"Passe\"],\"Les adversaires passent. Quelle est votre enchère avec la main affichée ?\",\"17 H réguliers, maximum de 1SA → 6SA sur 4SA quantitatif, sans atout fixé ni Blackwood.\"]","SEF-L37-004":"[\"SEF-L37-004\",[[\"R\",\"D\",\"6\"],[\"A\",\"V\",\"9\",\"5\"],[\"9\",\"8\"],[\"A\",\"V\",\"7\",\"4\"]],15,[3,4,2,4],[\"Vous : 1SA (ouverture de 15–17 H)\",\"Adversaire : Passe\",\"Partenaire : 3♣ (Texas pour les Carreaux)\",\"Adversaire : Passe\"],\"3♦\",[\"3SA\",\"3♦\",\"4♦\",\"Passe\"],\"Après votre ouverture de 1SA et le Texas Carreau du partenaire, quelle est votre redemande ?\",\"Deux ♦ seulement → 3♦, rectification obligatoire du Texas ♦, sans modulation contrairement au Texas ♣.\"]","SEF-N011-2":"[\"SEF-N011-2\",[[\"8\",\"3\"],[\"A\",\"8\",\"7\",\"2\"],[\"A\",\"D\",\"4\"],[\"A\",\"8\",\"4\",\"2\"]],14,[2,4,3,4],[],\"1♣\",[\"1SA\",\"1♣\",\"1♥\",\"Passe\"],\"Vous êtes donneur en première position. Personne n'a encore enchéri. Quelle est votre décision ?\",\"14 H sans majeure cinquième → 1♣, meilleure mineure (quatre ♣ contre trois ♦).\"]","SEF-N012-1":"[\"SEF-N012-1\",[[\"A\",\"V\",\"8\",\"2\"],[\"A\",\"10\",\"9\",\"3\"],[\"10\",\"2\"],[\"A\",\"V\",\"3\"]],14,[4,4,2,3],[],\"1♣\",[\"1SA\",\"1♣\",\"1♥\",\"1♦\"],\"Vous êtes donneur en première position. Personne n'a encore enchéri. Quelle est votre décision ?\",\"14 H réguliers sans majeure cinquième → 1♣, meilleure mineure (trois ♣ contre deux ♦).\"]","SEF-N017-2":"[\"SEF-N017-2\",[[\"A\",\"R\",\"2\"],[\"10\",\"9\",\"6\"],[\"D\",\"8\",\"7\",\"5\"],[\"A\",\"D\",\"5\"]],15,[3,3,4,3],[],\"1SA\",[\"1SA\",\"1♣\",\"1♦\",\"2SA\"],\"Vous êtes donneur en première position. Personne n'a encore enchéri. Quelle est votre décision ?\",\"15 H réguliers → 1SA (15–17 H).\"]","SEF-N018-3":"[\"SEF-N018-3\",[[\"A\",\"V\",\"8\",\"7\"],[\"A\",\"R\",\"10\",\"8\"],[\"A\",\"V\",\"7\"],[\"3\",\"2\"]],17,[4,4,3,2],[],\"1SA\",[\"1SA\",\"1♥\",\"1♦\",\"2SA\"],\"Vous êtes donneur en première position. Personne n'a encore enchéri. Quelle est votre décision ?\",\"17 H réguliers, deux majeures quatrièmes → 1SA (15–17 H).\"]","SEF-N019-1":"[\"SEF-N019-1\",[[\"A\",\"D\"],[\"R\",\"8\",\"6\"],[\"R\",\"V\",\"8\",\"5\",\"2\"],[\"R\",\"V\",\"5\"]],17,[2,3,5,3],[],\"1SA\",[\"1SA\",\"1♦\",\"2SA\",\"Passe\"],\"Vous êtes donneur en première position. Personne n'a encore enchéri. Quelle est votre décision ?\",\"17 H réguliers, cinq Carreaux → 1SA (15–17 H), malgré la mineure cinquième.\"]","SEF-N023-1":"[\"SEF-N023-1\",[[\"10\",\"9\"],[\"R\",\"D\",\"V\",\"6\",\"4\"],[\"9\",\"5\",\"4\",\"2\"],[\"5\",\"4\"]],6,[2,5,4,2],[],\"Passe\",[\"1♥\",\"1♦\",\"2♥\",\"Passe\"],\"Vous êtes donneur en première position. Personne n'a encore enchéri. Quelle est votre décision ?\",\"6 H, cinq Cœurs (7 HL) → Passe, sous le seuil d’ouverture au palier de un.\"]","SEF-N025-1":"[\"SEF-N025-1\",[[\"D\",\"7\",\"6\",\"5\"],[\"10\",\"4\",\"2\"],[\"9\",\"8\",\"4\"],[\"A\",\"D\",\"8\"]],8,[4,3,3,3],[\"Partenaire : 1♣\"],\"1♠\",[\"1SA\",\"1♠\",\"2♣\",\"Passe\"],\"Votre partenaire ouvre de 1♣ et les adversaires passent. Quelle est votre réponse selon le SEF ?\",\"8 H, quatre ♠ → 1♠ naturel, recherche du fit majeur, forcing un tour pour un répondant non passé.\"]","SEF-N041-2":"[\"SEF-N041-2\",[[\"A\",\"8\",\"2\"],[\"D\",\"V\",\"10\"],[\"D\",\"V\"],[\"9\",\"8\",\"5\",\"4\",\"3\"]],10,[3,3,2,5],[\"Partenaire : 1♦\"],\"1SA\",[\"1SA\",\"2♣\",\"2♦\",\"Passe\"],\"Votre partenaire ouvre de 1♦ et les adversaires passent. Quelle est votre réponse selon le SEF ?\",\"10 H, cinq ♣ (11 HL), sans majeure quatrième → 1SA limité ; 2♣ exige 11 H ou 12 HL.\"]","SEF-N046-3":"[\"SEF-N046-3\",[[\"R\",\"2\"],[\"D\",\"V\",\"10\"],[\"D\",\"8\",\"7\",\"6\",\"4\"],[\"V\",\"6\",\"4\"]],9,[2,3,5,3],[\"Partenaire : 1♣\"],\"1♦\",[\"1SA\",\"1♦\",\"2♣\",\"Passe\"],\"Votre partenaire ouvre de 1♣ et les adversaires passent. Quelle est votre réponse selon le SEF ?\",\"9 H, cinq ♦ (10 HL), sans majeure quatrième → 1♦ naturel, forcing un tour pour un répondant non passé.\"]","SEF-N048-1":"[\"SEF-N048-1\",[[\"V\",\"5\",\"3\"],[\"D\",\"8\",\"7\"],[\"D\",\"V\",\"9\",\"4\"],[\"D\",\"9\",\"8\"]],8,[3,3,4,3],[\"Partenaire : 1♥\"],\"2♥\",[\"1SA\",\"2SA\",\"2♥\",\"Passe\"],\"Votre partenaire ouvre de 1♥ et les adversaires passent. Quelle est votre réponse ?\",\"8 H et trois ♥ (8 HLD) → 2♥, soutien simple (trois atouts au moins, 6–10 HLD).\"]","SEF-N048-3":"[\"SEF-N048-3\",[[\"D\",\"8\",\"2\"],[\"7\",\"5\",\"3\"],[\"A\",\"7\",\"5\",\"4\"],[\"10\",\"9\",\"8\"]],6,[3,3,4,3],[\"Partenaire : 1♥\"],\"2♥\",[\"1SA\",\"2♥\",\"3♥\",\"Passe\"],\"Votre partenaire ouvre de 1♥ et les adversaires passent. Quelle est votre réponse ?\",\"Trois ♥ face aux cinq promis, 6 HLD → 2♥, minimum du soutien simple (6–10 HLD).\"]","SEF-N049-3":"[\"SEF-N049-3\",[[\"7\",\"2\"],[\"R\",\"10\",\"9\",\"5\"],[\"D\",\"10\",\"9\",\"8\"],[\"D\",\"9\",\"5\"]],7,[2,4,4,3],[\"Partenaire : 1♥\"],\"2♥\",[\"1SA\",\"2♥\",\"3♥\",\"Passe\"],\"Votre partenaire ouvre de 1♥ et les adversaires passent. Quelle est votre réponse ?\",\"7 H, quatre ♥ (+2 D) et doubleton ♠ (+1 D) = 10 HLD → 2♥, maximum du soutien simple (6–10 HLD).\"]","SEF-N050-2":"[\"SEF-N050-2\",[[\"A\",\"10\",\"7\"],[\"D\",\"9\",\"7\",\"3\"],[\"10\",\"4\",\"2\"],[\"9\",\"7\",\"6\"]],6,[3,4,3,3],[\"Partenaire : 1♥\"],\"2♥\",[\"1SA\",\"2SA\",\"2♥\",\"Passe\"],\"Votre partenaire ouvre de 1♥ et les adversaires passent. Quelle est votre réponse ?\",\"6 H et quatre ♥, main 3–4–3–3 : 8 HLD (+2 D pour le neuvième atout) → 2♥, soutien simple.\"]","SEF-N053-1":"[\"SEF-N053-1\",[[\"9\",\"7\",\"4\"],[\"D\",\"6\",\"5\"],[\"R\",\"9\",\"7\",\"5\"],[\"D\",\"7\",\"4\"]],7,[3,3,4,3],[\"Partenaire : 1♠\"],\"2♠\",[\"1SA\",\"2SA\",\"2♠\",\"Passe\"],\"Votre partenaire ouvre de 1♠ et les adversaires passent. Quelle est votre réponse ?\",\"Trois ♠ face aux cinq promis, 7 HLD → 2♠, soutien simple (6–10 HLD).\"]","SEF-N055-1":"[\"SEF-N055-1\",[[\"V\",\"10\",\"5\",\"4\"],[\"10\",\"9\",\"8\"],[\"A\",\"D\",\"5\"],[\"V\",\"9\",\"4\"]],8,[4,3,3,3],[\"Partenaire : 1♠\"],\"2♠\",[\"1SA\",\"2♠\",\"3♠\",\"Passe\"],\"Votre partenaire ouvre de 1♠ et les adversaires passent. Quelle est votre réponse selon le SEF ?\",\"8 H et quatre ♠ (+2 D pour le neuvième atout) = 10 HLD → 2♠, maximum du soutien simple ; 3♠ invite dès 11 HLD.\"]","SEF-N056-1":"[\"SEF-N056-1\",[[\"V\",\"6\",\"2\"],[\"8\",\"6\",\"4\"],[\"R\",\"D\",\"9\",\"8\"],[\"R\",\"D\",\"7\"]],11,[3,3,4,3],[\"Partenaire : 1♠\"],\"2SA\",[\"1SA\",\"2SA\",\"2♠\",\"Passe\"],\"Votre partenaire ouvre de 1♠ en première position et les adversaires passent. Vous n’avez pas encore parlé. Quelle est votre réponse selon le SEF ?\",\"11 H réguliers et trois ♠ (11 HLD) → 2SA fitté, proposition de manche avec trois atouts (11–12 HLD).\"]","SEF-N057-2":"[\"SEF-N057-2\",[[\"V\",\"7\",\"3\"],[\"9\",\"7\",\"6\"],[\"V\",\"9\",\"5\",\"3\"],[\"8\",\"7\",\"2\"]],2,[3,3,4,3],[\"Partenaire : 1♠\"],\"Passe\",[\"2SA\",\"2♠\",\"3♠\",\"Passe\"],\"Votre partenaire ouvre de 1♠ et les adversaires passent. Quelle est votre réponse selon le SEF ?\",\"2 H réguliers et trois ♠ → Passe : seuil de 6 HLD non atteint malgré le fit.\"]","SEF-N068-1":"[\"SEF-N068-1\",[[\"10\",\"5\",\"4\"],[\"V\",\"10\"],[\"V\",\"9\",\"4\",\"3\"],[\"9\",\"8\",\"6\",\"4\"]],2,[3,2,4,4],[\"Partenaire : 1♥\"],\"Passe\",[\"1SA\",\"1♠\",\"2♣\",\"Passe\"],\"Votre partenaire ouvre de 1♥ et les adversaires passent. Quelle est votre réponse selon le SEF ?\",\"2 H : force insuffisante pour répondre à 1♥.\"]","SEF-N069-1":"[\"SEF-N069-1\",[[\"V\",\"9\",\"5\",\"4\"],[\"V\",\"3\"],[\"8\",\"5\",\"2\"],[\"10\",\"9\",\"5\",\"2\"]],2,[4,2,3,4],[\"Partenaire : 1♥\"],\"Passe\",[\"1SA\",\"1♠\",\"2♣\",\"Passe\"],\"Votre partenaire ouvre de 1♥ et les adversaires passent. Quelle est votre réponse selon le SEF ?\",\"2 H et quatre ♠ → Passe : force insuffisante pour répondre à 1♥, malgré la majeure quatrième.\"]","SEF-N084-1":"[\"SEF-N084-1\",[[\"V\",\"9\"],[\"V\",\"10\",\"4\",\"3\",\"2\"],[\"A\",\"D\",\"9\"],[\"R\",\"10\",\"5\"]],11,[2,5,3,3],[\"Partenaire : 1SA\"],\"2♦\",[\"2♠\",\"2♣\",\"2♦\",\"Passe\"],\"Votre partenaire ouvre de 1SA (15–17 H) et les adversaires passent. Quelle est votre réponse selon le SEF ?\",\"11 H et cinq ♥ → 2♦ Texas ♥, puis 3SA sur 2♥ ; l’ouvreur choisit 4♥ avec au moins trois atouts.\"]","SEF-N090-1":"[\"SEF-N090-1\",[[\"5\",\"4\",\"2\"],[\"A\",\"D\",\"4\"],[\"8\",\"6\",\"3\"],[\"R\",\"10\",\"6\",\"5\"]],9,[3,3,3,4],[\"Partenaire : 1SA\"],\"2SA\",[\"2SA\",\"2♣\",\"3SA\",\"Passe\"],\"Votre partenaire ouvre de 1SA (15–17 H) et les adversaires passent. Quelle est votre réponse selon le SEF ?\",\"9 H face à 15–17 H (24–26 H cumulés), sans majeure quatrième ni cinquième → 2SA, invitation ; l’ouvreur juge son jeu.\"]","SEF-N101-3":"[\"SEF-N101-3\",[[\"R\",\"10\",\"9\",\"7\"],[\"10\",\"9\",\"7\"],[\"R\",\"V\",\"10\"],[\"10\",\"7\",\"3\"]],7,[4,3,3,3],[\"Partenaire : 2SA\"],\"3♣\",[\"3SA\",\"3♣\",\"3♥\",\"3♦\"],\"Votre partenaire ouvre de 2SA (20–21 H) et les adversaires passent. Quelle est votre réponse selon le SEF ?\",\"7 H et quatre ♠ face à 20–21 H → 3♣ Stayman, recherche du fit 4–4 avant le choix de la manche.\"]","SEF-N104-1":"[\"SEF-N104-1\",[[\"9\",\"3\",\"2\"],[\"R\",\"10\",\"9\",\"6\",\"3\"],[\"D\",\"8\",\"2\"],[\"7\",\"5\"]],5,[3,5,3,2],[\"Partenaire : 2SA\"],\"3♦\",[\"3SA\",\"3♣\",\"3♥\",\"3♦\"],\"Votre partenaire ouvre de 2SA (20–21 H) et les adversaires passent. Quelle est votre réponse selon le SEF ?\",\"5 H, cinq Cœurs face à 20–21 H → 3♦ Texas Cœur. En SEF 2024, 3♥ garantit au moins trois atouts ; 3SA nie ce soutien.\"]","SEF-N106-1":"[\"SEF-N106-1\",[[\"R\",\"D\",\"2\"],[\"R\",\"V\",\"9\",\"6\"],[\"10\",\"6\",\"4\"],[\"D\",\"V\",\"3\"]],12,[3,4,3,3],[\"Vous : 1♣\",\"Partenaire : 1♥\"],\"2♥\",[\"1SA\",\"1♠\",\"2♣\",\"2♥\"],\"Vous avez ouvert et votre partenaire a répondu au palier de 1. Quelle est votre redemande ?\",\"Fit Cœur 4–4, 12 HLD → 2♥, soutien simple (12–16 HLD), prioritaire sur 1SA (12–14 H).\"]","SEF-PN26-M1-004":"[\"SEF-PN26-M1-004\",[[\"A\",\"8\",\"4\"],[\"R\",\"6\"],[\"V\",\"9\",\"7\",\"3\"],[\"A\",\"D\",\"10\",\"5\"]],14,[3,2,4,4],[],\"1♦\",[\"1SA\",\"1♣\",\"1♦\",\"Passe\"],\"Vous êtes donneur. Personne n’a encore enchéri. Quelle est votre décision ?\",\"14 H, sans majeure cinquième, mineures 4–4 → 1♦, même avec de meilleurs Trèfles.\"]","SEF-PN26-M1-005":"[\"SEF-PN26-M1-005\",[[\"D\",\"9\",\"7\",\"4\"],[\"R\",\"8\",\"5\"],[\"D\",\"7\",\"3\"],[\"9\",\"6\",\"2\"]],7,[4,3,3,3],[\"Partenaire : 1♥\"],\"2♥\",[\"1SA\",\"1♠\",\"2♥\",\"Passe\"],\"Votre partenaire ouvre de 1♥ en première position et les adversaires passent. Quelle est votre réponse ?\",\"7 H, trois ♥ et quatre ♠ → 2♥ : le soutien simple du fit ♥ connu prime sur la recherche d’un fit ♠.\"]","SEF-PN26-M1-006":"[\"SEF-PN26-M1-006\",[[\"D\",\"9\",\"7\",\"4\"],[\"R\",\"8\"],[\"D\",\"7\",\"3\",\"2\"],[\"9\",\"6\",\"2\"]],7,[4,2,4,3],[\"Partenaire : 1♥\"],\"1♠\",[\"1SA\",\"1♠\",\"2♥\",\"Passe\"],\"Votre partenaire ouvre de 1♥ en première position et les adversaires passent. Quelle est votre réponse ?\",\"7 H, deux ♥ et quatre ♠ → 1♠ naturel, forcing un tour pour un répondant non passé, faute de fit ♥ garanti.\"]","SEF-PN26-M1-011":"[\"SEF-PN26-M1-011\",[[\"9\",\"4\"],[\"8\",\"6\"],[\"D\",\"V\",\"10\",\"9\",\"7\",\"5\",\"3\"],[\"8\",\"2\"]],3,[2,2,7,2],[\"Partenaire : 1SA (15–17 H)\",\"Adversaire : Passe\"],\"3♣\",[\"2♠\",\"2♦\",\"3♣\",\"Passe\"],\"Votre partenaire ouvre de 1SA (15–17 H), sans intervention. Quelle est votre première réponse ?\",\"3 H et sept ♦ → 3♣ Texas ♦, puis Passe sur 3♦, sans ambition de manche.\"]","SEF-PN26-M1-021":"[\"SEF-PN26-M1-021\",[[\"R\",\"8\",\"4\"],[\"D\",\"9\",\"5\"],[\"9\",\"7\",\"3\",\"2\"],[\"8\",\"6\",\"4\"]],5,[3,3,4,3],[\"Partenaire : 1♥\"],\"Passe\",[\"1SA\",\"2♥\",\"3♥\",\"Passe\"],\"Votre partenaire ouvre de 1♥ en première position et les adversaires passent. Quelle est votre réponse ?\",\"Trois ♥ et 5 HLD → Passe, à un point du seuil de 6 HLD du soutien simple.\"]","SEF-PN26-M1-022":"[\"SEF-PN26-M1-022\",[[\"A\",\"8\",\"4\"],[\"R\",\"V\",\"5\"],[\"D\",\"9\",\"7\"],[\"D\",\"8\",\"6\",\"4\"]],12,[3,3,3,4],[\"Partenaire : 1♥\"],\"2SA\",[\"1SA\",\"2SA\",\"2♥\",\"3♥\"],\"Votre partenaire ouvre de 1♥ en première position et les adversaires passent. Quelle est votre réponse ?\",\"12 HLD et exactement trois ♥ → 2SA fitté (11–12 HLD) : 3♥ exige quatre atouts et 2♥ sous-évalue la main.\"]","SEF-PN26-M1-023":"[\"SEF-PN26-M1-023\",[[\"8\",\"5\"],[\"A\",\"9\",\"4\"],[\"R\",\"8\",\"6\",\"3\"],[\"D\",\"V\",\"7\",\"2\"]],10,[2,3,4,4],[\"Partenaire : 1♥\"],\"2SA\",[\"1SA\",\"2SA\",\"2♥\",\"3♥\"],\"Votre partenaire ouvre de 1♥ en première position et les adversaires passent. Quelle est votre réponse ?\",\"10 H, trois ♥ et doubleton ♠ (+1 D) = 11 HLD → 2SA fitté, au-dessus du maximum de 10 HLD du soutien simple.\"]","SEF-PN26-M1-034":"[\"SEF-PN26-M1-034\",[[\"R\",\"8\",\"6\",\"4\"],[\"D\",\"7\",\"3\"],[\"9\",\"5\"],[\"8\",\"7\",\"4\",\"2\"]],5,[4,3,2,4],[\"Partenaire : 2SA\"],\"3♣\",[\"3SA\",\"3♣\",\"3♥\",\"Passe\"],\"Votre partenaire ouvre de 2SA (20–21 H) et les adversaires passent. Quelle est votre réponse ?\",\"5 H face à 20–21 H, quatre ♠, force de manche → 3♣ Stayman pour le fit 4–4 ; le Texas exige cinq ♠.\"]","SEF-PN26-M1-036":"[\"SEF-PN26-M1-036\",[[\"A\",\"8\",\"3\"],[\"R\",\"V\",\"9\",\"4\"],[\"A\",\"7\",\"2\"],[\"A\",\"8\",\"5\"]],16,[3,4,3,3],[\"Partenaire : 4SA (Blackwood 5 clés)\"],\"5♦\",[\"5♠\",\"5♣\",\"5♥\",\"5♦\"],\"Atout Cœur agréé. Votre partenaire interroge à 4SA, Blackwood cinq clés, réponses 30–41. Quelle est votre réponse ?\",\"Atout Cœur : trois As (♠, ♦, ♣) et ♥R, soit quatre clés → 5♦ en 30–41 (1 ou 4). Seuls les quatre As et le Roi d’atout comptent.\"]","SEF-Q26-M1-002":"[\"SEF-Q26-M1-002\",[[\"D\",\"9\",\"7\",\"6\",\"4\"],[\"R\",\"8\",\"2\"],[\"A\",\"V\",\"3\"],[\"V\",\"5\"]],11,[5,3,3,2],[],\"Passe\",[\"1SA\",\"1♠\",\"2♠\",\"Passe\"],\"Vous êtes donneur en première position. Personne n'a encore enchéri. Quelle est votre décision ?\",\"En première position, 11 H et cinq Piques (12 HL) : force insuffisante pour ouvrir au palier de un → Passe.\"]","SEF-Q26-M1-003":"[\"SEF-Q26-M1-003\",[[\"A\",\"9\",\"4\"],[\"D\",\"8\",\"6\",\"3\"],[\"R\",\"7\",\"2\"],[\"D\",\"8\",\"5\"]],11,[3,4,3,3],[],\"Passe\",[\"1SA\",\"1♣\",\"1♥\",\"Passe\"],\"Vous êtes donneur en première position. Personne n'a encore enchéri. Quelle est votre décision ?\",\"11 H réguliers → Passe, sous le seuil de 12 H ou 13 HL.\"]","SEF-Q26-M1-004":"[\"SEF-Q26-M1-004\",[[\"V\",\"9\",\"3\"],[\"D\",\"8\",\"7\",\"4\",\"2\"],[\"A\",\"R\",\"6\"],[\"V\",\"8\"]],11,[3,5,3,2],[\"Adversaire : Passe\"],\"Passe\",[\"1♥\",\"1♦\",\"2♥\",\"Passe\"],\"Deuxième position, tous vulnérables. Appliquez les seuils usuels d’ouverture.\",\"En deuxième position, 11 H, cinq Cœurs (12 HL) → Passe (seuil : 12 H ou 13 HL). Après Passe du partenaire, les critères tactiques diffèrent.\"]","SEF-Q26-M1-010":"[\"SEF-Q26-M1-010\",[[\"R\",\"8\",\"4\"],[\"6\"],[\"A\",\"9\",\"7\",\"5\",\"3\"],[\"10\",\"8\",\"4\",\"2\"]],7,[3,1,5,4],[\"Partenaire : 1♦\"],\"2♦\",[\"1SA\",\"2♦\",\"3♦\",\"Passe\"],\"Votre partenaire ouvre de 1♦ et les adversaires passent. Quelle est votre réponse ?\",\"7 H, cinq ♦, singleton ♥ : 9 HLD sur fit minimal, sans recompter la longueur d’atout → 2♦, soutien simple (6–10 HLD), NF.\"]","SEF-Q26-M2-006":"[\"SEF-Q26-M2-006\",[[\"A\",\"9\",\"4\"],[\"8\"],[\"R\",\"D\",\"V\",\"10\",\"9\",\"6\"],[\"R\",\"8\",\"3\"]],13,[3,1,6,3],[\"Partenaire : 1SA (15–17 H)\",\"Adversaire : Passe\"],\"3♣\",[\"2♠\",\"2♣\",\"3SA\",\"3♣\"],\"Votre partenaire ouvre 1SA. Vous avez une longue mineure et des valeurs de manche. Quelle première réponse décrit votre couleur avant de préciser votre courte ?\",\"13 H, six beaux ♦ et singleton ♥ → 3♣ Texas ♦.\"]","SEF-Q26-M2-014":"[\"SEF-Q26-M2-014\",[[\"8\",\"2\"],[\"9\",\"4\"],[\"7\",\"5\"],[\"A\",\"R\",\"D\",\"V\",\"10\",\"9\",\"8\"]],10,[2,2,2,7],[\"Vous : 3SA (gambling)\",\"Adversaire : Passe\",\"Partenaire : 4♣ (passe ou corrige)\",\"Adversaire : Passe\"],\"Passe\",[\"4SA\",\"4♥\",\"4♦\",\"Passe\"],\"Vous avez ouvert de 3SA gambling, montrant une mineure septième maîtresse. Votre partenaire annonce 4♣ passe ou corrige. Quelle est votre décision ?\",\"Sept ♣ maîtres → Passe sur 4♣ passe ou corrige après 3SA Gambling ; avec une longue ♦ maîtresse, l’ouvreur dirait 4♦.\"]","SEF-Q26-M5-005":"[\"SEF-Q26-M5-005\",[[\"D\",\"9\",\"8\",\"7\"],[\"R\",\"D\",\"10\",\"9\",\"6\",\"3\"],[\"V\",\"8\"],[\"7\"]],8,[4,6,2,1],[],\"Passe\",[\"1♥\",\"2♥\",\"3♥\",\"Passe\"],\"Vous êtes donneur en première position, non vulnérable contre vulnérables. Quelle décision prenez-vous ?\",\"8 H, six beaux ♥, mais quatre ♠ → Passe : en première ou deuxième position, le deux faible SEF évite de masquer l'autre majeure quatrième.\"]","SEF-Q26-M6-009":"[\"SEF-Q26-M6-009\",[[\"D\",\"10\",\"9\",\"4\"],[\"D\",\"8\",\"3\",\"2\"],[\"7\"],[\"A\",\"R\",\"8\",\"6\"]],11,[4,4,1,4],[\"Partenaire : 1♠\"],\"4♦\",[\"2SA\",\"3♠\",\"4♠\",\"4♦\"],\"Le partenaire ouvre de 1♠ et l'adversaire passe. Quelle réponse décrit le mieux votre main ?\",\"11 H, quatre Piques et singleton Carreau (15 HLD) → 4♦ Splinter, fit Pique et courte Carreau.\"]","SEF-Q400-A-010":"[\"SEF-Q400-A-010\",[[\"A\",\"8\"],[\"V\",\"7\",\"3\"],[\"9\",\"7\",\"5\",\"2\"],[\"A\",\"R\",\"D\",\"6\"]],14,[2,3,4,4],[],\"1♦\",[\"1SA\",\"1♣\",\"1♦\",\"Passe\"],\"Vous êtes donneur en première position. Personne n’a parlé. Quelle est votre ouverture selon le SEF ?\",\"14 H, mineures 4–4 → 1♦ (meilleure mineure), malgré des Trèfles nettement plus solides.\"]","SEF-Q400-A-022":"[\"SEF-Q400-A-022\",[[\"7\",\"4\"],[\"A\",\"R\",\"8\",\"6\",\"2\"],[\"R\",\"D\",\"10\",\"9\",\"4\"],[\"8\"]],12,[2,5,5,1],[],\"1♥\",[\"1SA\",\"1♥\",\"1♦\",\"Passe\"],\"Vous êtes donneur en première position. Personne n’a parlé. Quelle est votre ouverture selon le SEF ?\",\"12 H, ♥–♦ 5–5 → 1♥, couleur la plus chère à longueurs égales, puis les ♦.\"]","SEF-Q400-A-023":"[\"SEF-Q400-A-023\",[[\"R\",\"D\",\"10\",\"7\",\"2\"],[\"A\",\"8\",\"4\"],[\"D\",\"8\",\"3\"],[\"6\",\"5\"]],11,[5,3,3,2],[\"Adversaire : Passe\"],\"Passe\",[\"1SA\",\"1♠\",\"2♠\",\"Passe\"],\"Deuxième position. Appliquez les seuils usuels d’ouverture, sans dérogation tactique.\",\"En deuxième position, 11 H, cinq Piques (12 HL) → Passe selon le barème 12 H ou 13 HL. Une ouverture légère reste une décision de jugement.\"]","SEF-Q400-A-026":"[\"SEF-Q400-A-026\",[[\"A\",\"8\",\"3\"],[\"D\",\"9\",\"7\",\"4\"],[\"V\",\"6\",\"5\"],[\"8\",\"4\",\"2\"]],7,[3,4,3,3],[\"Partenaire : 1♣\"],\"1♥\",[\"1SA\",\"1♥\",\"2♣\",\"Passe\"],\"Les adversaires passent et vous n’avez pas passé avant cette séquence. Quelle est votre enchère selon le SEF ?\",\"7 H, quatre ♥ → 1♥ naturel, recherche prioritaire du fit majeur, forcing un tour pour un répondant non passé.\"]","SEF-Q400-A-032":"[\"SEF-Q400-A-032\",[[\"A\",\"8\",\"3\"],[\"V\",\"7\",\"2\"],[\"D\",\"9\",\"4\"],[\"9\",\"7\",\"5\",\"2\"]],7,[3,3,3,4],[\"Partenaire : 1♣\"],\"1SA\",[\"1SA\",\"2♣\",\"3♣\",\"Passe\"],\"Les adversaires passent et vous n’avez pas passé avant cette séquence. Quelle est votre enchère selon le SEF ?\",\"7 H réguliers, sans majeure quatrième ni quatre ♦ → 1SA, plus descriptif qu’un soutien ♣.\"]","SEF-Q400-A-035":"[\"SEF-Q400-A-035\",[[\"D\",\"8\",\"3\"],[\"7\"],[\"R\",\"V\",\"8\",\"5\",\"2\"],[\"V\",\"9\",\"6\",\"4\"]],7,[3,1,5,4],[\"Partenaire : 1♦\"],\"2♦\",[\"1SA\",\"2♣\",\"2♦\",\"3♦\"],\"Les adversaires passent et vous n’avez pas passé avant cette séquence. Quelle est votre enchère selon le SEF ?\",\"7 H, cinq ♦, singleton ♥ : 9 HLD sur fit minimal, sans recompter la longueur d’atout → 2♦, soutien simple (6–10 HLD), NF.\"]","SEF-Q400-A-037":"[\"SEF-Q400-A-037\",[[\"D\",\"9\",\"7\",\"4\"],[\"R\",\"8\",\"3\"],[\"A\",\"6\",\"2\"],[\"8\",\"5\",\"2\"]],9,[4,3,3,3],[\"Partenaire : 1♥\"],\"2♥\",[\"1SA\",\"1♠\",\"2♥\",\"Passe\"],\"Les adversaires passent et vous n’avez pas passé avant cette séquence. Quelle est votre enchère selon le SEF ?\",\"9 HLD, trois ♥ et quatre ♠ → 2♥, soutien simple prioritaire sur la recherche d’un fit ♠.\"]","SEF-Q400-A-044":"[\"SEF-Q400-A-044\",[[\"V\",\"8\",\"3\"],[\"D\",\"7\",\"4\"],[\"9\",\"7\",\"6\",\"2\"],[\"8\",\"5\",\"2\"]],3,[3,3,4,3],[\"Partenaire : 1♠\"],\"Passe\",[\"1SA\",\"2♠\",\"3♠\",\"Passe\"],\"Les adversaires passent et vous n’avez pas passé avant cette séquence. Quelle est votre enchère selon le SEF ?\",\"3 HLD et trois ♠ → Passe, faute des 6 HLD nécessaires au soutien simple.\"]","SEF-Q400-A-045":"[\"SEF-Q400-A-045\",[[\"8\",\"3\"],[\"D\",\"7\",\"4\"],[\"A\",\"9\",\"6\",\"2\"],[\"9\",\"8\",\"5\",\"2\"]],6,[2,3,4,4],[\"Partenaire : 1♥\"],\"2♥\",[\"1SA\",\"2♣\",\"2♥\",\"3♥\"],\"Les adversaires passent et vous n’avez pas passé avant cette séquence. Quelle est votre enchère selon le SEF ?\",\"6 H, trois ♥ et doubleton ♠ (+1 D) = 7 HLD → 2♥, soutien simple.\"]","SEF-Q400-A-046":"[\"SEF-Q400-A-046\",[[\"R\",\"9\",\"7\",\"4\"],[\"D\",\"8\",\"3\"],[\"V\",\"9\",\"6\",\"2\"],[\"8\",\"5\"]],6,[4,3,4,2],[\"Partenaire : 1♠\"],\"2♠\",[\"1SA\",\"2♠\",\"3♠\",\"Passe\"],\"Les adversaires passent et vous n’avez pas passé avant cette séquence. Quelle est votre enchère selon le SEF ?\",\"6 H, quatre ♠ (+2 D pour le neuvième atout) et doubleton ♣ (+1 D) = 9 HLD → 2♠, soutien simple.\"]","SEF-Q400-A-064":"[\"SEF-Q400-A-064\",[[\"D\",\"8\",\"3\"],[\"A\",\"R\",\"9\",\"4\"],[\"V\",\"6\",\"2\"],[\"D\",\"8\",\"5\"]],12,[3,4,3,3],[\"Vous : 1♣\",\"Partenaire : 1♦\"],\"1♥\",[\"1SA\",\"1♥\",\"2SA\",\"2♣\"],\"Les adversaires passent et vous n’avez pas passé avant cette séquence. Quelle est votre enchère selon le SEF ?\",\"12 H, quatre Cœurs après 1♣–1♦ → 1♥, majeure quatrième prioritaire sur 1SA.\"]","SEF-Q400-A-067":"[\"SEF-Q400-A-067\",[[\"D\",\"8\"],[\"A\",\"V\",\"9\",\"6\",\"2\"],[\"8\",\"5\"],[\"A\",\"R\",\"7\",\"4\"]],14,[2,5,2,4],[\"Vous : 1♥\",\"Partenaire : 1♠\"],\"2♣\",[\"1SA\",\"2SA\",\"2♣\",\"2♥\"],\"Les adversaires passent et vous n’avez pas passé avant cette séquence. Quelle est votre enchère selon le SEF ?\",\"14 H, cinq Cœurs, quatre Trèfles, deux Piques → 2♣, seconde couleur économique ; 2♥ suggérerait six Cœurs.\"]","SEF-Q400-A-075":"[\"SEF-Q400-A-075\",[[\"8\",\"3\"],[\"R\",\"V\",\"9\",\"7\",\"4\"],[\"D\",\"6\",\"2\"],[\"9\",\"8\",\"5\"]],6,[2,5,3,3],[\"Partenaire : 1♣\",\"Vous : 1♥\",\"Partenaire : 1SA\"],\"2♥\",[\"2SA\",\"2♣\",\"2♥\",\"Passe\"],\"Les adversaires passent et vous n’avez pas passé avant cette séquence. Quelle est votre enchère selon le SEF ?\",\"6 H, cinq Cœurs face à 12–14 H → 2♥, partielle naturelle non forcing.\"]","SEF-Q400-A-081":"[\"SEF-Q400-A-081\",[[\"A\",\"8\",\"3\"],[\"R\",\"V\",\"9\",\"6\",\"2\"],[\"D\",\"7\",\"4\"],[\"D\",\"5\"]],12,[3,5,3,2],[\"Vous : 1♥\",\"Partenaire : 2♥\"],\"Passe\",[\"2SA\",\"3♥\",\"4♥\",\"Passe\"],\"Les adversaires passent et vous n’avez pas passé avant cette séquence. Quelle est votre enchère selon le SEF ?\",\"12 H et cinq Cœurs, ouverture minimale face à 6–10 HLD → Passe sur 2♥.\"]","SEF-Q400-A-096":"[\"SEF-Q400-A-096\",[[\"A\",\"8\",\"3\"],[\"D\",\"7\",\"4\"],[\"R\",\"V\",\"6\",\"2\"],[\"V\",\"8\",\"5\"]],11,[3,3,4,3],[\"Partenaire : 1♥\"],\"2SA\",[\"2SA\",\"2♥\",\"3♥\",\"Passe\"],\"Les adversaires passent et vous n’avez pas passé avant cette séquence. Quelle est votre enchère selon le SEF ?\",\"11 HLD et exactement trois ♥ → 2SA fitté, invitant à la manche ; 3♥ promettrait quatre atouts.\"]","SEF-Q400-A-097":"[\"SEF-Q400-A-097\",[[\"R\",\"8\",\"3\"],[\"A\",\"V\",\"7\"],[\"D\",\"6\",\"2\"],[\"D\",\"9\",\"5\",\"4\"]],12,[3,3,3,4],[\"Partenaire : 1♥\"],\"2SA\",[\"1SA\",\"2SA\",\"2♥\",\"3♥\"],\"Les adversaires passent et vous n’avez pas passé avant cette séquence. Quelle est votre enchère selon le SEF ?\",\"12 HLD et exactement trois ♥ → 2SA fitté, maximum de la zone invitante (11–12 HLD).\"]","SEF-Q400-A-099":"[\"SEF-Q400-A-099\",[[\"R\",\"8\",\"3\"],[\"A\",\"V\",\"9\",\"6\",\"2\"],[\"D\",\"7\",\"4\"],[\"D\",\"5\"]],12,[3,5,3,2],[\"Vous : 1♥\",\"Partenaire : 2SA (fitté, 3 atouts, 11–12 HLD)\"],\"3♥\",[\"3SA\",\"3♣\",\"3♥\",\"4♥\"],\"Après votre ouverture de 1♥, le partenaire annonce 2SA fitté (trois atouts, 11–12 HLD). Si vous jugez votre ouverture minimale insuffisante pour accepter, quelle redemande exprime ce refus ?\",\"12 H et main peu offensive → 3♥, refus du 2SA fitté ; 4♥ l’accepterait. Le choix dépend aussi des honneurs utiles, pas du seul total en H.\"]","SEF-Q400-B-002":"[\"SEF-Q400-B-002\",[[\"R\",\"7\",\"3\"],[\"A\",\"V\",\"6\"],[\"A\",\"D\",\"10\",\"8\",\"4\"],[\"V\",\"2\"]],15,[3,3,5,2],[],\"1SA\",[\"1SA\",\"1♥\",\"1♦\",\"2SA\"],\"Vous êtes donneur en première position. Quelle est votre ouverture ?\",\"15 H en 5–3–3–2, cinq Carreaux sans majeure cinquième → 1SA (15–17 H).\"]","SEF-Q400-B-020":"[\"SEF-Q400-B-020\",[[\"V\",\"8\"],[\"A\",\"D\",\"7\",\"4\"],[\"R\",\"8\",\"6\",\"2\"],[\"9\",\"6\",\"3\"]],10,[2,4,4,3],[\"Partenaire : 1SA\"],\"2♣\",[\"2SA\",\"2♣\",\"2♦\",\"3SA\"],\"Votre partenaire ouvre de 1SA (15–17 H), sans intervention. Quelle est votre réponse ?\",\"10 H, quatre ♥, force de manche → 2♣ Stayman pour le fit 4–4 ; le Texas exige cinq ♥.\"]","SEF-Q400-B-047":"[\"SEF-Q400-B-047\",[[\"A\",\"R\",\"7\"],[\"D\",\"8\",\"4\",\"2\"],[\"D\",\"6\"],[\"A\",\"9\",\"5\",\"2\"]],15,[3,4,2,4],[\"Vous : 1SA\",\"Adversaire : Passe\",\"Partenaire : 3♣ (Texas ♦)\",\"Adversaire : Passe\"],\"3♦\",[\"3SA\",\"3♠\",\"3♥\",\"3♦\"],\"Les adversaires passent. Selon les traitements QPJB indiqués par la séquence, quelle est votre prochaine enchère ?\",\"15 H et seulement deux ♦ → 3♦, rectification obligatoire du Texas ♦, sans modulation.\"]","SEF-Q400-B-048":"[\"SEF-Q400-B-048\",[[\"A\",\"D\",\"8\"],[\"R\",\"7\",\"4\"],[\"A\",\"R\",\"V\",\"9\"],[\"8\",\"6\",\"2\"]],17,[3,3,4,3],[\"Vous : 1SA\",\"Adversaire : Passe\",\"Partenaire : 3♣ (Texas ♦)\",\"Adversaire : Passe\"],\"3♦\",[\"3SA\",\"3♠\",\"3♥\",\"3♦\"],\"Les adversaires passent. Selon les traitements QPJB indiqués par la séquence, quelle est votre prochaine enchère ?\",\"17 H et quatre beaux ♦ → 3♦, rectification du Texas ♦, sans modulation même avec un maximum.\"]","SEF-Q400-B-086":"[\"SEF-Q400-B-086\",[[\"A\",\"9\",\"8\",\"3\"],[\"R\",\"V\",\"7\"],[\"D\",\"9\",\"6\",\"2\"],[\"V\",\"5\"]],11,[4,3,4,2],[\"Vous : Passe\",\"Adversaire : Passe\",\"Partenaire : 1♥ (3e position)\",\"Adversaire : Passe\",\"Vous : 2♣ (Drury fitté)\",\"Adversaire : Passe\",\"Partenaire : 2♦ (attente)\",\"Adversaire : Passe\"],\"2♥\",[\"2♥\",\"3SA\",\"3♥\",\"4♥\"],\"Les adversaires passent. Appliquez le traitement QPJB après Passe initial et ouverture majeure en troisième ou quatrième position. Quelle est votre enchère ?\",\"Après Drury puis 2♦ d’attente, trois ♥ et quatre ♠ → 2♥, soutien prioritaire ; 3♥ montrerait quatre atouts dans cet accord.\"]","SEF-Q400-B-100":"[\"SEF-Q400-B-100\",[[\"D\",\"8\",\"3\"],[\"R\",\"V\",\"7\"],[\"A\",\"9\",\"8\",\"4\",\"2\"],[\"8\",\"5\"]],10,[3,3,5,2],[\"Vous : Passe\",\"Adversaire : Passe\",\"Partenaire : 1♥ (3e position)\",\"Adversaire : Passe\"],\"2♣\",[\"1SA\",\"2SA\",\"2♣\",\"2♥\"],\"Les adversaires passent. Quelle est votre enchère selon le traitement QPJB ?\",\"10 H, trois ♥, cinq ♦ et doubleton ♣ : environ 12 HLD (10 + 1 L + 1 D) → 2♣ Drury après Passe, pour vérifier l’ouverture.\"]","SEF-Q400-C-001":"[\"SEF-Q400-C-001\",[[\"D\",\"8\"],[\"A\",\"R\",\"V\",\"9\",\"5\"],[\"V\",\"7\",\"6\",\"4\"],[\"8\",\"3\"]],11,[2,5,4,2],[\"Adversaire : 1♣\"],\"1♥\",[\"1SA\",\"1♥\",\"Contre\",\"Passe\"],\"L'adversaire de droite vient d'ouvrir. Vous êtes en intervention immédiate, non vulnérable contre vulnérables. Quelle enchère choisissez-vous ?\",\"11 H et cinq ♥ (ARV95, 12 HL) → 1♥ naturel. Contre risquerait une réponse à ♠ avec deux cartes seulement.\"]","SEF-Q400-C-002":"[\"SEF-Q400-C-002\",[[\"A\",\"7\"],[\"R\",\"D\",\"10\",\"8\",\"6\",\"4\"],[\"8\",\"5\"],[\"V\",\"9\",\"3\"]],10,[2,6,2,3],[\"Adversaire : 1♦\"],\"1♥\",[\"1SA\",\"1♥\",\"Contre\",\"Passe\"],\"L'adversaire de droite vient d'ouvrir. Vous êtes en intervention immédiate, non vulnérable contre vulnérables. Quelle enchère choisissez-vous ?\",\"10 H et six ♥ (RD10864, 12 HL) → 1♥ naturel. Deux ♠ gênent Contre ; 1SA demanderait plus de force et un arrêt ♦.\"]","SEF-Q400-C-006":"[\"SEF-Q400-C-006\",[[\"9\",\"8\",\"6\",\"5\",\"4\"],[\"8\",\"3\"],[\"D\",\"9\",\"2\"],[\"V\",\"7\",\"6\"]],3,[5,2,3,3],[\"Adversaire : 1♥\"],\"Passe\",[\"1SA\",\"1♠\",\"Contre\",\"Passe\"],\"L'adversaire de droite vient d'ouvrir. Vous êtes en intervention immédiate, non vulnérable contre vulnérables. Quelle enchère choisissez-vous ?\",\"3 H et cinq ♠ sans honneur → Passe, longueur seule insuffisante pour intervenir.\"]","SEF-Q400-C-012":"[\"SEF-Q400-C-012\",[[\"A\",\"R\",\"D\",\"V\",\"9\"],[\"8\"],[\"R\",\"8\",\"7\",\"3\"],[\"9\",\"6\",\"2\"]],13,[5,1,4,3],[\"Adversaire : 2♥\"],\"2♠\",[\"2♠\",\"3♠\",\"Contre\",\"Passe\"],\"L'adversaire de droite ouvre de 2♥ faible (six Cœurs). Vous êtes en intervention immédiate, tous non vulnérables. Quelle enchère choisissez-vous ?\",\"13 H et cinq beaux ♠ sur 2♥ faible → 2♠ naturel, plus descriptif que Contre.\"]","SEF-Q400-C-026":"[\"SEF-Q400-C-026\",[[\"R\",\"D\",\"8\",\"4\"],[\"A\",\"V\",\"9\",\"7\"],[\"A\",\"10\",\"6\",\"2\"],[\"5\"]],14,[4,4,4,1],[\"Adversaire : 1♣\"],\"Contre\",[\"1SA\",\"2♣\",\"Contre\",\"Passe\"],\"L'adversaire de droite vient d'ouvrir. Vous êtes en intervention immédiate, non vulnérable contre vulnérables. Quelle enchère choisissez-vous ?\",\"14 H, singleton ♣ et quatre cartes dans chaque couleur libre → Contre d’appel, choix du fit par le partenaire.\"]","SEF-Q400-C-028":"[\"SEF-Q400-C-028\",[[\"6\"],[\"A\",\"R\",\"9\",\"7\"],[\"D\",\"10\",\"5\",\"4\"],[\"A\",\"V\",\"8\",\"3\"]],14,[1,4,4,4],[\"Adversaire : 1♠\"],\"Contre\",[\"1SA\",\"2♣\",\"Contre\",\"Passe\"],\"L'adversaire de droite vient d'ouvrir. Vous êtes en intervention immédiate, non vulnérable contre vulnérables. Quelle enchère choisissez-vous ?\",\"14 H, singleton ♠ et trois couleurs libres quatrièmes → Contre d’appel.\"]","SEF-Q400-C-037":"[\"SEF-Q400-C-037\",[[\"R\",\"V\",\"8\",\"4\"],[\"9\",\"3\"],[\"8\",\"6\"],[\"A\",\"10\",\"7\",\"5\",\"2\"]],8,[4,2,2,5],[\"Adversaire : 1♦\",\"Partenaire : Contre\",\"Adversaire : Passe\"],\"2♠\",[\"1♠\",\"2♠\",\"3♠\",\"Passe\"],\"Après l'ouverture adverse, votre partenaire contre d'appel et le troisième joueur passe. Tous non vulnérables. Quelle réponse choisissez-vous ?\",\"8 H, quatre Piques et cinq Trèfles → 2♠ à saut sur Contre d’appel (8–10 H), priorité à la majeure.\"]","SEF-Q400-C-040":"[\"SEF-Q400-C-040\",[[\"10\",\"9\",\"8\",\"6\",\"4\"],[\"8\"],[\"V\",\"9\",\"7\",\"4\"],[\"8\",\"6\",\"2\"]],1,[5,1,4,3],[\"Adversaire : 2♥ (faible)\",\"Partenaire : Contre (d'appel)\",\"Adversaire : Passe\"],\"2♠\",[\"2SA\",\"2♠\",\"3♠\",\"3♥\"],\"Après l'ouverture adverse, votre partenaire contre d'appel et le troisième joueur passe. Tous non vulnérables. Quelle réponse choisissez-vous ?\",\"1 H et cinq Piques : 2♠, réponse naturelle de nécessité au plus bas palier. La main ne possède pas de valeurs constructives.\"]","SEF-Q400-C-050":"[\"SEF-Q400-C-050\",[[\"V\",\"9\",\"6\"],[\"8\"],[\"D\",\"10\",\"8\",\"5\"],[\"R\",\"9\",\"7\",\"4\",\"2\"]],6,[3,1,4,5],[\"Partenaire : 1♠\",\"Adversaire : 2♥\"],\"2♠\",[\"2SA\",\"2♠\",\"3♣\",\"Passe\"],\"Les enchères affichées précèdent votre tour. Vous êtes non vulnérable contre des adversaires vulnérables. Quelle enchère choisissez-vous dans le traitement SEF du catalogue ?\",\"9 HLD (6 H + 1 L à Trèfle + 2 D à Cœur), trois Piques → 2♠, soutien simple après 2♥ adverse.\"]","SEF-Q400-C-068":"[\"SEF-Q400-C-068\",[[\"D\",\"8\",\"3\"],[\"A\",\"R\",\"10\",\"9\",\"7\",\"6\"],[\"D\",\"8\"],[\"8\",\"2\"]],11,[3,6,2,2],[],\"1♥\",[\"1♥\",\"2♥\",\"3♥\",\"Passe\"],\"Vous êtes donneur en première position, non vulnérable contre vulnérables. Quelle ouverture choisissez-vous selon le SEF ?\",\"13 HL (11 H, six ♥) → 1♥ naturel, au-dessus de la zone du deux faible (6–10 H).\"]","SEF-Q400-C-069":"[\"SEF-Q400-C-069\",[[\"A\",\"D\",\"10\",\"9\",\"6\",\"3\"],[\"8\"],[\"V\",\"9\",\"7\",\"4\"],[\"8\",\"2\"]],7,[6,1,4,2],[],\"2♠\",[\"1♠\",\"2♠\",\"3♠\",\"Passe\"],\"Vous êtes donneur en première position, non vulnérable contre vulnérables. Quelle ouverture choisissez-vous selon le SEF ?\",\"7 H, six ♠ par As-Dame, ni autre majeure quatrième ni gros honneur extérieur → 2♠ faible.\"]","SEF-Q400-C-072":"[\"SEF-Q400-C-072\",[[\"8\"],[\"9\",\"7\",\"4\"],[\"8\",\"5\"],[\"A\",\"R\",\"D\",\"10\",\"9\",\"7\",\"6\"]],9,[1,3,2,7],[],\"3♣\",[\"1♣\",\"2♣\",\"3♣\",\"Passe\"],\"Vous êtes donneur en première position, non vulnérable contre vulnérables. Quelle ouverture choisissez-vous selon le SEF ?\",\"12 HL (9 H concentrés dans sept ♣ ARD10976), sans défense extérieure, vulnérabilité favorable → 3♣ barrage naturel ; 2♣ serait artificiel.\"]","SEF-Q400-C-080":"[\"SEF-Q400-C-080\",[[\"R\",\"8\",\"3\"],[\"A\",\"V\",\"10\",\"9\",\"5\"],[\"8\",\"6\"],[\"V\",\"9\",\"4\"]],9,[3,5,2,3],[\"Adversaire : 1♣\",\"Partenaire : Passe\",\"Adversaire : Passe\"],\"1♥\",[\"1SA\",\"1♥\",\"Contre\",\"Passe\"],\"Après l'ouverture adverse suivie de deux Passe, vous êtes en quatrième position, non vulnérable contre vulnérables. Quelle enchère choisissez-vous ?\",\"10 HL et cinq ♥ → 1♥ naturel en réveil après deux Passe (8–13 HL).\"]","SEF-Q400-C-089":"[\"SEF-Q400-C-089\",[[\"R\",\"8\",\"3\"],[\"D\",\"9\",\"7\",\"6\"],[\"A\",\"V\",\"9\",\"4\"],[\"V\",\"8\"]],11,[3,4,4,2],[\"Partenaire : 1♠\",\"Adversaire : 2♦\"],\"2SA\",[\"2SA\",\"2♠\",\"3SA\",\"3♠\"],\"Votre partenaire ouvre de 1♠ et l'adversaire intervient par 2♦. Quelle est votre réponse ?\",\"12 HLD bruts (11 H + 1 D du doubleton ♣), trois ♠ → 2SA fitté (11–15 HLD), sans arrêt promis. Après Contre, 2SA Truscott demanderait quatre atouts et 11–12 HLD.\"]","SEF-Q400-D-018":"[\"SEF-Q400-D-018\",[[\"A\",\"7\",\"3\"],[\"A\",\"D\",\"8\",\"4\"],[\"V\",\"8\",\"5\"],[\"D\",\"7\",\"2\"]],13,[3,4,3,3],[\"Partenaire : 1♦\",\"Vous : 1♥\",\"Partenaire : 1♠\",\"Vous : 2♣ (quatrième forcing)\",\"Partenaire : 2SA (arrêt Trèfle, pas trois Cœurs)\"],\"3SA\",[\"3SA\",\"3♥\",\"3♦\",\"4♥\"],\"Après cette réponse à la quatrième couleur forcing, quelle est votre troisième enchère ? Les enchères adverses non indiquées sont des Passes.\",\"13 H réguliers, au moins 25 H cumulés, arrêt ♣ confirmé sans trois ♥ → 3SA après la quatrième couleur auto-forcing.\"]","SEF-Q400-D-021":"[\"SEF-Q400-D-021\",[[\"A\",\"R\",\"D\",\"8\"],[\"A\",\"V\",\"7\"],[\"R\",\"D\",\"4\"],[\"R\",\"8\",\"2\"]],22,[4,3,3,3],[],\"2♣\",[\"1♠\",\"2SA\",\"2♣\",\"2♦\"],\"Vous êtes donneur en première position. Quelle ouverture ?\",\"22 H réguliers → 2♣ fort indéterminé, puis 2SA sur le relais (22–23 H).\"]","SEF-Q400-D-025":"[\"SEF-Q400-D-025\",[[\"A\",\"R\",\"D\",\"V\",\"9\",\"6\"],[\"R\",\"7\"],[\"A\",\"V\",\"8\"],[\"V\",\"3\"]],19,[6,2,3,2],[],\"2♣\",[\"1♠\",\"2SA\",\"2♠\",\"2♣\"],\"Donneur, choisissez l’ouverture de cette main de jeu.\",\"19 H et six ♠ commandés par ARDV (21 HL) → 2♣ fort indéterminé, unicolore concentré.\"]","SEF-Q400-D-026":"[\"SEF-Q400-D-026\",[[\"8\",\"4\"],[\"9\",\"8\",\"7\",\"5\"],[\"V\",\"8\",\"6\"],[\"9\",\"7\",\"5\",\"4\"]],1,[2,4,3,4],[\"Partenaire : 2♣ (fort indéterminé)\"],\"2♦\",[\"2SA\",\"2♥\",\"2♦\",\"Passe\"],\"Vous êtes le répondant. Les enchères adverses non indiquées sont des Passes.\",\"1 H → 2♦ sur 2♣ fort indéterminé, relais obligatoire sans promesse de force ni de longueur à ♦.\"]","SEF-Q400-D-032":"[\"SEF-Q400-D-032\",[[\"A\",\"R\",\"V\",\"8\"],[\"A\",\"R\",\"D\"],[\"A\",\"D\",\"7\"],[\"R\",\"8\",\"4\"]],26,[4,3,3,3],[\"Vous : 2♦ (forcing de manche)\",\"Partenaire : 2♥ (négatif)\"],\"2SA\",[\"2SA\",\"2♠\",\"3SA\",\"3♦\"],\"Quelle redemande décrit votre jeu régulier ? Les enchères adverses non indiquées sont des Passes.\",\"26 H réguliers → 2SA après 2♦ forcing de manche (24 H et plus). La manche reste obligatoire.\"]","SEF-Q400-D-045":"[\"SEF-Q400-D-045\",[[\"A\",\"R\",\"D\",\"8\",\"6\"],[\"8\",\"4\"],[\"7\",\"3\"],[\"R\",\"V\",\"9\",\"5\"]],13,[5,2,2,4],[\"Adversaire : 1SA (15–17 H)\"],\"2♠\",[\"2SA\",\"2♠\",\"2♣\",\"2♦\"],\"Non vulnérable, quelle intervention Multi-Landy ? Les enchères adverses non indiquées sont des Passes.\",\"13 H, cinq ♠ et quatre ♣ → 2♠ Multi-Landy, ♠ et mineure au moins quatrième non précisée.\"]","SEF-Q400-D-048":"[\"SEF-Q400-D-048\",[[\"8\",\"7\"],[\"D\",\"9\",\"8\",\"6\"],[\"8\",\"7\",\"5\",\"3\"],[\"V\",\"9\",\"4\"]],3,[2,4,4,3],[\"Adversaire : 1SA (15–17 H)\",\"Partenaire : 2♣ (Landy)\",\"Adversaire : Passe\"],\"2♥\",[\"2♠\",\"2♥\",\"2♦\",\"3♥\"],\"Votre partenaire intervient à 2♣ Landy sur 1SA adverse. Le troisième joueur passe. Quelle est votre réponse ?\",\"3 H, quatre ♥ contre deux ♠ → 2♥ sur Landy, préférence économique ; 2♦ demanderait la plus longue sans préférence.\"]","SEF-Q400-D-049":"[\"SEF-Q400-D-049\",[[\"V\",\"8\",\"4\"],[\"9\",\"7\",\"3\"],[\"8\",\"6\",\"4\",\"2\"],[\"9\",\"8\",\"5\"]],1,[3,3,4,3],[\"Adversaire : 1SA (15–17 H)\",\"Partenaire : 2♣ (Landy)\",\"Adversaire : Passe\"],\"2♦\",[\"2♠\",\"2♥\",\"2♦\",\"3♦\"],\"Votre partenaire intervient à 2♣ Landy sur 1SA adverse. Le troisième joueur passe. Quelle est votre réponse ?\",\"Majeures 3–3 sans préférence → 2♦ sur Landy, demande de la majeure la plus longue, distincte du 2♦ Multi d’intervention.\"]","SEF-Q400-D-057":"[\"SEF-Q400-D-057\",[[\"R\",\"D\",\"8\",\"4\"],[\"A\",\"V\",\"7\"],[\"R\",\"8\",\"3\"],[\"D\",\"9\",\"7\"]],15,[4,3,3,3],[\"Vous : 1SA (15–17 H)\",\"Adversaire : 2♥ (naturel)\",\"Partenaire : 3♦ (Texas impossible, Stayman)\",\"Adversaire : Passe\"],\"3♠\",[\"3SA\",\"3♠\",\"3♥\",\"4♠\"],\"Quelle réponse ? Les enchères adverses non indiquées sont des Passes.\",\"3♦ Texas impossible : recherche de quatre ♠, forcing de manche. Quatre ♠ chez l’ouvreur → 3♠ malgré l’arrêt ♥ ; le répondant choisira le contrat.\"]","SEF-Q400-D-060":"[\"SEF-Q400-D-060\",[[\"R\",\"D\",\"8\"],[\"A\",\"V\",\"9\",\"8\",\"6\"],[\"D\",\"8\",\"3\"],[\"7\",\"4\"]],12,[3,5,3,2],[\"Partenaire : 1SA (15–17 H)\",\"Adversaire : 2♠ (naturel)\",\"Vous : 3♦ (Texas Cœur)\",\"Partenaire : 3♥ (rectification du Texas)\"],\"3SA\",[\"3SA\",\"4SA\",\"4♥\",\"Passe\"],\"Vous jouez le Rubensohl. Quelle manche proposez-vous ?\",\"12 H, cinq ♥ et arrêt ♠ → 3SA après rectification obligatoire du Texas faible ou fort ; l’ouvreur pourra corriger à 4♥ avec le fit.\"]","SEF-Q400-D-061":"[\"SEF-Q400-D-061\",[[\"A\",\"R\",\"D\",\"8\",\"6\"],[\"R\",\"V\",\"9\",\"7\",\"5\"],[\"8\",\"4\"],[\"7\"]],13,[5,5,2,1],[\"Adversaire : 1♣\"],\"2♦\",[\"1♠\",\"2SA\",\"2♣\",\"2♦\"],\"Vulnérabilité favorable, Michaels précisés. Quelle intervention ? Les enchères adverses non indiquées sont des Passes.\",\"13 H, deux belles majeures cinquièmes → 2♦ Michaël précisé sur 1♣.\"]","SEF-Q400-D-062":"[\"SEF-Q400-D-062\",[[\"R\",\"D\",\"V\",\"9\",\"8\",\"6\"],[\"A\",\"V\",\"9\",\"7\",\"3\"],[\"8\"],[\"7\"]],11,[6,5,1,1],[\"Adversaire : 1♦\"],\"2♦\",[\"1♥\",\"2SA\",\"2♥\",\"2♦\"],\"Vulnérabilité favorable, Michaels précisés. Quelle intervention ? Les enchères adverses non indiquées sont des Passes.\",\"11 H, six ♠, cinq ♥ et deux singletons, à vulnérabilité favorable → 2♦ Michaël, deux majeures au moins cinquièmes.\"]","SEF-Q400-D-066":"[\"SEF-Q400-D-066\",[[\"8\"],[\"R\",\"V\",\"9\",\"7\",\"5\"],[\"7\"],[\"A\",\"D\",\"V\",\"10\",\"8\",\"6\"]],11,[1,5,1,6],[\"Adversaire : 1♠\"],\"2♠\",[\"2SA\",\"2♠\",\"2♥\",\"3♣\"],\"Vulnérabilité favorable, Michaels précisés. Quelle intervention ? Les enchères adverses non indiquées sont des Passes.\",\"Cinq ♥ et six ♣ → 2♠ Michaël sur 1♠ (♥–♣ au moins 5–5) ; 3♣ montrerait ♥–♦.\"]","SEF-Q400-D-068":"[\"SEF-Q400-D-068\",[[\"V\",\"9\",\"8\",\"6\"],[\"7\",\"3\"],[\"9\",\"7\",\"4\"],[\"D\",\"8\",\"5\",\"2\"]],3,[4,2,3,4],[\"Adversaire : 1♦\",\"Partenaire : 2♦ (deux majeures)\",\"Adversaire : Passe\"],\"2♠\",[\"2♠\",\"2♥\",\"3♠\",\"3♥\"],\"Votre partenaire intervient à 2♦ Michaël précisé (les deux majeures) sur 1♦ adverse. Le troisième joueur passe. Quelle préférence économique annoncez-vous ?\",\"3 H, quatre ♠ et deux ♥ → 2♠, préférence économique avec neuf atouts au moins ; un saut préventif dépend des circonstances.\"]","SEF-Q400-D-085":"[\"SEF-Q400-D-085\",[[\"D\",\"V\",\"8\",\"6\"],[\"R\",\"V\",\"8\",\"4\"],[\"9\",\"7\",\"6\"],[\"8\",\"3\"]],7,[4,4,3,2],[\"Partenaire : 4SA (Blackwood cinq clés, atout Pique)\"],\"5♣\",[\"5♠\",\"5♣\",\"5♥\",\"5♦\"],\"Atout Pique fixé, réponses 30–41. Quelle réponse ? Les enchères adverses non indiquées sont des Passes.\",\"Atout Pique : aucun As ni ♠R → 5♣ en 30–41 (0 ou 3 clés). La Dame d’atout ne compte pas comme clé ; seuls les quatre As et le Roi d’atout comptent.\"]","SEF-Q400-D-086":"[\"SEF-Q400-D-086\",[[\"A\",\"R\",\"8\",\"6\"],[\"A\",\"8\",\"4\"],[\"D\",\"7\",\"3\"],[\"V\",\"9\",\"4\"]],14,[4,3,3,3],[\"Partenaire : 4SA (Blackwood cinq clés, atout Pique)\"],\"5♣\",[\"5♠\",\"5♣\",\"5♥\",\"5♦\"],\"Réponses 30–41. Quelle enchère ? Les enchères adverses non indiquées sont des Passes.\",\"Trois clés : As et Roi de Pique, As de Cœur. En 30–41, 5♣ montre 0 ou 3 clés.\"]","SEF-Q400-D-087":"[\"SEF-Q400-D-087\",[[\"D\",\"7\",\"6\"],[\"R\",\"V\",\"8\",\"5\"],[\"A\",\"9\",\"4\",\"3\"],[\"8\",\"2\"]],10,[3,4,4,2],[\"Partenaire : 4SA (Blackwood cinq clés, atout Cœur)\"],\"5♥\",[\"5♠\",\"5♣\",\"5♥\",\"5♦\"],\"Atout Cœur fixé, réponses 30–41. Quelle réponse ? Les enchères adverses non indiquées sont des Passes.\",\"Atout Cœur : deux clés (♥R, ♦A), sans ♥D → 5♥. La Dame de Pique ne compte pas.\"]","SEF-Q400-D-088":"[\"SEF-Q400-D-088\",[[\"D\",\"8\",\"4\"],[\"R\",\"V\",\"8\",\"6\"],[\"9\",\"7\",\"3\"],[\"A\",\"7\",\"4\"]],10,[3,4,3,3],[\"Partenaire : 4SA (Blackwood cinq clés, atout Pique)\"],\"5♦\",[\"5♠\",\"5♣\",\"5♥\",\"5♦\"],\"Atout Pique fixé, réponses 30–41. Quelle réponse ? Les enchères adverses non indiquées sont des Passes.\",\"Une clé : As de Trèfle. Le Roi de Cœur n'est pas le Roi d'atout. En 30–41, 5♦ montre 1 ou 4 clés.\"]","SEF-Q400-D-089":"[\"SEF-Q400-D-089\",[[\"A\",\"R\",\"8\",\"6\"],[\"A\",\"8\",\"4\"],[\"A\",\"7\",\"3\"],[\"D\",\"9\",\"4\"]],17,[4,3,3,3],[\"Partenaire : 4SA (Blackwood cinq clés, atout Pique)\"],\"5♦\",[\"5♠\",\"5♣\",\"5♥\",\"5♦\"],\"Atout Pique agréé, réponses 30–41. Quelle enchère ? Les enchères adverses non indiquées sont des Passes.\",\"Quatre clés (♠A, ♠R, ♥A, ♦A) → 5♦ en 30–41 (1 ou 4).\"]","SEF-Q400-D-097":"[\"SEF-Q400-D-097\",[[\"A\",\"R\",\"D\",\"8\"],[\"A\",\"V\",\"7\"],[\"R\",\"8\",\"3\"],[\"9\",\"7\",\"4\"]],17,[4,3,3,3],[\"Vous : 1SA (15–17 H)\",\"Partenaire : 4SA (quantitatif)\"],\"6SA\",[\"5SA\",\"6SA\",\"7SA\",\"Passe\"],\"Aucun fit agréé. Quelle décision ? Les enchères adverses non indiquées sont des Passes.\",\"17 H, maximum de 1SA, avec honneurs de tête → 6SA sur 4SA quantitatif, et non demande de clés.\"]","SEF-Q685-A-009":"[\"SEF-Q685-A-009\",[[\"V\",\"8\",\"4\"],[\"A\"],[\"D\",\"V\",\"10\",\"6\",\"2\"],[\"10\",\"6\",\"3\",\"2\"]],8,[3,1,5,4],[],\"Passe\",[\"1♣\",\"1♥\",\"1♦\",\"Passe\"],\"Vous êtes donneur en première position. Personne n’a parlé. Quelle est votre ouverture selon le SEF ?\",\"8 H, cinq Carreaux (9 HL) → Passe ; le singleton Cœur n’apporte pas de point D avant le fit.\"]","SEF-Q685-A-035":"[\"SEF-Q685-A-035\",[[\"8\",\"6\",\"5\",\"2\"],[\"R\",\"D\",\"V\",\"7\",\"4\",\"2\"],[\"R\",\"V\"],[\"D\"]],12,[4,6,2,1],[],\"1♥\",[\"1♠\",\"1♥\",\"1♦\",\"2♥\"],\"Vous êtes donneur en première position. Personne n’a parlé. Quelle est votre ouverture selon le SEF ?\",\"12 H, six ♥ et quatre ♠ → 1♥ naturel, plutôt que 2♥ de barrage.\"]","SEF-Q685-A-042":"[\"SEF-Q685-A-042\",[[\"R\"],[\"D\",\"V\",\"8\",\"7\"],[\"D\",\"8\",\"5\",\"3\",\"2\"],[\"9\",\"3\",\"2\"]],8,[1,4,5,3],[\"Partenaire : 1♦\"],\"1♥\",[\"1SA\",\"1♠\",\"1♥\",\"2♦\"],\"Votre partenaire ouvre de 1♦ ; vous n'avez pas passé et les adversaires passent. Quelle est votre enchère ?\",\"8 H, quatre ♥ et cinq ♦ → 1♥ naturel, forcing un tour, prioritaire sur le fit mineur.\"]","SEF-Q685-A-044":"[\"SEF-Q685-A-044\",[[\"D\",\"8\",\"7\",\"3\"],[\"D\"],[\"R\",\"10\",\"3\",\"2\"],[\"V\",\"5\",\"3\",\"2\"]],8,[4,1,4,4],[\"Partenaire : 1♣\"],\"1♠\",[\"1SA\",\"1♠\",\"1♥\",\"1♦\"],\"Votre partenaire ouvre de 1♣ ; vous n'avez pas passé et les adversaires passent. Quelle est votre enchère ?\",\"8 HL, quatre ♠ et quatre ♦ → 1♠ forcing un tour ; sur 1♣, priorité majeure jusqu’à 12 HL.\"]","SEF-Q685-A-048":"[\"SEF-Q685-A-048\",[[\"A\",\"D\",\"8\",\"3\"],[\"9\",\"8\",\"5\",\"3\"],[\"D\",\"10\",\"9\",\"2\"],[\"10\"]],8,[4,4,4,1],[\"Partenaire : 1♦\"],\"1♥\",[\"1SA\",\"1♠\",\"1♥\",\"2♦\"],\"Votre partenaire ouvre de 1♦ ; vous n'avez pas passé et les adversaires passent. Quelle est votre enchère ?\",\"8 H, deux majeures quatrièmes → 1♥, la plus économique, forcing un tour ; les ♠ pourront être annoncés ensuite.\"]","SEF-Q685-A-054":"[\"SEF-Q685-A-054\",[[\"10\",\"2\"],[\"D\",\"10\",\"4\"],[\"V\",\"10\",\"5\"],[\"A\",\"10\",\"8\",\"4\",\"3\"]],7,[2,3,3,5],[\"Partenaire : 1♦\"],\"1SA\",[\"1SA\",\"1♠\",\"2♣\",\"2♦\"],\"Votre partenaire ouvre de 1♦ ; vous n'avez pas passé et les adversaires passent. Quelle est votre enchère ?\",\"7 H (8 HL), main régulière sans majeure quatrième → 1SA, sous le seuil de 2♣ (11 H ou 12 HL).\"]","SEF-Q685-A-056":"[\"SEF-Q685-A-056\",[[\"R\",\"10\",\"6\"],[\"9\",\"2\"],[\"10\",\"8\",\"5\",\"4\"],[\"R\",\"D\",\"9\",\"6\"]],8,[3,2,4,4],[\"Partenaire : 1♦\"],\"1SA\",[\"1SA\",\"1♠\",\"2♣\",\"2♦\"],\"Votre partenaire ouvre de 1♦ ; vous n'avez pas passé et les adversaires passent. Quelle est votre enchère ?\",\"8 H réguliers, sans majeure quatrième → 1SA, plus descriptif qu’un soutien ♦ ; force insuffisante pour un 2 sur 1.\"]","SEF-Q685-A-063":"[\"SEF-Q685-A-063\",[[\"8\",\"7\",\"4\",\"3\",\"2\"],[\"A\",\"R\"],[\"9\",\"6\",\"2\"],[\"V\",\"10\",\"3\"]],8,[5,2,3,3],[\"Partenaire : 1♥\"],\"1♠\",[\"1SA\",\"1♠\",\"2♣\",\"2♥\"],\"Votre partenaire ouvre de 1♥ ; vous n'avez pas passé et les adversaires passent. Quelle est votre enchère ?\",\"8 H et cinq ♠ (9 HL), sans fit ♥ → 1♠ naturel, forcing un tour et illimité pour un répondant non passé.\"]","SEF-Q685-A-064":"[\"SEF-Q685-A-064\",[[\"9\",\"7\",\"6\",\"5\",\"3\"],[\"D\"],[\"V\",\"10\",\"5\"],[\"D\",\"V\",\"8\",\"6\"]],6,[5,1,3,4],[\"Partenaire : 1♥\"],\"1♠\",[\"1SA\",\"1♠\",\"2♣\",\"2♥\"],\"Votre partenaire ouvre de 1♥ ; vous n'avez pas passé et les adversaires passent. Quelle est votre enchère ?\",\"6 H et cinq ♠ (7 HL), singleton ♥ → 1♠ naturel, forcing un tour et illimité pour un répondant non passé.\"]","SEF-Q685-A-075":"[\"SEF-Q685-A-075\",[[\"V\",\"10\",\"8\",\"4\"],[\"D\",\"8\",\"3\",\"2\"],[\"R\",\"D\",\"10\",\"5\"],[\"3\"]],8,[4,4,4,1],[\"Partenaire : 1♠\"],\"3♠\",[\"1SA\",\"2♠\",\"3♠\",\"4♠\"],\"Votre partenaire ouvre de 1♠ ; vous n'avez pas passé et les adversaires passent. Quelle est votre enchère ?\",\"Quatre ♠ et 12 HLD (8 H + 2 D pour le neuvième atout + 2 D pour le singleton ♣) → 3♠, soutien invitant (11–12 HLD).\"]","SEF-Q685-A-079":"[\"SEF-Q685-A-079\",[[\"A\",\"5\"],[\"10\",\"9\",\"5\",\"4\"],[\"8\",\"3\",\"2\"],[\"V\",\"9\",\"8\",\"6\"]],5,[2,4,3,4],[\"Partenaire : 1♥\"],\"2♥\",[\"1SA\",\"2♥\",\"3♥\",\"Passe\"],\"Votre partenaire ouvre de 1♥ ; vous n'avez pas passé et les adversaires passent. Quelle est votre enchère ?\",\"Quatre ♥, 8 HLD (5 H + 2 D pour le neuvième atout + 1 D pour le doubleton ♠) → 2♥ (6–10 HLD).\"]","SEF-Q685-A-100":"[\"SEF-Q685-A-100\",[[\"A\",\"D\",\"9\"],[\"9\",\"3\"],[\"A\",\"R\",\"8\",\"5\",\"3\"],[\"7\",\"3\",\"2\"]],13,[3,2,5,3],[\"Vous : 1♦\",\"Partenaire : 1♥\"],\"1SA\",[\"1SA\",\"1♠\",\"2♥\",\"2♦\"],\"Les adversaires passent à chaque tour. Quelle est votre enchère selon le SEF du catalogue ?\",\"13 H réguliers, deux Cœurs et cinq Carreaux seulement → 1SA, plutôt que la répétition des Carreaux.\"]","SEF-Q685-A-102":"[\"SEF-Q685-A-102\",[[\"D\",\"V\",\"9\"],[\"D\",\"5\"],[\"V\",\"8\",\"6\",\"4\",\"3\"],[\"A\",\"D\",\"6\"]],12,[3,2,5,3],[\"Vous : 1♦\",\"Partenaire : 1♥\"],\"1SA\",[\"1SA\",\"1♠\",\"2♥\",\"2♦\"],\"Les adversaires passent à chaque tour. Quelle est votre enchère selon le SEF du catalogue ?\",\"12 H en 5–3–3–2, deux Cœurs seulement → 1SA (12–14 H), plutôt que la répétition des cinq Carreaux.\"]","SEF-Q685-A-106":"[\"SEF-Q685-A-106\",[[\"A\",\"V\",\"9\",\"8\",\"6\",\"3\"],[\"A\"],[\"V\",\"9\",\"8\"],[\"A\",\"10\",\"7\"]],14,[6,1,3,3],[\"Vous : 1♠\",\"Partenaire : 1SA\"],\"2♠\",[\"2SA\",\"2♠\",\"2♣\",\"2♥\"],\"Les adversaires passent à chaque tour. Quelle est votre enchère selon le SEF du catalogue ?\",\"Après 1SA non forcing dans QPJB, 14 H, six Piques sans couleur annexe quatrième → 2♠ ; 2SA serait trop fort.\"]","SEF-Q685-A-112":"[\"SEF-Q685-A-112\",[[\"D\"],[\"R\",\"9\",\"7\",\"2\"],[\"R\",\"D\",\"6\"],[\"D\",\"8\",\"7\",\"6\",\"2\"]],12,[1,4,3,5],[\"Vous : 1♣\",\"Partenaire : 1♦\"],\"1♥\",[\"1SA\",\"1♠\",\"1♥\",\"2♣\"],\"Les adversaires passent à chaque tour. Quelle est votre enchère selon le SEF du catalogue ?\",\"12 H, cinq Trèfles, quatre Cœurs → 1♥ naturel, priorité à la recherche du fit majeur.\"]","SEF-Q685-A-113":"[\"SEF-Q685-A-113\",[[],[\"D\",\"8\",\"4\",\"3\"],[\"A\",\"R\",\"10\",\"3\"],[\"R\",\"V\",\"8\",\"7\",\"2\"]],13,[0,4,4,5],[\"Vous : 1♣\",\"Partenaire : 1♦\"],\"1♥\",[\"1SA\",\"1♠\",\"1♥\",\"2♣\"],\"Les adversaires passent à chaque tour. Quelle est votre enchère selon le SEF du catalogue ?\",\"13 H, quatre Cœurs, quatre Carreaux et chicane Pique → 1♥, pour rechercher un fit majeur avant de confirmer un soutien Carreau. La chicane exclut 1SA.\"]","SEF-Q685-A-125":"[\"SEF-Q685-A-125\",[[\"R\",\"D\",\"4\"],[\"R\",\"D\",\"10\",\"8\",\"2\"],[\"V\"],[\"R\",\"6\",\"5\",\"4\"]],14,[3,5,1,4],[\"Vous : 1♥\",\"Partenaire : 1♠\"],\"2♣\",[\"1SA\",\"2♣\",\"2♥\",\"2♦\"],\"Les adversaires passent à chaque tour. Quelle est votre enchère selon le SEF du catalogue ?\",\"14 H, cinq Cœurs, quatre Trèfles, trois Piques → 2♣ économique ; préférence à 2♥ possible.\"]","SEF-Q685-A-131":"[\"SEF-Q685-A-131\",[[\"8\"],[\"D\",\"9\",\"3\"],[\"R\",\"D\",\"8\",\"2\"],[\"V\",\"8\",\"6\",\"5\",\"3\"]],8,[1,3,4,5],[\"Partenaire : 1♥\"],\"2SA\",[\"2SA\",\"2♥\",\"3♥\",\"4♥\"],\"Votre partenaire ouvre de 1♥ en première position, les adversaires passent et vous n'avez pas encore parlé. En appliquant le calcul HLD brut sans décote éventuelle d'honneur court, quelle est votre réponse selon le SEF ?\",\"Trois ♥ et 11 HLD (8 H + 1 L + 2 D) → 2SA fitté invitant (11–12 HLD) ; 3♥ exige quatre atouts.\"]","SEF-Q685-A-136":"[\"SEF-Q685-A-136\",[[\"D\",\"V\",\"9\"],[\"A\",\"4\",\"3\"],[\"D\",\"V\",\"9\",\"7\",\"2\"],[\"6\",\"3\"]],10,[3,3,5,2],[\"Partenaire : 1♠\"],\"2SA\",[\"2SA\",\"2♠\",\"3♠\",\"4♠\"],\"Votre partenaire ouvre de 1♠ en première position, les adversaires passent et vous n'avez pas encore parlé. En appliquant le calcul HLD brut sans décote éventuelle d'honneur court, quelle est votre réponse selon le SEF ?\",\"Trois ♠ et 12 HLD (10 H + 1 L + 1 D) → 2SA fitté invitant (11–12 HLD) ; 3♠ exige quatre atouts.\"]","SEF-Q685-A-140":"[\"SEF-Q685-A-140\",[[\"R\",\"D\",\"9\"],[\"A\",\"10\",\"7\",\"6\",\"3\"],[\"V\",\"3\"],[\"D\",\"7\",\"3\"]],12,[3,5,2,3],[\"Vous : 1♥\",\"Partenaire : 2SA (fitté, 3 atouts, 11–12 HLD)\"],\"3♥\",[\"3♠\",\"3♣\",\"3♥\",\"4♥\"],\"Après votre ouverture de 1♥, le partenaire annonce 2SA fitté (trois atouts, 11–12 HLD). Si vous jugez votre ouverture minimale insuffisante pour accepter, quelle redemande exprime ce refus ?\",\"3♥ refuse l’invitation ; 4♥ l’accepte. Ici, identification de l’enchère de refus : en pratique, honneurs utiles et fit comptent autant que les 12 H.\"]","SEF-Q685-A-143":"[\"SEF-Q685-A-143\",[[\"A\",\"D\",\"10\",\"9\",\"7\",\"2\"],[\"A\",\"V\"],[\"A\",\"V\",\"5\",\"4\"],[\"V\"]],17,[6,2,4,1],[\"Vous : 1♠\",\"Partenaire : 2SA (fitté, 3 atouts, 11–12 HLD)\"],\"4♠\",[\"3SA\",\"3♠\",\"4♠\",\"4♥\"],\"Votre partenaire a répondu 2SA fitté à votre ouverture de 1♠, dans le silence adverse. Vous souhaitez choisir la manche majeure naturelle parmi les enchères proposées, sans ouvrir de recherche de chelem. Quelle enchère conclut à la manche ?\",\"17 H, six Piques, quatre Carreaux et Valet sec à Trèfle → 4♠ sur l’invitation fittée ; 3♠ refuserait la manche.\"]","SEF-Q685-A-151":"[\"SEF-Q685-A-151\",[[\"D\",\"V\"],[\"8\",\"5\",\"4\",\"3\",\"2\"],[\"A\",\"D\",\"V\"],[\"D\",\"6\",\"5\"]],12,[2,5,3,3],[\"Vous : 1♥\",\"Partenaire : 2♥\"],\"Passe\",[\"2SA\",\"3♥\",\"4♥\",\"Passe\"],\"Les adversaires passent à chaque tour. Quelle est votre enchère selon le SEF du catalogue ?\",\"12 H, cinq Cœurs et peu de plus-values distributionnelles → Passe face au soutien simple (6–10 HLD) : manche trop incertaine.\"]","SEF-Q685-B-002":"[\"SEF-Q685-B-002\",[[\"D\",\"V\",\"8\"],[\"A\",\"R\",\"7\"],[\"A\",\"D\",\"9\",\"4\",\"3\"],[\"8\",\"2\"]],16,[3,3,5,2],[],\"1SA\",[\"1SA\",\"1♣\",\"1♦\",\"2SA\"],\"Vous donnez en première position, tous non vulnérables. Quelle est votre ouverture ?\",\"16 H réguliers, cinq Carreaux sans majeure cinquième → 1SA (15–17 H).\"]","SEF-Q685-B-004":"[\"SEF-Q685-B-004\",[[\"R\",\"D\",\"7\",\"4\"],[\"A\",\"8\",\"3\"],[\"D\",\"9\",\"2\"],[\"R\",\"V\",\"8\"]],15,[4,3,3,3],[],\"1SA\",[\"1SA\",\"1♠\",\"1♣\",\"2SA\"],\"Vous donnez en première position, tous non vulnérables. Quelle est votre ouverture ?\",\"15 H réguliers → 1SA (15–17 H).\"]","SEF-Q685-B-010":"[\"SEF-Q685-B-010\",[[\"R\",\"7\"],[\"V\",\"8\",\"3\"],[\"D\",\"9\",\"7\",\"4\"],[\"A\",\"8\",\"6\",\"2\"]],10,[2,3,4,4],[\"Partenaire : 1SA\"],\"3SA\",[\"2SA\",\"2♣\",\"3SA\",\"Passe\"],\"Les adversaires passent sauf indication contraire. Quelle est votre enchère ?\",\"10 H sans majeure quatrième (25–27 H cumulés) → 3SA.\"]","SEF-Q685-B-012":"[\"SEF-Q685-B-012\",[[\"A\",\"8\",\"6\"],[\"V\",\"7\",\"2\"],[\"R\",\"9\",\"3\"],[\"V\",\"6\",\"4\",\"2\"]],9,[3,3,3,4],[\"Partenaire : 1SA\"],\"2SA\",[\"2SA\",\"2♣\",\"3SA\",\"Passe\"],\"Les adversaires passent sauf indication contraire. Quelle est votre enchère ?\",\"9 H réguliers sans majeure quatrième (24–26 H cumulés) → 2SA, invitation de manche non forcing.\"]","SEF-Q685-B-015":"[\"SEF-Q685-B-015\",[[\"10\",\"9\",\"3\"],[\"D\",\"8\",\"4\"],[\"V\",\"7\",\"2\"],[\"R\",\"9\",\"6\",\"3\"]],6,[3,3,3,4],[\"Partenaire : 1SA\"],\"Passe\",[\"2SA\",\"2♣\",\"3SA\",\"Passe\"],\"Les adversaires passent sauf indication contraire. Quelle est votre enchère ?\",\"6 H sans majeure quatrième (21–23 H cumulés) → Passe, pour conserver la partielle.\"]","SEF-Q685-B-027":"[\"SEF-Q685-B-027\",[[\"V\",\"8\",\"4\",\"2\"],[\"D\",\"9\",\"7\",\"3\"],[\"R\",\"8\",\"6\"],[\"7\",\"2\"]],6,[4,4,3,2],[\"Partenaire : 2SA\"],\"3♣\",[\"3SA\",\"3♣\",\"3♦\",\"Passe\"],\"Les adversaires passent sauf indication contraire. Quelle est votre enchère ?\",\"6 H et deux majeures quatrièmes, force de manche face à 2SA → 3♣ Stayman, recherche des fits 4–4.\"]","SEF-Q685-B-038":"[\"SEF-Q685-B-038\",[[\"V\",\"8\",\"3\"],[\"R\",\"V\",\"9\",\"7\",\"4\"],[\"D\",\"6\",\"2\"],[\"8\",\"7\"]],7,[3,5,3,2],[\"Partenaire : 2SA\"],\"3♦\",[\"3♣\",\"3♥\",\"3♦\",\"Passe\"],\"Les adversaires passent sauf indication contraire. Quelle est votre enchère ?\",\"7 H, cinq Cœurs face à 2SA → 3♦ Texas Cœur ; 3♥ promet au moins trois atouts, 3SA en montre deux.\"]","SEF-Q685-B-042":"[\"SEF-Q685-B-042\",[[\"A\",\"D\",\"8\",\"4\"],[\"V\",\"7\"],[\"R\",\"9\",\"6\",\"2\"],[\"D\",\"8\",\"3\"]],12,[4,2,4,3],[\"Partenaire : 1SA\",\"Vous : 2♣\",\"Partenaire : 2♦\"],\"3SA\",[\"2SA\",\"3SA\",\"3♠\",\"3♥\"],\"Les adversaires passent sauf indication contraire. Quelle est votre enchère ?\",\"12 H et aucun fit majeur après 2♦ au Stayman → 3SA.\"]","SEF-Q685-B-044":"[\"SEF-Q685-B-044\",[[\"R\",\"7\",\"2\"],[\"A\",\"D\",\"8\",\"4\"],[\"D\",\"9\",\"6\"],[\"A\",\"8\",\"3\"]],15,[3,4,3,3],[\"Vous : 1SA (15–17 H)\",\"Adversaire : Passe\",\"Partenaire : 2♣ (Stayman)\",\"Adversaire : Contre (d'entame, indiquant des Trèfles)\"],\"2♥\",[\"2♥\",\"2♦\",\"Passe\",\"Surcontre\"],\"Accord QPJB sur le Contre d’entame. Quelle est votre enchère ?\",\"Quatre ♥ et l’As de ♣ → 2♥ pour recevoir l’entame ♣. Sur Stayman contré (accord QPJB), Passe nierait l’arrêt et Surcontre proposerait 2♣ surcontré.\"]","SEF-Q685-B-050":"[\"SEF-Q685-B-050\",[[\"R\",\"D\",\"8\",\"4\"],[\"V\",\"8\",\"3\"],[\"9\",\"7\",\"2\"],[\"9\",\"6\",\"3\"]],6,[4,3,3,3],[\"Partenaire : 2SA\",\"Vous : 3♣\",\"Partenaire : 3♠\"],\"4♠\",[\"3SA\",\"4SA\",\"4♠\",\"4♥\"],\"Les adversaires passent sauf indication contraire. Quelle est votre enchère ?\",\"6 H et fit ♠ 4–4 face à 2SA (20–21 H) → 4♠, valeurs de manche.\"]","SEF-Q685-B-053":"[\"SEF-Q685-B-053\",[[\"R\",\"7\"],[\"A\",\"D\",\"10\",\"9\",\"7\",\"4\"],[\"V\",\"9\",\"2\"],[\"D\",\"8\"]],12,[2,6,3,2],[\"Partenaire : 1SA\",\"Vous : 2♦\",\"Partenaire : 2♥\"],\"4♥\",[\"2SA\",\"3SA\",\"3♥\",\"4♥\"],\"Les adversaires passent sauf indication contraire. Quelle est votre enchère ?\",\"12 H et six ♥ → 4♥ : fit certain même si la rectification du Texas sur 1SA ne promet pas trois atouts.\"]","SEF-Q685-B-116":"[\"SEF-Q685-B-116\",[[\"9\",\"6\",\"2\"],[\"V\",\"8\"],[\"D\",\"10\",\"9\",\"8\",\"7\",\"4\"],[\"7\",\"3\"]],3,[3,2,6,2],[\"Partenaire : 1SA (15–17 H)\",\"Adversaire : Passe\"],\"3♣\",[\"2♠\",\"2♣\",\"2♦\",\"3♣\"],\"Quelle est votre enchère selon le traitement QPJB décrit dans la séquence ?\",\"3 H et six ♦ → 3♣ Texas ♦, puis Passe sur 3♦ ; 2♠ serait Texas ♣.\"]","SEF-Q685-B-138":"[\"SEF-Q685-B-138\",[[\"R\",\"D\",\"7\"],[\"A\",\"8\",\"3\"],[\"V\",\"9\",\"6\"],[\"A\",\"8\",\"4\",\"2\"]],14,[3,3,3,4],[\"Vous : 1♣\",\"Partenaire : 1♠\",\"Vous : 1SA\",\"Partenaire : 2♣ (Roudi)\"],\"2♠\",[\"2SA\",\"2♠\",\"2♥\",\"2♦\"],\"Quelle est votre enchère selon le traitement QPJB décrit dans la séquence ?\",\"14 H, trois ♠ → 2♠ au Roudi, soutien troisième maximum ; 2♥ indiquerait le minimum.\"]","SEF-Q685-B-146":"[\"SEF-Q685-B-146\",[[\"D\",\"7\"],[\"R\",\"V\",\"8\",\"4\"],[\"A\",\"9\",\"6\",\"2\"],[\"8\",\"6\",\"3\"]],10,[2,4,4,3],[\"Vous : Passe\",\"Adversaire : Passe\",\"Partenaire : 1♥ (3e position)\",\"Adversaire : Passe\"],\"2♣\",[\"1SA\",\"2♣\",\"2♥\",\"3♥\"],\"Quelle est votre enchère selon le traitement QPJB décrit dans la séquence ?\",\"10 H, quatre ♥ et doubleton ♠ (environ 13 HLD avec le neuvième atout) → 2♣ Drury ; 2SA après Passe exigerait singleton ou chicane.\"]","SEF-Q685-B-150":"[\"SEF-Q685-B-150\",[[\"D\",\"8\",\"3\"],[\"7\",\"2\"],[\"V\",\"9\",\"6\",\"2\"],[\"R\",\"8\",\"6\",\"4\"]],6,[3,2,4,4],[\"Vous : Passe\",\"Adversaire : Passe\",\"Partenaire : 1♥ (3e position)\",\"Adversaire : Passe\"],\"1SA\",[\"1SA\",\"1♠\",\"2♣\",\"2♥\"],\"Quelle est votre enchère selon le traitement QPJB décrit dans la séquence ?\",\"6 H, deux ♥ et trois ♠ → 1SA économique non forcing après Passe, sans fit ni majeure quatrième disponible. 2♣ Drury exige un soutien constructif.\"]","SEF-Q685-B-159":"[\"SEF-Q685-B-159\",[[\"A\",\"7\",\"2\"],[\"R\",\"D\",\"8\"],[\"V\",\"9\",\"6\",\"2\"],[\"V\",\"8\",\"6\"]],11,[3,3,4,3],[\"Vous : Passe (premier tour)\",\"Adversaire : Passe\",\"Partenaire : 1♥ (3e position)\",\"Adversaire : Passe\",\"Vous : 2♣ (Drury, fit Cœur)\",\"Adversaire : Passe\",\"Partenaire : 2♦ (enchère d’attente, espoir de manche)\",\"Adversaire : Passe\"],\"2♥\",[\"2SA\",\"2♥\",\"3♥\",\"4♥\"],\"Quelle est votre enchère selon le traitement QPJB décrit dans la séquence ?\",\"Après 2♣ Drury puis 2♦ d’attente, trois Cœurs : 2♥ précise le soutien. Dans l’accord QPJB, 3♥ en montrerait quatre.\"]","SEF-Q685-C-006":"[\"SEF-Q685-C-006\",[[\"9\",\"6\"],[\"D\",\"V\",\"8\",\"3\"],[\"R\",\"9\",\"7\",\"4\"],[\"8\",\"6\",\"2\"]],6,[2,4,4,3],[\"Adversaire : 2♠ (faible)\"],\"Passe\",[\"2SA\",\"3♥\",\"Contre\",\"Passe\"],\"Vous êtes vulnérables, les adversaires non vulnérables. L’adversaire de droite ouvre ; vous êtes en intervention immédiate. Quelle enchère choisissez-vous ?\",\"6 H et seulement quatre ♥ → Passe sur 2♠ faible, faute de force et de longueur pour 3♥.\"]","SEF-Q685-C-007":"[\"SEF-Q685-C-007\",[[\"A\",\"R\",\"D\",\"10\",\"8\",\"5\"],[\"9\",\"3\"],[\"A\",\"V\"],[\"7\",\"4\",\"2\"]],14,[6,2,2,3],[\"Adversaire : 2♥ (faible)\"],\"2♠\",[\"2SA\",\"2♠\",\"3♠\",\"Contre\"],\"Tous non vulnérables. L’adversaire de droite ouvre ; vous êtes en intervention immédiate. Quelle enchère choisissez-vous ?\",\"14 H, six beaux ♠ et valeurs utiles à ♦ → 2♠ naturel sans saut sur 2♥ faible.\"]","SEF-Q685-C-015":"[\"SEF-Q685-C-015\",[[\"8\",\"2\"],[\"A\",\"R\",\"D\",\"7\"],[\"9\",\"8\",\"3\"],[\"V\",\"7\",\"4\",\"2\"]],10,[2,4,3,4],[\"Adversaire : 1♥\",\"Partenaire : 1♠ (intervention)\",\"Adversaire : Passe\"],\"1SA\",[\"1SA\",\"2♠\",\"2♣\",\"2♦\"],\"Tous non vulnérables. Votre partenaire est intervenu naturellement, le troisième joueur a passé ; vous êtes le répondant à l’intervention. Quelle enchère choisissez-vous ?\",\"10 H, deux ♠ et triple arrêt ♥ → 1SA naturel, faute de fit ♠.\"]","SEF-Q685-C-028":"[\"SEF-Q685-C-028\",[[\"A\",\"D\",\"8\",\"4\"],[\"R\",\"V\",\"7\",\"5\"],[\"6\"],[\"R\",\"9\",\"4\",\"2\"]],13,[4,4,1,4],[\"Adversaire : 1♦\"],\"Contre\",[\"1SA\",\"1♠\",\"1♥\",\"Contre\"],\"Tous non vulnérables. L’adversaire de droite ouvre ; vous êtes en intervention immédiate. Quelle enchère choisissez-vous ?\",\"13 H, singleton ♦ et quatre cartes dans chaque couleur libre → Contre d’appel.\"]","SEF-Q685-C-029":"[\"SEF-Q685-C-029\",[[\"R\",\"V\",\"8\",\"4\"],[\"7\",\"2\"],[\"A\",\"D\",\"8\",\"3\"],[\"A\",\"9\",\"2\"]],14,[4,2,4,3],[\"Adversaire : 1♥\"],\"Contre\",[\"1SA\",\"1♠\",\"2♦\",\"Contre\"],\"Tous non vulnérables. L’adversaire de droite ouvre ; vous êtes en intervention immédiate. Quelle enchère choisissez-vous ?\",\"14 H, doubleton ♥, quatre ♠, quatre ♦ et trois ♣ → Contre d’appel.\"]","SEF-Q685-C-042":"[\"SEF-Q685-C-042\",[[\"D\",\"9\",\"8\",\"3\"],[\"8\",\"7\",\"2\"],[\"9\",\"6\",\"4\"],[\"7\",\"5\",\"3\"]],2,[4,3,3,3],[\"Adversaire : 2♥ (faible)\",\"Partenaire : Contre (d'appel)\",\"Adversaire : Passe\"],\"2♠\",[\"2SA\",\"2♠\",\"3♣\",\"Passe\"],\"Tous non vulnérables. Vous répondez au contre d’appel du partenaire ; le troisième joueur a passé. Accord : 2SA mini-cue-bid 8–11 H, forcing un tour, cue-bid de manche au palier de trois. Quelle enchère choisissez-vous ?\",\"2 H, quatre Piques et aucun arrêt Cœur → 2♠, réponse faible et non forcing, en deçà de la zone intermédiaire.\"]","SEF-Q685-C-069":"[\"SEF-Q685-C-069\",[[\"7\",\"2\"],[\"A\",\"8\",\"3\"],[\"A\",\"R\",\"V\",\"10\",\"9\",\"4\"],[\"8\",\"6\"]],12,[2,3,6,2],[\"Vous : 1♦\",\"Adversaire : Passe\",\"Partenaire : 1♥\",\"Adversaire : 1♠\"],\"2♦\",[\"1SA\",\"2♥\",\"2♦\",\"3♦\"],\"Vous avez ouvert d'une mineure, votre partenaire a répondu et le quatrième joueur intervient à 1♠. Quelle est votre redemande ?\",\"12 H, six Carreaux, sans arrêt Pique → 2♦ naturel ; 3♦ demanderait plus de force, 1SA une tenue.\"]","SEF-Q685-C-076":"[\"SEF-Q685-C-076\",[[\"R\",\"V\",\"8\",\"3\"],[\"7\",\"2\"],[\"D\",\"9\",\"4\"],[\"V\",\"8\",\"6\",\"2\"]],7,[4,2,3,4],[\"Adversaire : 2♠ (faible)\"],\"Passe\",[\"2SA\",\"3♣\",\"3♥\",\"Passe\"],\"Vous êtes vulnérables, les adversaires non vulnérables. L’adversaire de droite ouvre ; vous êtes en intervention immédiate. Quelle enchère choisissez-vous ?\",\"7 H, honneurs à ♠ adverse, aucune longue libre → Passe : force insuffisante pour 2SA.\"]","SEF-Q685-C-080":"[\"SEF-Q685-C-080\",[[\"R\",\"V\",\"8\",\"4\"],[\"7\",\"3\"],[\"9\",\"6\",\"5\"],[\"8\",\"7\",\"4\",\"2\"]],4,[4,2,3,4],[\"Adversaire : 1♦\",\"Partenaire : Contre (d'appel)\",\"Adversaire : Passe\"],\"1♠\",[\"1♠\",\"1♥\",\"2♠\",\"2♣\"],\"Tous non vulnérables. Vous répondez au contre d’appel du partenaire ; le troisième joueur a passé. Quelle enchère choisissez-vous ?\",\"4 H et quatre Piques. Réponse minimale à 1♠ ; un saut surestimerait la force.\"]","SEF-Q685-C-095":"[\"SEF-Q685-C-095\",[[\"8\",\"3\"],[\"R\",\"D\",\"V\",\"10\",\"9\",\"7\"],[\"8\",\"6\",\"4\"],[\"7\",\"2\"]],6,[2,6,3,2],[],\"2♥\",[\"1♥\",\"2♠\",\"2♥\",\"3♥\"],\"Tous non vulnérables. Vous êtes donneur en première position. Quelle enchère choisissez-vous ?\",\"6 H concentrés dans six beaux ♥ RDV1097, sans autre majeure quatrième → 2♥ faible (6–10 H) en première position. Une main d'ouverture au palier de un ne se barre pas à 2♥.\"]","SEF-Q685-C-097":"[\"SEF-Q685-C-097\",[[\"A\",\"R\",\"8\",\"3\"],[\"9\",\"8\",\"6\",\"5\",\"4\",\"2\"],[\"7\",\"2\"],[\"9\"]],7,[4,6,2,1],[],\"Passe\",[\"1♥\",\"2♥\",\"3♥\",\"Passe\"],\"Vous êtes vulnérables, les adversaires non vulnérables. Vous êtes donneur en première position. Quelle enchère choisissez-vous ?\",\"7 H hors des six ♥ sans honneur, quatre ♠, vulnérabilité défavorable → Passe plutôt qu'un deux faible trompeur.\"]","SEF-Q685-C-099":"[\"SEF-Q685-C-099\",[[\"R\",\"D\",\"V\",\"10\",\"9\",\"8\",\"7\"],[\"7\",\"2\"],[\"9\"],[\"8\",\"6\",\"4\"]],6,[7,2,1,3],[],\"3♠\",[\"1♠\",\"2♠\",\"3♠\",\"4♠\"],\"Vous êtes non vulnérables contre vulnérables. Vous êtes donneur en première position. Quelle enchère choisissez-vous ?\",\"6 H dans sept Piques RDV10987, sans défense annexe : barrage à 3♠ à vulnérabilité favorable.\"]","SEF-Q685-C-116":"[\"SEF-Q685-C-116\",[[\"V\",\"8\",\"3\"],[\"7\",\"2\"],[\"R\",\"D\",\"9\",\"8\",\"4\"],[\"8\",\"6\",\"3\"]],6,[3,2,5,3],[\"Adversaire : 1♦\",\"Partenaire : Passe\",\"Adversaire : Passe\"],\"Passe\",[\"1SA\",\"1♠\",\"1♥\",\"Passe\"],\"Vous êtes vulnérables, les adversaires non vulnérables. Vous êtes en quatrième position, en réveil après l’ouverture adverse et deux Passe. Quelle enchère choisissez-vous ?\",\"6 H surtout dans la couleur adverse, sans longue libre ni force pour SA → Passe.\"]","SEF-Q685-C-132":"[\"SEF-Q685-C-132\",[[\"7\",\"3\"],[\"R\",\"8\",\"4\"],[\"A\",\"D\",\"9\",\"7\",\"4\"],[\"V\",\"6\",\"2\"]],10,[2,3,5,3],[\"Partenaire : 1♥\",\"Adversaire : 1♠\"],\"2SA\",[\"2SA\",\"2♥\",\"3SA\",\"3♥\"],\"Tous non vulnérables. Votre partenaire ouvre et l’adversaire de droite intervient naturellement. Quelle est votre réponse ?\",\"12 HLD (10 H + 1 L + 1 D), trois ♥ → 2SA fitté (11–15 HLD), sans arrêt ♠ exigé. Après Contre : Truscott, quatre atouts et 11–12 HLD.\"]","SEF-Q685-C-133":"[\"SEF-Q685-C-133\",[[\"8\"],[\"A\",\"D\",\"7\"],[\"R\",\"V\",\"9\",\"6\"],[\"D\",\"9\",\"7\",\"4\",\"2\"]],12,[1,3,4,5],[\"Partenaire : 1♥\",\"Adversaire : 1♠\"],\"2SA\",[\"2SA\",\"2♥\",\"3SA\",\"3♥\"],\"Tous non vulnérables. Votre partenaire ouvre et l’adversaire de droite intervient naturellement. Quelle est votre réponse ?\",\"15 HLD (12 H + 1 L + 2 D), trois ♥ → 2SA fitté, borne haute (11–15 HLD). Après Contre, 2SA Truscott : quatre atouts et 11–12 HLD.\"]","SEF-Q685-C-140":"[\"SEF-Q685-C-140\",[[\"A\",\"D\",\"7\"],[\"R\",\"V\",\"9\",\"4\"],[\"7\"],[\"D\",\"9\",\"8\",\"6\",\"4\"]],12,[3,4,1,5],[\"Partenaire : 1♠\",\"Adversaire : 2♦\"],\"2SA\",[\"2SA\",\"2♠\",\"3♠\",\"3♦\"],\"Tous non vulnérables. Votre partenaire ouvre et l’adversaire de droite intervient naturellement. Quelle est votre réponse ?\",\"15 HLD (12 H + 1 L + 2 D), trois ♠ → 2SA fitté, borne haute (11–15 HLD).\"]","SEF-Q685-C-144":"[\"SEF-Q685-C-144\",[[\"D\",\"8\",\"4\"],[\"A\",\"V\",\"7\",\"3\"],[\"R\",\"V\",\"9\"],[\"8\",\"6\",\"3\"]],11,[3,4,3,3],[\"Partenaire : 1♠\",\"Adversaire : Contre\"],\"Surcontre\",[\"1SA\",\"2SA\",\"2♠\",\"Surcontre\"],\"Tous non vulnérables. Votre partenaire ouvre et l’adversaire contre d’appel. Quelle est votre réponse dans le traitement étudié ?\",\"11 H, trois ♠ → Surcontre positif parmi les choix proposés ; 2SA Truscott demanderait quatre atouts, 2♠ sous-évaluerait la main.\"]","SEF-Q685-C-145":"[\"SEF-Q685-C-145\",[[\"7\",\"2\"],[\"A\",\"R\",\"D\",\"7\"],[\"D\",\"V\",\"9\",\"4\"],[\"V\",\"8\",\"3\"]],13,[2,4,4,3],[\"Partenaire : 1♠\",\"Adversaire : Contre\"],\"Surcontre\",[\"1SA\",\"2SA\",\"2♠\",\"Surcontre\"],\"Tous non vulnérables. Votre partenaire ouvre et l’adversaire contre d’appel. Quelle est votre réponse dans le traitement étudié ?\",\"13 H, deux ♠ seulement → Surcontre positif (10 H ou plus) ; 2SA Truscott demanderait quatre atouts.\"]","SEF-Q685-C-156":"[\"SEF-Q685-C-156\",[[\"7\",\"2\"],[\"A\",\"D\",\"V\",\"10\",\"9\",\"8\"],[\"8\",\"3\"],[\"9\",\"6\",\"4\"]],7,[2,6,2,3],[\"Partenaire : 1♦\",\"Adversaire : 1SA (intervention naturelle)\"],\"2♥\",[\"2♠\",\"2♥\",\"2♦\",\"Contre\"],\"Non vulnérable contre vulnérables, vous n'avez pas passé d'entrée. Votre partenaire ouvre de 1♦ ; l'adversaire intervient naturellement à 1SA. Quelle est votre réponse dans le traitement étudié au QPJB ?\",\"7 H, six ♥ → 2♥ naturel non forcing pour jouer la partielle ; Contre serait punitif.\"]","SEF-Q685-C-160":"[\"SEF-Q685-C-160\",[[\"D\",\"8\",\"3\"],[\"R\",\"9\",\"8\",\"6\",\"4\"],[\"7\",\"2\"],[\"9\",\"6\",\"4\"]],5,[3,5,2,3],[\"Adversaire : 1♣\",\"Partenaire : Contre\",\"Adversaire : Passe\"],\"1♥\",[\"1♠\",\"1♥\",\"2♥\",\"Passe\"],\"Tous non vulnérables. L'adversaire ouvre, le partenaire contre d'appel et le troisième joueur passe. Vous êtes en réponse au contre. Quelle enchère choisissez-vous ?\",\"5 H et cinq Cœurs → 1♥, réponse minimale sur Contre d’appel suivi de Passe, obligatoire sauf main exceptionnelle de pénalité.\"]","SEF-Q685-C-163":"[\"SEF-Q685-C-163\",[[\"R\",\"D\",\"V\",\"10\",\"8\",\"4\"],[\"7\"],[\"9\",\"6\",\"3\"],[\"8\",\"5\",\"2\"]],6,[6,1,3,3],[],\"2♠\",[\"1♠\",\"2♠\",\"3♠\",\"Passe\"],\"Vous êtes non vulnérables contre vulnérables. Vous êtes donneur en première position. Quelle enchère choisissez-vous ?\",\"6 H dans six Piques RDV1084, singleton Cœur et vulnérabilité favorable → 2♠ faible, sans la force d’ouverture de 1♠.\"]","SEF-Q685-C-164":"[\"SEF-Q685-C-164\",[[\"A\",\"8\",\"3\"],[\"A\",\"R\",\"D\",\"10\",\"9\",\"8\"],[\"7\"],[\"9\",\"6\",\"4\"]],13,[3,6,1,3],[],\"1♥\",[\"1♥\",\"2♥\",\"3♥\",\"Passe\"],\"Tous non vulnérables. Vous êtes donneur en première position. Quelle enchère choisissez-vous ?\",\"13 H et six Cœurs. Ouverture de 1♥ ; 2♥ faible est limité à 6–10 H.\"]","SEF-Q685-D-001":"[\"SEF-Q685-D-001\",[[\"D\",\"7\"],[\"R\",\"10\",\"8\",\"6\",\"4\",\"2\"],[\"9\",\"8\"],[\"V\",\"7\",\"5\"]],6,[2,6,2,3],[\"Partenaire : 1♦\",\"Vous : 1♥\",\"Partenaire : 1♠\"],\"2♥\",[\"2SA\",\"2♣\",\"2♥\",\"3SA\"],\"Quelle enchère choisissez-vous ? Les enchères adverses non indiquées sont des Passes.\",\"8 HL et six ♥ → 2♥, répétition naturelle non forcing ; quatrième couleur forcing ou 2SA exigeraient davantage de force.\"]","SEF-Q685-D-011":"[\"SEF-Q685-D-011\",[[\"D\",\"V\",\"9\",\"8\",\"6\"],[\"A\",\"D\",\"8\"],[\"R\",\"V\",\"7\"],[\"9\",\"2\"]],13,[5,3,3,2],[\"Partenaire : 1♣\",\"Vous : 1♠\",\"Partenaire : 2♣\",\"Vous : 2♦ (troisième couleur forcing)\",\"Partenaire : 2♠ (trois cartes à Pique)\"],\"4♠\",[\"2SA\",\"3♠\",\"3♣\",\"4♠\"],\"L'ouvreur est minimum et vous avez écarté le chelem. Quel contrat de manche choisissez-vous ? Les enchères adverses non indiquées sont des Passes.\",\"13 H, fit Pique 5–3 établi après la troisième couleur forcing → 4♠, face à un ouvreur minimum, sans projet de chelem.\"]","SEF-Q685-D-018":"[\"SEF-Q685-D-018\",[[\"9\",\"8\",\"7\",\"4\"],[\"10\",\"8\",\"6\",\"3\",\"2\"],[],[\"9\",\"7\",\"5\",\"4\"]],0,[4,5,0,4],[\"Partenaire : 2♣ (fort indéterminé)\"],\"2♦\",[\"2SA\",\"2♥\",\"2♦\",\"Passe\"],\"Sur 2♣ fort indéterminé, quelle première réponse ? Les enchères adverses non indiquées sont des Passes.\",\"0 H et chicane ♦ → 2♦, relais obligatoire sur 2♣ fort indéterminé, sans promesse de force ni de ♦.\"]","SEF-Q685-D-019":"[\"SEF-Q685-D-019\",[[\"A\",\"R\",\"9\",\"6\"],[\"A\",\"D\",\"8\",\"5\"],[\"7\"],[\"R\",\"D\",\"8\",\"6\"]],18,[4,4,1,4],[\"Partenaire : 2♣ (fort indéterminé)\"],\"2♦\",[\"2SA\",\"2♥\",\"2♦\",\"3♦\"],\"Quelle réponse immédiate à l'ouverture artificielle ? Les enchères adverses non indiquées sont des Passes.\",\"18 H → 2♦, relais systématique sur 2♣ fort indéterminé. Les ambitions de chelem s’expriment ensuite.\"]","SEF-Q685-D-047":"[\"SEF-Q685-D-047\",[[\"7\"],[\"V\",\"9\",\"8\",\"6\",\"4\"],[\"D\",\"9\",\"7\",\"3\"],[\"8\",\"6\",\"2\"]],3,[1,5,4,3],[\"Adversaire : 1SA (15-17 H)\",\"Partenaire : 2♣ (Landy)\",\"Adversaire : Passe\"],\"2♥\",[\"2♠\",\"2♥\",\"2♦\",\"3♥\"],\"Votre partenaire intervient à 2♣ Landy sur 1SA adverse ; le troisième joueur passe. Quelle est votre réponse dans le Multi-Landy QPJB ?\",\"3 H, cinq ♥ face à quatre au moins (neuf atouts minimum) → 2♥ économique ; 2♦ sans préférence nette. Saut préventif selon circonstances.\"]","SEF-Q685-D-050":"[\"SEF-Q685-D-050\",[[\"8\",\"4\"],[\"7\",\"3\"],[\"R\",\"V\",\"9\",\"8\",\"4\"],[\"10\",\"7\",\"6\",\"3\"]],4,[2,2,5,4],[\"Adversaire : 1SA (15-17 H)\",\"Partenaire : 2♣ (Landy)\",\"Adversaire : Passe\"],\"2♦\",[\"2SA\",\"2♠\",\"2♥\",\"2♦\"],\"Votre partenaire intervient à 2♣ Landy sur 1SA adverse ; le troisième joueur passe. Quelle est votre réponse dans le Multi-Landy QPJB ?\",\"Majeures 2–2, aucun fit huitième assuré → 2♦ relais demandant la plus longue ; les cinq ♦ ne motivent pas ce code.\"]","SEF-Q685-D-057":"[\"SEF-Q685-D-057\",[[\"A\",\"D\",\"8\",\"4\"],[\"R\",\"10\",\"7\",\"3\"],[\"8\",\"6\"],[\"V\",\"9\",\"7\"]],10,[4,4,2,3],[\"Partenaire : 1SA (15–17 H)\",\"Adversaire : Contre (bicolore mineure–majeure)\"],\"2♣\",[\"2♣\",\"2♥\",\"2♦\",\"Surcontre\"],\"Accord QPJB : réponses usuelles conservées après Contre mineure-majeure artificiel. Les enchères adverses non indiquées sont des Passes.\",\"10 H, deux majeures quatrièmes → 2♣ Stayman, conservé dans l’accord QPJB sur Contre artificiel mineure–majeure ; Surcontre serait à visée punitive.\"]","SEF-Q685-D-058":"[\"SEF-Q685-D-058\",[[\"D\",\"8\",\"4\"],[\"V\",\"10\",\"9\",\"6\",\"3\",\"2\"],[\"7\"],[\"9\",\"8\",\"2\"]],3,[3,6,1,3],[\"Partenaire : 1SA (15–17 H)\",\"Adversaire : Contre (bicolore mineure–majeure)\"],\"2♦\",[\"2♣\",\"2♥\",\"2♦\",\"Surcontre\"],\"Accord QPJB : réponses usuelles conservées après Contre mineure-majeure artificiel. Les enchères adverses non indiquées sont des Passes.\",\"3 H, six ♥ → 2♦ Texas ♥ de partielle, conservé dans l’accord QPJB sur Contre artificiel ; sur 2♣ Landy, 2♦ serait naturel.\"]","SEF-Q685-D-070":"[\"SEF-Q685-D-070\",[[\"R\",\"V\",\"8\",\"3\"],[\"A\",\"R\",\"9\"],[\"A\",\"D\",\"7\"],[\"9\",\"8\",\"4\"]],17,[4,3,3,3],[\"Vous : 1SA (15-17 H)\",\"Adversaire : 2♥ (naturel)\",\"Partenaire : 3♦ (Texas impossible : Stayman forcing de manche)\",\"Adversaire : Passe\"],\"3♠\",[\"3SA\",\"3♠\",\"3♥\",\"4♠\"],\"Rubensohl : 3♦ Texas impossible forcing de manche. Les enchères adverses non indiquées sont des Passes.\",\"Quatre ♠ après le Texas impossible → 3♠, majeure libre prioritaire sur 3SA malgré l’arrêt ♥.\"]","SEF-Q685-D-077":"[\"SEF-Q685-D-077\",[[\"R\",\"V\",\"10\",\"9\",\"7\",\"3\"],[\"A\",\"D\",\"9\",\"8\",\"6\"],[\"7\"],[\"8\"]],10,[6,5,1,1],[\"Adversaire : 1♣\"],\"2♦\",[\"1♥\",\"2SA\",\"2♦\",\"Contre\"],\"Intervention directe, vulnérabilité favorable, Michaëls précisés. Les enchères adverses non indiquées sont des Passes.\",\"Six ♠ et cinq ♥ → 2♦ Michaël précisé sur 1♣ ; une intervention naturelle ne montrerait qu’une majeure.\"]","SEF-Q685-D-080":"[\"SEF-Q685-D-080\",[[\"7\"],[\"A\",\"R\",\"V\",\"10\",\"8\"],[\"8\",\"4\"],[\"R\",\"D\",\"9\",\"7\",\"3\"]],13,[1,5,2,5],[\"Adversaire : 1♠\"],\"2♠\",[\"2SA\",\"2♠\",\"2♥\",\"3♣\"],\"Intervention directe, non vulnérable contre vulnérables, vous jouez les Michaël précisés. Quelle est votre enchère ?\",\"♥–♣ 5–5 → 2♠, cue-bid Michaël sur 1♠ ; 3♣ montrerait ♥–♦.\"]","SEF-Q685-D-085":"[\"SEF-Q685-D-085\",[[\"A\",\"R\",\"V\",\"9\",\"8\",\"6\"],[\"7\"],[\"A\",\"V\",\"7\",\"3\"],[\"8\",\"4\"]],13,[6,1,4,2],[\"Adversaire : 1♥\"],\"1♠\",[\"1♠\",\"2SA\",\"2♥\",\"3♣\"],\"Votre adversaire ouvre de 1♥. Quelle intervention décrit votre main ?\",\"13 H, six ♠ et quatre ♦ → 1♠ naturel ; Michaël exige au moins 5–5 et un saut faible masquerait la force.\"]","SEF-Q685-D-087":"[\"SEF-Q685-D-087\",[[\"7\"],[\"D\",\"10\",\"8\",\"6\",\"3\"],[\"V\",\"9\",\"8\",\"4\"],[\"9\",\"6\",\"2\"]],3,[1,5,4,3],[\"Adversaire : 1♣\",\"Partenaire : 2♦ (Michaël précisé)\",\"Adversaire : Passe\"],\"2♥\",[\"2♠\",\"2♥\",\"3♠\",\"3♥\"],\"Quelle préférence simple sans ambition de manche ? Les enchères adverses non indiquées sont des Passes.\",\"3 H, cinq ♥ et un ♠ : dix atouts ♥ au moins → 2♥, préférence économique demandée ; saut préventif discutable selon vulnérabilité et accords.\"]","SEF-Q685-D-088":"[\"SEF-Q685-D-088\",[[\"V\",\"9\",\"8\",\"6\",\"4\"],[\"7\"],[\"9\",\"7\",\"5\",\"3\"],[\"D\",\"8\",\"2\"]],3,[5,1,4,3],[\"Adversaire : 1♦\",\"Partenaire : 2♦ (Michaël précisé)\",\"Adversaire : Passe\"],\"2♠\",[\"2♠\",\"2♥\",\"3♠\",\"3♥\"],\"Quelle préférence économique ? Les enchères adverses non indiquées sont des Passes.\",\"Cinq ♠ et un ♥ : dix atouts ♠ au moins → 2♠, préférence économique demandée ; un saut préventif dépend notamment de la vulnérabilité.\"]","SEF-Q685-D-090":"[\"SEF-Q685-D-090\",[[\"V\",\"8\",\"4\"],[\"D\",\"10\",\"9\",\"6\",\"3\"],[\"7\",\"2\"],[\"9\",\"6\",\"3\"]],3,[3,5,2,3],[\"Adversaire : 1♠\",\"Partenaire : 2♠ (Michaël précisé)\",\"Adversaire : Passe\"],\"3♥\",[\"2SA\",\"3♣\",\"3♥\",\"4♥\"],\"Quelle préférence simple dans l'accord Michaëls précisés ? Les enchères adverses non indiquées sont des Passes.\",\"Cinq ♥ et trois ♣ : dix atouts ♥ au moins → 3♥, préférence simple, non une invitation.\"]","SEF-Q685-D-098":"[\"SEF-Q685-D-098\",[[\"D\",\"V\",\"8\",\"4\"],[\"R\",\"9\",\"2\"],[\"D\",\"7\",\"5\"],[\"V\",\"8\",\"3\"]],9,[4,3,3,3],[\"Partenaire : 4SA (Blackwood 5 clés)\"],\"5♣\",[\"5♠\",\"5♣\",\"5♥\",\"5♦\"],\"Atout Pique agréé. Répondez au Blackwood 5 clés 30–41. Les enchères adverses non indiquées sont des Passes.\",\"Atout Pique : aucun As ni ♠R → 5♣ (0 ou 3 clés). La Dame d’atout n’est pas une clé.\"]","SEF-Q685-D-100":"[\"SEF-Q685-D-100\",[[\"D\",\"10\",\"9\",\"7\",\"6\"],[\"R\",\"8\"],[\"A\",\"4\",\"2\"],[\"D\",\"8\",\"3\"]],11,[5,2,3,3],[\"Partenaire : 4SA (Blackwood 5 clés)\"],\"5♦\",[\"5♠\",\"5♣\",\"5♥\",\"5♦\"],\"Atout Pique agréé. Répondez au Blackwood 5 clés 30–41. Les enchères adverses non indiquées sont des Passes.\",\"Seul ♦A compte comme clé à l’atout Pique ; ♥R est annexe → 5♦ (1 ou 4 clés).\"]","SEF-Q685-D-101":"[\"SEF-Q685-D-101\",[[\"A\",\"D\",\"8\"],[\"R\",\"V\",\"9\",\"7\",\"6\"],[\"A\",\"7\"],[\"A\",\"8\",\"4\"]],18,[3,5,2,3],[\"Partenaire : 4SA (Blackwood 5 clés)\"],\"5♦\",[\"5♠\",\"5♣\",\"5♥\",\"5♦\"],\"Atout Cœur agréé. Répondez au Blackwood 5 clés 30–41. Les enchères adverses non indiquées sont des Passes.\",\"Quatre clés (♠A, ♦A, ♣A, ♥R, atout Cœur) → 5♦ (1 ou 4).\"]","SEF-Q685-D-106":"[\"SEF-Q685-D-106\",[[\"D\",\"V\",\"9\",\"4\"],[\"7\",\"6\"],[\"A\",\"9\",\"8\",\"5\"],[\"V\",\"7\",\"2\"]],8,[4,2,4,3],[\"Partenaire : 1♠\",\"Adversaire : Passe\",\"Vous : 3♠ (soutien avec quatre atouts)\",\"Adversaire : Passe\",\"Partenaire : 4♣ (contrôle Trèfle, exploration du chelem)\",\"Adversaire : Passe\"],\"4♦\",[\"4SA\",\"4♠\",\"4♥\",\"4♦\"],\"Atout Pique fixé. Le partenaire a annoncé son contrôle Trèfle : quelle enchère de contrôle faites-vous ? Les enchères adverses non indiquées sont des Passes.\",\"As de Carreau, contrôle du premier tour. 4♦ annonce le contrôle le plus économique.\"]","SEF-Q685-D-109":"[\"SEF-Q685-D-109\",[[\"R\",\"9\",\"8\",\"6\"],[\"D\",\"8\",\"7\",\"5\"],[],[\"V\",\"10\",\"9\",\"8\",\"3\"]],6,[4,4,0,5],[\"Partenaire : 1♠\",\"Adversaire : Passe\",\"Vous : 3♠ (soutien avec quatre atouts)\",\"Adversaire : Passe\",\"Partenaire : 4♣ (contrôle Trèfle, exploration du chelem)\",\"Adversaire : Passe\"],\"4♦\",[\"4SA\",\"4♠\",\"4♥\",\"4♦\"],\"Atout Pique fixé. Quelle annonce de contrôle économique ? Les enchères adverses non indiquées sont des Passes.\",\"Chicane Carreau, contrôle du premier tour à l’atout Pique. 4♦ est prioritaire.\"]","SEF-Q685-D-111":"[\"SEF-Q685-D-111\",[[\"D\",\"10\",\"8\",\"6\"],[\"R\",\"8\"],[\"D\",\"V\",\"9\",\"4\"],[\"V\",\"7\",\"2\"]],9,[4,2,4,3],[\"Partenaire : 1♠\",\"Adversaire : Passe\",\"Vous : 3♠ (soutien avec quatre atouts)\",\"Adversaire : Passe\",\"Partenaire : 4♣ (contrôle Trèfle, exploration du chelem)\",\"Adversaire : Passe\"],\"4♥\",[\"4SA\",\"4♠\",\"4♥\",\"4♦\"],\"Atout Pique fixé. Poursuivez les contrôles de façon économique. Les enchères adverses non indiquées sont des Passes.\",\"Roi de Cœur (contrôle du deuxième tour), mais ♦DV94 sans contrôle → 4♥, en sautant 4♦.\"]","SEF-Q685-D-118":"[\"SEF-Q685-D-118\",[[\"R\",\"V\",\"8\",\"6\"],[\"A\",\"D\",\"8\",\"4\"],[\"7\"],[\"V\",\"9\",\"8\",\"3\"]],11,[4,4,1,4],[\"Partenaire : 1♠\"],\"4♦\",[\"2SA\",\"3♠\",\"4♠\",\"4♦\"],\"Vous souhaitez décrire votre soutien de manche en une enchère. Quel soutien convient le mieux ? Les enchères adverses non indiquées sont des Passes.\",\"11 H, quatre Piques et singleton Carreau → 4♦ Splinter, valeurs de manche réévaluées et courte, non longueur.\"]","SEF-Q685-D-156":"[\"SEF-Q685-D-156\",[[\"A\",\"R\",\"D\"],[\"A\",\"V\",\"8\"],[\"R\",\"D\",\"V\",\"7\"],[\"R\",\"8\",\"3\"]],23,[3,3,4,3],[],\"2♣\",[\"1♥\",\"2SA\",\"2♣\",\"2♦\"],\"Vous êtes donneur. Choisissez l’ouverture selon la force régulière. Les enchères adverses non indiquées sont des Passes.\",\"23 H réguliers → 2♣ fort indéterminé, puis 2SA. L’ouverture de 2SA est limitée à 20–21 H.\"]","SEF-Q685-D-161":"[\"SEF-Q685-D-161\",[[\"A\",\"R\",\"8\"],[\"A\",\"D\",\"7\"],[\"A\",\"R\",\"V\",\"9\"],[\"D\",\"8\",\"3\"]],23,[3,3,4,3],[\"Vous : 2♣ (fort indéterminé)\",\"Partenaire : 2♦ (relais)\"],\"2SA\",[\"2SA\",\"2♥\",\"3SA\",\"3♣\"],\"Quelle redemande économique décrit votre force régulière ? Les enchères adverses non indiquées sont des Passes.\",\"23 H réguliers : redemande de 2SA après 2♣–2♦ (22–23 H).\"]","SEF-Q685-D-162":"[\"SEF-Q685-D-162\",[[\"A\",\"R\",\"D\"],[\"A\",\"R\",\"8\"],[\"A\",\"D\",\"9\",\"7\"],[\"D\",\"8\",\"3\"]],24,[3,3,4,3],[\"Vous : 2♦ (forcing de manche)\",\"Partenaire : 2♥ (réponse négative, sans As)\"],\"2SA\",[\"2SA\",\"2♠\",\"3SA\",\"3♦\"],\"Quelle redemande naturelle et économique ? Les enchères adverses non indiquées sont des Passes.\",\"24 H réguliers : redemande de 2SA après 2♦ forcing de manche et 2♥ négatif. La manche reste obligatoire.\"]","SEF-Q685-D-170":"[\"SEF-Q685-D-170\",[[\"7\"],[\"9\",\"8\",\"6\"],[\"7\"],[\"A\",\"R\",\"D\",\"V\",\"10\",\"9\",\"8\",\"7\"]],10,[1,3,1,8],[\"Vous : 3SA (gambling)\",\"Adversaire : Passe\",\"Partenaire : 4♣ (passe ou corrige)\",\"Adversaire : Passe\"],\"Passe\",[\"4SA\",\"4♥\",\"4♦\",\"Passe\"],\"Vous avez ouvert 3SA Gambling en première position. Le partenaire annonce 4♣ passe ou corrige. Quelle est votre enchère ? Les enchères adverses non indiquées sont des Passes. Accord QPJB : mineure maîtresse d’au moins sept cartes.\",\"Huit Trèfles maîtres : Passe sur 4♣ passe-ou-corrige. L’accord QPJB autorise une mineure maîtresse de sept cartes ou plus.\"]","SEF-V3-006-3":"[\"SEF-V3-006-3\",[[\"R\",\"9\",\"5\",\"4\"],[\"A\",\"V\",\"3\"],[\"D\",\"4\",\"3\"],[\"V\",\"7\",\"2\"]],11,[4,3,3,3],[\"Partenaire : 1SA\",\"Vous : 2♣\",\"Partenaire : 2♦\"],\"3SA\",[\"2SA\",\"3SA\",\"3♥\",\"Passe\"],\"Ton partenaire a ouvert de 1SA, tu as utilisé le Stayman. Quelle est maintenant ton enchère ?\",\"11 H, 26–28 H cumulés et aucun fit majeur après 2♦ au Stayman → 3SA, non 2SA propositionnel.\"]","SEF-V3-008-2":"[\"SEF-V3-008-2\",[[\"R\",\"D\",\"8\"],[\"D\",\"10\",\"9\",\"7\"],[\"6\",\"5\",\"4\"],[\"A\",\"9\",\"7\"]],11,[3,4,3,3],[\"Partenaire : 1SA\",\"Vous : 2♣\",\"Partenaire : 2♦\"],\"3SA\",[\"2SA\",\"3SA\",\"3♥\",\"Passe\"],\"Ton partenaire a ouvert de 1SA, tu as utilisé le Stayman. Quelle est maintenant ton enchère ?\",\"11 H, 26–28 H cumulés et aucun fit ♥ après 2♦ au Stayman → 3SA.\"]","SEF-V3-018-1":"[\"SEF-V3-018-1\",[[\"10\",\"9\",\"6\"],[\"A\",\"R\",\"10\",\"8\",\"7\",\"6\"],[\"R\",\"7\"],[\"V\",\"3\"]],11,[3,6,2,2],[\"Partenaire : 1SA\",\"Vous : 2♦\",\"Partenaire : 2♥\"],\"4♥\",[\"2SA\",\"3SA\",\"4♥\",\"Passe\"],\"Votre partenaire a ouvert de 1SA (15–17 H). Vous avez fait un Texas à 2♦ pour les Cœurs, rectifié par l'ouvreur à 2♥. Quelle est votre deuxième enchère ?\",\"11 H et six ♥ face à 15–17 H réguliers → 4♥, au moins huit atouts et valeurs de manche.\"]","SEF-V3-024-1":"[\"SEF-V3-024-1\",[[\"D\",\"V\",\"7\",\"4\"],[\"D\",\"8\",\"2\"],[\"V\",\"10\",\"3\"],[\"9\",\"6\",\"2\"]],6,[4,3,3,3],[\"Partenaire : 2SA\",\"Vous : 3♣\",\"Partenaire : 3♠\"],\"4♠\",[\"3SA\",\"4SA\",\"4♠\",\"Passe\"],\"Après ton Stayman sur 2SA, le partenaire a répondu. Que décides-tu ?\",\"6 H face à 20–21 H et fit ♠ 4–4 après le Stayman → 4♠.\"]","SEF-V3-027-2":"[\"SEF-V3-027-2\",[[\"R\",\"6\",\"3\"],[\"R\",\"V\",\"10\",\"6\",\"2\"],[\"A\",\"V\",\"10\"],[\"8\",\"6\"]],12,[3,5,3,2],[\"Adversaire : 1♣\"],\"1♥\",[\"1SA\",\"1♥\",\"Contre\",\"Passe\"],\"Votre adversaire de droite ouvre de 1♣. Vous êtes en deuxième position. Quelle est votre enchère selon le SEF ?\",\"12 H et cinq ♥ (13 HL) → 1♥ naturel, plus précis que Contre d’appel.\"]","SEF-V3-028-1":"[\"SEF-V3-028-1\",[[\"A\",\"4\"],[\"D\",\"V\",\"9\",\"7\",\"5\"],[\"D\",\"9\",\"2\"],[\"R\",\"D\",\"9\"]],14,[2,5,3,3],[\"Adversaire : 1♣\"],\"1♥\",[\"1SA\",\"1♥\",\"Contre\",\"Passe\"],\"Votre adversaire de droite ouvre de 1♣. Vous êtes en deuxième position. Quelle est votre enchère selon le SEF ?\",\"14 H et cinq ♥ (15 HL) → 1♥ naturel. Malgré l’arrêt ♣, 1SA exige 16–18 HL ; deux ♠ gênent Contre.\"]","SEF-V3-047-4":"[\"SEF-V3-047-4\",[[\"A\",\"9\",\"8\",\"6\"],[\"A\",\"R\",\"V\",\"9\"],[\"9\",\"8\",\"5\",\"4\"],[\"3\"]],12,[4,4,4,1],[\"Adversaire : 1♣\"],\"Contre\",[\"1SA\",\"2♣\",\"Contre\",\"Passe\"],\"Votre adversaire de droite ouvre de 1♣. Vous êtes en intervention directe, en deuxième position. Quelle est votre enchère selon le SEF ?\",\"12 H, singleton ♣ et quatre cartes dans chaque couleur libre → Contre d’appel, choix du fit par le partenaire.\"]","SEF-V3-049-2":"[\"SEF-V3-049-2\",[[\"R\",\"7\",\"5\",\"2\"],[\"R\"],[\"A\",\"8\",\"5\",\"2\"],[\"D\",\"7\",\"6\",\"3\"]],12,[4,1,4,4],[\"Adversaire : 1♥\"],\"Contre\",[\"1SA\",\"2♣\",\"Contre\",\"Passe\"],\"Votre adversaire de droite ouvre de 1♥. Vous êtes en deuxième position. Quelle est votre enchère selon le SEF ?\",\"12 H, singleton ♥ et quatre cartes dans chaque couleur libre → Contre d’appel.\"]","SEF-V3-050-1":"[\"SEF-V3-050-1\",[[\"8\"],[\"R\",\"10\",\"7\",\"4\"],[\"A\",\"D\",\"9\",\"8\"],[\"R\",\"9\",\"6\",\"2\"]],12,[1,4,4,4],[\"Adversaire : 1♠\"],\"Contre\",[\"1SA\",\"2♣\",\"Contre\",\"Passe\"],\"Votre adversaire de droite ouvre de 1♠. Vous êtes en deuxième position. Quelle est votre enchère selon le SEF ?\",\"12 H, singleton ♠ et quatre cartes dans chaque couleur libre → Contre d’appel.\"]","SEF-V3-051-3":"[\"SEF-V3-051-3\",[[\"10\",\"6\",\"4\",\"3\"],[\"8\",\"2\"],[\"R\",\"10\",\"4\",\"2\"],[\"V\",\"4\",\"2\"]],4,[4,2,4,3],[\"Adversaire : 1♥\"],\"Passe\",[\"1SA\",\"1♠\",\"Contre\",\"Passe\"],\"Votre adversaire de droite ouvre de 1♥. Vous êtes en deuxième position. Quelle est votre enchère selon le SEF ?\",\"4 H et quatre petits ♠ → Passe, force et longueur insuffisantes pour intervenir.\"]","SEF-V3-057-1":"[\"SEF-V3-057-1\",[[\"V\",\"10\",\"3\"],[\"D\",\"7\",\"4\",\"3\"],[\"10\",\"8\",\"7\",\"6\"],[\"9\",\"6\"]],3,[3,4,4,2],[\"Adversaire : 1♣\",\"Partenaire : Contre\",\"Adversaire : Passe\"],\"1♥\",[\"1SA\",\"1♥\",\"2♥\",\"Passe\"],\"Le partenaire a contré d’appel, et l’adversaire suivant a passé. Tu dois choisir une enchère.\",\"3 H et quatre Cœurs → 1♥, priorité à la majeure au palier minimal ; réponse au Contre obligatoire sauf transformation punitive.\"]","SEF-V3-060-2":"[\"SEF-V3-060-2\",[[\"10\",\"8\",\"7\",\"4\"],[\"10\",\"8\",\"6\"],[\"5\",\"3\"],[\"D\",\"9\",\"5\",\"3\"]],2,[4,3,2,4],[\"Adversaire : 1♦\",\"Partenaire : Contre\",\"Adversaire : Passe\"],\"1♠\",[\"1SA\",\"1♠\",\"2♠\",\"Passe\"],\"Le partenaire a contré d’appel, et l’adversaire suivant a passé. Tu dois choisir une enchère.\",\"2 H et quatre Piques → 1♠, réponse obligatoire, priorité à la majeure ; deux petits Carreaux ne permettent pas de punir.\"]","SEF-V3-068-4":"[\"SEF-V3-068-4\",[[\"D\",\"V\",\"10\",\"6\"],[\"V\",\"7\",\"4\"],[\"5\",\"2\"],[\"A\",\"D\",\"7\",\"4\"]],10,[4,3,2,4],[\"Adversaire : 1♦\",\"Partenaire : Contre\",\"Adversaire : Passe\"],\"2♠\",[\"1SA\",\"1♠\",\"2♠\",\"3♠\"],\"Le partenaire a contré d’appel, et l’adversaire suivant a passé. Tu dois choisir une enchère.\",\"10 H et quatre Piques : réponse avec saut à 2♠ (8–10 H).\"]","SEF-V3-074-2":"[\"SEF-V3-074-2\",[[\"9\",\"8\"],[\"10\",\"7\",\"5\"],[\"A\",\"R\",\"6\",\"3\"],[\"D\",\"10\",\"8\",\"2\"]],9,[2,3,4,4],[\"Partenaire : 1♥\",\"Adversaire : 1♠\"],\"2♥\",[\"2SA\",\"2♣\",\"2♥\",\"Passe\"],\"Votre partenaire ouvre de 1♥, puis l'adversaire de droite intervient par 1♠. Quelle est votre réponse selon le SEF ?\",\"Trois Cœurs et 10 HLD (9 H + 1 D à Pique) → 2♥, soutien simple (6–10 HLD après intervention). 2SA fitté : 11–15 HLD.\"]","SEF-V3-075-2":"[\"SEF-V3-075-2\",[[\"2\"],[\"8\",\"4\",\"2\"],[\"R\",\"10\",\"9\",\"6\",\"5\"],[\"R\",\"10\",\"8\",\"7\"]],6,[1,3,5,4],[\"Partenaire : 1♥\",\"Adversaire : 1♠\"],\"2♥\",[\"2SA\",\"2♣\",\"2♥\",\"Passe\"],\"Votre partenaire ouvre de 1♥, puis l'adversaire de droite intervient par 1♠. Quelle est votre réponse selon le SEF ?\",\"Trois Cœurs et 9 HLD (6 H + 1 L à Carreau + 2 D à Pique) → 2♥, soutien simple (6–10 HLD après intervention).\"]","SEF-V3-080-1":"[\"SEF-V3-080-1\",[[\"7\",\"5\",\"3\"],[\"10\",\"5\"],[\"A\",\"10\",\"9\",\"4\"],[\"R\",\"10\",\"8\",\"6\"]],7,[3,2,4,4],[\"Partenaire : 1♠\",\"Adversaire : 2♥\"],\"2♠\",[\"2SA\",\"2♠\",\"3♣\",\"Passe\"],\"Le partenaire a ouvert, puis l’adversaire de droite est intervenu. Quelle réponse choisis-tu ?\",\"Trois Piques et 8 HLD (7 H + 1 D à Cœur) → 2♠, soutien simple (6–10 HLD).\"]","SEF-V3-081-3":"[\"SEF-V3-081-3\",[[\"9\"],[\"R\",\"8\",\"4\"],[\"R\",\"D\",\"10\",\"5\",\"4\"],[\"D\",\"V\",\"7\",\"5\"]],11,[1,3,5,4],[\"Partenaire : 1♥\",\"Adversaire : 1♠\"],\"2SA\",[\"2SA\",\"3SA\",\"3♥\",\"Passe\"],\"Votre partenaire ouvre de 1♥, puis l'adversaire de droite intervient par 1♠. Quelle est votre réponse selon le SEF ?\",\"14 HLD (11 H + 1 L + 2 D), trois ♥ → 2SA fitté (11–15 HLD). 3♥ montrerait quatre atouts ; le singleton ♠ n'est pas un arrêt.\"]","SEF-V3-091-1":"[\"SEF-V3-091-1\",[[\"9\",\"2\"],[\"A\",\"D\",\"V\",\"7\",\"6\",\"3\"],[\"V\",\"5\",\"2\"],[\"6\",\"4\"]],8,[2,6,3,2],[],\"2♥\",[\"1♥\",\"2♥\",\"3♥\",\"Passe\"],\"Tu es donneur, en première position. Quelle est ton ouverture ?\",\"8 H, six Cœurs ADV763, sans autre majeure quatrième ni deux gros honneurs extérieurs → 2♥ faible (6–10 H).\"]","SEF-V3-091-2":"[\"SEF-V3-091-2\",[[\"10\",\"4\"],[\"A\",\"D\",\"V\",\"8\",\"7\",\"2\"],[\"R\",\"8\",\"3\"],[\"8\",\"2\"]],10,[2,6,3,2],[],\"2♥\",[\"1♥\",\"2♥\",\"3♥\",\"Passe\"],\"Tu es donneur, en première position. Quelle est ton ouverture ?\",\"10 H, six Cœurs ADV872, sans autre majeure quatrième ni deux gros honneurs extérieurs → 2♥ faible (6–10 H).\"]","SEF-V3-094-1":"[\"SEF-V3-094-1\",[[\"R\",\"5\",\"2\"],[\"A\",\"D\",\"V\",\"10\",\"7\",\"5\"],[\"A\",\"7\"],[\"7\",\"2\"]],14,[3,6,2,2],[],\"1♥\",[\"1♥\",\"2♥\",\"3♥\",\"Passe\"],\"Tu es donneur, en première position. Quelle est ton ouverture ?\",\"14 H et six Cœurs → 1♥ constructif, au-dessus des 6–10 H du deux faible.\"]","SEF-V3-095-1":"[\"SEF-V3-095-1\",[[\"R\",\"D\",\"V\",\"7\",\"6\",\"3\"],[\"10\",\"3\"],[\"9\",\"5\",\"2\"],[\"V\",\"3\"]],7,[6,2,3,2],[],\"2♠\",[\"1♠\",\"2♠\",\"3♠\",\"Passe\"],\"Tu es donneur, en première position. Quelle est ton ouverture ?\",\"7 H, six Piques RDV763, sans autre majeure quatrième ni deux gros honneurs extérieurs → 2♠ faible (6–10 H).\"]","SEF-V4-001-1":"[\"SEF-V4-001-1\",[[\"A\",\"V\",\"9\"],[\"A\",\"D\",\"8\",\"6\",\"2\"],[\"V\",\"6\",\"3\"],[\"10\",\"7\"]],12,[3,5,3,2],[\"Vous : 1♥\",\"Partenaire : 2♥\"],\"Passe\",[\"2SA\",\"3♥\",\"4♥\",\"Passe\"],\"Vous avez ouvert 1♥ et votre partenaire vous a soutenu à 2♥ (soutien simple : environ 6–10 HLD). Avec 12 H et une main 3-5-3-2, quelle est votre redemande ?\",\"12 H réguliers et cinq Cœurs → Passe sur le soutien simple (ouverture minimum).\"]","SEF-V4-003-3":"[\"SEF-V4-003-3\",[[\"8\",\"4\",\"2\"],[\"D\",\"V\",\"9\",\"8\",\"4\"],[\"A\",\"V\"],[\"R\",\"V\",\"7\"]],12,[3,5,2,3],[\"Vous : 1♥\",\"Partenaire : 2♥\"],\"Passe\",[\"2SA\",\"3♥\",\"4♥\",\"Passe\"],\"Vous avez ouvert 1♥ et votre partenaire vous a soutenu à 2♥ (soutien simple : environ 6–10 HLD). Avec 12 H et une main 3-5-2-3, quelle est votre redemande ?\",\"12 H, cinq Cœurs moyens et un doubleton Carreau → Passe sur le soutien simple : ouverture minimum.\"]","SEF-V4-044-1":"[\"SEF-V4-044-1\",[[\"A\",\"8\"],[\"A\",\"V\",\"6\"],[\"10\",\"8\",\"7\",\"5\"],[\"10\",\"8\",\"6\",\"2\"]],9,[2,3,4,4],[\"Adversaire : 1♥\",\"Partenaire : 1♠ (intervention)\",\"Adversaire : Passe\"],\"1SA\",[\"1SA\",\"2♠\",\"3♠\",\"Passe\"],\"L'adversaire ouvre de 1♥, votre partenaire intervient à 1♠, puis l'adversaire suivant passe. Quelle est votre réponse selon le SEF ?\",\"9 H, deux ♠ et ♥AV6 → 1SA naturel non forcing, avec arrêt ♥ et sans fit majeur.\"]","SEF-V4-048-1":"[\"SEF-V4-048-1\",[[\"9\",\"8\",\"4\"],[\"A\",\"D\",\"9\",\"3\",\"2\"],[\"9\",\"3\",\"2\"],[\"A\",\"5\"]],10,[3,5,3,2],[\"Adversaire : 1♣\",\"Partenaire : Passe\",\"Adversaire : Passe\"],\"1♥\",[\"1SA\",\"1♥\",\"Contre\",\"Passe\"],\"Votre adversaire de gauche ouvre de 1♣. Votre partenaire passe, puis l'autre adversaire passe. Vous êtes en position de réveil : quelle est votre enchère ?\",\"11 HL et cinq ♥ → 1♥ naturel en réveil (8–13 HL). Le partenaire peut avoir des valeurs sans avoir pu intervenir.\"]","SEF-V4-066-1":"[\"SEF-V4-066-1\",[[\"8\",\"6\",\"3\"],[\"10\",\"9\",\"4\"],[\"10\",\"7\",\"6\",\"4\"],[\"R\",\"10\",\"8\"]],3,[3,3,4,3],[\"Adversaire : 1♦\",\"Partenaire : Passe\",\"Adversaire : Passe\"],\"Passe\",[\"1SA\",\"1♥\",\"Contre\",\"Passe\"],\"Votre adversaire de gauche ouvre de 1♦. Votre partenaire passe, puis l'autre adversaire passe. Vous êtes en position de réveil : quelle est votre enchère ?\",\"3 H, main régulière sans cinquième → Passe, aucun réveil justifié.\"]","SEF-V4-084-1":"[\"SEF-V4-084-1\",[[\"A\",\"R\",\"7\"],[\"A\",\"R\",\"2\"],[\"10\",\"6\",\"5\"],[\"8\",\"6\",\"5\",\"2\"]],14,[3,3,3,4],[\"Vous : 1♣\",\"Partenaire : 1♠\",\"Vous : 1SA\",\"Partenaire : 2♣ (Roudi)\"],\"2♠\",[\"2SA\",\"2♠\",\"2♥\",\"2♦\"],\"Vous avez ouvert de 1♣ et redemandé 1SA. Votre partenaire annonce 2♣ (Roudi à trois réponses). Quelle est votre réponse ?\",\"14 H, trois ♠ → 2♠ au Roudi, soutien troisième maximum. 2♥ indiquerait un minimum ; 2♦ nierait le soutien troisième.\"]","SEF-V4-098-1":"[\"SEF-V4-098-1\",[[\"9\",\"7\"],[\"V\",\"9\",\"4\",\"2\"],[\"R\",\"D\",\"7\",\"4\"],[\"A\",\"9\",\"3\"]],10,[2,4,4,3],[\"Vous : Passe\",\"Adversaire : Passe\",\"Partenaire : 1♥ (3e position)\",\"Adversaire : Passe\"],\"2♣\",[\"1SA\",\"2♣\",\"2♥\",\"3♥\"],\"Vous avez passé d'entrée. Votre partenaire ouvre en majeure en troisième position, sans intervention. Quelle est votre première réponse selon le SEF 2024 ?\",\"10 H, quatre ♥ et doubleton ♠ : 13 HLD (+2 D pour le neuvième atout présumé, +1 D) → 2♣ Drury, pour vérifier l’ouverture en troisième.\"]","SEF-V4-100-3":"[\"SEF-V4-100-3\",[[\"V\",\"9\",\"6\"],[\"10\",\"5\"],[\"A\",\"V\",\"6\",\"2\"],[\"R\",\"8\",\"6\",\"5\"]],9,[3,2,4,4],[\"Vous : Passe\",\"Adversaire : Passe\",\"Partenaire : 1♥ (3e position)\",\"Adversaire : Passe\"],\"1SA\",[\"1SA\",\"2♣\",\"2♥\",\"2♦\"],\"Vous avez passé d'entrée et le partenaire ouvre 1♥ en troisième position. Quelle réponse faites-vous avec cette main ?\",\"9 H, deux ♥ → 1SA économique après Passe, sans fit pour Drury ni longueur suffisante pour 2♦.\"]","SEF-V410-022":"[\"SEF-V410-022\",[[\"A\",\"R\",\"6\",\"3\"],[\"3\",\"2\"],[\"9\",\"5\",\"4\",\"2\"],[\"8\",\"5\",\"3\"]],7,[4,2,4,3],[\"Partenaire : 1♥\"],\"1♠\",[\"1SA\",\"1♠\",\"2♣\",\"2♥\"],\"Votre partenaire ouvre de 1♥ et les adversaires passent. Quelle est votre réponse selon le SEF ?\",\"7 H et quatre ♠ → 1♠ naturel, forcing un tour pour un répondant non passé.\"]","SEF-V44-003":"[\"SEF-V44-003\",[[\"10\",\"7\"],[\"A\",\"D\",\"V\",\"9\",\"5\",\"3\"],[\"A\",\"10\",\"4\"],[\"5\",\"3\"]],11,[2,6,3,2],[],\"1♥\",[\"1♥\",\"1♦\",\"2♥\",\"Passe\"],\"Vous êtes donneur en première position. Personne n'a encore enchéri. Quelle est votre décision ?\",\"11 H, six ♥ : 11 H + 2 L = 13 HL → 1♥ (seuil 12 H ou 13 HL, 1 L par carte dès la cinquième). Avec 11 H plats, Passe.\"]","SEF-V44-010":"[\"SEF-V44-010\",[[\"R\",\"9\",\"6\",\"5\"],[\"7\",\"3\",\"2\"],[\"A\",\"D\",\"9\",\"6\"],[\"9\",\"7\"]],9,[4,3,4,2],[\"Partenaire : 1♠\"],\"3♠\",[\"2SA\",\"2♠\",\"3♠\",\"4♠\"],\"Votre partenaire ouvre de 1♠ et les adversaires passent. Quelle est votre réponse selon le SEF ?\",\"Quatre ♠, 12 HLD (9 H + 2 D pour le neuvième atout + 1 D pour le doubleton ♣) → 3♠, invitation.\"]","SEF-V44-016":"[\"SEF-V44-016\",[[\"R\",\"9\",\"8\",\"7\",\"6\",\"5\"],[\"V\",\"3\"],[\"10\",\"6\",\"5\"],[\"6\",\"4\"]],4,[6,2,3,2],[\"Partenaire : 1SA\"],\"2♥\",[\"2♠\",\"2♣\",\"2♥\",\"3♠\"],\"Votre partenaire ouvre de 1SA (15–17 H) sans intervention adverse. Quelle est votre première réponse ?\",\"4 H et six ♠ → 2♥ Texas ♠ sur 1SA, puis Passe sur 2♠ pour jouer une partielle.\"]","SEF-V44-035":"[\"SEF-V44-035\",[[\"8\",\"6\",\"5\"],[\"A\",\"R\",\"D\",\"V\",\"2\"],[\"9\",\"4\",\"3\"],[\"9\",\"8\"]],10,[3,5,3,2],[\"Adversaire : 1♦\"],\"1♥\",[\"1SA\",\"1♥\",\"Contre\",\"Passe\"],\"Votre adversaire de droite ouvre de 1♦. Vous êtes en deuxième position. Quelle est votre enchère selon le SEF ?\",\"10 H et cinq ♥ solides (11 HL) → 1♥ naturel, plus descriptif qu’un contre, même sans valeur d’ouverture.\"]","SEF-V44-046":"[\"SEF-V44-046\",[[\"7\",\"2\"],[\"5\",\"3\"],[\"8\",\"3\"],[\"R\",\"D\",\"V\",\"10\",\"8\",\"4\",\"2\"]],6,[2,2,2,7],[],\"3♣\",[\"1♣\",\"2♣\",\"3♣\",\"Passe\"],\"Vous êtes donneur en première position, non vulnérable contre vulnérables. Quelle ouverture choisissez-vous ?\",\"6 H et sept beaux Trèfles → 3♣ barrage en première position, à vulnérabilité favorable ; la sécurité dépend de ces deux conditions.\"]","SEF-V45-001":"[\"SEF-V45-001\",[[\"A\",\"10\",\"6\"],[\"A\",\"V\",\"3\"],[\"A\",\"D\",\"4\",\"3\"],[\"A\",\"R\",\"9\"]],22,[3,3,4,3],[],\"2♣\",[\"1♣\",\"2SA\",\"2♣\",\"2♦\"],\"Système d'ouvertures fortes : une ouverture artificielle forte indéterminée et une ouverture artificielle forcing de manche sont prévues.\",\"22 H réguliers : ouverture de 2♣ fort indéterminé, puis 2SA sur le relais obligatoire à 2♦ (22–23 H).\"]","SEF-V45-003":"[\"SEF-V45-003\",[[\"D\",\"10\"],[\"A\",\"R\",\"D\",\"V\",\"10\",\"4\"],[\"A\",\"D\",\"9\"],[\"R\",\"8\"]],21,[2,6,3,2],[],\"2♣\",[\"1♥\",\"2♣\",\"2♥\",\"2♦\"],\"Vous êtes en première position. Quelle ouverture convient avec cette main selon le SEF ?\",\"21 H et six ♥ commandés par ARDV10 → 2♣ fort indéterminé, puis redemande à ♥.\"]","SEF-V45-004":"[\"SEF-V45-004\",[[\"A\",\"R\",\"D\",\"V\",\"7\",\"6\"],[\"D\",\"8\"],[\"R\",\"5\",\"2\"],[\"A\",\"3\"]],19,[6,2,3,2],[],\"2♣\",[\"1♠\",\"2SA\",\"2♣\",\"2♦\"],\"Vous êtes en première position. Avec cette main, quelle ouverture convient selon le SEF 2024 ?\",\"19 H, six ♠ commandés par ARDV (21 HL) → 2♣ fort indéterminé, puis redemande à ♠.\"]","SEF-V45-005":"[\"SEF-V45-005\",[[\"8\",\"6\",\"5\"],[\"D\",\"9\",\"7\",\"2\"],[\"10\",\"8\",\"2\"],[\"R\",\"7\",\"2\"]],5,[3,4,3,3],[\"Partenaire : 2♣ (fort indéterminé)\"],\"2♦\",[\"2SA\",\"2♥\",\"2♦\",\"Passe\"],\"Votre partenaire ouvre de 2♣ fort indéterminé, l’adversaire passe. Quelle est votre première réponse ?\",\"5 H → 2♦, relais obligatoire sur 2♣ fort indéterminé, sans condition de force ni de longueur à ♦. L’ouvreur décrit ensuite sa main.\"]","SEF-V45-006":"[\"SEF-V45-006\",[[\"9\",\"6\",\"4\",\"3\"],[\"V\",\"10\",\"5\"],[\"R\",\"D\",\"3\"],[\"A\",\"D\",\"6\"]],12,[4,3,3,3],[\"Partenaire : 2♣ (fort indéterminé)\"],\"2♦\",[\"2SA\",\"2♥\",\"2♦\",\"3♦\"],\"Votre partenaire ouvre de 2♣ fort indéterminé, l’adversaire passe. Quelle est votre première réponse avec cette main ?\",\"12 H et quatre ♠ → 2♦, relais obligatoire sur 2♣ fort indéterminé, sans promesse de ♦. L’ouvreur précise ensuite sa main.\"]","SEF-V45-007":"[\"SEF-V45-007\",[[\"A\",\"10\",\"3\"],[\"A\",\"10\",\"4\"],[\"A\",\"R\",\"7\",\"3\"],[\"A\",\"R\",\"5\"]],22,[3,3,4,3],[\"Vous : 2♣ (fort indéterminé)\",\"Partenaire : 2♦ (relais)\"],\"2SA\",[\"2SA\",\"2♥\",\"3SA\",\"3♣\"],\"Vous avez ouvert 2♣ fort indéterminé et le partenaire répond 2♦, le relais obligatoire. Quelle redemande décrit votre main ?\",\"22 H réguliers : redemande de 2SA après 2♣–2♦ (22–23 H).\"]","SEF-V45-022":"[\"SEF-V45-022\",[[\"A\",\"3\"],[\"V\",\"10\",\"7\",\"6\",\"3\",\"2\"],[\"V\",\"7\",\"3\"],[\"8\",\"5\"]],6,[2,6,3,2],[\"Partenaire : 1♦\",\"Vous : 1♥\",\"Partenaire : 1♠\"],\"2♥\",[\"2SA\",\"2♣\",\"2♥\",\"3SA\"],\"Après 1♦–1♥–1♠, quelle est votre deuxième enchère de répondant avec cette main ?\",\"6 H et six ♥ → 2♥, répétition naturelle non forcing pour la partielle ; la quatrième couleur forcing serait trop ambitieuse.\"]","SEF-V45-041":"[\"SEF-V45-041\",[[\"R\",\"D\",\"10\",\"6\",\"2\"],[\"A\",\"10\",\"6\",\"3\",\"2\"],[\"R\",\"5\"],[\"10\"]],12,[5,5,2,1],[\"Adversaire : 1♣\"],\"2♦\",[\"1♥\",\"2SA\",\"2♦\",\"Contre\"],\"Rappel : Michaels précisés, avec bicolore au moins 5-5. Vulnérabilité favorable.\",\"Deux majeures cinquièmes → 2♦ Michaël précisé sur 1♣, sans promettre de ♦.\"]","SEF-V45-044":"[\"SEF-V45-044\",[[\"D\"],[\"A\",\"D\",\"10\",\"9\",\"2\"],[\"10\",\"6\"],[\"R\",\"D\",\"V\",\"4\",\"2\"]],14,[1,5,2,5],[\"Adversaire : 1♠\"],\"2♠\",[\"2SA\",\"2♠\",\"2♥\",\"3♣\"],\"Rappel : Michaels précisés, avec bicolore au moins 5-5. Vulnérabilité favorable.\",\"♥–♣ 5–5 → 2♠ Michaël précisé sur 1♠ ; 3♣ montrerait ♥–♦.\"]","SEF-V45-049":"[\"SEF-V45-049\",[[\"A\",\"R\",\"D\",\"9\",\"6\"],[\"9\",\"3\"],[\"10\",\"9\",\"6\"],[\"R\",\"8\",\"6\"]],12,[5,2,3,3],[\"Adversaire : 1♥\"],\"1♠\",[\"1♠\",\"2SA\",\"2♥\",\"3♣\"],\"Rappel : Michaels précisés, avec bicolore au moins 5-5. Vulnérabilité favorable.\",\"12 H, cinq beaux ♠ sans seconde couleur cinquième → 1♠ naturel, aucun Michaël précisé adapté.\"]","SEF-V45-050":"[\"SEF-V45-050\",[[\"D\",\"9\",\"8\"],[\"R\",\"V\",\"7\",\"3\"],[\"D\",\"6\",\"4\"],[\"8\",\"5\",\"3\"]],8,[3,4,3,3],[\"Partenaire : 4SA (Blackwood 5 clés)\"],\"5♣\",[\"5♠\",\"5♣\",\"5♥\",\"5♦\"],\"Atout Pique agréé. Partenaire interroge à 4SA : Blackwood cinq clés, réponses 30-41.\",\"Atout Pique agréé : aucun As ni ♠R → 5♣ (0 ou 3 clés en 30–41). Les clés sont les quatre As et le Roi d’atout, non la Dame.\"]","SEF-V45-051":"[\"SEF-V45-051\",[[\"D\",\"10\",\"8\",\"6\"],[\"A\",\"10\",\"6\"],[\"R\",\"9\",\"8\"],[\"9\",\"5\",\"2\"]],9,[4,3,3,3],[\"Partenaire : 4SA (Blackwood 5 clés)\"],\"5♦\",[\"5♠\",\"5♣\",\"5♥\",\"5♦\"],\"Atout Pique agréé. Partenaire interroge à 4SA : Blackwood cinq clés, réponses 30-41.\",\"Atout Pique agréé : seul ♥A constitue une clé → 5♦ (1 ou 4 en 30–41). Le Blackwood demande les quatre As et le Roi d’atout.\"]","SEF-V45-052":"[\"SEF-V45-052\",[[\"A\",\"8\",\"6\",\"5\"],[\"10\",\"9\",\"4\"],[\"A\",\"R\",\"D\"],[\"9\",\"8\",\"2\"]],13,[4,3,3,3],[\"Partenaire : 4SA (Blackwood 5 clés)\"],\"5♥\",[\"5♠\",\"5♣\",\"5♥\",\"5♦\"],\"Atout Pique agréé. Partenaire interroge à 4SA : Blackwood cinq clés, réponses 30-41.\",\"Atout Pique : deux clés (♠A, ♦A), sans ♠D → 5♥ en 30–41. ♦R ne compte pas.\"]","SEF-V45-054":"[\"SEF-V45-054\",[[\"9\",\"6\",\"5\",\"4\"],[\"A\",\"D\",\"3\"],[\"A\",\"D\",\"V\"],[\"A\",\"R\",\"2\"]],20,[4,3,3,3],[\"Partenaire : 4SA (Blackwood 5 clés)\"],\"5♣\",[\"5♠\",\"5♣\",\"5♥\",\"5♦\"],\"Atout Pique agréé. Partenaire interroge à 4SA : Blackwood cinq clés, réponses 30-41.\",\"Trois As (♥, ♦, ♣) → 5♣ (0 ou 3 clés en 30–41). Les clés sont les quatre As et le Roi d’atout ; le partenaire distingue 0/3 selon ses clés et les enchères.\"]","SEF-V45-055":"[\"SEF-V45-055\",[[\"R\",\"10\",\"6\"],[\"R\",\"8\",\"7\",\"6\"],[\"R\",\"6\",\"5\"],[\"D\",\"8\",\"5\"]],11,[3,4,3,3],[\"Partenaire : 4SA (Blackwood 5 clés)\"],\"5♦\",[\"5♠\",\"5♣\",\"5♥\",\"5♦\"],\"Atout Cœur agréé. Partenaire interroge à 4SA : Blackwood cinq clés, réponses 30-41.\",\"Atout Cœur : seul ♥R constitue une clé → 5♦ (1 ou 4 en 30–41). Le Blackwood compte les quatre As et le Roi d’atout, non les Rois annexes.\"]","SEF-V470-010":"[\"SEF-V470-010\",[[\"A\",\"D\",\"V\",\"10\",\"8\",\"6\"],[\"7\"],[\"R\",\"7\",\"5\"],[\"D\",\"9\",\"4\"]],12,[6,1,3,3],[\"Adversaire : 2♥\"],\"2♠\",[\"2♠\",\"3♠\",\"Contre\",\"Passe\"],\"L'adversaire de droite ouvre de 2♥ faible (six cartes au moins). Vous êtes en intervention immédiate. Tous non vulnérables. Quelle est votre enchère ?\",\"12 H et six beaux ♠ (14 HL) → 2♠ naturel sur 2♥ faible, plus descriptif que Contre, sans saut inutile à 3♠.\"]","SEF-V471-004":"[\"SEF-V471-004\",[[\"9\",\"4\"],[\"8\",\"6\"],[\"A\",\"R\",\"D\",\"10\",\"8\",\"5\"],[\"R\",\"7\",\"2\"]],12,[2,2,6,3],[\"Vous : 1♦\",\"Adversaire : Passe\",\"Partenaire : 1♥\",\"Adversaire : 1♠\"],\"2♦\",[\"1SA\",\"2♥\",\"2♦\",\"Passe\"],\"Vous ouvrez de 1♦. L'adversaire de gauche passe, votre partenaire répond 1♥ et l'adversaire de droite intervient à 1♠. Quelle est votre redemande selon le SEF ?\",\"12 H, six Carreaux par ARD, sans arrêt Pique → 2♦, répétition libre de la longue.\"]","SEF-V477-001":"[\"SEF-V477-001\",[[\"8\",\"4\"],[\"D\",\"9\",\"7\",\"5\"],[\"10\",\"6\",\"3\"],[\"V\",\"8\",\"6\",\"2\"]],3,[2,4,3,4],[\"Adversaire : 1♣\",\"Partenaire : 2♦ (Michaël précisé)\",\"Adversaire : Passe\"],\"2♥\",[\"2♠\",\"2♥\",\"3♠\",\"3♥\"],\"L'adversaire ouvre de 1♣. Votre partenaire intervient par 2♦ (Michaël précisé : au moins cinq Cœurs et cinq Piques) ; le joueur suivant passe. Vous avez quatre Cœurs mais seulement deux Piques, et votre main est très faible. Quelle enchère choisissez-vous ?\",\"3 H, quatre ♥ face au Michaël majeur : neuf atouts au moins → 2♥, préférence simple au palier minimal.\"]","SEF-V477-002":"[\"SEF-V477-002\",[[\"R\",\"9\",\"7\",\"4\"],[\"8\",\"5\"],[\"D\",\"8\",\"6\"],[\"10\",\"9\",\"5\",\"2\"]],5,[4,2,3,4],[\"Adversaire : 1♦\",\"Partenaire : 2♦ (Michaël précisé)\",\"Adversaire : Passe\"],\"2♠\",[\"2♠\",\"2♥\",\"3♠\",\"3♥\"],\"L'adversaire ouvre de 1♦. Votre partenaire intervient par 2♦ (Michaël précisé : au moins cinq Cœurs et cinq Piques) ; le joueur suivant passe. Vous avez quatre Piques et seulement deux Cœurs ; vous ne souhaitez pas chercher une manche. Quelle enchère choisissez-vous ?\",\"Quatre ♠ et deux ♥ face au Michaël majeur : neuf atouts ♠ contre sept ♥ garantis → 2♠, préférence simple.\"]","SEF-V477-003":"[\"SEF-V477-003\",[[\"D\",\"9\",\"6\"],[\"R\",\"8\",\"3\"],[\"9\",\"7\",\"2\"],[\"V\",\"10\",\"8\",\"4\"]],6,[3,3,3,4],[\"Adversaire : 1♣\",\"Partenaire : 2♦ (Michaël précisé)\",\"Adversaire : Passe\"],\"2♥\",[\"2♠\",\"2♥\",\"3♠\",\"3♥\"],\"L'adversaire ouvre de 1♣. Votre partenaire intervient par 2♦ (Michaël précisé : au moins cinq Cœurs et cinq Piques) ; le joueur suivant passe. Vos deux majeures sont toutes les deux troisièmes et votre force ne justifie aucun saut. Quelle enchère choisissez-vous ?\",\"Trois cartes dans chaque majeure : huit atouts au moins dans chacune, sans certitude de longueurs totales égales → 2♥, préférence la plus économique.\"]","SEF-V477-007":"[\"SEF-V477-007\",[[\"10\",\"8\",\"2\"],[\"R\",\"9\",\"7\",\"6\"],[\"8\",\"5\",\"4\",\"2\"],[\"D\",\"8\"]],5,[3,4,4,2],[\"Adversaire : 1♠\",\"Partenaire : 2♠ (Michaël précisé)\",\"Adversaire : Passe\"],\"3♥\",[\"2SA\",\"3♣\",\"3♥\",\"4♥\"],\"L'adversaire ouvre de 1♠. Votre partenaire intervient par 2♠ (Michaël précisé : au moins cinq Cœurs et cinq Trèfles) ; le joueur suivant passe. Vous avez quatre Cœurs, seulement deux Trèfles et une force modeste. Quelle enchère choisissez-vous ?\",\"5 H, quatre ♥ et deux ♣ face au Michaël ♥–♣ : neuf atouts ♥ au moins → 3♥, préférence minimale, non invitante.\"]","SEF-V479-001":"[\"SEF-V479-001\",[[\"8\",\"4\"],[\"R\",\"10\",\"9\",\"6\"],[\"V\",\"8\",\"7\",\"3\"],[\"9\",\"7\",\"4\"]],4,[2,4,4,3],[\"Adversaire : 1SA (15-17 H)\",\"Partenaire : 2♣ (Landy)\",\"Adversaire : Passe\"],\"2♥\",[\"2♠\",\"2♥\",\"2♦\",\"3♥\"],\"L'adversaire ouvre de 1SA (15–17 H). Votre partenaire intervient par 2♣ Landy selon l'accord Multi-Landy QPJB ; l'adversaire suivant passe. Quelle est votre réponse ?\",\"4 H, quatre ♥ et deux ♠ face au Landy (quatre cartes par majeure au moins) → 2♥, préférence faible NF avec huit atouts garantis, sans relais 2♦.\"]","SEF-V479-003":"[\"SEF-V479-003\",[[\"R\",\"8\",\"3\"],[\"D\",\"7\",\"4\"],[\"V\",\"9\",\"5\",\"3\"],[\"8\",\"6\",\"2\"]],6,[3,3,4,3],[\"Adversaire : 1SA (15-17 H)\",\"Partenaire : 2♣ (Landy)\",\"Adversaire : Passe\"],\"2♦\",[\"2SA\",\"2♠\",\"2♥\",\"2♦\"],\"L'adversaire ouvre de 1SA (15–17 H). Votre partenaire intervient par 2♣ Landy selon l'accord Multi-Landy QPJB ; l'adversaire suivant passe. Quelle est votre réponse ?\",\"Majeures 3–3 sans préférence → 2♦, relais artificiel du Landy demandant la plus longue, les ♥ à égalité dans cet accord.\"]","SEF-V483-001":"[\"SEF-V483-001\",[[\"R\",\"V\",\"9\",\"4\"],[\"D\",\"8\",\"5\"],[\"A\",\"7\",\"2\"],[\"9\",\"6\",\"4\"]],10,[4,3,3,3],[\"Partenaire : 1♠\",\"Adversaire : Passe\",\"Vous : 3♠ (soutien avec quatre atouts)\",\"Adversaire : Passe\",\"Partenaire : 4♣ (contrôle Trèfle, exploration du chelem)\",\"Adversaire : Passe\"],\"4♦\",[\"4SA\",\"4♠\",\"4♥\",\"4♦\"],\"Vous avez soutenu à 3♠ l'ouverture de 1♠ du partenaire. Il annonce 4♣, contrôle Trèfle et recherche de chelem. Les adversaires passent. Quelle est votre enchère avec cette main ?\",\"As de Carreau (premier tour) → 4♦, premier contrôle disponible après 4♣, avant tout Blackwood.\"]","SEF-V483-002":"[\"SEF-V483-002\",[[\"D\",\"V\",\"9\",\"5\"],[\"A\",\"8\",\"4\"],[\"R\",\"7\",\"2\"],[\"9\",\"8\",\"4\"]],10,[4,3,3,3],[\"Partenaire : 1♠\",\"Adversaire : Passe\",\"Vous : 3♠ (soutien avec quatre atouts)\",\"Adversaire : Passe\",\"Partenaire : 4♣ (contrôle Trèfle, exploration du chelem)\",\"Adversaire : Passe\"],\"4♦\",[\"4SA\",\"4♠\",\"4♥\",\"4♦\"],\"Vous avez soutenu à 3♠ l'ouverture de 1♠ du partenaire. Il annonce 4♣, contrôle Trèfle et recherche de chelem. Les adversaires passent. Quelle est votre enchère avec cette main ?\",\"Roi de Carreau (deuxième tour) et As de Cœur → 4♦ : les contrôles s’annoncent économiquement.\"]","SEF-V483-003":"[\"SEF-V483-003\",[[\"R\",\"10\",\"8\",\"5\"],[\"A\",\"9\",\"4\",\"2\"],[\"7\"],[\"V\",\"10\",\"8\",\"2\"]],8,[4,4,1,4],[\"Partenaire : 1♠\",\"Adversaire : Passe\",\"Vous : 3♠ (soutien avec quatre atouts)\",\"Adversaire : Passe\",\"Partenaire : 4♣ (contrôle Trèfle, exploration du chelem)\",\"Adversaire : Passe\"],\"4♦\",[\"4SA\",\"4♠\",\"4♥\",\"4♦\"],\"Vous avez soutenu à 3♠ l'ouverture de 1♠ du partenaire. Il annonce 4♣, contrôle Trèfle et recherche de chelem. Les adversaires passent. Quelle est votre enchère avec cette main ?\",\"Singleton Carreau (coupe au deuxième tour) → 4♦, contrôle le plus économique après 4♣, avant un éventuel Blackwood.\"]","SEF-V483-004":"[\"SEF-V483-004\",[[\"D\",\"10\",\"8\",\"6\"],[\"R\",\"10\",\"9\",\"3\"],[],[\"V\",\"9\",\"8\",\"7\",\"6\"]],6,[4,4,0,5],[\"Partenaire : 1♠\",\"Adversaire : Passe\",\"Vous : 3♠ (soutien avec quatre atouts)\",\"Adversaire : Passe\",\"Partenaire : 4♣ (contrôle Trèfle, exploration du chelem)\",\"Adversaire : Passe\"],\"4♦\",[\"4SA\",\"4♠\",\"4♥\",\"4♦\"],\"Vous avez soutenu à 3♠ l'ouverture de 1♠ du partenaire. Il annonce 4♣, contrôle Trèfle et recherche de chelem. Les adversaires passent. Quelle est votre enchère avec cette main ?\",\"Chicane Carreau (coupe au premier tour) → 4♦, contrôle le plus économique après 4♣, avant un éventuel Blackwood.\"]","SEF-V483-005":"[\"SEF-V483-005\",[[\"R\",\"9\",\"8\",\"6\"],[\"A\",\"8\",\"4\"],[\"D\",\"10\",\"5\"],[\"9\",\"7\",\"2\"]],9,[4,3,3,3],[\"Partenaire : 1♠\",\"Adversaire : Passe\",\"Vous : 3♠ (soutien avec quatre atouts)\",\"Adversaire : Passe\",\"Partenaire : 4♣ (contrôle Trèfle, exploration du chelem)\",\"Adversaire : Passe\"],\"4♥\",[\"4SA\",\"4♠\",\"4♥\",\"4♦\"],\"Vous avez soutenu à 3♠ l'ouverture de 1♠ du partenaire. Il annonce 4♣, contrôle Trèfle et recherche de chelem. Les adversaires passent. Quelle est votre enchère avec cette main ?\",\"♦D105 sans contrôle, As de Cœur → 4♥ ; le partenaire doit couvrir le contrôle Carreau sauté pour poursuivre.\"]","SEF-V483-006":"[\"SEF-V483-006\",[[\"A\",\"9\",\"7\",\"5\"],[\"R\",\"7\",\"3\"],[\"V\",\"8\",\"4\"],[\"V\",\"10\",\"6\"]],9,[4,3,3,3],[\"Partenaire : 1♠\",\"Adversaire : Passe\",\"Vous : 3♠ (soutien avec quatre atouts)\",\"Adversaire : Passe\",\"Partenaire : 4♣ (contrôle Trèfle, exploration du chelem)\",\"Adversaire : Passe\"],\"4♥\",[\"4SA\",\"4♠\",\"4♥\",\"4♦\"],\"Vous avez soutenu à 3♠ l'ouverture de 1♠ du partenaire. Il annonce 4♣, contrôle Trèfle et recherche de chelem. Les adversaires passent. Quelle est votre enchère avec cette main ?\",\"Valet de Carreau sans contrôle, Roi de Cœur (deuxième tour) → 4♥, en sautant 4♦.\"]","SEF-V483-007":"[\"SEF-V483-007\",[[\"R\",\"V\",\"9\",\"8\"],[\"8\"],[\"D\",\"V\",\"9\",\"5\"],[\"10\",\"8\",\"6\",\"4\"]],7,[4,1,4,4],[\"Partenaire : 1♠\",\"Adversaire : Passe\",\"Vous : 3♠ (soutien avec quatre atouts)\",\"Adversaire : Passe\",\"Partenaire : 4♣ (contrôle Trèfle, exploration du chelem)\",\"Adversaire : Passe\"],\"4♥\",[\"4SA\",\"4♠\",\"4♥\",\"4♦\"],\"Vous avez soutenu à 3♠ l'ouverture de 1♠ du partenaire. Il annonce 4♣, contrôle Trèfle et recherche de chelem. Les adversaires passent. Quelle est votre enchère avec cette main ?\",\"Dame-Valet de Carreau sans contrôle, singleton Cœur (deuxième tour) → 4♥, niant le contrôle Carreau.\"]","SEF-V486-007":"[\"SEF-V486-007\",[[\"R\",\"7\"],[\"A\",\"D\",\"10\",\"8\",\"6\"],[\"D\",\"7\",\"4\"],[\"V\",\"9\",\"3\"]],12,[2,5,3,3],[\"Vous : 1♥\",\"Partenaire : 2SA (fitté, 3 atouts, 11–12 HLD)\"],\"3♥\",[\"3SA\",\"3♣\",\"3♥\",\"4♥\"],\"Après votre ouverture de 1♥, le partenaire annonce 2SA fitté (trois atouts, 11–12 HLD). Si vous jugez votre ouverture minimale insuffisante pour accepter, quelle redemande exprime ce refus ?\",\"12 H et distribution peu offensive → 3♥, refus de l’invitation ; 4♥ l’accepterait. Honneurs utiles et fit comptent aussi, pas seulement les H.\"]","SEF-V486-008":"[\"SEF-V486-008\",[[\"R\",\"D\",\"V\",\"8\",\"5\"],[\"A\",\"8\",\"2\"],[\"7\"],[\"A\",\"V\",\"9\",\"4\"]],15,[5,3,1,4],[\"Vous : 1♠\",\"Partenaire : 2SA (fitté, 3 atouts, 11–12 HLD)\"],\"4♠\",[\"3SA\",\"3♠\",\"3♣\",\"4♠\"],\"Vous avez ouvert 1♠ en première position, sans intervention adverse. Votre partenaire répond 2SA fitté (exactement trois atouts, 11–12 HLD). Quelle redemande choisissez-vous ?\",\"18 HLD (15 H + 1 L pour le cinquième Pique + 2 D à Carreau) face à 11–12 HLD → 4♠.\"]","SEF-V486-017":"[\"SEF-V486-017\",[[\"R\",\"9\",\"7\",\"4\"],[\"D\",\"10\",\"8\",\"5\"],[\"A\",\"9\",\"6\"],[\"8\",\"4\"]],9,[4,4,3,2],[\"Partenaire : 1SA (15–17 H)\",\"Adversaire : Contre (bicolore mineure–majeure)\"],\"2♣\",[\"2♣\",\"2♥\",\"2♦\",\"Surcontre\"],\"Votre partenaire ouvre de 1SA (15–17 H). L'adversaire de droite contre artificiellement (bicolore mineure–majeure). Personne n'est vulnérable. Quelle est votre réponse dans le traitement SEF 2024 retenu ?\",\"9 H, deux majeures quatrièmes → 2♣ Stayman, réponses usuelles conservées dans cet accord sur Contre artificiel mineure–majeure. Surcontre serait punitif.\"]","SEF-V486-018":"[\"SEF-V486-018\",[[\"8\",\"6\"],[\"R\",\"V\",\"10\",\"7\",\"4\"],[\"9\",\"7\",\"3\"],[\"D\",\"6\",\"2\"]],6,[2,5,3,3],[\"Partenaire : 1SA (15–17 H)\",\"Adversaire : Contre (bicolore mineure–majeure)\"],\"2♦\",[\"2♣\",\"2♥\",\"2♦\",\"Surcontre\"],\"Votre partenaire ouvre de 1SA (15–17 H). L'adversaire de droite contre artificiellement (bicolore mineure–majeure). Personne n'est vulnérable. Quelle est votre réponse dans le traitement SEF 2024 retenu ?\",\"6 H, cinq ♥ → 2♦ Texas ♥ de partielle, réponses usuelles conservées sur Contre artificiel mineure–majeure. Surcontre serait punitif.\"]","SEF-V486-026":"[\"SEF-V486-026\",[[\"A\",\"V\",\"5\"],[\"R\",\"D\",\"7\",\"3\"],[\"D\",\"9\",\"5\"],[\"7\",\"5\",\"2\"]],12,[3,4,3,3],[\"Partenaire : 1♦\",\"Vous : 1♥\",\"Partenaire : 1♠\",\"Vous : 2♣ (4e couleur forcing)\",\"Partenaire : 2SA\"],\"3SA\",[\"3SA\",\"3♥\",\"3♦\",\"4♥\"],\"Après la quatrième couleur forcing, le partenaire redemande 2SA. Quelle est votre troisième enchère ? Les adversaires passent.\",\"12 H réguliers sans fit huitième → 3SA parmi les choix, sur 2SA (arrêt ♣, sans trois ♥, 12–14 ou 18–19 H) après quatrième couleur auto-forcing ici. À 24 H minimum, neuf levées ne sont pas garanties ; le maximum peut proposer 4SA.\"]","SEF-V49-004":"[\"SEF-V49-004\",[[\"R\",\"6\",\"3\"],[\"V\",\"6\"],[\"R\",\"9\",\"7\",\"5\",\"2\"],[\"4\",\"3\",\"2\"]],7,[3,2,5,3],[\"Partenaire : 1♣\"],\"1♦\",[\"1SA\",\"1♠\",\"1♦\",\"2♦\"],\"Votre partenaire ouvre de 1♣ et les adversaires passent. Quelle est votre réponse selon le SEF ?\",\"7 H, cinq ♦ (8 HL), sans majeure quatrième → 1♦ naturel sur 1♣, sans saut.\"]","SEF-V49-010":"[\"SEF-V49-010\",[[\"V\",\"5\"],[\"D\",\"7\",\"5\"],[\"A\",\"10\",\"9\",\"6\"],[\"7\",\"5\",\"4\",\"3\"]],7,[2,3,4,4],[\"Partenaire : 1♥\"],\"2♥\",[\"1SA\",\"2♣\",\"2♥\",\"3♥\"],\"Votre partenaire ouvre de 1♥ et les adversaires passent. Quelle est votre réponse selon le SEF ?\",\"7 H, trois ♥ et doubleton ♠ : fit huitième, 8 HLD → 2♥ (6–10 HLD).\"]","SEF-V49-013":"[\"SEF-V49-013\",[[\"D\",\"V\",\"7\",\"4\",\"2\"],[\"R\"],[\"V\",\"10\",\"9\",\"4\"],[\"7\",\"6\",\"2\"]],7,[5,1,4,3],[\"Partenaire : 1♥\"],\"1♠\",[\"1SA\",\"1♠\",\"2♥\",\"Passe\"],\"Votre partenaire ouvre de 1♥ et les adversaires passent. Quelle est votre réponse selon le SEF ?\",\"7 H, cinq ♠ et singleton ♥ → 1♠ naturel, qui promet au moins quatre cartes.\"]","SEF-V49-018":"[\"SEF-V49-018\",[[\"9\",\"4\"],[\"A\",\"9\",\"8\"],[\"A\",\"3\",\"2\"],[\"A\",\"V\",\"9\",\"5\",\"2\"]],13,[2,3,3,5],[\"Vous : 1♣\",\"Partenaire : 1♠\"],\"1SA\",[\"1SA\",\"2SA\",\"2♣\",\"3♣\"],\"Vous avez ouvert de 1♣ et votre partenaire a répondu 1♠. Quelle est votre redemande ?\",\"13 H réguliers, deux Piques → 1SA (12–14 H) après 1♣–1♠.\"]","SEF-V49-020":"[\"SEF-V49-020\",[[\"A\",\"8\"],[\"R\",\"5\",\"2\"],[\"A\",\"R\",\"9\",\"5\",\"4\"],[\"A\",\"5\",\"3\"]],18,[2,3,5,3],[\"Vous : 1♦\",\"Partenaire : 1♠\"],\"2SA\",[\"1SA\",\"2SA\",\"2♦\",\"3♦\"],\"Vous avez ouvert de 1♦ et votre partenaire a répondu 1♠. Quelle est votre redemande ?\",\"18 H réguliers (5–3–3–2), cinq Carreaux → 2SA à saut (18–19 H) après 1♦–1♠.\"]","SEF-V49-021":"[\"SEF-V49-021\",[[\"6\",\"5\",\"4\"],[\"R\",\"D\",\"V\",\"5\"],[\"R\",\"10\"],[\"A\",\"V\",\"8\",\"7\"]],14,[3,4,2,4],[\"Vous : 1♣\",\"Partenaire : 1♥\"],\"2♥\",[\"1SA\",\"2♣\",\"2♥\",\"3♥\"],\"Vous avez ouvert de 1♣ et votre partenaire a répondu 1♥. Quelle est votre redemande ?\",\"Quatre Cœurs, fit établi : 14 H + 1 D (doubleton Carreau) = 15 HLD → 2♥ (12–16 HLD), plutôt que 3♥ (17–19 HLD).\"]","V1-M3-006":"[\"V1-M3-006\",[[\"8\",\"3\"],[\"D\",\"V\",\"10\",\"9\",\"6\",\"4\"],[\"8\",\"7\",\"2\"],[\"R\",\"5\"]],6,[2,6,3,2],[\"Partenaire : 1♦\",\"Adversaire : 1SA (naturel, 15–17 H)\"],\"2♥\",[\"2♣\",\"2♥\",\"Contre\",\"Passe\"],\"Votre partenaire ouvre de 1♦ ; Est intervient à 1SA naturel (15–17 H). Vous n'avez pas passé, tous non vulnérables. Accord : 2♣ Landyk faible (deux majeures au moins 5–4), 2♥ naturel, Contre punitif. Que choisissez-vous ?\",\"6 H, six ♥, deux ♠ → 2♥ naturel pour proposer une partielle (traitement décrit) ; le Landyk exige les deux majeures.\"]","V1-M5-003":"[\"V1-M5-003\",[[\"A\",\"R\",\"D\"],[\"A\",\"R\",\"8\"],[\"R\",\"D\",\"7\"],[\"R\",\"9\",\"4\",\"3\"]],24,[3,3,3,4],[\"Vous : 2♦ (forcing de manche)\",\"Partenaire : 2♥ (réponse négative, sans As)\"],\"2SA\",[\"2SA\",\"2♠\",\"3SA\",\"3♦\"],\"Les adversaires passent. Quelle redemande économique décrit la forme de votre main tout en laissant au partenaire la possibilité de préciser la sienne ?\",\"24 H réguliers (3–3–3–4) → 2SA naturel après 2♦–2♥ négatif, pour préserver les recherches de fit. La manche reste obligatoire.\"]","V2-M1-006":"[\"V2-M1-006\",[[\"D\",\"7\",\"3\"],[\"A\",\"R\",\"8\"],[\"R\",\"6\"],[\"R\",\"10\",\"9\",\"8\",\"4\"]],15,[3,3,2,5],[],\"1SA\",[\"1SA\",\"1♣\",\"1♦\",\"2SA\"],\"Première position, aucune enchère préalable. Quelle enchère choisissez-vous ?\",\"15 H réguliers en 3–3–2–5 → 1SA (15–17 H), prioritaire malgré les cinq Trèfles.\"]","V2-M1-007":"[\"V2-M1-007\",[[\"A\",\"R\",\"7\",\"3\"],[\"D\",\"V\",\"8\",\"3\"],[\"R\",\"9\",\"6\"],[\"A\",\"4\"]],17,[4,4,3,2],[],\"1SA\",[\"1SA\",\"1♠\",\"1♦\",\"2SA\"],\"Première position, aucune enchère préalable. Quelle enchère choisissez-vous ?\",\"17 H réguliers → 1SA, maximum de la zone 15–17 H.\"]","V2-M1-032":"[\"V2-M1-032\",[[\"8\"],[\"R\",\"7\",\"4\",\"3\"],[\"D\",\"9\",\"6\"],[\"D\",\"10\",\"9\",\"8\",\"2\"]],7,[1,4,3,5],[\"Partenaire : 1♣\"],\"1♥\",[\"1SA\",\"1♥\",\"1♦\",\"2♣\"],\"Le partenaire ouvre de 1♣. Vous n'avez pas passé et les adversaires sont silencieux. Quelle enchère choisissez-vous ?\",\"7 H, quatre ♥ → 1♥ sur 1♣, majeure prioritaire, forcing un tour après non-passe.\"]","V2-M1-046":"[\"V2-M1-046\",[[\"D\",\"V\",\"9\",\"8\"],[\"R\",\"8\",\"7\",\"4\"],[\"9\",\"6\",\"3\"],[\"7\",\"2\"]],6,[4,4,3,2],[\"Partenaire : 1♠\"],\"2♠\",[\"2SA\",\"2♠\",\"3♠\",\"4♠\"],\"Le partenaire ouvre de 1♠. Vous n'avez pas passé et les adversaires sont silencieux. Vulnérabilité favorable. Quelle enchère choisissez-vous ?\",\"Quatre ♠, 9 HLD (6 H + 2 D pour le neuvième atout + 1 D pour le doubleton ♣) → 2♠ (6–10 HLD).\"]","V2-M4-014":"[\"V2-M4-014\",[[\"R\",\"D\",\"8\",\"7\"],[\"A\",\"V\",\"10\",\"9\"],[\"8\",\"2\"],[\"R\",\"7\",\"6\"]],13,[4,4,2,3],[\"Adversaire : 1♦\"],\"Contre\",[\"1SA\",\"1♥\",\"Contre\",\"Passe\"],\"L’adversaire de droite ouvre de 1♦. Vous êtes en intervention immédiate. Quelle enchère choisissez-vous avec cette main ?\",\"13 H, deux majeures quatrièmes et doubleton ♦ → Contre d’appel pour rechercher le fit majeur ; 1♥ demanderait cinq cartes.\"]","V2-M4-019":"[\"V2-M4-019\",[[\"A\",\"R\",\"D\",\"V\",\"9\",\"4\"],[\"8\",\"2\"],[\"R\",\"7\",\"3\"],[\"D\",\"6\"]],15,[6,2,3,2],[\"Adversaire : 1♥\"],\"1♠\",[\"1♠\",\"2♠\",\"Contre\",\"Passe\"],\"Sur 1♥ adverse, en intervention immédiate, tous non vulnérables. Quel est le meilleur départ avec votre unicolore ?\",\"15 H et six ♠ (17 HL) → 1♠ simple, dans la zone jusqu’à 18 HL ; le contre toutes distributions exige davantage.\"]","V2-M5-015":"[\"V2-M5-015\",[[\"R\",\"D\",\"V\",\"9\",\"8\",\"6\"],[\"8\",\"3\"],[\"9\",\"7\",\"2\"],[\"8\",\"4\"]],6,[6,2,3,2],[],\"2♠\",[\"1♠\",\"2♠\",\"3♠\",\"Passe\"],\"Première position, non vulnérable contre vulnérables. Quelle ouverture ou décision choisissez-vous ?\",\"6 H dans six Piques RDV986 → 2♠ faible ; 3♠ demanderait normalement sept cartes.\"]","V2-M5-016":"[\"V2-M5-016\",[[\"R\",\"D\",\"V\",\"9\",\"8\",\"6\",\"4\"],[\"8\",\"3\"],[\"9\",\"7\"],[\"8\",\"4\"]],6,[7,2,2,2],[],\"3♠\",[\"1♠\",\"2♠\",\"3♠\",\"Passe\"],\"Première position, non vulnérable contre vulnérables. Quelle ouverture ou décision choisissez-vous ?\",\"6 H et sept Piques → 3♠ barrage à vulnérabilité favorable : la septième carte justifie le palier, sans garantir neuf levées.\"]","V2-M5-026":"[\"V2-M5-026\",[[\"A\",\"R\",\"V\",\"9\",\"7\"],[\"8\",\"3\"],[\"8\",\"7\"],[\"R\",\"D\",\"6\",\"4\"]],13,[5,2,2,4],[\"Adversaire : 1SA (15–17 H)\"],\"2♠\",[\"2♠\",\"2♣\",\"2♦\",\"Passe\"],\"Directement derrière 1SA adverse (15–17 H), vous jouez le Multi-Landy QPJB. Non vulnérable, quelle est votre intervention ?\",\"13 H, cinq beaux Piques et quatre Trèfles RD64 : 2♠ Multi-Landy, bicolore Pique–mineure. 2♦ montrerait une majeure sixième ; 2♣ montrerait les deux majeures.\"]","V2-M6-013":"[\"V2-M6-013\",[[\"A\",\"R\",\"8\"],[\"A\",\"D\",\"V\",\"7\"],[\"A\",\"D\",\"8\"],[\"R\",\"7\",\"6\"]],23,[3,4,3,3],[],\"2♣\",[\"1♥\",\"2SA\",\"2♣\",\"2♦\"],\"Vous êtes donneur, les adversaires n'ont pas encore parlé. Quelle ouverture décrit la zone de cette main régulière ?\",\"23 H réguliers → 2♣ fort indéterminé, puis 2SA sur le relais 2♦ (22–23 H). L’ouverture de 2SA est limitée à 20–21 H.\"]","SEF-N031-2":"[\"SEF-N031-2\",[[\"8\"],[\"D\",\"9\",\"6\"],[\"6\",\"4\",\"2\"],[\"A\",\"10\",\"9\",\"7\",\"5\",\"2\"]],6,[1,3,3,6],[\"Partenaire : 1♣\"],\"2♣\",[\"1SA\",\"2♣\",\"3♣\",\"Passe\"],\"Votre partenaire ouvre de 1♣, les adversaires passent. Quelle est votre réponse ?\",\"6 H, six ♣, singleton ♠ : 10 HLD sur fit minimal, sans recompter la longueur d’atout → 2♣, soutien simple (6–10 HLD), NF.\"]","SEF-Q685-A-036":"[\"SEF-Q685-A-036\",[[\"6\"],[\"9\",\"7\",\"2\"],[\"D\",\"9\",\"8\",\"7\",\"6\"],[\"R\",\"V\",\"10\",\"2\"]],6,[1,3,5,4],[\"Partenaire : 1♦\"],\"2♦\",[\"1SA\",\"2♣\",\"2♦\",\"3♦\"],\"Votre partenaire ouvre de 1♦ ; vous n'avez pas passé et les adversaires passent. Quelle est votre enchère ?\",\"6 H, cinq ♦, singleton ♠ : 8 HLD sur fit minimal, sans recompter la longueur d’atout → 2♦, soutien simple (6–10 HLD), NF.\"]","SEF-Q685-A-037":"[\"SEF-Q685-A-037\",[[\"8\",\"6\",\"3\"],[\"9\"],[\"D\",\"10\",\"9\",\"7\",\"5\"],[\"R\",\"8\",\"6\",\"5\"]],5,[3,1,5,4],[\"Partenaire : 1♦\"],\"2♦\",[\"1SA\",\"2♣\",\"2♦\",\"3♦\"],\"Votre partenaire ouvre de 1♦ ; vous n'avez pas passé et les adversaires passent. Quelle est votre enchère ?\",\"5 H, cinq ♦, singleton ♥ : 7 HLD sur fit minimal, sans recompter la longueur d’atout → 2♦, soutien simple (6–10 HLD), NF.\"]","V2-M1-030":"[\"V2-M1-030\",[[\"R\"],[\"D\",\"7\",\"4\"],[\"D\",\"10\",\"9\",\"8\",\"4\"],[\"8\",\"6\",\"3\",\"2\"]],7,[1,3,5,4],[\"Partenaire : 1♦\"],\"2♦\",[\"1SA\",\"2♣\",\"2♦\",\"3♦\"],\"Le partenaire ouvre de 1♦. Vous n'avez pas passé et les adversaires sont silencieux. Quelle enchère choisissez-vous ?\",\"7 H, cinq ♦, sans majeure quatrième, R♠ sec à dévaluer → 2♦, soutien simple (6–10 HLD), plutôt que 1SA avec cette courte.\"]","V2-M1-031":"[\"V2-M1-031\",[[\"8\"],[\"R\",\"7\",\"3\"],[\"V\",\"9\",\"6\"],[\"D\",\"10\",\"9\",\"8\",\"4\",\"2\"]],6,[1,3,3,6],[\"Partenaire : 1♣\"],\"2♣\",[\"1SA\",\"1♥\",\"1♦\",\"2♣\"],\"Le partenaire ouvre de 1♣. Vous n'avez pas passé et les adversaires sont silencieux. Quelle enchère choisissez-vous ?\",\"6 H, six ♣, singleton ♠ : 10 HLD sur fit minimal, sans recompter la longueur d’atout → 2♣, soutien simple (6–10 HLD), NF.\"]","SEF-N117-1":"[\"SEF-N117-1\",[[\"R\",\"9\",\"3\"],[\"D\",\"10\",\"2\"],[\"A\",\"10\",\"9\",\"5\"],[\"A\",\"10\",\"4\"]],13,[3,3,4,3],[\"Vous : 1♦\",\"Partenaire : 1♠\"],\"1SA\",[\"1SA\",\"2SA\",\"2♠\",\"2♦\"],\"Vous avez ouvert et votre partenaire a répondu au palier de 1. Quelle est votre redemande ?\",\"13 H réguliers, trois Piques, fit non assuré → 1SA (12–14 H, première zone).\"]","SEF-N124-1":"[\"SEF-N124-1\",[[\"4\",\"2\"],[\"A\",\"R\",\"10\",\"6\",\"5\"],[\"A\",\"6\",\"5\"],[\"D\",\"8\",\"5\"]],13,[2,5,3,3],[\"Vous : 1♥\",\"Partenaire : 1♠\"],\"1SA\",[\"1SA\",\"2SA\",\"2♠\",\"2♥\"],\"Vous avez ouvert et votre partenaire a répondu au palier de 1. Quelle est votre redemande ?\",\"13 H réguliers, cinq Cœurs seulement et pas de fit Pique : 1SA (12–14 H).\"]","SEF-Q400-A-052":"[\"SEF-Q400-A-052\",[[\"R\",\"8\",\"3\"],[\"D\",\"7\",\"4\"],[\"A\",\"R\",\"6\",\"2\"],[\"9\",\"8\",\"5\"]],12,[3,3,4,3],[\"Vous : 1♦\",\"Partenaire : 1♠\"],\"1SA\",[\"1SA\",\"2SA\",\"2♠\",\"2♦\"],\"Les adversaires passent et vous n’avez pas passé avant cette séquence. Quelle est votre enchère selon le SEF ?\",\"Sur 1♦–1♠, 12 H réguliers et trois Piques seulement → 1SA (12–14 H).\"]","SEF-048-1":"[\"SEF-048-1\",[[\"6\",\"4\"],[\"D\",\"V\",\"8\",\"7\",\"6\",\"3\"],[\"A\",\"R\",\"8\"],[\"R\",\"3\"]],13,[2,6,3,2],[\"Vous : 1♥\",\"Partenaire : 1♠\"],\"2♥\",[\"1SA\",\"2SA\",\"2♠\",\"2♥\"],\"Vous avez ouvert de 1♥ et votre partenaire a répondu 1♠. Quelle est votre redemande ?\",\"13 H, six Cœurs, pas de fit Pique → 2♥, répétition simple.\"]","SEF-N121-1":"[\"SEF-N121-1\",[[\"9\",\"8\"],[\"R\",\"D\",\"9\",\"8\",\"7\",\"6\"],[\"R\",\"8\",\"7\"],[\"A\",\"9\"]],12,[2,6,3,2],[\"Vous : 1♥\",\"Partenaire : 1♠\"],\"2♥\",[\"1SA\",\"2SA\",\"2♠\",\"2♥\"],\"Vous avez ouvert et votre partenaire a répondu au palier de 1. Quelle est votre redemande ?\",\"12 H, six Cœurs et deux Piques → 2♥, répétition simple, faute de soutien Pique.\"]","SEF-N132-1":"[\"SEF-N132-1\",[[\"10\",\"6\"],[\"A\",\"R\",\"2\"],[\"A\",\"V\",\"9\",\"8\",\"5\",\"3\"],[\"6\",\"4\"]],12,[2,3,6,2],[\"Vous : 1♦\",\"Partenaire : 1♠\"],\"2♦\",[\"1SA\",\"2SA\",\"2♠\",\"2♦\"],\"Vous avez ouvert de 1♦ et votre partenaire a répondu 1♠. Quelle est votre redemande ?\",\"12 H, six Carreaux (14 HL), sans fit Pique → 2♦, répétition simple sans la force d’un saut.\"]","SEF-N133-2":"[\"SEF-N133-2\",[[\"D\",\"8\",\"4\"],[\"R\",\"4\"],[\"R\",\"5\"],[\"A\",\"V\",\"5\",\"4\",\"3\",\"2\"]],13,[3,2,2,6],[\"Vous : 1♣\",\"Partenaire : 1♠\"],\"2♣\",[\"1SA\",\"2SA\",\"2♠\",\"2♣\"],\"Vous avez ouvert de 1♣ et votre partenaire a répondu 1♠. Quelle est votre redemande ?\",\"13 H, six Trèfles et trois Piques seulement → 2♣, répétition simple sans surplus de force.\"]","SEF-V410-003":"[\"SEF-V410-003\",[[\"8\",\"5\"],[\"A\",\"D\",\"V\"],[\"9\",\"2\"],[\"A\",\"D\",\"8\",\"7\",\"5\",\"2\"]],13,[2,3,2,6],[\"Vous : 1♣\",\"Partenaire : 1♥\"],\"2♣\",[\"1SA\",\"2♣\",\"2♥\",\"3♣\"],\"Vous avez ouvert de 1♣ et votre partenaire a répondu 1♥. Quelle est votre redemande ?\",\"13 H, six Trèfles, trois Cœurs sans fit majeur établi → 2♣, répétition simple ; 3♣ demanderait davantage de force.\"]","SEF-V49-036":"[\"SEF-V49-036\",[[\"7\",\"6\",\"2\"],[\"A\",\"6\"],[\"A\",\"8\"],[\"A\",\"V\",\"9\",\"8\",\"4\",\"2\"]],13,[3,2,2,6],[\"Vous : 1♣\",\"Partenaire : 1♦\"],\"2♣\",[\"1SA\",\"2SA\",\"2♣\",\"3♣\"],\"Vous avez ouvert de 1♣ et votre partenaire a répondu 1♦. Quelle est votre redemande ?\",\"13 H, six Trèfles → 2♣, répétition naturelle sans supplément de force.\"]","SEF-L23-006":"[\"SEF-L23-006\",[[\"A\",\"D\",\"9\",\"7\"],[\"R\",\"5\"],[\"A\",\"R\",\"9\",\"4\"],[\"R\",\"D\",\"8\"]],21,[4,2,4,3],[\"Vous : 2SA (ouverture régulière, 20–21 H)\",\"Adversaire : Passe\",\"Partenaire : 3♦ (Texas pour les Cœurs, avec de quoi assumer la manche)\",\"Adversaire : Passe\"],\"3SA\",[\"3SA\",\"3♠\",\"3♥\",\"4♥\"],\"Vous ouvrez de 2SA (20–21 H). Le partenaire fait un Texas Cœur à 3♦, avec les valeurs de manche. Quelle redemande choisissez-vous en SEF 2024 ?\",\"21 H, deux Cœurs → 3SA sur le Texas après 2SA, sans soutien troisième. En zone de manche, le répondant passe avec cinq Cœurs ou poursuit avec six.\"]","SEF-Q685-B-106":"[\"SEF-Q685-B-106\",[[\"R\",\"D\"],[\"A\",\"R\",\"8\"],[\"A\",\"D\",\"9\",\"6\",\"4\"],[\"R\",\"7\",\"2\"]],21,[2,3,5,3],[\"Vous : 2SA (20–21 H)\",\"Partenaire : 3♥ (Texas Pique)\"],\"3SA\",[\"3SA\",\"3♠\",\"4♠\",\"4♣\"],\"Quelle est votre enchère selon le traitement QPJB décrit dans la séquence ?\",\"Deux Piques, même avec Roi-Dame. 3SA nie le troisième atout.\"]","SEF-N008-2":"[\"SEF-N008-2\",[[\"V\",\"10\",\"2\"],[\"R\",\"6\"],[\"A\",\"V\",\"9\",\"2\"],[\"R\",\"10\",\"9\",\"3\"]],12,[3,2,4,4],[],\"1♦\",[\"1SA\",\"1♣\",\"1♦\",\"Passe\"],\"Vous êtes donneur en première position. Personne n'a encore enchéri. Quelle est votre décision ?\",\"12 H sans majeure cinquième, mineures 4–4 → 1♦ (meilleure mineure).\"]","SEF-PN26-M1-001":"[\"SEF-PN26-M1-001\",[[\"A\",\"D\",\"V\",\"6\"],[\"8\",\"5\",\"2\"],[\"R\",\"D\",\"7\"],[\"V\",\"9\",\"4\"]],13,[4,3,3,3],[],\"1♣\",[\"1SA\",\"1♣\",\"1♦\",\"Passe\"],\"Vous êtes donneur. Personne n’a encore enchéri. Quelle est votre décision ?\",\"13 H sans majeure cinquième, mineures 3–3 → 1♣ (meilleure mineure).\"]","SEF-PN26-M1-002":"[\"SEF-PN26-M1-002\",[[\"R\",\"9\",\"3\"],[\"A\",\"D\",\"8\",\"5\"],[\"A\",\"7\",\"2\"],[\"V\",\"6\",\"4\"]],14,[3,4,3,3],[],\"1♣\",[\"1SA\",\"1♣\",\"1♥\",\"1♦\"],\"Vous êtes donneur. Personne n’a encore enchéri. Quelle est votre décision ?\",\"14 H, quatre ♥, mineures 3–3 → 1♣ (meilleure mineure) : ni majeure cinquième ni force pour 1SA.\"]","SEF-Q400-A-009":"[\"SEF-Q400-A-009\",[[\"D\",\"8\",\"2\"],[\"A\",\"V\",\"9\",\"4\"],[\"R\",\"7\",\"5\"],[\"D\",\"6\",\"3\"]],12,[3,4,3,3],[],\"1♣\",[\"1♣\",\"1♥\",\"1♦\",\"Passe\"],\"Vous êtes donneur en première position. Personne n’a parlé. Quelle est votre ouverture selon le SEF ?\",\"12 H, quatre Cœurs seulement, mineures 3–3 → 1♣ (meilleure mineure).\"]","SEF-Q26-M2-008":"[\"SEF-Q26-M2-008\",[[\"A\",\"R\",\"8\"],[\"R\",\"D\",\"9\",\"4\"],[\"A\",\"V\",\"5\"],[\"R\",\"8\",\"3\"]],20,[3,4,3,3],[\"Vous : 2SA (20–21 H)\",\"Partenaire : 3♦ (Texas Cœur)\"],\"3♥\",[\"3SA\",\"3♠\",\"3♥\",\"4♥\"],\"Vous avez ouvert de 2SA ; le partenaire utilise le Texas Cœur et possède les valeurs nécessaires pour accepter la manche. Quelle réponse décrit votre soutien ?\",\"20 H, quatre Cœurs → 3♥ sur Texas après 2SA (SEF 2024) : au moins trois atouts, place pour préciser les ambitions.\"]","SEF-Q685-B-102":"[\"SEF-Q685-B-102\",[[\"R\",\"D\",\"7\"],[\"A\",\"R\",\"V\",\"8\"],[\"A\",\"D\",\"6\"],[\"D\",\"8\",\"2\"]],21,[3,4,3,3],[\"Vous : 2SA (ouverture régulière de 20–21 H)\",\"Adversaire : Passe\",\"Partenaire : 3♥ (Texas pour les Piques)\",\"Adversaire : Passe\"],\"3♠\",[\"3SA\",\"3♠\",\"4♠\",\"4♣\"],\"Quelle est votre enchère selon le traitement QPJB décrit dans la séquence ?\",\"Trois Piques → 3♠ sur Texas après 2SA, rectification sans saut garantissant trois atouts au moins.\"]","SEF-Q400-A-072":"[\"SEF-Q400-A-072\",[[\"8\",\"3\"],[\"D\",\"V\",\"9\",\"7\",\"4\"],[\"R\",\"6\",\"2\"],[\"9\",\"8\",\"5\"]],6,[2,5,3,3],[\"Partenaire : 1♦\",\"Vous : 1♥\",\"Partenaire : 2♥\"],\"Passe\",[\"2SA\",\"3♥\",\"4♥\",\"Passe\"],\"Les adversaires passent et vous n’avez pas passé avant cette séquence. Quelle est votre enchère selon le SEF ?\",\"6 H, cinq Cœurs face au soutien de l’ouvreur (neuf atouts au moins) → Passe : force insuffisante pour inviter.\"]","SEF-Q685-A-129":"[\"SEF-Q685-A-129\",[[\"A\",\"10\",\"7\",\"6\"],[\"9\",\"6\"],[\"D\",\"8\",\"4\"],[\"10\",\"6\",\"4\",\"3\"]],6,[4,2,3,4],[\"Partenaire : 1♦\",\"Vous : 1♠\",\"Partenaire : 2♠\"],\"Passe\",[\"2SA\",\"3♠\",\"4♠\",\"Passe\"],\"Les adversaires passent à chaque tour. Quelle est votre enchère selon le SEF du catalogue ?\",\"6 H, fit Pique 4–4 → Passe sur 2♠, force insuffisante pour inviter à la manche.\"]","SEF-V411-021":"[\"SEF-V411-021\",[[\"R\",\"9\",\"8\",\"4\"],[\"D\",\"4\",\"3\"],[\"10\",\"4\",\"3\"],[\"D\",\"9\",\"3\"]],7,[4,3,3,3],[\"Partenaire : 1♣\",\"Vous : 1♠\",\"Partenaire : 2♠\"],\"Passe\",[\"2SA\",\"3♠\",\"4♠\",\"Passe\"],\"Au deuxième tour du répondant, quelle enchère décrit le mieux la main ?\",\"7 H, quatre Piques face aux quatre annoncés → Passe sur 2♠, sans force d’invitation.\"]","SEF-V49-022":"[\"SEF-V49-022\",[[\"7\",\"5\"],[\"R\",\"V\",\"9\",\"8\",\"7\"],[\"D\",\"8\",\"2\"],[\"9\",\"6\",\"4\"]],6,[2,5,3,3],[\"Partenaire : 1♦\",\"Vous : 1♥\",\"Partenaire : 2♥\"],\"Passe\",[\"2SA\",\"3♥\",\"4♥\",\"Passe\"],\"Après 1♦–1♥–2♥, votre partenaire a confirmé le fit. Comment poursuivez-vous ?\",\"Fit Cœur au moins neuvième : 6 H + 1 D (doubleton Pique) + 2 pour le neuvième atout = 9 HLD. Passe, sans essai de manche. Ne pas recompter la longueur d’atout.\"]","SEF-Q685-A-170":"[\"SEF-Q685-A-170\",[[\"R\",\"10\",\"2\"],[\"10\",\"8\",\"6\",\"2\"],[\"R\",\"D\",\"9\",\"2\"],[\"10\",\"4\"]],8,[3,4,4,2],[\"Partenaire : 1♠\",\"Vous : 2♠\",\"Partenaire : 3♦\"],\"4♠\",[\"3SA\",\"3♠\",\"3♥\",\"4♠\"],\"Les adversaires passent à chaque tour. Quelle est votre enchère selon le SEF du catalogue ?\",\"9 HLD (8 H + 1 D à Trèfle) et RD de Carreau, complément sur l’essai à 3♦ → 4♠.\"]","SEF-V423-002":"[\"SEF-V423-002\",[[\"R\",\"9\",\"4\"],[\"D\",\"7\",\"3\"],[\"A\",\"8\",\"5\",\"2\"],[\"9\",\"7\",\"6\"]],9,[3,3,4,3],[\"Partenaire : 1♠\",\"Vous : 2♠\",\"Partenaire : 3♥\"],\"4♠\",[\"3SA\",\"3♠\",\"4♠\",\"4♥\"],\"Vous avez soutenu votre partenaire à 2♠, puis il a fait une enchère d’essai à 3♥. Avec 9 H et une distribution 3-3-4-3, comment réagissez-vous ?\",\"9 H, trois Piques et Dame de Cœur, complément utile sur l’essai à 3♥ → 4♠ (haut du soutien simple).\"]","SEF-V3-002-1":"[\"SEF-V3-002-1\",[[\"R\",\"V\",\"2\"],[\"A\",\"R\",\"9\",\"8\"],[\"10\",\"6\",\"3\"],[\"8\",\"5\",\"2\"]],11,[3,4,3,3],[\"Partenaire : 1SA\",\"Vous : 2♣\",\"Partenaire : 2♥\"],\"4♥\",[\"2SA\",\"3SA\",\"3♥\",\"4♥\"],\"Votre partenaire ouvre de 1SA (15–17 H). Vous faites 2♣ Stayman ; il répond 2♥. Quelle est votre deuxième enchère ?\",\"11 H et fit ♥ 4–4 face à 15–17 H (26–28 H cumulés) → 4♥.\"]","SEF-V3-004-1":"[\"SEF-V3-004-1\",[[\"10\",\"9\",\"4\",\"2\"],[\"A\",\"7\",\"3\"],[\"R\",\"D\",\"10\"],[\"R\",\"9\",\"6\"]],12,[4,3,3,3],[\"Partenaire : 1SA\",\"Vous : 2♣\",\"Partenaire : 2♠\"],\"4♠\",[\"2SA\",\"3SA\",\"3♠\",\"4♠\"],\"Votre partenaire ouvre de 1SA (15–17 H). Vous faites 2♣ Stayman ; il répond 2♠. Quelle est votre deuxième enchère ?\",\"12 H et fit ♠ 4–4 face à 15–17 H (27–29 H cumulés) → 4♠.\"]","SEF-V411-006":"[\"SEF-V411-006\",[[\"9\",\"8\"],[\"A\",\"V\",\"10\",\"6\"],[\"R\",\"D\",\"V\",\"10\",\"6\"],[\"A\",\"8\"]],15,[2,4,5,2],[\"Vous : 1♦\",\"Partenaire : 1♥\"],\"3♥\",[\"1SA\",\"2♥\",\"3♥\",\"3♦\"],\"Vous avez ouvert de 1♦ et votre partenaire a répondu 1♥. Quelle est votre redemande ?\",\"15 H, cinq Carreaux, quatre Cœurs et deux doubletons (18 HLD bruts) → 3♥, soutien à saut de deuxième zone, proposition de manche.\"]","SEF-V412-001":"[\"SEF-V412-001\",[[\"R\",\"D\",\"3\",\"2\"],[\"R\",\"D\",\"V\",\"8\",\"6\"],[\"A\",\"6\"],[\"10\",\"3\"]],15,[4,5,2,2],[\"Vous : 1♥\",\"Partenaire : 1♠\"],\"3♠\",[\"1SA\",\"2♠\",\"2♥\",\"3♠\"],\"Vous avez ouvert de 1♥ et votre partenaire a répondu 1♠. En appliquant la grille de points HLD sans décote du Roi second, quelle est votre redemande ?\",\"15 H + 1 L + 2 D = 18 HLD, quatre Piques → 3♠, soutien à saut (17–19 HLD).\"]","SEF-V416-006":"[\"SEF-V416-006\",[[\"R\",\"9\",\"3\"],[\"D\",\"8\",\"4\"],[\"10\",\"7\",\"5\",\"2\"],[\"V\",\"9\",\"6\"]],6,[3,3,4,3],[\"Partenaire : 1♠\",\"Vous : 2♠\",\"Partenaire : 3♦\"],\"3♠\",[\"3SA\",\"3♠\",\"4♠\",\"Passe\"],\"Après avoir soutenu 1♠ à 2♠, vous entendez l'ouvreur annoncer 3♦, essai de manche à la couleur. Quelle est votre enchère avec cette main ?\",\"6 HLD, trois Piques et aucun honneur Carreau → 3♠, refus de l’essai forcing à 3♦.\"]","SEF-V423-003":"[\"SEF-V423-003\",[[\"D\",\"8\",\"5\"],[\"9\",\"7\",\"4\"],[\"R\",\"8\",\"6\",\"3\"],[\"V\",\"9\",\"2\"]],6,[3,3,4,3],[\"Partenaire : 1♠\",\"Vous : 2♠\",\"Partenaire : 3♥\"],\"3♠\",[\"3SA\",\"3♠\",\"4♠\",\"Passe\"],\"Vous avez soutenu 1♠ à 2♠. L'ouvreur essaie 3♥ pour la manche : avec trois Piques, 6 H et aucun honneur à Cœur, que répondez-vous ?\",\"6 H, soutien minimum et aucun honneur Cœur → 3♠, refus de l’essai à 3♥ sans abandonner le fit.\"]","V2-M3-034":"[\"V2-M3-034\",[[\"V\",\"8\",\"3\"],[\"R\",\"D\",\"4\"],[\"9\",\"8\",\"3\"],[\"9\",\"7\",\"5\",\"4\"]],6,[3,3,3,4],[\"Partenaire : 1♠\",\"Adversaire : Passe\",\"Vous : 2♠\",\"Adversaire : Passe\",\"Partenaire : 3♦ (essai de manche)\",\"Adversaire : Passe\"],\"3♠\",[\"3SA\",\"3♠\",\"4♠\",\"Passe\"],\"Vous avez soutenu à 2♠ et l'ouvreur fait un essai à 3♦. Évaluez spécifiquement les compléments demandés.\",\"6 HLD, soutien minimum et trois petits Carreaux → 3♠, refus de l’essai ciblé à 3♦.\"]","SEF-Q26-M2-017":"[\"SEF-Q26-M2-017\",[[\"A\",\"R\",\"8\"],[\"D\",\"V\",\"7\"],[\"A\",\"D\",\"9\",\"4\"],[\"V\",\"8\",\"2\"]],17,[3,3,4,3],[\"Vous : 1SA (15–17 H)\",\"Partenaire : 4SA (quantitatif)\"],\"6SA\",[\"5SA\",\"6SA\",\"6♦\",\"Passe\"],\"Sans fit agréé, votre partenaire vous invite au petit chelem à Sans-Atout. Quelle est votre décision avec cette ouverture ?\",\"17 H, maximum de 1SA → 6SA sur 4SA quantitatif, sans recherche d’As.\"]"},"knownCards":{"SEF-001-2":{"id":"SEF-001-2","concept":"ouv.sa1","stage":0,"nativeRecallKey":"[\"ouv.sa1\",0,\"1SA\",[]]","context":"Vous êtes donneur. Personne n’a encore enchéri. Quelle est votre décision ?","explain":"16 H réguliers → 1SA (15–17 H).","theme":"ouv","h":16,"shape":[3,3,4,3],"hand":[["R","D","3"],["A","D","6"],["V","5","4","2"],["A","8","4"]],"auction":[],"answer":"1SA","choices":["2SA","1♦","1♣","1SA"]},"SEF-002-3":{"id":"SEF-002-3","concept":"ouv.sa1","stage":0,"nativeRecallKey":"[\"ouv.sa1\",0,\"1SA\",[]]","context":"Vous êtes donneur. Personne n’a encore enchéri. Quelle est votre décision ?","explain":"15 H réguliers → 1SA (15–17 H).","theme":"ouv","h":15,"shape":[4,3,3,3],"hand":[["A","R","8","6"],["D","8","5"],["R","10","6"],["R","6","5"]],"auction":[],"answer":"1SA","choices":["1SA","1♠","2SA","1♣"]},"SEF-003-1":{"id":"SEF-003-1","concept":"ouv.sa1","stage":0,"nativeRecallKey":"[\"ouv.sa1\",0,\"1SA\",[]]","context":"Vous êtes donneur. Personne n’a encore enchéri. Quelle est votre décision ?","explain":"17 H réguliers, cinq Carreaux → 1SA (15–17 H), malgré la mineure cinquième.","theme":"ouv","h":17,"shape":[3,2,5,3],"hand":[["R","V","6"],["7","4"],["A","R","D","8","4"],["A","6","3"]],"auction":[],"answer":"1SA","choices":["1SA","Passe","2SA","1♦"]},"SEF-003-2":{"id":"SEF-003-2","concept":"ouv.sa1","stage":0,"nativeRecallKey":"[\"ouv.sa1\",0,\"1SA\",[]]","context":"Vous êtes donneur. Personne n’a encore enchéri. Quelle est votre décision ?","explain":"15 H réguliers, cinq Carreaux → 1SA (15–17 H), malgré la mineure cinquième.","theme":"ouv","h":15,"shape":[3,2,5,3],"hand":[["10","9","7"],["A","V"],["A","D","8","7","4"],["R","V","2"]],"auction":[],"answer":"1SA","choices":["Passe","2SA","1♦","1SA"]},"SEF-004-1":{"id":"SEF-004-1","concept":"ouv.sa2","stage":0,"nativeRecallKey":"[\"ouv.sa2\",0,\"2SA\",[]]","context":"Vous êtes donneur. Personne n’a encore enchéri. Quelle est votre décision ?","explain":"21 H réguliers → 2SA (20–21 H).","theme":"ouv","h":21,"shape":[4,3,3,3],"hand":[["R","V","10","4"],["R","D","3"],["A","D","6"],["A","D","7"]],"auction":[],"answer":"2SA","choices":["2SA","1SA","1♠","2♣"]},"SEF-007-1":{"id":"SEF-007-1","concept":"ouv.majeure","stage":0,"nativeRecallKey":"[\"ouv.majeure\",0,\"1♥\",[]]|[\"minimum\",false,true,1,false]","context":"Vous êtes donneur. Personne n’a encore enchéri. Quelle est votre décision ?","explain":"12 H et cinq Cœurs : ouverture de 1♥.","theme":"ouv","h":12,"shape":[2,5,4,2],"hand":[["9","7"],["A","V","7","4","3"],["R","V","7","2"],["R","10"]],"auction":[],"answer":"1♥","choices":["1♥","Passe","1SA","1♦"]},"SEF-013-1":{"id":"SEF-013-1","concept":"ouv.passe","stage":0,"nativeRecallKey":"[\"ouv.passe\",0,\"Passe\",[]]|faible","context":"Vous êtes donneur. Personne n’a encore enchéri. Quelle est votre décision ?","explain":"7 H réguliers → Passe (seuil d’ouverture : 12 H ou 13 HL).","theme":"ouv","h":7,"shape":[4,3,3,3],"hand":[["V","9","8","3"],["R","10","4"],["R","8","4"],["8","5","2"]],"auction":[],"answer":"Passe","choices":["1♠","1SA","1♣","Passe"]},"SEF-015-1":{"id":"SEF-015-1","concept":"mineur.base","stage":0,"nativeRecallKey":"[\"mineur.base\",0,\"1♥\",[\"Partenaire : 1♣\"]]","context":"Votre partenaire ouvre de 1♣ et les adversaires passent. Quelle est votre réponse selon le SEF ?","explain":"8 H, quatre ♥ → 1♥, recherche du fit majeur, forcing un tour et illimitée pour un répondant non passé.","theme":"mineur","h":8,"shape":[3,4,3,3],"hand":[["9","5","2"],["R","10","9","3"],["R","D","10"],["8","4","2"]],"auction":["Partenaire : 1♣"],"answer":"1♥","choices":["1♥","2♣","1SA","Passe"]},"SEF-019-1":{"id":"SEF-019-1","concept":"mineur.base","stage":0,"nativeRecallKey":"[\"mineur.base\",0,\"1♠\",[\"Partenaire : 1♣\"]]","context":"Votre partenaire ouvre de 1♣ et les adversaires passent. Quelle est votre réponse selon le SEF ?","explain":"8 H, cinq ♠ (9 HL) → 1♠, recherche prioritaire du fit majeur, forcing un tour pour un répondant non passé.","theme":"mineur","h":8,"shape":[5,2,3,3],"hand":[["R","7","4","3","2"],["R","3"],["10","7","5"],["D","10","7"]],"auction":["Partenaire : 1♣"],"answer":"1♠","choices":["1♠","1SA","2♣","Passe"]},"SEF-020-1":{"id":"SEF-020-1","concept":"mineur.soutien","stage":0,"nativeRecallKey":"[\"mineur.soutien\",0,\"2♣\",[\"Partenaire : 1♣\"]]","context":"Votre partenaire ouvre de 1♣, les adversaires passent. Quelle est votre réponse ?","explain":"6 H, six ♣, singleton ♥ : 10 HLD sur fit minimal, sans recompter la longueur d’atout → 2♣, soutien simple (6–10 HLD), NF.","theme":"mineur","h":6,"shape":[3,1,3,6],"hand":[["R","9","2"],["5"],["8","7","3"],["D","V","9","8","6","4"]],"auction":["Partenaire : 1♣"],"answer":"2♣","choices":["1SA","2♣","3♣","Passe"]},"SEF-020-3":{"id":"SEF-020-3","concept":"mineur.base","stage":0,"nativeRecallKey":"[\"mineur.base\",0,\"1SA\",[\"Partenaire : 1♣\"]]","context":"Votre partenaire ouvre de 1♣ et les adversaires passent. Quelle est votre réponse selon le SEF ?","explain":"6 H réguliers (3–2–3–5), sans majeure quatrième ni quatre ♦ → 1SA limité de recours ; cinq ♣ n’imposent pas le soutien.","theme":"mineur","h":6,"shape":[3,2,3,5],"hand":[["10","3","2"],["D","9"],["A","10","2"],["10","7","6","5","2"]],"auction":["Partenaire : 1♣"],"answer":"1SA","choices":["1SA","3♣","2♣","Passe"]},"SEF-026-1":{"id":"SEF-026-1","concept":"majeur.soutien","stage":0,"nativeRecallKey":"[\"majeur.soutien\",0,\"2♥\",[\"Partenaire : 1♥\"]]","context":"Votre partenaire ouvre de 1♥ et les adversaires passent. Quelle est votre réponse ?","explain":"Quatre ♥ : 8 H + 2 D (neuvième atout) = 10 HLD → 2♥, maximum du soutien simple ; soutien invitant dès 11 HLD.","theme":"majeur","h":8,"shape":[3,4,3,3],"hand":[["5","4","2"],["A","6","3","2"],["V","10","2"],["R","7","2"]],"auction":["Partenaire : 1♥"],"answer":"2♥","choices":["1SA","Passe","2♥","1♠"]},"SEF-026-3":{"id":"SEF-026-3","concept":"majeur.soutien","stage":0,"nativeRecallKey":"[\"majeur.soutien\",0,\"2♥\",[\"Partenaire : 1♥\"]]","context":"Votre partenaire ouvre de 1♥ et les adversaires passent. Quelle est votre réponse ?","explain":"Quatre ♥ : 6 H + 2 D (neuvième atout) = 8 HLD → 2♥, soutien simple (6–10 HLD).","theme":"majeur","h":6,"shape":[3,4,3,3],"hand":[["10","8","6"],["D","9","6","5"],["V","10","7"],["R","5","4"]],"auction":["Partenaire : 1♥"],"answer":"2♥","choices":["2♥","1♠","1SA","Passe"]},"SEF-027-2":{"id":"SEF-027-2","concept":"majeur.soutien","stage":0,"nativeRecallKey":"[\"majeur.soutien\",0,\"2♠\",[\"Partenaire : 1♠\"]]","context":"Votre partenaire ouvre de 1♠ et les adversaires passent. Quelle est votre réponse ?","explain":"Quatre ♠ : 6 H + 2 D (neuvième atout) + 1 D (doubleton ♣) = 9 HLD → 2♠ ; 3♠ surestimerait la force.","theme":"majeur","h":6,"shape":[4,3,4,2],"hand":[["10","9","8","3"],["D","V","10"],["V","10","9","7"],["D","3"]],"auction":["Partenaire : 1♠"],"answer":"2♠","choices":["3♠","Passe","2♠","1SA"]},"SEF-028-1":{"id":"SEF-028-1","concept":"majeur.soutien","stage":1,"nativeRecallKey":"[\"majeur.soutien\",0,\"2♠\",[\"Partenaire : 1♠\"]]","context":"Votre partenaire ouvre de 1♠ et les adversaires passent. Quelle est votre réponse ?","explain":"8 H et trois ♠ face aux cinq promis (8 HLD) → 2♠, soutien simple avec trois atouts au moins.","theme":"majeur","h":8,"shape":[3,3,4,3],"hand":[["10","6","5"],["V","6","5"],["A","V","7","2"],["D","4","2"]],"auction":["Partenaire : 1♠"],"answer":"2♠","choices":["1SA","Passe","2♠","3♠"]},"SEF-029-2":{"id":"SEF-029-2","concept":"majeur.soutien","stage":0,"nativeRecallKey":"[\"majeur.soutien\",0,\"Passe\",[\"Partenaire : 1♥\"]]","context":"Votre partenaire ouvre de 1♥ et les adversaires passent. Quelle est votre réponse ?","explain":"Quatre ♥ : 1 H + 2 D (neuvième atout) = 3 HLD → Passe, force insuffisante malgré le fit neuvième.","theme":"majeur","h":1,"shape":[3,4,3,3],"hand":[["9","8","7"],["9","6","4","3"],["V","9","5"],["10","9","4"]],"auction":["Partenaire : 1♥"],"answer":"Passe","choices":["1SA","2♥","3♥","Passe"]},"SEF-030-1":{"id":"SEF-030-1","concept":"majeur.soutien","stage":0,"nativeRecallKey":"[\"majeur.soutien\",0,\"Passe\",[\"Partenaire : 1♠\"]]","context":"Votre partenaire ouvre de 1♠ et les adversaires passent. Quelle est votre réponse ?","explain":"3 H réguliers et trois ♠ → Passe : force insuffisante pour 2♠ malgré le fit.","theme":"majeur","h":3,"shape":[3,3,4,3],"hand":[["D","4","2"],["8","7","3"],["V","10","5","2"],["9","8","4"]],"auction":["Partenaire : 1♠"],"answer":"Passe","choices":["1SA","Passe","2♠","3♠"]},"SEF-031-1":{"id":"SEF-031-1","concept":"sa1.seuil","stage":0,"nativeRecallKey":"[\"sa1.seuil\",0,\"Passe\",[\"Partenaire : 1SA\"]]|[6,false]","context":"Votre partenaire ouvre de 1SA (15–17 H) et les adversaires passent. Quelle est votre réponse selon le SEF ?","explain":"6 H réguliers face à 15–17 H, soit 21–23 H → Passe, sans perspective de manche.","theme":"sa","h":6,"shape":[3,3,4,3],"hand":[["10","9","6"],["10","7","6"],["D","V","8","3"],["R","10","5"]],"auction":["Partenaire : 1SA"],"answer":"Passe","choices":["2SA","2♣","Passe","2♦"]},"SEF-033-1":{"id":"SEF-033-1","concept":"sa1.seuil","stage":0,"nativeRecallKey":"[\"sa1.seuil\",0,\"3SA\",[\"Partenaire : 1SA\"]]|[10,false]","context":"Votre partenaire ouvre de 1SA (15–17 H) et les adversaires passent. Quelle est votre réponse selon le SEF ?","explain":"10 H sans majeure quatrième, au moins 25 H face à 1SA → 3SA.","theme":"sa","h":10,"shape":[3,3,4,3],"hand":[["6","5","4"],["9","5","4"],["A","7","3","2"],["A","D","8"]],"auction":["Partenaire : 1SA"],"answer":"3SA","choices":["3SA","2♣","Passe","2SA"]},"SEF-034-1":{"id":"SEF-034-1","concept":"sa1.stayman","stage":0,"nativeRecallKey":"[\"sa1.stayman\",0,\"2♣\",[\"Partenaire : 1SA\"]]|une-quatrieme","context":"Votre partenaire ouvre de 1SA (15–17 H) et les adversaires passent. Quelle est votre réponse selon le SEF ?","explain":"9 H et quatre ♠ → 2♣ Stayman, recherche du fit 4–4 avant l’invitation à la majeure ou à SA.","theme":"sa","h":9,"shape":[4,3,3,3],"hand":[["10","7","6","2"],["A","V","4"],["7","4","2"],["R","V","4"]],"auction":["Partenaire : 1SA"],"answer":"2♣","choices":["2♥","3SA","2SA","2♣"]},"SEF-038-1":{"id":"SEF-038-1","concept":"sa1.texas","stage":0,"nativeRecallKey":"[\"sa1.texas\",0,\"2♥\",[\"Partenaire : 1SA\"]]","context":"Votre partenaire ouvre de 1SA (15–17 H) et les adversaires passent. Quelle est votre réponse selon le SEF ?","explain":"6 H et cinq ♠ → 2♥ Texas ♠, puis Passe sur 2♠, partielle jouée par l’ouvreur.","theme":"sa","h":6,"shape":[5,3,3,2],"hand":[["D","7","6","3","2"],["D","10","9"],["D","9","6"],["9","6"]],"auction":["Partenaire : 1SA"],"answer":"2♥","choices":["2♦","2♥","2♠","Passe"]},"SEF-039-2":{"id":"SEF-039-2","concept":"sa1.texas","stage":0,"nativeRecallKey":"[\"sa1.texas\",0,\"2♦\",[\"Partenaire : 1SA\"]]","context":"Votre partenaire ouvre de 1SA (15–17 H) et les adversaires passent. Quelle est votre réponse selon le SEF ?","explain":"10 H et cinq ♥ → 2♦ Texas ♥, puis 3SA sur 2♥ ; 4♥ avec au moins trois atouts chez l’ouvreur, sinon 3SA.","theme":"sa","h":10,"shape":[3,5,3,2],"hand":[["V","9","6"],["A","10","5","3","2"],["R","10","4"],["D","6"]],"auction":["Partenaire : 1SA"],"answer":"2♦","choices":["2♥","3SA","2♣","2♦"]},"SEF-044-1":{"id":"SEF-044-1","concept":"red.base","stage":0,"nativeRecallKey":"[\"red.base\",0,\"1SA\",[\"Vous : 1♣\",\"Partenaire : 1♠\"]]","context":"Vous avez ouvert de 1♣ et votre partenaire a répondu 1♠. Quelle est votre redemande ?","explain":"12 H réguliers, trois Piques, fit non assuré → 1SA (12–14 H).","theme":"red","h":12,"shape":[3,3,3,4],"hand":[["V","9","5"],["R","D","4"],["A","6","3"],["D","10","9","6"]],"auction":["Vous : 1♣","Partenaire : 1♠"],"answer":"1SA","choices":["2SA","2♣","1SA","2♠"]},"SEF-045-1":{"id":"SEF-045-1","concept":"red.base","stage":1,"nativeRecallKey":"[\"red.base\",1,\"2SA\",[\"Vous : 1♦\",\"Partenaire : 1♠\"]]","context":"Vous avez ouvert de 1♦ et votre partenaire a répondu 1♠. Quelle est votre redemande ?","explain":"18 H réguliers, trois Piques → 2SA à saut (18–19 H), plutôt que 1SA (12–14 H).","theme":"red","h":18,"shape":[3,3,4,3],"hand":[["9","6","5"],["A","R","9"],["A","D","9","7"],["R","D","8"]],"auction":["Vous : 1♦","Partenaire : 1♠"],"answer":"2SA","choices":["2♦","2♠","2SA","1SA"]},"SEF-050-2":{"id":"SEF-050-2","concept":"red.base","stage":0,"nativeRecallKey":"[\"red.base\",0,\"2♠\",[\"Vous : 1♠\",\"Partenaire : 1SA\"]]","context":"Vous avez ouvert de 1♠ et votre partenaire a répondu 1SA. Quelle est votre redemande ? (En SEF, la réponse de 1SA est non forcing.)","explain":"13 H, six Piques après 1SA non forcing → 2♠, répétition simple ; 3♠ montrerait davantage de force.","theme":"red","h":13,"shape":[6,2,3,2],"hand":[["R","9","7","6","5","3"],["D","3"],["A","6","3"],["A","4"]],"auction":["Vous : 1♠","Partenaire : 1SA"],"answer":"2♠","choices":["2♥","2SA","3♠","2♠"]},"SEF-052-1":{"id":"SEF-052-1","concept":"second.base","stage":1,"nativeRecallKey":"[\"second.base\",1,\"2♥\",[\"Partenaire : 1♣\",\"Vous : 1♥\",\"Partenaire : 1SA\"]]","context":"Après 1♣ – 1♥ – 1SA, c'est à vous de reparler. Quelle est votre enchère selon le SEF ?","explain":"8 H, cinq Cœurs face à 12–14 H réguliers → 2♥, proposition de partielle non forcing.","theme":"second","h":8,"shape":[3,5,3,2],"hand":[["8","6","2"],["D","V","9","6","4"],["V","9","6"],["A","4"]],"auction":["Partenaire : 1♣","Vous : 1♥","Partenaire : 1SA"],"answer":"2♥","choices":["2♥","Passe","2SA","3SA"]},"SEF-052-3":{"id":"SEF-052-3","concept":"second.base","stage":1,"nativeRecallKey":"[\"second.base\",1,\"2♥\",[\"Partenaire : 1♣\",\"Vous : 1♥\",\"Partenaire : 1SA\"]]","context":"Après 1♣ – 1♥ – 1SA, c'est à vous de reparler. Quelle est votre enchère selon le SEF ?","explain":"6 H, cinq Cœurs face à 12–14 H → 2♥, partielle non forcing ; avec quatre Cœurs seulement et une main régulière, Passe serait préférable.","theme":"second","h":6,"shape":[3,5,3,2],"hand":[["V","6","3"],["R","9","8","6","2"],["9","8","4"],["D","7"]],"auction":["Partenaire : 1♣","Vous : 1♥","Partenaire : 1SA"],"answer":"2♥","choices":["2♥","2♣","2SA","Passe"]},"SEF-C-006":{"id":"SEF-C-006","concept":"majeur.soutien","stage":1,"nativeRecallKey":"[\"majeur.soutien\",0,\"2♠\",[\"Partenaire : 1♠\"]]","context":"Votre partenaire ouvre de 1♠ et les adversaires passent. Quelle est votre réponse selon le SEF ?","explain":"Trois ♠ face aux cinq promis, 6 HLD → 2♠, minimum du soutien simple (6–10 HLD).","theme":"majeur","h":6,"shape":[3,4,3,3],"hand":[["V","9","3"],["D","8","4","2"],["R","7","5"],["10","8","4"]],"auction":["Partenaire : 1♠"],"answer":"2♠","choices":["1SA","2♠","3♠","Passe"]},"SEF-C2-002":{"id":"SEF-C2-002","concept":"multilandy.intervention","stage":0,"nativeRecallKey":"[\"multilandy.intervention\",0,\"2♠\",[\"Adversaire : 1SA\"]]","context":"L'adversaire ouvre de 1SA (15–17 H). Vous jouez le Multi-Landy retenu dans le parcours QPJB. Personne n'est vulnérable. Quelle est votre enchère ?","explain":"12 H, cinq ♠ et quatre ♦ → 2♠ Multi-Landy, bicolore ♠–mineure ; 2♦ décrirait une majeure sixième seule.","theme":"multilandy","h":12,"shape":[5,2,4,2],"hand":[["A","V","10","9","6"],["7","4"],["R","D","8","5"],["D","9"]],"auction":["Adversaire : 1SA (15-17 H)"],"answer":"2♠","choices":["2♣","2♦","2♠","3♦"]},"SEF-C2-007":{"id":"SEF-C2-007","concept":"michaels.intervention","stage":0,"nativeRecallKey":"[\"michaels.intervention\",0,\"2♦\",[\"Adversaire : 1♦\"]]","context":"L'adversaire ouvre de 1♦. Vous jouez les Michaels précisés ; vulnérabilité favorable. Quelle est votre intervention ?","explain":"Deux majeures cinquièmes → 2♦, cue-bid Michaël précisé sur 1♦, montrant les deux majeures.","theme":"michaels","h":11,"shape":[5,5,2,1],"hand":[["R","V","10","9","5"],["D","V","10","9","7"],["A","4"],["6"]],"auction":["Adversaire : 1♦"],"answer":"2♦","choices":["2♥","2♦","2SA","Contre"]},"SEF-EDITORIAL-S1-V15-20H":{"id":"SEF-EDITORIAL-S1-V15-20H","concept":"ouv.sa2","stage":0,"nativeRecallKey":"[\"ouv.sa2\",0,\"2SA\",[]]","context":"Vous êtes donneur en première position. Personne n’a encore enchéri. Quelle est votre décision ?","explain":"20 H réguliers, sans majeure cinquième → 2SA (20–21 H).","theme":"ouv","h":20,"shape":[3,3,4,3],"hand":[["A","D","4"],["R","7","3"],["A","D","9","5"],["A","V","6"]],"auction":[],"answer":"2SA","choices":["1♦","1♥","1SA","2SA"]},"SEF-EDITORIAL-S1-V5-07":{"id":"SEF-EDITORIAL-S1-V5-07","concept":"ouv.passe","stage":0,"nativeRecallKey":"[\"ouv.passe\",0,\"Passe\",[]]|frontiere","context":"Vous êtes donneur en première position. Personne n’a encore enchéri. Quelle est votre décision ?","explain":"11 H réguliers, sans point L → Passe (seuil : 12 H ou 13 HL).","theme":"ouv","h":11,"shape":[4,4,3,2],"hand":[["R","V","8","4"],["D","9","7","3"],["A","8","5"],["V","6"]],"auction":[],"answer":"Passe","choices":["Passe","1♣","1♦","1SA"]},"SEF-EDITORIAL-S2-V2-08":{"id":"SEF-EDITORIAL-S2-V2-08","concept":"mineur.soutien","stage":0,"nativeRecallKey":"[\"mineur.soutien\",0,\"2♦\",[\"Partenaire : 1♦\",\"Adversaire : Passe\"]]","context":"Le partenaire ouvre de 1♦, les adversaires passent. Quelle réponse ?","explain":"8 H, cinq ♦ et singleton ♥ → 2♦ plutôt que 1SA : soutien de la mineure dans une main irrégulière.","theme":"mineur","h":8,"shape":[3,1,5,4],"hand":[["A","8","4"],["R"],["V","10","7","6","3"],["10","8","6","3"]],"auction":["Partenaire : 1♦","Adversaire : Passe"],"answer":"2♦","choices":["2♦","1SA","1♠","Passe"]},"SEF-L01-D-04":{"id":"SEF-L01-D-04","concept":"rubensohl.suite","stage":3,"nativeRecallKey":"[\"rubensohl.suite\",3,\"3SA\",[\"Partenaire : 1SA\",\"Adversaire : 2♠\",\"Vous : 3♦\",\"Partenaire : 3♥\"]]","context":"Vous jouez le Rubensohl. Quelle manche proposez-vous ?","explain":"11 H, cinq ♥ et arrêt ♠ → 3SA après rectification obligatoire du Texas faible ou fort ; l’ouvreur pourra corriger à 4♥ avec le fit.","theme":"rubensohl","h":11,"shape":[3,5,3,2],"hand":[["A","R","7"],["D","10","9","6","5"],["D","8","4"],["9","8"]],"auction":["Partenaire : 1SA (15–17 H)","Adversaire : 2♠ (naturel)","Vous : 3♦ (Texas Cœur)","Partenaire : 3♥ (rectification du Texas)"],"answer":"3SA","choices":["Passe","3SA","4♥","4SA"]},"SEF-L17-009":{"id":"SEF-L17-009","concept":"forcing.troisieme.suite","stage":2,"nativeRecallKey":"[\"forcing.troisieme.suite\",2,\"4♠\",[\"Partenaire : 1♣\",\"Vous : 1♠\",\"Partenaire : 2♣\",\"Vous : 2♦\",\"Partenaire : 2♠\"]]","context":"Les adversaires passent. Quelle est votre enchère avec la main affichée ?","explain":"14 H, cinq Piques face aux trois révélés par la troisième couleur forcing → 4♠ : fit huitième et force de manche.","theme":"second","h":14,"shape":[5,3,3,2],"hand":[["A","D","10","9","5"],["R","V","6"],["A","8","4"],["7","3"]],"auction":["Partenaire : 1♣","Vous : 1♠","Partenaire : 2♣","Vous : 2♦ (troisième couleur forcing)","Partenaire : 2♠ (trois cartes à Pique)"],"answer":"4♠","choices":["2SA","3♣","3♠","4♠"]},"SEF-L25-003":{"id":"SEF-L25-003","concept":"sa1.stayman.contre","stage":3,"nativeRecallKey":"[\"sa1.stayman.contre\",3,\"2♥\",[\"Vous : 1SA\",\"Adversaire : Passe\",\"Partenaire : 2♣\",\"Adversaire : Contre\"]]","context":"Après votre 1SA, le Stayman du partenaire est contré pour l'entame Trèfle. Quelle est votre enchère selon le traitement QPJB ?","explain":"Quatre ♥ et l’As de ♣ → 2♥ sur Stayman contré pour recevoir l’entame ♣. Sans arrêt ♣, Passe (accord QPJB).","theme":"stayman","h":17,"shape":[3,4,3,3],"hand":[["R","V","6"],["A","10","9","4"],["R","D","8"],["A","8","3"]],"auction":["Vous : 1SA (15–17 H)","Adversaire : Passe","Partenaire : 2♣ (Stayman)","Adversaire : Contre (d'entame, indiquant des Trèfles)"],"answer":"2♥","choices":["Passe","Surcontre","2♦","2♥"]},"SEF-L27-002":{"id":"SEF-L27-002","concept":"intervenir.base","stage":3,"nativeRecallKey":"[\"intervenir.base\",3,\"1♠\",[\"Adversaire : 1♥\"]]","context":"L’adversaire de droite ouvre de 1♥. Quelle intervention choisissez-vous ?","explain":"18 HL et cinq beaux ♠ → 1♠ naturel, possible jusqu’à 18 HL (SEF 2024). Contre toute distribution dès 19 HL ; 2♠ à saut ne montre pas cette force.","theme":"intervenir","h":17,"shape":[5,1,4,3],"hand":[["A","R","D","10","9"],["3"],["A","R","7","5"],["V","6","5"]],"auction":["Adversaire : 1♥ (ouverture naturelle)"],"answer":"1♠","choices":["Passe","Contre","1♠","2♠"]},"SEF-L32-004":{"id":"SEF-L32-004","concept":"chelem.quantitatif.suite","stage":2,"nativeRecallKey":"[\"chelem.quantitatif.suite\",2,\"6SA\",[\"Vous : 1SA\",\"Partenaire : 4SA\"]]","context":"Les adversaires passent. Quelle est votre enchère avec la main affichée ?","explain":"17 H réguliers, maximum de 1SA → 6SA sur 4SA quantitatif, sans atout fixé ni Blackwood.","theme":"chelem","h":17,"shape":[4,3,3,3],"hand":[["A","R","7","4"],["D","10","8"],["R","V","9"],["A","8","2"]],"auction":["Vous : 1SA (ouverture, 15–17 H)","Adversaire : Passe","Partenaire : 4SA (quantitatif, sans fit agréé)","Adversaire : Passe"],"answer":"6SA","choices":["Passe","5SA","6♠","6SA"]},"SEF-L37-004":{"id":"SEF-L37-004","concept":"sa1.texas_mineur.reponse","stage":1,"nativeRecallKey":"[\"sa1.texas_mineur.reponse\",1,\"3♦\",[\"Vous : 1SA\",\"Adversaire : Passe\",\"Partenaire : 3♣\",\"Adversaire : Passe\"]]","context":"Après votre ouverture de 1SA et le Texas Carreau du partenaire, quelle est votre redemande ?","explain":"Deux ♦ seulement → 3♦, rectification obligatoire du Texas ♦, sans modulation contrairement au Texas ♣.","theme":"sa","h":15,"shape":[3,4,2,4],"hand":[["R","D","6"],["A","V","9","5"],["9","8"],["A","V","7","4"]],"auction":["Vous : 1SA (ouverture de 15–17 H)","Adversaire : Passe","Partenaire : 3♣ (Texas pour les Carreaux)","Adversaire : Passe"],"answer":"3♦","choices":["Passe","3♦","3SA","4♦"]},"SEF-N011-2":{"id":"SEF-N011-2","concept":"ouv.mineure","stage":0,"nativeRecallKey":"[\"ouv.mineure\",0,\"1♣\",[]]|[\"moyen\",false,false,-1,false]","context":"Vous êtes donneur en première position. Personne n'a encore enchéri. Quelle est votre décision ?","explain":"14 H sans majeure cinquième → 1♣, meilleure mineure (quatre ♣ contre trois ♦).","theme":"ouv","h":14,"shape":[2,4,3,4],"hand":[["8","3"],["A","8","7","2"],["A","D","4"],["A","8","4","2"]],"auction":[],"answer":"1♣","choices":["1SA","1♣","1♥","Passe"]},"SEF-N012-1":{"id":"SEF-N012-1","concept":"ouv.mineure","stage":0,"nativeRecallKey":"[\"ouv.mineure\",0,\"1♣\",[]]|[\"moyen\",false,false,-1,false]","context":"Vous êtes donneur en première position. Personne n'a encore enchéri. Quelle est votre décision ?","explain":"14 H réguliers sans majeure cinquième → 1♣, meilleure mineure (trois ♣ contre deux ♦).","theme":"ouv","h":14,"shape":[4,4,2,3],"hand":[["A","V","8","2"],["A","10","9","3"],["10","2"],["A","V","3"]],"auction":[],"answer":"1♣","choices":["1♦","1♣","1SA","1♥"]},"SEF-N017-2":{"id":"SEF-N017-2","concept":"ouv.sa1","stage":0,"nativeRecallKey":"[\"ouv.sa1\",0,\"1SA\",[]]","context":"Vous êtes donneur en première position. Personne n'a encore enchéri. Quelle est votre décision ?","explain":"15 H réguliers → 1SA (15–17 H).","theme":"ouv","h":15,"shape":[3,3,4,3],"hand":[["A","R","2"],["10","9","6"],["D","8","7","5"],["A","D","5"]],"auction":[],"answer":"1SA","choices":["1♦","1♣","1SA","2SA"]},"SEF-N018-3":{"id":"SEF-N018-3","concept":"ouv.sa1","stage":0,"nativeRecallKey":"[\"ouv.sa1\",0,\"1SA\",[]]","context":"Vous êtes donneur en première position. Personne n'a encore enchéri. Quelle est votre décision ?","explain":"17 H réguliers, deux majeures quatrièmes → 1SA (15–17 H).","theme":"ouv","h":17,"shape":[4,4,3,2],"hand":[["A","V","8","7"],["A","R","10","8"],["A","V","7"],["3","2"]],"auction":[],"answer":"1SA","choices":["1SA","1♥","1♦","2SA"]},"SEF-N019-1":{"id":"SEF-N019-1","concept":"ouv.sa1","stage":0,"nativeRecallKey":"[\"ouv.sa1\",0,\"1SA\",[]]","context":"Vous êtes donneur en première position. Personne n'a encore enchéri. Quelle est votre décision ?","explain":"17 H réguliers, cinq Carreaux → 1SA (15–17 H), malgré la mineure cinquième.","theme":"ouv","h":17,"shape":[2,3,5,3],"hand":[["A","D"],["R","8","6"],["R","V","8","5","2"],["R","V","5"]],"auction":[],"answer":"1SA","choices":["1♦","2SA","1SA","Passe"]},"SEF-N023-1":{"id":"SEF-N023-1","concept":"ouv.passe","stage":0,"nativeRecallKey":"[\"ouv.passe\",0,\"Passe\",[]]|faible","context":"Vous êtes donneur en première position. Personne n'a encore enchéri. Quelle est votre décision ?","explain":"6 H, cinq Cœurs (7 HL) → Passe, sous le seuil d’ouverture au palier de un.","theme":"ouv","h":6,"shape":[2,5,4,2],"hand":[["10","9"],["R","D","V","6","4"],["9","5","4","2"],["5","4"]],"auction":[],"answer":"Passe","choices":["1♦","Passe","2♥","1♥"]},"SEF-N025-1":{"id":"SEF-N025-1","concept":"mineur.base","stage":0,"nativeRecallKey":"[\"mineur.base\",0,\"1♠\",[\"Partenaire : 1♣\"]]","context":"Votre partenaire ouvre de 1♣ et les adversaires passent. Quelle est votre réponse selon le SEF ?","explain":"8 H, quatre ♠ → 1♠ naturel, recherche du fit majeur, forcing un tour pour un répondant non passé.","theme":"mineur","h":8,"shape":[4,3,3,3],"hand":[["D","7","6","5"],["10","4","2"],["9","8","4"],["A","D","8"]],"auction":["Partenaire : 1♣"],"answer":"1♠","choices":["Passe","1♠","1SA","2♣"]},"SEF-N041-2":{"id":"SEF-N041-2","concept":"mineur.base","stage":0,"nativeRecallKey":"[\"mineur.base\",0,\"1SA\",[\"Partenaire : 1♦\"]]","context":"Votre partenaire ouvre de 1♦ et les adversaires passent. Quelle est votre réponse selon le SEF ?","explain":"10 H, cinq ♣ (11 HL), sans majeure quatrième → 1SA limité ; 2♣ exige 11 H ou 12 HL.","theme":"mineur","h":10,"shape":[3,3,2,5],"hand":[["A","8","2"],["D","V","10"],["D","V"],["9","8","5","4","3"]],"auction":["Partenaire : 1♦"],"answer":"1SA","choices":["1SA","2♦","Passe","2♣"]},"SEF-N046-3":{"id":"SEF-N046-3","concept":"mineur.base","stage":0,"nativeRecallKey":"[\"mineur.base\",0,\"1♦\",[\"Partenaire : 1♣\"]]","context":"Votre partenaire ouvre de 1♣ et les adversaires passent. Quelle est votre réponse selon le SEF ?","explain":"9 H, cinq ♦ (10 HL), sans majeure quatrième → 1♦ naturel, forcing un tour pour un répondant non passé.","theme":"mineur","h":9,"shape":[2,3,5,3],"hand":[["R","2"],["D","V","10"],["D","8","7","6","4"],["V","6","4"]],"auction":["Partenaire : 1♣"],"answer":"1♦","choices":["Passe","2♣","1♦","1SA"]},"SEF-N048-1":{"id":"SEF-N048-1","concept":"majeur.soutien","stage":1,"nativeRecallKey":"[\"majeur.soutien\",0,\"2♥\",[\"Partenaire : 1♥\"]]","context":"Votre partenaire ouvre de 1♥ et les adversaires passent. Quelle est votre réponse ?","explain":"8 H et trois ♥ (8 HLD) → 2♥, soutien simple (trois atouts au moins, 6–10 HLD).","theme":"majeur","h":8,"shape":[3,3,4,3],"hand":[["V","5","3"],["D","8","7"],["D","V","9","4"],["D","9","8"]],"auction":["Partenaire : 1♥"],"answer":"2♥","choices":["2SA","2♥","1SA","Passe"]},"SEF-N048-3":{"id":"SEF-N048-3","concept":"majeur.soutien","stage":1,"nativeRecallKey":"[\"majeur.soutien\",0,\"2♥\",[\"Partenaire : 1♥\"]]","context":"Votre partenaire ouvre de 1♥ et les adversaires passent. Quelle est votre réponse ?","explain":"Trois ♥ face aux cinq promis, 6 HLD → 2♥, minimum du soutien simple (6–10 HLD).","theme":"majeur","h":6,"shape":[3,3,4,3],"hand":[["D","8","2"],["7","5","3"],["A","7","5","4"],["10","9","8"]],"auction":["Partenaire : 1♥"],"answer":"2♥","choices":["3♥","2♥","1SA","Passe"]},"SEF-N049-3":{"id":"SEF-N049-3","concept":"majeur.soutien","stage":0,"nativeRecallKey":"[\"majeur.soutien\",0,\"2♥\",[\"Partenaire : 1♥\"]]","context":"Votre partenaire ouvre de 1♥ et les adversaires passent. Quelle est votre réponse ?","explain":"7 H, quatre ♥ (+2 D) et doubleton ♠ (+1 D) = 10 HLD → 2♥, maximum du soutien simple (6–10 HLD).","theme":"majeur","h":7,"shape":[2,4,4,3],"hand":[["7","2"],["R","10","9","5"],["D","10","9","8"],["D","9","5"]],"auction":["Partenaire : 1♥"],"answer":"2♥","choices":["Passe","1SA","3♥","2♥"]},"SEF-N050-2":{"id":"SEF-N050-2","concept":"majeur.soutien","stage":0,"nativeRecallKey":"[\"majeur.soutien\",0,\"2♥\",[\"Partenaire : 1♥\"]]","context":"Votre partenaire ouvre de 1♥ et les adversaires passent. Quelle est votre réponse ?","explain":"6 H et quatre ♥, main 3–4–3–3 : 8 HLD (+2 D pour le neuvième atout) → 2♥, soutien simple.","theme":"majeur","h":6,"shape":[3,4,3,3],"hand":[["A","10","7"],["D","9","7","3"],["10","4","2"],["9","7","6"]],"auction":["Partenaire : 1♥"],"answer":"2♥","choices":["1SA","2SA","2♥","Passe"]},"SEF-N053-1":{"id":"SEF-N053-1","concept":"majeur.soutien","stage":1,"nativeRecallKey":"[\"majeur.soutien\",0,\"2♠\",[\"Partenaire : 1♠\"]]","context":"Votre partenaire ouvre de 1♠ et les adversaires passent. Quelle est votre réponse ?","explain":"Trois ♠ face aux cinq promis, 7 HLD → 2♠, soutien simple (6–10 HLD).","theme":"majeur","h":7,"shape":[3,3,4,3],"hand":[["9","7","4"],["D","6","5"],["R","9","7","5"],["D","7","4"]],"auction":["Partenaire : 1♠"],"answer":"2♠","choices":["2♠","Passe","1SA","2SA"]},"SEF-N055-1":{"id":"SEF-N055-1","concept":"majeur.soutien","stage":0,"nativeRecallKey":"[\"majeur.soutien\",0,\"2♠\",[\"Partenaire : 1♠\"]]","context":"Votre partenaire ouvre de 1♠ et les adversaires passent. Quelle est votre réponse selon le SEF ?","explain":"8 H et quatre ♠ (+2 D pour le neuvième atout) = 10 HLD → 2♠, maximum du soutien simple ; 3♠ invite dès 11 HLD.","theme":"majeur","h":8,"shape":[4,3,3,3],"hand":[["V","10","5","4"],["10","9","8"],["A","D","5"],["V","9","4"]],"auction":["Partenaire : 1♠"],"answer":"2♠","choices":["3♠","Passe","1SA","2♠"]},"SEF-N056-1":{"id":"SEF-N056-1","concept":"fit.2sa","stage":1,"nativeRecallKey":"[\"fit.2sa\",1,\"2SA\",[\"Partenaire : 1♠\"]]","context":"Votre partenaire ouvre de 1♠ en première position et les adversaires passent. Vous n’avez pas encore parlé. Quelle est votre réponse selon le SEF ?","explain":"11 H réguliers et trois ♠ (11 HLD) → 2SA fitté, proposition de manche avec trois atouts (11–12 HLD).","theme":"majeur","h":11,"shape":[3,3,4,3],"hand":[["V","6","2"],["8","6","4"],["R","D","9","8"],["R","D","7"]],"auction":["Partenaire : 1♠"],"answer":"2SA","choices":["Passe","1SA","2♠","2SA"]},"SEF-N057-2":{"id":"SEF-N057-2","concept":"majeur.soutien","stage":0,"nativeRecallKey":"[\"majeur.soutien\",0,\"Passe\",[\"Partenaire : 1♠\"]]","context":"Votre partenaire ouvre de 1♠ et les adversaires passent. Quelle est votre réponse selon le SEF ?","explain":"2 H réguliers et trois ♠ → Passe : seuil de 6 HLD non atteint malgré le fit.","theme":"majeur","h":2,"shape":[3,3,4,3],"hand":[["V","7","3"],["9","7","6"],["V","9","5","3"],["8","7","2"]],"auction":["Partenaire : 1♠"],"answer":"Passe","choices":["2♠","3♠","2SA","Passe"]},"SEF-N068-1":{"id":"SEF-N068-1","concept":"majeur.base","stage":0,"nativeRecallKey":"[\"majeur.base\",0,\"Passe\",[\"Partenaire : 1♥\"]]","context":"Votre partenaire ouvre de 1♥ et les adversaires passent. Quelle est votre réponse selon le SEF ?","explain":"2 H : force insuffisante pour répondre à 1♥.","theme":"majeur","h":2,"shape":[3,2,4,4],"hand":[["10","5","4"],["V","10"],["V","9","4","3"],["9","8","6","4"]],"auction":["Partenaire : 1♥"],"answer":"Passe","choices":["2♣","1SA","1♠","Passe"]},"SEF-N069-1":{"id":"SEF-N069-1","concept":"majeur.base","stage":0,"nativeRecallKey":"[\"majeur.base\",0,\"Passe\",[\"Partenaire : 1♥\"]]","context":"Votre partenaire ouvre de 1♥ et les adversaires passent. Quelle est votre réponse selon le SEF ?","explain":"2 H et quatre ♠ → Passe : force insuffisante pour répondre à 1♥, malgré la majeure quatrième.","theme":"majeur","h":2,"shape":[4,2,3,4],"hand":[["V","9","5","4"],["V","3"],["8","5","2"],["10","9","5","2"]],"auction":["Partenaire : 1♥"],"answer":"Passe","choices":["1SA","2♣","Passe","1♠"]},"SEF-N084-1":{"id":"SEF-N084-1","concept":"sa1.texas","stage":0,"nativeRecallKey":"[\"sa1.texas\",0,\"2♦\",[\"Partenaire : 1SA\"]]","context":"Votre partenaire ouvre de 1SA (15–17 H) et les adversaires passent. Quelle est votre réponse selon le SEF ?","explain":"11 H et cinq ♥ → 2♦ Texas ♥, puis 3SA sur 2♥ ; l’ouvreur choisit 4♥ avec au moins trois atouts.","theme":"sa","h":11,"shape":[2,5,3,3],"hand":[["V","9"],["V","10","4","3","2"],["A","D","9"],["R","10","5"]],"auction":["Partenaire : 1SA"],"answer":"2♦","choices":["Passe","2♦","2♠","2♣"]},"SEF-N090-1":{"id":"SEF-N090-1","concept":"sa1.seuil","stage":0,"nativeRecallKey":"[\"sa1.seuil\",0,\"2SA\",[\"Partenaire : 1SA\"]]|[9,false]","context":"Votre partenaire ouvre de 1SA (15–17 H) et les adversaires passent. Quelle est votre réponse selon le SEF ?","explain":"9 H face à 15–17 H (24–26 H cumulés), sans majeure quatrième ni cinquième → 2SA, invitation ; l’ouvreur juge son jeu.","theme":"sa","h":9,"shape":[3,3,3,4],"hand":[["5","4","2"],["A","D","4"],["8","6","3"],["R","10","6","5"]],"auction":["Partenaire : 1SA"],"answer":"2SA","choices":["3SA","2SA","Passe","2♣"]},"SEF-N101-3":{"id":"SEF-N101-3","concept":"sa2.stayman","stage":0,"nativeRecallKey":"[\"sa2.stayman\",0,\"3♣\",[\"Partenaire : 2SA\"]]","context":"Votre partenaire ouvre de 2SA (20–21 H) et les adversaires passent. Quelle est votre réponse selon le SEF ?","explain":"7 H et quatre ♠ face à 20–21 H → 3♣ Stayman, recherche du fit 4–4 avant le choix de la manche.","theme":"sa","h":7,"shape":[4,3,3,3],"hand":[["R","10","9","7"],["10","9","7"],["R","V","10"],["10","7","3"]],"auction":["Partenaire : 2SA"],"answer":"3♣","choices":["3SA","3♦","3♣","3♥"]},"SEF-N104-1":{"id":"SEF-N104-1","concept":"sa2.texas","stage":0,"nativeRecallKey":"[\"sa2.texas\",0,\"3♦\",[\"Partenaire : 2SA\"]]","context":"Votre partenaire ouvre de 2SA (20–21 H) et les adversaires passent. Quelle est votre réponse selon le SEF ?","explain":"5 H, cinq Cœurs face à 20–21 H → 3♦ Texas Cœur. En SEF 2024, 3♥ garantit au moins trois atouts ; 3SA nie ce soutien.","theme":"sa","h":5,"shape":[3,5,3,2],"hand":[["9","3","2"],["R","10","9","6","3"],["D","8","2"],["7","5"]],"auction":["Partenaire : 2SA"],"answer":"3♦","choices":["3♣","3♥","3♦","3SA"]},"SEF-N106-1":{"id":"SEF-N106-1","concept":"red.base","stage":0,"nativeRecallKey":"[\"red.base\",0,\"2♥\",[\"Vous : 1♣\",\"Partenaire : 1♥\"]]","context":"Vous avez ouvert et votre partenaire a répondu au palier de 1. Quelle est votre redemande ?","explain":"Fit Cœur 4–4, 12 HLD → 2♥, soutien simple (12–16 HLD), prioritaire sur 1SA (12–14 H).","theme":"red","h":12,"shape":[3,4,3,3],"hand":[["R","D","2"],["R","V","9","6"],["10","6","4"],["D","V","3"]],"auction":["Vous : 1♣","Partenaire : 1♥"],"answer":"2♥","choices":["1SA","2♥","2♣","1♠"]},"SEF-PN26-M1-004":{"id":"SEF-PN26-M1-004","concept":"ouv.mineure","stage":0,"nativeRecallKey":"[\"ouv.mineure\",0,\"1♦\",[]]|[\"moyen\",false,false,0,false]","context":"Vous êtes donneur. Personne n’a encore enchéri. Quelle est votre décision ?","explain":"14 H, sans majeure cinquième, mineures 4–4 → 1♦, même avec de meilleurs Trèfles.","theme":"ouv","h":14,"shape":[3,2,4,4],"hand":[["A","8","4"],["R","6"],["V","9","7","3"],["A","D","10","5"]],"auction":[],"answer":"1♦","choices":["1♣","1SA","1♦","Passe"]},"SEF-PN26-M1-005":{"id":"SEF-PN26-M1-005","concept":"majeur.soutien","stage":0,"nativeRecallKey":"[\"majeur.soutien\",0,\"2♥\",[\"Partenaire : 1♥\"]]","context":"Votre partenaire ouvre de 1♥ en première position et les adversaires passent. Quelle est votre réponse ?","explain":"7 H, trois ♥ et quatre ♠ → 2♥ : le soutien simple du fit ♥ connu prime sur la recherche d’un fit ♠.","theme":"majeur","h":7,"shape":[4,3,3,3],"hand":[["D","9","7","4"],["R","8","5"],["D","7","3"],["9","6","2"]],"auction":["Partenaire : 1♥"],"answer":"2♥","choices":["1♠","2♥","1SA","Passe"]},"SEF-PN26-M1-006":{"id":"SEF-PN26-M1-006","concept":"majeur.base","stage":0,"nativeRecallKey":"[\"majeur.base\",0,\"1♠\",[\"Partenaire : 1♥\"]]","context":"Votre partenaire ouvre de 1♥ en première position et les adversaires passent. Quelle est votre réponse ?","explain":"7 H, deux ♥ et quatre ♠ → 1♠ naturel, forcing un tour pour un répondant non passé, faute de fit ♥ garanti.","theme":"majeur","h":7,"shape":[4,2,4,3],"hand":[["D","9","7","4"],["R","8"],["D","7","3","2"],["9","6","2"]],"auction":["Partenaire : 1♥"],"answer":"1♠","choices":["2♥","1SA","Passe","1♠"]},"SEF-PN26-M1-011":{"id":"SEF-PN26-M1-011","concept":"sa1.texas_mineur","stage":0,"nativeRecallKey":"[\"sa1.texas_mineur\",0,\"3♣\",[\"Partenaire : 1SA\",\"Adversaire : Passe\"]]","context":"Votre partenaire ouvre de 1SA (15–17 H), sans intervention. Quelle est votre première réponse ?","explain":"3 H et sept ♦ → 3♣ Texas ♦, puis Passe sur 3♦, sans ambition de manche.","theme":"sa","h":3,"shape":[2,2,7,2],"hand":[["9","4"],["8","6"],["D","V","10","9","7","5","3"],["8","2"]],"auction":["Partenaire : 1SA (15–17 H)","Adversaire : Passe"],"answer":"3♣","choices":["Passe","2♠","3♣","2♦"]},"SEF-PN26-M1-021":{"id":"SEF-PN26-M1-021","concept":"majeur.soutien","stage":0,"nativeRecallKey":"[\"majeur.soutien\",0,\"Passe\",[\"Partenaire : 1♥\"]]","context":"Votre partenaire ouvre de 1♥ en première position et les adversaires passent. Quelle est votre réponse ?","explain":"Trois ♥ et 5 HLD → Passe, à un point du seuil de 6 HLD du soutien simple.","theme":"majeur","h":5,"shape":[3,3,4,3],"hand":[["R","8","4"],["D","9","5"],["9","7","3","2"],["8","6","4"]],"auction":["Partenaire : 1♥"],"answer":"Passe","choices":["2♥","1SA","Passe","3♥"]},"SEF-PN26-M1-022":{"id":"SEF-PN26-M1-022","concept":"fit.2sa","stage":0,"nativeRecallKey":"[\"fit.2sa\",0,\"2SA\",[\"Partenaire : 1♥\"]]","context":"Votre partenaire ouvre de 1♥ en première position et les adversaires passent. Quelle est votre réponse ?","explain":"12 HLD et exactement trois ♥ → 2SA fitté (11–12 HLD) : 3♥ exige quatre atouts et 2♥ sous-évalue la main.","theme":"majeur","h":12,"shape":[3,3,3,4],"hand":[["A","8","4"],["R","V","5"],["D","9","7"],["D","8","6","4"]],"auction":["Partenaire : 1♥"],"answer":"2SA","choices":["2♥","3♥","2SA","1SA"]},"SEF-PN26-M1-023":{"id":"SEF-PN26-M1-023","concept":"fit.2sa","stage":1,"nativeRecallKey":"[\"fit.2sa\",1,\"2SA\",[\"Partenaire : 1♥\"]]","context":"Votre partenaire ouvre de 1♥ en première position et les adversaires passent. Quelle est votre réponse ?","explain":"10 H, trois ♥ et doubleton ♠ (+1 D) = 11 HLD → 2SA fitté, au-dessus du maximum de 10 HLD du soutien simple.","theme":"majeur","h":10,"shape":[2,3,4,4],"hand":[["8","5"],["A","9","4"],["R","8","6","3"],["D","V","7","2"]],"auction":["Partenaire : 1♥"],"answer":"2SA","choices":["3♥","2SA","2♥","1SA"]},"SEF-PN26-M1-034":{"id":"SEF-PN26-M1-034","concept":"sa2.stayman","stage":0,"nativeRecallKey":"[\"sa2.stayman\",0,\"3♣\",[\"Partenaire : 2SA\"]]","context":"Votre partenaire ouvre de 2SA (20–21 H) et les adversaires passent. Quelle est votre réponse ?","explain":"5 H face à 20–21 H, quatre ♠, force de manche → 3♣ Stayman pour le fit 4–4 ; le Texas exige cinq ♠.","theme":"sa","h":5,"shape":[4,3,2,4],"hand":[["R","8","6","4"],["D","7","3"],["9","5"],["8","7","4","2"]],"auction":["Partenaire : 2SA"],"answer":"3♣","choices":["3SA","3♥","Passe","3♣"]},"SEF-PN26-M1-036":{"id":"SEF-PN26-M1-036","concept":"chelem.cles","stage":0,"nativeRecallKey":"[\"chelem.cles\",0,\"5♦\",[\"Partenaire : 4SA\"]]","context":"Atout Cœur agréé. Votre partenaire interroge à 4SA, Blackwood cinq clés, réponses 30–41. Quelle est votre réponse ?","explain":"Atout Cœur : trois As (♠, ♦, ♣) et ♥R, soit quatre clés → 5♦ en 30–41 (1 ou 4). Seuls les quatre As et le Roi d’atout comptent.","theme":"chelem","h":16,"shape":[3,4,3,3],"hand":[["A","8","3"],["R","V","9","4"],["A","7","2"],["A","8","5"]],"auction":["Partenaire : 4SA (Blackwood 5 clés)"],"answer":"5♦","choices":["5♣","5♥","5♠","5♦"]},"SEF-Q26-M1-002":{"id":"SEF-Q26-M1-002","concept":"ouv.passe","stage":0,"nativeRecallKey":"[\"ouv.passe\",0,\"Passe\",[]]|frontiere","context":"Vous êtes donneur en première position. Personne n'a encore enchéri. Quelle est votre décision ?","explain":"En première position, 11 H et cinq Piques (12 HL) : force insuffisante pour ouvrir au palier de un → Passe.","theme":"ouv","h":11,"shape":[5,3,3,2],"hand":[["D","9","7","6","4"],["R","8","2"],["A","V","3"],["V","5"]],"auction":[],"answer":"Passe","choices":["1♠","1SA","Passe","2♠"]},"SEF-Q26-M1-003":{"id":"SEF-Q26-M1-003","concept":"ouv.passe","stage":0,"nativeRecallKey":"[\"ouv.passe\",0,\"Passe\",[]]|frontiere","context":"Vous êtes donneur en première position. Personne n'a encore enchéri. Quelle est votre décision ?","explain":"11 H réguliers → Passe, sous le seuil de 12 H ou 13 HL.","theme":"ouv","h":11,"shape":[3,4,3,3],"hand":[["A","9","4"],["D","8","6","3"],["R","7","2"],["D","8","5"]],"auction":[],"answer":"Passe","choices":["1♣","1♥","Passe","1SA"]},"SEF-Q26-M1-004":{"id":"SEF-Q26-M1-004","concept":"ouv.position","stage":1,"nativeRecallKey":"[\"ouv.position\",1,\"Passe\",[\"Adversaire : Passe\"]]","context":"Deuxième position, tous vulnérables. Appliquez les seuils usuels d’ouverture.","explain":"En deuxième position, 11 H, cinq Cœurs (12 HL) → Passe (seuil : 12 H ou 13 HL). Après Passe du partenaire, les critères tactiques diffèrent.","theme":"ouv","h":11,"shape":[3,5,3,2],"hand":[["V","9","3"],["D","8","7","4","2"],["A","R","6"],["V","8"]],"auction":["Adversaire : Passe"],"answer":"Passe","choices":["1♥","2♥","1♦","Passe"]},"SEF-Q26-M1-010":{"id":"SEF-Q26-M1-010","concept":"mineur.soutien","stage":0,"nativeRecallKey":"[\"mineur.soutien\",0,\"2♦\",[\"Partenaire : 1♦\"]]","context":"Votre partenaire ouvre de 1♦ et les adversaires passent. Quelle est votre réponse ?","explain":"7 H, cinq ♦, singleton ♥ : 9 HLD sur fit minimal, sans recompter la longueur d’atout → 2♦, soutien simple (6–10 HLD), NF.","theme":"mineur","h":7,"shape":[3,1,5,4],"hand":[["R","8","4"],["6"],["A","9","7","5","3"],["10","8","4","2"]],"auction":["Partenaire : 1♦"],"answer":"2♦","choices":["2♦","1SA","3♦","Passe"]},"SEF-Q26-M2-006":{"id":"SEF-Q26-M2-006","concept":"sa1.texas_mineur","stage":0,"nativeRecallKey":"[\"sa1.texas_mineur\",0,\"3♣\",[\"Partenaire : 1SA\",\"Adversaire : Passe\"]]","context":"Votre partenaire ouvre 1SA. Vous avez une longue mineure et des valeurs de manche. Quelle première réponse décrit votre couleur avant de préciser votre courte ?","explain":"13 H, six beaux ♦ et singleton ♥ → 3♣ Texas ♦.","theme":"sa","h":13,"shape":[3,1,6,3],"hand":[["A","9","4"],["8"],["R","D","V","10","9","6"],["R","8","3"]],"auction":["Partenaire : 1SA (15–17 H)","Adversaire : Passe"],"answer":"3♣","choices":["2♣","2♠","3♣","3SA"]},"SEF-Q26-M2-014":{"id":"SEF-Q26-M2-014","concept":"sa.gambling","stage":3,"nativeRecallKey":"[\"sa.gambling\",3,\"Passe\",[\"Vous : 3SA\",\"Adversaire : Passe\",\"Partenaire : 4♣\",\"Adversaire : Passe\"]]","context":"Vous avez ouvert de 3SA gambling, montrant une mineure septième maîtresse. Votre partenaire annonce 4♣ passe ou corrige. Quelle est votre décision ?","explain":"Sept ♣ maîtres → Passe sur 4♣ passe ou corrige après 3SA Gambling ; avec une longue ♦ maîtresse, l’ouvreur dirait 4♦.","theme":"sa","h":10,"shape":[2,2,2,7],"hand":[["8","2"],["9","4"],["7","5"],["A","R","D","V","10","9","8"]],"auction":["Vous : 3SA (gambling)","Adversaire : Passe","Partenaire : 4♣ (passe ou corrige)","Adversaire : Passe"],"answer":"Passe","choices":["Passe","4♦","4♥","4SA"]},"SEF-Q26-M5-005":{"id":"SEF-Q26-M5-005","concept":"barrage.ouverture","stage":0,"nativeRecallKey":"[\"barrage.ouverture\",0,\"Passe\",[]]","context":"Vous êtes donneur en première position, non vulnérable contre vulnérables. Quelle décision prenez-vous ?","explain":"8 H, six beaux ♥, mais quatre ♠ → Passe : en première ou deuxième position, le deux faible SEF évite de masquer l'autre majeure quatrième.","theme":"barrage","h":8,"shape":[4,6,2,1],"hand":[["D","9","8","7"],["R","D","10","9","6","3"],["V","8"],["7"]],"auction":[],"answer":"Passe","choices":["Passe","1♥","2♥","3♥"]},"SEF-Q26-M6-009":{"id":"SEF-Q26-M6-009","concept":"chelem.splinter","stage":1,"nativeRecallKey":"[\"chelem.splinter\",1,\"4♦\",[\"Partenaire : 1♠\"]]","context":"Le partenaire ouvre de 1♠ et l'adversaire passe. Quelle réponse décrit le mieux votre main ?","explain":"11 H, quatre Piques et singleton Carreau (15 HLD) → 4♦ Splinter, fit Pique et courte Carreau.","theme":"chelem","h":11,"shape":[4,4,1,4],"hand":[["D","10","9","4"],["D","8","3","2"],["7"],["A","R","8","6"]],"auction":["Partenaire : 1♠"],"answer":"4♦","choices":["3♠","4♠","4♦","2SA"]},"SEF-Q400-A-010":{"id":"SEF-Q400-A-010","concept":"ouv.mineure","stage":0,"nativeRecallKey":"[\"ouv.mineure\",0,\"1♦\",[]]|[\"moyen\",false,false,0,false]","context":"Vous êtes donneur en première position. Personne n’a parlé. Quelle est votre ouverture selon le SEF ?","explain":"14 H, mineures 4–4 → 1♦ (meilleure mineure), malgré des Trèfles nettement plus solides.","theme":"ouv","h":14,"shape":[2,3,4,4],"hand":[["A","8"],["V","7","3"],["9","7","5","2"],["A","R","D","6"]],"auction":[],"answer":"1♦","choices":["1♦","Passe","1♣","1SA"]},"SEF-Q400-A-022":{"id":"SEF-Q400-A-022","concept":"ouv.majeure","stage":0,"nativeRecallKey":"[\"ouv.majeure\",0,\"1♥\",[]]|[\"minimum\",false,true,1,true]","context":"Vous êtes donneur en première position. Personne n’a parlé. Quelle est votre ouverture selon le SEF ?","explain":"12 H, ♥–♦ 5–5 → 1♥, couleur la plus chère à longueurs égales, puis les ♦.","theme":"ouv","h":12,"shape":[2,5,5,1],"hand":[["7","4"],["A","R","8","6","2"],["R","D","10","9","4"],["8"]],"auction":[],"answer":"1♥","choices":["1♦","Passe","1SA","1♥"]},"SEF-Q400-A-023":{"id":"SEF-Q400-A-023","concept":"ouv.position","stage":1,"nativeRecallKey":"[\"ouv.position\",1,\"Passe\",[\"Adversaire : Passe\"]]","context":"Deuxième position. Appliquez les seuils usuels d’ouverture, sans dérogation tactique.","explain":"En deuxième position, 11 H, cinq Piques (12 HL) → Passe selon le barème 12 H ou 13 HL. Une ouverture légère reste une décision de jugement.","theme":"ouv","h":11,"shape":[5,3,3,2],"hand":[["R","D","10","7","2"],["A","8","4"],["D","8","3"],["6","5"]],"auction":["Adversaire : Passe"],"answer":"Passe","choices":["1SA","1♠","Passe","2♠"]},"SEF-Q400-A-026":{"id":"SEF-Q400-A-026","concept":"mineur.base","stage":0,"nativeRecallKey":"[\"mineur.base\",0,\"1♥\",[\"Partenaire : 1♣\"]]","context":"Les adversaires passent et vous n’avez pas passé avant cette séquence. Quelle est votre enchère selon le SEF ?","explain":"7 H, quatre ♥ → 1♥ naturel, recherche prioritaire du fit majeur, forcing un tour pour un répondant non passé.","theme":"mineur","h":7,"shape":[3,4,3,3],"hand":[["A","8","3"],["D","9","7","4"],["V","6","5"],["8","4","2"]],"auction":["Partenaire : 1♣"],"answer":"1♥","choices":["1SA","Passe","1♥","2♣"]},"SEF-Q400-A-032":{"id":"SEF-Q400-A-032","concept":"mineur.base","stage":0,"nativeRecallKey":"[\"mineur.base\",0,\"1SA\",[\"Partenaire : 1♣\"]]","context":"Les adversaires passent et vous n’avez pas passé avant cette séquence. Quelle est votre enchère selon le SEF ?","explain":"7 H réguliers, sans majeure quatrième ni quatre ♦ → 1SA, plus descriptif qu’un soutien ♣.","theme":"mineur","h":7,"shape":[3,3,3,4],"hand":[["A","8","3"],["V","7","2"],["D","9","4"],["9","7","5","2"]],"auction":["Partenaire : 1♣"],"answer":"1SA","choices":["1SA","3♣","2♣","Passe"]},"SEF-Q400-A-035":{"id":"SEF-Q400-A-035","concept":"mineur.soutien","stage":0,"nativeRecallKey":"[\"mineur.soutien\",0,\"2♦\",[\"Partenaire : 1♦\"]]","context":"Les adversaires passent et vous n’avez pas passé avant cette séquence. Quelle est votre enchère selon le SEF ?","explain":"7 H, cinq ♦, singleton ♥ : 9 HLD sur fit minimal, sans recompter la longueur d’atout → 2♦, soutien simple (6–10 HLD), NF.","theme":"mineur","h":7,"shape":[3,1,5,4],"hand":[["D","8","3"],["7"],["R","V","8","5","2"],["V","9","6","4"]],"auction":["Partenaire : 1♦"],"answer":"2♦","choices":["2♣","2♦","1SA","3♦"]},"SEF-Q400-A-037":{"id":"SEF-Q400-A-037","concept":"majeur.soutien","stage":0,"nativeRecallKey":"[\"majeur.soutien\",0,\"2♥\",[\"Partenaire : 1♥\"]]","context":"Les adversaires passent et vous n’avez pas passé avant cette séquence. Quelle est votre enchère selon le SEF ?","explain":"9 HLD, trois ♥ et quatre ♠ → 2♥, soutien simple prioritaire sur la recherche d’un fit ♠.","theme":"majeur","h":9,"shape":[4,3,3,3],"hand":[["D","9","7","4"],["R","8","3"],["A","6","2"],["8","5","2"]],"auction":["Partenaire : 1♥"],"answer":"2♥","choices":["2♥","1SA","Passe","1♠"]},"SEF-Q400-A-044":{"id":"SEF-Q400-A-044","concept":"majeur.soutien","stage":0,"nativeRecallKey":"[\"majeur.soutien\",0,\"Passe\",[\"Partenaire : 1♠\"]]","context":"Les adversaires passent et vous n’avez pas passé avant cette séquence. Quelle est votre enchère selon le SEF ?","explain":"3 HLD et trois ♠ → Passe, faute des 6 HLD nécessaires au soutien simple.","theme":"majeur","h":3,"shape":[3,3,4,3],"hand":[["V","8","3"],["D","7","4"],["9","7","6","2"],["8","5","2"]],"auction":["Partenaire : 1♠"],"answer":"Passe","choices":["1SA","Passe","2♠","3♠"]},"SEF-Q400-A-045":{"id":"SEF-Q400-A-045","concept":"majeur.soutien","stage":0,"nativeRecallKey":"[\"majeur.soutien\",0,\"2♥\",[\"Partenaire : 1♥\"]]","context":"Les adversaires passent et vous n’avez pas passé avant cette séquence. Quelle est votre enchère selon le SEF ?","explain":"6 H, trois ♥ et doubleton ♠ (+1 D) = 7 HLD → 2♥, soutien simple.","theme":"majeur","h":6,"shape":[2,3,4,4],"hand":[["8","3"],["D","7","4"],["A","9","6","2"],["9","8","5","2"]],"auction":["Partenaire : 1♥"],"answer":"2♥","choices":["2♣","2♥","3♥","1SA"]},"SEF-Q400-A-046":{"id":"SEF-Q400-A-046","concept":"majeur.soutien","stage":0,"nativeRecallKey":"[\"majeur.soutien\",0,\"2♠\",[\"Partenaire : 1♠\"]]","context":"Les adversaires passent et vous n’avez pas passé avant cette séquence. Quelle est votre enchère selon le SEF ?","explain":"6 H, quatre ♠ (+2 D pour le neuvième atout) et doubleton ♣ (+1 D) = 9 HLD → 2♠, soutien simple.","theme":"majeur","h":6,"shape":[4,3,4,2],"hand":[["R","9","7","4"],["D","8","3"],["V","9","6","2"],["8","5"]],"auction":["Partenaire : 1♠"],"answer":"2♠","choices":["Passe","3♠","2♠","1SA"]},"SEF-Q400-A-064":{"id":"SEF-Q400-A-064","concept":"red.bicolore","stage":0,"nativeRecallKey":"[\"red.bicolore\",0,\"1♥\",[\"Vous : 1♣\",\"Partenaire : 1♦\"]]","context":"Les adversaires passent et vous n’avez pas passé avant cette séquence. Quelle est votre enchère selon le SEF ?","explain":"12 H, quatre Cœurs après 1♣–1♦ → 1♥, majeure quatrième prioritaire sur 1SA.","theme":"red","h":12,"shape":[3,4,3,3],"hand":[["D","8","3"],["A","R","9","4"],["V","6","2"],["D","8","5"]],"auction":["Vous : 1♣","Partenaire : 1♦"],"answer":"1♥","choices":["1♥","2SA","2♣","1SA"]},"SEF-Q400-A-067":{"id":"SEF-Q400-A-067","concept":"red.bicolore","stage":1,"nativeRecallKey":"[\"red.bicolore\",1,\"2♣\",[\"Vous : 1♥\",\"Partenaire : 1♠\"]]","context":"Les adversaires passent et vous n’avez pas passé avant cette séquence. Quelle est votre enchère selon le SEF ?","explain":"14 H, cinq Cœurs, quatre Trèfles, deux Piques → 2♣, seconde couleur économique ; 2♥ suggérerait six Cœurs.","theme":"red","h":14,"shape":[2,5,2,4],"hand":[["D","8"],["A","V","9","6","2"],["8","5"],["A","R","7","4"]],"auction":["Vous : 1♥","Partenaire : 1♠"],"answer":"2♣","choices":["2♣","2SA","1SA","2♥"]},"SEF-Q400-A-075":{"id":"SEF-Q400-A-075","concept":"second.base","stage":1,"nativeRecallKey":"[\"second.base\",1,\"2♥\",[\"Partenaire : 1♣\",\"Vous : 1♥\",\"Partenaire : 1SA\"]]","context":"Les adversaires passent et vous n’avez pas passé avant cette séquence. Quelle est votre enchère selon le SEF ?","explain":"6 H, cinq Cœurs face à 12–14 H → 2♥, partielle naturelle non forcing.","theme":"second","h":6,"shape":[2,5,3,3],"hand":[["8","3"],["R","V","9","7","4"],["D","6","2"],["9","8","5"]],"auction":["Partenaire : 1♣","Vous : 1♥","Partenaire : 1SA"],"answer":"2♥","choices":["Passe","2♥","2♣","2SA"]},"SEF-Q400-A-081":{"id":"SEF-Q400-A-081","concept":"apres_fit.base","stage":0,"nativeRecallKey":"[\"apres_fit.base\",0,\"Passe\",[\"Vous : 1♥\",\"Partenaire : 2♥\"]]","context":"Les adversaires passent et vous n’avez pas passé avant cette séquence. Quelle est votre enchère selon le SEF ?","explain":"12 H et cinq Cœurs, ouverture minimale face à 6–10 HLD → Passe sur 2♥.","theme":"apres_fit","h":12,"shape":[3,5,3,2],"hand":[["A","8","3"],["R","V","9","6","2"],["D","7","4"],["D","5"]],"auction":["Vous : 1♥","Partenaire : 2♥"],"answer":"Passe","choices":["Passe","3♥","4♥","2SA"]},"SEF-Q400-A-096":{"id":"SEF-Q400-A-096","concept":"fit.2sa","stage":1,"nativeRecallKey":"[\"fit.2sa\",1,\"2SA\",[\"Partenaire : 1♥\"]]","context":"Les adversaires passent et vous n’avez pas passé avant cette séquence. Quelle est votre enchère selon le SEF ?","explain":"11 HLD et exactement trois ♥ → 2SA fitté, invitant à la manche ; 3♥ promettrait quatre atouts.","theme":"majeur","h":11,"shape":[3,3,4,3],"hand":[["A","8","3"],["D","7","4"],["R","V","6","2"],["V","8","5"]],"auction":["Partenaire : 1♥"],"answer":"2SA","choices":["2♥","2SA","3♥","Passe"]},"SEF-Q400-A-097":{"id":"SEF-Q400-A-097","concept":"fit.2sa","stage":0,"nativeRecallKey":"[\"fit.2sa\",0,\"2SA\",[\"Partenaire : 1♥\"]]","context":"Les adversaires passent et vous n’avez pas passé avant cette séquence. Quelle est votre enchère selon le SEF ?","explain":"12 HLD et exactement trois ♥ → 2SA fitté, maximum de la zone invitante (11–12 HLD).","theme":"majeur","h":12,"shape":[3,3,3,4],"hand":[["R","8","3"],["A","V","7"],["D","6","2"],["D","9","5","4"]],"auction":["Partenaire : 1♥"],"answer":"2SA","choices":["3♥","2SA","1SA","2♥"]},"SEF-Q400-A-099":{"id":"SEF-Q400-A-099","concept":"fit.2sa.suite","stage":2,"nativeRecallKey":"[\"fit.2sa.suite\",2,\"3♥\",[\"Vous : 1♥\",\"Partenaire : 2SA\"]]","context":"Après votre ouverture de 1♥, le partenaire annonce 2SA fitté (trois atouts, 11–12 HLD). Si vous jugez votre ouverture minimale insuffisante pour accepter, quelle redemande exprime ce refus ?","explain":"12 H et main peu offensive → 3♥, refus du 2SA fitté ; 4♥ l’accepterait. Le choix dépend aussi des honneurs utiles, pas du seul total en H.","theme":"apres_fit","h":12,"shape":[3,5,3,2],"hand":[["R","8","3"],["A","V","9","6","2"],["D","7","4"],["D","5"]],"auction":["Vous : 1♥","Partenaire : 2SA (fitté, 3 atouts, 11–12 HLD)"],"answer":"3♥","choices":["3♣","3♥","3SA","4♥"]},"SEF-Q400-B-002":{"id":"SEF-Q400-B-002","concept":"ouv.sa1","stage":0,"nativeRecallKey":"[\"ouv.sa1\",0,\"1SA\",[]]","context":"Vous êtes donneur en première position. Quelle est votre ouverture ?","explain":"15 H en 5–3–3–2, cinq Carreaux sans majeure cinquième → 1SA (15–17 H).","theme":"ouv","h":15,"shape":[3,3,5,2],"hand":[["R","7","3"],["A","V","6"],["A","D","10","8","4"],["V","2"]],"auction":[],"answer":"1SA","choices":["1♦","1♥","2SA","1SA"]},"SEF-Q400-B-020":{"id":"SEF-Q400-B-020","concept":"sa1.stayman","stage":0,"nativeRecallKey":"[\"sa1.stayman\",0,\"2♣\",[\"Partenaire : 1SA\"]]|une-quatrieme","context":"Votre partenaire ouvre de 1SA (15–17 H), sans intervention. Quelle est votre réponse ?","explain":"10 H, quatre ♥, force de manche → 2♣ Stayman pour le fit 4–4 ; le Texas exige cinq ♥.","theme":"sa","h":10,"shape":[2,4,4,3],"hand":[["V","8"],["A","D","7","4"],["R","8","6","2"],["9","6","3"]],"auction":["Partenaire : 1SA"],"answer":"2♣","choices":["2♣","2♦","2SA","3SA"]},"SEF-Q400-B-047":{"id":"SEF-Q400-B-047","concept":"sa1.texas_mineur.reponse","stage":1,"nativeRecallKey":"[\"sa1.texas_mineur.reponse\",1,\"3♦\",[\"Vous : 1SA\",\"Adversaire : Passe\",\"Partenaire : 3♣\",\"Adversaire : Passe\"]]","context":"Les adversaires passent. Selon les traitements QPJB indiqués par la séquence, quelle est votre prochaine enchère ?","explain":"15 H et seulement deux ♦ → 3♦, rectification obligatoire du Texas ♦, sans modulation.","theme":"sa","h":15,"shape":[3,4,2,4],"hand":[["A","R","7"],["D","8","4","2"],["D","6"],["A","9","5","2"]],"auction":["Vous : 1SA","Adversaire : Passe","Partenaire : 3♣ (Texas ♦)","Adversaire : Passe"],"answer":"3♦","choices":["3♦","3♥","3♠","3SA"]},"SEF-Q400-B-048":{"id":"SEF-Q400-B-048","concept":"sa1.texas_mineur.reponse","stage":1,"nativeRecallKey":"[\"sa1.texas_mineur.reponse\",1,\"3♦\",[\"Vous : 1SA\",\"Adversaire : Passe\",\"Partenaire : 3♣\",\"Adversaire : Passe\"]]","context":"Les adversaires passent. Selon les traitements QPJB indiqués par la séquence, quelle est votre prochaine enchère ?","explain":"17 H et quatre beaux ♦ → 3♦, rectification du Texas ♦, sans modulation même avec un maximum.","theme":"sa","h":17,"shape":[3,3,4,3],"hand":[["A","D","8"],["R","7","4"],["A","R","V","9"],["8","6","2"]],"auction":["Vous : 1SA","Adversaire : Passe","Partenaire : 3♣ (Texas ♦)","Adversaire : Passe"],"answer":"3♦","choices":["3♦","3♥","3♠","3SA"]},"SEF-Q400-B-086":{"id":"SEF-Q400-B-086","concept":"drury.suite","stage":2,"nativeRecallKey":"[\"drury.suite\",2,\"2♥\",[\"Vous : Passe\",\"Adversaire : Passe\",\"Partenaire : 1♥\",\"Adversaire : Passe\",\"Vous : 2♣\",\"Adversaire : Passe\",\"Partenaire : 2♦\",\"Adversaire : Passe\"]]","context":"Les adversaires passent. Appliquez le traitement QPJB après Passe initial et ouverture majeure en troisième ou quatrième position. Quelle est votre enchère ?","explain":"Après Drury puis 2♦ d’attente, trois ♥ et quatre ♠ → 2♥, soutien prioritaire ; 3♥ montrerait quatre atouts dans cet accord.","theme":"drury","h":11,"shape":[4,3,4,2],"hand":[["A","9","8","3"],["R","V","7"],["D","9","6","2"],["V","5"]],"auction":["Vous : Passe","Adversaire : Passe","Partenaire : 1♥ (3e position)","Adversaire : Passe","Vous : 2♣ (Drury fitté)","Adversaire : Passe","Partenaire : 2♦ (attente)","Adversaire : Passe"],"answer":"2♥","choices":["2♥","3♥","4♥","3SA"]},"SEF-Q400-B-100":{"id":"SEF-Q400-B-100","concept":"drury.init","stage":0,"nativeRecallKey":"[\"drury.init\",0,\"2♣\",[\"Vous : Passe\",\"Adversaire : Passe\",\"Partenaire : 1♥\",\"Adversaire : Passe\"]]","context":"Les adversaires passent. Quelle est votre enchère selon le traitement QPJB ?","explain":"10 H, trois ♥, cinq ♦ et doubleton ♣ : environ 12 HLD (10 + 1 L + 1 D) → 2♣ Drury après Passe, pour vérifier l’ouverture.","theme":"drury","h":10,"shape":[3,3,5,2],"hand":[["D","8","3"],["R","V","7"],["A","9","8","4","2"],["8","5"]],"auction":["Vous : Passe","Adversaire : Passe","Partenaire : 1♥ (3e position)","Adversaire : Passe"],"answer":"2♣","choices":["1SA","2♣","2♥","2SA"]},"SEF-Q400-C-001":{"id":"SEF-Q400-C-001","concept":"intervenir.base","stage":0,"nativeRecallKey":"[\"intervenir.base\",0,\"1♥\",[\"Adversaire : 1♣\"]]","context":"L'adversaire de droite vient d'ouvrir. Vous êtes en intervention immédiate, non vulnérable contre vulnérables. Quelle enchère choisissez-vous ?","explain":"11 H et cinq ♥ (ARV95, 12 HL) → 1♥ naturel. Contre risquerait une réponse à ♠ avec deux cartes seulement.","theme":"intervenir","h":11,"shape":[2,5,4,2],"hand":[["D","8"],["A","R","V","9","5"],["V","7","6","4"],["8","3"]],"auction":["Adversaire : 1♣"],"answer":"1♥","choices":["Passe","1♥","1SA","Contre"]},"SEF-Q400-C-002":{"id":"SEF-Q400-C-002","concept":"intervenir.base","stage":0,"nativeRecallKey":"[\"intervenir.base\",0,\"1♥\",[\"Adversaire : 1♦\"]]","context":"L'adversaire de droite vient d'ouvrir. Vous êtes en intervention immédiate, non vulnérable contre vulnérables. Quelle enchère choisissez-vous ?","explain":"10 H et six ♥ (RD10864, 12 HL) → 1♥ naturel. Deux ♠ gênent Contre ; 1SA demanderait plus de force et un arrêt ♦.","theme":"intervenir","h":10,"shape":[2,6,2,3],"hand":[["A","7"],["R","D","10","8","6","4"],["8","5"],["V","9","3"]],"auction":["Adversaire : 1♦"],"answer":"1♥","choices":["1SA","Contre","Passe","1♥"]},"SEF-Q400-C-006":{"id":"SEF-Q400-C-006","concept":"intervenir.base","stage":0,"nativeRecallKey":"[\"intervenir.base\",0,\"Passe\",[\"Adversaire : 1♥\"]]","context":"L'adversaire de droite vient d'ouvrir. Vous êtes en intervention immédiate, non vulnérable contre vulnérables. Quelle enchère choisissez-vous ?","explain":"3 H et cinq ♠ sans honneur → Passe, longueur seule insuffisante pour intervenir.","theme":"intervenir","h":3,"shape":[5,2,3,3],"hand":[["9","8","6","5","4"],["8","3"],["D","9","2"],["V","7","6"]],"auction":["Adversaire : 1♥"],"answer":"Passe","choices":["Passe","Contre","1♠","1SA"]},"SEF-Q400-C-012":{"id":"SEF-Q400-C-012","concept":"intervenir.deux_faible","stage":1,"nativeRecallKey":"[\"intervenir.deux_faible\",1,\"2♠\",[\"Adversaire : 2♥\"]]","context":"L'adversaire de droite ouvre de 2♥ faible (six Cœurs). Vous êtes en intervention immédiate, tous non vulnérables. Quelle enchère choisissez-vous ?","explain":"13 H et cinq beaux ♠ sur 2♥ faible → 2♠ naturel, plus descriptif que Contre.","theme":"intervenir","h":13,"shape":[5,1,4,3],"hand":[["A","R","D","V","9"],["8"],["R","8","7","3"],["9","6","2"]],"auction":["Adversaire : 2♥"],"answer":"2♠","choices":["Passe","Contre","2♠","3♠"]},"SEF-Q400-C-026":{"id":"SEF-Q400-C-026","concept":"intervenir.base","stage":1,"nativeRecallKey":"[\"intervenir.base\",1,\"Contre\",[\"Adversaire : 1♣\"]]","context":"L'adversaire de droite vient d'ouvrir. Vous êtes en intervention immédiate, non vulnérable contre vulnérables. Quelle enchère choisissez-vous ?","explain":"14 H, singleton ♣ et quatre cartes dans chaque couleur libre → Contre d’appel, choix du fit par le partenaire.","theme":"intervenir","h":14,"shape":[4,4,4,1],"hand":[["R","D","8","4"],["A","V","9","7"],["A","10","6","2"],["5"]],"auction":["Adversaire : 1♣"],"answer":"Contre","choices":["1SA","2♣","Contre","Passe"]},"SEF-Q400-C-028":{"id":"SEF-Q400-C-028","concept":"intervenir.base","stage":1,"nativeRecallKey":"[\"intervenir.base\",1,\"Contre\",[\"Adversaire : 1♠\"]]","context":"L'adversaire de droite vient d'ouvrir. Vous êtes en intervention immédiate, non vulnérable contre vulnérables. Quelle enchère choisissez-vous ?","explain":"14 H, singleton ♠ et trois couleurs libres quatrièmes → Contre d’appel.","theme":"intervenir","h":14,"shape":[1,4,4,4],"hand":[["6"],["A","R","9","7"],["D","10","5","4"],["A","V","8","3"]],"auction":["Adversaire : 1♠"],"answer":"Contre","choices":["Contre","2♣","Passe","1SA"]},"SEF-Q400-C-037":{"id":"SEF-Q400-C-037","concept":"contre.base","stage":1,"nativeRecallKey":"[\"contre.base\",1,\"2♠\",[\"Adversaire : 1♦\",\"Partenaire : Contre\",\"Adversaire : Passe\"]]","context":"Après l'ouverture adverse, votre partenaire contre d'appel et le troisième joueur passe. Tous non vulnérables. Quelle réponse choisissez-vous ?","explain":"8 H, quatre Piques et cinq Trèfles → 2♠ à saut sur Contre d’appel (8–10 H), priorité à la majeure.","theme":"contre","h":8,"shape":[4,2,2,5],"hand":[["R","V","8","4"],["9","3"],["8","6"],["A","10","7","5","2"]],"auction":["Adversaire : 1♦","Partenaire : Contre","Adversaire : Passe"],"answer":"2♠","choices":["1♠","2♠","3♠","Passe"]},"SEF-Q400-C-040":{"id":"SEF-Q400-C-040","concept":"contre.deux_faible","stage":1,"nativeRecallKey":"[\"contre.deux_faible\",1,\"2♠\",[\"Adversaire : 2♥\",\"Partenaire : Contre\",\"Adversaire : Passe\"]]","context":"Après l'ouverture adverse, votre partenaire contre d'appel et le troisième joueur passe. Tous non vulnérables. Quelle réponse choisissez-vous ?","explain":"1 H et cinq Piques : 2♠, réponse naturelle de nécessité au plus bas palier. La main ne possède pas de valeurs constructives.","theme":"contre","h":1,"shape":[5,1,4,3],"hand":[["10","9","8","6","4"],["8"],["V","9","7","4"],["8","6","2"]],"auction":["Adversaire : 2♥ (faible)","Partenaire : Contre (d'appel)","Adversaire : Passe"],"answer":"2♠","choices":["2♠","2SA","3♥","3♠"]},"SEF-Q400-C-050":{"id":"SEF-Q400-C-050","concept":"apres_inter.base","stage":0,"nativeRecallKey":"[\"apres_inter.base\",0,\"2♠\",[\"Partenaire : 1♠\",\"Adversaire : 2♥\"]]","context":"Les enchères affichées précèdent votre tour. Vous êtes non vulnérable contre des adversaires vulnérables. Quelle enchère choisissez-vous dans le traitement SEF du catalogue ?","explain":"9 HLD (6 H + 1 L à Trèfle + 2 D à Cœur), trois Piques → 2♠, soutien simple après 2♥ adverse.","theme":"apres_inter","h":6,"shape":[3,1,4,5],"hand":[["V","9","6"],["8"],["D","10","8","5"],["R","9","7","4","2"]],"auction":["Partenaire : 1♠","Adversaire : 2♥"],"answer":"2♠","choices":["Passe","2♠","3♣","2SA"]},"SEF-Q400-C-068":{"id":"SEF-Q400-C-068","concept":"barrage.ouverture","stage":0,"nativeRecallKey":"[\"barrage.ouverture\",0,\"1♥\",[]]","context":"Vous êtes donneur en première position, non vulnérable contre vulnérables. Quelle ouverture choisissez-vous selon le SEF ?","explain":"13 HL (11 H, six ♥) → 1♥ naturel, au-dessus de la zone du deux faible (6–10 H).","theme":"barrage","h":11,"shape":[3,6,2,2],"hand":[["D","8","3"],["A","R","10","9","7","6"],["D","8"],["8","2"]],"auction":[],"answer":"1♥","choices":["1♥","Passe","3♥","2♥"]},"SEF-Q400-C-069":{"id":"SEF-Q400-C-069","concept":"barrage.ouverture","stage":0,"nativeRecallKey":"[\"barrage.ouverture\",0,\"2♠\",[]]","context":"Vous êtes donneur en première position, non vulnérable contre vulnérables. Quelle ouverture choisissez-vous selon le SEF ?","explain":"7 H, six ♠ par As-Dame, ni autre majeure quatrième ni gros honneur extérieur → 2♠ faible.","theme":"barrage","h":7,"shape":[6,1,4,2],"hand":[["A","D","10","9","6","3"],["8"],["V","9","7","4"],["8","2"]],"auction":[],"answer":"2♠","choices":["2♠","Passe","3♠","1♠"]},"SEF-Q400-C-072":{"id":"SEF-Q400-C-072","concept":"barrage.ouverture","stage":1,"nativeRecallKey":"[\"barrage.ouverture\",1,\"3♣\",[]]","context":"Vous êtes donneur en première position, non vulnérable contre vulnérables. Quelle ouverture choisissez-vous selon le SEF ?","explain":"12 HL (9 H concentrés dans sept ♣ ARD10976), sans défense extérieure, vulnérabilité favorable → 3♣ barrage naturel ; 2♣ serait artificiel.","theme":"barrage","h":9,"shape":[1,3,2,7],"hand":[["8"],["9","7","4"],["8","5"],["A","R","D","10","9","7","6"]],"auction":[],"answer":"3♣","choices":["3♣","2♣","1♣","Passe"]},"SEF-Q400-C-080":{"id":"SEF-Q400-C-080","concept":"reveil.base","stage":0,"nativeRecallKey":"[\"reveil.base\",0,\"1♥\",[\"Adversaire : 1♣\",\"Partenaire : Passe\",\"Adversaire : Passe\"]]","context":"Après l'ouverture adverse suivie de deux Passe, vous êtes en quatrième position, non vulnérable contre vulnérables. Quelle enchère choisissez-vous ?","explain":"10 HL et cinq ♥ → 1♥ naturel en réveil après deux Passe (8–13 HL).","theme":"reveil","h":9,"shape":[3,5,2,3],"hand":[["R","8","3"],["A","V","10","9","5"],["8","6"],["V","9","4"]],"auction":["Adversaire : 1♣","Partenaire : Passe","Adversaire : Passe"],"answer":"1♥","choices":["1SA","Passe","1♥","Contre"]},"SEF-Q400-C-089":{"id":"SEF-Q400-C-089","concept":"competitif.2sa_fitte","stage":1,"nativeRecallKey":"[\"competitif.2sa_fitte\",1,\"2SA\",[\"Partenaire : 1♠\",\"Adversaire : 2♦\"]]","context":"Votre partenaire ouvre de 1♠ et l'adversaire intervient par 2♦. Quelle est votre réponse ?","explain":"12 HLD bruts (11 H + 1 D du doubleton ♣), trois ♠ → 2SA fitté (11–15 HLD), sans arrêt promis. Après Contre, 2SA Truscott demanderait quatre atouts et 11–12 HLD.","theme":"apres_inter","h":11,"shape":[3,4,4,2],"hand":[["R","8","3"],["D","9","7","6"],["A","V","9","4"],["V","8"]],"auction":["Partenaire : 1♠","Adversaire : 2♦"],"answer":"2SA","choices":["2♠","2SA","3♠","3SA"]},"SEF-Q400-D-018":{"id":"SEF-Q400-D-018","concept":"forcing.quatrieme.suite","stage":2,"nativeRecallKey":"[\"forcing.quatrieme.suite\",2,\"3SA\",[\"Partenaire : 1♦\",\"Vous : 1♥\",\"Partenaire : 1♠\",\"Vous : 2♣\",\"Partenaire : 2SA\"]]","context":"Après cette réponse à la quatrième couleur forcing, quelle est votre troisième enchère ? Les enchères adverses non indiquées sont des Passes.","explain":"13 H réguliers, au moins 25 H cumulés, arrêt ♣ confirmé sans trois ♥ → 3SA après la quatrième couleur auto-forcing.","theme":"forcing","h":13,"shape":[3,4,3,3],"hand":[["A","7","3"],["A","D","8","4"],["V","8","5"],["D","7","2"]],"auction":["Partenaire : 1♦","Vous : 1♥","Partenaire : 1♠","Vous : 2♣ (quatrième forcing)","Partenaire : 2SA (arrêt Trèfle, pas trois Cœurs)"],"answer":"3SA","choices":["3♥","3♦","4♥","3SA"]},"SEF-Q400-D-021":{"id":"SEF-Q400-D-021","concept":"fortes.ouverture","stage":0,"nativeRecallKey":"[\"fortes.ouverture\",0,\"2♣\",[]]","context":"Vous êtes donneur en première position. Quelle ouverture ?","explain":"22 H réguliers → 2♣ fort indéterminé, puis 2SA sur le relais (22–23 H).","theme":"ouv","h":22,"shape":[4,3,3,3],"hand":[["A","R","D","8"],["A","V","7"],["R","D","4"],["R","8","2"]],"auction":[],"answer":"2♣","choices":["2♣","2♦","2SA","1♠"]},"SEF-Q400-D-025":{"id":"SEF-Q400-D-025","concept":"fortes.ouverture","stage":3,"nativeRecallKey":"[\"fortes.ouverture\",3,\"2♣\",[]]","context":"Donneur, choisissez l’ouverture de cette main de jeu.","explain":"19 H et six ♠ commandés par ARDV (21 HL) → 2♣ fort indéterminé, unicolore concentré.","theme":"fortes","h":19,"shape":[6,2,3,2],"hand":[["A","R","D","V","9","6"],["R","7"],["A","V","8"],["V","3"]],"auction":[],"answer":"2♣","choices":["2♣","1♠","2♠","2SA"]},"SEF-Q400-D-026":{"id":"SEF-Q400-D-026","concept":"fortes.relais","stage":1,"nativeRecallKey":"[\"fortes.relais\",1,\"2♦\",[\"Partenaire : 2♣\"]]","context":"Vous êtes le répondant. Les enchères adverses non indiquées sont des Passes.","explain":"1 H → 2♦ sur 2♣ fort indéterminé, relais obligatoire sans promesse de force ni de longueur à ♦.","theme":"fortes","h":1,"shape":[2,4,3,4],"hand":[["8","4"],["9","8","7","5"],["V","8","6"],["9","7","5","4"]],"auction":["Partenaire : 2♣ (fort indéterminé)"],"answer":"2♦","choices":["Passe","2♥","2SA","2♦"]},"SEF-Q400-D-032":{"id":"SEF-Q400-D-032","concept":"fortes.redemande","stage":2,"nativeRecallKey":"[\"fortes.redemande\",2,\"2SA\",[\"Vous : 2♦\",\"Partenaire : 2♥\"]]","context":"Quelle redemande décrit votre jeu régulier ? Les enchères adverses non indiquées sont des Passes.","explain":"26 H réguliers → 2SA après 2♦ forcing de manche (24 H et plus). La manche reste obligatoire.","theme":"fortes","h":26,"shape":[4,3,3,3],"hand":[["A","R","V","8"],["A","R","D"],["A","D","7"],["R","8","4"]],"auction":["Vous : 2♦ (forcing de manche)","Partenaire : 2♥ (négatif)"],"answer":"2SA","choices":["3♦","2SA","2♠","3SA"]},"SEF-Q400-D-045":{"id":"SEF-Q400-D-045","concept":"multilandy.intervention","stage":0,"nativeRecallKey":"[\"multilandy.intervention\",0,\"2♠\",[\"Adversaire : 1SA\"]]","context":"Non vulnérable, quelle intervention Multi-Landy ? Les enchères adverses non indiquées sont des Passes.","explain":"13 H, cinq ♠ et quatre ♣ → 2♠ Multi-Landy, ♠ et mineure au moins quatrième non précisée.","theme":"multilandy","h":13,"shape":[5,2,2,4],"hand":[["A","R","D","8","6"],["8","4"],["7","3"],["R","V","9","5"]],"auction":["Adversaire : 1SA (15–17 H)"],"answer":"2♠","choices":["2♠","2♣","2♦","2SA"]},"SEF-Q400-D-048":{"id":"SEF-Q400-D-048","concept":"multilandy.reponse","stage":1,"nativeRecallKey":"[\"multilandy.reponse\",1,\"2♥\",[\"Adversaire : 1SA\",\"Partenaire : 2♣\",\"Adversaire : Passe\"]]","context":"Votre partenaire intervient à 2♣ Landy sur 1SA adverse. Le troisième joueur passe. Quelle est votre réponse ?","explain":"3 H, quatre ♥ contre deux ♠ → 2♥ sur Landy, préférence économique ; 2♦ demanderait la plus longue sans préférence.","theme":"multilandy","h":3,"shape":[2,4,4,3],"hand":[["8","7"],["D","9","8","6"],["8","7","5","3"],["V","9","4"]],"auction":["Adversaire : 1SA (15–17 H)","Partenaire : 2♣ (Landy)","Adversaire : Passe"],"answer":"2♥","choices":["3♥","2♥","2♦","2♠"]},"SEF-Q400-D-049":{"id":"SEF-Q400-D-049","concept":"multilandy.reponse","stage":1,"nativeRecallKey":"[\"multilandy.reponse\",1,\"2♦\",[\"Adversaire : 1SA\",\"Partenaire : 2♣\",\"Adversaire : Passe\"]]","context":"Votre partenaire intervient à 2♣ Landy sur 1SA adverse. Le troisième joueur passe. Quelle est votre réponse ?","explain":"Majeures 3–3 sans préférence → 2♦ sur Landy, demande de la majeure la plus longue, distincte du 2♦ Multi d’intervention.","theme":"multilandy","h":1,"shape":[3,3,4,3],"hand":[["V","8","4"],["9","7","3"],["8","6","4","2"],["9","8","5"]],"auction":["Adversaire : 1SA (15–17 H)","Partenaire : 2♣ (Landy)","Adversaire : Passe"],"answer":"2♦","choices":["2♦","2♥","2♠","3♦"]},"SEF-Q400-D-057":{"id":"SEF-Q400-D-057","concept":"rubensohl.reponse","stage":1,"nativeRecallKey":"[\"rubensohl.reponse\",1,\"3♠\",[\"Vous : 1SA\",\"Adversaire : 2♥\",\"Partenaire : 3♦\",\"Adversaire : Passe\"]]","context":"Quelle réponse ? Les enchères adverses non indiquées sont des Passes.","explain":"3♦ Texas impossible : recherche de quatre ♠, forcing de manche. Quatre ♠ chez l’ouvreur → 3♠ malgré l’arrêt ♥ ; le répondant choisira le contrat.","theme":"rubensohl","h":15,"shape":[4,3,3,3],"hand":[["R","D","8","4"],["A","V","7"],["R","8","3"],["D","9","7"]],"auction":["Vous : 1SA (15–17 H)","Adversaire : 2♥ (naturel)","Partenaire : 3♦ (Texas impossible, Stayman)","Adversaire : Passe"],"answer":"3♠","choices":["3♠","3♥","3SA","4♠"]},"SEF-Q400-D-060":{"id":"SEF-Q400-D-060","concept":"rubensohl.suite","stage":3,"nativeRecallKey":"[\"rubensohl.suite\",3,\"3SA\",[\"Partenaire : 1SA\",\"Adversaire : 2♠\",\"Vous : 3♦\",\"Partenaire : 3♥\"]]","context":"Vous jouez le Rubensohl. Quelle manche proposez-vous ?","explain":"12 H, cinq ♥ et arrêt ♠ → 3SA après rectification obligatoire du Texas faible ou fort ; l’ouvreur pourra corriger à 4♥ avec le fit.","theme":"rubensohl","h":12,"shape":[3,5,3,2],"hand":[["R","D","8"],["A","V","9","8","6"],["D","8","3"],["7","4"]],"auction":["Partenaire : 1SA (15–17 H)","Adversaire : 2♠ (naturel)","Vous : 3♦ (Texas Cœur)","Partenaire : 3♥ (rectification du Texas)"],"answer":"3SA","choices":["4SA","3SA","4♥","Passe"]},"SEF-Q400-D-061":{"id":"SEF-Q400-D-061","concept":"michaels.intervention","stage":0,"nativeRecallKey":"[\"michaels.intervention\",0,\"2♦\",[\"Adversaire : 1♣\"]]","context":"Vulnérabilité favorable, Michaels précisés. Quelle intervention ? Les enchères adverses non indiquées sont des Passes.","explain":"13 H, deux belles majeures cinquièmes → 2♦ Michaël précisé sur 1♣.","theme":"michaels","h":13,"shape":[5,5,2,1],"hand":[["A","R","D","8","6"],["R","V","9","7","5"],["8","4"],["7"]],"auction":["Adversaire : 1♣"],"answer":"2♦","choices":["2♦","1♠","2♣","2SA"]},"SEF-Q400-D-062":{"id":"SEF-Q400-D-062","concept":"michaels.intervention","stage":0,"nativeRecallKey":"[\"michaels.intervention\",0,\"2♦\",[\"Adversaire : 1♦\"]]","context":"Vulnérabilité favorable, Michaels précisés. Quelle intervention ? Les enchères adverses non indiquées sont des Passes.","explain":"11 H, six ♠, cinq ♥ et deux singletons, à vulnérabilité favorable → 2♦ Michaël, deux majeures au moins cinquièmes.","theme":"michaels","h":11,"shape":[6,5,1,1],"hand":[["R","D","V","9","8","6"],["A","V","9","7","3"],["8"],["7"]],"auction":["Adversaire : 1♦"],"answer":"2♦","choices":["1♥","2♥","2SA","2♦"]},"SEF-Q400-D-066":{"id":"SEF-Q400-D-066","concept":"michaels.intervention","stage":3,"nativeRecallKey":"[\"michaels.intervention\",3,\"2♠\",[\"Adversaire : 1♠\"]]","context":"Vulnérabilité favorable, Michaels précisés. Quelle intervention ? Les enchères adverses non indiquées sont des Passes.","explain":"Cinq ♥ et six ♣ → 2♠ Michaël sur 1♠ (♥–♣ au moins 5–5) ; 3♣ montrerait ♥–♦.","theme":"michaels","h":11,"shape":[1,5,1,6],"hand":[["8"],["R","V","9","7","5"],["7"],["A","D","V","10","8","6"]],"auction":["Adversaire : 1♠"],"answer":"2♠","choices":["2♥","3♣","2SA","2♠"]},"SEF-Q400-D-068":{"id":"SEF-Q400-D-068","concept":"michaels.reponse","stage":1,"nativeRecallKey":"[\"michaels.reponse\",1,\"2♠\",[\"Adversaire : 1♦\",\"Partenaire : 2♦\",\"Adversaire : Passe\"]]","context":"Votre partenaire intervient à 2♦ Michaël précisé (les deux majeures) sur 1♦ adverse. Le troisième joueur passe. Quelle préférence économique annoncez-vous ?","explain":"3 H, quatre ♠ et deux ♥ → 2♠, préférence économique avec neuf atouts au moins ; un saut préventif dépend des circonstances.","theme":"michaels","h":3,"shape":[4,2,3,4],"hand":[["V","9","8","6"],["7","3"],["9","7","4"],["D","8","5","2"]],"auction":["Adversaire : 1♦","Partenaire : 2♦ (deux majeures)","Adversaire : Passe"],"answer":"2♠","choices":["3♠","2♠","2♥","3♥"]},"SEF-Q400-D-085":{"id":"SEF-Q400-D-085","concept":"chelem.cles","stage":0,"nativeRecallKey":"[\"chelem.cles\",0,\"5♣\",[\"Partenaire : 4SA\"]]","context":"Atout Pique fixé, réponses 30–41. Quelle réponse ? Les enchères adverses non indiquées sont des Passes.","explain":"Atout Pique : aucun As ni ♠R → 5♣ en 30–41 (0 ou 3 clés). La Dame d’atout ne compte pas comme clé ; seuls les quatre As et le Roi d’atout comptent.","theme":"chelem","h":7,"shape":[4,4,3,2],"hand":[["D","V","8","6"],["R","V","8","4"],["9","7","6"],["8","3"]],"auction":["Partenaire : 4SA (Blackwood cinq clés, atout Pique)"],"answer":"5♣","choices":["5♣","5♦","5♥","5♠"]},"SEF-Q400-D-086":{"id":"SEF-Q400-D-086","concept":"chelem.cles","stage":0,"nativeRecallKey":"[\"chelem.cles\",0,\"5♣\",[\"Partenaire : 4SA\"]]","context":"Réponses 30–41. Quelle enchère ? Les enchères adverses non indiquées sont des Passes.","explain":"Trois clés : As et Roi de Pique, As de Cœur. En 30–41, 5♣ montre 0 ou 3 clés.","theme":"chelem","h":14,"shape":[4,3,3,3],"hand":[["A","R","8","6"],["A","8","4"],["D","7","3"],["V","9","4"]],"auction":["Partenaire : 4SA (Blackwood cinq clés, atout Pique)"],"answer":"5♣","choices":["5♦","5♥","5♠","5♣"]},"SEF-Q400-D-087":{"id":"SEF-Q400-D-087","concept":"chelem.cles","stage":3,"nativeRecallKey":"[\"chelem.cles\",3,\"5♥\",[\"Partenaire : 4SA\"]]","context":"Atout Cœur fixé, réponses 30–41. Quelle réponse ? Les enchères adverses non indiquées sont des Passes.","explain":"Atout Cœur : deux clés (♥R, ♦A), sans ♥D → 5♥. La Dame de Pique ne compte pas.","theme":"chelem","h":10,"shape":[3,4,4,2],"hand":[["D","7","6"],["R","V","8","5"],["A","9","4","3"],["8","2"]],"auction":["Partenaire : 4SA (Blackwood cinq clés, atout Cœur)"],"answer":"5♥","choices":["5♦","5♠","5♥","5♣"]},"SEF-Q400-D-088":{"id":"SEF-Q400-D-088","concept":"chelem.cles","stage":0,"nativeRecallKey":"[\"chelem.cles\",0,\"5♦\",[\"Partenaire : 4SA\"]]","context":"Atout Pique fixé, réponses 30–41. Quelle réponse ? Les enchères adverses non indiquées sont des Passes.","explain":"Une clé : As de Trèfle. Le Roi de Cœur n'est pas le Roi d'atout. En 30–41, 5♦ montre 1 ou 4 clés.","theme":"chelem","h":10,"shape":[3,4,3,3],"hand":[["D","8","4"],["R","V","8","6"],["9","7","3"],["A","7","4"]],"auction":["Partenaire : 4SA (Blackwood cinq clés, atout Pique)"],"answer":"5♦","choices":["5♠","5♦","5♣","5♥"]},"SEF-Q400-D-089":{"id":"SEF-Q400-D-089","concept":"chelem.cles","stage":0,"nativeRecallKey":"[\"chelem.cles\",0,\"5♦\",[\"Partenaire : 4SA\"]]","context":"Atout Pique agréé, réponses 30–41. Quelle enchère ? Les enchères adverses non indiquées sont des Passes.","explain":"Quatre clés (♠A, ♠R, ♥A, ♦A) → 5♦ en 30–41 (1 ou 4).","theme":"chelem","h":17,"shape":[4,3,3,3],"hand":[["A","R","8","6"],["A","8","4"],["A","7","3"],["D","9","4"]],"auction":["Partenaire : 4SA (Blackwood cinq clés, atout Pique)"],"answer":"5♦","choices":["5♦","5♣","5♥","5♠"]},"SEF-Q400-D-097":{"id":"SEF-Q400-D-097","concept":"chelem.quantitatif.suite","stage":2,"nativeRecallKey":"[\"chelem.quantitatif.suite\",2,\"6SA\",[\"Vous : 1SA\",\"Partenaire : 4SA\"]]","context":"Aucun fit agréé. Quelle décision ? Les enchères adverses non indiquées sont des Passes.","explain":"17 H, maximum de 1SA, avec honneurs de tête → 6SA sur 4SA quantitatif, et non demande de clés.","theme":"chelem","h":17,"shape":[4,3,3,3],"hand":[["A","R","D","8"],["A","V","7"],["R","8","3"],["9","7","4"]],"auction":["Vous : 1SA (15–17 H)","Partenaire : 4SA (quantitatif)"],"answer":"6SA","choices":["6SA","Passe","5SA","7SA"]},"SEF-Q685-A-009":{"id":"SEF-Q685-A-009","concept":"ouv.passe","stage":0,"nativeRecallKey":"[\"ouv.passe\",0,\"Passe\",[]]|faible","context":"Vous êtes donneur en première position. Personne n’a parlé. Quelle est votre ouverture selon le SEF ?","explain":"8 H, cinq Carreaux (9 HL) → Passe ; le singleton Cœur n’apporte pas de point D avant le fit.","theme":"ouv","h":8,"shape":[3,1,5,4],"hand":[["V","8","4"],["A"],["D","V","10","6","2"],["10","6","3","2"]],"auction":[],"answer":"Passe","choices":["1♦","Passe","1♥","1♣"]},"SEF-Q685-A-035":{"id":"SEF-Q685-A-035","concept":"ouv.majeure","stage":0,"nativeRecallKey":"[\"ouv.majeure\",0,\"1♥\",[]]|[\"minimum\",false,true,1,true]","context":"Vous êtes donneur en première position. Personne n’a parlé. Quelle est votre ouverture selon le SEF ?","explain":"12 H, six ♥ et quatre ♠ → 1♥ naturel, plutôt que 2♥ de barrage.","theme":"ouv","h":12,"shape":[4,6,2,1],"hand":[["8","6","5","2"],["R","D","V","7","4","2"],["R","V"],["D"]],"auction":[],"answer":"1♥","choices":["1♦","2♥","1♠","1♥"]},"SEF-Q685-A-042":{"id":"SEF-Q685-A-042","concept":"mineur.base","stage":0,"nativeRecallKey":"[\"mineur.base\",0,\"1♥\",[\"Partenaire : 1♦\"]]","context":"Votre partenaire ouvre de 1♦ ; vous n'avez pas passé et les adversaires passent. Quelle est votre enchère ?","explain":"8 H, quatre ♥ et cinq ♦ → 1♥ naturel, forcing un tour, prioritaire sur le fit mineur.","theme":"mineur","h":8,"shape":[1,4,5,3],"hand":[["R"],["D","V","8","7"],["D","8","5","3","2"],["9","3","2"]],"auction":["Partenaire : 1♦"],"answer":"1♥","choices":["2♦","1♥","1♠","1SA"]},"SEF-Q685-A-044":{"id":"SEF-Q685-A-044","concept":"mineur.base","stage":0,"nativeRecallKey":"[\"mineur.base\",0,\"1♠\",[\"Partenaire : 1♣\"]]","context":"Votre partenaire ouvre de 1♣ ; vous n'avez pas passé et les adversaires passent. Quelle est votre enchère ?","explain":"8 HL, quatre ♠ et quatre ♦ → 1♠ forcing un tour ; sur 1♣, priorité majeure jusqu’à 12 HL.","theme":"mineur","h":8,"shape":[4,1,4,4],"hand":[["D","8","7","3"],["D"],["R","10","3","2"],["V","5","3","2"]],"auction":["Partenaire : 1♣"],"answer":"1♠","choices":["1♦","1SA","1♥","1♠"]},"SEF-Q685-A-048":{"id":"SEF-Q685-A-048","concept":"mineur.base","stage":0,"nativeRecallKey":"[\"mineur.base\",0,\"1♥\",[\"Partenaire : 1♦\"]]","context":"Votre partenaire ouvre de 1♦ ; vous n'avez pas passé et les adversaires passent. Quelle est votre enchère ?","explain":"8 H, deux majeures quatrièmes → 1♥, la plus économique, forcing un tour ; les ♠ pourront être annoncés ensuite.","theme":"mineur","h":8,"shape":[4,4,4,1],"hand":[["A","D","8","3"],["9","8","5","3"],["D","10","9","2"],["10"]],"auction":["Partenaire : 1♦"],"answer":"1♥","choices":["1♠","2♦","1♥","1SA"]},"SEF-Q685-A-054":{"id":"SEF-Q685-A-054","concept":"mineur.base","stage":0,"nativeRecallKey":"[\"mineur.base\",0,\"1SA\",[\"Partenaire : 1♦\"]]","context":"Votre partenaire ouvre de 1♦ ; vous n'avez pas passé et les adversaires passent. Quelle est votre enchère ?","explain":"7 H (8 HL), main régulière sans majeure quatrième → 1SA, sous le seuil de 2♣ (11 H ou 12 HL).","theme":"mineur","h":7,"shape":[2,3,3,5],"hand":[["10","2"],["D","10","4"],["V","10","5"],["A","10","8","4","3"]],"auction":["Partenaire : 1♦"],"answer":"1SA","choices":["1SA","2♦","2♣","1♠"]},"SEF-Q685-A-056":{"id":"SEF-Q685-A-056","concept":"mineur.base","stage":0,"nativeRecallKey":"[\"mineur.base\",0,\"1SA\",[\"Partenaire : 1♦\"]]","context":"Votre partenaire ouvre de 1♦ ; vous n'avez pas passé et les adversaires passent. Quelle est votre enchère ?","explain":"8 H réguliers, sans majeure quatrième → 1SA, plus descriptif qu’un soutien ♦ ; force insuffisante pour un 2 sur 1.","theme":"mineur","h":8,"shape":[3,2,4,4],"hand":[["R","10","6"],["9","2"],["10","8","5","4"],["R","D","9","6"]],"auction":["Partenaire : 1♦"],"answer":"1SA","choices":["1SA","2♣","1♠","2♦"]},"SEF-Q685-A-063":{"id":"SEF-Q685-A-063","concept":"majeur.base","stage":0,"nativeRecallKey":"[\"majeur.base\",0,\"1♠\",[\"Partenaire : 1♥\"]]","context":"Votre partenaire ouvre de 1♥ ; vous n'avez pas passé et les adversaires passent. Quelle est votre enchère ?","explain":"8 H et cinq ♠ (9 HL), sans fit ♥ → 1♠ naturel, forcing un tour et illimité pour un répondant non passé.","theme":"majeur","h":8,"shape":[5,2,3,3],"hand":[["8","7","4","3","2"],["A","R"],["9","6","2"],["V","10","3"]],"auction":["Partenaire : 1♥"],"answer":"1♠","choices":["1♠","1SA","2♥","2♣"]},"SEF-Q685-A-064":{"id":"SEF-Q685-A-064","concept":"majeur.base","stage":0,"nativeRecallKey":"[\"majeur.base\",0,\"1♠\",[\"Partenaire : 1♥\"]]","context":"Votre partenaire ouvre de 1♥ ; vous n'avez pas passé et les adversaires passent. Quelle est votre enchère ?","explain":"6 H et cinq ♠ (7 HL), singleton ♥ → 1♠ naturel, forcing un tour et illimité pour un répondant non passé.","theme":"majeur","h":6,"shape":[5,1,3,4],"hand":[["9","7","6","5","3"],["D"],["V","10","5"],["D","V","8","6"]],"auction":["Partenaire : 1♥"],"answer":"1♠","choices":["2♥","1♠","2♣","1SA"]},"SEF-Q685-A-075":{"id":"SEF-Q685-A-075","concept":"majeur.soutien","stage":1,"nativeRecallKey":"[\"majeur.soutien\",1,\"3♠\",[\"Partenaire : 1♠\"]]","context":"Votre partenaire ouvre de 1♠ ; vous n'avez pas passé et les adversaires passent. Quelle est votre enchère ?","explain":"Quatre ♠ et 12 HLD (8 H + 2 D pour le neuvième atout + 2 D pour le singleton ♣) → 3♠, soutien invitant (11–12 HLD).","theme":"majeur","h":8,"shape":[4,4,4,1],"hand":[["V","10","8","4"],["D","8","3","2"],["R","D","10","5"],["3"]],"auction":["Partenaire : 1♠"],"answer":"3♠","choices":["2♠","4♠","1SA","3♠"]},"SEF-Q685-A-079":{"id":"SEF-Q685-A-079","concept":"majeur.soutien","stage":0,"nativeRecallKey":"[\"majeur.soutien\",0,\"2♥\",[\"Partenaire : 1♥\"]]","context":"Votre partenaire ouvre de 1♥ ; vous n'avez pas passé et les adversaires passent. Quelle est votre enchère ?","explain":"Quatre ♥, 8 HLD (5 H + 2 D pour le neuvième atout + 1 D pour le doubleton ♠) → 2♥ (6–10 HLD).","theme":"majeur","h":5,"shape":[2,4,3,4],"hand":[["A","5"],["10","9","5","4"],["8","3","2"],["V","9","8","6"]],"auction":["Partenaire : 1♥"],"answer":"2♥","choices":["2♥","3♥","1SA","Passe"]},"SEF-Q685-A-100":{"id":"SEF-Q685-A-100","concept":"red.base","stage":0,"nativeRecallKey":"[\"red.base\",0,\"1SA\",[\"Vous : 1♦\",\"Partenaire : 1♥\"]]","context":"Les adversaires passent à chaque tour. Quelle est votre enchère selon le SEF du catalogue ?","explain":"13 H réguliers, deux Cœurs et cinq Carreaux seulement → 1SA, plutôt que la répétition des Carreaux.","theme":"red","h":13,"shape":[3,2,5,3],"hand":[["A","D","9"],["9","3"],["A","R","8","5","3"],["7","3","2"]],"auction":["Vous : 1♦","Partenaire : 1♥"],"answer":"1SA","choices":["1♠","1SA","2♥","2♦"]},"SEF-Q685-A-102":{"id":"SEF-Q685-A-102","concept":"red.base","stage":0,"nativeRecallKey":"[\"red.base\",0,\"1SA\",[\"Vous : 1♦\",\"Partenaire : 1♥\"]]","context":"Les adversaires passent à chaque tour. Quelle est votre enchère selon le SEF du catalogue ?","explain":"12 H en 5–3–3–2, deux Cœurs seulement → 1SA (12–14 H), plutôt que la répétition des cinq Carreaux.","theme":"red","h":12,"shape":[3,2,5,3],"hand":[["D","V","9"],["D","5"],["V","8","6","4","3"],["A","D","6"]],"auction":["Vous : 1♦","Partenaire : 1♥"],"answer":"1SA","choices":["2♦","2♥","1♠","1SA"]},"SEF-Q685-A-106":{"id":"SEF-Q685-A-106","concept":"red.base","stage":0,"nativeRecallKey":"[\"red.base\",0,\"2♠\",[\"Vous : 1♠\",\"Partenaire : 1SA\"]]","context":"Les adversaires passent à chaque tour. Quelle est votre enchère selon le SEF du catalogue ?","explain":"Après 1SA non forcing dans QPJB, 14 H, six Piques sans couleur annexe quatrième → 2♠ ; 2SA serait trop fort.","theme":"red","h":14,"shape":[6,1,3,3],"hand":[["A","V","9","8","6","3"],["A"],["V","9","8"],["A","10","7"]],"auction":["Vous : 1♠","Partenaire : 1SA"],"answer":"2♠","choices":["2SA","2♣","2♠","2♥"]},"SEF-Q685-A-112":{"id":"SEF-Q685-A-112","concept":"red.bicolore","stage":0,"nativeRecallKey":"[\"red.bicolore\",0,\"1♥\",[\"Vous : 1♣\",\"Partenaire : 1♦\"]]","context":"Les adversaires passent à chaque tour. Quelle est votre enchère selon le SEF du catalogue ?","explain":"12 H, cinq Trèfles, quatre Cœurs → 1♥ naturel, priorité à la recherche du fit majeur.","theme":"red","h":12,"shape":[1,4,3,5],"hand":[["D"],["R","9","7","2"],["R","D","6"],["D","8","7","6","2"]],"auction":["Vous : 1♣","Partenaire : 1♦"],"answer":"1♥","choices":["2♣","1♠","1SA","1♥"]},"SEF-Q685-A-113":{"id":"SEF-Q685-A-113","concept":"red.bicolore","stage":0,"nativeRecallKey":"[\"red.bicolore\",0,\"1♥\",[\"Vous : 1♣\",\"Partenaire : 1♦\"]]","context":"Les adversaires passent à chaque tour. Quelle est votre enchère selon le SEF du catalogue ?","explain":"13 H, quatre Cœurs, quatre Carreaux et chicane Pique → 1♥, pour rechercher un fit majeur avant de confirmer un soutien Carreau. La chicane exclut 1SA.","theme":"red","h":13,"shape":[0,4,4,5],"hand":[[],["D","8","4","3"],["A","R","10","3"],["R","V","8","7","2"]],"auction":["Vous : 1♣","Partenaire : 1♦"],"answer":"1♥","choices":["1♠","2♣","1SA","1♥"]},"SEF-Q685-A-125":{"id":"SEF-Q685-A-125","concept":"red.bicolore","stage":1,"nativeRecallKey":"[\"red.bicolore\",1,\"2♣\",[\"Vous : 1♥\",\"Partenaire : 1♠\"]]","context":"Les adversaires passent à chaque tour. Quelle est votre enchère selon le SEF du catalogue ?","explain":"14 H, cinq Cœurs, quatre Trèfles, trois Piques → 2♣ économique ; préférence à 2♥ possible.","theme":"red","h":14,"shape":[3,5,1,4],"hand":[["R","D","4"],["R","D","10","8","2"],["V"],["R","6","5","4"]],"auction":["Vous : 1♥","Partenaire : 1♠"],"answer":"2♣","choices":["2♣","2♥","2♦","1SA"]},"SEF-Q685-A-131":{"id":"SEF-Q685-A-131","concept":"fit.2sa","stage":1,"nativeRecallKey":"[\"fit.2sa\",1,\"2SA\",[\"Partenaire : 1♥\"]]","context":"Votre partenaire ouvre de 1♥ en première position, les adversaires passent et vous n'avez pas encore parlé. En appliquant le calcul HLD brut sans décote éventuelle d'honneur court, quelle est votre réponse selon le SEF ?","explain":"Trois ♥ et 11 HLD (8 H + 1 L + 2 D) → 2SA fitté invitant (11–12 HLD) ; 3♥ exige quatre atouts.","theme":"majeur","h":8,"shape":[1,3,4,5],"hand":[["8"],["D","9","3"],["R","D","8","2"],["V","8","6","5","3"]],"auction":["Partenaire : 1♥"],"answer":"2SA","choices":["4♥","3♥","2SA","2♥"]},"SEF-Q685-A-136":{"id":"SEF-Q685-A-136","concept":"fit.2sa","stage":1,"nativeRecallKey":"[\"fit.2sa\",1,\"2SA\",[\"Partenaire : 1♠\"]]","context":"Votre partenaire ouvre de 1♠ en première position, les adversaires passent et vous n'avez pas encore parlé. En appliquant le calcul HLD brut sans décote éventuelle d'honneur court, quelle est votre réponse selon le SEF ?","explain":"Trois ♠ et 12 HLD (10 H + 1 L + 1 D) → 2SA fitté invitant (11–12 HLD) ; 3♠ exige quatre atouts.","theme":"majeur","h":10,"shape":[3,3,5,2],"hand":[["D","V","9"],["A","4","3"],["D","V","9","7","2"],["6","3"]],"auction":["Partenaire : 1♠"],"answer":"2SA","choices":["3♠","2SA","4♠","2♠"]},"SEF-Q685-A-140":{"id":"SEF-Q685-A-140","concept":"fit.2sa.suite","stage":2,"nativeRecallKey":"[\"fit.2sa.suite\",2,\"3♥\",[\"Vous : 1♥\",\"Partenaire : 2SA\"]]","context":"Après votre ouverture de 1♥, le partenaire annonce 2SA fitté (trois atouts, 11–12 HLD). Si vous jugez votre ouverture minimale insuffisante pour accepter, quelle redemande exprime ce refus ?","explain":"3♥ refuse l’invitation ; 4♥ l’accepte. Ici, identification de l’enchère de refus : en pratique, honneurs utiles et fit comptent autant que les 12 H.","theme":"apres_fit","h":12,"shape":[3,5,2,3],"hand":[["R","D","9"],["A","10","7","6","3"],["V","3"],["D","7","3"]],"auction":["Vous : 1♥","Partenaire : 2SA (fitté, 3 atouts, 11–12 HLD)"],"answer":"3♥","choices":["3♣","3♥","4♥","3♠"]},"SEF-Q685-A-143":{"id":"SEF-Q685-A-143","concept":"fit.2sa.suite","stage":2,"nativeRecallKey":"[\"fit.2sa.suite\",2,\"4♠\",[\"Vous : 1♠\",\"Partenaire : 2SA\"]]","context":"Votre partenaire a répondu 2SA fitté à votre ouverture de 1♠, dans le silence adverse. Vous souhaitez choisir la manche majeure naturelle parmi les enchères proposées, sans ouvrir de recherche de chelem. Quelle enchère conclut à la manche ?","explain":"17 H, six Piques, quatre Carreaux et Valet sec à Trèfle → 4♠ sur l’invitation fittée ; 3♠ refuserait la manche.","theme":"apres_fit","h":17,"shape":[6,2,4,1],"hand":[["A","D","10","9","7","2"],["A","V"],["A","V","5","4"],["V"]],"auction":["Vous : 1♠","Partenaire : 2SA (fitté, 3 atouts, 11–12 HLD)"],"answer":"4♠","choices":["3SA","4♠","3♠","4♥"]},"SEF-Q685-A-151":{"id":"SEF-Q685-A-151","concept":"apres_fit.base","stage":0,"nativeRecallKey":"[\"apres_fit.base\",0,\"Passe\",[\"Vous : 1♥\",\"Partenaire : 2♥\"]]","context":"Les adversaires passent à chaque tour. Quelle est votre enchère selon le SEF du catalogue ?","explain":"12 H, cinq Cœurs et peu de plus-values distributionnelles → Passe face au soutien simple (6–10 HLD) : manche trop incertaine.","theme":"apres_fit","h":12,"shape":[2,5,3,3],"hand":[["D","V"],["8","5","4","3","2"],["A","D","V"],["D","6","5"]],"auction":["Vous : 1♥","Partenaire : 2♥"],"answer":"Passe","choices":["2SA","3♥","4♥","Passe"]},"SEF-Q685-B-002":{"id":"SEF-Q685-B-002","concept":"ouv.sa1","stage":0,"nativeRecallKey":"[\"ouv.sa1\",0,\"1SA\",[]]","context":"Vous donnez en première position, tous non vulnérables. Quelle est votre ouverture ?","explain":"16 H réguliers, cinq Carreaux sans majeure cinquième → 1SA (15–17 H).","theme":"ouv","h":16,"shape":[3,3,5,2],"hand":[["D","V","8"],["A","R","7"],["A","D","9","4","3"],["8","2"]],"auction":[],"answer":"1SA","choices":["1♣","1♦","1SA","2SA"]},"SEF-Q685-B-004":{"id":"SEF-Q685-B-004","concept":"ouv.sa1","stage":0,"nativeRecallKey":"[\"ouv.sa1\",0,\"1SA\",[]]","context":"Vous donnez en première position, tous non vulnérables. Quelle est votre ouverture ?","explain":"15 H réguliers → 1SA (15–17 H).","theme":"ouv","h":15,"shape":[4,3,3,3],"hand":[["R","D","7","4"],["A","8","3"],["D","9","2"],["R","V","8"]],"auction":[],"answer":"1SA","choices":["1♣","1♠","1SA","2SA"]},"SEF-Q685-B-010":{"id":"SEF-Q685-B-010","concept":"sa1.seuil","stage":0,"nativeRecallKey":"[\"sa1.seuil\",0,\"3SA\",[\"Partenaire : 1SA\"]]|[10,false]","context":"Les adversaires passent sauf indication contraire. Quelle est votre enchère ?","explain":"10 H sans majeure quatrième (25–27 H cumulés) → 3SA.","theme":"sa","h":10,"shape":[2,3,4,4],"hand":[["R","7"],["V","8","3"],["D","9","7","4"],["A","8","6","2"]],"auction":["Partenaire : 1SA"],"answer":"3SA","choices":["Passe","2♣","2SA","3SA"]},"SEF-Q685-B-012":{"id":"SEF-Q685-B-012","concept":"sa1.seuil","stage":0,"nativeRecallKey":"[\"sa1.seuil\",0,\"2SA\",[\"Partenaire : 1SA\"]]|[9,false]","context":"Les adversaires passent sauf indication contraire. Quelle est votre enchère ?","explain":"9 H réguliers sans majeure quatrième (24–26 H cumulés) → 2SA, invitation de manche non forcing.","theme":"sa","h":9,"shape":[3,3,3,4],"hand":[["A","8","6"],["V","7","2"],["R","9","3"],["V","6","4","2"]],"auction":["Partenaire : 1SA"],"answer":"2SA","choices":["Passe","2♣","2SA","3SA"]},"SEF-Q685-B-015":{"id":"SEF-Q685-B-015","concept":"sa1.seuil","stage":0,"nativeRecallKey":"[\"sa1.seuil\",0,\"Passe\",[\"Partenaire : 1SA\"]]|[6,false]","context":"Les adversaires passent sauf indication contraire. Quelle est votre enchère ?","explain":"6 H sans majeure quatrième (21–23 H cumulés) → Passe, pour conserver la partielle.","theme":"sa","h":6,"shape":[3,3,3,4],"hand":[["10","9","3"],["D","8","4"],["V","7","2"],["R","9","6","3"]],"auction":["Partenaire : 1SA"],"answer":"Passe","choices":["Passe","2♣","2SA","3SA"]},"SEF-Q685-B-027":{"id":"SEF-Q685-B-027","concept":"sa2.stayman","stage":0,"nativeRecallKey":"[\"sa2.stayman\",0,\"3♣\",[\"Partenaire : 2SA\"]]","context":"Les adversaires passent sauf indication contraire. Quelle est votre enchère ?","explain":"6 H et deux majeures quatrièmes, force de manche face à 2SA → 3♣ Stayman, recherche des fits 4–4.","theme":"sa","h":6,"shape":[4,4,3,2],"hand":[["V","8","4","2"],["D","9","7","3"],["R","8","6"],["7","2"]],"auction":["Partenaire : 2SA"],"answer":"3♣","choices":["Passe","3♣","3♦","3SA"]},"SEF-Q685-B-038":{"id":"SEF-Q685-B-038","concept":"sa2.texas","stage":0,"nativeRecallKey":"[\"sa2.texas\",0,\"3♦\",[\"Partenaire : 2SA\"]]","context":"Les adversaires passent sauf indication contraire. Quelle est votre enchère ?","explain":"7 H, cinq Cœurs face à 2SA → 3♦ Texas Cœur ; 3♥ promet au moins trois atouts, 3SA en montre deux.","theme":"sa","h":7,"shape":[3,5,3,2],"hand":[["V","8","3"],["R","V","9","7","4"],["D","6","2"],["8","7"]],"auction":["Partenaire : 2SA"],"answer":"3♦","choices":["Passe","3♣","3♦","3♥"]},"SEF-Q685-B-042":{"id":"SEF-Q685-B-042","concept":"sa1.stayman.suite","stage":2,"nativeRecallKey":"[\"sa1.stayman.suite\",2,\"3SA\",[\"Partenaire : 1SA\",\"Vous : 2♣\",\"Partenaire : 2♦\"]]","context":"Les adversaires passent sauf indication contraire. Quelle est votre enchère ?","explain":"12 H et aucun fit majeur après 2♦ au Stayman → 3SA.","theme":"stayman","h":12,"shape":[4,2,4,3],"hand":[["A","D","8","4"],["V","7"],["R","9","6","2"],["D","8","3"]],"auction":["Partenaire : 1SA","Vous : 2♣","Partenaire : 2♦"],"answer":"3SA","choices":["2SA","3♥","3♠","3SA"]},"SEF-Q685-B-044":{"id":"SEF-Q685-B-044","concept":"sa1.stayman.contre","stage":3,"nativeRecallKey":"[\"sa1.stayman.contre\",3,\"2♥\",[\"Vous : 1SA\",\"Adversaire : Passe\",\"Partenaire : 2♣\",\"Adversaire : Contre\"]]","context":"Accord QPJB sur le Contre d’entame. Quelle est votre enchère ?","explain":"Quatre ♥ et l’As de ♣ → 2♥ pour recevoir l’entame ♣. Sur Stayman contré (accord QPJB), Passe nierait l’arrêt et Surcontre proposerait 2♣ surcontré.","theme":"stayman","h":15,"shape":[3,4,3,3],"hand":[["R","7","2"],["A","D","8","4"],["D","9","6"],["A","8","3"]],"auction":["Vous : 1SA (15–17 H)","Adversaire : Passe","Partenaire : 2♣ (Stayman)","Adversaire : Contre (d'entame, indiquant des Trèfles)"],"answer":"2♥","choices":["Passe","Surcontre","2♦","2♥"]},"SEF-Q685-B-050":{"id":"SEF-Q685-B-050","concept":"sa2.stayman.suite","stage":2,"nativeRecallKey":"[\"sa2.stayman.suite\",2,\"4♠\",[\"Partenaire : 2SA\",\"Vous : 3♣\",\"Partenaire : 3♠\"]]","context":"Les adversaires passent sauf indication contraire. Quelle est votre enchère ?","explain":"6 H et fit ♠ 4–4 face à 2SA (20–21 H) → 4♠, valeurs de manche.","theme":"stayman","h":6,"shape":[4,3,3,3],"hand":[["R","D","8","4"],["V","8","3"],["9","7","2"],["9","6","3"]],"auction":["Partenaire : 2SA","Vous : 3♣","Partenaire : 3♠"],"answer":"4♠","choices":["3SA","4♥","4♠","4SA"]},"SEF-Q685-B-053":{"id":"SEF-Q685-B-053","concept":"sa1.texas.suite","stage":2,"nativeRecallKey":"[\"sa1.texas.suite\",2,\"4♥\",[\"Partenaire : 1SA\",\"Vous : 2♦\",\"Partenaire : 2♥\"]]","context":"Les adversaires passent sauf indication contraire. Quelle est votre enchère ?","explain":"12 H et six ♥ → 4♥ : fit certain même si la rectification du Texas sur 1SA ne promet pas trois atouts.","theme":"stayman","h":12,"shape":[2,6,3,2],"hand":[["R","7"],["A","D","10","9","7","4"],["V","9","2"],["D","8"]],"auction":["Partenaire : 1SA","Vous : 2♦","Partenaire : 2♥"],"answer":"4♥","choices":["2SA","3♥","3SA","4♥"]},"SEF-Q685-B-116":{"id":"SEF-Q685-B-116","concept":"sa1.texas_mineur","stage":0,"nativeRecallKey":"[\"sa1.texas_mineur\",0,\"3♣\",[\"Partenaire : 1SA\",\"Adversaire : Passe\"]]","context":"Quelle est votre enchère selon le traitement QPJB décrit dans la séquence ?","explain":"3 H et six ♦ → 3♣ Texas ♦, puis Passe sur 3♦ ; 2♠ serait Texas ♣.","theme":"sa","h":3,"shape":[3,2,6,2],"hand":[["9","6","2"],["V","8"],["D","10","9","8","7","4"],["7","3"]],"auction":["Partenaire : 1SA (15–17 H)","Adversaire : Passe"],"answer":"3♣","choices":["2♣","2♦","2♠","3♣"]},"SEF-Q685-B-138":{"id":"SEF-Q685-B-138","concept":"roudi.reponse","stage":1,"nativeRecallKey":"[\"roudi.reponse\",1,\"2♠\",[\"Vous : 1♣\",\"Partenaire : 1♠\",\"Vous : 1SA\",\"Partenaire : 2♣\"]]","context":"Quelle est votre enchère selon le traitement QPJB décrit dans la séquence ?","explain":"14 H, trois ♠ → 2♠ au Roudi, soutien troisième maximum ; 2♥ indiquerait le minimum.","theme":"roudi","h":14,"shape":[3,3,3,4],"hand":[["R","D","7"],["A","8","3"],["V","9","6"],["A","8","4","2"]],"auction":["Vous : 1♣","Partenaire : 1♠","Vous : 1SA","Partenaire : 2♣ (Roudi)"],"answer":"2♠","choices":["2♠","2SA","2♦","2♥"]},"SEF-Q685-B-146":{"id":"SEF-Q685-B-146","concept":"drury.init","stage":0,"nativeRecallKey":"[\"drury.init\",0,\"2♣\",[\"Vous : Passe\",\"Adversaire : Passe\",\"Partenaire : 1♥\",\"Adversaire : Passe\"]]","context":"Quelle est votre enchère selon le traitement QPJB décrit dans la séquence ?","explain":"10 H, quatre ♥ et doubleton ♠ (environ 13 HLD avec le neuvième atout) → 2♣ Drury ; 2SA après Passe exigerait singleton ou chicane.","theme":"drury","h":10,"shape":[2,4,4,3],"hand":[["D","7"],["R","V","8","4"],["A","9","6","2"],["8","6","3"]],"auction":["Vous : Passe","Adversaire : Passe","Partenaire : 1♥ (3e position)","Adversaire : Passe"],"answer":"2♣","choices":["2♣","3♥","1SA","2♥"]},"SEF-Q685-B-150":{"id":"SEF-Q685-B-150","concept":"drury.choix","stage":0,"nativeRecallKey":"[\"drury.choix\",0,\"1SA\",[\"Vous : Passe\",\"Adversaire : Passe\",\"Partenaire : 1♥\",\"Adversaire : Passe\"]]","context":"Quelle est votre enchère selon le traitement QPJB décrit dans la séquence ?","explain":"6 H, deux ♥ et trois ♠ → 1SA économique non forcing après Passe, sans fit ni majeure quatrième disponible. 2♣ Drury exige un soutien constructif.","theme":"drury","h":6,"shape":[3,2,4,4],"hand":[["D","8","3"],["7","2"],["V","9","6","2"],["R","8","6","4"]],"auction":["Vous : Passe","Adversaire : Passe","Partenaire : 1♥ (3e position)","Adversaire : Passe"],"answer":"1SA","choices":["1♠","2♥","2♣","1SA"]},"SEF-Q685-B-159":{"id":"SEF-Q685-B-159","concept":"drury.suite","stage":2,"nativeRecallKey":"[\"drury.suite\",2,\"2♥\",[\"Vous : Passe\",\"Adversaire : Passe\",\"Partenaire : 1♥\",\"Adversaire : Passe\",\"Vous : 2♣\",\"Adversaire : Passe\",\"Partenaire : 2♦\",\"Adversaire : Passe\"]]","context":"Quelle est votre enchère selon le traitement QPJB décrit dans la séquence ?","explain":"Après 2♣ Drury puis 2♦ d’attente, trois Cœurs : 2♥ précise le soutien. Dans l’accord QPJB, 3♥ en montrerait quatre.","theme":"drury","h":11,"shape":[3,3,4,3],"hand":[["A","7","2"],["R","D","8"],["V","9","6","2"],["V","8","6"]],"auction":["Vous : Passe (premier tour)","Adversaire : Passe","Partenaire : 1♥ (3e position)","Adversaire : Passe","Vous : 2♣ (Drury, fit Cœur)","Adversaire : Passe","Partenaire : 2♦ (enchère d’attente, espoir de manche)","Adversaire : Passe"],"answer":"2♥","choices":["2♥","2SA","3♥","4♥"]},"SEF-Q685-C-006":{"id":"SEF-Q685-C-006","concept":"intervenir.deux_faible","stage":1,"nativeRecallKey":"[\"intervenir.deux_faible\",1,\"Passe\",[\"Adversaire : 2♠\"]]","context":"Vous êtes vulnérables, les adversaires non vulnérables. L’adversaire de droite ouvre ; vous êtes en intervention immédiate. Quelle enchère choisissez-vous ?","explain":"6 H et seulement quatre ♥ → Passe sur 2♠ faible, faute de force et de longueur pour 3♥.","theme":"intervenir","h":6,"shape":[2,4,4,3],"hand":[["9","6"],["D","V","8","3"],["R","9","7","4"],["8","6","2"]],"auction":["Adversaire : 2♠ (faible)"],"answer":"Passe","choices":["3♥","2SA","Contre","Passe"]},"SEF-Q685-C-007":{"id":"SEF-Q685-C-007","concept":"intervenir.deux_faible","stage":1,"nativeRecallKey":"[\"intervenir.deux_faible\",1,\"2♠\",[\"Adversaire : 2♥\"]]","context":"Tous non vulnérables. L’adversaire de droite ouvre ; vous êtes en intervention immédiate. Quelle enchère choisissez-vous ?","explain":"14 H, six beaux ♠ et valeurs utiles à ♦ → 2♠ naturel sans saut sur 2♥ faible.","theme":"intervenir","h":14,"shape":[6,2,2,3],"hand":[["A","R","D","10","8","5"],["9","3"],["A","V"],["7","4","2"]],"auction":["Adversaire : 2♥ (faible)"],"answer":"2♠","choices":["2♠","3♠","2SA","Contre"]},"SEF-Q685-C-015":{"id":"SEF-Q685-C-015","concept":"reponse_inter.base","stage":0,"nativeRecallKey":"[\"reponse_inter.base\",0,\"1SA\",[\"Adversaire : 1♥\",\"Partenaire : 1♠\",\"Adversaire : Passe\"]]","context":"Tous non vulnérables. Votre partenaire est intervenu naturellement, le troisième joueur a passé ; vous êtes le répondant à l’intervention. Quelle enchère choisissez-vous ?","explain":"10 H, deux ♠ et triple arrêt ♥ → 1SA naturel, faute de fit ♠.","theme":"reponse_inter","h":10,"shape":[2,4,3,4],"hand":[["8","2"],["A","R","D","7"],["9","8","3"],["V","7","4","2"]],"auction":["Adversaire : 1♥","Partenaire : 1♠ (intervention)","Adversaire : Passe"],"answer":"1SA","choices":["2♠","2♣","2♦","1SA"]},"SEF-Q685-C-028":{"id":"SEF-Q685-C-028","concept":"intervenir.base","stage":1,"nativeRecallKey":"[\"intervenir.base\",1,\"Contre\",[\"Adversaire : 1♦\"]]","context":"Tous non vulnérables. L’adversaire de droite ouvre ; vous êtes en intervention immédiate. Quelle enchère choisissez-vous ?","explain":"13 H, singleton ♦ et quatre cartes dans chaque couleur libre → Contre d’appel.","theme":"intervenir","h":13,"shape":[4,4,1,4],"hand":[["A","D","8","4"],["R","V","7","5"],["6"],["R","9","4","2"]],"auction":["Adversaire : 1♦"],"answer":"Contre","choices":["1♥","1SA","Contre","1♠"]},"SEF-Q685-C-029":{"id":"SEF-Q685-C-029","concept":"intervenir.base","stage":1,"nativeRecallKey":"[\"intervenir.base\",1,\"Contre\",[\"Adversaire : 1♥\"]]","context":"Tous non vulnérables. L’adversaire de droite ouvre ; vous êtes en intervention immédiate. Quelle enchère choisissez-vous ?","explain":"14 H, doubleton ♥, quatre ♠, quatre ♦ et trois ♣ → Contre d’appel.","theme":"intervenir","h":14,"shape":[4,2,4,3],"hand":[["R","V","8","4"],["7","2"],["A","D","8","3"],["A","9","2"]],"auction":["Adversaire : 1♥"],"answer":"Contre","choices":["1♠","2♦","1SA","Contre"]},"SEF-Q685-C-042":{"id":"SEF-Q685-C-042","concept":"contre.deux_faible","stage":1,"nativeRecallKey":"[\"contre.deux_faible\",1,\"2♠\",[\"Adversaire : 2♥\",\"Partenaire : Contre\",\"Adversaire : Passe\"]]","context":"Tous non vulnérables. Vous répondez au contre d’appel du partenaire ; le troisième joueur a passé. Accord : 2SA mini-cue-bid 8–11 H, forcing un tour, cue-bid de manche au palier de trois. Quelle enchère choisissez-vous ?","explain":"2 H, quatre Piques et aucun arrêt Cœur → 2♠, réponse faible et non forcing, en deçà de la zone intermédiaire.","theme":"contre","h":2,"shape":[4,3,3,3],"hand":[["D","9","8","3"],["8","7","2"],["9","6","4"],["7","5","3"]],"auction":["Adversaire : 2♥ (faible)","Partenaire : Contre (d'appel)","Adversaire : Passe"],"answer":"2♠","choices":["Passe","2♠","2SA","3♣"]},"SEF-Q685-C-069":{"id":"SEF-Q685-C-069","concept":"red.competitif","stage":2,"nativeRecallKey":"[\"red.competitif\",2,\"2♦\",[\"Vous : 1♦\",\"Adversaire : Passe\",\"Partenaire : 1♥\",\"Adversaire : 1♠\"]]","context":"Vous avez ouvert d'une mineure, votre partenaire a répondu et le quatrième joueur intervient à 1♠. Quelle est votre redemande ?","explain":"12 H, six Carreaux, sans arrêt Pique → 2♦ naturel ; 3♦ demanderait plus de force, 1SA une tenue.","theme":"red","h":12,"shape":[2,3,6,2],"hand":[["7","2"],["A","8","3"],["A","R","V","10","9","4"],["8","6"]],"auction":["Vous : 1♦","Adversaire : Passe","Partenaire : 1♥","Adversaire : 1♠"],"answer":"2♦","choices":["3♦","2♦","1SA","2♥"]},"SEF-Q685-C-076":{"id":"SEF-Q685-C-076","concept":"intervenir.deux_faible","stage":1,"nativeRecallKey":"[\"intervenir.deux_faible\",1,\"Passe\",[\"Adversaire : 2♠\"]]","context":"Vous êtes vulnérables, les adversaires non vulnérables. L’adversaire de droite ouvre ; vous êtes en intervention immédiate. Quelle enchère choisissez-vous ?","explain":"7 H, honneurs à ♠ adverse, aucune longue libre → Passe : force insuffisante pour 2SA.","theme":"intervenir","h":7,"shape":[4,2,3,4],"hand":[["R","V","8","3"],["7","2"],["D","9","4"],["V","8","6","2"]],"auction":["Adversaire : 2♠ (faible)"],"answer":"Passe","choices":["3♥","2SA","3♣","Passe"]},"SEF-Q685-C-080":{"id":"SEF-Q685-C-080","concept":"contre.base","stage":0,"nativeRecallKey":"[\"contre.base\",0,\"1♠\",[\"Adversaire : 1♦\",\"Partenaire : Contre\",\"Adversaire : Passe\"]]","context":"Tous non vulnérables. Vous répondez au contre d’appel du partenaire ; le troisième joueur a passé. Quelle enchère choisissez-vous ?","explain":"4 H et quatre Piques. Réponse minimale à 1♠ ; un saut surestimerait la force.","theme":"contre","h":4,"shape":[4,2,3,4],"hand":[["R","V","8","4"],["7","3"],["9","6","5"],["8","7","4","2"]],"auction":["Adversaire : 1♦","Partenaire : Contre (d'appel)","Adversaire : Passe"],"answer":"1♠","choices":["1♠","1♥","2♠","2♣"]},"SEF-Q685-C-095":{"id":"SEF-Q685-C-095","concept":"barrage.ouverture","stage":0,"nativeRecallKey":"[\"barrage.ouverture\",0,\"2♥\",[]]","context":"Tous non vulnérables. Vous êtes donneur en première position. Quelle enchère choisissez-vous ?","explain":"6 H concentrés dans six beaux ♥ RDV1097, sans autre majeure quatrième → 2♥ faible (6–10 H) en première position. Une main d'ouverture au palier de un ne se barre pas à 2♥.","theme":"barrage","h":6,"shape":[2,6,3,2],"hand":[["8","3"],["R","D","V","10","9","7"],["8","6","4"],["7","2"]],"auction":[],"answer":"2♥","choices":["1♥","3♥","2♠","2♥"]},"SEF-Q685-C-097":{"id":"SEF-Q685-C-097","concept":"barrage.ouverture","stage":0,"nativeRecallKey":"[\"barrage.ouverture\",0,\"Passe\",[]]","context":"Vous êtes vulnérables, les adversaires non vulnérables. Vous êtes donneur en première position. Quelle enchère choisissez-vous ?","explain":"7 H hors des six ♥ sans honneur, quatre ♠, vulnérabilité défavorable → Passe plutôt qu'un deux faible trompeur.","theme":"barrage","h":7,"shape":[4,6,2,1],"hand":[["A","R","8","3"],["9","8","6","5","4","2"],["7","2"],["9"]],"auction":[],"answer":"Passe","choices":["3♥","Passe","2♥","1♥"]},"SEF-Q685-C-099":{"id":"SEF-Q685-C-099","concept":"barrage.ouverture","stage":1,"nativeRecallKey":"[\"barrage.ouverture\",1,\"3♠\",[]]","context":"Vous êtes non vulnérables contre vulnérables. Vous êtes donneur en première position. Quelle enchère choisissez-vous ?","explain":"6 H dans sept Piques RDV10987, sans défense annexe : barrage à 3♠ à vulnérabilité favorable.","theme":"barrage","h":6,"shape":[7,2,1,3],"hand":[["R","D","V","10","9","8","7"],["7","2"],["9"],["8","6","4"]],"auction":[],"answer":"3♠","choices":["2♠","1♠","4♠","3♠"]},"SEF-Q685-C-116":{"id":"SEF-Q685-C-116","concept":"reveil.base","stage":0,"nativeRecallKey":"[\"reveil.base\",0,\"Passe\",[\"Adversaire : 1♦\",\"Partenaire : Passe\",\"Adversaire : Passe\"]]","context":"Vous êtes vulnérables, les adversaires non vulnérables. Vous êtes en quatrième position, en réveil après l’ouverture adverse et deux Passe. Quelle enchère choisissez-vous ?","explain":"6 H surtout dans la couleur adverse, sans longue libre ni force pour SA → Passe.","theme":"reveil","h":6,"shape":[3,2,5,3],"hand":[["V","8","3"],["7","2"],["R","D","9","8","4"],["8","6","3"]],"auction":["Adversaire : 1♦","Partenaire : Passe","Adversaire : Passe"],"answer":"Passe","choices":["1SA","Passe","1♥","1♠"]},"SEF-Q685-C-132":{"id":"SEF-Q685-C-132","concept":"competitif.2sa_fitte","stage":1,"nativeRecallKey":"[\"competitif.2sa_fitte\",1,\"2SA\",[\"Partenaire : 1♥\",\"Adversaire : 1♠\"]]","context":"Tous non vulnérables. Votre partenaire ouvre et l’adversaire de droite intervient naturellement. Quelle est votre réponse ?","explain":"12 HLD (10 H + 1 L + 1 D), trois ♥ → 2SA fitté (11–15 HLD), sans arrêt ♠ exigé. Après Contre : Truscott, quatre atouts et 11–12 HLD.","theme":"apres_inter","h":10,"shape":[2,3,5,3],"hand":[["7","3"],["R","8","4"],["A","D","9","7","4"],["V","6","2"]],"auction":["Partenaire : 1♥","Adversaire : 1♠"],"answer":"2SA","choices":["3♥","3SA","2SA","2♥"]},"SEF-Q685-C-133":{"id":"SEF-Q685-C-133","concept":"competitif.2sa_fitte","stage":1,"nativeRecallKey":"[\"competitif.2sa_fitte\",1,\"2SA\",[\"Partenaire : 1♥\",\"Adversaire : 1♠\"]]","context":"Tous non vulnérables. Votre partenaire ouvre et l’adversaire de droite intervient naturellement. Quelle est votre réponse ?","explain":"15 HLD (12 H + 1 L + 2 D), trois ♥ → 2SA fitté, borne haute (11–15 HLD). Après Contre, 2SA Truscott : quatre atouts et 11–12 HLD.","theme":"apres_inter","h":12,"shape":[1,3,4,5],"hand":[["8"],["A","D","7"],["R","V","9","6"],["D","9","7","4","2"]],"auction":["Partenaire : 1♥","Adversaire : 1♠"],"answer":"2SA","choices":["2♥","3♥","3SA","2SA"]},"SEF-Q685-C-140":{"id":"SEF-Q685-C-140","concept":"competitif.2sa_fitte","stage":1,"nativeRecallKey":"[\"competitif.2sa_fitte\",1,\"2SA\",[\"Partenaire : 1♠\",\"Adversaire : 2♦\"]]","context":"Tous non vulnérables. Votre partenaire ouvre et l’adversaire de droite intervient naturellement. Quelle est votre réponse ?","explain":"15 HLD (12 H + 1 L + 2 D), trois ♠ → 2SA fitté, borne haute (11–15 HLD).","theme":"apres_inter","h":12,"shape":[3,4,1,5],"hand":[["A","D","7"],["R","V","9","4"],["7"],["D","9","8","6","4"]],"auction":["Partenaire : 1♠","Adversaire : 2♦"],"answer":"2SA","choices":["3♠","3♦","2SA","2♠"]},"SEF-Q685-C-144":{"id":"SEF-Q685-C-144","concept":"competitif.truscott","stage":1,"nativeRecallKey":"[\"competitif.truscott\",1,\"Surcontre\",[\"Partenaire : 1♠\",\"Adversaire : Contre\"]]","context":"Tous non vulnérables. Votre partenaire ouvre et l’adversaire contre d’appel. Quelle est votre réponse dans le traitement étudié ?","explain":"11 H, trois ♠ → Surcontre positif parmi les choix proposés ; 2SA Truscott demanderait quatre atouts, 2♠ sous-évaluerait la main.","theme":"apres_inter","h":11,"shape":[3,4,3,3],"hand":[["D","8","4"],["A","V","7","3"],["R","V","9"],["8","6","3"]],"auction":["Partenaire : 1♠","Adversaire : Contre"],"answer":"Surcontre","choices":["2SA","1SA","Surcontre","2♠"]},"SEF-Q685-C-145":{"id":"SEF-Q685-C-145","concept":"competitif.truscott","stage":1,"nativeRecallKey":"[\"competitif.truscott\",1,\"Surcontre\",[\"Partenaire : 1♠\",\"Adversaire : Contre\"]]","context":"Tous non vulnérables. Votre partenaire ouvre et l’adversaire contre d’appel. Quelle est votre réponse dans le traitement étudié ?","explain":"13 H, deux ♠ seulement → Surcontre positif (10 H ou plus) ; 2SA Truscott demanderait quatre atouts.","theme":"apres_inter","h":13,"shape":[2,4,4,3],"hand":[["7","2"],["A","R","D","7"],["D","V","9","4"],["V","8","3"]],"auction":["Partenaire : 1♠","Adversaire : Contre"],"answer":"Surcontre","choices":["Surcontre","2♠","2SA","1SA"]},"SEF-Q685-C-156":{"id":"SEF-Q685-C-156","concept":"competitif.sa_adverse","stage":3,"nativeRecallKey":"[\"competitif.sa_adverse\",3,\"2♥\",[\"Partenaire : 1♦\",\"Adversaire : 1SA\"]]","context":"Non vulnérable contre vulnérables, vous n'avez pas passé d'entrée. Votre partenaire ouvre de 1♦ ; l'adversaire intervient naturellement à 1SA. Quelle est votre réponse dans le traitement étudié au QPJB ?","explain":"7 H, six ♥ → 2♥ naturel non forcing pour jouer la partielle ; Contre serait punitif.","theme":"apres_inter","h":7,"shape":[2,6,2,3],"hand":[["7","2"],["A","D","V","10","9","8"],["8","3"],["9","6","4"]],"auction":["Partenaire : 1♦","Adversaire : 1SA (intervention naturelle)"],"answer":"2♥","choices":["Contre","2♥","2♠","2♦"]},"SEF-Q685-C-160":{"id":"SEF-Q685-C-160","concept":"contre.base","stage":0,"nativeRecallKey":"[\"contre.base\",0,\"1♥\",[\"Adversaire : 1♣\",\"Partenaire : Contre\",\"Adversaire : Passe\"]]","context":"Tous non vulnérables. L'adversaire ouvre, le partenaire contre d'appel et le troisième joueur passe. Vous êtes en réponse au contre. Quelle enchère choisissez-vous ?","explain":"5 H et cinq Cœurs → 1♥, réponse minimale sur Contre d’appel suivi de Passe, obligatoire sauf main exceptionnelle de pénalité.","theme":"contre","h":5,"shape":[3,5,2,3],"hand":[["D","8","3"],["R","9","8","6","4"],["7","2"],["9","6","4"]],"auction":["Adversaire : 1♣","Partenaire : Contre","Adversaire : Passe"],"answer":"1♥","choices":["1♥","1♠","2♥","Passe"]},"SEF-Q685-C-163":{"id":"SEF-Q685-C-163","concept":"barrage.ouverture","stage":0,"nativeRecallKey":"[\"barrage.ouverture\",0,\"2♠\",[]]","context":"Vous êtes non vulnérables contre vulnérables. Vous êtes donneur en première position. Quelle enchère choisissez-vous ?","explain":"6 H dans six Piques RDV1084, singleton Cœur et vulnérabilité favorable → 2♠ faible, sans la force d’ouverture de 1♠.","theme":"barrage","h":6,"shape":[6,1,3,3],"hand":[["R","D","V","10","8","4"],["7"],["9","6","3"],["8","5","2"]],"auction":[],"answer":"2♠","choices":["2♠","Passe","1♠","3♠"]},"SEF-Q685-C-164":{"id":"SEF-Q685-C-164","concept":"barrage.ouverture","stage":0,"nativeRecallKey":"[\"barrage.ouverture\",0,\"1♥\",[]]","context":"Tous non vulnérables. Vous êtes donneur en première position. Quelle enchère choisissez-vous ?","explain":"13 H et six Cœurs. Ouverture de 1♥ ; 2♥ faible est limité à 6–10 H.","theme":"barrage","h":13,"shape":[3,6,1,3],"hand":[["A","8","3"],["A","R","D","10","9","8"],["7"],["9","6","4"]],"auction":[],"answer":"1♥","choices":["1♥","Passe","2♥","3♥"]},"SEF-Q685-D-001":{"id":"SEF-Q685-D-001","concept":"forcing.base","stage":0,"nativeRecallKey":"[\"forcing.base\",0,\"2♥\",[\"Partenaire : 1♦\",\"Vous : 1♥\",\"Partenaire : 1♠\"]]","context":"Quelle enchère choisissez-vous ? Les enchères adverses non indiquées sont des Passes.","explain":"8 HL et six ♥ → 2♥, répétition naturelle non forcing ; quatrième couleur forcing ou 2SA exigeraient davantage de force.","theme":"forcing","h":6,"shape":[2,6,2,3],"hand":[["D","7"],["R","10","8","6","4","2"],["9","8"],["V","7","5"]],"auction":["Partenaire : 1♦","Vous : 1♥","Partenaire : 1♠"],"answer":"2♥","choices":["2♣","2♥","2SA","3SA"]},"SEF-Q685-D-011":{"id":"SEF-Q685-D-011","concept":"forcing.troisieme.suite","stage":2,"nativeRecallKey":"[\"forcing.troisieme.suite\",2,\"4♠\",[\"Partenaire : 1♣\",\"Vous : 1♠\",\"Partenaire : 2♣\",\"Vous : 2♦\",\"Partenaire : 2♠\"]]","context":"L'ouvreur est minimum et vous avez écarté le chelem. Quel contrat de manche choisissez-vous ? Les enchères adverses non indiquées sont des Passes.","explain":"13 H, fit Pique 5–3 établi après la troisième couleur forcing → 4♠, face à un ouvreur minimum, sans projet de chelem.","theme":"second","h":13,"shape":[5,3,3,2],"hand":[["D","V","9","8","6"],["A","D","8"],["R","V","7"],["9","2"]],"auction":["Partenaire : 1♣","Vous : 1♠","Partenaire : 2♣","Vous : 2♦ (troisième couleur forcing)","Partenaire : 2♠ (trois cartes à Pique)"],"answer":"4♠","choices":["3♠","4♠","2SA","3♣"]},"SEF-Q685-D-018":{"id":"SEF-Q685-D-018","concept":"fortes.relais","stage":1,"nativeRecallKey":"[\"fortes.relais\",1,\"2♦\",[\"Partenaire : 2♣\"]]","context":"Sur 2♣ fort indéterminé, quelle première réponse ? Les enchères adverses non indiquées sont des Passes.","explain":"0 H et chicane ♦ → 2♦, relais obligatoire sur 2♣ fort indéterminé, sans promesse de force ni de ♦.","theme":"fortes","h":0,"shape":[4,5,0,4],"hand":[["9","8","7","4"],["10","8","6","3","2"],[],["9","7","5","4"]],"auction":["Partenaire : 2♣ (fort indéterminé)"],"answer":"2♦","choices":["Passe","2♦","2♥","2SA"]},"SEF-Q685-D-019":{"id":"SEF-Q685-D-019","concept":"fortes.relais","stage":1,"nativeRecallKey":"[\"fortes.relais\",1,\"2♦\",[\"Partenaire : 2♣\"]]","context":"Quelle réponse immédiate à l'ouverture artificielle ? Les enchères adverses non indiquées sont des Passes.","explain":"18 H → 2♦, relais systématique sur 2♣ fort indéterminé. Les ambitions de chelem s’expriment ensuite.","theme":"fortes","h":18,"shape":[4,4,1,4],"hand":[["A","R","9","6"],["A","D","8","5"],["7"],["R","D","8","6"]],"auction":["Partenaire : 2♣ (fort indéterminé)"],"answer":"2♦","choices":["2SA","2♦","3♦","2♥"]},"SEF-Q685-D-047":{"id":"SEF-Q685-D-047","concept":"multilandy.reponse","stage":1,"nativeRecallKey":"[\"multilandy.reponse\",1,\"2♥\",[\"Adversaire : 1SA\",\"Partenaire : 2♣\",\"Adversaire : Passe\"]]","context":"Votre partenaire intervient à 2♣ Landy sur 1SA adverse ; le troisième joueur passe. Quelle est votre réponse dans le Multi-Landy QPJB ?","explain":"3 H, cinq ♥ face à quatre au moins (neuf atouts minimum) → 2♥ économique ; 2♦ sans préférence nette. Saut préventif selon circonstances.","theme":"multilandy","h":3,"shape":[1,5,4,3],"hand":[["7"],["V","9","8","6","4"],["D","9","7","3"],["8","6","2"]],"auction":["Adversaire : 1SA (15-17 H)","Partenaire : 2♣ (Landy)","Adversaire : Passe"],"answer":"2♥","choices":["2♠","3♥","2♦","2♥"]},"SEF-Q685-D-050":{"id":"SEF-Q685-D-050","concept":"multilandy.reponse","stage":1,"nativeRecallKey":"[\"multilandy.reponse\",1,\"2♦\",[\"Adversaire : 1SA\",\"Partenaire : 2♣\",\"Adversaire : Passe\"]]","context":"Votre partenaire intervient à 2♣ Landy sur 1SA adverse ; le troisième joueur passe. Quelle est votre réponse dans le Multi-Landy QPJB ?","explain":"Majeures 2–2, aucun fit huitième assuré → 2♦ relais demandant la plus longue ; les cinq ♦ ne motivent pas ce code.","theme":"multilandy","h":4,"shape":[2,2,5,4],"hand":[["8","4"],["7","3"],["R","V","9","8","4"],["10","7","6","3"]],"auction":["Adversaire : 1SA (15-17 H)","Partenaire : 2♣ (Landy)","Adversaire : Passe"],"answer":"2♦","choices":["2♥","2♠","2SA","2♦"]},"SEF-Q685-D-057":{"id":"SEF-Q685-D-057","concept":"rubensohl.naturel","stage":0,"nativeRecallKey":"[\"rubensohl.naturel\",0,\"2♣\",[\"Partenaire : 1SA\",\"Adversaire : Contre\"]]","context":"Accord QPJB : réponses usuelles conservées après Contre mineure-majeure artificiel. Les enchères adverses non indiquées sont des Passes.","explain":"10 H, deux majeures quatrièmes → 2♣ Stayman, conservé dans l’accord QPJB sur Contre artificiel mineure–majeure ; Surcontre serait à visée punitive.","theme":"rubensohl","h":10,"shape":[4,4,2,3],"hand":[["A","D","8","4"],["R","10","7","3"],["8","6"],["V","9","7"]],"auction":["Partenaire : 1SA (15–17 H)","Adversaire : Contre (bicolore mineure–majeure)"],"answer":"2♣","choices":["Surcontre","2♣","2♦","2♥"]},"SEF-Q685-D-058":{"id":"SEF-Q685-D-058","concept":"rubensohl.naturel","stage":0,"nativeRecallKey":"[\"rubensohl.naturel\",0,\"2♦\",[\"Partenaire : 1SA\",\"Adversaire : Contre\"]]","context":"Accord QPJB : réponses usuelles conservées après Contre mineure-majeure artificiel. Les enchères adverses non indiquées sont des Passes.","explain":"3 H, six ♥ → 2♦ Texas ♥ de partielle, conservé dans l’accord QPJB sur Contre artificiel ; sur 2♣ Landy, 2♦ serait naturel.","theme":"rubensohl","h":3,"shape":[3,6,1,3],"hand":[["D","8","4"],["V","10","9","6","3","2"],["7"],["9","8","2"]],"auction":["Partenaire : 1SA (15–17 H)","Adversaire : Contre (bicolore mineure–majeure)"],"answer":"2♦","choices":["2♣","2♦","2♥","Surcontre"]},"SEF-Q685-D-070":{"id":"SEF-Q685-D-070","concept":"rubensohl.reponse","stage":1,"nativeRecallKey":"[\"rubensohl.reponse\",1,\"3♠\",[\"Vous : 1SA\",\"Adversaire : 2♥\",\"Partenaire : 3♦\",\"Adversaire : Passe\"]]","context":"Rubensohl : 3♦ Texas impossible forcing de manche. Les enchères adverses non indiquées sont des Passes.","explain":"Quatre ♠ après le Texas impossible → 3♠, majeure libre prioritaire sur 3SA malgré l’arrêt ♥.","theme":"rubensohl","h":17,"shape":[4,3,3,3],"hand":[["R","V","8","3"],["A","R","9"],["A","D","7"],["9","8","4"]],"auction":["Vous : 1SA (15-17 H)","Adversaire : 2♥ (naturel)","Partenaire : 3♦ (Texas impossible : Stayman forcing de manche)","Adversaire : Passe"],"answer":"3♠","choices":["3♠","3SA","4♠","3♥"]},"SEF-Q685-D-077":{"id":"SEF-Q685-D-077","concept":"michaels.intervention","stage":0,"nativeRecallKey":"[\"michaels.intervention\",0,\"2♦\",[\"Adversaire : 1♣\"]]","context":"Intervention directe, vulnérabilité favorable, Michaëls précisés. Les enchères adverses non indiquées sont des Passes.","explain":"Six ♠ et cinq ♥ → 2♦ Michaël précisé sur 1♣ ; une intervention naturelle ne montrerait qu’une majeure.","theme":"michaels","h":10,"shape":[6,5,1,1],"hand":[["R","V","10","9","7","3"],["A","D","9","8","6"],["7"],["8"]],"auction":["Adversaire : 1♣"],"answer":"2♦","choices":["1♥","2♦","2SA","Contre"]},"SEF-Q685-D-080":{"id":"SEF-Q685-D-080","concept":"michaels.intervention","stage":3,"nativeRecallKey":"[\"michaels.intervention\",3,\"2♠\",[\"Adversaire : 1♠\"]]","context":"Intervention directe, non vulnérable contre vulnérables, vous jouez les Michaël précisés. Quelle est votre enchère ?","explain":"♥–♣ 5–5 → 2♠, cue-bid Michaël sur 1♠ ; 3♣ montrerait ♥–♦.","theme":"michaels","h":13,"shape":[1,5,2,5],"hand":[["7"],["A","R","V","10","8"],["8","4"],["R","D","9","7","3"]],"auction":["Adversaire : 1♠"],"answer":"2♠","choices":["2SA","2♥","2♠","3♣"]},"SEF-Q685-D-085":{"id":"SEF-Q685-D-085","concept":"michaels.choix","stage":0,"nativeRecallKey":"[\"michaels.choix\",0,\"1♠\",[\"Adversaire : 1♥\"]]","context":"Votre adversaire ouvre de 1♥. Quelle intervention décrit votre main ?","explain":"13 H, six ♠ et quatre ♦ → 1♠ naturel ; Michaël exige au moins 5–5 et un saut faible masquerait la force.","theme":"michaels","h":13,"shape":[6,1,4,2],"hand":[["A","R","V","9","8","6"],["7"],["A","V","7","3"],["8","4"]],"auction":["Adversaire : 1♥"],"answer":"1♠","choices":["1♠","2♥","3♣","2SA"]},"SEF-Q685-D-087":{"id":"SEF-Q685-D-087","concept":"michaels.reponse","stage":1,"nativeRecallKey":"[\"michaels.reponse\",1,\"2♥\",[\"Adversaire : 1♣\",\"Partenaire : 2♦\",\"Adversaire : Passe\"]]","context":"Quelle préférence simple sans ambition de manche ? Les enchères adverses non indiquées sont des Passes.","explain":"3 H, cinq ♥ et un ♠ : dix atouts ♥ au moins → 2♥, préférence économique demandée ; saut préventif discutable selon vulnérabilité et accords.","theme":"michaels","h":3,"shape":[1,5,4,3],"hand":[["7"],["D","10","8","6","3"],["V","9","8","4"],["9","6","2"]],"auction":["Adversaire : 1♣","Partenaire : 2♦ (Michaël précisé)","Adversaire : Passe"],"answer":"2♥","choices":["3♥","3♠","2♥","2♠"]},"SEF-Q685-D-088":{"id":"SEF-Q685-D-088","concept":"michaels.reponse","stage":1,"nativeRecallKey":"[\"michaels.reponse\",1,\"2♠\",[\"Adversaire : 1♦\",\"Partenaire : 2♦\",\"Adversaire : Passe\"]]","context":"Quelle préférence économique ? Les enchères adverses non indiquées sont des Passes.","explain":"Cinq ♠ et un ♥ : dix atouts ♠ au moins → 2♠, préférence économique demandée ; un saut préventif dépend notamment de la vulnérabilité.","theme":"michaels","h":3,"shape":[5,1,4,3],"hand":[["V","9","8","6","4"],["7"],["9","7","5","3"],["D","8","2"]],"auction":["Adversaire : 1♦","Partenaire : 2♦ (Michaël précisé)","Adversaire : Passe"],"answer":"2♠","choices":["3♠","2♥","2♠","3♥"]},"SEF-Q685-D-090":{"id":"SEF-Q685-D-090","concept":"michaels.reponse","stage":1,"nativeRecallKey":"[\"michaels.reponse\",1,\"3♥\",[\"Adversaire : 1♠\",\"Partenaire : 2♠\",\"Adversaire : Passe\"]]","context":"Quelle préférence simple dans l'accord Michaëls précisés ? Les enchères adverses non indiquées sont des Passes.","explain":"Cinq ♥ et trois ♣ : dix atouts ♥ au moins → 3♥, préférence simple, non une invitation.","theme":"michaels","h":3,"shape":[3,5,2,3],"hand":[["V","8","4"],["D","10","9","6","3"],["7","2"],["9","6","3"]],"auction":["Adversaire : 1♠","Partenaire : 2♠ (Michaël précisé)","Adversaire : Passe"],"answer":"3♥","choices":["3♣","3♥","4♥","2SA"]},"SEF-Q685-D-098":{"id":"SEF-Q685-D-098","concept":"chelem.cles","stage":0,"nativeRecallKey":"[\"chelem.cles\",0,\"5♣\",[\"Partenaire : 4SA\"]]","context":"Atout Pique agréé. Répondez au Blackwood 5 clés 30–41. Les enchères adverses non indiquées sont des Passes.","explain":"Atout Pique : aucun As ni ♠R → 5♣ (0 ou 3 clés). La Dame d’atout n’est pas une clé.","theme":"chelem","h":9,"shape":[4,3,3,3],"hand":[["D","V","8","4"],["R","9","2"],["D","7","5"],["V","8","3"]],"auction":["Partenaire : 4SA (Blackwood 5 clés)"],"answer":"5♣","choices":["5♦","5♥","5♠","5♣"]},"SEF-Q685-D-100":{"id":"SEF-Q685-D-100","concept":"chelem.cles","stage":0,"nativeRecallKey":"[\"chelem.cles\",0,\"5♦\",[\"Partenaire : 4SA\"]]","context":"Atout Pique agréé. Répondez au Blackwood 5 clés 30–41. Les enchères adverses non indiquées sont des Passes.","explain":"Seul ♦A compte comme clé à l’atout Pique ; ♥R est annexe → 5♦ (1 ou 4 clés).","theme":"chelem","h":11,"shape":[5,2,3,3],"hand":[["D","10","9","7","6"],["R","8"],["A","4","2"],["D","8","3"]],"auction":["Partenaire : 4SA (Blackwood 5 clés)"],"answer":"5♦","choices":["5♠","5♣","5♦","5♥"]},"SEF-Q685-D-101":{"id":"SEF-Q685-D-101","concept":"chelem.cles","stage":0,"nativeRecallKey":"[\"chelem.cles\",0,\"5♦\",[\"Partenaire : 4SA\"]]","context":"Atout Cœur agréé. Répondez au Blackwood 5 clés 30–41. Les enchères adverses non indiquées sont des Passes.","explain":"Quatre clés (♠A, ♦A, ♣A, ♥R, atout Cœur) → 5♦ (1 ou 4).","theme":"chelem","h":18,"shape":[3,5,2,3],"hand":[["A","D","8"],["R","V","9","7","6"],["A","7"],["A","8","4"]],"auction":["Partenaire : 4SA (Blackwood 5 clés)"],"answer":"5♦","choices":["5♣","5♦","5♥","5♠"]},"SEF-Q685-D-106":{"id":"SEF-Q685-D-106","concept":"chelem.controles","stage":0,"nativeRecallKey":"[\"chelem.controles\",0,\"4♦\",[\"Partenaire : 1♠\",\"Adversaire : Passe\",\"Vous : 3♠\",\"Adversaire : Passe\",\"Partenaire : 4♣\",\"Adversaire : Passe\"]]","context":"Atout Pique fixé. Le partenaire a annoncé son contrôle Trèfle : quelle enchère de contrôle faites-vous ? Les enchères adverses non indiquées sont des Passes.","explain":"As de Carreau, contrôle du premier tour. 4♦ annonce le contrôle le plus économique.","theme":"chelem","h":8,"shape":[4,2,4,3],"hand":[["D","V","9","4"],["7","6"],["A","9","8","5"],["V","7","2"]],"auction":["Partenaire : 1♠","Adversaire : Passe","Vous : 3♠ (soutien avec quatre atouts)","Adversaire : Passe","Partenaire : 4♣ (contrôle Trèfle, exploration du chelem)","Adversaire : Passe"],"answer":"4♦","choices":["4♥","4♠","4SA","4♦"]},"SEF-Q685-D-109":{"id":"SEF-Q685-D-109","concept":"chelem.controles","stage":0,"nativeRecallKey":"[\"chelem.controles\",0,\"4♦\",[\"Partenaire : 1♠\",\"Adversaire : Passe\",\"Vous : 3♠\",\"Adversaire : Passe\",\"Partenaire : 4♣\",\"Adversaire : Passe\"]]","context":"Atout Pique fixé. Quelle annonce de contrôle économique ? Les enchères adverses non indiquées sont des Passes.","explain":"Chicane Carreau, contrôle du premier tour à l’atout Pique. 4♦ est prioritaire.","theme":"chelem","h":6,"shape":[4,4,0,5],"hand":[["R","9","8","6"],["D","8","7","5"],[],["V","10","9","8","3"]],"auction":["Partenaire : 1♠","Adversaire : Passe","Vous : 3♠ (soutien avec quatre atouts)","Adversaire : Passe","Partenaire : 4♣ (contrôle Trèfle, exploration du chelem)","Adversaire : Passe"],"answer":"4♦","choices":["4♦","4♥","4♠","4SA"]},"SEF-Q685-D-111":{"id":"SEF-Q685-D-111","concept":"chelem.controles","stage":0,"nativeRecallKey":"[\"chelem.controles\",0,\"4♥\",[\"Partenaire : 1♠\",\"Adversaire : Passe\",\"Vous : 3♠\",\"Adversaire : Passe\",\"Partenaire : 4♣\",\"Adversaire : Passe\"]]","context":"Atout Pique fixé. Poursuivez les contrôles de façon économique. Les enchères adverses non indiquées sont des Passes.","explain":"Roi de Cœur (contrôle du deuxième tour), mais ♦DV94 sans contrôle → 4♥, en sautant 4♦.","theme":"chelem","h":9,"shape":[4,2,4,3],"hand":[["D","10","8","6"],["R","8"],["D","V","9","4"],["V","7","2"]],"auction":["Partenaire : 1♠","Adversaire : Passe","Vous : 3♠ (soutien avec quatre atouts)","Adversaire : Passe","Partenaire : 4♣ (contrôle Trèfle, exploration du chelem)","Adversaire : Passe"],"answer":"4♥","choices":["4♠","4SA","4♦","4♥"]},"SEF-Q685-D-118":{"id":"SEF-Q685-D-118","concept":"chelem.splinter","stage":1,"nativeRecallKey":"[\"chelem.splinter\",1,\"4♦\",[\"Partenaire : 1♠\"]]","context":"Vous souhaitez décrire votre soutien de manche en une enchère. Quel soutien convient le mieux ? Les enchères adverses non indiquées sont des Passes.","explain":"11 H, quatre Piques et singleton Carreau → 4♦ Splinter, valeurs de manche réévaluées et courte, non longueur.","theme":"chelem","h":11,"shape":[4,4,1,4],"hand":[["R","V","8","6"],["A","D","8","4"],["7"],["V","9","8","3"]],"auction":["Partenaire : 1♠"],"answer":"4♦","choices":["4♠","4♦","2SA","3♠"]},"SEF-Q685-D-156":{"id":"SEF-Q685-D-156","concept":"fortes.ouverture","stage":0,"nativeRecallKey":"[\"fortes.ouverture\",0,\"2♣\",[]]","context":"Vous êtes donneur. Choisissez l’ouverture selon la force régulière. Les enchères adverses non indiquées sont des Passes.","explain":"23 H réguliers → 2♣ fort indéterminé, puis 2SA. L’ouverture de 2SA est limitée à 20–21 H.","theme":"fortes","h":23,"shape":[3,3,4,3],"hand":[["A","R","D"],["A","V","8"],["R","D","V","7"],["R","8","3"]],"auction":[],"answer":"2♣","choices":["2SA","1♥","2♣","2♦"]},"SEF-Q685-D-161":{"id":"SEF-Q685-D-161","concept":"fortes.redemande","stage":2,"nativeRecallKey":"[\"fortes.redemande\",2,\"2SA\",[\"Vous : 2♣\",\"Partenaire : 2♦\"]]","context":"Quelle redemande économique décrit votre force régulière ? Les enchères adverses non indiquées sont des Passes.","explain":"23 H réguliers : redemande de 2SA après 2♣–2♦ (22–23 H).","theme":"fortes","h":23,"shape":[3,3,4,3],"hand":[["A","R","8"],["A","D","7"],["A","R","V","9"],["D","8","3"]],"auction":["Vous : 2♣ (fort indéterminé)","Partenaire : 2♦ (relais)"],"answer":"2SA","choices":["2SA","3SA","2♥","3♣"]},"SEF-Q685-D-162":{"id":"SEF-Q685-D-162","concept":"fortes.redemande","stage":2,"nativeRecallKey":"[\"fortes.redemande\",2,\"2SA\",[\"Vous : 2♦\",\"Partenaire : 2♥\"]]","context":"Quelle redemande naturelle et économique ? Les enchères adverses non indiquées sont des Passes.","explain":"24 H réguliers : redemande de 2SA après 2♦ forcing de manche et 2♥ négatif. La manche reste obligatoire.","theme":"fortes","h":24,"shape":[3,3,4,3],"hand":[["A","R","D"],["A","R","8"],["A","D","9","7"],["D","8","3"]],"auction":["Vous : 2♦ (forcing de manche)","Partenaire : 2♥ (réponse négative, sans As)"],"answer":"2SA","choices":["2SA","3♦","3SA","2♠"]},"SEF-Q685-D-170":{"id":"SEF-Q685-D-170","concept":"sa.gambling","stage":3,"nativeRecallKey":"[\"sa.gambling\",3,\"Passe\",[\"Vous : 3SA\",\"Adversaire : Passe\",\"Partenaire : 4♣\",\"Adversaire : Passe\"]]","context":"Vous avez ouvert 3SA Gambling en première position. Le partenaire annonce 4♣ passe ou corrige. Quelle est votre enchère ? Les enchères adverses non indiquées sont des Passes. Accord QPJB : mineure maîtresse d’au moins sept cartes.","explain":"Huit Trèfles maîtres : Passe sur 4♣ passe-ou-corrige. L’accord QPJB autorise une mineure maîtresse de sept cartes ou plus.","theme":"sa","h":10,"shape":[1,3,1,8],"hand":[["7"],["9","8","6"],["7"],["A","R","D","V","10","9","8","7"]],"auction":["Vous : 3SA (gambling)","Adversaire : Passe","Partenaire : 4♣ (passe ou corrige)","Adversaire : Passe"],"answer":"Passe","choices":["4♦","4♥","4SA","Passe"]},"SEF-V3-006-3":{"id":"SEF-V3-006-3","concept":"sa1.stayman.suite","stage":2,"nativeRecallKey":"[\"sa1.stayman.suite\",2,\"3SA\",[\"Partenaire : 1SA\",\"Vous : 2♣\",\"Partenaire : 2♦\"]]","context":"Ton partenaire a ouvert de 1SA, tu as utilisé le Stayman. Quelle est maintenant ton enchère ?","explain":"11 H, 26–28 H cumulés et aucun fit majeur après 2♦ au Stayman → 3SA, non 2SA propositionnel.","theme":"stayman","h":11,"shape":[4,3,3,3],"hand":[["R","9","5","4"],["A","V","3"],["D","4","3"],["V","7","2"]],"auction":["Partenaire : 1SA","Vous : 2♣","Partenaire : 2♦"],"answer":"3SA","choices":["Passe","3SA","3♥","2SA"]},"SEF-V3-008-2":{"id":"SEF-V3-008-2","concept":"sa1.stayman.suite","stage":2,"nativeRecallKey":"[\"sa1.stayman.suite\",2,\"3SA\",[\"Partenaire : 1SA\",\"Vous : 2♣\",\"Partenaire : 2♦\"]]","context":"Ton partenaire a ouvert de 1SA, tu as utilisé le Stayman. Quelle est maintenant ton enchère ?","explain":"11 H, 26–28 H cumulés et aucun fit ♥ après 2♦ au Stayman → 3SA.","theme":"stayman","h":11,"shape":[3,4,3,3],"hand":[["R","D","8"],["D","10","9","7"],["6","5","4"],["A","9","7"]],"auction":["Partenaire : 1SA","Vous : 2♣","Partenaire : 2♦"],"answer":"3SA","choices":["2SA","3SA","Passe","3♥"]},"SEF-V3-018-1":{"id":"SEF-V3-018-1","concept":"sa1.texas.suite","stage":2,"nativeRecallKey":"[\"sa1.texas.suite\",2,\"4♥\",[\"Partenaire : 1SA\",\"Vous : 2♦\",\"Partenaire : 2♥\"]]","context":"Votre partenaire a ouvert de 1SA (15–17 H). Vous avez fait un Texas à 2♦ pour les Cœurs, rectifié par l'ouvreur à 2♥. Quelle est votre deuxième enchère ?","explain":"11 H et six ♥ face à 15–17 H réguliers → 4♥, au moins huit atouts et valeurs de manche.","theme":"stayman","h":11,"shape":[3,6,2,2],"hand":[["10","9","6"],["A","R","10","8","7","6"],["R","7"],["V","3"]],"auction":["Partenaire : 1SA","Vous : 2♦","Partenaire : 2♥"],"answer":"4♥","choices":["4♥","2SA","Passe","3SA"]},"SEF-V3-024-1":{"id":"SEF-V3-024-1","concept":"sa2.stayman.suite","stage":2,"nativeRecallKey":"[\"sa2.stayman.suite\",2,\"4♠\",[\"Partenaire : 2SA\",\"Vous : 3♣\",\"Partenaire : 3♠\"]]","context":"Après ton Stayman sur 2SA, le partenaire a répondu. Que décides-tu ?","explain":"6 H face à 20–21 H et fit ♠ 4–4 après le Stayman → 4♠.","theme":"stayman","h":6,"shape":[4,3,3,3],"hand":[["D","V","7","4"],["D","8","2"],["V","10","3"],["9","6","2"]],"auction":["Partenaire : 2SA","Vous : 3♣","Partenaire : 3♠"],"answer":"4♠","choices":["4SA","4♠","Passe","3SA"]},"SEF-V3-027-2":{"id":"SEF-V3-027-2","concept":"intervenir.base","stage":0,"nativeRecallKey":"[\"intervenir.base\",0,\"1♥\",[\"Adversaire : 1♣\"]]","context":"Votre adversaire de droite ouvre de 1♣. Vous êtes en deuxième position. Quelle est votre enchère selon le SEF ?","explain":"12 H et cinq ♥ (13 HL) → 1♥ naturel, plus précis que Contre d’appel.","theme":"intervenir","h":12,"shape":[3,5,3,2],"hand":[["R","6","3"],["R","V","10","6","2"],["A","V","10"],["8","6"]],"auction":["Adversaire : 1♣"],"answer":"1♥","choices":["Passe","1♥","1SA","Contre"]},"SEF-V3-028-1":{"id":"SEF-V3-028-1","concept":"intervenir.base","stage":0,"nativeRecallKey":"[\"intervenir.base\",0,\"1♥\",[\"Adversaire : 1♣\"]]","context":"Votre adversaire de droite ouvre de 1♣. Vous êtes en deuxième position. Quelle est votre enchère selon le SEF ?","explain":"14 H et cinq ♥ (15 HL) → 1♥ naturel. Malgré l’arrêt ♣, 1SA exige 16–18 HL ; deux ♠ gênent Contre.","theme":"intervenir","h":14,"shape":[2,5,3,3],"hand":[["A","4"],["D","V","9","7","5"],["D","9","2"],["R","D","9"]],"auction":["Adversaire : 1♣"],"answer":"1♥","choices":["1♥","1SA","Passe","Contre"]},"SEF-V3-047-4":{"id":"SEF-V3-047-4","concept":"intervenir.base","stage":1,"nativeRecallKey":"[\"intervenir.base\",1,\"Contre\",[\"Adversaire : 1♣\"]]","context":"Votre adversaire de droite ouvre de 1♣. Vous êtes en intervention directe, en deuxième position. Quelle est votre enchère selon le SEF ?","explain":"12 H, singleton ♣ et quatre cartes dans chaque couleur libre → Contre d’appel, choix du fit par le partenaire.","theme":"intervenir","h":12,"shape":[4,4,4,1],"hand":[["A","9","8","6"],["A","R","V","9"],["9","8","5","4"],["3"]],"auction":["Adversaire : 1♣"],"answer":"Contre","choices":["1SA","2♣","Contre","Passe"]},"SEF-V3-049-2":{"id":"SEF-V3-049-2","concept":"intervenir.base","stage":1,"nativeRecallKey":"[\"intervenir.base\",1,\"Contre\",[\"Adversaire : 1♥\"]]","context":"Votre adversaire de droite ouvre de 1♥. Vous êtes en deuxième position. Quelle est votre enchère selon le SEF ?","explain":"12 H, singleton ♥ et quatre cartes dans chaque couleur libre → Contre d’appel.","theme":"intervenir","h":12,"shape":[4,1,4,4],"hand":[["R","7","5","2"],["R"],["A","8","5","2"],["D","7","6","3"]],"auction":["Adversaire : 1♥"],"answer":"Contre","choices":["Contre","1SA","2♣","Passe"]},"SEF-V3-050-1":{"id":"SEF-V3-050-1","concept":"intervenir.base","stage":1,"nativeRecallKey":"[\"intervenir.base\",1,\"Contre\",[\"Adversaire : 1♠\"]]","context":"Votre adversaire de droite ouvre de 1♠. Vous êtes en deuxième position. Quelle est votre enchère selon le SEF ?","explain":"12 H, singleton ♠ et quatre cartes dans chaque couleur libre → Contre d’appel.","theme":"intervenir","h":12,"shape":[1,4,4,4],"hand":[["8"],["R","10","7","4"],["A","D","9","8"],["R","9","6","2"]],"auction":["Adversaire : 1♠"],"answer":"Contre","choices":["Contre","2♣","Passe","1SA"]},"SEF-V3-051-3":{"id":"SEF-V3-051-3","concept":"intervenir.base","stage":0,"nativeRecallKey":"[\"intervenir.base\",0,\"Passe\",[\"Adversaire : 1♥\"]]","context":"Votre adversaire de droite ouvre de 1♥. Vous êtes en deuxième position. Quelle est votre enchère selon le SEF ?","explain":"4 H et quatre petits ♠ → Passe, force et longueur insuffisantes pour intervenir.","theme":"intervenir","h":4,"shape":[4,2,4,3],"hand":[["10","6","4","3"],["8","2"],["R","10","4","2"],["V","4","2"]],"auction":["Adversaire : 1♥"],"answer":"Passe","choices":["Passe","Contre","1♠","1SA"]},"SEF-V3-057-1":{"id":"SEF-V3-057-1","concept":"contre.base","stage":0,"nativeRecallKey":"[\"contre.base\",0,\"1♥\",[\"Adversaire : 1♣\",\"Partenaire : Contre\",\"Adversaire : Passe\"]]","context":"Le partenaire a contré d’appel, et l’adversaire suivant a passé. Tu dois choisir une enchère.","explain":"3 H et quatre Cœurs → 1♥, priorité à la majeure au palier minimal ; réponse au Contre obligatoire sauf transformation punitive.","theme":"contre","h":3,"shape":[3,4,4,2],"hand":[["V","10","3"],["D","7","4","3"],["10","8","7","6"],["9","6"]],"auction":["Adversaire : 1♣","Partenaire : Contre","Adversaire : Passe"],"answer":"1♥","choices":["2♥","1♥","1SA","Passe"]},"SEF-V3-060-2":{"id":"SEF-V3-060-2","concept":"contre.base","stage":0,"nativeRecallKey":"[\"contre.base\",0,\"1♠\",[\"Adversaire : 1♦\",\"Partenaire : Contre\",\"Adversaire : Passe\"]]","context":"Le partenaire a contré d’appel, et l’adversaire suivant a passé. Tu dois choisir une enchère.","explain":"2 H et quatre Piques → 1♠, réponse obligatoire, priorité à la majeure ; deux petits Carreaux ne permettent pas de punir.","theme":"contre","h":2,"shape":[4,3,2,4],"hand":[["10","8","7","4"],["10","8","6"],["5","3"],["D","9","5","3"]],"auction":["Adversaire : 1♦","Partenaire : Contre","Adversaire : Passe"],"answer":"1♠","choices":["Passe","1♠","1SA","2♠"]},"SEF-V3-068-4":{"id":"SEF-V3-068-4","concept":"contre.base","stage":1,"nativeRecallKey":"[\"contre.base\",1,\"2♠\",[\"Adversaire : 1♦\",\"Partenaire : Contre\",\"Adversaire : Passe\"]]","context":"Le partenaire a contré d’appel, et l’adversaire suivant a passé. Tu dois choisir une enchère.","explain":"10 H et quatre Piques : réponse avec saut à 2♠ (8–10 H).","theme":"contre","h":10,"shape":[4,3,2,4],"hand":[["D","V","10","6"],["V","7","4"],["5","2"],["A","D","7","4"]],"auction":["Adversaire : 1♦","Partenaire : Contre","Adversaire : Passe"],"answer":"2♠","choices":["1♠","3♠","1SA","2♠"]},"SEF-V3-074-2":{"id":"SEF-V3-074-2","concept":"apres_inter.base","stage":0,"nativeRecallKey":"[\"apres_inter.base\",0,\"2♥\",[\"Partenaire : 1♥\",\"Adversaire : 1♠\"]]","context":"Votre partenaire ouvre de 1♥, puis l'adversaire de droite intervient par 1♠. Quelle est votre réponse selon le SEF ?","explain":"Trois Cœurs et 10 HLD (9 H + 1 D à Pique) → 2♥, soutien simple (6–10 HLD après intervention). 2SA fitté : 11–15 HLD.","theme":"apres_inter","h":9,"shape":[2,3,4,4],"hand":[["9","8"],["10","7","5"],["A","R","6","3"],["D","10","8","2"]],"auction":["Partenaire : 1♥","Adversaire : 1♠"],"answer":"2♥","choices":["2♥","2♣","Passe","2SA"]},"SEF-V3-075-2":{"id":"SEF-V3-075-2","concept":"apres_inter.base","stage":0,"nativeRecallKey":"[\"apres_inter.base\",0,\"2♥\",[\"Partenaire : 1♥\",\"Adversaire : 1♠\"]]","context":"Votre partenaire ouvre de 1♥, puis l'adversaire de droite intervient par 1♠. Quelle est votre réponse selon le SEF ?","explain":"Trois Cœurs et 9 HLD (6 H + 1 L à Carreau + 2 D à Pique) → 2♥, soutien simple (6–10 HLD après intervention).","theme":"apres_inter","h":6,"shape":[1,3,5,4],"hand":[["2"],["8","4","2"],["R","10","9","6","5"],["R","10","8","7"]],"auction":["Partenaire : 1♥","Adversaire : 1♠"],"answer":"2♥","choices":["2♣","2SA","2♥","Passe"]},"SEF-V3-080-1":{"id":"SEF-V3-080-1","concept":"apres_inter.base","stage":0,"nativeRecallKey":"[\"apres_inter.base\",0,\"2♠\",[\"Partenaire : 1♠\",\"Adversaire : 2♥\"]]","context":"Le partenaire a ouvert, puis l’adversaire de droite est intervenu. Quelle réponse choisis-tu ?","explain":"Trois Piques et 8 HLD (7 H + 1 D à Cœur) → 2♠, soutien simple (6–10 HLD).","theme":"apres_inter","h":7,"shape":[3,2,4,4],"hand":[["7","5","3"],["10","5"],["A","10","9","4"],["R","10","8","6"]],"auction":["Partenaire : 1♠","Adversaire : 2♥"],"answer":"2♠","choices":["Passe","2♠","3♣","2SA"]},"SEF-V3-081-3":{"id":"SEF-V3-081-3","concept":"competitif.2sa_fitte","stage":1,"nativeRecallKey":"[\"competitif.2sa_fitte\",1,\"2SA\",[\"Partenaire : 1♥\",\"Adversaire : 1♠\"]]","context":"Votre partenaire ouvre de 1♥, puis l'adversaire de droite intervient par 1♠. Quelle est votre réponse selon le SEF ?","explain":"14 HLD (11 H + 1 L + 2 D), trois ♥ → 2SA fitté (11–15 HLD). 3♥ montrerait quatre atouts ; le singleton ♠ n'est pas un arrêt.","theme":"apres_inter","h":11,"shape":[1,3,5,4],"hand":[["9"],["R","8","4"],["R","D","10","5","4"],["D","V","7","5"]],"auction":["Partenaire : 1♥","Adversaire : 1♠"],"answer":"2SA","choices":["3♥","3SA","2SA","Passe"]},"SEF-V3-091-1":{"id":"SEF-V3-091-1","concept":"barrage.ouverture","stage":0,"nativeRecallKey":"[\"barrage.ouverture\",0,\"2♥\",[]]","context":"Tu es donneur, en première position. Quelle est ton ouverture ?","explain":"8 H, six Cœurs ADV763, sans autre majeure quatrième ni deux gros honneurs extérieurs → 2♥ faible (6–10 H).","theme":"barrage","h":8,"shape":[2,6,3,2],"hand":[["9","2"],["A","D","V","7","6","3"],["V","5","2"],["6","4"]],"auction":[],"answer":"2♥","choices":["Passe","3♥","1♥","2♥"]},"SEF-V3-091-2":{"id":"SEF-V3-091-2","concept":"barrage.ouverture","stage":0,"nativeRecallKey":"[\"barrage.ouverture\",0,\"2♥\",[]]","context":"Tu es donneur, en première position. Quelle est ton ouverture ?","explain":"10 H, six Cœurs ADV872, sans autre majeure quatrième ni deux gros honneurs extérieurs → 2♥ faible (6–10 H).","theme":"barrage","h":10,"shape":[2,6,3,2],"hand":[["10","4"],["A","D","V","8","7","2"],["R","8","3"],["8","2"]],"auction":[],"answer":"2♥","choices":["2♥","3♥","Passe","1♥"]},"SEF-V3-094-1":{"id":"SEF-V3-094-1","concept":"barrage.ouverture","stage":0,"nativeRecallKey":"[\"barrage.ouverture\",0,\"1♥\",[]]","context":"Tu es donneur, en première position. Quelle est ton ouverture ?","explain":"14 H et six Cœurs → 1♥ constructif, au-dessus des 6–10 H du deux faible.","theme":"barrage","h":14,"shape":[3,6,2,2],"hand":[["R","5","2"],["A","D","V","10","7","5"],["A","7"],["7","2"]],"auction":[],"answer":"1♥","choices":["Passe","3♥","1♥","2♥"]},"SEF-V3-095-1":{"id":"SEF-V3-095-1","concept":"barrage.ouverture","stage":0,"nativeRecallKey":"[\"barrage.ouverture\",0,\"2♠\",[]]","context":"Tu es donneur, en première position. Quelle est ton ouverture ?","explain":"7 H, six Piques RDV763, sans autre majeure quatrième ni deux gros honneurs extérieurs → 2♠ faible (6–10 H).","theme":"barrage","h":7,"shape":[6,2,3,2],"hand":[["R","D","V","7","6","3"],["10","3"],["9","5","2"],["V","3"]],"auction":[],"answer":"2♠","choices":["2♠","Passe","3♠","1♠"]},"SEF-V4-001-1":{"id":"SEF-V4-001-1","concept":"apres_fit.base","stage":0,"nativeRecallKey":"[\"apres_fit.base\",0,\"Passe\",[\"Vous : 1♥\",\"Partenaire : 2♥\"]]","context":"Vous avez ouvert 1♥ et votre partenaire vous a soutenu à 2♥ (soutien simple : environ 6–10 HLD). Avec 12 H et une main 3-5-3-2, quelle est votre redemande ?","explain":"12 H réguliers et cinq Cœurs → Passe sur le soutien simple (ouverture minimum).","theme":"apres_fit","h":12,"shape":[3,5,3,2],"hand":[["A","V","9"],["A","D","8","6","2"],["V","6","3"],["10","7"]],"auction":["Vous : 1♥","Partenaire : 2♥"],"answer":"Passe","choices":["2SA","Passe","3♥","4♥"]},"SEF-V4-003-3":{"id":"SEF-V4-003-3","concept":"apres_fit.base","stage":0,"nativeRecallKey":"[\"apres_fit.base\",0,\"Passe\",[\"Vous : 1♥\",\"Partenaire : 2♥\"]]","context":"Vous avez ouvert 1♥ et votre partenaire vous a soutenu à 2♥ (soutien simple : environ 6–10 HLD). Avec 12 H et une main 3-5-2-3, quelle est votre redemande ?","explain":"12 H, cinq Cœurs moyens et un doubleton Carreau → Passe sur le soutien simple : ouverture minimum.","theme":"apres_fit","h":12,"shape":[3,5,2,3],"hand":[["8","4","2"],["D","V","9","8","4"],["A","V"],["R","V","7"]],"auction":["Vous : 1♥","Partenaire : 2♥"],"answer":"Passe","choices":["Passe","4♥","3♥","2SA"]},"SEF-V4-044-1":{"id":"SEF-V4-044-1","concept":"reponse_inter.base","stage":0,"nativeRecallKey":"[\"reponse_inter.base\",0,\"1SA\",[\"Adversaire : 1♥\",\"Partenaire : 1♠\",\"Adversaire : Passe\"]]","context":"L'adversaire ouvre de 1♥, votre partenaire intervient à 1♠, puis l'adversaire suivant passe. Quelle est votre réponse selon le SEF ?","explain":"9 H, deux ♠ et ♥AV6 → 1SA naturel non forcing, avec arrêt ♥ et sans fit majeur.","theme":"reponse_inter","h":9,"shape":[2,3,4,4],"hand":[["A","8"],["A","V","6"],["10","8","7","5"],["10","8","6","2"]],"auction":["Adversaire : 1♥","Partenaire : 1♠ (intervention)","Adversaire : Passe"],"answer":"1SA","choices":["1SA","Passe","3♠","2♠"]},"SEF-V4-048-1":{"id":"SEF-V4-048-1","concept":"reveil.base","stage":0,"nativeRecallKey":"[\"reveil.base\",0,\"1♥\",[\"Adversaire : 1♣\",\"Partenaire : Passe\",\"Adversaire : Passe\"]]","context":"Votre adversaire de gauche ouvre de 1♣. Votre partenaire passe, puis l'autre adversaire passe. Vous êtes en position de réveil : quelle est votre enchère ?","explain":"11 HL et cinq ♥ → 1♥ naturel en réveil (8–13 HL). Le partenaire peut avoir des valeurs sans avoir pu intervenir.","theme":"reveil","h":10,"shape":[3,5,3,2],"hand":[["9","8","4"],["A","D","9","3","2"],["9","3","2"],["A","5"]],"auction":["Adversaire : 1♣","Partenaire : Passe","Adversaire : Passe"],"answer":"1♥","choices":["1SA","Passe","1♥","Contre"]},"SEF-V4-066-1":{"id":"SEF-V4-066-1","concept":"reveil.base","stage":0,"nativeRecallKey":"[\"reveil.base\",0,\"Passe\",[\"Adversaire : 1♦\",\"Partenaire : Passe\",\"Adversaire : Passe\"]]","context":"Votre adversaire de gauche ouvre de 1♦. Votre partenaire passe, puis l'autre adversaire passe. Vous êtes en position de réveil : quelle est votre enchère ?","explain":"3 H, main régulière sans cinquième → Passe, aucun réveil justifié.","theme":"reveil","h":3,"shape":[3,3,4,3],"hand":[["8","6","3"],["10","9","4"],["10","7","6","4"],["R","10","8"]],"auction":["Adversaire : 1♦","Partenaire : Passe","Adversaire : Passe"],"answer":"Passe","choices":["1♥","1SA","Passe","Contre"]},"SEF-V4-084-1":{"id":"SEF-V4-084-1","concept":"roudi.reponse","stage":1,"nativeRecallKey":"[\"roudi.reponse\",1,\"2♠\",[\"Vous : 1♣\",\"Partenaire : 1♠\",\"Vous : 1SA\",\"Partenaire : 2♣\"]]","context":"Vous avez ouvert de 1♣ et redemandé 1SA. Votre partenaire annonce 2♣ (Roudi à trois réponses). Quelle est votre réponse ?","explain":"14 H, trois ♠ → 2♠ au Roudi, soutien troisième maximum. 2♥ indiquerait un minimum ; 2♦ nierait le soutien troisième.","theme":"roudi","h":14,"shape":[3,3,3,4],"hand":[["A","R","7"],["A","R","2"],["10","6","5"],["8","6","5","2"]],"auction":["Vous : 1♣","Partenaire : 1♠","Vous : 1SA","Partenaire : 2♣ (Roudi)"],"answer":"2♠","choices":["2♠","2SA","2♦","2♥"]},"SEF-V4-098-1":{"id":"SEF-V4-098-1","concept":"drury.init","stage":0,"nativeRecallKey":"[\"drury.init\",0,\"2♣\",[\"Vous : Passe\",\"Adversaire : Passe\",\"Partenaire : 1♥\",\"Adversaire : Passe\"]]","context":"Vous avez passé d'entrée. Votre partenaire ouvre en majeure en troisième position, sans intervention. Quelle est votre première réponse selon le SEF 2024 ?","explain":"10 H, quatre ♥ et doubleton ♠ : 13 HLD (+2 D pour le neuvième atout présumé, +1 D) → 2♣ Drury, pour vérifier l’ouverture en troisième.","theme":"drury","h":10,"shape":[2,4,4,3],"hand":[["9","7"],["V","9","4","2"],["R","D","7","4"],["A","9","3"]],"auction":["Vous : Passe","Adversaire : Passe","Partenaire : 1♥ (3e position)","Adversaire : Passe"],"answer":"2♣","choices":["2♣","3♥","1SA","2♥"]},"SEF-V4-100-3":{"id":"SEF-V4-100-3","concept":"drury.choix","stage":0,"nativeRecallKey":"[\"drury.choix\",0,\"1SA\",[\"Vous : Passe\",\"Adversaire : Passe\",\"Partenaire : 1♥\",\"Adversaire : Passe\"]]","context":"Vous avez passé d'entrée et le partenaire ouvre 1♥ en troisième position. Quelle réponse faites-vous avec cette main ?","explain":"9 H, deux ♥ → 1SA économique après Passe, sans fit pour Drury ni longueur suffisante pour 2♦.","theme":"drury","h":9,"shape":[3,2,4,4],"hand":[["V","9","6"],["10","5"],["A","V","6","2"],["R","8","6","5"]],"auction":["Vous : Passe","Adversaire : Passe","Partenaire : 1♥ (3e position)","Adversaire : Passe"],"answer":"1SA","choices":["2♣","1SA","2♥","2♦"]},"SEF-V410-022":{"id":"SEF-V410-022","concept":"majeur.base","stage":0,"nativeRecallKey":"[\"majeur.base\",0,\"1♠\",[\"Partenaire : 1♥\"]]","context":"Votre partenaire ouvre de 1♥ et les adversaires passent. Quelle est votre réponse selon le SEF ?","explain":"7 H et quatre ♠ → 1♠ naturel, forcing un tour pour un répondant non passé.","theme":"majeur","h":7,"shape":[4,2,4,3],"hand":[["A","R","6","3"],["3","2"],["9","5","4","2"],["8","5","3"]],"auction":["Partenaire : 1♥"],"answer":"1♠","choices":["1♠","1SA","2♣","2♥"]},"SEF-V44-003":{"id":"SEF-V44-003","concept":"ouv.majeure","stage":0,"nativeRecallKey":"[\"ouv.majeure\",0,\"1♥\",[]]|[\"minimum\",false,true,1,false]","context":"Vous êtes donneur en première position. Personne n'a encore enchéri. Quelle est votre décision ?","explain":"11 H, six ♥ : 11 H + 2 L = 13 HL → 1♥ (seuil 12 H ou 13 HL, 1 L par carte dès la cinquième). Avec 11 H plats, Passe.","theme":"ouv","h":11,"shape":[2,6,3,2],"hand":[["10","7"],["A","D","V","9","5","3"],["A","10","4"],["5","3"]],"auction":[],"answer":"1♥","choices":["1♥","2♥","Passe","1♦"]},"SEF-V44-010":{"id":"SEF-V44-010","concept":"majeur.soutien","stage":1,"nativeRecallKey":"[\"majeur.soutien\",1,\"3♠\",[\"Partenaire : 1♠\"]]","context":"Votre partenaire ouvre de 1♠ et les adversaires passent. Quelle est votre réponse selon le SEF ?","explain":"Quatre ♠, 12 HLD (9 H + 2 D pour le neuvième atout + 1 D pour le doubleton ♣) → 3♠, invitation.","theme":"majeur","h":9,"shape":[4,3,4,2],"hand":[["R","9","6","5"],["7","3","2"],["A","D","9","6"],["9","7"]],"auction":["Partenaire : 1♠"],"answer":"3♠","choices":["3♠","2♠","2SA","4♠"]},"SEF-V44-016":{"id":"SEF-V44-016","concept":"sa1.texas","stage":0,"nativeRecallKey":"[\"sa1.texas\",0,\"2♥\",[\"Partenaire : 1SA\"]]","context":"Votre partenaire ouvre de 1SA (15–17 H) sans intervention adverse. Quelle est votre première réponse ?","explain":"4 H et six ♠ → 2♥ Texas ♠ sur 1SA, puis Passe sur 2♠ pour jouer une partielle.","theme":"sa","h":4,"shape":[6,2,3,2],"hand":[["R","9","8","7","6","5"],["V","3"],["10","6","5"],["6","4"]],"auction":["Partenaire : 1SA"],"answer":"2♥","choices":["2♥","2♣","2♠","3♠"]},"SEF-V44-035":{"id":"SEF-V44-035","concept":"intervenir.base","stage":0,"nativeRecallKey":"[\"intervenir.base\",0,\"1♥\",[\"Adversaire : 1♦\"]]","context":"Votre adversaire de droite ouvre de 1♦. Vous êtes en deuxième position. Quelle est votre enchère selon le SEF ?","explain":"10 H et cinq ♥ solides (11 HL) → 1♥ naturel, plus descriptif qu’un contre, même sans valeur d’ouverture.","theme":"intervenir","h":10,"shape":[3,5,3,2],"hand":[["8","6","5"],["A","R","D","V","2"],["9","4","3"],["9","8"]],"auction":["Adversaire : 1♦"],"answer":"1♥","choices":["1♥","Contre","1SA","Passe"]},"SEF-V44-046":{"id":"SEF-V44-046","concept":"barrage.ouverture","stage":1,"nativeRecallKey":"[\"barrage.ouverture\",1,\"3♣\",[]]","context":"Vous êtes donneur en première position, non vulnérable contre vulnérables. Quelle ouverture choisissez-vous ?","explain":"6 H et sept beaux Trèfles → 3♣ barrage en première position, à vulnérabilité favorable ; la sécurité dépend de ces deux conditions.","theme":"barrage","h":6,"shape":[2,2,2,7],"hand":[["7","2"],["5","3"],["8","3"],["R","D","V","10","8","4","2"]],"auction":[],"answer":"3♣","choices":["3♣","2♣","1♣","Passe"]},"SEF-V45-001":{"id":"SEF-V45-001","concept":"fortes.ouverture","stage":0,"nativeRecallKey":"[\"fortes.ouverture\",0,\"2♣\",[]]","context":"Système d'ouvertures fortes : une ouverture artificielle forte indéterminée et une ouverture artificielle forcing de manche sont prévues.","explain":"22 H réguliers : ouverture de 2♣ fort indéterminé, puis 2SA sur le relais obligatoire à 2♦ (22–23 H).","theme":"fortes","h":22,"shape":[3,3,4,3],"hand":[["A","10","6"],["A","V","3"],["A","D","4","3"],["A","R","9"]],"auction":[],"answer":"2♣","choices":["1♣","2♣","2♦","2SA"]},"SEF-V45-003":{"id":"SEF-V45-003","concept":"fortes.ouverture","stage":3,"nativeRecallKey":"[\"fortes.ouverture\",3,\"2♣\",[]]","context":"Vous êtes en première position. Quelle ouverture convient avec cette main selon le SEF ?","explain":"21 H et six ♥ commandés par ARDV10 → 2♣ fort indéterminé, puis redemande à ♥.","theme":"fortes","h":21,"shape":[2,6,3,2],"hand":[["D","10"],["A","R","D","V","10","4"],["A","D","9"],["R","8"]],"auction":[],"answer":"2♣","choices":["1♥","2♣","2♦","2♥"]},"SEF-V45-004":{"id":"SEF-V45-004","concept":"fortes.ouverture","stage":3,"nativeRecallKey":"[\"fortes.ouverture\",3,\"2♣\",[]]","context":"Vous êtes en première position. Avec cette main, quelle ouverture convient selon le SEF 2024 ?","explain":"19 H, six ♠ commandés par ARDV (21 HL) → 2♣ fort indéterminé, puis redemande à ♠.","theme":"fortes","h":19,"shape":[6,2,3,2],"hand":[["A","R","D","V","7","6"],["D","8"],["R","5","2"],["A","3"]],"auction":[],"answer":"2♣","choices":["1♠","2♣","2♦","2SA"]},"SEF-V45-005":{"id":"SEF-V45-005","concept":"fortes.relais","stage":1,"nativeRecallKey":"[\"fortes.relais\",1,\"2♦\",[\"Partenaire : 2♣\"]]","context":"Votre partenaire ouvre de 2♣ fort indéterminé, l’adversaire passe. Quelle est votre première réponse ?","explain":"5 H → 2♦, relais obligatoire sur 2♣ fort indéterminé, sans condition de force ni de longueur à ♦. L’ouvreur décrit ensuite sa main.","theme":"fortes","h":5,"shape":[3,4,3,3],"hand":[["8","6","5"],["D","9","7","2"],["10","8","2"],["R","7","2"]],"auction":["Partenaire : 2♣ (fort indéterminé)"],"answer":"2♦","choices":["Passe","2♦","2♥","2SA"]},"SEF-V45-006":{"id":"SEF-V45-006","concept":"fortes.relais","stage":1,"nativeRecallKey":"[\"fortes.relais\",1,\"2♦\",[\"Partenaire : 2♣\"]]","context":"Votre partenaire ouvre de 2♣ fort indéterminé, l’adversaire passe. Quelle est votre première réponse avec cette main ?","explain":"12 H et quatre ♠ → 2♦, relais obligatoire sur 2♣ fort indéterminé, sans promesse de ♦. L’ouvreur précise ensuite sa main.","theme":"fortes","h":12,"shape":[4,3,3,3],"hand":[["9","6","4","3"],["V","10","5"],["R","D","3"],["A","D","6"]],"auction":["Partenaire : 2♣ (fort indéterminé)"],"answer":"2♦","choices":["2♥","2SA","2♦","3♦"]},"SEF-V45-007":{"id":"SEF-V45-007","concept":"fortes.redemande","stage":2,"nativeRecallKey":"[\"fortes.redemande\",2,\"2SA\",[\"Vous : 2♣\",\"Partenaire : 2♦\"]]","context":"Vous avez ouvert 2♣ fort indéterminé et le partenaire répond 2♦, le relais obligatoire. Quelle redemande décrit votre main ?","explain":"22 H réguliers : redemande de 2SA après 2♣–2♦ (22–23 H).","theme":"fortes","h":22,"shape":[3,3,4,3],"hand":[["A","10","3"],["A","10","4"],["A","R","7","3"],["A","R","5"]],"auction":["Vous : 2♣ (fort indéterminé)","Partenaire : 2♦ (relais)"],"answer":"2SA","choices":["2SA","3SA","2♥","3♣"]},"SEF-V45-022":{"id":"SEF-V45-022","concept":"forcing.base","stage":0,"nativeRecallKey":"[\"forcing.base\",0,\"2♥\",[\"Partenaire : 1♦\",\"Vous : 1♥\",\"Partenaire : 1♠\"]]","context":"Après 1♦–1♥–1♠, quelle est votre deuxième enchère de répondant avec cette main ?","explain":"6 H et six ♥ → 2♥, répétition naturelle non forcing pour la partielle ; la quatrième couleur forcing serait trop ambitieuse.","theme":"forcing","h":6,"shape":[2,6,3,2],"hand":[["A","3"],["V","10","7","6","3","2"],["V","7","3"],["8","5"]],"auction":["Partenaire : 1♦","Vous : 1♥","Partenaire : 1♠"],"answer":"2♥","choices":["2♣","2♥","2SA","3SA"]},"SEF-V45-041":{"id":"SEF-V45-041","concept":"michaels.intervention","stage":0,"nativeRecallKey":"[\"michaels.intervention\",0,\"2♦\",[\"Adversaire : 1♣\"]]","context":"Rappel : Michaels précisés, avec bicolore au moins 5-5. Vulnérabilité favorable.","explain":"Deux majeures cinquièmes → 2♦ Michaël précisé sur 1♣, sans promettre de ♦.","theme":"michaels","h":12,"shape":[5,5,2,1],"hand":[["R","D","10","6","2"],["A","10","6","3","2"],["R","5"],["10"]],"auction":["Adversaire : 1♣"],"answer":"2♦","choices":["1♥","2♦","2SA","Contre"]},"SEF-V45-044":{"id":"SEF-V45-044","concept":"michaels.intervention","stage":3,"nativeRecallKey":"[\"michaels.intervention\",3,\"2♠\",[\"Adversaire : 1♠\"]]","context":"Rappel : Michaels précisés, avec bicolore au moins 5-5. Vulnérabilité favorable.","explain":"♥–♣ 5–5 → 2♠ Michaël précisé sur 1♠ ; 3♣ montrerait ♥–♦.","theme":"michaels","h":14,"shape":[1,5,2,5],"hand":[["D"],["A","D","10","9","2"],["10","6"],["R","D","V","4","2"]],"auction":["Adversaire : 1♠"],"answer":"2♠","choices":["2♥","2♠","3♣","2SA"]},"SEF-V45-049":{"id":"SEF-V45-049","concept":"michaels.choix","stage":0,"nativeRecallKey":"[\"michaels.choix\",0,\"1♠\",[\"Adversaire : 1♥\"]]","context":"Rappel : Michaels précisés, avec bicolore au moins 5-5. Vulnérabilité favorable.","explain":"12 H, cinq beaux ♠ sans seconde couleur cinquième → 1♠ naturel, aucun Michaël précisé adapté.","theme":"michaels","h":12,"shape":[5,2,3,3],"hand":[["A","R","D","9","6"],["9","3"],["10","9","6"],["R","8","6"]],"auction":["Adversaire : 1♥"],"answer":"1♠","choices":["1♠","2♥","3♣","2SA"]},"SEF-V45-050":{"id":"SEF-V45-050","concept":"chelem.cles","stage":0,"nativeRecallKey":"[\"chelem.cles\",0,\"5♣\",[\"Partenaire : 4SA\"]]","context":"Atout Pique agréé. Partenaire interroge à 4SA : Blackwood cinq clés, réponses 30-41.","explain":"Atout Pique agréé : aucun As ni ♠R → 5♣ (0 ou 3 clés en 30–41). Les clés sont les quatre As et le Roi d’atout, non la Dame.","theme":"chelem","h":8,"shape":[3,4,3,3],"hand":[["D","9","8"],["R","V","7","3"],["D","6","4"],["8","5","3"]],"auction":["Partenaire : 4SA (Blackwood 5 clés)"],"answer":"5♣","choices":["5♣","5♦","5♥","5♠"]},"SEF-V45-051":{"id":"SEF-V45-051","concept":"chelem.cles","stage":0,"nativeRecallKey":"[\"chelem.cles\",0,\"5♦\",[\"Partenaire : 4SA\"]]","context":"Atout Pique agréé. Partenaire interroge à 4SA : Blackwood cinq clés, réponses 30-41.","explain":"Atout Pique agréé : seul ♥A constitue une clé → 5♦ (1 ou 4 en 30–41). Le Blackwood demande les quatre As et le Roi d’atout.","theme":"chelem","h":9,"shape":[4,3,3,3],"hand":[["D","10","8","6"],["A","10","6"],["R","9","8"],["9","5","2"]],"auction":["Partenaire : 4SA (Blackwood 5 clés)"],"answer":"5♦","choices":["5♣","5♦","5♥","5♠"]},"SEF-V45-052":{"id":"SEF-V45-052","concept":"chelem.cles","stage":3,"nativeRecallKey":"[\"chelem.cles\",3,\"5♥\",[\"Partenaire : 4SA\"]]","context":"Atout Pique agréé. Partenaire interroge à 4SA : Blackwood cinq clés, réponses 30-41.","explain":"Atout Pique : deux clés (♠A, ♦A), sans ♠D → 5♥ en 30–41. ♦R ne compte pas.","theme":"chelem","h":13,"shape":[4,3,3,3],"hand":[["A","8","6","5"],["10","9","4"],["A","R","D"],["9","8","2"]],"auction":["Partenaire : 4SA (Blackwood 5 clés)"],"answer":"5♥","choices":["5♣","5♦","5♥","5♠"]},"SEF-V45-054":{"id":"SEF-V45-054","concept":"chelem.cles","stage":0,"nativeRecallKey":"[\"chelem.cles\",0,\"5♣\",[\"Partenaire : 4SA\"]]","context":"Atout Pique agréé. Partenaire interroge à 4SA : Blackwood cinq clés, réponses 30-41.","explain":"Trois As (♥, ♦, ♣) → 5♣ (0 ou 3 clés en 30–41). Les clés sont les quatre As et le Roi d’atout ; le partenaire distingue 0/3 selon ses clés et les enchères.","theme":"chelem","h":20,"shape":[4,3,3,3],"hand":[["9","6","5","4"],["A","D","3"],["A","D","V"],["A","R","2"]],"auction":["Partenaire : 4SA (Blackwood 5 clés)"],"answer":"5♣","choices":["5♣","5♦","5♥","5♠"]},"SEF-V45-055":{"id":"SEF-V45-055","concept":"chelem.cles","stage":0,"nativeRecallKey":"[\"chelem.cles\",0,\"5♦\",[\"Partenaire : 4SA\"]]","context":"Atout Cœur agréé. Partenaire interroge à 4SA : Blackwood cinq clés, réponses 30-41.","explain":"Atout Cœur : seul ♥R constitue une clé → 5♦ (1 ou 4 en 30–41). Le Blackwood compte les quatre As et le Roi d’atout, non les Rois annexes.","theme":"chelem","h":11,"shape":[3,4,3,3],"hand":[["R","10","6"],["R","8","7","6"],["R","6","5"],["D","8","5"]],"auction":["Partenaire : 4SA (Blackwood 5 clés)"],"answer":"5♦","choices":["5♣","5♦","5♥","5♠"]},"SEF-V470-010":{"id":"SEF-V470-010","concept":"intervenir.deux_faible","stage":1,"nativeRecallKey":"[\"intervenir.deux_faible\",1,\"2♠\",[\"Adversaire : 2♥\"]]","context":"L'adversaire de droite ouvre de 2♥ faible (six cartes au moins). Vous êtes en intervention immédiate. Tous non vulnérables. Quelle est votre enchère ?","explain":"12 H et six beaux ♠ (14 HL) → 2♠ naturel sur 2♥ faible, plus descriptif que Contre, sans saut inutile à 3♠.","theme":"intervenir","h":12,"shape":[6,1,3,3],"hand":[["A","D","V","10","8","6"],["7"],["R","7","5"],["D","9","4"]],"auction":["Adversaire : 2♥"],"answer":"2♠","choices":["Passe","Contre","2♠","3♠"]},"SEF-V471-004":{"id":"SEF-V471-004","concept":"red.competitif","stage":2,"nativeRecallKey":"[\"red.competitif\",2,\"2♦\",[\"Vous : 1♦\",\"Adversaire : Passe\",\"Partenaire : 1♥\",\"Adversaire : 1♠\"]]","context":"Vous ouvrez de 1♦. L'adversaire de gauche passe, votre partenaire répond 1♥ et l'adversaire de droite intervient à 1♠. Quelle est votre redemande selon le SEF ?","explain":"12 H, six Carreaux par ARD, sans arrêt Pique → 2♦, répétition libre de la longue.","theme":"red","h":12,"shape":[2,2,6,3],"hand":[["9","4"],["8","6"],["A","R","D","10","8","5"],["R","7","2"]],"auction":["Vous : 1♦","Adversaire : Passe","Partenaire : 1♥","Adversaire : 1♠"],"answer":"2♦","choices":["Passe","1SA","2♦","2♥"]},"SEF-V477-001":{"id":"SEF-V477-001","concept":"michaels.reponse","stage":1,"nativeRecallKey":"[\"michaels.reponse\",1,\"2♥\",[\"Adversaire : 1♣\",\"Partenaire : 2♦\",\"Adversaire : Passe\"]]","context":"L'adversaire ouvre de 1♣. Votre partenaire intervient par 2♦ (Michaël précisé : au moins cinq Cœurs et cinq Piques) ; le joueur suivant passe. Vous avez quatre Cœurs mais seulement deux Piques, et votre main est très faible. Quelle enchère choisissez-vous ?","explain":"3 H, quatre ♥ face au Michaël majeur : neuf atouts au moins → 2♥, préférence simple au palier minimal.","theme":"michaels","h":3,"shape":[2,4,3,4],"hand":[["8","4"],["D","9","7","5"],["10","6","3"],["V","8","6","2"]],"auction":["Adversaire : 1♣","Partenaire : 2♦ (Michaël précisé)","Adversaire : Passe"],"answer":"2♥","choices":["2♥","2♠","3♥","3♠"]},"SEF-V477-002":{"id":"SEF-V477-002","concept":"michaels.reponse","stage":1,"nativeRecallKey":"[\"michaels.reponse\",1,\"2♠\",[\"Adversaire : 1♦\",\"Partenaire : 2♦\",\"Adversaire : Passe\"]]","context":"L'adversaire ouvre de 1♦. Votre partenaire intervient par 2♦ (Michaël précisé : au moins cinq Cœurs et cinq Piques) ; le joueur suivant passe. Vous avez quatre Piques et seulement deux Cœurs ; vous ne souhaitez pas chercher une manche. Quelle enchère choisissez-vous ?","explain":"Quatre ♠ et deux ♥ face au Michaël majeur : neuf atouts ♠ contre sept ♥ garantis → 2♠, préférence simple.","theme":"michaels","h":5,"shape":[4,2,3,4],"hand":[["R","9","7","4"],["8","5"],["D","8","6"],["10","9","5","2"]],"auction":["Adversaire : 1♦","Partenaire : 2♦ (Michaël précisé)","Adversaire : Passe"],"answer":"2♠","choices":["2♥","2♠","3♥","3♠"]},"SEF-V477-003":{"id":"SEF-V477-003","concept":"michaels.reponse","stage":1,"nativeRecallKey":"[\"michaels.reponse\",1,\"2♥\",[\"Adversaire : 1♣\",\"Partenaire : 2♦\",\"Adversaire : Passe\"]]","context":"L'adversaire ouvre de 1♣. Votre partenaire intervient par 2♦ (Michaël précisé : au moins cinq Cœurs et cinq Piques) ; le joueur suivant passe. Vos deux majeures sont toutes les deux troisièmes et votre force ne justifie aucun saut. Quelle enchère choisissez-vous ?","explain":"Trois cartes dans chaque majeure : huit atouts au moins dans chacune, sans certitude de longueurs totales égales → 2♥, préférence la plus économique.","theme":"michaels","h":6,"shape":[3,3,3,4],"hand":[["D","9","6"],["R","8","3"],["9","7","2"],["V","10","8","4"]],"auction":["Adversaire : 1♣","Partenaire : 2♦ (Michaël précisé)","Adversaire : Passe"],"answer":"2♥","choices":["2♥","2♠","3♥","3♠"]},"SEF-V477-007":{"id":"SEF-V477-007","concept":"michaels.reponse","stage":1,"nativeRecallKey":"[\"michaels.reponse\",1,\"3♥\",[\"Adversaire : 1♠\",\"Partenaire : 2♠\",\"Adversaire : Passe\"]]","context":"L'adversaire ouvre de 1♠. Votre partenaire intervient par 2♠ (Michaël précisé : au moins cinq Cœurs et cinq Trèfles) ; le joueur suivant passe. Vous avez quatre Cœurs, seulement deux Trèfles et une force modeste. Quelle enchère choisissez-vous ?","explain":"5 H, quatre ♥ et deux ♣ face au Michaël ♥–♣ : neuf atouts ♥ au moins → 3♥, préférence minimale, non invitante.","theme":"michaels","h":5,"shape":[3,4,4,2],"hand":[["10","8","2"],["R","9","7","6"],["8","5","4","2"],["D","8"]],"auction":["Adversaire : 1♠","Partenaire : 2♠ (Michaël précisé)","Adversaire : Passe"],"answer":"3♥","choices":["2SA","3♣","3♥","4♥"]},"SEF-V479-001":{"id":"SEF-V479-001","concept":"multilandy.reponse","stage":1,"nativeRecallKey":"[\"multilandy.reponse\",1,\"2♥\",[\"Adversaire : 1SA\",\"Partenaire : 2♣\",\"Adversaire : Passe\"]]","context":"L'adversaire ouvre de 1SA (15–17 H). Votre partenaire intervient par 2♣ Landy selon l'accord Multi-Landy QPJB ; l'adversaire suivant passe. Quelle est votre réponse ?","explain":"4 H, quatre ♥ et deux ♠ face au Landy (quatre cartes par majeure au moins) → 2♥, préférence faible NF avec huit atouts garantis, sans relais 2♦.","theme":"multilandy","h":4,"shape":[2,4,4,3],"hand":[["8","4"],["R","10","9","6"],["V","8","7","3"],["9","7","4"]],"auction":["Adversaire : 1SA (15-17 H)","Partenaire : 2♣ (Landy)","Adversaire : Passe"],"answer":"2♥","choices":["2♦","2♥","2♠","3♥"]},"SEF-V479-003":{"id":"SEF-V479-003","concept":"multilandy.reponse","stage":1,"nativeRecallKey":"[\"multilandy.reponse\",1,\"2♦\",[\"Adversaire : 1SA\",\"Partenaire : 2♣\",\"Adversaire : Passe\"]]","context":"L'adversaire ouvre de 1SA (15–17 H). Votre partenaire intervient par 2♣ Landy selon l'accord Multi-Landy QPJB ; l'adversaire suivant passe. Quelle est votre réponse ?","explain":"Majeures 3–3 sans préférence → 2♦, relais artificiel du Landy demandant la plus longue, les ♥ à égalité dans cet accord.","theme":"multilandy","h":6,"shape":[3,3,4,3],"hand":[["R","8","3"],["D","7","4"],["V","9","5","3"],["8","6","2"]],"auction":["Adversaire : 1SA (15-17 H)","Partenaire : 2♣ (Landy)","Adversaire : Passe"],"answer":"2♦","choices":["2♦","2♥","2♠","2SA"]},"SEF-V483-001":{"id":"SEF-V483-001","concept":"chelem.controles","stage":0,"nativeRecallKey":"[\"chelem.controles\",0,\"4♦\",[\"Partenaire : 1♠\",\"Adversaire : Passe\",\"Vous : 3♠\",\"Adversaire : Passe\",\"Partenaire : 4♣\",\"Adversaire : Passe\"]]","context":"Vous avez soutenu à 3♠ l'ouverture de 1♠ du partenaire. Il annonce 4♣, contrôle Trèfle et recherche de chelem. Les adversaires passent. Quelle est votre enchère avec cette main ?","explain":"As de Carreau (premier tour) → 4♦, premier contrôle disponible après 4♣, avant tout Blackwood.","theme":"chelem","h":10,"shape":[4,3,3,3],"hand":[["R","V","9","4"],["D","8","5"],["A","7","2"],["9","6","4"]],"auction":["Partenaire : 1♠","Adversaire : Passe","Vous : 3♠ (soutien avec quatre atouts)","Adversaire : Passe","Partenaire : 4♣ (contrôle Trèfle, exploration du chelem)","Adversaire : Passe"],"answer":"4♦","choices":["4♦","4♥","4♠","4SA"]},"SEF-V483-002":{"id":"SEF-V483-002","concept":"chelem.controles","stage":0,"nativeRecallKey":"[\"chelem.controles\",0,\"4♦\",[\"Partenaire : 1♠\",\"Adversaire : Passe\",\"Vous : 3♠\",\"Adversaire : Passe\",\"Partenaire : 4♣\",\"Adversaire : Passe\"]]","context":"Vous avez soutenu à 3♠ l'ouverture de 1♠ du partenaire. Il annonce 4♣, contrôle Trèfle et recherche de chelem. Les adversaires passent. Quelle est votre enchère avec cette main ?","explain":"Roi de Carreau (deuxième tour) et As de Cœur → 4♦ : les contrôles s’annoncent économiquement.","theme":"chelem","h":10,"shape":[4,3,3,3],"hand":[["D","V","9","5"],["A","8","4"],["R","7","2"],["9","8","4"]],"auction":["Partenaire : 1♠","Adversaire : Passe","Vous : 3♠ (soutien avec quatre atouts)","Adversaire : Passe","Partenaire : 4♣ (contrôle Trèfle, exploration du chelem)","Adversaire : Passe"],"answer":"4♦","choices":["4♦","4♥","4♠","4SA"]},"SEF-V483-003":{"id":"SEF-V483-003","concept":"chelem.controles","stage":0,"nativeRecallKey":"[\"chelem.controles\",0,\"4♦\",[\"Partenaire : 1♠\",\"Adversaire : Passe\",\"Vous : 3♠\",\"Adversaire : Passe\",\"Partenaire : 4♣\",\"Adversaire : Passe\"]]","context":"Vous avez soutenu à 3♠ l'ouverture de 1♠ du partenaire. Il annonce 4♣, contrôle Trèfle et recherche de chelem. Les adversaires passent. Quelle est votre enchère avec cette main ?","explain":"Singleton Carreau (coupe au deuxième tour) → 4♦, contrôle le plus économique après 4♣, avant un éventuel Blackwood.","theme":"chelem","h":8,"shape":[4,4,1,4],"hand":[["R","10","8","5"],["A","9","4","2"],["7"],["V","10","8","2"]],"auction":["Partenaire : 1♠","Adversaire : Passe","Vous : 3♠ (soutien avec quatre atouts)","Adversaire : Passe","Partenaire : 4♣ (contrôle Trèfle, exploration du chelem)","Adversaire : Passe"],"answer":"4♦","choices":["4♦","4♥","4♠","4SA"]},"SEF-V483-004":{"id":"SEF-V483-004","concept":"chelem.controles","stage":0,"nativeRecallKey":"[\"chelem.controles\",0,\"4♦\",[\"Partenaire : 1♠\",\"Adversaire : Passe\",\"Vous : 3♠\",\"Adversaire : Passe\",\"Partenaire : 4♣\",\"Adversaire : Passe\"]]","context":"Vous avez soutenu à 3♠ l'ouverture de 1♠ du partenaire. Il annonce 4♣, contrôle Trèfle et recherche de chelem. Les adversaires passent. Quelle est votre enchère avec cette main ?","explain":"Chicane Carreau (coupe au premier tour) → 4♦, contrôle le plus économique après 4♣, avant un éventuel Blackwood.","theme":"chelem","h":6,"shape":[4,4,0,5],"hand":[["D","10","8","6"],["R","10","9","3"],[],["V","9","8","7","6"]],"auction":["Partenaire : 1♠","Adversaire : Passe","Vous : 3♠ (soutien avec quatre atouts)","Adversaire : Passe","Partenaire : 4♣ (contrôle Trèfle, exploration du chelem)","Adversaire : Passe"],"answer":"4♦","choices":["4♦","4♥","4♠","4SA"]},"SEF-V483-005":{"id":"SEF-V483-005","concept":"chelem.controles","stage":0,"nativeRecallKey":"[\"chelem.controles\",0,\"4♥\",[\"Partenaire : 1♠\",\"Adversaire : Passe\",\"Vous : 3♠\",\"Adversaire : Passe\",\"Partenaire : 4♣\",\"Adversaire : Passe\"]]","context":"Vous avez soutenu à 3♠ l'ouverture de 1♠ du partenaire. Il annonce 4♣, contrôle Trèfle et recherche de chelem. Les adversaires passent. Quelle est votre enchère avec cette main ?","explain":"♦D105 sans contrôle, As de Cœur → 4♥ ; le partenaire doit couvrir le contrôle Carreau sauté pour poursuivre.","theme":"chelem","h":9,"shape":[4,3,3,3],"hand":[["R","9","8","6"],["A","8","4"],["D","10","5"],["9","7","2"]],"auction":["Partenaire : 1♠","Adversaire : Passe","Vous : 3♠ (soutien avec quatre atouts)","Adversaire : Passe","Partenaire : 4♣ (contrôle Trèfle, exploration du chelem)","Adversaire : Passe"],"answer":"4♥","choices":["4♦","4♥","4♠","4SA"]},"SEF-V483-006":{"id":"SEF-V483-006","concept":"chelem.controles","stage":0,"nativeRecallKey":"[\"chelem.controles\",0,\"4♥\",[\"Partenaire : 1♠\",\"Adversaire : Passe\",\"Vous : 3♠\",\"Adversaire : Passe\",\"Partenaire : 4♣\",\"Adversaire : Passe\"]]","context":"Vous avez soutenu à 3♠ l'ouverture de 1♠ du partenaire. Il annonce 4♣, contrôle Trèfle et recherche de chelem. Les adversaires passent. Quelle est votre enchère avec cette main ?","explain":"Valet de Carreau sans contrôle, Roi de Cœur (deuxième tour) → 4♥, en sautant 4♦.","theme":"chelem","h":9,"shape":[4,3,3,3],"hand":[["A","9","7","5"],["R","7","3"],["V","8","4"],["V","10","6"]],"auction":["Partenaire : 1♠","Adversaire : Passe","Vous : 3♠ (soutien avec quatre atouts)","Adversaire : Passe","Partenaire : 4♣ (contrôle Trèfle, exploration du chelem)","Adversaire : Passe"],"answer":"4♥","choices":["4♦","4♥","4♠","4SA"]},"SEF-V483-007":{"id":"SEF-V483-007","concept":"chelem.controles","stage":0,"nativeRecallKey":"[\"chelem.controles\",0,\"4♥\",[\"Partenaire : 1♠\",\"Adversaire : Passe\",\"Vous : 3♠\",\"Adversaire : Passe\",\"Partenaire : 4♣\",\"Adversaire : Passe\"]]","context":"Vous avez soutenu à 3♠ l'ouverture de 1♠ du partenaire. Il annonce 4♣, contrôle Trèfle et recherche de chelem. Les adversaires passent. Quelle est votre enchère avec cette main ?","explain":"Dame-Valet de Carreau sans contrôle, singleton Cœur (deuxième tour) → 4♥, niant le contrôle Carreau.","theme":"chelem","h":7,"shape":[4,1,4,4],"hand":[["R","V","9","8"],["8"],["D","V","9","5"],["10","8","6","4"]],"auction":["Partenaire : 1♠","Adversaire : Passe","Vous : 3♠ (soutien avec quatre atouts)","Adversaire : Passe","Partenaire : 4♣ (contrôle Trèfle, exploration du chelem)","Adversaire : Passe"],"answer":"4♥","choices":["4♦","4♥","4♠","4SA"]},"SEF-V486-007":{"id":"SEF-V486-007","concept":"fit.2sa.suite","stage":2,"nativeRecallKey":"[\"fit.2sa.suite\",2,\"3♥\",[\"Vous : 1♥\",\"Partenaire : 2SA\"]]","context":"Après votre ouverture de 1♥, le partenaire annonce 2SA fitté (trois atouts, 11–12 HLD). Si vous jugez votre ouverture minimale insuffisante pour accepter, quelle redemande exprime ce refus ?","explain":"12 H et distribution peu offensive → 3♥, refus de l’invitation ; 4♥ l’accepterait. Honneurs utiles et fit comptent aussi, pas seulement les H.","theme":"apres_fit","h":12,"shape":[2,5,3,3],"hand":[["R","7"],["A","D","10","8","6"],["D","7","4"],["V","9","3"]],"auction":["Vous : 1♥","Partenaire : 2SA (fitté, 3 atouts, 11–12 HLD)"],"answer":"3♥","choices":["3♣","3♥","3SA","4♥"]},"SEF-V486-008":{"id":"SEF-V486-008","concept":"fit.2sa.suite","stage":2,"nativeRecallKey":"[\"fit.2sa.suite\",2,\"4♠\",[\"Vous : 1♠\",\"Partenaire : 2SA\"]]","context":"Vous avez ouvert 1♠ en première position, sans intervention adverse. Votre partenaire répond 2SA fitté (exactement trois atouts, 11–12 HLD). Quelle redemande choisissez-vous ?","explain":"18 HLD (15 H + 1 L pour le cinquième Pique + 2 D à Carreau) face à 11–12 HLD → 4♠.","theme":"apres_fit","h":15,"shape":[5,3,1,4],"hand":[["R","D","V","8","5"],["A","8","2"],["7"],["A","V","9","4"]],"auction":["Vous : 1♠","Partenaire : 2SA (fitté, 3 atouts, 11–12 HLD)"],"answer":"4♠","choices":["3♣","3♠","3SA","4♠"]},"SEF-V486-017":{"id":"SEF-V486-017","concept":"rubensohl.naturel","stage":0,"nativeRecallKey":"[\"rubensohl.naturel\",0,\"2♣\",[\"Partenaire : 1SA\",\"Adversaire : Contre\"]]","context":"Votre partenaire ouvre de 1SA (15–17 H). L'adversaire de droite contre artificiellement (bicolore mineure–majeure). Personne n'est vulnérable. Quelle est votre réponse dans le traitement SEF 2024 retenu ?","explain":"9 H, deux majeures quatrièmes → 2♣ Stayman, réponses usuelles conservées dans cet accord sur Contre artificiel mineure–majeure. Surcontre serait punitif.","theme":"rubensohl","h":9,"shape":[4,4,3,2],"hand":[["R","9","7","4"],["D","10","8","5"],["A","9","6"],["8","4"]],"auction":["Partenaire : 1SA (15–17 H)","Adversaire : Contre (bicolore mineure–majeure)"],"answer":"2♣","choices":["Surcontre","2♣","2♦","2♥"]},"SEF-V486-018":{"id":"SEF-V486-018","concept":"rubensohl.naturel","stage":0,"nativeRecallKey":"[\"rubensohl.naturel\",0,\"2♦\",[\"Partenaire : 1SA\",\"Adversaire : Contre\"]]","context":"Votre partenaire ouvre de 1SA (15–17 H). L'adversaire de droite contre artificiellement (bicolore mineure–majeure). Personne n'est vulnérable. Quelle est votre réponse dans le traitement SEF 2024 retenu ?","explain":"6 H, cinq ♥ → 2♦ Texas ♥ de partielle, réponses usuelles conservées sur Contre artificiel mineure–majeure. Surcontre serait punitif.","theme":"rubensohl","h":6,"shape":[2,5,3,3],"hand":[["8","6"],["R","V","10","7","4"],["9","7","3"],["D","6","2"]],"auction":["Partenaire : 1SA (15–17 H)","Adversaire : Contre (bicolore mineure–majeure)"],"answer":"2♦","choices":["Surcontre","2♣","2♦","2♥"]},"SEF-V486-026":{"id":"SEF-V486-026","concept":"forcing.quatrieme.suite","stage":2,"nativeRecallKey":"[\"forcing.quatrieme.suite\",2,\"3SA\",[\"Partenaire : 1♦\",\"Vous : 1♥\",\"Partenaire : 1♠\",\"Vous : 2♣\",\"Partenaire : 2SA\"]]","context":"Après la quatrième couleur forcing, le partenaire redemande 2SA. Quelle est votre troisième enchère ? Les adversaires passent.","explain":"12 H réguliers sans fit huitième → 3SA parmi les choix, sur 2SA (arrêt ♣, sans trois ♥, 12–14 ou 18–19 H) après quatrième couleur auto-forcing ici. À 24 H minimum, neuf levées ne sont pas garanties ; le maximum peut proposer 4SA.","theme":"forcing","h":12,"shape":[3,4,3,3],"hand":[["A","V","5"],["R","D","7","3"],["D","9","5"],["7","5","2"]],"auction":["Partenaire : 1♦","Vous : 1♥","Partenaire : 1♠","Vous : 2♣ (4e couleur forcing)","Partenaire : 2SA"],"answer":"3SA","choices":["3♦","3♥","3SA","4♥"]},"SEF-V49-004":{"id":"SEF-V49-004","concept":"mineur.base","stage":0,"nativeRecallKey":"[\"mineur.base\",0,\"1♦\",[\"Partenaire : 1♣\"]]","context":"Votre partenaire ouvre de 1♣ et les adversaires passent. Quelle est votre réponse selon le SEF ?","explain":"7 H, cinq ♦ (8 HL), sans majeure quatrième → 1♦ naturel sur 1♣, sans saut.","theme":"mineur","h":7,"shape":[3,2,5,3],"hand":[["R","6","3"],["V","6"],["R","9","7","5","2"],["4","3","2"]],"auction":["Partenaire : 1♣"],"answer":"1♦","choices":["1♦","1♠","1SA","2♦"]},"SEF-V49-010":{"id":"SEF-V49-010","concept":"majeur.soutien","stage":0,"nativeRecallKey":"[\"majeur.soutien\",0,\"2♥\",[\"Partenaire : 1♥\"]]","context":"Votre partenaire ouvre de 1♥ et les adversaires passent. Quelle est votre réponse selon le SEF ?","explain":"7 H, trois ♥ et doubleton ♠ : fit huitième, 8 HLD → 2♥ (6–10 HLD).","theme":"majeur","h":7,"shape":[2,3,4,4],"hand":[["V","5"],["D","7","5"],["A","10","9","6"],["7","5","4","3"]],"auction":["Partenaire : 1♥"],"answer":"2♥","choices":["1SA","2♣","2♥","3♥"]},"SEF-V49-013":{"id":"SEF-V49-013","concept":"majeur.base","stage":0,"nativeRecallKey":"[\"majeur.base\",0,\"1♠\",[\"Partenaire : 1♥\"]]","context":"Votre partenaire ouvre de 1♥ et les adversaires passent. Quelle est votre réponse selon le SEF ?","explain":"7 H, cinq ♠ et singleton ♥ → 1♠ naturel, qui promet au moins quatre cartes.","theme":"majeur","h":7,"shape":[5,1,4,3],"hand":[["D","V","7","4","2"],["R"],["V","10","9","4"],["7","6","2"]],"auction":["Partenaire : 1♥"],"answer":"1♠","choices":["1SA","1♠","2♥","Passe"]},"SEF-V49-018":{"id":"SEF-V49-018","concept":"red.base","stage":0,"nativeRecallKey":"[\"red.base\",0,\"1SA\",[\"Vous : 1♣\",\"Partenaire : 1♠\"]]","context":"Vous avez ouvert de 1♣ et votre partenaire a répondu 1♠. Quelle est votre redemande ?","explain":"13 H réguliers, deux Piques → 1SA (12–14 H) après 1♣–1♠.","theme":"red","h":13,"shape":[2,3,3,5],"hand":[["9","4"],["A","9","8"],["A","3","2"],["A","V","9","5","2"]],"auction":["Vous : 1♣","Partenaire : 1♠"],"answer":"1SA","choices":["1SA","2♣","2SA","3♣"]},"SEF-V49-020":{"id":"SEF-V49-020","concept":"red.base","stage":1,"nativeRecallKey":"[\"red.base\",1,\"2SA\",[\"Vous : 1♦\",\"Partenaire : 1♠\"]]","context":"Vous avez ouvert de 1♦ et votre partenaire a répondu 1♠. Quelle est votre redemande ?","explain":"18 H réguliers (5–3–3–2), cinq Carreaux → 2SA à saut (18–19 H) après 1♦–1♠.","theme":"red","h":18,"shape":[2,3,5,3],"hand":[["A","8"],["R","5","2"],["A","R","9","5","4"],["A","5","3"]],"auction":["Vous : 1♦","Partenaire : 1♠"],"answer":"2SA","choices":["1SA","2♦","2SA","3♦"]},"SEF-V49-021":{"id":"SEF-V49-021","concept":"red.base","stage":0,"nativeRecallKey":"[\"red.base\",0,\"2♥\",[\"Vous : 1♣\",\"Partenaire : 1♥\"]]","context":"Vous avez ouvert de 1♣ et votre partenaire a répondu 1♥. Quelle est votre redemande ?","explain":"Quatre Cœurs, fit établi : 14 H + 1 D (doubleton Carreau) = 15 HLD → 2♥ (12–16 HLD), plutôt que 3♥ (17–19 HLD).","theme":"red","h":14,"shape":[3,4,2,4],"hand":[["6","5","4"],["R","D","V","5"],["R","10"],["A","V","8","7"]],"auction":["Vous : 1♣","Partenaire : 1♥"],"answer":"2♥","choices":["1SA","2♣","2♥","3♥"]},"V1-M3-006":{"id":"V1-M3-006","concept":"competitif.sa_adverse","stage":3,"nativeRecallKey":"[\"competitif.sa_adverse\",3,\"2♥\",[\"Partenaire : 1♦\",\"Adversaire : 1SA\"]]","context":"Votre partenaire ouvre de 1♦ ; Est intervient à 1SA naturel (15–17 H). Vous n'avez pas passé, tous non vulnérables. Accord : 2♣ Landyk faible (deux majeures au moins 5–4), 2♥ naturel, Contre punitif. Que choisissez-vous ?","explain":"6 H, six ♥, deux ♠ → 2♥ naturel pour proposer une partielle (traitement décrit) ; le Landyk exige les deux majeures.","theme":"apres_inter","h":6,"shape":[2,6,3,2],"hand":[["8","3"],["D","V","10","9","6","4"],["8","7","2"],["R","5"]],"auction":["Partenaire : 1♦","Adversaire : 1SA (naturel, 15–17 H)"],"answer":"2♥","choices":["Passe","Contre","2♣","2♥"]},"V1-M5-003":{"id":"V1-M5-003","concept":"fortes.redemande","stage":2,"nativeRecallKey":"[\"fortes.redemande\",2,\"2SA\",[\"Vous : 2♦\",\"Partenaire : 2♥\"]]","context":"Les adversaires passent. Quelle redemande économique décrit la forme de votre main tout en laissant au partenaire la possibilité de préciser la sienne ?","explain":"24 H réguliers (3–3–3–4) → 2SA naturel après 2♦–2♥ négatif, pour préserver les recherches de fit. La manche reste obligatoire.","theme":"fortes","h":24,"shape":[3,3,3,4],"hand":[["A","R","D"],["A","R","8"],["R","D","7"],["R","9","4","3"]],"auction":["Vous : 2♦ (forcing de manche)","Partenaire : 2♥ (réponse négative, sans As)"],"answer":"2SA","choices":["2♠","2SA","3♦","3SA"]},"V2-M1-006":{"id":"V2-M1-006","concept":"ouv.sa1","stage":0,"nativeRecallKey":"[\"ouv.sa1\",0,\"1SA\",[]]","context":"Première position, aucune enchère préalable. Quelle enchère choisissez-vous ?","explain":"15 H réguliers en 3–3–2–5 → 1SA (15–17 H), prioritaire malgré les cinq Trèfles.","theme":"ouv","h":15,"shape":[3,3,2,5],"hand":[["D","7","3"],["A","R","8"],["R","6"],["R","10","9","8","4"]],"auction":[],"answer":"1SA","choices":["1♦","2SA","1♣","1SA"]},"V2-M1-007":{"id":"V2-M1-007","concept":"ouv.sa1","stage":0,"nativeRecallKey":"[\"ouv.sa1\",0,\"1SA\",[]]","context":"Première position, aucune enchère préalable. Quelle enchère choisissez-vous ?","explain":"17 H réguliers → 1SA, maximum de la zone 15–17 H.","theme":"ouv","h":17,"shape":[4,4,3,2],"hand":[["A","R","7","3"],["D","V","8","3"],["R","9","6"],["A","4"]],"auction":[],"answer":"1SA","choices":["2SA","1SA","1♠","1♦"]},"V2-M1-032":{"id":"V2-M1-032","concept":"mineur.base","stage":0,"nativeRecallKey":"[\"mineur.base\",0,\"1♥\",[\"Partenaire : 1♣\"]]","context":"Le partenaire ouvre de 1♣. Vous n'avez pas passé et les adversaires sont silencieux. Quelle enchère choisissez-vous ?","explain":"7 H, quatre ♥ → 1♥ sur 1♣, majeure prioritaire, forcing un tour après non-passe.","theme":"mineur","h":7,"shape":[1,4,3,5],"hand":[["8"],["R","7","4","3"],["D","9","6"],["D","10","9","8","2"]],"auction":["Partenaire : 1♣"],"answer":"1♥","choices":["2♣","1♥","1SA","1♦"]},"V2-M1-046":{"id":"V2-M1-046","concept":"majeur.soutien","stage":0,"nativeRecallKey":"[\"majeur.soutien\",0,\"2♠\",[\"Partenaire : 1♠\"]]","context":"Le partenaire ouvre de 1♠. Vous n'avez pas passé et les adversaires sont silencieux. Vulnérabilité favorable. Quelle enchère choisissez-vous ?","explain":"Quatre ♠, 9 HLD (6 H + 2 D pour le neuvième atout + 1 D pour le doubleton ♣) → 2♠ (6–10 HLD).","theme":"majeur","h":6,"shape":[4,4,3,2],"hand":[["D","V","9","8"],["R","8","7","4"],["9","6","3"],["7","2"]],"auction":["Partenaire : 1♠"],"answer":"2♠","choices":["4♠","2SA","2♠","3♠"]},"V2-M4-014":{"id":"V2-M4-014","concept":"intervenir.base","stage":1,"nativeRecallKey":"[\"intervenir.base\",1,\"Contre\",[\"Adversaire : 1♦\"]]","context":"L’adversaire de droite ouvre de 1♦. Vous êtes en intervention immédiate. Quelle enchère choisissez-vous avec cette main ?","explain":"13 H, deux majeures quatrièmes et doubleton ♦ → Contre d’appel pour rechercher le fit majeur ; 1♥ demanderait cinq cartes.","theme":"intervenir","h":13,"shape":[4,4,2,3],"hand":[["R","D","8","7"],["A","V","10","9"],["8","2"],["R","7","6"]],"auction":["Adversaire : 1♦"],"answer":"Contre","choices":["Passe","Contre","1♥","1SA"]},"V2-M4-019":{"id":"V2-M4-019","concept":"intervenir.base","stage":3,"nativeRecallKey":"[\"intervenir.base\",3,\"1♠\",[\"Adversaire : 1♥\"]]","context":"Sur 1♥ adverse, en intervention immédiate, tous non vulnérables. Quel est le meilleur départ avec votre unicolore ?","explain":"15 H et six ♠ (17 HL) → 1♠ simple, dans la zone jusqu’à 18 HL ; le contre toutes distributions exige davantage.","theme":"intervenir","h":15,"shape":[6,2,3,2],"hand":[["A","R","D","V","9","4"],["8","2"],["R","7","3"],["D","6"]],"auction":["Adversaire : 1♥"],"answer":"1♠","choices":["Passe","Contre","1♠","2♠"]},"V2-M5-015":{"id":"V2-M5-015","concept":"barrage.ouverture","stage":0,"nativeRecallKey":"[\"barrage.ouverture\",0,\"2♠\",[]]","context":"Première position, non vulnérable contre vulnérables. Quelle ouverture ou décision choisissez-vous ?","explain":"6 H dans six Piques RDV986 → 2♠ faible ; 3♠ demanderait normalement sept cartes.","theme":"barrage","h":6,"shape":[6,2,3,2],"hand":[["R","D","V","9","8","6"],["8","3"],["9","7","2"],["8","4"]],"auction":[],"answer":"2♠","choices":["Passe","1♠","2♠","3♠"]},"V2-M5-016":{"id":"V2-M5-016","concept":"barrage.ouverture","stage":1,"nativeRecallKey":"[\"barrage.ouverture\",1,\"3♠\",[]]","context":"Première position, non vulnérable contre vulnérables. Quelle ouverture ou décision choisissez-vous ?","explain":"6 H et sept Piques → 3♠ barrage à vulnérabilité favorable : la septième carte justifie le palier, sans garantir neuf levées.","theme":"barrage","h":6,"shape":[7,2,2,2],"hand":[["R","D","V","9","8","6","4"],["8","3"],["9","7"],["8","4"]],"auction":[],"answer":"3♠","choices":["Passe","1♠","2♠","3♠"]},"V2-M5-026":{"id":"V2-M5-026","concept":"multilandy.intervention","stage":0,"nativeRecallKey":"[\"multilandy.intervention\",0,\"2♠\",[\"Adversaire : 1SA\"]]","context":"Directement derrière 1SA adverse (15–17 H), vous jouez le Multi-Landy QPJB. Non vulnérable, quelle est votre intervention ?","explain":"13 H, cinq beaux Piques et quatre Trèfles RD64 : 2♠ Multi-Landy, bicolore Pique–mineure. 2♦ montrerait une majeure sixième ; 2♣ montrerait les deux majeures.","theme":"multilandy","h":13,"shape":[5,2,2,4],"hand":[["A","R","V","9","7"],["8","3"],["8","7"],["R","D","6","4"]],"auction":["Adversaire : 1SA (15–17 H)"],"answer":"2♠","choices":["Passe","2♣","2♦","2♠"]},"V2-M6-013":{"id":"V2-M6-013","concept":"fortes.ouverture","stage":0,"nativeRecallKey":"[\"fortes.ouverture\",0,\"2♣\",[]]","context":"Vous êtes donneur, les adversaires n'ont pas encore parlé. Quelle ouverture décrit la zone de cette main régulière ?","explain":"23 H réguliers → 2♣ fort indéterminé, puis 2SA sur le relais 2♦ (22–23 H). L’ouverture de 2SA est limitée à 20–21 H.","theme":"fortes","h":23,"shape":[3,4,3,3],"hand":[["A","R","8"],["A","D","V","7"],["A","D","8"],["R","7","6"]],"auction":[],"answer":"2♣","choices":["1♥","2♣","2♦","2SA"]}}};
 const classifier=QPJBVP2Roles.createClassifier(registry);
 const contexts=new WeakMap();
 function prepared(h,c){
  if(contexts.has(c))return contexts.get(c);
  const projected=new Map(c.exercises.map(q=>[q.id,{...q,concept:c.metadataById[q.id]?.concept,stage:c.metadataById[q.id]?.stage,nativeRecallKey:c.decisionKey(q)}]));
  const roleCtx={baseSha256:registry.base_sha256,exercises:projected,reviews:c.reviewHistory,prerequisites:c.metadataById};
  // Immutable snapshot created by vp2Gate, scoped to this gate, never persisted.
  roleCtx.preparedHistory=QPJBVP2Roles.historyRows(h,roleCtx);
  roleCtx.preparedKeys=new Map();roleCtx.preparedFacets=new Map();
  for(const q of projected.values()){
    roleCtx.preparedKeys.set(q.id,QPJBVP2Roles.baseKey(q,roleCtx));
    roleCtx.preparedFacets.set(q.id,QPJBVP2Roles.facets(q,roleCtx));
  }
  const rankCtx={...c,reviews:c.reviewHistory,decisionKey:q=>QPJBVP2Recall.vp1DecisionKey(q,c.decisionKey)};
  rankCtx.prepared=QPJBVP2Recall.prepareHistory(h,rankCtx);
  const v={projected,roleCtx,rankCtx};contexts.set(c,v);return v;
 }
 globalThis.QPJBVP2Modules=Object.freeze({
  classify(q,h,c){const p=prepared(h,c);return classifier.classify(p.projected.get(q.id),h,{...p.roleCtx,nativeSelection:c.nativeSemantic(q)});},
  rankRecall(q,h,c){return QPJBVP2Recall.rankRecall(q,h,prepared(h,c).rankCtx);},
  policy(h,c){return QPJBVP2M04.policy(h,c);}
 });
})();


/* #506 — T alone: browser bootstrap, original CommonJS engine unchanged except atomic selection hook. */
if(typeof window!=='undefined'){
(function(){
const baseModule={exports:{}};
(function(module,exports,window){
/* QPJB #423 — sélection uniquement ; aucune mutation ni ordre. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.QPJBCoherenceM4=api;
})(typeof window==='undefined'?null:window,function(){
  'use strict';
  const schema='QPJB_COHERENCE_M4_V1';
  const CORE=new Set(['ouv.passe','ouv.mineure','ouv.majeure','ouv.sa1','mineur.base','majeur.base','majeur.soutien','sa1.seuil','red.base']);
  const natural=new Set(['ouv.majeure','mineur.base','mineur.soutien','majeur.base','majeur.soutien','red.base','red.bicolore','second.base','intervenir.base','apres_inter.base','reponse_inter.base','reveil.base','apres_fit.base','barrage.ouverture','barrage.reponse']);
  const norm=x=>String(x??'').replace(/[\uFE0E\uFE0F]/g,'').trim().replace(/\s+/g,' ');
  const family=q=>String(q?.caseFamily||q?.id||'');
  function features(q,m){
    if(!q||!m?.concept||!Array.isArray(q.auction)||!Array.isArray(q.shape)||q.shape.length!==4||!q.shape.every(Number.isInteger)||!Number.isInteger(q.h))return null;
    const c=m.concept,a=norm(q.answer),shape=q.shape;
    if(!a)return null;
    const sequence=q.auction.map(norm).concat(a).join('|');
    const variants=[{seq:sequence,shape:shape.slice()}];
    // Miroirs structurels seulement. Jamais normaliser une enchère codée.
    if(natural.has(c))for(let mask=1;mask<4;mask++){
      const sh=shape.slice();
      if(mask&1)[sh[0],sh[1]]=[sh[1],sh[0]];
      if(mask&2)[sh[2],sh[3]]=[sh[3],sh[2]];
      variants.push({seq:sequence.replace(/[♥♠♣♦]/g,k=>({'♥':mask&1?'♠':'♥','♠':mask&1?'♥':'♠','♣':mask&2?'♦':'♣','♦':mask&2?'♣':'♦'})[k]),shape:sh});
    }
    variants.sort((x,y)=>x.seq<y.seq?-1:x.seq>y.seq?1:x.shape.join(',').localeCompare(y.shape.join(',')));
    let decision=c+'|'+variants[0].seq,distribution=variants[0].shape.join('-'),force=String(q.h);
    if(c==='ouv.passe'){
      // Ne pas confondre main franchement faible et frontière 11 H.
      force=q.h<=5?'0–5':q.h<=8?'6–8':q.h<=10?'9–10':'11+';
      distribution=shape.slice().sort((x,y)=>y-x).join('-');
    }else if(c==='ouv.mineure'){
      // L'égalité 3–3 / 4–4 et le choix de la plus longue sont des contrastes, pas des miroirs.
      decision=c+'|'+a+'|'+(shape[2]===shape[3]?'egalite-'+shape[2]:'longueur');
    }else if(c==='ouv.sa1'||c==='ouv.sa2'||c==='sa1.seuil'||c==='sa2.seuil'){
      distribution=shape.slice().sort((x,y)=>y-x).join('-');
    }
    return {decision,force,distribution,near:decision+'|'+force+'|'+distribution,criterion:decision+'|'+force};
  }
  const clean=a=>a?.result==='correct'&&!a.assisted&&!a.hadFreeError;
  function rank(ctx={}){
    if(!ctx||!Number.isInteger(ctx.session)||ctx.session<1||!Array.isArray(ctx.candidates)||!ctx.metadataById||ctx.history?.active)return [];
    const {session,metadataById:meta,category}=ctx;
    if(ctx.forcedReason==='rappel_erreur_aide')return [];
    const selected=(ctx.selected||[]).map(x=>x?.exercise||x).filter(Boolean);
    const chosen=selected.map(q=>({q,f:features(q,meta[q.id])})).filter(x=>x.f);
    const lookup=new Map((ctx.exercises||[]).map(q=>[q.id,q]));
    for(const q of ctx.candidates)if(q?.id)lookup.set(q.id,q);
    const recent=[],last=new Map();
    for(const e of ctx.history?.journal||[]){
      if(e.mode!=='parcours'||!Number.isInteger(e.session)||e.session>=session)continue;
      for(const a of e.answers||[]){
        const q=lookup.get(a.id),m=q&&meta[q.id];if(!m)continue;
        last.set(m.concept,Math.max(last.get(m.concept)||0,e.session));
        if(session-e.session<=2&&clean(a)){
          const f=features(q,m);if(f)recent.push({q,f,age:session-e.session});
        }
      }
    }
    // Une entrée ancienne atteste au plus une exposition datée, pas une réussite.
    for(const [id,r] of Object.entries(ctx.history?.entries||{})){
      const m=meta[id],s=r?.assessment?.lastSession;
      if(m&&Number.isInteger(s)&&s>=0&&s+1<session)last.set(m.concept,Math.max(last.get(m.concept)||0,s+1));
    }
    const ids=new Set(),out=[];
    for(const q of ctx.candidates){
      if(!q?.id||ids.has(q.id))continue;ids.add(q.id);
      const m=meta[q.id],f=features(q,m);if(!f)continue;
      let delta=0;const why=[];
      const same=chosen.filter(x=>x.f.decision===f.decision);
      if(same.some(x=>x.f.near===f.near)){delta-=32;why.push('même décision, force et distribution proches dans la séance')}
      else if(same.some(x=>x.f.criterion===f.criterion)){delta-=18;why.push('même décision et zone de force dans la séance')}
      else if(same.length){delta-=5;why.push('même décision mais contraste de force')}
      if(same.length&&same.every(x=>x.f.force!==f.force)){delta+=8;why.push('variation de force pour le même critère')}
      if(category!=='weakness'){
        const r=recent.filter(x=>x.f.near===f.near&&family(x.q)!==family(q));
        if(r.length){delta-=r.some(x=>x.age===1)?12:6;why.push('variante proche réussie sans aide récemment')}
      }
      // Le rappel fondamental ne concerne que la maintenance, jamais une découverte.
      // Bonus interconcept uniquement sur un plan explicite et sans rappel du même concept déjà choisi.
      const objective=ctx.objective;
      const allowed=Array.isArray(objective?.concepts)?objective.concepts:[];
      const gap=last.has(m.concept)?session-last.get(m.concept):0;
      if(category==='maintenance'&&CORE.has(m.concept)&&allowed.includes(m.concept)&&gap>=7&&!chosen.some(x=>meta[x.q.id]?.concept===m.concept)){
        delta+=Math.min(12,gap-5);why.push('rappel fondamental ancien autorisé par le plan');
      }
      // Aucun changement de preuve, de famille, de difficulté ou d'éligibilité.
      out.push({id:q.id,delta:Math.max(-44,Math.min(12,delta)),reason:why.join(' ; ')||'aucun signal de proximité ou dette autorisée'});
    }
    return out;
  }
  return Object.freeze({schema,features,rank});
});

})(baseModule,baseModule.exports,undefined);
const rankModule={exports:{}};
(function(module,exports,require){
'use strict';
// #446: experimental, no production activation. L = within-deck contrasts;
// R = clean recent repetition. Exact native stratum checked by the adapter.
const base=require('./quizz-coherence-m4-diversite.js');
const family=q=>String(q?.caseFamily||q?.id||'');
const clean=a=>a?.result==='correct'&&a.assisted===false&&a.hadFreeError===false;
const protectedConcept=new Set(['ouv.passe','ouv.mineure','majeur.soutien']);
const metaKey=m=>JSON.stringify([m?.concept,m?.stage,m?.minSession,m?.requires]);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function rank(ctx={}){
 const {session,category,metadataById:meta={},baselineId,policy='L'}=ctx;
 if(!Number.isInteger(session)||session<3||session>20||ctx.history?.active||ctx.forcedReason||
 !['discovery','maintenance'].includes(category)||!['L','R','T'].includes(policy))return [];
 const candidates=ctx.candidates||[],lookup=new Map((ctx.exercises||[]).map(q=>[q.id,q]));
 for(const q of candidates)lookup.set(q.id,q);
 const old=lookup.get(baselineId),m=meta[baselineId],f=base.features(old,m);
 if(!f||protectedConcept.has(m.concept)||old.difficulty>3)return [];
 const rest=(ctx.selected||[]).map(x=>x.exercise||x),local=rest.map(q=>base.features(q,meta[q.id])).filter(Boolean);
 const journal=(ctx.history?.journal||[]).filter(e=>e.mode==='parcours'&&e.session>=session-2&&e.session<session);
 if(journal.length!==2||new Set(journal.map(e=>e.session)).size!==2||journal.some(e=>e.answers?.length!==10))return [];
 const history=journal.flatMap(e=>e.answers).map(a=>({a,q:lookup.get(a.id)}));
 if(history.some(x=>!x.q))return [];
 const relevant=history.filter(x=>meta[x.q.id]?.concept===m.concept);
 // Never displace a local consolidation of a failed or assisted concept.
 if(relevant.some(x=>!clean(x.a)))return [];
 const past=relevant.map(x=>base.features(x.q,meta[x.q.id])).filter(Boolean);
 const count=(arr,v)=>arr.filter(x=>x.near===v.near).length;
 // T: evidence-wide guard and same-family substitution. A new ID may still
 // affect future trajectories; the S180 gate is unchanged.
 if(policy==='T'&&!history.every(x=>clean(x.a)))return [];
 const repeated=policy==='L'?count(local,f):policy==='R'?count(past,f):count(local,f)+count(past,f);
 if(!repeated)return [];
 // R only with a real independent success on the same decision. L can
 // contrast a first discovery within a complete deck (no invented mastery).
 if(policy==='R'&&!past.some(x=>x.decision===f.decision))return [];
 const used=new Set(rest.map(family)),out=[];
 for(const q of candidates){
  const v=base.features(q,meta[q.id]);
  if(!v||q.id===old.id||used.has(family(q))||q.theme!==old.theme||q.difficulty!==old.difficulty||
  q.answer!==old.answer||!same(q.auction,old.auction)||metaKey(meta[q.id])!==metaKey(m)||v.decision!==f.decision)continue;
  const localGain=count(local,f)-count(local,v),recentGain=count(past,f)-count(past,v);
  // A real force or shape contrast, not a new hand alone. Do not trade
  // a local repetition against a recent repetition (or vice versa).
  if(policy==='T'&&family(q)!==family(old))continue;
  if(v.near===f.near||localGain<0||recentGain<0||(policy==='L'?localGain:policy==='R'?recentGain:localGain+recentGain)<=0)continue;
  out.push({id:q.id,delta:Math.min(24,8*(localGain+recentGain)),reason:policy==='T'?'contraste au sein de la même famille après deux séances autonomes':policy==='L'?'contraste de force/distribution dans une décision répétée du deck':'contraste de force/distribution après réussite autonome récente',localGain,recentGain});
 }
 return out.sort((a,b)=>b.delta-a.delta||a.id.localeCompare(b.id));
}
module.exports=Object.freeze({schema:'QPJB_M4P_A_V1',rank});

})(rankModule,rankModule.exports,function(name){if(name!=="./quizz-coherence-m4-diversite.js")throw Error(name);return baseModule.exports;});
window.QPJB_M4P_A=rankModule.exports;
})();
/* Reprise 6 D — T seule. Extrait du choix atomique #505, sans autre politique.
 * La logique T est inchangée; aucune activation par ce fichier. */
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./quizz-coherence-m4p-a-rank.js'));
 else root.QPJBReprise6D=factory(root.QPJB_M4P_A);
})(typeof window==='undefined'?globalThis:window,function(T){
'use strict';
const schema='QPJB_COORDINATOR_ATOMIC_V1';
const clean=a=>a?.result==='correct'&&a.assisted===false&&a.hadFreeError===false;
const family=q=>String(q.caseFamily||q.id);
const c=(ctx,q)=>ctx.metadataById[q.id]?.concept;
function choose(ctx){
 const mode='T';
 const {session:s,history:h,selected,slots}=ctx;
 if(!Number.isInteger(s)||s<3||s>65||h?.active||selected.length!==10)return null;
 const rows=(h.journal||[]).filter(r=>r.mode==='parcours'&&r.session<s&&r.answers?.length===10);
 const recent=rows.filter(r=>r.session>=s-2);
 const autonomous=recent.length===2&&new Set(recent.map(r=>r.session)).size===2&&recent.every(r=>r.answers.every(clean));
 const exposed=new Set(rows.flatMap(r=>r.answers.map(a=>a.id)));
 const proposals=[];
 for(const slot of slots){
  const old=selected[slot.index]?.exercise;
  if(!old||old!==slot.baseline||!['nouveau_qcm','rappel_nouvelle_situation'].includes(selected[slot.index].reason))continue;
  const rest=selected.filter((_,i)=>i!==slot.index),used=new Set(rest.map(v=>family(v.exercise)));
  const base=slot.rows.find(x=>x.q===old);if(!base)continue;
  const rows=slot.rows.filter(x=>x.q===old||!used.has(family(x.q))&&!rest.some(v=>v.exercise.id===x.q.id));
  const emit=(x,reason,gain)=>proposals.push({index:slot.index,id:x.q.id,oldId:old.id,concept:c(ctx,x.q),oldConcept:c(ctx,old),cost:base.v-x.v,reason,gain,mode});
  if(mode==='T'&&s<=20&&T){
   const ranked=T.rank({...ctx,category:slot.category,priority:slot.priority,baselineId:old.id,selected:rest,candidates:rows.filter(x=>x.key===base.key&&x.v===base.v).map(x=>x.q),policy:'T'});
   for(const v of ranked){const x=rows.find(x=>x.q.id===v.id&&x.key===base.key&&x.v===base.v);if(x)emit(x,v.reason,v.localGain+v.recentGain)}
   continue;
  }
 }
 return proposals.sort((a,b)=>b.gain-a.gain||a.cost-b.cost||a.index-b.index||a.id.localeCompare(b.id))[0]||null;
}

return Object.freeze({schema,mode:'T',choose});
});


}
/* QPJB — parcours algorithmique V1.10 : preuves de maîtrise séparées des entraînements, sans IA ni API. */
(function(root,factory){
  let prerequis=root?.QPJBPrerequis,sessionPlan=root?.QPJBSessionPlan,durable=root?.QPJBDurableIntegration;
  if(typeof module!=='undefined'&&module.exports){
    try{prerequis=require('./quizz-prerequis.js')}
    catch(err){if(err.code!=='MODULE_NOT_FOUND'||!String(err.message).includes("'./quizz-prerequis.js'"))throw err;}
    sessionPlan=require('./quizz-session-plan.js');
    durable=require('./quizz-durable-integration.js');
  }
  if(!sessionPlan||sessionPlan.schema!=='QPJB_SESSION_PLAN_V1')throw Error('QPJB session plan unavailable');
  if(root?.document&&!sessionPlan.pedagogyReady)throw Error('QPJB pedagogical modules unavailable');
  const api=factory(prerequis,sessionPlan,durable);
  // A network/cache mix must not run this revision with an older quiz page.
  // CommonJS and isolated engine fixtures do not load through a script tag.
  if(root?.document?.currentScript?.src&&/quizz-parcours\.js(?:\?|$)/.test(root.document.currentScript.src)){
    const pageRevision=root.document.querySelector('meta[name="qpjb-catalogue-revision"]')?.content;
    if(!api.audit3000Revision||pageRevision!==api.audit3000Revision){
      const warn=()=>{
        if(!root.document.body)return;
        const message=root.document.createElement('p');message.setAttribute('role','alert');
        message.textContent='Mise à jour QPJB incomplète. Reconnectez-vous et rechargez cette page. Votre progression n’a pas été modifiée.';
        root.document.body.prepend(message);
      };
      if(root.document.body)warn();else root.document.addEventListener('DOMContentLoaded',warn,{once:true});
      throw Error('Incompatible QPJB page, metadata and engine revisions');
    }
  }
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root){
    root.QPJBParcours=api;
    // Le gros fichier quizz.html reste intact : la restauration se greffe
    // uniquement à côté du bouton d'export de la V1.
    if(root.document){
      const setupImport=()=>{
        const exportButton=root.document.getElementById('progress-export');
        if(!exportButton||root.document.getElementById('progress-import'))return;
        const button=root.document.createElement('button');
        button.id='progress-import';button.type='button';
        button.textContent='Importer une sauvegarde (JSON)';
        const input=root.document.createElement('input');
        input.type='file';input.id='progress-import-file';
        input.accept='.json,application/json';input.hidden=true;
        exportButton.insertAdjacentElement('afterend',button);
        button.insertAdjacentElement('afterend',input);
        // Explain the revision before a returning learner sees different
        // mastery indicators. Read-only here; the existing save path persists
        // the complete revised state including its archive.
        try{
          const migrated=api.load(root.localStorage.getItem('qpjb-sef-parcours-01'));
          if(migrated.audit3000Archive){
            const notice=root.document.createElement('p');
            notice.id='progress-audit3000-notice';
            notice.textContent='Mise à jour des QCM : vos séances terminées et anciennes réponses sont conservées dans la sauvegarde. Certaines preuves de maîtrise concernées par les corrections doivent être validées à nouveau.';
            input.insertAdjacentElement('afterend',notice);
          }
        }catch(_){/* storage unavailable: keep the existing import controls */}
        button.addEventListener('click',()=>input.click());
        input.addEventListener('change',async()=>{
          const file=input.files&&input.files[0];
          if(!file)return;
          const status=root.document.getElementById('progress-export-status');
          try{
            if(file.size>5_000_000)throw Error('Fichier trop volumineux (5 Mo maximum).');
            const raw=await file.text();
            const restored=api.importProgress(raw);
            // Autonome V22 : migrer vers l'état actif au lieu de n'écrire que la clé historique.
            if(typeof root.QPJBRestoreImportedProgress==='function'){
              root.QPJBRestoreImportedProgress(JSON.parse(raw),restored);
              return;
            }
            const key='qpjb-sef-parcours-01';
            const oldRaw=root.localStorage.getItem(key);
            const current=api.load(oldRaw);
            const msg='Restaurer '+restored.completed+' séance(s) terminée(s) à la place de '+
              current.completed+' ? Une copie locale de la progression actuelle sera conservée. '+
              'Le Quiz SEF classique ne sera pas modifié.';
            if(!root.confirm(msg)){
              if(status)status.textContent='Import annulé : progression actuelle conservée.';
              return;
            }
            // Pas de remplacement destructeur : enregistrer d'abord l'ancien état.
            if(oldRaw!==null){
              const backup=key+'-avant-import-'+new Date().toISOString().replace(/[:.]/g,'-');
              root.localStorage.setItem(backup,oldRaw);
            }
            root.localStorage.setItem(key,JSON.stringify(restored));
            if(status)status.textContent='Sauvegarde restaurée. Rechargement du parcours…';
            root.location.reload();
          }catch(err){
            if(status)status.textContent='Import refusé : '+String(err.message||err);
          }finally{input.value='';}
        });
      };
      if(root.document.readyState==='loading')
        root.document.addEventListener('DOMContentLoaded',setupImport,{once:true});
      else setupImport();
    }
  }
})(typeof window!=='undefined'?window:null,function factory(prerequis,sessionPlan,durable){
  'use strict';
  const VERSION=1;
  // Métadonnées de sélection purement descriptives : aucun changement des
  // poids, de l'éligibilité, de la notation ou des corrigés.
  const SELECTION_REASONS=[
    'equilibre_ouvertures','nouveau_qcm','rappel_erreur_aide',
    'rappel_nouvelle_situation','rappel_question','complement_catalogue','renforcement_lacune','transfert_contexte',
    'contraste_v39','pertinence_v40','rappel_transfert_v40','couverture_v47','report_v47','preparation_v47','pertinence_v48','contraste_v48','transition_v23'
  ];
  const validSelection=(item,id)=>item&&item.id===id&&
    ['nouveau','revision'].includes(item.kind)&&SELECTION_REASONS.includes(item.reason);
  const ROADMAP=[
    ['ouv',0],['majeur',1],['mineur',1],['sa',3],['red',4],
    ['second',6],['stayman',7],['apres_fit',8],['intervenir',10],
    ['contre',12],['reponse_inter',13],['apres_inter',14],
    ['barrage',17],['reveil',19],['roudi',22],['drury',24],
    ['fortes',26],['forcing',28],['multilandy',32],
    ['rubensohl',34],['michaels',36],['chelem',39]
  ];
  const INTRO=Object.fromEntries(ROADMAP);
  const family=x=>String(x.caseFamily||x.id);
  // La bonne enchère est déjà validée dans le catalogue : on n'infère rien
  // de la main. Une même réponse correcte répétée n'est pas une nouvelle notion.
  const bid=x=>String(x.answer||'').replace(/[\uFE0E\uFE0F\s]/g,'').trim();
  // Empreinte contextuelle tirée exclusivement des QCM déjà validés.
  const opener=x=>{
    const first=Array.isArray(x.auction)?String(x.auction[0]||''):'';
    const m=first.match(/:\s*([1-7](?:SA|[♣♦♥♠])|Passe|Contre|Surcontre)/);
    return m?m[1]:'';
  };
  const context=x=>x.theme+'|'+opener(x);
  const situation=x=>context(x)+'|'+bid(x);

  // Taxonomie volontairement prudente : on ne déduit pas une règle pédagogique
  // d'un commentaire libre. Les 903 cas catégorisés sont déterminés par
  // l'ouverture visible et le type d'enchère attendue (seulement à l'ouverture).
  const MICRO_LABELS={
    'ouv:passe':'Décider de passer',
    'ouv:mineure':'Choisir une ouverture mineure',
    'ouv:majeure':'Choisir une ouverture majeure',
    'ouv:sa':'Choisir une ouverture à Sans-Atout',
    'mineur:1♣':'Répondre à 1♣','mineur:1♦':'Répondre à 1♦',
    'majeur:1♥':'Répondre à 1♥','majeur:1♠':'Répondre à 1♠',
    'sa:1SA':'Répondre à 1SA','sa:2SA':'Répondre à 2SA',
    'red:mineure':'Redemander après une ouverture mineure',
    'red:majeure':'Redemander après une ouverture majeure',
    'second:mineure':'Deuxième enchère après une mineure',
    'second:majeure':'Deuxième enchère après une majeure',
    'intervenir:mineure':'Intervenir sur une ouverture mineure',
    'intervenir:majeure':'Intervenir sur une ouverture majeure',
    'intervenir:barrage':'Intervenir sur un deux faible',
    'contre:mineure':'Enchérir après un contre sur une mineure',
    'contre:majeure':'Enchérir après un contre sur une majeure',
    'contre:barrage':'Enchérir après un contre sur un deux faible',
    'apres_inter:mineure':'Répondre après intervention sur une mineure',
    'apres_inter:majeure':'Répondre après intervention sur une majeure',
    'reveil:mineure':'Réveiller après une ouverture mineure',
    'reveil:majeure':'Réveiller après une ouverture majeure',
    'reveil:barrage':'Réveiller après une ouverture au palier de deux'
  };

  // V1.4 : second niveau de suivi, distinct des micro-contextes V1.3.
  // Liste d'IDs figée après audit des justifications éditoriales. Un ID seul
  // ne suffit pas : rubrique et justification doivent toujours correspondre.
  const AXIS_LABELS={
    fit:'Reconnaissance et recherche du fit',
    force:'Évaluation de la force',
    palier:'Choix du palier'
  };
  const AXIS_AUDIT=[
    // Visa global 24/11 : huit motifs individualisés, 105 associations inchangées.
    ["fit","majeur","Soutien simple sur ouverture majeure",["SEF-026-3","SEF-026-1","SEF-027-2","SEF-027-1","SEF-N049-1","SEF-N049-3","SEF-N050-2","SEF-N050-1","SEF-N054-1","SEF-N055-2","SEF-N055-1"]],
    ["fit","mineur","Soutien mineur : différence entre main régulière et main avec singleton.",["SEF-V412-014","SEF-V412-015"]],
    ["fit","mineur","Choisir le soutien mineur faible à 2♣ avec une courte.",["SEF-020-1"]],
    ["fit","mineur","Soutien mineur simple : intégrer le singleton et le seuil de force.",["SEF-N031-2"]],
    ["fit","roudi","Déclencher le Roudi pour rechercher un fit 5-3",["SEF-V4-073-1","SEF-V4-085-3","SEF-V4-091-3"]],
    ["fit","roudi","Déclencher le Roudi à 2♣ avec cinq Piques et une force invitante.",["SEF-V4-079-3"]],
    ["fit","drury","Employer le Drury après un Passe d’entrée et un fit",["SEF-V4-104-1"]],
    ["fit","drury","Déclencher le Drury après Passe d'entrée avec quatre atouts et une force constructive.",["SEF-V4-098-1"]],
    ["fit","reponse_inter","Reconnaître le fit 5-3 après l’intervention du partenaire.",["SEF-V49-032"]],
    ["force","sa","Calcul élémentaire de la zone de manche face à Sans-Atout",["SEF-031-2","SEF-031-1","SEF-032-1","SEF-033-1","SEF-033-2","SEF-041-2","SEF-041-1","SEF-N088-3","SEF-N088-1","SEF-N089-2","SEF-N089-1","SEF-N090-1","SEF-N091-3","SEF-N091-1","SEF-N092-1","SEF-N092-2","SEF-N093-1","SEF-N093-3","SEF-N097-3","SEF-N097-1","SEF-N098-1","SEF-N098-2","SEF-N099-2","SEF-N099-1","SEF-N100-3","SEF-N100-2"]],
    ["force","apres_fit","Refuser tout espoir de manche avec l’ouverture minimale",["SEF-V4-001-1","SEF-V4-003-3","SEF-V4-013-3","SEF-V4-015-3"]],
    ["force","apres_fit","Apprécier une main non minimale pour proposer la manche",["SEF-V4-002-1","SEF-V4-004-1","SEF-V4-014-1","SEF-V4-016-2"]],
    ["force","apres_fit","Réévaluer la force avec une courte et un fit établi",["SEF-V4-007-1","SEF-V4-007-2","SEF-V4-008-1","SEF-V4-019-1","SEF-V4-020-1","SEF-V4-020-3"]],
    ["force","drury","Reconnaître le seuil exact du Drury : 10 HLD ne suffisent pas",["SEF-V4-097-1","SEF-V4-103-1"]],
    ["palier","second","Choix du contrat partiel après la redemande de l’ouvreur",["SEF-052-3","SEF-052-1","SEF-053-2","SEF-053-3","SEF-054-1","SEF-054-2","SEF-055-3","SEF-055-2","SEF-N134-1","SEF-N134-3","SEF-N135-3","SEF-N136-1","SEF-N137-1","SEF-N138-1","SEF-N138-2","SEF-N141-2","SEF-N142-1","SEF-N142-3","SEF-V44-025"]],
    ["palier","apres_fit","Déterminer le bon niveau après découverte du fit",["SEF-V4-012-1","SEF-V4-024-2"]],
    ["palier","apres_fit","Accepter 2SA essai généralisé avec un soutien majeur maximum.",["SEF-V4-010-1"]],
    ["palier","apres_fit","Évaluer le haut de zone du soutien sur 2SA essai après 1♠–2♠.",["SEF-V4-022-3"]],
    ["palier","apres_fit","Distinguer le barrage d’une proposition de manche",["SEF-V4-006-2","SEF-V4-018-1"]],
    ["palier","apres_fit","Distinguer 3♥ préventif de 2SA essai après un fit majeur.",["SEF-V4-005-2"]],
    ["palier","apres_fit","Reconnaître le barrage à 3♠ après 1♠–2♠, distinct d'un essai.",["SEF-V4-017-2"]],
    ["palier","apres_fit","Après 1♥–2♥–2SA, refuser l'essai généralisé avec un soutien minimum de 6 HLD.",["SEF-V4-009-1"]],
    ["palier","apres_fit","Distinguer soutien minimum et acceptation de manche après 1♥–2♥–2SA.",["SEF-V4-011-1"]],
    ["palier","apres_fit","Refuser un essai généralisé de manche avec un fit Pique minimum de 6 HLD.",["SEF-V4-021-1"]],
    ["palier","apres_fit","Ne pas confondre honneurs épars et soutien suffisant pour accepter la manche après 2SA d'essai.",["SEF-V4-023-3"]],
    ["palier","reveil","Distinguer un réveil à saut ou au palier de deux",["SEF-V4-053-4","SEF-V4-054-2","SEF-V4-070-2","SEF-V4-071-2","SEF-V4-072-3"]],
    ["palier","barrage","Évaluer la longueur et la qualité d’un barrage au palier de 3",["SEF-V3-099-3","SEF-V3-099-1","SEF-V3-100-4","SEF-V44-046","SEF-V44-047"]]
  ];
  const AXIS_BY_ID=Object.create(null);
  for(const [axis,theme,reason,ids] of AXIS_AUDIT){
    for(const id of ids)AXIS_BY_ID[id]={axis,theme,reason};
  }
  function axisKey(x){
    const proof=x&&AXIS_BY_ID[x.id];
    return proof&&x.theme===proof.theme&&x.difficultyReason===proof.reason
      ?proof.axis:null;
  }
  function axisWeaknesses(state,max=1){
    return Object.entries(state.axes||{})
      .filter(([key,r])=>Object.hasOwn(AXIS_LABELS,key)&&r&&r.score<=-2&&r.attempts>=2)
      .sort((a,b)=>a[1].score-b[1].score||
        a[1].lastSession-b[1].lastSession||a[0].localeCompare(b[0]))
      .slice(0,Math.max(0,Math.min(3,max)))
      .map(([key,r])=>({key,label:AXIS_LABELS[key],score:r.score}));
  }
  function auctionBid(x,role){
    const bids=Array.isArray(x.auction)?x.auction:[];
    for(const raw of bids){
      const str=String(raw||'');
      if(!str.startsWith(role))continue;
      const match=str.slice(role.length).match(/^\s*:\s*([1-7](?:SA|[♣♦♥♠]))/);
      if(match)return match[1];
    }
    return '';
  }
  const colorOf=b=>/[♣♦]$/.test(b)?'mineure':/[♥♠]$/.test(b)?'majeure':'';
  function microKey(x){
    const t=x.theme,partner=auctionBid(x,'Partenaire'),
      own=auctionBid(x,'Vous'),other=auctionBid(x,'Adversaire');
    let key=null;
    if(t==='ouv'){
      const answer=bid(x);
      if(answer==='Passe')key='ouv:passe';
      else if(/^1[♣♦]$/.test(answer))key='ouv:mineure';
      else if(/^1[♥♠]$/.test(answer))key='ouv:majeure';
      else if(answer==='1SA'||answer==='2SA')key='ouv:sa';
    }else if(t==='mineur'&&/^1[♣♦]$/.test(partner))key='mineur:'+partner;
    else if(t==='majeur'&&/^1[♥♠]$/.test(partner))key='majeur:'+partner;
    else if(t==='sa'&&/^[12]SA$/.test(partner))key='sa:'+partner;
    else if(t==='red'&&/^1[♣♦♥♠]$/.test(own))key='red:'+colorOf(own);
    else if(t==='second'&&/^1[♣♦♥♠]$/.test(partner))key='second:'+colorOf(partner);
    else if((t==='intervenir'||t==='contre'||t==='reveil')&&/^[12][♣♦♥♠]$/.test(other))
      key=t+':'+(other[0]==='2'?'barrage':colorOf(other));
    else if(t==='apres_inter'&&/^1[♣♦♥♠]$/.test(partner))
      key=t+':'+colorOf(partner);
    return key&&Object.hasOwn(MICRO_LABELS,key)?key:null;
  }
  function weaknesses(state,max=2){
    const records=state.micros||{};
    return Object.entries(records)
      .filter(([k,v])=>Object.hasOwn(MICRO_LABELS,k)&&v&&v.score<=-2&&v.attempts>=2)
      .sort((a,b)=>a[1].score-b[1].score||a[1].lastSession-b[1].lastSession||a[0].localeCompare(b[0]))
      .slice(0,Math.max(0,Math.min(5,max)))
      .map(([key,v])=>({key,label:MICRO_LABELS[key],score:v.score}));
  }
  const int=(x,fallback=0)=>Number.isInteger(x)&&x>=0?x:fallback;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  // Les entrées suivent la DERNIÈRE pratique, le champ assessment suit la
  // DERNIÈRE preuve d'une séance ordinaire (et rien d'autre).
  // Pour les anciennes sauvegardes, laisser la lecture historique inchangée :
  // elles ne permettent pas de reconstituer rétroactivement le mode d'origine.
  function assessmentOf(entry){
    if(!entry||typeof entry!=='object')return null;
    if(Object.hasOwn(entry,'assessment'))return entry.assessment;
    if(!['correct','wrong','skipped'].includes(entry.result))return null;
    return {result:entry.result,assisted:!!entry.assisted,
      lastSession:int(entry.lastSession)};
  }
  // Catalogue revision computed from the pinned audit manifests: material
  // changes or changes of concept/theme/family/difficulty/micro/axis.
  // The key list and both aggregate buckets are independently checked in CI.
  const AUDIT3000_REVISION='audit3000-guided-v1';
  const AUDIT3000_RISK=Object.freeze({"SEF-020-1":["mineur","mineur:1♣","fit"],"SEF-N002-1":["ouv","ouv:majeure"],"SEF-N020-1":["ouv","ouv:sa"],"SEF-N031-2":["mineur","mineur:1♣","fit"],"SEF-N041-2":["mineur","mineur:1♦"],"SEF-N049-3":["majeur","majeur:1♥","fit"],"SEF-N050-1":["majeur","majeur:1♥","fit"],"SEF-N054-1":["majeur","majeur:1♠","fit"],"SEF-N055-1":["majeur","majeur:1♠","fit"],"SEF-N067-1":["majeur","majeur:1♥"],"SEF-N091-1":["sa","sa:1SA","force"],"SEF-V3-051-1":["intervenir","intervenir:majeure"],"SEF-V3-052-2":["intervenir","intervenir:majeure"],"SEF-V3-053-1":["intervenir","intervenir:mineure"],"SEF-V3-053-3":["intervenir","intervenir:mineure"],"SEF-V3-054-2":["intervenir","intervenir:mineure"],"SEF-V3-054-1":["intervenir","intervenir:mineure"],"SEF-V3-055-1":["intervenir","intervenir:majeure"],"SEF-V3-055-2":["intervenir","intervenir:majeure"],"SEF-V3-056-4":["intervenir","intervenir:majeure"],"SEF-V3-056-1":["intervenir","intervenir:majeure"],"SEF-V3-086-2":["apres_inter","apres_inter:majeure"],"SEF-V3-107-2":["barrage"],"SEF-V4-050-2":["reveil","reveil:mineure"],"SEF-V4-053-4":["reveil","reveil:majeure","palier"],"SEF-V4-055-3":["reveil","reveil:majeure"],"SEF-V4-056-2":["reveil","reveil:majeure"],"SEF-V4-057-2":["reveil","reveil:mineure"],"SEF-V4-057-4":["reveil","reveil:mineure"],"SEF-V4-058-3":["reveil","reveil:mineure"],"SEF-V4-059-2":["reveil","reveil:majeure"],"SEF-V4-059-1":["reveil","reveil:majeure"],"SEF-V4-060-4":["reveil","reveil:majeure"],"SEF-V4-069-1":["reveil","reveil:mineure"],"SEF-V4-070-2":["reveil","reveil:mineure","palier"],"SEF-V4-071-2":["reveil","reveil:mineure","palier"],"SEF-V4-072-3":["reveil","reveil:mineure","palier"],"SEF-V44-001":["ouv","ouv:mineure"],"SEF-V44-017":["red","red:mineure"],"SEF-V44-018":["red","red:mineure"],"SEF-V44-022":["second","second:mineure"],"SEF-V44-026":["stayman"],"SEF-V44-027":["stayman"],"SEF-V44-031":["stayman"],"SEF-V44-043":["apres_inter","apres_inter:majeure"],"SEF-V44-044":["apres_inter","apres_inter:majeure"],"SEF-V44-058":["reveil","reveil:majeure"],"SEF-V44-059":["reveil","reveil:mineure"],"SEF-V44-061":["reveil","reveil:majeure"],"SEF-V44-064":["roudi"],"SEF-V45-017":["forcing"],"SEF-V411-006":["red","red:mineure"],"SEF-V412-001":["red","red:majeure"],"SEF-V412-015":["mineur","mineur:1♣","fit"],"SEF-V413-012":["apres_inter","apres_inter:majeure"],"SEF-V416-004":["second","second:majeure"],"SEF-V417-009":["second","second:mineure"],"SEF-V420-009":["apres_inter","apres_inter:mineure"],"SEF-V421-006":["apres_inter","apres_inter:majeure"],"SEF-V422-003":["apres_inter","apres_inter:majeure"],"SEF-V484-011":["drury"],"SEF-V484-012":["drury"],"SEF-V487-003":["fortes"],"SEF-L01-C-04":["rubensohl"],"SEF-L04-028":["reveil","reveil:majeure"],"SEF-L10-021":["reveil","michaels","reveil:majeure"],"SEF-L06-021":["majeur","majeur:1♥"],"SEF-L08-020":["contre","contre:mineure"],"SEF-L10-013":["reponse_inter"],"SEF-L13-002":["roudi"],"SEF-L13-016":["sa","sa:1SA"],"SEF-L13-019":["sa","sa:1SA"],"SEF-L14-002":["multilandy"],"SEF-L14-006":["roudi"],"SEF-L20-005":["barrage"],"SEF-L20-006":["reveil","reveil:majeure"],"SEF-L21-003":["roudi"],"SEF-L21-005":["apres_fit"],"SEF-L21-006":["apres_fit"],"SEF-L21-007":["apres_fit"],"SEF-L22-007":["red","red:mineure"],"SEF-L24-004":["reveil","reveil:majeure"],"SEF-L25-002":["stayman"],"SEF-L25-005":["stayman"],"SEF-L26-001":["reveil","reveil:majeure"],"SEF-L27-004":["barrage"],"SEF-L27-005":["red","red:mineure"],"SEF-L29-003":["red","red:mineure"],"SEF-L30-001":["fortes"],"SEF-L33-005":["ouv","ouv:majeure"],"SEF-L34-004":["reveil","reveil:majeure"],"SEF-L37-004":["sa"],"SEF-L38-001":["sa"],"SEF-L40-001":["sa"],"SEF-L41-001":["sa"],"SEF-L42-003":["sa","sa:1SA"],"SEF-L43-005":["sa"],"SEF-Q26-M2-002":["rubensohl"],"V1-M4-006":["reveil","michaels","reveil:mineure"],"V1-M4-007":["reveil","michaels","reveil:mineure"],"V1-M4-008":["reveil","reveil:majeure"],"V2-M1-003":["ouv","ouv:sa"],"V2-M1-031":["mineur","mineur:1♣"],"V2-M2-007":["sa"],"V2-M2-008":["sa"],"V2-M2-013":["sa"],"V2-M2-040":["stayman"],"V2-M3-030":["second","second:majeure"],"V2-M4-023":["contre","contre:mineure"],"V2-M5-023":["multilandy"],"V2-M6-001":["roudi"],"V2-M6-005":["roudi"],"V2-M6-008":["drury"],"SEF-Q400-A-024":["ouv","ouv:passe"],"SEF-Q400-A-039":["majeur","majeur:1♥"],"SEF-Q400-B-006":["ouv","ouv:sa"],"SEF-Q400-B-036":["stayman"],"SEF-Q400-B-042":["sa","sa:2SA"],"SEF-Q400-B-047":["sa"],"SEF-Q400-B-048":["sa"],"SEF-Q400-B-059":["roudi"],"SEF-Q400-B-071":["roudi"],"SEF-Q400-B-084":["drury"],"SEF-Q400-B-091":["sa"],"SEF-Q400-B-093":["sa"],"SEF-Q400-C-039":["contre","contre:mineure"],"SEF-Q400-C-063":["red","red:mineure"],"SEF-Q400-C-078":["barrage"],"SEF-Q400-C-079":["barrage"],"SEF-Q400-C-089":["apres_inter","apres_inter:majeure"],"SEF-Q400-D-018":["forcing"],"SEF-Q685-A-037":["mineur","mineur:1♦"],"SEF-Q685-A-071":["majeur","majeur:1♥"],"SEF-Q685-A-073":["majeur","majeur:1♥"],"SEF-Q685-A-074":["majeur","majeur:1♠"],"SEF-Q685-A-075":["majeur","majeur:1♠"],"SEF-Q685-A-076":["majeur","majeur:1♠"],"SEF-Q685-A-077":["majeur","majeur:1♠"],"SEF-Q685-A-111":["second","second:mineure"],"SEF-Q685-A-127":["second","second:mineure"],"SEF-Q685-A-130":["second","second:mineure"],"SEF-Q685-B-024":["sa","sa:1SA"],"SEF-Q685-B-052":["stayman"],"SEF-Q685-B-056":["stayman"],"SEF-Q685-B-058":["stayman"],"SEF-Q685-B-063":["sa","sa:1SA"],"SEF-Q685-B-065":["sa"],"SEF-Q685-B-066":["sa"],"SEF-Q685-B-067":["sa"],"SEF-Q685-B-083":["drury"],"SEF-Q685-B-089":["sa"],"SEF-Q685-B-090":["sa"],"SEF-Q685-B-091":["sa"],"SEF-Q685-B-092":["sa"],"SEF-Q685-B-093":["sa"],"SEF-Q685-B-094":["sa"],"SEF-Q685-B-095":["sa"],"SEF-Q685-B-096":["sa"],"SEF-Q685-B-097":["sa"],"SEF-Q685-B-121":["sa"],"SEF-Q685-B-130":["sa"],"SEF-Q685-B-132":["roudi"],"SEF-Q685-B-134":["roudi"],"SEF-Q685-B-143":["roudi"],"SEF-Q685-B-157":["drury"],"SEF-Q685-B-158":["drury"],"SEF-Q685-B-167":["drury"],"SEF-Q685-C-040":["contre","contre:majeure"],"SEF-Q685-C-069":["red","red:mineure"],"SEF-Q685-C-071":["red","red:mineure"],"SEF-Q685-C-114":["reveil","reveil:majeure"],"SEF-Q685-C-115":["reveil","reveil:majeure"],"SEF-Q685-C-136":["apres_inter","apres_inter:majeure"],"SEF-Q685-D-043":["multilandy"],"SEF-Q685-D-061":["rubensohl"],"SEF-Q685-D-062":["rubensohl"],"SEF-Q685-D-063":["rubensohl"],"SEF-Q685-D-064":["rubensohl"],"SEF-Q685-D-065":["rubensohl"],"SEF-Q685-D-066":["rubensohl"],"SEF-Q685-D-067":["rubensohl"],"SEF-Q685-D-068":["rubensohl"],"SEF-Q685-D-081":["michaels"],"SEF-Q685-D-082":["michaels"],"SEF-Q685-D-085":["michaels"]});
  const audit3000Enabled=Object.keys(prerequis?.byId||{}).length>=3000&&
    prerequis.byId['SEF-L10-021']?.concept==='michaels.choix'&&
    prerequis.byId['SEF-V3-086-2']?.concept==='competitif.spoutnik';
  function empty(){return {version:VERSION,completed:0,entries:{},skills:{},micros:{},axes:{},
    ...(audit3000Enabled?{audit3000Revision:AUDIT3000_REVISION}:{}),
    active:null,journal:[],difficultyFeedback:[],difficultyAdjustment:0};}
  // Optional observed first bid only. Old journals remain unchanged after load.
  const firstGuessEvidence=a=>a?.hadFreeError===true&&typeof a.firstGuess==='string'&&/^(?:Passe|Contre|Surcontre|[1-7](?:♣|♦|♥|♠|SA))$/.test(a.firstGuess)&&!(a.result==='correct'&&a.firstGuess===a.choice)?{firstGuess:a.firstGuess}:{};
  // Référence facultative du départage historique, distincte du journal observé.
  // Une référence absente ou corrompue ne change jamais les réponses ni leurs preuves.
  function validOrderReference(ids,reference){
    return Array.isArray(ids)&&Array.isArray(reference)&&ids.length>0&&ids.length<=20&&
      reference.length===ids.length&&new Set(ids).size===ids.length&&
      new Set(reference).size===reference.length&&reference.every(id=>typeof id==='string'&&ids.includes(id));
  }
  function referenceAnswers(event){
    const answers=event.answers||[];
    if(event.mode!=='parcours'||!validOrderReference(answers.map(a=>a.id),event.orderReferenceIds))return answers;
    const byId=new Map(answers.map(a=>[a.id,a]));
    return event.orderReferenceIds.map(id=>byId.get(id));
  }
  // Experimental full ordering: snapshot only themes whose relative order
  // changes. The native skill recurrence is replayed with real answers.
  const skillFields=['level','clean','errors','lastCleanSession','lastLevelChangeSession'];
  function validSkillBase(base,completed){
    if(!base||typeof base!=='object'||Array.isArray(base))return false;
    const keys=Object.keys(base);
    return keys.length>0&&keys.length<=Object.keys(INTRO).length&&keys.every(t=>{
      if(!Object.hasOwn(INTRO,t))return false;
      const v=base[t];
      return v===null||(v&&typeof v==='object'&&!Array.isArray(v)&&
        Object.keys(v).length===skillFields.length&&skillFields.every(k=>Object.hasOwn(v,k))&&
        Number.isInteger(v.level)&&v.level>=1&&v.level<=5&&Number.isInteger(v.clean)&&v.clean>=0&&v.clean<=3&&
        Number.isInteger(v.errors)&&v.errors>=0&&v.errors<=2&&
        ['lastCleanSession','lastLevelChangeSession'].every(k=>v[k]===null||Number.isInteger(v[k])&&v[k]>=0&&v[k]<=completed));
    });
  }
  function sameSkill(a,b){
    return !!a&&!!b&&skillFields.every(k=>a[k]===b[k]);
  }
  function changedOrderThemes(historical,proposed,byId){
    if(!validOrderReference(historical,proposed)||historical.some(id=>!byId.has(id)))return [];
    const themes=[...new Set(historical.map(id=>byId.get(id).theme))];
    return themes.filter(t=>historical.filter(id=>byId.get(id).theme===t).join('|')!==
      proposed.filter(id=>byId.get(id).theme===t).join('|'));
  }
  function loadObserved(raw){
    let old=raw;
    if(typeof raw==='string'){try{old=JSON.parse(raw)}catch(_){old=null}}
    const s=empty();
    if(!old||typeof old!=='object'||old.version!==VERSION)return s;
    s.completed=clamp(int(old.completed),0,100000);
    if(old.entries&&typeof old.entries==='object'&&!Array.isArray(old.entries)){
      for(const [id,r] of Object.entries(old.entries)){
        if(!r||typeof r!=='object'||id.length>100)continue;
        if(!['correct','wrong','skipped'].includes(r.result))continue;
        s.entries[id]={result:r.result,assisted:!!r.assisted,
          lastSession:clamp(int(r.lastSession),0,s.completed),
          due:clamp(int(r.due),0,100010),seen:clamp(int(r.seen,1),1,10000),
          streak:clamp(int(r.streak),0,10000),family:String(r.family||id)};
        if(Object.hasOwn(r,'assessment')){
          const a=r.assessment;
          s.entries[id].assessment=a&&typeof a==='object'&&!Array.isArray(a)&&
            ['correct','wrong','skipped'].includes(a.result)&&
            Number.isInteger(a.lastSession)&&a.lastSession>=0&&a.lastSession<=s.completed
            ?{result:a.result,assisted:!!a.assisted,lastSession:a.lastSession}:null;
        }
      }
    }
    if(old.skills&&typeof old.skills==='object'&&!Array.isArray(old.skills)){
      for(const [id,v] of Object.entries(old.skills)){
        if(!Object.hasOwn(INTRO,id)||!v||typeof v!=='object')continue;
        s.skills[id]={level:clamp(int(v.level,1),1,5),
          clean:clamp(int(v.clean),0,3),errors:clamp(int(v.errors),0,2),
          lastCleanSession:Number.isInteger(v.lastCleanSession)&&v.lastCleanSession>=0
            ?clamp(v.lastCleanSession,0,s.completed):null,
          lastLevelChangeSession:Number.isInteger(v.lastLevelChangeSession)&&v.lastLevelChangeSession>=0
            ?clamp(v.lastLevelChangeSession,0,s.completed):null};
      }
    }
    // Nouvelles données facultatives. Les sauvegardes V1/V1.1/V1.2 ne
    // contiennent pas ce champ : leur progression précédente reste intacte.
    if(old.micros&&typeof old.micros==='object'&&!Array.isArray(old.micros)){
      for(const [key,v] of Object.entries(old.micros)){
        if(!Object.hasOwn(MICRO_LABELS,key)||!v||typeof v!=='object')continue;
        const attempts=clamp(int(v.attempts),0,100000);
        s.micros[key]={
          score:clamp(Number.isInteger(v.score)?v.score:0,-3,3),
          attempts,independent:clamp(int(v.independent),0,attempts),
          lastSession:clamp(int(v.lastSession),0,s.completed),
          lastScoredSession:Number.isInteger(v.lastScoredSession)&&v.lastScoredSession>=0
            ?clamp(v.lastScoredSession,0,s.completed):null,
          sessionBase:clamp(Number.isInteger(v.sessionBase)?v.sessionBase:0,-3,3),
          sessionResult:v.sessionResult==='clean'||v.sessionResult==='weak'?v.sessionResult:null
        };
      }
    }

    // Les sauvegardes antérieures ne contiennent pas d'axes : aucun score
    // n'est déduit rétroactivement des réponses passées.
    if(old.axes&&typeof old.axes==='object'&&!Array.isArray(old.axes)){
      for(const [key,v] of Object.entries(old.axes)){
        if(!Object.hasOwn(AXIS_LABELS,key)||!v||typeof v!=='object')continue;
        const attempts=clamp(int(v.attempts),0,100000);
        s.axes[key]={
          score:clamp(Number.isInteger(v.score)?v.score:0,-3,3),
          attempts,independent:clamp(int(v.independent),0,attempts),
          lastSession:clamp(int(v.lastSession),0,s.completed),
          lastScoredSession:Number.isInteger(v.lastScoredSession)&&v.lastScoredSession>=0
            ?clamp(v.lastScoredSession,0,s.completed):null,
          sessionBase:clamp(Number.isInteger(v.sessionBase)?v.sessionBase:0,-3,3),
          sessionResult:v.sessionResult==='clean'||v.sessionResult==='weak'?v.sessionResult:null
        };
      }
    }
    if(old.active&&typeof old.active==='object'&&Array.isArray(old.active.ids)){
      const ids=old.active.ids.filter(x=>typeof x==='string'&&x.length<=100);
      if(ids.length&&ids.length<=20&&new Set(ids).size===ids.length){
        const answers={};
        if(old.active.answers&&typeof old.active.answers==='object'){
          for(const [k,v] of Object.entries(old.active.answers)){
            const i=Number(k);
            if(!Number.isInteger(i)||i<0||i>=ids.length||!v||!['correct','wrong','skipped'].includes(v.result))continue;
            answers[i]={result:v.result,choice:typeof v.choice==='string'?v.choice:null,
              assisted:!!v.assisted,hadFreeError:!!v.hadFreeError,...firstGuessEvidence(v)};
          }
        }
        s.active={ids,index:clamp(int(old.active.index),0,ids.length-1),
          answers,createdAt:int(old.active.createdAt,s.completed)};
        // Facultatif : les séances commencées avant ce suivi restent lisibles.
        // Aucun motif de sélection n'est réinventé a posteriori.
        if(Array.isArray(old.active.selection)&&old.active.selection.length===ids.length&&
          old.active.selection.every((v,i)=>validSelection(v,ids[i])))
          s.active.selection=old.active.selection.map(v=>({
            id:v.id,kind:v.kind,reason:v.reason
          }));
        if(old.active.mode!=='consolidation'&&validOrderReference(ids,old.active.orderReferenceIds))
          s.active.orderReferenceIds=old.active.orderReferenceIds.slice();
        if(s.active.orderReferenceIds&&validSkillBase(old.active.orderSkillBase,s.completed)&&
          Array.isArray(old.active.orderSkillRecordedIds)){
          const observed=Object.keys(answers).map(i=>ids[Number(i)]),recorded=old.active.orderSkillRecordedIds;
          if(recorded.length===observed.length&&new Set(recorded).size===recorded.length&&recorded.every(id=>observed.includes(id))){
            s.active.orderSkillBase=Object.fromEntries(Object.entries(old.active.orderSkillBase).map(([k,v])=>[k,v===null?null:Object.fromEntries(skillFields.map(field=>[field,v[field]]))]));
            s.active.orderSkillRecordedIds=recorded.slice();
          }
        }
        if(old.active.mode==='consolidation'){
          s.active.mode='consolidation';
          if(Array.isArray(old.active.targets)&&old.active.targets.length===ids.length&&
             old.active.targets.every(target=>focusLabel(target)))
            s.active.targets=old.active.targets.slice();
        }
      }
    }
    if(Number.isInteger(old.lastConsolidatedAt)&&old.lastConsolidatedAt>=0)
      s.lastConsolidatedAt=clamp(old.lastConsolidatedAt,0,s.completed);
    if(old.lastConsolidation&&typeof old.lastConsolidation==='object'){
      const report=old.lastConsolidation,counts=validCounts(report.counts);
      if(counts&&counts.total>=4&&
        Number.isInteger(report.atSession)&&report.atSession>=0&&report.atSession<=s.completed){
        let parts=[];
        if(Array.isArray(report.parts)&&report.parts.length<=2&&
           report.parts.every(x=>x&&focusLabel(x.target)&&validCounts(x.counts))){
          parts=report.parts.map(x=>({target:x.target,counts:validCounts(x.counts)}));
          const sum=parts.reduce((total,x)=>total+x.counts.total,0);
          if(sum!==counts.total||new Set(parts.map(x=>x.target)).size!==parts.length)parts=[];
        }
        s.lastConsolidation={atSession:report.atSession,counts,parts};
      }
    }
    // C4: separate practice log. Never interpreted as ordinary assessment or
    // used to reconstruct native entries, evidence, scores or deadlines.
    if(Array.isArray(old.foundationRecalls)){
      const rows=old.foundationRecalls.slice(-1000).filter(ev=>ev&&
        Number.isInteger(ev.session)&&ev.session>=66&&ev.session<=s.completed+1&&
        Array.isArray(ev.answers)&&ev.answers.length>=4&&ev.answers.length<=6&&
        new Set(ev.answers.map(a=>a?.id)).size===ev.answers.length&&
        ev.answers.every(a=>a&&typeof a.id==='string'&&a.id.length<=100&&
          ['correct','wrong','skipped'].includes(a.result)&&
          (a.choice===null||typeof a.choice==='string')&&
          typeof a.assisted==='boolean'&&typeof a.hadFreeError==='boolean'));
      if(new Set(rows.map(ev=>ev.session)).size===rows.length&&rows.length)
        s.foundationRecalls=rows.map(ev=>({session:ev.session,recordedAt:typeof ev.recordedAt==='string'?ev.recordedAt:null,
          answers:ev.answers.map(a=>({id:a.id,result:a.result,choice:a.choice===null?null:a.choice.slice(0,100),
            assisted:a.assisted,hadFreeError:a.hadFreeError,...firstGuessEvidence(a)}))}));
    }
    // Champs facultatifs : les anciennes sauvegardes restent lisibles sans historique reconstruit.
    if(Array.isArray(old.journal)){
      s.journal=old.journal.slice(-1000).filter(event=>
        event&&['parcours','consolidation'].includes(event.mode)&&
        Number.isInteger(event.session)&&event.session>=1&&event.session<=s.completed+1&&
        Array.isArray(event.answers)&&event.answers.length<=20&&event.answers.length>0&&
        event.answers.every(a=>a&&typeof a.id==='string'&&a.id.length<=100&&
          ['correct','wrong','skipped'].includes(a.result)&&
          (a.choice===null||typeof a.choice==='string'))
      ).map(event=>({
        mode:event.mode,session:event.session,
        recordedAt:typeof event.recordedAt==='string'?event.recordedAt:null,
        ...(event.mode==='parcours'&&validOrderReference(event.answers.map(a=>a.id),event.orderReferenceIds)
          ?{orderReferenceIds:event.orderReferenceIds.slice()}:{}),
        answers:event.answers.map(a=>({
          id:a.id,result:a.result,choice:a.choice===null?null:a.choice.slice(0,100),
          assisted:!!a.assisted,hadFreeError:!!a.hadFreeError,...firstGuessEvidence(a),
          theme:typeof a.theme==='string'?a.theme:null,
          difficulty:Number.isInteger(a.difficulty)?a.difficulty:null,
          family:typeof a.family==='string'?a.family:null,
          micro:typeof a.micro==='string'?a.micro:null,
          axis:typeof a.axis==='string'?a.axis:null,
          ...(SELECTION_REASONS.includes(a.selectionReason)&&
            ['nouveau','revision'].includes(a.selectionKind)
            ?{selectionKind:a.selectionKind,selectionReason:a.selectionReason}:{})
        }))
      }));
    }
    s.difficultyAdjustment=Number.isInteger(old.difficultyAdjustment)?
      clamp(old.difficultyAdjustment,-2,2):0;
    if(Array.isArray(old.difficultyFeedback)){
      s.difficultyFeedback=old.difficultyFeedback.filter(f=>f&&
        Number.isInteger(f.session)&&f.session>=1&&f.session<=s.completed&&
        ['increase','same','decrease'].includes(f.choice)).slice(-100)
        .map(f=>({session:f.session,choice:f.choice,
          recordedAt:typeof f.recordedAt==='string'?f.recordedAt:null}));
    }
    return s;
  }
  // Old observations are never regraded. Move only incompatible evidence
  // out of the live scoring journal, with exact original rows kept in the
  // archive. Old non-reconstructible aggregate buckets are conservatively
  // restarted, not fabricated by replaying an incomplete journal.
  function applyAudit3000Revision(s,raw){
    if(!audit3000Enabled)return s;
    let old=raw;if(typeof raw==='string'){try{old=JSON.parse(raw)}catch(_){old=null}}
    if(!old||old.version!==VERSION)return s;
    if(old.audit3000Revision===AUDIT3000_REVISION){
      const archive=old.audit3000Archive;
      if(archive&&typeof archive==='object'&&!Array.isArray(archive)&&archive.revision===AUDIT3000_REVISION)
        s.audit3000Archive=JSON.parse(JSON.stringify(archive));
      return s;
    }
    const risk=id=>Object.hasOwn(AUDIT3000_RISK,id);
    const touched=new Set(),archive={revision:AUDIT3000_REVISION,completedAtMigration:s.completed,
      entries:{},journal:[],foundationRecalls:[],active:null,aggregates:{skills:{},micros:{},axes:{}}};
    function note(id){if(risk(id))touched.add(id);}
    for(const [id,r] of Object.entries(s.entries))if(risk(id)){
      note(id);archive.entries[id]=r;delete s.entries[id];
    }
    function filterRows(rows,store,order){
      return (rows||[]).flatMap((event,index)=>{
        const removed=event.answers.filter(a=>risk(a.id));
        if(!removed.length)return [event];
        removed.forEach(a=>note(a.id));store.push({index,event});
        const answers=event.answers.filter(a=>!risk(a.id));
        if(!answers.length)return [];
        const copy={...event,answers};
        if(order&&Array.isArray(copy.orderReferenceIds))
          copy.orderReferenceIds=copy.orderReferenceIds.filter(id=>!risk(id));
        return [copy];
      });
    }
    s.journal=filterRows(s.journal,archive.journal,true);
    if(s.foundationRecalls){
      // A foundation recall is an indivisible 4-6-card historical event.
      // Keep its exact record in the archive if any card was revised.
      s.foundationRecalls=s.foundationRecalls.filter((event,index)=>{
        const ids=event.answers.filter(a=>risk(a.id)).map(a=>a.id);
        if(!ids.length)return true;
        ids.forEach(note);archive.foundationRecalls.push({index,event});return false;
      });
    }
    if(s.active){
      const stale=Object.keys(s.active.answers).filter(i=>risk(s.active.ids[Number(i)]));
      if(stale.length){
        archive.active=JSON.parse(JSON.stringify(s.active));
        for(const i of stale){note(s.active.ids[Number(i)]);delete s.active.answers[i];}
        // Keep the deck and unaffected answers. Present the first revised
        // unanswered card again rather than showing an obsolete correction.
        const first=s.active.ids.findIndex((_,i)=>!Object.hasOwn(s.active.answers,i));
        if(first>=0)s.active.index=first;
      }
    }
    // A legacy aggregate can contain earlier attempts even if a recent
    // entry was superseded. The affected question buckets are known from
    // the exact old and new catalogue. Do not touch unrelated buckets.
    const buckets=new Set([...touched].flatMap(id=>AUDIT3000_RISK[id]));
    for(const key of buckets){
      for(const field of ['skills','micros','axes'])if(Object.hasOwn(s[field],key)){
        archive.aggregates[field][key]=s[field][key];delete s[field][key];
      }
    }
    if(s.active&&touched.size&&s.active.orderSkillBase){
      if(!archive.active)archive.active=JSON.parse(JSON.stringify(s.active));
      delete s.active.orderSkillBase;delete s.active.orderSkillRecordedIds;
    }
    if(touched.size)s.audit3000Archive=archive;
    return s;
  }
  function load(raw){return applyAudit3000Revision(loadObserved(raw),raw);}
  function themeFloor(exercises,theme){
    const values=exercises.filter(x=>x.theme===theme).map(x=>x.difficulty);
    return values.length?Math.min(...values):1;
  }
  function levelFor(state,exercises,theme){
    return Math.max(themeFloor(exercises,theme),state.skills[theme]?.level||1);
  }
  function hash(str){let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}

  // Une seule porte d'entrée pédagogique, partagée par parcours et consolidation.
  const FOUNDATIONS=['ouv','majeur','mineur','sa','red','second','stayman'];
  const openingPass=q=>q.theme==='ouv'&&bid(q)==='Passe';
  const simplePass=q=>openingPass(q)&&q.difficulty===1&&Number.isInteger(q.h)&&q.h<12;
  const weakAnswer=a=>a.result!=='correct'||a.assisted||a.hadFreeError;
  function metadata(q){
    const m=prerequis?.schema==='QPJB_PREREQUIS_V1'&&prerequis.byId&&Object.hasOwn(prerequis.byId,q.id)&&prerequis.byId[q.id];
    if(!m||typeof m.concept!=='string'||!m.concept||!Number.isInteger(m.stage)||m.stage<0||m.stage>3||
       !Number.isInteger(m.minSession)||m.minSession<0||!Array.isArray(m.requires)||
       m.requires.some(r=>!r||typeof r.concept!=='string'||!Number.isInteger(r.minExposure)||r.minExposure<1))
      return null;
    // Visa pédagogique 26/11 : ces soutiens simples réguliers à trois
    // atouts introduisent le fit 5-3, au lieu d'exiger un fit déjà vu.
    // Les autres prérequis du catalogue et les situations avancées restent intacts.
    if(['SEF-028-2','SEF-028-1','SEF-N048-3','SEF-N048-1','SEF-N053-2','SEF-N053-1','SEF-C-006'].includes(q.id)&&
      majorThree(q)&&q.difficulty<=2&&m.concept==='majeur.soutien'&&m.minSession===1)
      return {...m,stage:0,requires:m.requires.filter(r=>r.concept!=='majeur.soutien')};
    // V39: align only the explicitly scheduled S7/S8 elementary Stayman
    // cases with their lesson calendar (completed courses, zero-based).
    // Keep stage, actual exposure requirements and difficulty gates intact.
    const v39Calendar={
      'SEF-V3-011-1':6,'SEF-V3-013-4':6,'SEF-V416-007':6,
      'SEF-V3-005-1':7,'SEF-V3-002-1':7,'SEF-V3-006-3':7,'SEF-Q400-B-033':7
    }[q.id];
    if(q[Symbol.for('QPJB.guidedStaymanV39')]===true&&v39Calendar!==undefined&&q.difficulty<=3&&
       ['sa1.stayman.reponse','sa1.stayman.suite'].includes(m.concept)&&m.minSession>v39Calendar)
      return {...m,minSession:v39Calendar};
    return m;
  }
  function evidence(state,exercises){
    const byId=new Map(exercises.map(q=>[q.id,q]));
    const seen=new Map(),basic=new Map(),proofs=new Map(),lastTheme={},lastFamily={},lastConcept={};
    const weakConcept={},weakContext={},localHistory=new Map();
    const recent=[];
    function add(map,key,value){if(!map.has(key))map.set(key,new Set());map.get(key).add(value)}
    function observe(q,a,s){
      const m=metadata(q);if(!m)return;
      add(seen,m.concept,q.id);
      if(!localHistory.has(m.concept))localHistory.set(m.concept,[]);
      localHistory.get(m.concept).push({family:family(q),difficulty:q.difficulty,session:s,weak:weakAnswer(a),skipped:a.result==='skipped'});
      if(q.difficulty<=3)add(basic,m.concept,family(q));
      if(!weakAnswer(a)){
        if(!proofs.has(m.concept))proofs.set(m.concept,[]);
        proofs.get(m.concept).push({family:family(q),difficulty:q.difficulty,session:s});
      }
      lastTheme[q.theme]=Math.max(lastTheme[q.theme]??-1,s);
      lastConcept[m.concept]=Math.max(lastConcept[m.concept]??-1,s);
    }
    for(const event of state.journal||[]){
      if(event.mode!=='parcours'||event.session>state.completed)continue;
      for(const a of event.answers||[]){
        const q=byId.get(a.id);if(!q)continue;
        observe(q,a,event.session-1);
        if(event.session>state.completed-5)recent.push({q,a,s:event.session-1});
      }
    }
    // Les sauvegardes anciennes sans journal ne prouvent pas de maîtrise fine.
    // Une entrée ordinaire explicitement évaluée constitue une exposition unique,
    // sans extrapoler son nombre de répétitions ni un succès indépendant.
    for(const q of exercises){
      const r=state.entries?.[q.id];if(!r)continue;
      lastFamily[family(q)]=Math.max(lastFamily[family(q)]??-1,r.lastSession);
      lastTheme[q.theme]=Math.max(lastTheme[q.theme]??-1,r.lastSession);
      const m=metadata(q);
      if(m&&r.assessment&&r.assessment.lastSession<state.completed){
        add(seen,m.concept,q.id);
        if(q.difficulty<=3)add(basic,m.concept,family(q));
        lastConcept[m.concept]=Math.max(lastConcept[m.concept]??-1,r.assessment.lastSession);
      }
    }
    for(const {q,a,s} of recent){
      if(!weakAnswer(a))continue;
      const m=metadata(q),w=6-(state.completed-s);
      if(m)weakConcept[m.concept]=(weakConcept[m.concept]||0)+w;
      weakContext[context(q)]=(weakContext[context(q)]||0)+w;
    }
    const byConcept=new Map();
    for(const q of exercises){
      const m=metadata(q);
      if(!m)continue;
      if(!byConcept.has(m.concept))byConcept.set(m.concept,[]);
      byConcept.get(m.concept).push(q);
    }
    const localTargets=new Map(),localFragility=new Map();
    for(const [key,items] of byConcept){
      const floor=Math.min(...items.map(q=>q.difficulty));
      const history=localHistory.get(key)||[];
      const sessions=[...new Set(history.map(r=>r.session))].slice(-6);
      const recentLocal=history.filter(r=>sessions.includes(r.session));
      const clean=recentLocal.filter(r=>!r.weak);
      const weakSessions=new Set(recentLocal.filter(r=>r.weak&&!r.skipped).map(r=>r.session));
      const lastWeak=Math.max(-1,...weakSessions);
      const recovery=clean.filter(r=>r.session>lastWeak);
      const cleanSessions=new Set(recovery.map(r=>r.session));
      const weak=weakSessions.size>=2&&cleanSessions.size<2;
      let target=floor;
      if(recovery.length){
        // Three sessions and two families for promotion; isolated successes
        // or assisted attempts never increase the target.
        for(let level=floor;level<5;level++){
          const atLevel=recovery.filter(r=>r.difficulty>=level);
          if(new Set(atLevel.map(r=>r.session)).size>=3&&new Set(atLevel.map(r=>r.family)).size>=2)
            target=Math.max(target,level+1);
          else if(new Set(atLevel.map(r=>r.session)).size>=2&&new Set(atLevel.map(r=>r.family)).size>=2)
            target=Math.max(target,level);
        }
      }
      if(weak)target=Math.max(floor,target-1);
      localTargets.set(key,target);
      if(weak)localFragility.set(key,{lastWeak,weakSessions:weakSessions.size});
    }
    return {seen,basic,proofs,byConcept,lastTheme,lastFamily,lastConcept,weakConcept,weakContext,recent,localTargets,localFragility,localHistory};
  }
  const V15_CALENDAR={"SEF-N082-2":5,"SEF-V44-016":5,"SEF-039-2":5,"SEF-040-2":5,"SEF-034-1":5,"SEF-036-1":5,"SEF-045-1":5,"SEF-V411-003":5,"SEF-Q685-A-113":5,"SEF-049-1":5,"V2-M1-027":6,"SEF-PN26-M1-016":6,"SEF-V3-017-2":6,"SEF-V44-026":6,"SEF-V44-028":6,"SEF-V44-031":6,"SEF-V49-022":6,"SEF-V3-011-1":6,"SEF-V3-013-4":6,"SEF-V416-007":6,"SEF-V3-015-1":7,"SEF-V3-005-1":7,"SEF-V3-002-1":7,"SEF-V3-006-3":7,"SEF-Q400-B-033":7,"SEF-Q685-B-018":7,"SEF-V3-018-1":7,"SEF-V422-007":7,"SEF-V4-001-1":7,"SEF-V410-001":7,"SEF-N101-3":8,"SEF-N104-1":8,"SEF-Q26-M2-007":8,"SEF-Q400-A-088":8,"SEF-V4-002-1":8,"SEF-V44-052":8,"SEF-V44-023":8,"SEF-V49-024":8,"SEF-V412-001":8,"SEF-V44-014":8,"SEF-L40-001":9,"SEF-L38-001":9,"SEF-L23-006":9,"SEF-Q26-M2-008":9,"SEF-V4-009-1":9,"SEF-V4-010-1":9,"SEF-V486-008":9,"SEF-V486-007":9,"SEF-Q26-M2-021":9,"SEF-V3-004-1":9};
  function v37Window(state){
    const s=state.completed,p=difficultyPace(state);
    if(p.independent!==10||p.effective<=0||s<2||s>=20)return new Set();
    return new Set(PROGRAMME65.slice(s+1,Math.min(20,s+1+Math.min(2,p.lookahead)))
      .flatMap(p=>p.g.filter(g=>g[0]==='objectif'||g[0]==='transition').flatMap(g=>g[1])));
  }
  function v37ProofIds(state){
    const proven=new Map();
    for(const ev of state.journal||[])if(ev.mode==='parcours'&&ev.session<=state.completed)for(const a of ev.answers||[]){
      const c=prerequis.byId[a.id]?.concept;if(!c||weakAnswer(a))continue;
      if(!proven.has(c))proven.set(c,new Set());proven.get(c).add(a.id);
    }
    return proven;
  }
  function v37Calendar(q,state,e,m,options){
    if(options?.difficultyV37Calendar!==true||options.difficultyV37!==true||q.difficulty>3||m.stage!==0||q.theme==='ouv')return false;
    // Revisiting a genuinely attempted early card stays possible after a change of preference.
    if((state.journal||[]).some(ev=>ev.mode==='parcours'&&ev.session<=state.completed&&ev.answers.some(a=>a.id===q.id&&a.result!=='skipped')))return true;
    const s=state.completed;
    if(options.difficultyV37Pause===true||Math.max(Math.min(INTRO[q.theme],V15_CALENDAR[q.id]??Infinity),m.minSession)>s+2||!v37Window(state).has(q.id))return false;
    const proven=v37ProofIds(state);
    return m.requires.every(r=>(proven.get(r.concept)?.size||0)>=r.minExposure);
  }
  function evaluate(q,state,e,options){
    const s=state.completed,m=metadata(q),reasons=[];
    if(!Object.hasOwn(INTRO,q.theme)||!Number.isInteger(q.difficulty)||q.difficulty<1||q.difficulty>5)
      reasons.push('catalogue-invalid');
    if(!m)return {eligible:false,reasons:[...reasons,'prerequisite-metadata-missing']};
    if((s<Math.min(INTRO[q.theme],V15_CALENDAR[q.id]??Infinity)||s<m.minSession)&&!v37Calendar(q,state,e,m,options))reasons.push('calendar');
    if(q.theme==='ouv'&&bid(q)==='2♣'&&s<INTRO.fortes)reasons.push('strong-opening');
    if(s===0&&q.theme!=='ouv')reasons.push('first-openings-only');
    if(s===0&&q.theme==='ouv'&&q.id!=='SEF-EDITORIAL-S1-V15-20H'&&(!['1♣','1♦','1♥','1♠','1SA','Passe'].includes(bid(q))||
      q.difficulty!==1||(openingPass(q)&&!simplePass(q))))reasons.push('first-basic-opening');
    for(const r of m.requires){
      if((e.seen.get(r.concept)?.size||0)<r.minExposure)
        reasons.push('exposure:'+r.concept+':'+r.minExposure);
    }
    const lower=key=>(e.byConcept.get(key)||[]).filter(v=>v.difficulty<q.difficulty);
    if(q.difficulty>=4){
      const threshold=q.difficulty===5?3:2;
      const floor=q.difficulty===5?Math.max(18,(INTRO[q.theme]||0)+5):Math.max(8,(INTRO[q.theme]||0)+3);
      if(s<floor)reasons.push('difficulty-calendar');
      // La notion peut être nouvelle mais avancée : seules les dépendances
      // explicites de M1 peuvent alors fournir les fondamentaux.
      const keys=lower(m.concept).length?[m.concept]:[...new Set(m.requires.map(r=>r.concept))];
      const available=new Set(keys.flatMap(key=>lower(key).map(family)));
      const proof=keys.flatMap(key=>(e.proofs.get(key)||[]).filter(p=>p.difficulty<q.difficulty));
      const families=new Set(proof.map(p=>p.family));
      const sessions=new Set(proof.map(p=>p.session));
      const exposed=keys.some(key=>lower(key).some(v=>e.seen.get(key)?.has(v.id)));
      const ownBasics=(e.byConcept.get(m.concept)||[]).filter(v=>v.difficulty<=3&&metadata(v).stage<=1);
      if(!available.size||!exposed||(ownBasics.length&&!ownBasics.some(v=>e.seen.get(m.concept)?.has(v.id))))
        reasons.push('difficulty-foundation');
      // Plusieurs bonnes réponses d'une même séance ne suffisent pas.
      // Si une seule famille élémentaire existe, des séances indépendantes
      // successives permettent néanmoins de progresser.
      if(!available.size||families.size<Math.min(threshold,available.size)||sessions.size<threshold)
        reasons.push('difficulty-independent');
    }else if(q.difficulty===3&&m.stage>=1&&lower(m.concept).length&&
      !lower(m.concept).some(v=>e.seen.get(m.concept)?.has(v.id)))
      reasons.push('difficulty-foundation');
    return {eligible:reasons.length===0,reasons};
  }
  function eligibility(q,state,exercises,options){return evaluate(q,state,evidence(state,exercises),options)}
  // Lecture seule pour le coordinateur M2/M3 : cibles locales, fragilités
  // et preuves historiques distinctes. Ni statut acquis, ni autorisation
  // d'ignorer eligibility(). Ne persiste aucune donnée supplémentaire.
  function adaptiveDiagnostics(state,exercises){
    const e=evidence(state,exercises);
    return [...e.localTargets].map(([concept,target])=>{
      const proof=e.proofs.get(concept)||[],fragility=e.localFragility.get(concept);
      return {concept,target,adjustedTarget:clamp(target+(state.difficultyAdjustment||0),1,5),
        fragile:!!fragility,lastWeak:fragility?.lastWeak??null,
        weakSessions:fragility?.weakSessions??0,exposedIds:e.seen.get(concept)?.size||0,
        proofFamilies:new Set(proof.map(r=>r.family)).size,
        proofSessions:new Set(proof.map(r=>r.session)).size};
    });
  }
  function eligiblePool(exercises,state,e=evidence(state,exercises),options){
    // Une erreur d'intégration ne doit jamais devenir un accès par défaut.
    if(exercises.some(q=>!metadata(q)))throw Error('QPJB: prérequis manquants ou invalides (catalogue incomplet)');
    // S1 V5 variants are introduced only by the explicit initial deck.
    // Once attempted they participate in ordinary spaced revision; they do not
    // expand the discovery pool for pre-V5 profiles or create extra lessons.
    return exercises.filter(q=>(!/^SEF-EDITORIAL-(?:S1-V5-(?:04|07|09)|S2-V2-(?:04|08))$/.test(q.id)||Object.hasOwn(state.entries||{},q.id))&&(q.id!=='SEF-043-1'||state.completed>=5||Object.hasOwn(state.entries||{},q.id))&&evaluate(q,state,e,options).eligible);
  }
  function passWeakness(state,e){
    if((state.micros?.['ouv:passe']?.score||0)<0)return true;
    return e.recent.some(({q,s})=>openingPass(q)&&state.completed-s<=3&&
      state.entries?.[q.id]&&weakAnswer(state.entries[q.id]));
  }
  const minorMajor4=q=>q.theme==='mineur'&&q.auction?.length===1&&((bid(q)==='1♥'&&q.shape?.[1]===4)||(bid(q)==='1♠'&&q.shape?.[0]===4));
  const minorNotrump=q=>q.theme==='mineur'&&q.auction?.length===1&&bid(q)==='1SA'&&q.shape?.[0]<4&&q.shape?.[1]<4;
  const majorSupport=q=>q.theme==='majeur'&&/^1[♥♠]$/.test(opener(q))&&/^[2-7][♥♠]$/.test(bid(q))&&bid(q)[1]===opener(q)[1];
  const majorThree=q=>majorSupport(q)&&q.auction?.length===1&&bid(q)==='2'+opener(q)[1]&&q.shape?.[opener(q)==='1♠'?0:1]===3;
  const minorSupport=q=>q.theme==='mineur'&&/^1[♣♦]$/.test(opener(q))&&/^[2-7][♣♦]$/.test(bid(q))&&bid(q)[1]===opener(q)[1];
  const openBid=q=>q.theme==='ouv'&&!openingPass(q);
  // Les Passes sont une alternative de base, pas des questions de fin de séance.
  // Bornes en positions (1-indexées), pas une séquence de réponses imposée.
  // Même décision naturelle, transposée dans une autre couleur : éviter
  // les exercices miroirs successifs sans confondre les enchères codées.
  function decisionPattern(q,mode){
    const o=opener(q),a=bid(q);
    if(q.auction?.length===1){
      if(majorSupport(q))return 'fit-majeur|'+a[0];
      if(minorSupport(q))return 'fit-mineur|'+a[0];
      if(q.theme==='mineur'&&/^1[♣♦]$/.test(o)&&/^1[♥♠]$/.test(a))return 'reponse-majeure-sur-mineure';
      if(q.theme==='mineur'&&/^1[♣♦]$/.test(o)&&a==='1SA')return 'reponse-sa-sur-mineure';
      if(q.theme==='majeur'&&/^1[♥♠]$/.test(o)&&a==='1SA')return 'reponse-sa-sur-majeure';
    }
    if(mode==='legacy')return '';
    const concept=metadata(q)?.concept;
    if(!concept||!a)return '';
    const sequence=[...(Array.isArray(q.auction)?q.auction:[]),a]
      .map(v=>String(v).replace(/[\uFE0E\uFE0F]/g,'').trim().replace(/\s+/g,' ')).join('|');
    // Seulement les concepts naturels : ne jamais transformer un Texas,
    // une réponse au Blackwood ou une enchère conventionnelle en son miroir.
    // Les ouvertures mineures restent contrastées (meilleure mineure).
    const natural=/^(ouv\.majeure|mineur\.base|mineur\.soutien|majeur\.soutien|majeur\.base|red\.base|red\.bicolore|second\.base|intervenir\.base|apres_inter\.base|reponse_inter\.base|reveil\.base|apres_fit\.base|barrage\.ouverture|barrage\.reponse)$/.test(concept);
    const variants=[sequence];
    if(natural)for(let mask=1;mask<4;mask++){
      variants.push(sequence.replace(/[♥♠♣♦]/g,c=>({
        '♥':mask&1?'♠':'♥','♠':mask&1?'♥':'♠',
        '♣':mask&2?'♦':'♣','♦':mask&2?'♣':'♦'
      })[c]));
    }
    return concept+'|'+variants.sort()[0];
  }
  function passDeadlines(s,count,length){
    if(!count||s>2||length!==10)return [];
    return (s===0?[2,5,7]:[4,7]).slice(0,count);
  }
  function passOrderOK(deck,s){
    if(s>2||deck.length!==10)return true;
    const positions=deck.flatMap((q,i)=>openingPass(q)?[i+1]:[]);
    if(s===0&&(positions.length!==3||deck.some(q=>openingPass(q)&&!simplePass(q))))return false;
    if(s===1&&(!positions.length||positions.length>2))return false;
    if(s===2&&positions.length>1)return false;
    const deadlines=passDeadlines(s,positions.length,deck.length);
    return positions.every((pos,i)=>pos<=deadlines[i]&&(!i||pos-positions[i-1]>=2));
  }
  // Sélection et ordre indépendants. Les bornes de Passe sont dures ;
  // les autres critères d'alternance restent des coûts souples.
  function learningPairs(deck,state){
    const pairs=[];
    const already=test=>Object.keys(state.entries||{}).some(id=>test(id));
    const concept=q=>metadata(q)?.concept;
    const add=(a,b)=>{if(a.id!==b.id)pairs.push([a.id,b.id]);};
    const before=(first,then,seen)=>{if(!seen)for(const a of deck.filter(first))for(const b of deck.filter(then))add(a,b);};
    before(q=>concept(q)==='chelem.blackwood.declenchement',q=>concept(q)==='chelem.cles',already(id=>prerequis.byId[id]?.concept==='chelem.blackwood.declenchement'));
    const twoKey=q=>concept(q)==='chelem.cles'&&['5♥','5♠'].includes(bid(q));
    before(twoKey,q=>concept(q)==='chelem.blackwood.suite',!deck.some(twoKey));
    const request=q=>concept(q)==='sa.gambling'&&/^Partenaire : 3SA/.test(q.auction?.[0]||'')&&bid(q)==='4♣';
    const correct=q=>concept(q)==='sa.gambling'&&/^Vous : 3SA/.test(q.auction?.[0]||'');
    before(request,correct,already(id=>['SEF-L27-004','SEF-Q26-M2-015','SEF-Q685-D-035','SEF-Q685-D-174','V2-M2-042'].includes(id)));
    // V21: when these cases coexist, explain the convention through its
    // first use before asking for a continuation, even on a clean trajectory.
    if(state.completed===36){
      const trigger=q=>q.id==='SEF-Q400-D-006';
      before(q=>concept(q)==='forcing.base',trigger,false);
      before(trigger,q=>concept(q)==='forcing.troisieme'&&!trigger(q),false);
    }
    if(state.completed===53){
      const opening=q=>concept(q)==='sa.gambling'&&!(q.auction||[]).length;
      before(opening,q=>concept(q)==='sa.gambling'&&!opening(q),false);
    }
    if(state.completed===41){
      before(q=>q.theme==='multilandy',q=>q.id==='SEF-V486-021',false);
    }
    if(state.completed===35){
      before(q=>concept(q)==='fortes.redemande',q=>concept(q)==='fortes.suite',false);
      before(q=>q.theme==='fortes',q=>q.id==='SEF-Q400-D-003',false);
    }
    return pairs;
  }
  function learningOrderOK(deck,state){const pos=new Map(deck.map((q,i)=>[q.id,i]));return learningPairs(deck,state).every(([a,b])=>pos.get(a)<pos.get(b));}
  function logicalOrder(items,state,exerciseOf=x=>x.exercise,options={}){
    if(items.length<2)return items.slice();
    const s=state.completed;
    const prerequisites=learningPairs(items.map(exerciseOf),state);
    const salt=s+'|'+items.map(x=>exerciseOf(x).id).sort().join('|')+'|'+
      (state.journal||[]).slice(-2).map(ev=>referenceAnswers(ev).map(a=>a.result+Number(!!a.assisted)).join('')).join('|');
    const earlyOrder=s===1&&items.length===10&&items.filter(x=>openBid(exerciseOf(x))).length>=2;
    const totalPass=items.filter(x=>openingPass(exerciseOf(x))).length;
    const deadlines=options.targetedPassConsolidation?[]:passDeadlines(s,totalPass,items.length);
    const features=items.map(x=>{
      const q=exerciseOf(x);
      return {q,pattern:decisionPattern(q),concept:metadata(q)?.concept||'',
        answer:bid(q),shape:Array.isArray(q.shape)?q.shape.join(','):'',
        kind:x.kind||x.target||''};
    });
    const mixedKinds=new Set(features.map(x=>x.kind).filter(Boolean)).size>1;
    const priorityCounts=order=>{
      let exact=0,triples=0;
      for(let i=1;i<order.length;i++){
        const a=exerciseOf(order[i]),b=exerciseOf(order[i-1]);
        if(bid(a)===bid(b))exact++;
        if(s>0&&i>1&&a.theme===b.theme&&b.theme===exerciseOf(order[i-2]).theme)triples++;
      }
      return {exact,triples};
    };
    function search(mode='m4'){
    const legacy=mode==='legacy',wide=mode==='wide';
    let beam=[{seq:[],mask:0,cost:0,tie:0}];
    // Les sessions normales ont dix questions ; limite explicite pour API n<=20.
    for(let pos=0;pos<items.length;pos++){
      const next=[];
      for(const node of beam){
        const last=node.seq.length?exerciseOf(items[node.seq.at(-1)]):null,prev=node.seq.length>1?exerciseOf(items[node.seq.at(-2)]):null;
        const usedPass=node.seq.filter(i=>openingPass(exerciseOf(items[i]))).length;
        for(let i=0;i<items.length;i++){
          if(node.mask&(1<<i))continue;
          const q=exerciseOf(items[i]),pass=openingPass(q);
          if(prerequisites.some(([a,b])=>b===q.id&&!node.seq.some(j=>exerciseOf(items[j]).id===a)))continue;
          if(earlyOrder&&pos<2&&!openBid(q))continue;
          // Introduire chaque type de réponse simple avant le premier fit,
          // pas toutes ses variantes : sinon les deux fits miroir sont
          // mécaniquement repoussés en fin de séance.
          if(earlyOrder&&majorSupport(q)&&[minorMajor4,minorNotrump].some(test=>
            items.some(v=>test(exerciseOf(v)))&&!node.seq.some(j=>test(exerciseOf(items[j])))))continue;
          if(deadlines.length){
            if(pass&&last&&openingPass(last))continue;
            const used=usedPass+Number(pass);
            // Un choix n'est admissible que si chaque Passe restant peut
            // encore respecter sa borne et la séparation entre deux Passes.
            const remainingFeasible=deadlines.slice(used).every((deadline,k)=>
              pos+2+Number(pass)+2*k<=deadline);
            if(!remainingFeasible||used<deadlines.filter(d=>d<=pos+1).length)continue;
          }else if(!options.targetedPassConsolidation&&s===0&&totalPass&&items.length>=totalPass*2-1){
            if(pos===2&&!usedPass&&!pass)continue;
            if(pass&&last&&openingPass(last))continue;
            if(totalPass-usedPass-Number(pass)>Math.ceil((items.length-pos-1-Number(pass))/2))continue;
          }
          let c=0;
          const f=features[i],l=features[node.seq.at(-1)],p=features[node.seq.at(-2)],
            pp=features[node.seq.at(-3)];
          if(last){
            if(f.answer===l.answer)c+=legacy?100:wide?30000:300;
            if(legacy){
              const pattern=decisionPattern(q,'legacy');
              if(pattern&&pattern===decisionPattern(last,'legacy'))c+=100;
            }else{
            if(f.pattern&&f.pattern===l.pattern)c+=150;
            // Une deuxième main proche reste utile, mais pas immédiatement
            // ni après un seul exercice lorsque la séance offre une alternative.
            if(p&&f.pattern&&f.pattern===p.pattern)c+=18;
            if(p&&f.concept&&f.concept===l.concept&&f.concept===p.concept)c+=10;
            // Ne pas substituer un rythme ABAB mécanique à un bloc monotone.
            if(s>0&&pp&&q.theme===p.q.theme&&last.theme===pp.q.theme&&q.theme!==last.theme)c+=7;
            // Motifs intacts ; pénalité faible seulement sur les séries de 3.
            if(s>0&&mixedKinds&&p&&f.kind&&f.kind===l.kind&&f.kind===p.kind)c+=3;
            }
            if(s>0&&q.theme===last.theme)c+=3;
            if(s>0&&prev&&q.theme===last.theme&&q.theme===prev.theme)c+=legacy?100:wide?30000:300;
            if(q.h===last.h&&Number.isInteger(q.h))c+=8;
            if(f.shape&&f.shape===l.shape)c+=7;
            if(context(q)===context(last)&&opener(q))c+=5;
            if(s===0&&prev&&openingPass(prev)&&!openingPass(last)&&pass)c+=4;
          }
          next.push({seq:[...node.seq,i],mask:node.mask|(1<<i),cost:node.cost+c,
            tie:hash(salt+'|'+node.seq.join(',')+'|'+q.id)});
        }
      }
      if(!next.length){
        if(deadlines.length)throw Error('QPJB: ordre des Passes impossible');
        return items.slice();
      }
      next.sort((a,b)=>a.cost-b.cost||a.tie-b.tie);
      beam=next.slice(0,wide?192:48);
    }
    return beam[0].seq.map(i=>items[i]);
    }
    let ordered=search();
    let quality=priorityCounts(ordered);
    // Garder les anciennes garanties en priorité. Une recherche de secours
    // n'est utile que si la première solution présente une collision.
    if(quality.exact||quality.triples){
      const previous=search('legacy'),prior=priorityCounts(previous);
      if(quality.exact>prior.exact||quality.triples>prior.triples){
        ordered=previous;quality=prior;
      }
      if(quality.exact||quality.triples){
        const expanded=search('wide'),next=priorityCounts(expanded);
        if(next.exact<=quality.exact&&next.triples<=quality.triples&&
          next.exact+next.triples<quality.exact+quality.triples)ordered=expanded;
      }
    }
    return ordered;
  }
  // #528 — teacher-led curriculum. Generated from the three independently
  // reviewed plans; native eligibility, scoring, evidence and persistence remain.
  const PROGRAMME65=[{"o":"Décider Passe ou ouverture au palier de un selon H/HL, majeure cinquième, meilleure mineure et zones 1SA (15–17) / 2SA (20–21).","g":[["objectif",["SEF-013-1","SEF-N023-1","SEF-Q26-M1-003","SEF-V49-003","SEF-Q26-M1-002","SEF-Q400-A-001","SEF-Q400-A-003","SEF-Q400-A-004","SEF-Q400-A-005","SEF-Q400-A-006","SEF-Q400-A-007","SEF-Q685-A-009","SEF-Q685-A-010","SEF-Q685-A-011","SEF-Q685-A-012","SEF-Q685-A-013"],"initial"],["objectif",["SEF-012-1","SEF-N007-1","SEF-N005-1","SEF-009-1","SEF-Q400-A-009","SEF-Q400-A-010","SEF-Q400-A-011","SEF-Q400-A-012","SEF-Q400-A-013","SEF-Q400-A-014","SEF-Q400-A-015","SEF-Q685-A-014","SEF-Q685-A-015","SEF-Q685-A-016","SEF-Q685-A-017","SEF-Q685-A-018","SEF-Q685-A-019","SEF-Q685-A-020","SEF-Q685-A-021","SEF-Q685-A-022","SEF-Q685-A-023","SEF-Q685-A-024","SEF-Q685-A-025","SEF-Q685-A-026","SEF-Q685-A-027","SEF-Q685-A-028"],"initial"],["objectif",["SEF-006-2","SEF-007-2","SEF-V44-003","SEF-Q400-A-018","SEF-Q400-A-019","SEF-Q400-A-021","SEF-Q400-A-022","SEF-Q685-A-029","SEF-Q685-A-030","SEF-Q685-A-031","SEF-Q685-A-032","SEF-Q685-A-033","SEF-Q685-A-034","SEF-Q685-A-035"],"initial"],["objectif",["SEF-001-1","SEF-002-3","SEF-003-2","SEF-Q400-B-001","SEF-Q400-B-002","SEF-Q400-B-003","SEF-Q400-B-089","SEF-Q685-B-001","SEF-Q685-B-002","SEF-Q685-B-003","SEF-Q685-B-004","SEF-Q685-B-005","SEF-Q685-B-006"],"initial"]],"r":["SEF-013-1","SEF-N023-1","SEF-Q26-M1-003","SEF-012-1","SEF-N007-1","SEF-N005-1","SEF-009-1","SEF-006-2","SEF-007-2","SEF-003-2"]},{"o":"Choisir une première réponse naturelle; reconnaître un fit majeur 5–3 sans le confondre avec une ouverture.","g":[["objectif",["SEF-015-1","SEF-016-3","SEF-020-3","SEF-024-2","SEF-Q400-A-026","SEF-Q400-A-028","SEF-Q400-A-029","SEF-Q400-A-030","SEF-Q400-A-031","SEF-Q400-A-032","SEF-Q400-A-033","SEF-Q400-A-034","SEF-Q685-A-038","SEF-Q685-A-039","SEF-Q685-A-040","SEF-Q685-A-041","SEF-Q685-A-042","SEF-Q685-A-043","SEF-Q685-A-044","SEF-Q685-A-045","SEF-Q685-A-046","SEF-Q685-A-047","SEF-Q685-A-048","SEF-Q685-A-049","SEF-Q685-A-050","SEF-Q685-A-051","SEF-Q685-A-052","SEF-Q685-A-053","SEF-Q685-A-054","SEF-Q685-A-055","SEF-Q685-A-056","SEF-Q685-A-057","SEF-Q685-A-058","SEF-Q685-A-059","SEF-Q685-A-060"],"initial"],["objectif",["SEF-V410-022","SEF-PN26-M1-005","SEF-N048-3","SEF-028-2","SEF-N068-1","SEF-Q400-A-036","SEF-Q400-A-037","SEF-Q400-A-038","SEF-Q685-A-061","SEF-Q685-A-062","SEF-Q685-A-063","SEF-Q685-A-064","SEF-PN26-M1-006"],"initial"],["rappel",["SEF-012-1","SEF-N007-1","SEF-006-2"],"initial"],["reserve",["SEF-Q400-A-035","SEF-Q685-A-036","SEF-Q685-A-037"],"extension_conditionnelle"]],"r":["SEF-012-1","SEF-N007-1","SEF-015-1","SEF-016-3","SEF-020-3","SEF-024-2","SEF-V410-022","SEF-PN26-M1-005","SEF-028-2","SEF-N068-1"]},{"o":"Distinguer fit insuffisant, soutien simple et soutien invitant ; répondre sans fit puis découvrir le 2SA fitté avec trois atouts.","g":[["objectif",["SEF-PN26-M1-021","SEF-N048-3","SEF-030-1","SEF-V49-010","SEF-Q400-A-043","SEF-Q400-A-045","SEF-Q685-A-070","SEF-Q685-A-071","SEF-Q685-A-072","SEF-Q685-A-073","SEF-028-2","SEF-PN26-M1-032"],"initial"],["objectif",["SEF-027-1","SEF-V44-010","SEF-V44-009","SEF-Q400-A-046","SEF-Q400-A-047","SEF-Q400-A-048","SEF-Q400-A-049","SEF-Q400-A-050","SEF-Q685-A-074","SEF-Q685-A-075","SEF-Q685-A-076","SEF-Q685-A-077","SEF-Q685-A-078","SEF-Q685-A-079"],"initial"],["objectif",["SEF-V410-022","SEF-N061-2","SEF-N068-1","SEF-Q400-A-039","SEF-Q400-A-040","SEF-Q400-A-041","SEF-Q685-A-065","SEF-Q685-A-066","SEF-Q685-A-067","SEF-Q685-A-068","SEF-Q685-A-069","SEF-N064-2","SEF-N064-3","SEF-N065-2","SEF-N066-1","SEF-N066-3","SEF-N067-1","SEF-N074-1","SEF-N074-3","SEF-N075-2","SEF-N075-1","SEF-N076-2","SEF-N076-1","SEF-N077-1","SEF-N077-3","SEF-N078-2","SEF-N079-2","SEF-N079-1","SEF-V49-012","SEF-Q26-M1-012","V2-M1-034","V2-M1-035","V2-M1-036"],"initial"],["objectif",["SEF-N045-1","SEF-N045-3","SEF-V44-008","SEF-V49-008","SEF-V419-003","V2-M1-023"],"apres_exposition"],["rappel",["SEF-015-1","SEF-020-3","SEF-Q26-M1-003"],"initial"],["transition",["SEF-PN26-M1-022"],"initial"]],"r":["SEF-PN26-M1-021","SEF-N048-3","SEF-027-1","SEF-V44-010","SEF-V410-022","SEF-N061-2","SEF-N068-1","SEF-015-1","SEF-020-3","SEF-Q26-M1-003"]},{"o":"Sur 1SA sans majeure à rechercher, choisir Passe/2SA/3SA et accepter ou refuser une invitation ; rappeler les ouvertures ; transposer le seuil de manche à 2SA si nativement éligible, sinon reporter explicitement.","g":[["objectif",["SEF-N088-1","SEF-N091-3","SEF-033-1","SEF-031-2","SEF-032-1","SEF-Q400-B-007","SEF-Q400-B-008","SEF-Q400-B-010","SEF-Q400-B-011","SEF-Q685-B-009","SEF-Q685-B-010","SEF-Q685-B-011","SEF-Q685-B-012","SEF-Q685-B-013","SEF-Q685-B-014","SEF-Q685-B-015","SEF-Q685-B-087","SEF-Q685-B-088","SEF-N090-1","SEF-EDITORIAL-S4-V16-MIN","SEF-EDITORIAL-S4-V16-MAX"],"initial"],["transition",["SEF-004-1","SEF-005-1"],"initial"],["rappel",["SEF-002-1","SEF-001-1","SEF-012-1","SEF-Q26-M1-003","SEF-PN26-M1-005","SEF-020-3","SEF-N068-1"],"initial"]],"r":["SEF-002-1","SEF-004-1","SEF-V44-003","SEF-Q400-B-007","SEF-Q400-B-008","SEF-Q400-B-010","SEF-N091-3","SEF-N090-1","SEF-EDITORIAL-S4-V16-MIN","SEF-EDITORIAL-S4-V16-MAX","SEF-N088-1","SEF-033-1","SEF-012-1","SEF-Q26-M1-003","SEF-PN26-M1-005","SEF-020-3","SEF-N068-1"]},{"o":"Choisir la redemande de l’ouvreur : régularité, sixième, soutien quatrième simple ou à saut (zone 2).","g":[["objectif",["SEF-044-1","SEF-N117-1","SEF-Q400-A-052","SEF-Q685-A-099","SEF-Q685-A-100","SEF-Q685-A-101","SEF-N124-1","SEF-V49-018","SEF-V49-037"],"initial"],["objectif",["SEF-048-1","SEF-050-2","SEF-Q400-A-056","SEF-Q685-A-104","SEF-Q685-A-105","SEF-Q685-A-106","SEF-V49-036"],"initial"],["objectif",["SEF-N106-1","SEF-V49-021","SEF-N107-2","SEF-Q400-A-060","SEF-Q400-A-061","SEF-Q400-A-062","SEF-Q685-A-108","SEF-Q685-A-109","SEF-Q685-A-110","SEF-V49-042"],"initial"],["rappel",["SEF-V410-022","SEF-PN26-M1-005","SEF-N091-3","SEF-033-1","SEF-015-1","SEF-020-3"],"initial"],["transition",["SEF-V411-006"],"initial"]],"r":["SEF-044-1","SEF-048-1","SEF-N107-2","SEF-V49-021","SEF-V410-022","SEF-PN26-M1-005","SEF-N091-3","SEF-033-1","SEF-015-1","SEF-020-3"]},{"o":"Choisir Texas majeur avec une main faible ou de manche, distinguer Stayman et approfondir les redemandes naturelles.","g":[["objectif",["SEF-N082-2"],"initial"],["objectif",["SEF-V44-016"],"initial"],["objectif",["SEF-039-2"],"initial"],["objectif",["SEF-040-2"],"initial"],["objectif",["SEF-034-1"],"initial"],["objectif",["SEF-036-1"],"initial"],["objectif",["SEF-045-1"],"initial"],["objectif",["SEF-V411-003"],"initial"],["objectif",["SEF-Q685-A-113"],"initial"],["objectif",["SEF-049-1"],"initial"]],"r":["SEF-N082-2","SEF-V44-016","SEF-039-2","SEF-040-2","SEF-034-1","SEF-036-1","SEF-045-1","SEF-V411-003","SEF-Q685-A-113","SEF-049-1"]},{"o":"Après Texas : rectification, partielle, invitation et manche. Découvrir les réponses au Stayman.","g":[["objectif",["V2-M1-027"],"initial"],["objectif",["SEF-PN26-M1-016"],"initial"],["objectif",["SEF-V3-017-2"],"initial"],["objectif",["SEF-V44-026"],"initial"],["objectif",["SEF-V44-028"],"initial"],["objectif",["SEF-V44-031"],"initial"],["objectif",["SEF-V49-022"],"initial"],["objectif",["SEF-V3-011-1"],"initial"],["objectif",["SEF-V3-013-4"],"initial"],["objectif",["SEF-V416-007"],"initial"]],"r":["V2-M1-027","SEF-PN26-M1-016","SEF-V3-017-2","SEF-V44-026","SEF-V44-028","SEF-V44-031","SEF-V49-022","SEF-V3-011-1","SEF-V3-013-4","SEF-V416-007"]},{"o":"Conclure après Stayman, découvrir les réponses naturelles à 2SA et les secondes enchères du répondant ; décision minimale après fit.","g":[["objectif",["SEF-V3-015-1"],"initial"],["objectif",["SEF-V3-005-1"],"initial"],["objectif",["SEF-V3-002-1"],"initial"],["objectif",["SEF-V3-006-3"],"initial"],["objectif",["SEF-Q400-B-033"],"initial"],["objectif",["SEF-Q685-B-018"],"initial"],["objectif",["SEF-V3-018-1"],"initial"],["objectif",["SEF-V422-007"],"initial"],["objectif",["SEF-V4-001-1"],"initial"],["objectif",["SEF-V410-001"],"initial"]],"r":["SEF-V3-015-1","SEF-V3-005-1","SEF-V3-002-1","SEF-V3-006-3","SEF-Q400-B-033","SEF-Q685-B-018","SEF-V3-018-1","SEF-V422-007","SEF-V4-001-1","SEF-V410-001"]},{"o":"Transposer Stayman et Texas à 2SA ; après soutien majeur, distinguer conclusion, essai généralisé et essai ciblé.","g":[["objectif",["SEF-N101-3"],"initial"],["objectif",["SEF-N104-1"],"initial"],["objectif",["SEF-Q26-M2-007"],"initial"],["objectif",["SEF-Q400-A-088"],"initial"],["objectif",["SEF-V4-002-1"],"initial"],["objectif",["SEF-V44-052"],"initial"],["objectif",["SEF-V44-023"],"initial"],["objectif",["SEF-V49-024"],"initial"],["objectif",["SEF-V412-001"],"initial"],["objectif",["SEF-V44-014"],"initial"]],"r":["SEF-N101-3","SEF-N104-1","SEF-Q26-M2-007","SEF-Q400-A-088","SEF-V4-002-1","SEF-V44-052","SEF-V44-023","SEF-V49-024","SEF-V412-001","SEF-V44-014"]},{"o":"Répondre au Stayman et au Texas sur 2SA ; accepter ou refuser les invitations après fit, choisir la meilleure manche.","g":[["objectif",["SEF-L40-001"],"initial"],["objectif",["SEF-L38-001"],"initial"],["objectif",["SEF-L23-006"],"initial"],["objectif",["SEF-Q26-M2-008"],"initial"],["objectif",["SEF-V4-009-1"],"initial"],["objectif",["SEF-V4-010-1"],"initial"],["objectif",["SEF-V486-008"],"initial"],["objectif",["SEF-V486-007"],"initial"],["objectif",["SEF-Q26-M2-021"],"initial"],["objectif",["SEF-V3-004-1"],"initial"]],"r":["SEF-L40-001","SEF-L38-001","SEF-L23-006","SEF-Q26-M2-008","SEF-V4-009-1","SEF-V4-010-1","SEF-V486-008","SEF-V486-007","SEF-Q26-M2-021","SEF-V3-004-1"]},{"o":"Reconnaître le bicolore économique (retour au palier de deux) et décider ensuite en tant que répondant. Réinvestir le 2SA fitté direct découvert en S3 (suite en S12).","g":[["objectif",["SEF-042-2","SEF-049-1","SEF-Q400-A-064","SEF-Q400-A-065","SEF-Q685-A-112","SEF-Q685-A-113","SEF-Q685-A-114","SEF-Q685-A-116","SEF-Q685-A-117","SEF-Q685-A-118"],"initial"],["objectif",["SEF-051-1","SEF-N126-1","SEF-Q400-A-067","SEF-Q685-A-120","SEF-Q685-A-121","SEF-Q685-A-122","SEF-Q685-A-124","SEF-Q685-A-125","SEF-Q685-A-126","SEF-V410-001"],"apres_exposition"],["objectif",["SEF-V49-022","SEF-V49-025","SEF-Q400-A-074","SEF-Q685-A-128","SEF-Q685-A-129"],"initial"],["objectif",["SEF-052-3","SEF-054-1","SEF-Q400-A-075","SEF-Q400-A-077","SEF-Q685-A-085","SEF-Q685-A-094","SEF-Q685-A-098","SEF-052-1","SEF-054-2"],"apres_exposition"],["rappel",["SEF-048-1","SEF-044-1","SEF-N106-1","SEF-V410-022","SEF-Q400-A-057","SEF-Q400-A-058","SEF-N132-1","SEF-N133-2"],"initial"],["transition",["SEF-PN26-M1-022"],"initial"]],"r":["SEF-042-2","SEF-049-1","SEF-051-1","SEF-V49-022","SEF-052-3","SEF-054-1","SEF-048-1","SEF-044-1","SEF-N106-1","SEF-V410-022"]},{"o":"Distinguer 2SA essai de l'ouvreur et 2SA fitté direct du répondant; accepter ou refuser l'invitation.","g":[["objectif",["SEF-V4-009-1","SEF-V4-010-1","SEF-V416-006","SEF-V421-012","SEF-V423-003","SEF-Q400-A-093","SEF-Q400-A-095","SEF-Q685-A-159","SEF-Q685-A-160","SEF-Q685-A-163","SEF-Q685-A-164","SEF-Q685-A-165","SEF-Q685-A-166","SEF-Q685-A-167","SEF-Q685-A-168","SEF-Q685-A-169","SEF-Q685-A-170","V2-M3-033","V2-M3-034","SEF-V423-002"],"initial"],["objectif",["SEF-N051-2","SEF-N056-1","SEF-PN26-M1-022","SEF-Q685-A-131","SEF-Q685-A-132","SEF-Q685-A-134","SEF-Q685-A-135","SEF-Q685-A-136","SEF-Q685-A-137","SEF-Q685-A-138","SEF-PN26-M1-023"],"initial"],["objectif",["SEF-V486-007","SEF-V486-008","SEF-Q400-A-099","SEF-Q400-A-100","SEF-Q685-A-140","SEF-Q685-A-141","SEF-Q685-A-142","SEF-Q685-A-143","SEF-Q685-A-144","SEF-Q685-A-145","SEF-Q685-A-146","SEF-Q685-A-147","SEF-Q685-A-148","SEF-Q685-A-149","SEF-Q685-A-150"],"apres_exposition"],["rappel",["V2-M1-039","SEF-V4-002-1","SEF-032-1","SEF-V44-010","SEF-N048-3"],"initial"]],"r":["SEF-V4-009-1","SEF-V4-010-1","SEF-N051-2","SEF-N056-1","SEF-V486-007","SEF-V486-008","V2-M1-039","SEF-V4-002-1","SEF-032-1","SEF-V44-010"]},{"o":"Transposer Stayman/Texas à 2SA en zone de manche; distinguer la rectification fittée sur 2SA de celle de 1SA.","g":[["objectif",["SEF-N101-3","SEF-N102-2","SEF-Q400-B-039","SEF-Q400-B-040","SEF-Q685-B-025","SEF-Q685-B-026","SEF-Q685-B-027"],"initial"],["objectif",["SEF-N104-1","SEF-N105-1","SEF-Q400-B-041","SEF-Q400-B-042","SEF-Q685-B-038","SEF-Q685-B-039","SEF-Q685-B-040"],"initial"],["objectif",["SEF-L40-001","SEF-L41-001","SEF-L43-005","SEF-L38-001","SEF-Q400-B-043","SEF-Q400-B-091","SEF-Q400-B-092","SEF-Q400-B-093","SEF-Q685-B-089","SEF-Q685-B-090","SEF-Q685-B-091","SEF-Q685-B-092","SEF-Q685-B-093","SEF-Q685-B-094","SEF-Q685-B-095","SEF-Q685-B-096","SEF-Q685-B-097"],"apres_exposition"],["objectif",["SEF-Q26-M2-008","SEF-L23-006","SEF-Q26-M2-009","SEF-Q400-B-025","SEF-Q400-B-094","SEF-Q685-B-049","SEF-Q685-B-098","SEF-Q685-B-099","SEF-Q685-B-100","SEF-Q685-B-101","SEF-Q685-B-102","SEF-Q685-B-103","SEF-Q685-B-104","SEF-Q685-B-106"],"apres_exposition"],["rappel",["SEF-041-2","SEF-N097-3","SEF-V3-017-2","SEF-V44-028","SEF-034-1","SEF-039-2","SEF-Q400-B-018"],"initial"]],"r":["SEF-N101-3","SEF-N104-1","SEF-N105-1","SEF-L40-001","SEF-L41-001","SEF-L43-005","SEF-L38-001","SEF-Q26-M2-008","SEF-L23-006","SEF-V3-017-2"]},{"o":"Identifier le Texas mineur sur 1SA : 2♠ Trèfle, 3♣ Carreau. Distinguer une main faible visant la partielle d’une main forte préparant la suite des enchères.","g":[["objectif",["SEF-V482-001","SEF-V482-002","SEF-Q26-M2-005","SEF-PN26-M1-011","SEF-Q400-B-045","SEF-Q400-B-046","SEF-Q400-B-095","SEF-Q400-B-096","SEF-Q685-B-060","SEF-Q685-B-061","SEF-Q685-B-062","SEF-Q685-B-063","SEF-Q685-B-115","SEF-Q685-B-116","SEF-Q685-B-161"],"initial"],["transition",["SEF-L25-008","SEF-L37-004"],"report_S15"],["rappel",["SEF-037-1","SEF-038-1","SEF-034-1","SEF-V3-017-2","SEF-032-1","SEF-N106-1","SEF-048-1"],"initial"]],"r":["SEF-V482-001","SEF-V482-002","SEF-Q26-M2-005","SEF-037-1","SEF-038-1","SEF-034-1","SEF-V3-017-2","SEF-032-1","SEF-N106-1","SEF-048-1"]},{"o":"Réinvestir les enchères naturelles et les conventions déjà introduites; terminer une rectification mineure reportée, sans convention indépendante nouvelle.","g":[["objectif",["SEF-032-1","SEF-N094-3","SEF-039-2","SEF-V3-001-1","SEF-V44-026","SEF-L06-017","SEF-L06-018","SEF-Q26-M1-014","V2-M1-038","V2-M1-044"],"initial"],["objectif",["SEF-044-1","SEF-048-1","SEF-N106-1","SEF-052-3","SEF-054-1","SEF-051-1","SEF-V49-041","SEF-V49-020","SEF-045-1","SEF-N120-1"],"initial"],["objectif",["SEF-PN26-M1-021","SEF-N048-3","SEF-Q26-M1-003","SEF-V44-003"],"initial"],["transition",["SEF-L25-008","SEF-L37-004","SEF-Q400-B-047","SEF-Q400-B-048","SEF-Q400-B-097","SEF-Q685-B-064","SEF-Q685-B-065","SEF-Q685-B-066","SEF-Q685-B-067","SEF-Q685-B-119","SEF-Q685-B-120","SEF-Q685-B-121"],"initial"],["transition",["SEF-V486-007","SEF-V486-008","SEF-L40-001","SEF-Q26-M2-008","V2-M3-039","V2-M3-040"],"initial"]],"r":["SEF-032-1","SEF-N094-3","SEF-039-2","SEF-044-1","SEF-048-1","SEF-N106-1","SEF-052-3","SEF-054-1","SEF-L25-008","SEF-L37-004"]},{"o":"Décider intervenir naturellement ou passer après ouverture adverse; longueur, qualité, force et palier.","g":[["objectif",["SEF-V3-027-2","SEF-V3-031-2","SEF-V3-035-4","SEF-Q400-C-001","SEF-Q400-C-002","SEF-Q400-C-003","SEF-Q400-C-004","SEF-Q685-C-001","SEF-V3-028-1","SEF-V3-036-1","SEF-L27-002","V2-M4-013","V2-M4-015","V2-M4-019"],"initial"],["objectif",["SEF-V3-051-3","SEF-V3-052-1","SEF-Q400-C-005","SEF-Q400-C-006","SEF-Q685-C-003","SEF-Q685-C-004","SEF-V3-055-2","SEF-L27-001","SEF-Q26-M4-005","V2-M4-007","V2-M4-012","V2-M4-016","V2-M4-018"],"initial"],["objectif",["SEF-V3-037-1","SEF-Q400-C-007","SEF-Q400-C-008","SEF-Q400-C-009","SEF-Q685-C-002","SEF-V3-038-4","V2-M4-017"],"apres_exposition"],["rappel",["SEF-006-2","SEF-Q26-M1-003","SEF-N048-3","SEF-044-1","SEF-032-1"],"initial"],["reserve",["SEF-Q400-C-010","SEF-Q685-C-005","SEF-V3-043-3","V2-M4-011"],"extension_conditionnelle"]],"r":["SEF-V3-027-2","SEF-V3-035-4","SEF-V3-051-3","SEF-V3-052-1","SEF-V3-037-1","SEF-006-2","SEF-Q26-M1-003","SEF-N048-3","SEF-044-1","SEF-032-1"]},{"o":"Choisir un contre d'appel plutôt qu'une intervention naturelle, puis répondre au contre au palier approprié.","g":[["objectif",["SEF-V3-047-4","SEF-V3-049-2","SEF-V3-050-1","SEF-Q400-C-026","SEF-Q400-C-027","SEF-Q400-C-028","SEF-Q685-C-028","SEF-Q685-C-029","V2-M4-014"],"initial"],["objectif",["SEF-V3-057-1","SEF-V3-058-3","SEF-Q400-C-030","SEF-Q400-C-031","SEF-Q400-C-032","SEF-Q400-C-034","SEF-Q685-C-030","SEF-Q685-C-031","SEF-Q685-C-032","SEF-Q685-C-079","SEF-Q685-C-080","SEF-Q685-C-160","SEF-V3-057-4","SEF-V3-063-1","V2-M4-021","V2-M4-022"],"initial"],["objectif",["SEF-V3-065-3","SEF-Q400-C-036","SEF-Q400-C-037","SEF-Q400-C-038","SEF-Q685-C-036","SEF-Q685-C-037","SEF-Q685-C-038","SEF-Q685-C-039","SEF-Q685-C-159","SEF-V3-068-4","V2-M4-024","V2-M4-025","V2-M4-026"],"apres_exposition"],["rappel",["SEF-V3-031-2","SEF-V3-035-4","SEF-V3-051-3","SEF-N048-3"],"initial"],["reserve",["SEF-Q400-C-035","SEF-Q685-C-033","SEF-Q685-C-034","SEF-Q685-C-035"],"extension_conditionnelle"],["reserve",["SEF-Q400-C-039","SEF-Q685-C-040","SEF-Q685-C-081","SEF-Q685-C-157","SEF-Q685-C-158","SEF-V3-072-1","V2-M4-027","V2-M4-028"],"extension_conditionnelle"]],"r":["SEF-V3-047-4","SEF-V3-049-2","SEF-V3-057-1","SEF-V3-058-3","SEF-V3-065-3","SEF-V3-031-2","SEF-V3-035-4","SEF-V3-051-3","SEF-N048-3","SEF-V3-050-1"]},{"o":"Répondre à l'intervention naturelle du partenaire : soutien simple, Passe, SA avec arrêt ou nouvelle couleur naturelle.","g":[["objectif",["SEF-V4-025-2","SEF-V4-027-1","SEF-V4-029-1","SEF-Q400-C-014","SEF-Q400-C-015","SEF-Q685-C-013","SEF-Q685-C-014"],"initial"],["objectif",["SEF-V4-028-1","SEF-Q400-C-016","SEF-Q400-C-017","SEF-Q685-C-015"],"initial"],["objectif",["SEF-V413-009","SEF-Q400-C-018","SEF-Q685-C-016","SEF-Q685-C-078","SEF-L30-003"],"apres_exposition"],["rappel",["SEF-V3-057-1","SEF-V3-035-4","SEF-PN26-M1-005","SEF-N048-3","SEF-032-1"],"initial"],["reserve",["SEF-Q400-C-019","SEF-Q685-C-017","SEF-V4-026-4","SEF-V4-034-4"],"extension_conditionnelle"]],"r":["SEF-V4-025-2","SEF-V4-027-1","SEF-V4-028-1","SEF-V413-009","SEF-V4-029-1","SEF-V3-057-1","SEF-V3-035-4","SEF-PN26-M1-005","SEF-N048-3","SEF-032-1"]},{"o":"Après intervention adverse sur notre ouverture, choisir soutien, réponse naturelle ou contre Spoutnik selon séquence.","g":[["objectif",["SEF-V3-074-3","SEF-V44-041","SEF-V413-011","SEF-V3-085-3","SEF-Q400-C-047","SEF-Q400-C-048","SEF-Q400-C-049","SEF-Q400-C-050","SEF-Q400-C-051","SEF-Q400-C-052","SEF-Q400-C-053","SEF-Q400-C-055","SEF-Q400-C-056","SEF-Q685-C-052","SEF-Q685-C-053","SEF-Q685-C-054","SEF-Q685-C-055","SEF-Q685-C-056","SEF-Q685-C-057","SEF-Q685-C-059","SEF-Q685-C-060","SEF-Q685-C-061","SEF-Q685-C-088","SEF-Q685-C-089","SEF-V44-042","SEF-V410-028","SEF-V411-013","SEF-V425-006"],"initial"],["objectif",["SEF-V410-025","SEF-Q400-C-054","SEF-Q685-C-058","SEF-Q685-C-090"],"apres_exposition"],["objectif",["SEF-V410-026","SEF-V417-010","SEF-Q400-C-057","SEF-Q400-C-058","SEF-Q685-C-062","SEF-Q685-C-063","SEF-Q685-C-091","SEF-Q685-C-092","SEF-V412-018"],"apres_exposition"],["rappel",["SEF-V3-047-4","SEF-V3-057-1","SEF-V4-025-2","SEF-V410-022","SEF-N048-3"],"initial"],["reserve",["SEF-Q400-C-059","SEF-Q685-C-064","SEF-Q685-C-065","SEF-V410-027","SEF-V3-086-2"],"extension_conditionnelle"],["reserve",["SEF-Q400-C-060","SEF-Q685-C-066","SEF-Q685-C-067"],"extension_conditionnelle"]],"r":["SEF-V3-074-3","SEF-V44-041","SEF-V413-011","SEF-V410-025","SEF-V410-026","SEF-V3-047-4","SEF-V3-057-1","SEF-V4-025-2","SEF-V410-022","SEF-N048-3"]},{"o":"Distinguer bicolore économique et cher selon le coût de la préférence et la force ; préparer les réponses au bicolore cher en S25.","g":[["objectif",["SEF-V44-020","SEF-V410-007","V1-M1-001","SEF-Q400-A-068","SEF-Q400-A-070","SEF-Q685-A-081","SEF-Q685-A-082","SEF-Q685-A-083","SEF-Q685-A-084","SEF-Q685-A-086","SEF-Q685-A-087","SEF-Q685-A-088","SEF-Q685-A-091","SEF-Q685-A-093","SEF-Q685-A-096","SEF-Q685-A-097"],"initial"],["objectif",["SEF-L15-001","SEF-L15-002","SEF-L15-003","SEF-L16-001","SEF-Q400-A-078","SEF-Q400-A-080","SEF-Q685-A-103","SEF-Q685-A-107","SEF-Q685-A-111","SEF-Q685-A-115","SEF-Q685-A-119","SEF-Q685-A-123","SEF-Q685-A-127","SEF-Q685-A-130","V2-M3-019","V2-M3-020","V2-M3-021","V2-M3-022"],"apres_exposition"],["rappel",["SEF-049-1","SEF-051-1","SEF-052-3","SEF-054-1","SEF-048-1","SEF-V412-006","SEF-V413-002","SEF-V425-001","V2-M3-031","V2-M3-032","SEF-V410-012","SEF-V410-013","SEF-V412-009"],"initial"]],"r":["SEF-V44-020","SEF-V410-007","V1-M1-001","SEF-L15-001","SEF-L15-002","SEF-L16-001","SEF-049-1","SEF-051-1","SEF-052-3","SEF-054-1"]},{"o":"Choisir ouverture naturelle, barrage ou Passe ; consolider le bicolore cher et la réponse.","g":[["objectif",["V2-M3-002"],"initial"],["objectif",["SEF-V413-013","V2-M3-001","V1-M1-001"],"initial"],["objectif",["V2-M3-019","V2-M3-020","V2-M3-021","V2-M3-022"],"initial"],["objectif",["SEF-V3-091-1","SEF-V3-092-3","SEF-V3-101-2","SEF-Q400-C-067","SEF-Q400-C-068","SEF-Q400-C-069","SEF-Q400-C-070","SEF-Q400-C-073","SEF-Q685-C-095","SEF-Q685-C-096","SEF-Q685-C-097","SEF-Q685-C-098","SEF-Q685-C-163","SEF-Q685-C-164","SEF-Q685-C-165","V2-M5-015"],""],["objectif",["SEF-V3-099-3","SEF-V3-100-2","SEF-Q400-C-071","SEF-Q400-C-072","SEF-Q685-C-099","V2-M5-013","V2-M5-016"],""],["objectif",["SEF-V419-001","SEF-V422-002","SEF-Q26-M1-004","SEF-Q400-A-023","SEF-Q400-A-024","SEF-Q400-A-025","SEF-Q685-A-001","SEF-Q685-A-002","SEF-Q685-A-003","SEF-Q685-A-004","SEF-Q685-A-005","SEF-Q685-A-006","SEF-Q685-A-007","SEF-Q685-A-008","SEF-Q685-C-100","SEF-Q685-C-101","V2-M5-014","SEF-Q400-C-073"],""],["reserve",["SEF-V3-095-1","SEF-V3-096-2","SEF-V44-046","SEF-V44-047"],""],["objectif",["SEF-Q400-C-067","SEF-Q400-C-069","SEF-Q685-C-097"],"v21_contraste"]],"r":["SEF-006-2","SEF-007-1","SEF-013-1","SEF-V3-091-1","SEF-V3-092-3","SEF-V3-101-2","SEF-V3-099-3","SEF-V3-100-2","SEF-V419-001","SEF-V422-002"]},{"o":"Consolider le deux faible (ouverture naturelle ou barrage), puis passer ou prolonger ; préparer le réveil par un premier contraste de position.","g":[["objectif",["SEF-V3-103-4","SEF-V3-104-4","SEF-V426-003","SEF-L09-023","SEF-Q400-C-074","SEF-Q400-C-075","SEF-Q400-C-076","SEF-Q400-C-077","SEF-Q685-C-102","SEF-Q685-C-103","SEF-Q685-C-104","SEF-Q685-C-105","SEF-Q685-C-106","SEF-Q685-C-107","SEF-V3-105-3","V2-M5-019","V2-M5-020"],""],["objectif",["SEF-V486-001","SEF-V486-003","SEF-Q400-C-078","SEF-Q400-C-079","SEF-Q685-C-108","SEF-Q685-C-109","SEF-Q685-C-110"],""],["reserve",["SEF-V3-107-1"],""],["objectif",["SEF-Q26-M5-007"],"v21_contraste"],["réinvestissement",["SEF-Q400-C-067","SEF-Q400-C-069","SEF-V3-094-1"],"v21_contraste"],["réinvestissement",["SEF-Q685-C-095","SEF-Q685-C-163","SEF-V3-091-1","SEF-V3-095-1"],"v21_contraste"]],"r":["SEF-V3-091-1","SEF-V3-099-3","SEF-026-3","SEF-V3-074-3","SEF-V3-103-4","SEF-V3-104-4","SEF-V426-003","SEF-L09-023","SEF-V486-001","SEF-V486-003"]},{"o":"Agir sur deux faible : couleur, contre d’appel, SA ou Passe ; réinvestir les réponses constructives et préparer le réveil.","g":[["objectif",["SEF-V470-007","SEF-V470-008","SEF-V470-009","SEF-V470-010","SEF-V470-011","SEF-Q400-C-011","SEF-Q400-C-012","SEF-Q400-C-013","SEF-Q400-C-029","SEF-Q685-C-006","SEF-Q685-C-007","SEF-Q685-C-008","SEF-Q685-C-009","SEF-Q685-C-010","SEF-Q685-C-011","SEF-Q685-C-012","SEF-Q685-C-073","SEF-Q685-C-074","SEF-Q685-C-075","SEF-Q685-C-076","SEF-Q685-C-077","SEF-Q26-M4-006"],""],["objectif",["SEF-V476-001","SEF-V476-002","SEF-Q400-C-040","SEF-Q400-C-041","SEF-Q400-C-042","SEF-Q685-C-041","SEF-Q685-C-042","SEF-Q685-C-043","SEF-Q685-C-044","SEF-Q685-C-082","SEF-Q685-C-083","V2-M4-029","V2-M4-030","V2-M4-031","V2-M4-032"],""],["reserve",["SEF-V476-008","SEF-V476-003","SEF-V476-005","SEF-Q400-C-043","SEF-Q400-C-044","SEF-Q400-C-045","SEF-Q400-C-046","SEF-Q685-C-045","SEF-Q685-C-046","SEF-Q685-C-047","SEF-Q685-C-048","SEF-Q685-C-049","SEF-Q685-C-050","SEF-Q685-C-051","SEF-Q685-C-084","SEF-Q685-C-085","SEF-Q685-C-086","SEF-Q685-C-087"],""],["réinvestissement",["SEF-V426-003","SEF-Q400-C-075","SEF-Q400-C-077","SEF-Q685-C-104"],"v21_contraste"]],"r":["SEF-V3-057-1","SEF-V3-058-3","SEF-V3-027-2","SEF-V470-007","SEF-V470-008","SEF-V470-009","SEF-V470-010","SEF-V470-011","SEF-V476-001","SEF-V476-002"]},{"o":"Reconnaître le réveil et sélectionner une action proportionnée au palier","g":[["objectif",["SEF-V4-048-1","SEF-V4-065-1","SEF-V4-053-3","SEF-Q400-C-033","SEF-Q400-C-080","SEF-Q400-C-081","SEF-Q400-C-082","SEF-Q400-C-083","SEF-Q685-C-111","SEF-Q685-C-112","SEF-Q685-C-113","SEF-Q685-C-114","SEF-Q685-C-115","SEF-Q685-C-116","SEF-Q685-C-117","SEF-Q685-C-118","SEF-Q685-C-119","SEF-Q685-C-120","SEF-Q685-C-121","SEF-L32-003","V2-M4-008","V2-M4-020","SEF-V44-060"],""],["objectif",["V2-M4-001","V2-M4-002","V2-M4-005","SEF-Q400-C-084","SEF-Q400-C-085","SEF-Q685-C-122","SEF-Q685-C-123","SEF-Q685-C-124","SEF-Q685-C-125","SEF-Q685-C-126","SEF-Q685-C-127","SEF-Q685-C-128","SEF-Q685-C-131"],""],["reserve",["SEF-V4-050-2","SEF-L10-018","SEF-Q26-M4-004","V2-M4-004"],""]],"r":["SEF-V470-007","SEF-V470-010","SEF-V3-031-2","SEF-V476-001","SEF-V4-048-1","SEF-V4-065-1","SEF-V4-053-3","V2-M4-001","V2-M4-002","V2-M4-005"]},{"o":"Distinguer 2SA fitté après intervention naturelle et Truscott après Contre","g":[["objectif",["SEF-V3-075-3","SEF-V3-082-1","SEF-Q400-C-086","SEF-Q400-C-087","SEF-Q400-C-088","SEF-Q400-C-089","SEF-Q400-C-090","SEF-Q685-C-132","SEF-Q685-C-133","SEF-Q685-C-134","SEF-Q685-C-135","SEF-Q685-C-136","SEF-Q685-C-137","SEF-Q685-C-138","SEF-Q685-C-139","SEF-Q685-C-140","SEF-Q685-C-141","SEF-Q685-C-142","SEF-V3-075-2","SEF-V425-008","SEF-V473-005","SEF-V473-006","SEF-V473-007","SEF-V473-008","SEF-L06-007","SEF-L13-009","SEF-L22-004","SEF-L26-004","SEF-L26-005","SEF-L33-004","V2-M5-001","V2-M5-003","V2-M5-004","V2-M5-011","V2-M5-012"],""],["objectif",["SEF-V470-005","SEF-V470-006","SEF-V44-045","SEF-Q400-C-091","SEF-Q400-C-092","SEF-Q400-C-093","SEF-Q685-C-143","SEF-Q685-C-144","SEF-Q685-C-145","SEF-Q685-C-146","SEF-Q685-C-166","SEF-Q685-C-167","SEF-Q685-C-168","SEF-V44-043","SEF-V413-012","SEF-V422-003","SEF-V470-004","SEF-V485-003","SEF-V485-008","SEF-L13-007","SEF-L14-015","SEF-L14-016","SEF-L22-003","SEF-L24-002","SEF-L28-007","SEF-L43-001","SEF-L44-003","V2-M5-002"],""],["reserve",["SEF-V3-081-3","SEF-V3-083-1","SEF-L42-001","V2-M5-005","V2-M5-010"],""],["reserve",["SEF-Q400-C-094","SEF-Q400-C-095","SEF-Q400-C-096","SEF-Q685-C-147","SEF-Q685-C-148","SEF-Q685-C-149","SEF-Q685-C-150","SEF-Q685-C-169","SEF-V472-001","SEF-V472-002","SEF-V472-003","SEF-V485-001","SEF-V485-002","SEF-V485-011","SEF-L09-003"],"extension_conditionnelle"]],"r":["SEF-N051-2","SEF-V3-074-3","SEF-V3-078-3","SEF-026-3","SEF-V4-025-2","SEF-V3-075-3","SEF-V3-082-1","SEF-V470-005","SEF-V470-006","SEF-V44-045"]},{"o":"Identifier si la redemande de l'ouvreur est libre ou forcée après intervention","g":[["objectif",["SEF-V471-001","SEF-V471-002","SEF-V471-003","SEF-V471-004","SEF-Q400-C-061","SEF-Q400-C-062","SEF-Q400-C-063","SEF-Q400-C-064","SEF-Q400-C-065","SEF-Q685-C-068","SEF-Q685-C-069","SEF-Q685-C-070","SEF-Q685-C-071","SEF-Q685-C-072","SEF-Q685-C-093","SEF-Q685-C-094","SEF-Q685-C-162","SEF-L32-002","V2-M3-017","V2-M3-018"],""],["objectif",["V2-M3-013","V2-M3-014","SEF-Q400-C-066","SEF-Q685-C-161"],""],["reserve",["SEF-V471-005","SEF-V471-006","SEF-L32-001","V2-M3-015","V2-M3-016","SEF-Q26-M5-010","V1-M1-003","V2-M5-007","V2-M5-008"],""],["reserve",["SEF-Q400-C-020","SEF-Q400-C-021","SEF-Q400-C-022","SEF-Q400-C-024","SEF-Q400-C-025","SEF-Q685-C-018","SEF-Q685-C-019","SEF-Q685-C-020","SEF-Q685-C-021","SEF-Q685-C-022","SEF-Q685-C-026","SEF-Q685-C-027"],"extension_conditionnelle"],["reserve",["SEF-Q400-C-023","SEF-Q685-C-023","SEF-Q685-C-024","SEF-Q685-C-025"],"extension_conditionnelle"],["reserve",["SEF-Q400-C-097","SEF-Q400-C-098","SEF-Q400-C-099","SEF-Q400-C-100","SEF-Q685-C-151","SEF-Q685-C-152","SEF-Q685-C-153","SEF-Q685-C-154","SEF-Q685-C-155","SEF-Q685-C-156","SEF-Q685-C-170","SEF-Q26-M5-003","SEF-Q26-M5-004","V1-M3-005","V1-M3-006","V1-M3-007"],"extension_conditionnelle"],["reserve",["SEF-L29-002","SEF-L29-003"],"consolidation"]],"r":["SEF-044-1","SEF-048-1","SEF-V3-074-3","SEF-V3-027-2","SEF-V471-001","SEF-V471-002","SEF-V471-003","SEF-V471-004","V2-M3-013","V2-M3-014"]},{"o":"Adapter la réponse de l'ouvreur à un contre d'entame sur Stayman ou Texas","g":[["objectif",["SEF-L25-001"],"initial"],["objectif",["SEF-L25-003"],"initial"],["objectif",["SEF-L25-001","SEF-L25-002","SEF-L25-003","SEF-Q400-B-009","SEF-Q685-B-033","SEF-Q685-B-036","SEF-Q685-B-044","SEF-Q685-B-056"],""],["objectif",["SEF-L25-004","SEF-L25-005","SEF-L25-006","SEF-Q400-B-014","SEF-Q685-B-057","SEF-Q685-B-058","SEF-Q685-B-059"],""],["reserve",["SEF-PN26-M1-017","SEF-PN26-M1-027","V2-M2-039","V2-M2-040","SEF-Q685-B-047"],""],["reserve",["SEF-Q400-B-098","SEF-Q685-B-117","SEF-Q685-B-118"],"extension_conditionnelle"]],"r":["SEF-034-1","SEF-V3-011-1","SEF-037-1","SEF-038-1","SEF-L25-001","SEF-L25-002","SEF-L25-003","SEF-L25-004","SEF-L25-005","SEF-L25-006"]},{"o":"Choisir la manche après Stayman ou Texas sur ouverture 2SA","g":[["objectif",["SEF-V3-021-2","SEF-V3-023-2","SEF-V3-024-1","SEF-Q685-B-048","SEF-Q685-B-050","SEF-Q685-B-105","SEF-Q685-B-107","SEF-Q685-B-109","SEF-Q685-B-110","SEF-Q685-B-111"],""],["objectif",["SEF-V3-025-1","SEF-V3-026-1","SEF-Q26-M2-022","SEF-Q400-B-044","SEF-Q685-B-021","SEF-Q685-B-028","SEF-Q685-B-045","SEF-Q685-B-054","SEF-Q685-B-055","SEF-Q685-B-108","SEF-Q685-B-112","SEF-Q685-B-113","SEF-Q685-B-114"],""],["reserve",[],""],["reserve",["SEF-Q400-B-049","SEF-Q400-B-050","SEF-Q400-B-051","SEF-Q685-B-068","SEF-Q685-B-122","SEF-Q685-B-123","SEF-Q685-B-163","SEF-Q685-B-164"],"extension_conditionnelle"],["reserve",["SEF-Q400-B-052","SEF-Q685-B-124","SEF-Q685-B-125","SEF-Q685-B-162"],"extension_conditionnelle"],["reserve",["SEF-Q400-B-053","SEF-Q400-B-054","SEF-Q685-B-069","SEF-Q685-B-126","SEF-Q685-B-127","SEF-Q685-B-128","SEF-Q685-B-129","SEF-Q685-B-130"],"extension_conditionnelle"],["reserve",["SEF-Q400-B-099"],"extension_conditionnelle"],["reserve",["V1-M1-002"],"consolidation_ciblee"]],"r":["SEF-L23-006","SEF-L39-001","SEF-L40-001","SEF-L38-001","SEF-V3-021-2","SEF-V3-023-2","SEF-V3-024-1","SEF-V3-025-1","SEF-V3-026-1","SEF-Q26-M2-022"]},{"o":"Déclencher le Roudi après 1m–1M–1SA si le soutien troisième reste utile","g":[["objectif",["SEF-V4-073-1","SEF-V4-079-3","SEF-Q400-B-055","SEF-Q400-B-056","SEF-Q400-B-057","SEF-Q400-B-058","SEF-Q685-B-070","SEF-Q685-B-071","SEF-Q685-B-074","SEF-Q685-B-131","SEF-Q685-B-132","SEF-Q685-B-133"],""],["objectif",["V2-M6-001","SEF-V4-074-3","SEF-V4-075-2","SEF-V4-080-4","SEF-Q400-B-059","SEF-Q400-B-060","SEF-Q400-B-061","SEF-Q400-B-062","SEF-Q685-B-072","SEF-Q685-B-073","SEF-Q685-B-134","SEF-Q685-B-135","SEF-Q685-B-136"],""],["reserve",[],""]],"r":["SEF-044-1","SEF-052-3","SEF-V49-022","SEF-048-1","SEF-V4-073-1","SEF-V4-079-3","V2-M6-001","SEF-V4-074-3","SEF-V4-075-2","SEF-V4-080-4"]},{"o":"Choisir Drury fitté ou réponse naturelle après un Passe initial","g":[["objectif",["SEF-V4-098-1","SEF-V4-104-1","SEF-Q26-M6-007","SEF-Q400-B-075","SEF-Q400-B-077","SEF-Q400-B-100","SEF-Q685-B-080","SEF-Q685-B-146","SEF-Q685-B-147","SEF-Q685-B-165","SEF-Q685-B-166"],""],["objectif",["SEF-V4-099-2","SEF-V4-100-2","SEF-V4-105-2","V2-M6-008","SEF-Q400-B-076","SEF-Q400-B-078","SEF-Q400-B-079","SEF-Q685-B-081","SEF-Q685-B-082","SEF-Q685-B-148","SEF-Q685-B-149","SEF-Q685-B-150","SEF-Q685-B-151"],""],["reserve",[],""],["reserve",["SEF-Q400-B-080","SEF-Q400-B-081","SEF-Q685-B-152","SEF-Q685-B-153","SEF-Q685-B-167"],"extension_conditionnelle"]],"r":["SEF-V419-001","SEF-V422-002","SEF-L01-E-03","SEF-026-3","SEF-V4-098-1","SEF-V4-104-1","SEF-V4-099-2","SEF-V4-100-2","SEF-V4-105-2","V2-M6-008"]},{"o":"Répondre au Roudi à trois réponses en distinguant longueur et force","g":[["objectif",["SEF-V4-076-3","SEF-V4-077-1","SEF-V4-078-1","SEF-Q400-B-063","SEF-Q400-B-064","SEF-Q400-B-065","SEF-Q685-B-075","SEF-Q685-B-076","SEF-Q685-B-077","SEF-Q685-B-139","SEF-Q685-B-140","SEF-Q685-B-141"],""],["objectif",["SEF-V4-082-1","SEF-V4-083-1","SEF-V4-084-1","SEF-Q400-B-066","SEF-Q400-B-067","SEF-Q400-B-068","SEF-Q685-B-078","SEF-Q685-B-079","SEF-Q685-B-137","SEF-Q685-B-138"],""],["reserve",["SEF-V4-089-1","SEF-V4-090-1","SEF-V4-095-2","SEF-V4-096-1"],""]],"r":["SEF-V4-073-1","SEF-V4-074-3","V2-M6-001","SEF-044-1","SEF-V4-076-3","SEF-V4-077-1","SEF-V4-078-1","SEF-V4-082-1","SEF-V4-083-1","SEF-V4-084-1"]},{"o":"Évaluer l'ouverture après Drury et exploiter la réponse 2♦ d'attente","g":[["objectif",["SEF-V4-101-2","SEF-V4-102-1","SEF-V4-107-3","SEF-V4-108-1","SEF-Q400-B-082","SEF-Q400-B-083","SEF-Q400-B-084","SEF-Q400-B-085","SEF-Q685-B-083","SEF-Q685-B-154","SEF-Q685-B-155","SEF-Q685-B-156","SEF-Q685-B-168","SEF-Q685-B-169"],""],["objectif",["SEF-V484-001","SEF-V484-003","SEF-L01-F-02","SEF-Q400-B-086","SEF-Q400-B-087","SEF-Q685-B-159","SEF-Q685-B-170"],""],["reserve",["V2-M6-011","V2-M6-012","SEF-Q685-B-157","SEF-Q685-B-158"],""],["reserve",["SEF-Q400-B-088","SEF-Q685-B-160"],"extension_conditionnelle"]],"r":["SEF-V4-098-1","SEF-V4-099-2","SEF-V4-104-1","SEF-V4-101-2","SEF-V4-102-1","SEF-V4-107-3","SEF-V4-108-1","SEF-V484-001","SEF-V484-003","SEF-L01-F-02"]},{"o":"Choisir 2♣ fort indéterminé, 2♦ forcing de manche ou ouverture naturelle","g":[["objectif",["SEF-V44-002","V2-M6-013","V2-M6-014","SEF-V45-002","SEF-Q400-D-021","SEF-Q400-D-023","SEF-Q685-D-157","SEF-Q685-D-158"],""],["objectif",["SEF-V45-003","SEF-V45-004","SEF-Q400-D-024","SEF-Q685-D-159","SEF-Q685-D-160"],""],["reserve",["SEF-L03-005"],""]],"r":["SEF-004-1","SEF-001-1","SEF-006-2","SEF-013-1","SEF-V44-002","V2-M6-013","V2-M6-014","SEF-V45-002","SEF-V45-003","SEF-V45-004"]},{"o":"Donner le relais ou la réponse aux As après une ouverture forte","g":[["objectif",["SEF-V45-005","SEF-V45-006","SEF-Q400-D-026","SEF-Q400-D-027","SEF-Q685-D-018","SEF-Q685-D-019"],""],["objectif",["SEF-V45-009","SEF-V45-010","SEF-V45-011","SEF-V45-012","SEF-V475-001","SEF-Q400-D-028","SEF-Q400-D-029","SEF-Q400-D-030","SEF-Q685-D-020","SEF-Q685-D-021","SEF-Q685-D-022","SEF-Q685-D-023","SEF-Q685-D-024"],""],["reserve",["SEF-V475-002","SEF-V475-003","SEF-V475-004","SEF-V475-005","SEF-Q685-D-025","SEF-Q685-D-026","SEF-Q685-D-027","SEF-Q685-D-028"],""],["reserve",["SEF-Q685-B-036","SEF-Q685-B-044"],"consolidation_ciblee"]],"r":["SEF-V44-002","V2-M6-014","SEF-004-1","SEF-V45-005","SEF-V45-006","SEF-V45-009","SEF-V45-010","SEF-V45-011","SEF-V45-012","SEF-V475-001"]},{"o":"Décrire la main de l'ouvreur après le relais fort","g":[["objectif",["SEF-V45-007","V1-M5-003","SEF-Q400-D-031","SEF-Q400-D-032","SEF-Q685-D-161","SEF-Q685-D-162"],""],["objectif",["V2-M6-019","V2-M6-020","SEF-V475-007","SEF-V45-008","SEF-Q685-D-164"],""],["reserve",[],""]],"r":["SEF-V45-005","SEF-V45-009","SEF-V45-003","V2-M6-014","SEF-V45-007","V1-M5-003","V2-M6-019","V2-M6-020","SEF-V475-007","SEF-V45-008"]},{"o":"Après ouverture forte, décider partielle ou manche ; comparer 2♣ fort indéterminé et 2♦ forcing de manche.","g":[["objectif",["SEF-V475-009","SEF-V475-010","SEF-Q400-D-035","SEF-Q685-D-030","SEF-Q685-D-166"],""],["objectif",["SEF-V486-023","SEF-V486-024","SEF-V486-025","SEF-Q400-D-033","SEF-Q400-D-034","SEF-Q685-D-031","SEF-Q685-D-168"],""],["reserve",["SEF-V487-005","SEF-L24-003","SEF-Q685-D-169"],""],["réinvestissement",["SEF-V45-007","V1-M5-003","SEF-Q400-D-032"],"v21_contraste"],["transition",["SEF-Q400-D-003"],"v21_contraste"],["réinvestissement",["SEF-Q400-D-031","SEF-Q685-D-162"],"v21_contraste"]],"r":["SEF-V45-007","V1-M5-003","SEF-V45-009","SEF-V45-005","SEF-L40-001","SEF-V475-009","SEF-V475-010","SEF-V486-023","SEF-V486-024","SEF-V486-025"]},{"o":"Identifier le besoin de troisième couleur forcing et le distinguer d'une enchère naturelle","g":[["objectif",["SEF-Q26-M6-001","SEF-L13-006","SEF-Q400-D-001","SEF-Q400-D-002","SEF-Q400-D-003","SEF-Q685-D-001","SEF-Q685-D-002","SEF-V45-022","SEF-V425-003"],""],["objectif",["SEF-Q400-D-006"],"initial"],["reserve",["SEF-L17-002","SEF-L17-003","SEF-L17-005","SEF-L17-012","SEF-Q685-D-145","SEF-Q685-D-147","SEF-Q685-D-148","SEF-V411-007"],""],["objectif",["SEF-Q400-D-005","SEF-L17-001"],"v21_contraste"]],"r":["SEF-048-1","SEF-052-3","SEF-044-1","SEF-V44-020","SEF-Q26-M6-001","SEF-L13-006","SEF-L17-001","SEF-L17-004","SEF-V45-013","SEF-V45-015"]},{"o":"Utiliser la quatrième couleur forcing puis reconnaître les priorités de l'ouvreur","g":[["objectif",["SEF-Q400-D-006"],"initial"],["objectif",["SEF-V45-013","SEF-V45-015","SEF-Q400-D-006","SEF-Q685-D-144"],""],["objectif",["SEF-Q26-M6-002","SEF-Q400-D-008","SEF-Q400-D-009"],""],["objectif",["SEF-V45-016","SEF-Q400-D-019","SEF-Q685-D-007"],""],["reserve",["SEF-V480-007","SEF-V480-010","SEF-V480-005","SEF-Q685-D-149","SEF-Q685-D-150"],""],["objectif",["SEF-Q400-D-005","SEF-L17-001"],"v21_contraste"],["objectif",["SEF-Q685-D-004","SEF-Q685-D-005","SEF-L17-004","SEF-Q400-D-004","SEF-Q685-D-141"],"v21_contraste"]],"r":["SEF-V45-013","SEF-V45-015","SEF-L13-006","SEF-V44-020","SEF-Q26-M6-001","SEF-Q26-M6-002","SEF-V480-001","SEF-V45-016","SEF-V480-003","SEF-V480-011"]},{"o":"Répondre aux troisième et quatrième couleurs forcing : soutien différé, tenue ou description naturelle.","g":[["objectif",["SEF-L17-001","SEF-L17-004","SEF-Q400-D-005","SEF-Q685-D-005"],""],["objectif",["SEF-V480-001","SEF-Q400-D-011","SEF-Q685-D-008"],""],["objectif",["SEF-V480-003","SEF-V480-011","SEF-Q685-D-010"],""]],"r":["SEF-V45-013","SEF-Q26-M6-002","SEF-V480-001","SEF-V480-003","SEF-L17-009","SEF-Q26-M3-006","SEF-V486-026","SEF-V486-027","SEF-V486-029","SEF-V486-030"]},{"o":"Choisir le contrat après une couleur forcing et exploiter le Roudi ou le Check-back.","g":[["objectif",["SEF-V44-062","SEF-V44-063","SEF-V44-064","SEF-V44-065","SEF-Q400-B-069","SEF-Q400-B-070","SEF-Q400-B-071","SEF-Q400-B-072","SEF-Q400-B-073","SEF-Q400-B-074","SEF-Q685-B-142","SEF-Q685-B-143","SEF-Q685-B-144","SEF-Q685-B-145"],""],["objectif",["SEF-Q26-M6-005","SEF-Q26-M6-006","V1-M5-006","SEF-Q400-D-020"],""],["objectif",["SEF-L17-009","SEF-Q26-M3-006","SEF-Q400-D-015","SEF-Q400-D-016","SEF-Q685-D-011"],""],["objectif",["SEF-V486-026","SEF-V486-027","SEF-Q400-D-018","SEF-Q685-D-152"],""],["objectif",["SEF-V486-029","SEF-V486-030","SEF-Q685-D-014","SEF-Q685-D-153"],""],["reserve",["V2-M6-031","V2-M6-032"],""],["reserve",["SEF-Q26-M3-005","V2-M6-029","V2-M6-030","V1-M5-005","SEF-Q685-D-012"],""]],"r":["SEF-V4-076-3","SEF-V4-083-1","SEF-V4-078-1","SEF-V44-062","SEF-V44-063","SEF-V44-064","SEF-V44-065","SEF-Q26-M6-005","SEF-Q26-M6-006","V1-M5-006"]},{"o":"Sur 1SA adverse, choisir une intervention Multi-Landy d’après les deux longueurs ou l’absence de distribution adaptée.","g":[["objectif",["SEF-V45-023","SEF-V45-024","SEF-Q400-D-041"],""],["objectif",["SEF-V45-025","SEF-V45-026","SEF-C2-001","SEF-Q400-D-043","SEF-Q685-D-043","V2-M5-025","SEF-PN26-M1-013"],""],["objectif",["SEF-C2-002","V2-M5-026","SEF-Q400-D-045","SEF-Q685-D-045","SEF-V45-028"],""],["objectif",["SEF-V45-030","SEF-Q26-M2-004","SEF-Q400-D-047","SEF-Q685-D-037","SEF-Q685-D-039","SEF-C2-003","V2-M5-021","V2-M5-023"],""],["objectif",["V2-M5-022","SEF-Q685-D-040"],""],["rappel",["SEF-V3-027-2"],""],["rappel",["SEF-V3-031-2"],""],["rappel",["SEF-031-2","SEF-031-1"],""],["rappel",["SEF-032-1"],""]],"r":["SEF-V45-023","SEF-V45-025","SEF-C2-002","SEF-V45-026","SEF-V45-030","V2-M5-022","SEF-V3-027-2","SEF-V3-031-2","SEF-031-2","SEF-032-1"]},{"o":"Après le Multi-Landy du partenaire, choisir une préférence faible, un relais ou un passe-ou-corrige explicitement convenu. Transition : distinguer le Multi-Landy adverse du Rubensohl de notre camp.","g":[["objectif",["SEF-V479-001","SEF-Q400-D-048","SEF-Q685-D-047","SEF-V479-007"],""],["objectif",["SEF-V479-002","SEF-Q685-D-048","SEF-Q685-D-056"],""],["objectif",["SEF-V479-003","SEF-Q400-D-049","SEF-Q685-D-049","SEF-Q685-D-050"],""],["objectif",["SEF-L14-001","SEF-Q685-D-051","SEF-Q685-D-052","SEF-Q26-M2-023"],""],["rappel",["SEF-V45-024","SEF-V45-023","SEF-Q685-D-042"],""],["rappel",["SEF-V45-027","SEF-Q400-D-046","SEF-Q685-D-046"],""],["rappel",["SEF-C2-001","SEF-V45-025","SEF-V45-026"],""],["rappel",["SEF-Q26-M2-004","SEF-V45-030","SEF-Q685-D-038"],""],["rappel",["SEF-V4-048-1","SEF-V4-048-2"],""],["rappel",["SEF-037-1","SEF-039-2"],""],["reserve",["SEF-V479-004","SEF-V479-008"],"consolidation"],["transition",["SEF-V486-021"],"v21_contraste"]],"r":["SEF-V479-001","SEF-V479-002","SEF-V479-003","SEF-L14-001","SEF-V45-024","SEF-V45-027","SEF-C2-001","SEF-Q26-M2-004","SEF-V4-048-1","SEF-037-1"]},{"o":"Sur notre 1SA perturbé, distinguer la réponse disponible au palier de deux du premier transfert Rubensohl. Introduire la rectification du transfert.","g":[["objectif",["SEF-V486-017","SEF-Q685-D-057"],""],["objectif",["SEF-V486-018","SEF-V486-019","SEF-Q685-D-058","SEF-Q685-D-059"],""],["objectif",["SEF-L01-C-01","SEF-Q685-D-060"],""],["objectif",["SEF-V486-021","SEF-Q400-D-051","SEF-Q685-D-061"],""],["objectif",["SEF-V479-005","SEF-Q685-D-053","SEF-Q685-D-055"],""],["objectif",["SEF-V479-006","SEF-Q400-D-050","SEF-Q685-D-054","SEF-V479-011"],""],["rappel",["SEF-038-1"],""],["rappel",["SEF-039-2","SEF-037-1"],""],["rappel",["SEF-V3-074-3","SEF-V3-076-3"],""],["rappel",["SEF-V3-078-3","SEF-V3-078-1"],""],["transition",["SEF-V481-013"],"v21_contraste"]],"r":["SEF-V486-017","SEF-V486-018","SEF-L01-C-01","SEF-V486-021","SEF-V479-005","SEF-V479-006","SEF-038-1","SEF-039-2","SEF-V3-074-3","SEF-V3-078-3"]},{"o":"Après une intervention naturelle sur notre 1SA, distinguer transfert rectifiable et Texas impossible, puis décrire majeure ou arrêt.","g":[["rappel",["SEF-C2-004","SEF-V486-021","SEF-V45-032","SEF-Q685-D-062"],""],["rappel",["SEF-C2-006","SEF-Q400-D-056","SEF-Q685-D-063","SEF-Q685-D-064","SEF-Q685-D-066","SEF-V45-033","SEF-V45-039","V2-M5-034"],""],["rappel",["SEF-L01-C-03","SEF-V45-034","SEF-Q400-D-054","SEF-V45-040","V2-M5-028"],""],["rappel",["SEF-V45-031","SEF-Q400-D-053"],""],["objectif",["SEF-V481-013","SEF-Q400-D-059","SEF-Q685-D-069"],""],["objectif",["SEF-V481-001","SEF-Q400-D-057","SEF-Q685-D-070","SEF-V481-002","SEF-V481-009","SEF-V481-016"],""],["objectif",["SEF-V481-003","SEF-Q400-D-058","SEF-Q685-D-071","SEF-V481-004","SEF-V481-010"],""],["objectif",["SEF-V481-007","SEF-Q685-D-072","SEF-V481-005","SEF-V481-015"],""],["rappel",["SEF-034-1"],""],["rappel",["SEF-031-1","SEF-031-2"],""],["reserve",["SEF-Q400-D-055","SEF-Q685-D-068","SEF-V45-035"],"extension_conditionnelle"],["objectif",["SEF-V481-014"],"v21_contraste"]],"r":["SEF-C2-004","SEF-C2-006","SEF-L01-C-03","SEF-V45-031","SEF-V481-013","SEF-V481-001","SEF-V481-003","SEF-V481-007","SEF-034-1","SEF-031-1"]},{"o":"Sur ouverture à la couleur adverse, reconnaître un bicolore Michaels précisé 5–5 et ne pas inventer une seconde longue.","g":[["objectif",["SEF-V45-041","SEF-V45-042","SEF-Q400-D-061","SEF-Q685-D-077"],""],["objectif",["SEF-V45-047","SEF-V45-048","SEF-Q400-D-063","SEF-Q685-D-083","SEF-Q685-D-084"],""],["objectif",["SEF-V45-049","SEF-Q400-D-064","SEF-Q685-D-085","SEF-Q685-D-086","V2-M5-035"],""],["objectif",["SEF-L01-D-04","SEF-Q400-D-060","SEF-Q685-D-073","SEF-Q685-D-075","SEF-Q26-M2-003","V2-M5-030"],""],["objectif",["SEF-Q26-M2-001","SEF-Q685-D-074","SEF-Q685-D-076","V1-M4-002","V2-M5-029","V2-M5-032"],""],["rappel",["SEF-V3-028-4"],""],["rappel",["SEF-V3-031-1"],""],["rappel",["SEF-C2-001","SEF-V45-025","SEF-V45-026"],""],["reserve",["SEF-Q26-M2-002"],"consolidation"],["reserve",["V1-M5-001","V1-M5-002"],"consolidation_ciblee"]],"r":["SEF-V45-041","SEF-V45-047","SEF-V45-048","SEF-V45-042","SEF-V45-049","SEF-L01-D-04","SEF-Q26-M2-001","SEF-V3-028-4","SEF-V3-031-1","SEF-C2-001"]},{"o":"Après Michaels précisé ou en réveil, choisir la préférence économique ou l’intervention adaptée à la position.","g":[["objectif",["SEF-V477-001","SEF-V477-003","SEF-Q400-D-067","SEF-Q685-D-087"],""],["objectif",["SEF-V477-002","SEF-V477-005","SEF-Q400-D-068","SEF-Q685-D-088"],""],["objectif",["SEF-V477-006","SEF-Q685-D-089","SEF-V477-008","SEF-V477-009"],""],["objectif",["SEF-V477-007","SEF-Q685-D-090","SEF-V477-014"],""],["objectif",["SEF-L10-016","SEF-Q685-D-092"],""],["objectif",["SEF-L38-003","SEF-Q685-D-093"],""],["rappel",["SEF-V45-043","SEF-Q400-D-065","SEF-Q685-D-079","V2-M5-036"],""],["rappel",["SEF-V45-044","SEF-Q400-D-066","SEF-Q685-D-080"],""],["rappel",["SEF-V4-048-2","SEF-V4-048-1"],""],["rappel",["SEF-V4-050-2"],""],["reserve",["SEF-L10-021","V1-M4-006","V1-M4-007"],"consolidation"]],"r":["SEF-V477-001","SEF-V477-002","SEF-V477-006","SEF-V477-007","SEF-L10-016","SEF-L38-003","SEF-V45-043","SEF-V45-044","SEF-V4-048-2","SEF-V4-050-2"]},{"o":"Sur notre ouverture et un bicolore adverse connu, choisir d’abord Passe, Contre ou 3SA ; préparer les cue-bids après consolidation, notamment en S75.","g":[["objectif",["V1-M4-003","V1-M4-004","V1-M4-005"],"initial"],["objectif",["SEF-V473-009","SEF-Q400-D-069","SEF-Q685-D-094","SEF-L19-003","SEF-L36-004","SEF-L43-002"],""],["objectif",["SEF-V473-010","SEF-Q400-D-070","SEF-Q685-D-095","SEF-L22-001","SEF-L37-003"],""],["objectif",["SEF-L09-029","SEF-Q685-D-096","SEF-L19-002","SEF-L33-001","V2-M5-038"],""],["objectif",["SEF-L19-001","SEF-Q685-D-097"],""],["rappel",["SEF-V477-003","SEF-V477-001"],""],["rappel",["SEF-V477-005","SEF-V477-002","SEF-Q685-D-091"],""],["rappel",["SEF-V45-045","SEF-Q685-D-081"],""],["objectif",["SEF-V3-074-2","SEF-V3-074-3"],""],["objectif",["SEF-V3-057-1","SEF-Q685-C-030","SEF-Q685-C-079","SEF-Q685-C-160"],""],["objectif",["SEF-V3-058-3","SEF-Q685-C-031","SEF-Q685-C-080"],""]],"r":["SEF-V473-009","SEF-V473-010","SEF-L09-029","SEF-L19-001","SEF-V477-003","SEF-V477-005","SEF-V45-045","SEF-V3-074-2","SEF-V3-057-1","SEF-V3-058-3"]},{"o":"Sans fit agréé, utiliser 4SA comme invitation quantitative au petit chelem et distinguer les seuils de manche.","g":[["objectif",["V1-M4-003","V1-M4-004","V1-M4-005"],"initial"],["objectif",["SEF-V44-013","SEF-Q26-M2-016","SEF-Q400-D-072"],""],["rappel",["SEF-031-2","SEF-031-1"],""],["rappel",["SEF-032-1"],""],["rappel",["SEF-033-1"],""],["rappel",["SEF-041-2"],""],["rappel",["SEF-N097-3","SEF-N098-1"],""],["rappel",["SEF-004-1","SEF-005-1"],""],["reserve",["SEF-Q400-D-071"],"extension_conditionnelle"],["reserve",["SEF-Q400-D-073"],"extension_conditionnelle"],["reserve",["SEF-Q400-D-100"],"extension_conditionnelle"]],"r":["SEF-V44-013","SEF-Q26-M2-016","SEF-031-2","SEF-032-1","SEF-033-1","SEF-041-2","SEF-N097-3","SEF-N098-1","SEF-004-1","SEF-005-1"]},{"o":"Après fit agréé, annoncer le premier contrôle disponible (As, Roi ou courte) et repérer le contrôle sauté.","g":[["objectif",["V2-M5-038"],"initial"],["objectif",["SEF-V483-001","SEF-V483-002","SEF-V483-003","SEF-V483-004","SEF-V483-010","SEF-Q685-D-106"],""],["objectif",["SEF-V483-005","SEF-V483-006","SEF-V483-007","SEF-Q400-D-076"],""],["rappel",["SEF-026-3","SEF-026-1"],""],["rappel",["SEF-027-2"],""],["rappel",["SEF-V4-001-1"],""],["rappel",["SEF-V4-002-1"],""],["rappel",["SEF-V44-052"],""]],"r":["SEF-V483-001","SEF-V483-005","SEF-V483-006","SEF-V483-007","SEF-V483-002","SEF-026-3","SEF-027-2","SEF-V4-001-1","SEF-V4-002-1","SEF-V44-052"]},{"o":"Reconnaître le Splinter et le Blackwood : après le fit et les contrôles, poser la question aux clés.","g":[["objectif",["SEF-Q400-D-093"],"initial"],["objectif",["SEF-V45-050","SEF-V45-054","SEF-Q400-D-085"],"initial"],["objectif",["SEF-V45-051","SEF-V45-055","SEF-PN26-M1-036"],"initial"],["objectif",["SEF-Q26-M6-009","SEF-Q400-D-079","SEF-Q685-D-118"],""],["objectif",["SEF-Q26-M6-010","SEF-V45-056","SEF-Q400-D-080","SEF-Q685-D-119"],""],["objectif",["SEF-V45-057","SEF-Q400-D-081","SEF-Q685-D-120"],""],["objectif",["SEF-V45-058","SEF-Q400-D-082","SEF-Q685-D-121"],""],["rappel",["SEF-V483-003","SEF-V483-001","SEF-V483-002","SEF-V483-004","SEF-V483-010","SEF-Q685-D-108"],""],["rappel",["SEF-V483-008","SEF-V483-009","SEF-V483-014","SEF-Q400-D-077","SEF-Q685-D-112"],""],["rappel",["SEF-V483-011","SEF-V483-005","SEF-V483-006","SEF-V483-007","SEF-V483-012","SEF-V483-013"],""],["rappel",["SEF-026-1","SEF-026-3"],""],["rappel",["SEF-N051-2","SEF-N056-1"],""],["reserve",["SEF-Q400-D-078"],"extension_conditionnelle"],["reserve",["SEF-Q400-D-083"],"extension_conditionnelle"],["reserve",["SEF-Q400-D-084"],"extension_conditionnelle"]],"r":["SEF-Q26-M6-009","SEF-Q26-M6-010","SEF-V45-057","SEF-V45-058","SEF-V483-003","SEF-V483-008","SEF-V483-011","SEF-026-1","SEF-N051-2","SEF-N056-1"]},{"o":"Compter les cinq clés et coder les réponses 0/3 et 1/4 en 30–41 ; ne pas compter la Dame ni les Rois annexes.","g":[["objectif",["V1-M6-002"],"initial"],["objectif",["SEF-V45-050","SEF-V45-054","SEF-Q400-D-085","SEF-Q685-D-098"],""],["objectif",["SEF-V45-051","SEF-V45-055","SEF-PN26-M1-036","SEF-Q400-D-088","SEF-Q400-D-089","SEF-Q685-D-100","SEF-Q685-D-101"],""],["rappel",["SEF-V483-004","SEF-V483-001","SEF-V483-002","SEF-V483-003","SEF-V483-010","SEF-Q685-D-109"],""],["rappel",["SEF-V483-009","SEF-V483-008","SEF-V483-014","SEF-Q685-D-113"],""],["rappel",["SEF-V483-012","SEF-V483-005","SEF-V483-006","SEF-V483-007","SEF-V483-011","SEF-V483-013","SEF-Q685-D-115"],""],["objectif",["SEF-L13-004","SEF-Q685-D-122"],""],["objectif",["SEF-L20-002","SEF-Q685-D-123"],""]],"r":["SEF-V45-050","SEF-V45-051","SEF-V45-055","SEF-PN26-M1-036","SEF-V45-054","SEF-V483-004","SEF-V483-009","SEF-V483-012","SEF-L13-004","SEF-L20-002"]},{"o":"Après contrôles et fit, déclencher le Blackwood, distinguer 5♥/5♠ à deux clés et choisir une suite selon le bilan.","g":[["objectif",["SEF-V45-052","SEF-Q685-D-102"],"initial"],["objectif",["SEF-V45-053","SEF-Q685-D-105"],"initial"],["objectif",["V1-M6-003","V1-M6-004","V1-M6-005"],"initial"],["rappel",["SEF-V45-052","SEF-Q400-D-087","SEF-Q685-D-102"],""],["rappel",["SEF-V45-053","SEF-Q400-D-091","SEF-Q685-D-105"],""],["rappel",["SEF-V45-054","SEF-V45-050","SEF-Q685-D-099","SEF-Q685-D-104"],""],["objectif",["SEF-L01-A-01","SEF-L01-A-05","SEF-Q400-D-093","SEF-Q685-D-124"],""],["objectif",["SEF-V474-001","SEF-Q400-D-094","SEF-Q685-D-125"],""],["objectif",["SEF-L02-E-17","SEF-Q685-D-126"],""],["objectif",["SEF-L02-E-18","SEF-Q685-D-127"],""],["objectif",["SEF-L02-E-19","SEF-Q685-D-128"],""],["rappel",["SEF-V483-010","SEF-V483-001","SEF-V483-002","SEF-V483-003","SEF-V483-004"],""]],"r":["SEF-V45-052","SEF-V45-053","SEF-V45-054","SEF-L01-A-01","SEF-L01-A-05","SEF-V474-001","SEF-L02-E-17","SEF-L02-E-18","SEF-L02-E-19","SEF-V483-010"]},{"o":"Choisir la conclusion quantitative minimum/maximum ou, avec fit, répondre à la question de Dame ou de Roi annexe.","g":[["objectif",["V1-M6-006"],"initial"],["objectif",["SEF-L32-004","SEF-Q400-D-097"],""],["objectif",["SEF-L33-003","SEF-Q685-D-137"],""],["objectif",["SEF-Q26-M6-012","SEF-Q685-D-138"],""],["objectif",["SEF-L40-002","SEF-V44-013","SEF-Q26-M2-016"],""],["objectif",["SEF-L13-018","SEF-Q400-D-099","SEF-Q685-D-140"],""],["objectif",["SEF-V474-004","SEF-Q400-D-095","SEF-Q685-D-129","SEF-Q685-D-131"],""],["objectif",["SEF-V474-005","SEF-Q400-D-096","SEF-Q685-D-130","SEF-Q685-D-132"],""],["objectif",["SEF-L41-005","SEF-Q685-D-133"],""],["objectif",["SEF-V483-013","SEF-V483-005","SEF-V483-006","SEF-V483-007","SEF-V483-011","SEF-V483-012"],""],["objectif",["SEF-V483-014","SEF-V483-008","SEF-V483-009","SEF-Q685-D-116","SEF-Q685-D-117"],""]],"r":["SEF-L32-004","SEF-L33-003","SEF-Q26-M6-012","SEF-L40-002","SEF-L13-018","SEF-V474-004","SEF-V474-005","SEF-L41-005","SEF-V483-013","SEF-V483-014"]},{"o":"Reconnaître l’ouverture 3SA Gambling et son passe-ou-corrige ; revoir séparément les exceptions d’ouverture explicitement décrites.","g":[["objectif",["SEF-Q685-D-032"],"initial"],["objectif",["V2-M1-013"],"initial"],["objectif",["SEF-PN26-M1-025","SEF-Q400-D-036","SEF-Q685-D-032","SEF-Q685-D-175"],""],["objectif",["SEF-L28-001","SEF-Q400-D-040","SEF-Q685-D-172"],""],["objectif",["SEF-Q26-M1-007","V2-M1-014","SEF-Q400-D-039","SEF-Q685-D-171"],""],["objectif",["SEF-V419-001"],""],["rappel",["SEF-V3-091-1"],""],["rappel",["SEF-V3-092-3"],""],["reserve",["SEF-Q400-D-037","SEF-Q685-D-033"],"extension_conditionnelle"],["objectif",["SEF-L27-004","SEF-Q26-M2-014","SEF-Q400-D-038"],"v21_contraste"]],"r":["SEF-PN26-M1-025","SEF-L06-029","SEF-Q26-M2-014","SEF-Q26-M2-015","SEF-L28-001","SEF-Q26-M1-007","V2-M1-014","SEF-V419-001","SEF-V3-091-1","SEF-V3-092-3"]},{"o":"Répondre au 3SA Gambling et revoir les choix naturels d’ouverture.","g":[["objectif",["SEF-L06-029","SEF-Q400-D-038","SEF-Q685-D-034"],""],["objectif",["SEF-Q26-M2-014","SEF-Q685-D-170"],""],["objectif",["SEF-Q26-M2-015","SEF-Q685-D-035","SEF-Q685-D-174","SEF-L27-004"],""],["réinvestissement",["V2-M1-014"],"initial"],["réinvestissement",["SEF-013-1","SEF-Q400-A-001","SEF-Q400-A-002","SEF-Q400-A-003","SEF-Q400-A-004","SEF-Q400-A-005","SEF-Q400-A-006","SEF-Q400-A-007","SEF-Q685-A-009","SEF-Q685-A-010","SEF-Q685-A-011","SEF-Q685-A-012","SEF-Q685-A-013"],""],["réinvestissement",["SEF-006-2","SEF-Q400-A-017","SEF-Q400-A-019","SEF-Q400-A-021","SEF-Q685-A-029","SEF-Q685-A-030","SEF-Q685-A-031","SEF-Q685-A-032","SEF-Q685-A-033"],""],["réinvestissement",["SEF-007-1","SEF-Q400-A-018","SEF-Q400-A-020","SEF-Q400-A-022","SEF-Q685-A-034","SEF-Q685-A-035"],""],["réinvestissement",["SEF-N007-1","SEF-PN26-M1-004","SEF-Q400-A-010","SEF-Q400-A-011","SEF-Q400-A-013","SEF-Q400-A-015","SEF-Q685-A-014","SEF-Q685-A-015","SEF-Q685-A-016","SEF-Q685-A-017","SEF-Q685-A-018","SEF-Q685-A-024","SEF-Q685-A-025","SEF-Q685-A-026","SEF-Q685-A-027","SEF-Q685-A-028"],""],["réinvestissement",["SEF-012-1","SEF-PN26-M1-001","SEF-PN26-M1-002","SEF-PN26-M1-003","SEF-Q400-A-008","SEF-Q400-A-009","SEF-Q400-A-012","SEF-Q400-A-014","SEF-Q400-A-016","SEF-Q685-A-019","SEF-Q685-A-020","SEF-Q685-A-021","SEF-Q685-A-022","SEF-Q685-A-023"],""],["réinvestissement",["SEF-001-1"],""],["réinvestissement",["SEF-004-1","SEF-005-1"],""],["réinvestissement",["SEF-015-1","SEF-Q400-A-026","SEF-Q400-A-028","SEF-Q400-A-030","SEF-Q685-A-038","SEF-Q685-A-039","SEF-Q685-A-040","SEF-Q685-A-041","SEF-Q685-A-042","SEF-Q685-A-048","SEF-Q685-A-049","SEF-Q685-A-050","SEF-Q685-A-051","SEF-Q685-A-052"],""],["réinvestissement",["SEF-016-3","SEF-Q400-A-027","SEF-Q400-A-029","SEF-Q685-A-043","SEF-Q685-A-044","SEF-Q685-A-045","SEF-Q685-A-046","SEF-Q685-A-047"],""],["réinvestissement",["SEF-N068-1","SEF-Q400-A-038"],""]],"r":["SEF-013-1","SEF-006-2","SEF-007-1","SEF-N007-1","SEF-012-1","SEF-001-1","SEF-004-1","SEF-015-1","SEF-016-3","SEF-N068-1"]},{"o":"Choisir la redemande naturelle et différencier le bicolore économique du cher, puis poursuivre sans surenchérir.","g":[["réinvestissement",["SEF-044-1","SEF-Q400-A-051","SEF-Q400-A-052","SEF-Q400-A-053","SEF-Q400-A-054","SEF-Q685-A-099","SEF-Q685-A-100","SEF-Q685-A-101","SEF-Q685-A-102"],""],["réinvestissement",["SEF-048-1","SEF-Q400-A-055"],""],["réinvestissement",["SEF-N107-2","SEF-N109-1","SEF-Q400-A-060","SEF-Q400-A-061","SEF-Q400-A-062","SEF-Q685-A-104","SEF-Q685-A-105","SEF-Q685-A-106","SEF-Q685-A-108","SEF-Q685-A-109","SEF-Q685-A-110"],""],["réinvestissement",["SEF-042-2","SEF-Q400-A-063","SEF-Q685-A-116","SEF-Q685-A-117","SEF-Q685-A-118","SEF-L13-020"],""],["réinvestissement",["SEF-047-1","SEF-Q400-A-064","SEF-Q685-A-112","SEF-Q685-A-113","SEF-Q685-A-114"],""],["réinvestissement",["SEF-V44-020","SEF-Q400-A-068","SEF-Q685-A-081","SEF-Q685-A-082","SEF-Q685-A-083","SEF-Q685-A-084","SEF-Q685-A-091","SEF-Q685-A-092","SEF-Q685-A-093"],""],["réinvestissement",["SEF-V410-006","SEF-Q400-A-069","SEF-Q400-A-070","SEF-Q685-A-086","SEF-Q685-A-087","SEF-Q685-A-088","SEF-Q685-A-089","SEF-Q685-A-095","SEF-Q685-A-096","SEF-Q685-A-097"],""],["réinvestissement",["SEF-V49-022","SEF-Q400-A-072","SEF-Q400-A-073","SEF-Q400-A-074","SEF-Q685-A-098","SEF-Q685-A-128","SEF-Q685-A-129"],""],["réinvestissement",["SEF-052-3","SEF-Q400-A-075","SEF-Q685-A-085","SEF-Q685-A-094"],""],["réinvestissement",["SEF-L15-001","SEF-Q400-A-078","SEF-Q685-A-115","SEF-Q685-A-123"],""],["reserve",["SEF-L23-002","SEF-Q26-M3-007","V2-M6-043","V2-M6-044"],"consolidation_ciblee"]],"r":["SEF-044-1","SEF-048-1","SEF-N107-2","SEF-042-2","SEF-047-1","SEF-V44-020","SEF-V410-006","SEF-V49-022","SEF-052-3","SEF-L15-001"]},{"o":"Choisir entre SA naturel, Texas et Stayman, puis conclure selon la force et le fit effectivement révélé.","g":[["réinvestissement",["SEF-031-2","SEF-031-1","SEF-Q400-B-007","SEF-Q400-B-012"],""],["réinvestissement",["SEF-032-1","SEF-Q400-B-008","SEF-Q685-B-012","SEF-Q685-B-013"],""],["réinvestissement",["SEF-037-1","SEF-039-2","SEF-Q400-B-022","SEF-Q400-B-024"],""],["réinvestissement",["SEF-038-1","SEF-Q400-B-023","SEF-Q685-B-035","SEF-Q685-B-037"],""],["réinvestissement",["SEF-034-1","SEF-Q400-B-019","SEF-Q400-B-020","SEF-Q400-B-021","SEF-Q685-B-024"],""],["réinvestissement",["SEF-V3-017-2","SEF-Q400-B-035","SEF-Q685-B-051"],""],["réinvestissement",["SEF-V3-018-1","SEF-Q685-B-053"],""],["réinvestissement",["SEF-V3-001-1","SEF-Q400-B-030"],""],["réinvestissement",["SEF-V3-002-1","SEF-Q685-B-043"],""],["réinvestissement",["SEF-V3-006-3","SEF-V3-008-2","SEF-Q400-B-033","SEF-Q685-B-042"],""]],"r":["SEF-031-2","SEF-032-1","SEF-037-1","SEF-038-1","SEF-034-1","SEF-V3-017-2","SEF-V3-018-1","SEF-V3-001-1","SEF-V3-002-1","SEF-V3-006-3"]},{"o":"Évaluer le fit majeur et choisir soutien, 2SA fitté ou enchère d’essai selon le rôle et la force.","g":[["réinvestissement",["SEF-026-3","SEF-Q400-A-037","SEF-Q400-A-043","SEF-Q400-A-045","SEF-Q400-A-049","SEF-Q685-A-070","SEF-Q685-A-071","SEF-Q685-A-072","SEF-Q685-A-073","SEF-Q685-A-078","SEF-Q685-A-079"],""],["réinvestissement",["SEF-027-2","SEF-Q400-A-046"],""],["réinvestissement",["SEF-029-2","SEF-Q400-A-042","SEF-Q400-A-044"],""],["réinvestissement",["SEF-N051-2","SEF-N056-1","SEF-Q400-A-096","SEF-Q400-A-097","SEF-Q400-A-098","SEF-Q685-A-131","SEF-Q685-A-132","SEF-Q685-A-133","SEF-Q685-A-135","SEF-Q685-A-137","SEF-Q685-A-138","SEF-Q685-A-139"],""],["réinvestissement",["SEF-V4-002-1","SEF-Q400-A-084","SEF-Q400-A-086","SEF-Q685-A-154","SEF-Q685-A-155","SEF-Q685-A-158","V2-M3-038"],""],["réinvestissement",["SEF-V44-052","SEF-Q400-A-089","SEF-V44-050"],""],["réinvestissement",["SEF-V423-001","SEF-Q400-A-090","V2-M3-037"],""],["réinvestissement",["SEF-V4-009-1","SEF-Q400-A-091","SEF-Q685-A-159","SEF-Q685-A-161","SEF-Q685-A-162"],""],["réinvestissement",["SEF-V4-010-1","SEF-Q400-A-092"],""],["reserve",["SEF-Q400-A-083","V2-M3-036"],"extension_conditionnelle"]],"r":["SEF-026-3","SEF-027-2","SEF-029-2","SEF-N051-2","SEF-N056-1","SEF-V4-002-1","SEF-V44-052","SEF-V423-001","SEF-V4-009-1","SEF-V4-010-1"]},{"o":"En compétition naturelle, distinguer intervention, contre d’appel, passe, réponse au partenaire et soutien.","g":[["réinvestissement",["SEF-V3-027-2","SEF-Q400-C-001","SEF-Q400-C-002"],""],["réinvestissement",["SEF-V3-047-4","SEF-Q400-C-026","SEF-Q400-C-027","SEF-Q400-C-028","SEF-Q685-C-028","SEF-Q685-C-029"],""],["réinvestissement",["SEF-V3-051-3","SEF-Q400-C-005","SEF-Q400-C-006","SEF-Q685-C-003","SEF-Q685-C-004"],""],["réinvestissement",["SEF-V3-057-1","SEF-Q400-C-030","SEF-Q400-C-032","SEF-Q685-C-030","SEF-Q685-C-079","SEF-Q685-C-160"],""],["réinvestissement",["SEF-V3-058-3","SEF-Q400-C-031","SEF-Q685-C-031","SEF-Q685-C-080"],""],["réinvestissement",["SEF-V4-025-2","SEF-Q400-C-014","SEF-Q685-C-078"],""],["réinvestissement",["SEF-V4-027-1","SEF-Q400-C-015","SEF-Q685-C-014"],""],["réinvestissement",["SEF-V3-074-3","SEF-V3-074-2","SEF-Q400-C-047","SEF-Q400-C-048","SEF-Q685-C-052","SEF-Q685-C-061","SEF-Q685-C-088"],""],["réinvestissement",["SEF-V3-078-3","SEF-V3-078-1","SEF-Q400-C-049","SEF-Q400-C-050","SEF-Q685-C-053","SEF-Q685-C-054","SEF-Q685-C-089"],""],["réinvestissement",["SEF-V3-085-3","SEF-Q400-C-051","SEF-Q400-C-052","SEF-Q685-C-055","SEF-Q685-C-056"],""]],"r":["SEF-V3-027-2","SEF-V3-047-4","SEF-V3-051-3","SEF-V3-057-1","SEF-V3-058-3","SEF-V4-025-2","SEF-V4-027-1","SEF-V3-074-3","SEF-V3-078-3","SEF-V3-085-3"]},{"o":"En barrage et réveil, distinguer longueur/force d’ouverture, prolongation tactique, réponse au contre et position.","g":[["réinvestissement",["SEF-V3-091-1","SEF-Q400-C-067","SEF-Q685-C-095","SEF-Q685-C-096"],""],["réinvestissement",["SEF-V3-092-3","SEF-Q400-C-068","SEF-Q685-C-164"],""],["réinvestissement",["SEF-V3-095-1","SEF-Q400-C-069","SEF-Q685-C-163"],""],["réinvestissement",["SEF-V3-103-4","SEF-Q400-C-074","SEF-Q685-C-102"],""],["réinvestissement",["SEF-V3-104-4","SEF-Q400-C-075","SEF-Q685-C-103"],""],["réinvestissement",["SEF-V3-107-1","SEF-Q685-C-104"],""],["réinvestissement",["SEF-V476-001","SEF-Q400-C-040","SEF-Q685-C-041","SEF-Q685-C-042"],""],["réinvestissement",["SEF-V476-002","SEF-Q400-C-041","SEF-Q685-C-082"],""],["réinvestissement",["SEF-V4-048-1","SEF-V4-048-2","SEF-Q400-C-080","SEF-Q685-C-111","SEF-Q685-C-112"],""],["réinvestissement",["SEF-V4-050-2","SEF-Q400-C-033","SEF-Q685-C-113"],""],["reserve",["SEF-Q685-C-129","SEF-Q685-C-130"],"extension_conditionnelle"]],"r":["SEF-V3-091-1","SEF-V3-092-3","SEF-V3-095-1","SEF-V3-103-4","SEF-V3-104-4","SEF-V3-107-1","SEF-V476-001","SEF-V476-002","SEF-V4-048-1","SEF-V4-050-2"]},{"o":"Identifier le Roudi, le Drury et les troisième/quatrième couleurs forcing d’après la séquence réelle.","g":[["réinvestissement",["SEF-V4-074-3","SEF-Q400-B-060","SEF-Q685-B-072"],""],["réinvestissement",["SEF-V4-073-1","SEF-Q400-B-055","SEF-Q400-B-056","SEF-Q400-B-057","SEF-Q400-B-058"],""],["réinvestissement",["SEF-V4-099-2","SEF-Q400-B-076","SEF-Q685-B-081"],""],["réinvestissement",["SEF-V4-098-1","SEF-V4-104-1","SEF-Q400-B-075","SEF-Q400-B-077","SEF-Q400-B-100"],""],["réinvestissement",["SEF-L17-001","SEF-Q400-D-004"],""],["réinvestissement",["SEF-L17-004","SEF-Q685-D-004"],""],["réinvestissement",["SEF-V45-013","SEF-Q400-D-007"],""],["réinvestissement",["SEF-Q26-M6-002","SEF-Q685-D-006"],""],["réinvestissement",["SEF-V480-001","SEF-Q400-D-010"],""],["réinvestissement",["SEF-V480-003","SEF-Q400-D-014","SEF-Q685-D-009"],""],["reserve",["SEF-Q685-D-015","SEF-Q685-D-016","SEF-Q685-D-017","SEF-Q685-D-154","SEF-Q685-D-155"],"extension_conditionnelle"]],"r":["SEF-V4-074-3","SEF-V4-073-1","SEF-V4-099-2","SEF-V4-098-1","SEF-L17-001","SEF-L17-004","SEF-V45-013","SEF-Q26-M6-002","SEF-V480-001","SEF-V480-003"]},{"o":"Réinvestir les ouvertures fortes et la différence entre force globale, contrôles et compte des clés.","g":[["réinvestissement",["SEF-V44-002","SEF-Q400-D-025","SEF-Q685-D-156"],""],["réinvestissement",["SEF-V45-002","SEF-Q400-D-022"],""],["réinvestissement",["SEF-L27-003","SEF-Q685-D-173"],""],["réinvestissement",["SEF-V45-007","SEF-Q685-D-029"],""],["réinvestissement",["SEF-V45-008"],""],["réinvestissement",["SEF-V483-001","SEF-V483-002","SEF-V483-003","SEF-V483-004","SEF-V483-010"],""],["réinvestissement",["SEF-V483-005","SEF-V483-006","SEF-V483-007","SEF-V483-011","SEF-V483-012","SEF-V483-013","SEF-Q685-D-111"],""],["réinvestissement",["SEF-V45-050","SEF-V45-054","SEF-Q400-D-086","SEF-Q685-D-139"],""],["réinvestissement",["SEF-V45-052","SEF-Q400-D-090"],""],["réinvestissement",["SEF-V45-053","SEF-Q400-D-092","SEF-Q685-D-103"],""]],"r":["SEF-V44-002","SEF-V45-002","SEF-L27-003","SEF-V45-007","SEF-V45-008","SEF-V483-001","SEF-V483-005","SEF-V45-050","SEF-V45-052","SEF-V45-053"]},{"o":"Identifier le camp et le contexte avant d’utiliser Multi-Landy, Rubensohl, Michaëls ou Truscott ; comparer les deux cue-bids de manche contre un bicolore adverse.","g":[["objectif",["SEF-V473-009"],"initial"],["objectif",["SEF-V473-010"],"initial"],["objectif",["V2-M5-038","SEF-L19-001","SEF-L19-002"],"initial"],["réinvestissement",["SEF-V45-023","SEF-V45-024","SEF-Q400-D-042","SEF-Q685-D-041"],""],["réinvestissement",["SEF-V45-025","SEF-V45-026","SEF-C2-001","SEF-Q400-D-044","SEF-Q685-D-044"],""],["réinvestissement",["SEF-V45-027"],""],["réinvestissement",["SEF-V45-032","SEF-V486-021","SEF-C2-004","SEF-Q400-D-052"],""],["réinvestissement",["SEF-V45-031","SEF-Q685-D-067"],""],["réinvestissement",["SEF-V45-034","SEF-L01-C-03","SEF-Q685-D-065"],""],["réinvestissement",["SEF-V45-041","SEF-V45-042","SEF-Q400-D-062","SEF-Q685-D-078"],""],["réinvestissement",["SEF-V45-045","SEF-Q685-D-082"],""],["réinvestissement",["SEF-V44-045"],""],["réinvestissement",["SEF-V470-005"],""],["reserve",["SEF-L14-002"],"consolidation"]],"r":["SEF-V45-023","SEF-V45-025","SEF-V45-027","SEF-V45-032","SEF-V45-031","SEF-V45-034","SEF-V45-041","SEF-V45-045","SEF-V44-045","SEF-V470-005"]},{"o":"Transférer le raisonnement entre séquences naturelles, compétitives, relais et quantitatives sans nouveau concept.","g":[["réinvestissement",["SEF-N145-1","SEF-N146-2"],""],["réinvestissement",["SEF-052-3","SEF-Q685-A-085","SEF-Q685-A-090","SEF-Q685-A-094"],""],["réinvestissement",["SEF-V471-001","SEF-Q685-C-068","SEF-Q685-C-070"],""],["réinvestissement",["V1-M1-004","SEF-Q685-C-069","SEF-Q685-C-094"],""],["réinvestissement",["SEF-V3-001-1"],""],["réinvestissement",["SEF-V3-008-2","SEF-V3-006-3","SEF-Q685-B-042"],""],["réinvestissement",["SEF-V486-026"],""],["réinvestissement",["SEF-V486-027","SEF-Q400-D-017","SEF-Q685-D-013"],""],["réinvestissement",["SEF-L32-004","SEF-Q685-D-136"],""],["réinvestissement",["SEF-L33-003","SEF-Q400-D-098"],""]],"r":["SEF-N145-1","SEF-052-3","SEF-V471-001","V1-M1-004","SEF-V3-001-1","SEF-V3-008-2","SEF-V486-026","SEF-V486-027","SEF-L32-004","SEF-L33-003"]},{"o":"Diagnostiquer les décisions fondamentales acquises ou encore fragiles ; réactiver les erreurs sans introduire de notion.","g":[["réinvestissement",["SEF-013-1","SEF-Q685-A-009","SEF-Q685-A-010","SEF-Q685-A-011","SEF-Q685-A-012","SEF-Q685-A-013"],""],["réinvestissement",["SEF-PN26-M1-004","SEF-N008-2","SEF-Q685-A-014","SEF-Q685-A-015","SEF-Q685-A-016","SEF-Q685-A-017","SEF-Q685-A-018","SEF-Q685-A-024","SEF-Q685-A-025","SEF-Q685-A-026","SEF-Q685-A-027","SEF-Q685-A-028"],""],["réinvestissement",["SEF-007-1","SEF-Q685-A-034","SEF-Q685-A-035"],""],["réinvestissement",["SEF-001-1","SEF-Q685-B-001","SEF-Q685-B-002","SEF-Q685-B-003","SEF-Q685-B-004","SEF-Q685-B-005","SEF-Q685-B-006"],""],["réinvestissement",["SEF-026-1","SEF-026-3","SEF-Q685-A-070","SEF-Q685-A-071","SEF-Q685-A-072","SEF-Q685-A-073","SEF-Q685-A-078","SEF-Q685-A-080"],""],["réinvestissement",["SEF-N109-1","SEF-N107-2","SEF-Q685-A-104","SEF-Q685-A-105","SEF-Q685-A-106","SEF-Q685-A-108","SEF-Q685-A-109","SEF-Q685-A-110"],""],["réinvestissement",["SEF-033-1","SEF-Q685-B-010","SEF-Q685-B-011","SEF-Q685-B-014"],""],["réinvestissement",["SEF-V3-048-2","SEF-Q685-C-028","SEF-Q685-C-029"],""],["réinvestissement",["SEF-V3-058-3","SEF-Q685-C-031","SEF-Q685-C-080"],""],["réinvestissement",["SEF-V483-002","SEF-V483-001","SEF-V483-003","SEF-V483-004","SEF-V483-010","SEF-Q400-D-075","SEF-Q685-D-107"],""]],"r":["SEF-013-1","SEF-PN26-M1-004","SEF-007-1","SEF-001-1","SEF-026-1","SEF-N109-1","SEF-033-1","SEF-V3-048-2","SEF-V3-058-3","SEF-V483-002"]}];
  // V23 — classes de raisonnement: audit V22, attribution prudente par séquence et concept.
  const V23_DECISIONS={"SEF-001-1":700,"SEF-001-2":700,"SEF-002-3":700,"SEF-002-1":697,"SEF-003-2":700,"SEF-003-1":700,"SEF-004-1":836,"SEF-005-1":839,"SEF-005-2":839,"SEF-006-2":646,"SEF-006-1":646,"SEF-007-1":646,"SEF-007-2":648,"SEF-008-2":648,"SEF-009-1":748,"SEF-009-2":748,"SEF-010-3":748,"SEF-010-1":748,"SEF-011-2":748,"SEF-012-1":748,"SEF-013-1":886,"SEF-013-2":886,"SEF-014-1":886,"SEF-014-2":886,"SEF-015-1":434,"SEF-015-2":434,"SEF-016-3":434,"SEF-016-1":434,"SEF-017-1":434,"SEF-018-2":434,"SEF-019-2":434,"SEF-019-1":434,"SEF-020-3":533,"SEF-020-1":544,"SEF-021-2":533,"SEF-021-1":533,"SEF-022-3":533,"SEF-022-1":532,"SEF-023-3":533,"SEF-023-1":533,"SEF-024-2":548,"SEF-024-1":548,"SEF-025-3":548,"SEF-025-1":548,"SEF-026-3":278,"SEF-026-1":278,"SEF-027-2":278,"SEF-027-1":278,"SEF-028-2":278,"SEF-028-1":277,"SEF-029-2":322,"SEF-029-1":322,"SEF-030-3":322,"SEF-030-1":322,"SEF-031-2":401,"SEF-031-1":401,"SEF-032-1":367,"SEF-033-1":391,"SEF-033-2":391,"SEF-034-1":370,"SEF-035-2":373,"SEF-036-1":369,"SEF-037-1":374,"SEF-038-1":355,"SEF-039-2":371,"SEF-039-1":374,"SEF-040-2":354,"SEF-041-2":563,"SEF-041-1":563,"SEF-042-2":768,"SEF-043-1":768,"SEF-043-3":769,"SEF-044-1":776,"SEF-044-2":778,"SEF-045-1":790,"SEF-046-1":790,"SEF-047-1":813,"SEF-048-1":654,"SEF-049-1":668,"SEF-049-2":668,"SEF-050-2":666,"SEF-051-1":657,"SEF-052-3":456,"SEF-052-1":456,"SEF-053-2":456,"SEF-053-3":456,"SEF-054-1":480,"SEF-054-2":480,"SEF-055-3":480,"SEF-055-2":480,"SEF-056-1":456,"SEF-N001-1":648,"SEF-N001-3":648,"SEF-N002-2":645,"SEF-N002-1":648,"SEF-N003-1":648,"SEF-N004-3":748,"SEF-N004-1":744,"SEF-N005-1":748,"SEF-N005-3":748,"SEF-N006-1":748,"SEF-N006-2":748,"SEF-N007-1":746,"SEF-N008-2":748,"SEF-N008-1":748,"SEF-N009-1":748,"SEF-N010-1":744,"SEF-N011-1":748,"SEF-N011-2":748,"SEF-N012-2":748,"SEF-N012-1":744,"SEF-N013-2":744,"SEF-N013-3":748,"SEF-N014-1":748,"SEF-N015-2":646,"SEF-N015-3":648,"SEF-N016-1":648,"SEF-N016-2":648,"SEF-N017-2":698,"SEF-N017-1":700,"SEF-N018-2":700,"SEF-N018-3":697,"SEF-N019-2":700,"SEF-N019-1":699,"SEF-N020-1":839,"SEF-N021-2":839,"SEF-N021-1":838,"SEF-N022-2":886,"SEF-N022-1":885,"SEF-N023-2":886,"SEF-N023-1":885,"SEF-N024-1":886,"SEF-N024-2":885,"SEF-N025-1":434,"SEF-N025-2":434,"SEF-N026-1":434,"SEF-N026-2":434,"SEF-N027-2":434,"SEF-N027-1":434,"SEF-N028-1":434,"SEF-N028-2":434,"SEF-N029-2":434,"SEF-N029-1":434,"SEF-N030-1":534,"SEF-N030-2":534,"SEF-N031-2":543,"SEF-N031-1":533,"SEF-N032-1":534,"SEF-N033-1":533,"SEF-N034-1":548,"SEF-N035-2":434,"SEF-N035-1":434,"SEF-N036-2":434,"SEF-N036-1":434,"SEF-N037-1":434,"SEF-N038-1":434,"SEF-N039-2":434,"SEF-N039-1":434,"SEF-N040-1":533,"SEF-N040-2":533,"SEF-N041-1":533,"SEF-N041-2":531,"SEF-N042-1":533,"SEF-N042-2":533,"SEF-N043-1":533,"SEF-N044-2":548,"SEF-N044-1":548,"SEF-N045-1":545,"SEF-N045-3":545,"SEF-N046-1":534,"SEF-N046-3":534,"SEF-N047-1":533,"SEF-N047-2":533,"SEF-N048-3":276,"SEF-N048-1":278,"SEF-N049-1":278,"SEF-N049-3":278,"SEF-N050-2":278,"SEF-N050-1":278,"SEF-N051-2":286,"SEF-N052-1":322,"SEF-N053-2":278,"SEF-N053-1":278,"SEF-N054-1":274,"SEF-N055-2":278,"SEF-N055-1":278,"SEF-N056-1":286,"SEF-N057-1":322,"SEF-N057-2":322,"SEF-N058-2":250,"SEF-N059-2":250,"SEF-N060-1":250,"SEF-N060-2":250,"SEF-N061-2":269,"SEF-N061-3":269,"SEF-N062-1":269,"SEF-N062-3":269,"SEF-N063-2":269,"SEF-N063-1":269,"SEF-N064-2":293,"SEF-N064-3":293,"SEF-N065-2":293,"SEF-N066-1":293,"SEF-N066-3":292,"SEF-N067-1":292,"SEF-N068-1":323,"SEF-N069-1":323,"SEF-N069-2":323,"SEF-N070-3":269,"SEF-N071-2":269,"SEF-N071-1":269,"SEF-N072-2":269,"SEF-N072-1":269,"SEF-N073-3":269,"SEF-N073-1":269,"SEF-N074-1":285,"SEF-N074-3":285,"SEF-N075-2":285,"SEF-N075-1":285,"SEF-N076-2":289,"SEF-N076-1":293,"SEF-N077-1":293,"SEF-N077-3":293,"SEF-N078-2":293,"SEF-N079-2":293,"SEF-N079-1":293,"SEF-N080-3":323,"SEF-N081-3":323,"SEF-N081-1":323,"SEF-N082-2":372,"SEF-N084-1":374,"SEF-N085-1":356,"SEF-N087-2":356,"SEF-N088-3":401,"SEF-N088-1":401,"SEF-N089-2":401,"SEF-N089-1":401,"SEF-N090-1":368,"SEF-N091-3":366,"SEF-N091-1":368,"SEF-N092-1":391,"SEF-N092-2":391,"SEF-N093-1":391,"SEF-N093-3":391,"SEF-N094-3":370,"SEF-N095-1":370,"SEF-N096-1":373,"SEF-N097-3":581,"SEF-N097-1":583,"SEF-N098-1":583,"SEF-N098-2":583,"SEF-N099-2":563,"SEF-N099-1":563,"SEF-N100-3":562,"SEF-N100-2":563,"SEF-N101-3":566,"SEF-N102-2":567,"SEF-N103-2":567,"SEF-N104-1":564,"SEF-N104-2":564,"SEF-N105-1":557,"SEF-N105-2":557,"SEF-N106-1":787,"SEF-N106-2":787,"SEF-N107-2":787,"SEF-N108-1":787,"SEF-N109-1":787,"SEF-N110-1":769,"SEF-N111-1":769,"SEF-N112-2":813,"SEF-N113-1":813,"SEF-N114-1":778,"SEF-N115-1":778,"SEF-N116-1":778,"SEF-N117-1":778,"SEF-N118-1":790,"SEF-N119-2":790,"SEF-N120-1":790,"SEF-N121-1":654,"SEF-N122-1":666,"SEF-N123-2":666,"SEF-N123-1":666,"SEF-N124-1":653,"SEF-N125-1":657,"SEF-N126-1":657,"SEF-N127-2":668,"SEF-N128-2":670,"SEF-N129-2":670,"SEF-N130-1":670,"SEF-N131-1":670,"SEF-N132-1":792,"SEF-N132-2":792,"SEF-N133-2":792,"SEF-N134-1":456,"SEF-N134-3":456,"SEF-N135-3":456,"SEF-N136-1":456,"SEF-N137-1":462,"SEF-N138-1":456,"SEF-N138-2":456,"SEF-N139-2":480,"SEF-N140-1":480,"SEF-N141-2":480,"SEF-N142-1":480,"SEF-N142-3":480,"SEF-N143-2":459,"SEF-N144-1":459,"SEF-N145-1":478,"SEF-N146-2":478,"SEF-N147-2":478,"SEF-N147-3":478,"SEF-N148-2":478,"SEF-V3-001-1":377,"SEF-V3-002-1":380,"SEF-V3-003-1":377,"SEF-V3-004-1":380,"SEF-V3-005-1":388,"SEF-V3-006-3":390,"SEF-V3-007-4":388,"SEF-V3-008-2":390,"SEF-V3-009-1":388,"SEF-V3-010-2":390,"SEF-V3-011-1":736,"SEF-V3-011-3":736,"SEF-V3-012-1":736,"SEF-V3-013-4":729,"SEF-V3-014-2":731,"SEF-V3-014-1":731,"SEF-V3-015-1":730,"SEF-V3-016-1":731,"SEF-V3-016-2":731,"SEF-V3-017-2":382,"SEF-V3-017-1":382,"SEF-V3-018-1":381,"SEF-V3-019-3":361,"SEF-V3-019-1":361,"SEF-V3-020-1":360,"SEF-V3-021-2":575,"SEF-V3-022-1":575,"SEF-V3-023-2":569,"SEF-V3-023-1":569,"SEF-V3-024-1":569,"SEF-V3-025-1":570,"SEF-V3-026-1":558,"SEF-V3-027-2":155,"SEF-V3-028-4":155,"SEF-V3-028-1":155,"SEF-V3-029-1":155,"SEF-V3-029-4":155,"SEF-V3-030-2":155,"SEF-V3-031-2":155,"SEF-V3-031-1":155,"SEF-V3-032-1":155,"SEF-V3-033-1":155,"SEF-V3-034-1":155,"SEF-V3-035-4":61,"SEF-V3-035-1":62,"SEF-V3-036-1":62,"SEF-V3-036-2":62,"SEF-V3-037-1":65,"SEF-V3-038-2":65,"SEF-V3-038-4":65,"SEF-V3-039-1":68,"SEF-V3-040-1":68,"SEF-V3-040-4":68,"SEF-V3-041-3":68,"SEF-V3-041-2":68,"SEF-V3-042-1":68,"SEF-V3-042-3":68,"SEF-V3-043-3":157,"SEF-V3-044-1":157,"SEF-V3-045-2":63,"SEF-V3-046-3":63,"SEF-V3-047-4":162,"SEF-V3-048-2":164,"SEF-V3-048-1":164,"SEF-V3-049-2":71,"SEF-V3-049-3":73,"SEF-V3-050-1":71,"SEF-V3-050-4":73,"SEF-V3-051-3":74,"SEF-V3-051-1":74,"SEF-V3-052-1":74,"SEF-V3-052-2":74,"SEF-V3-053-1":170,"SEF-V3-053-3":170,"SEF-V3-054-2":170,"SEF-V3-054-1":170,"SEF-V3-055-1":74,"SEF-V3-055-2":74,"SEF-V3-056-4":74,"SEF-V3-056-1":74,"SEF-V3-057-1":137,"SEF-V3-057-4":137,"SEF-V3-058-3":137,"SEF-V3-058-1":137,"SEF-V3-059-5":137,"SEF-V3-059-1":137,"SEF-V3-060-2":137,"SEF-V3-060-1":137,"SEF-V3-061-2":35,"SEF-V3-061-3":35,"SEF-V3-062-4":35,"SEF-V3-062-1":35,"SEF-V3-063-1":38,"SEF-V3-063-2":40,"SEF-V3-064-4":40,"SEF-V3-064-2":40,"SEF-V3-065-3":139,"SEF-V3-066-4":139,"SEF-V3-067-4":139,"SEF-V3-068-4":139,"SEF-V3-069-1":40,"SEF-V3-070-2":138,"SEF-V3-071-3":138,"SEF-V3-072-1":36,"SEF-V3-073-1":36,"SEF-V3-074-3":196,"SEF-V3-074-2":196,"SEF-V3-075-2":196,"SEF-V3-075-3":197,"SEF-V3-076-3":222,"SEF-V3-076-2":222,"SEF-V3-077-2":222,"SEF-V3-078-3":222,"SEF-V3-078-1":222,"SEF-V3-079-2":222,"SEF-V3-079-3":222,"SEF-V3-080-1":210,"SEF-V3-080-2":210,"SEF-V3-081-3":197,"SEF-V3-082-1":223,"SEF-V3-083-1":223,"SEF-V3-084-3":223,"SEF-V3-085-3":202,"SEF-V3-086-1":233,"SEF-V3-086-2":232,"SEF-V3-087-3":233,"SEF-V3-087-2":233,"SEF-V3-088-2":233,"SEF-V3-088-1":233,"SEF-V3-089-2":411,"SEF-V3-089-1":411,"SEF-V3-090-2":411,"SEF-V3-091-1":829,"SEF-V3-091-2":829,"SEF-V3-092-3":642,"SEF-V3-093-1":829,"SEF-V3-093-3":829,"SEF-V3-094-1":642,"SEF-V3-095-1":829,"SEF-V3-095-2":829,"SEF-V3-096-2":642,"SEF-V3-096-1":642,"SEF-V3-097-3":829,"SEF-V3-097-4":829,"SEF-V3-098-1":642,"SEF-V3-098-3":642,"SEF-V3-099-3":865,"SEF-V3-099-1":865,"SEF-V3-100-4":865,"SEF-V3-100-2":865,"SEF-V3-101-2":881,"SEF-V3-101-1":881,"SEF-V3-102-2":881,"SEF-V3-102-3":881,"SEF-V3-103-4":556,"SEF-V3-103-3":556,"SEF-V3-104-4":555,"SEF-V3-105-3":555,"SEF-V3-106-1":556,"SEF-V3-106-2":556,"SEF-V3-107-1":555,"SEF-V3-107-2":555,"SEF-V3-108-1":555,"SEF-V4-001-1":678,"SEF-V4-002-1":673,"SEF-V4-003-3":678,"SEF-V4-004-1":673,"SEF-V4-005-2":674,"SEF-V4-006-2":674,"SEF-V4-007-1":677,"SEF-V4-007-2":677,"SEF-V4-008-1":677,"SEF-V4-009-1":279,"SEF-V4-010-1":280,"SEF-V4-011-1":279,"SEF-V4-012-1":280,"SEF-V4-013-3":678,"SEF-V4-014-1":673,"SEF-V4-015-3":678,"SEF-V4-016-2":673,"SEF-V4-017-2":674,"SEF-V4-018-1":674,"SEF-V4-019-1":677,"SEF-V4-020-1":677,"SEF-V4-020-3":677,"SEF-V4-021-1":279,"SEF-V4-022-3":280,"SEF-V4-023-3":279,"SEF-V4-024-2":280,"SEF-V4-025-2":114,"SEF-V4-025-1":114,"SEF-V4-026-4":118,"SEF-V4-026-3":114,"SEF-V4-027-1":120,"SEF-V4-028-1":113,"SEF-V4-029-1":114,"SEF-V4-029-2":114,"SEF-V4-030-1":118,"SEF-V4-031-1":120,"SEF-V4-031-4":120,"SEF-V4-032-2":113,"SEF-V4-033-4":114,"SEF-V4-033-2":114,"SEF-V4-034-4":118,"SEF-V4-034-1":114,"SEF-V4-035-1":120,"SEF-V4-036-1":113,"SEF-V4-037-1":114,"SEF-V4-037-2":114,"SEF-V4-038-4":118,"SEF-V4-038-1":114,"SEF-V4-039-3":120,"SEF-V4-040-1":113,"SEF-V4-041-1":5,"SEF-V4-041-2":5,"SEF-V4-042-1":6,"SEF-V4-042-4":5,"SEF-V4-043-1":8,"SEF-V4-044-1":3,"SEF-V4-045-1":24,"SEF-V4-046-3":26,"SEF-V4-046-1":26,"SEF-V4-047-1":25,"SEF-V4-048-1":145,"SEF-V4-048-2":145,"SEF-V4-049-2":145,"SEF-V4-049-1":145,"SEF-V4-050-2":145,"SEF-V4-050-1":145,"SEF-V4-051-3":145,"SEF-V4-052-1":50,"SEF-V4-052-2":50,"SEF-V4-053-4":55,"SEF-V4-053-3":57,"SEF-V4-054-2":53,"SEF-V4-055-3":54,"SEF-V4-055-1":57,"SEF-V4-056-2":56,"SEF-V4-056-1":57,"SEF-V4-057-2":146,"SEF-V4-057-4":146,"SEF-V4-058-3":146,"SEF-V4-059-2":51,"SEF-V4-059-1":51,"SEF-V4-060-4":51,"SEF-V4-061-2":153,"SEF-V4-062-4":153,"SEF-V4-062-1":153,"SEF-V4-063-1":57,"SEF-V4-064-2":57,"SEF-V4-064-1":57,"SEF-V4-065-1":154,"SEF-V4-065-2":154,"SEF-V4-066-1":154,"SEF-V4-067-4":58,"SEF-V4-067-1":58,"SEF-V4-068-2":58,"SEF-V4-068-3":58,"SEF-V4-069-1":153,"SEF-V4-070-2":148,"SEF-V4-071-2":148,"SEF-V4-072-3":148,"SEF-V4-073-1":462,"SEF-V4-074-3":456,"SEF-V4-075-2":481,"SEF-V4-076-3":783,"SEF-V4-077-1":779,"SEF-V4-078-1":780,"SEF-V4-079-3":462,"SEF-V4-080-4":456,"SEF-V4-080-2":456,"SEF-V4-081-3":481,"SEF-V4-082-1":783,"SEF-V4-083-1":781,"SEF-V4-084-1":779,"SEF-V4-085-3":472,"SEF-V4-086-2":456,"SEF-V4-086-1":456,"SEF-V4-087-1":481,"SEF-V4-088-1":786,"SEF-V4-089-1":784,"SEF-V4-090-1":785,"SEF-V4-091-3":472,"SEF-V4-092-1":456,"SEF-V4-092-2":456,"SEF-V4-093-1":481,"SEF-V4-094-1":786,"SEF-V4-095-2":785,"SEF-V4-096-1":784,"SEF-V4-097-1":890,"SEF-V4-098-1":895,"SEF-V4-099-2":890,"SEF-V4-099-1":889,"SEF-V4-100-2":887,"SEF-V4-100-3":887,"SEF-V4-101-2":633,"SEF-V4-102-1":635,"SEF-V4-103-1":890,"SEF-V4-104-1":895,"SEF-V4-105-2":889,"SEF-V4-105-1":890,"SEF-V4-106-1":887,"SEF-V4-106-2":887,"SEF-V4-107-3":633,"SEF-V4-108-1":635,"SEF-V44-001":748,"SEF-V44-002":856,"SEF-V44-003":647,"SEF-V44-004":648,"SEF-V44-005":541,"SEF-V44-006":541,"SEF-V44-007":546,"SEF-V44-008":545,"SEF-V44-009":306,"SEF-V44-010":306,"SEF-V44-011":319,"SEF-V44-012":319,"SEF-V44-013":397,"SEF-V44-014":561,"SEF-V44-015":372,"SEF-V44-016":355,"SEF-V44-017":787,"SEF-V44-018":787,"SEF-V44-019":664,"SEF-V44-020":799,"SEF-V44-021":438,"SEF-V44-022":483,"SEF-V44-023":482,"SEF-V44-024":499,"SEF-V44-025":499,"SEF-V44-026":376,"SEF-V44-027":357,"SEF-V44-028":379,"SEF-V44-029":359,"SEF-V44-030":381,"SEF-V44-031":358,"SEF-V44-032":161,"SEF-V44-033":158,"SEF-V44-034":62,"SEF-V44-035":155,"SEF-V44-036":42,"SEF-V44-037":42,"SEF-V44-038":42,"SEF-V44-039":42,"SEF-V44-040":41,"SEF-V44-041":402,"SEF-V44-042":404,"SEF-V44-043":240,"SEF-V44-044":240,"SEF-V44-045":249,"SEF-V44-046":872,"SEF-V44-047":872,"SEF-V44-048":555,"SEF-V44-049":555,"SEF-V44-050":673,"SEF-V44-051":673,"SEF-V44-052":676,"SEF-V44-053":676,"SEF-V44-054":673,"SEF-V44-055":117,"SEF-V44-056":117,"SEF-V44-057":4,"SEF-V44-058":56,"SEF-V44-059":152,"SEF-V44-060":147,"SEF-V44-061":56,"SEF-V44-062":469,"SEF-V44-063":477,"SEF-V44-064":464,"SEF-V44-065":463,"SEF-V44-066":473,"SEF-V44-067":891,"SEF-V44-068":891,"SEF-V45-001":856,"SEF-V45-002":855,"SEF-V45-003":856,"SEF-V45-004":856,"SEF-V45-005":588,"SEF-V45-006":589,"SEF-V45-007":860,"SEF-V45-008":859,"SEF-V45-009":585,"SEF-V45-010":585,"SEF-V45-011":610,"SEF-V45-012":609,"SEF-V45-013":505,"SEF-V45-014":505,"SEF-V45-015":501,"SEF-V45-016":441,"SEF-V45-017":535,"SEF-V45-018":537,"SEF-V45-019":260,"SEF-V45-020":770,"SEF-V45-021":772,"SEF-V45-022":436,"SEF-V45-023":88,"SEF-V45-024":85,"SEF-V45-025":86,"SEF-V45-026":86,"SEF-V45-027":80,"SEF-V45-028":80,"SEF-V45-029":84,"SEF-V45-030":97,"SEF-V45-031":324,"SEF-V45-032":325,"SEF-V45-033":331,"SEF-V45-034":331,"SEF-V45-035":327,"SEF-V45-036":330,"SEF-V45-037":337,"SEF-V45-038":339,"SEF-V45-039":344,"SEF-V45-040":343,"SEF-V45-041":160,"SEF-V45-042":159,"SEF-V45-043":64,"SEF-V45-044":64,"SEF-V45-045":69,"SEF-V45-046":69,"SEF-V45-047":67,"SEF-V45-048":67,"SEF-V45-049":59,"SEF-V45-050":623,"SEF-V45-051":627,"SEF-V45-052":619,"SEF-V45-053":618,"SEF-V45-054":625,"SEF-V45-055":627,"SEF-V45-056":321,"SEF-V45-057":320,"SEF-V45-058":318,"SEF-V49-001":648,"SEF-V49-002":748,"SEF-V49-003":884,"SEF-V49-004":534,"SEF-V49-005":434,"SEF-V49-006":534,"SEF-V49-007":434,"SEF-V49-008":545,"SEF-V49-009":533,"SEF-V49-010":278,"SEF-V49-011":269,"SEF-V49-012":292,"SEF-V49-013":250,"SEF-V49-014":323,"SEF-V49-015":368,"SEF-V49-016":401,"SEF-V49-017":356,"SEF-V49-018":778,"SEF-V49-019":670,"SEF-V49-020":790,"SEF-V49-021":787,"SEF-V49-022":484,"SEF-V49-023":483,"SEF-V49-024":483,"SEF-V49-025":484,"SEF-V49-026":513,"SEF-V49-027":472,"SEF-V49-028":536,"SEF-V49-029":74,"SEF-V49-030":137,"SEF-V49-031":43,"SEF-V49-032":114,"SEF-V49-033":541,"SEF-V49-034":541,"SEF-V49-035":546,"SEF-V49-036":816,"SEF-V49-037":814,"SEF-V49-038":499,"SEF-V49-039":513,"SEF-V49-040":459,"SEF-V49-041":482,"SEF-V49-042":787,"SEF-V410-001":800,"SEF-V410-002":800,"SEF-V410-003":792,"SEF-V410-004":792,"SEF-V410-005":670,"SEF-V410-006":789,"SEF-V410-007":789,"SEF-V410-008":656,"SEF-V410-009":815,"SEF-V410-010":437,"SEF-V410-011":438,"SEF-V410-012":435,"SEF-V410-013":439,"SEF-V410-014":437,"SEF-V410-015":435,"SEF-V410-016":515,"SEF-V410-017":515,"SEF-V410-018":251,"SEF-V410-019":252,"SEF-V410-020":254,"SEF-V410-021":511,"SEF-V410-022":250,"SEF-V410-023":288,"SEF-V410-024":288,"SEF-V410-025":402,"SEF-V410-026":410,"SEF-V410-027":424,"SEF-V410-028":403,"SEF-V410-029":403,"SEF-V411-001":689,"SEF-V411-002":684,"SEF-V411-003":808,"SEF-V411-004":808,"SEF-V411-005":808,"SEF-V411-006":803,"SEF-V411-007":503,"SEF-V411-008":511,"SEF-V411-009":482,"SEF-V411-010":483,"SEF-V411-011":451,"SEF-V411-012":404,"SEF-V411-013":406,"SEF-V411-014":119,"SEF-V411-015":7,"SEF-V411-016":684,"SEF-V411-017":684,"SEF-V411-018":671,"SEF-V411-019":484,"SEF-V411-020":483,"SEF-V411-021":484,"SEF-V412-001":665,"SEF-V412-002":822,"SEF-V412-003":669,"SEF-V412-004":691,"SEF-V412-005":257,"SEF-V412-006":258,"SEF-V412-007":502,"SEF-V412-008":502,"SEF-V412-009":452,"SEF-V412-010":440,"SEF-V412-011":253,"SEF-V412-012":457,"SEF-V412-013":255,"SEF-V412-014":547,"SEF-V412-015":547,"SEF-V412-016":401,"SEF-V412-017":402,"SEF-V412-018":409,"SEF-V412-019":407,"SEF-V413-001":522,"SEF-V413-002":264,"SEF-V413-003":502,"SEF-V413-004":451,"SEF-V413-005":453,"SEF-V413-006":513,"SEF-V413-007":687,"SEF-V413-008":689,"SEF-V413-009":112,"SEF-V413-010":416,"SEF-V413-011":417,"SEF-V413-012":236,"SEF-V413-013":826,"SEF-V416-001":748,"SEF-V416-002":817,"SEF-V416-003":789,"SEF-V416-004":263,"SEF-V416-005":284,"SEF-V416-006":283,"SEF-V416-007":735,"SEF-V416-008":386,"SEF-V416-009":387,"SEF-V416-010":378,"SEF-V416-011":378,"SEF-V416-012":570,"SEF-V416-013":558,"SEF-V417-001":684,"SEF-V417-002":684,"SEF-V417-003":687,"SEF-V417-004":691,"SEF-V417-005":825,"SEF-V417-006":259,"SEF-V417-007":264,"SEF-V417-008":303,"SEF-V417-009":527,"SEF-V417-010":408,"SEF-V417-011":407,"SEF-V418-001":258,"SEF-V418-002":453,"SEF-V418-003":494,"SEF-V418-004":164,"SEF-V418-005":402,"SEF-V418-006":283,"SEF-V418-007":117,"SEF-V418-008":256,"SEF-V418-009":525,"SEF-V419-001":632,"SEF-V419-002":813,"SEF-V419-003":545,"SEF-V419-004":519,"SEF-V419-005":450,"SEF-V419-006":497,"SEF-V419-007":213,"SEF-V419-008":136,"SEF-V419-009":135,"SEF-V420-001":691,"SEF-V420-002":684,"SEF-V420-003":828,"SEF-V420-004":691,"SEF-V420-005":819,"SEF-V420-006":522,"SEF-V420-007":512,"SEF-V420-008":512,"SEF-V420-009":416,"SEF-V420-010":406,"SEF-V420-011":196,"SEF-V420-012":41,"SEF-V420-013":141,"SEF-V420-014":141,"SEF-V421-001":671,"SEF-V421-002":667,"SEF-V421-003":271,"SEF-V421-004":270,"SEF-V421-005":273,"SEF-V421-006":236,"SEF-V421-007":249,"SEF-V421-008":210,"SEF-V421-009":33,"SEF-V421-010":23,"SEF-V421-011":284,"SEF-V421-012":283,"SEF-V422-001":632,"SEF-V422-002":641,"SEF-V422-003":245,"SEF-V422-004":2,"SEF-V422-005":135,"SEF-V422-006":224,"SEF-V422-007":538,"SEF-V423-001":675,"SEF-V423-002":282,"SEF-V423-003":281,"SEF-V423-004":407,"SEF-V423-005":200,"SEF-V423-006":539,"SEF-V424-001":813,"SEF-V424-002":688,"SEF-V424-003":692,"SEF-V424-004":821,"SEF-V424-005":407,"SEF-V424-006":200,"SEF-V424-007":433,"SEF-V425-001":262,"SEF-V425-002":512,"SEF-V425-003":500,"SEF-V425-004":684,"SEF-V425-005":688,"SEF-V425-006":405,"SEF-V425-007":403,"SEF-V425-008":228,"SEF-V426-001":434,"SEF-V426-002":534,"SEF-V426-003":551,"SEF-V426-004":556,"SEF-V426-005":37,"SEF-V426-006":549,"SEF-C-001":368,"SEF-C-002":391,"SEF-C-003":374,"SEF-C-004":373,"SEF-C-005":584,"SEF-C-006":278,"SEF-C-007":250,"SEF-C-008":269,"SEF-C-009":73,"SEF-C-010":35,"SEF-C-011":62,"SEF-C-012":563,"SEF-C2-001":86,"SEF-C2-002":80,"SEF-C2-003":97,"SEF-C2-004":340,"SEF-C2-005":342,"SEF-C2-006":331,"SEF-C2-007":159,"SEF-C2-008":59,"SEF-C2-009":620,"SEF-C2-010":620,"SEF-C2-011":895,"SEF-C2-012":462,"SEF-V470-001":248,"SEF-V470-002":235,"SEF-V470-003":234,"SEF-V470-004":237,"SEF-V470-005":239,"SEF-V470-006":249,"SEF-V470-007":195,"SEF-V470-008":190,"SEF-V470-009":187,"SEF-V470-010":186,"SEF-V470-011":188,"SEF-V471-001":764,"SEF-V471-002":759,"SEF-V471-003":760,"SEF-V471-004":762,"SEF-V471-005":761,"SEF-V471-006":750,"SEF-V472-001":428,"SEF-V472-002":431,"SEF-V472-003":429,"SEF-V472-004":433,"SEF-V472-005":763,"SEF-V472-006":652,"SEF-V473-001":105,"SEF-V473-002":106,"SEF-V473-003":108,"SEF-V473-004":107,"SEF-V473-005":212,"SEF-V473-006":213,"SEF-V473-007":214,"SEF-V473-008":215,"SEF-V473-009":217,"SEF-V473-010":218,"SEF-V474-001":877,"SEF-V474-002":877,"SEF-V474-003":877,"SEF-V474-004":628,"SEF-V474-005":629,"SEF-V474-006":630,"SEF-V474-007":631,"SEF-V474-008":630,"SEF-V474-009":631,"SEF-V474-010":629,"SEF-V475-001":587,"SEF-V475-002":587,"SEF-V475-003":607,"SEF-V475-004":607,"SEF-V475-005":608,"SEF-V475-006":862,"SEF-V475-007":863,"SEF-V475-008":605,"SEF-V475-009":599,"SEF-V475-010":596,"SEF-V476-001":173,"SEF-V476-002":178,"SEF-V476-003":174,"SEF-V476-004":174,"SEF-V476-005":179,"SEF-V476-006":175,"SEF-V476-007":177,"SEF-V476-008":176,"SEF-V476-009":174,"SEF-V476-010":175,"SEF-V476-011":177,"SEF-V476-012":194,"SEF-V476-013":192,"SEF-V476-014":193,"SEF-V476-015":191,"SEF-V477-001":132,"SEF-V477-002":129,"SEF-V477-003":133,"SEF-V477-004":130,"SEF-V477-005":20,"SEF-V477-006":22,"SEF-V477-007":21,"SEF-V477-008":22,"SEF-V477-009":29,"SEF-V477-010":29,"SEF-V477-011":32,"SEF-V477-012":31,"SEF-V477-013":32,"SEF-V477-014":31,"SEF-V478-001":14,"SEF-V478-002":16,"SEF-V478-003":17,"SEF-V478-004":19,"SEF-V478-005":15,"SEF-V478-006":16,"SEF-V478-007":17,"SEF-V478-008":17,"SEF-V478-009":127,"SEF-V478-010":127,"SEF-V478-011":128,"SEF-V478-012":131,"SEF-V478-013":131,"SEF-V479-001":77,"SEF-V479-002":77,"SEF-V479-003":79,"SEF-V479-004":78,"SEF-V479-005":94,"SEF-V479-006":94,"SEF-V479-007":77,"SEF-V479-008":77,"SEF-V479-009":78,"SEF-V479-010":91,"SEF-V479-011":89,"SEF-V479-012":90,"SEF-V479-013":91,"SEF-V479-014":83,"SEF-V479-015":82,"SEF-V479-016":75,"SEF-V480-001":659,"SEF-V480-002":661,"SEF-V480-003":660,"SEF-V480-004":658,"SEF-V480-005":662,"SEF-V480-006":770,"SEF-V480-007":770,"SEF-V480-008":774,"SEF-V480-009":772,"SEF-V480-010":771,"SEF-V480-011":773,"SEF-V480-012":775,"SEF-V480-013":770,"SEF-V480-014":772,"SEF-V480-015":775,"SEF-V481-001":704,"SEF-V481-002":704,"SEF-V481-003":705,"SEF-V481-004":705,"SEF-V481-005":703,"SEF-V481-006":703,"SEF-V481-007":708,"SEF-V481-008":708,"SEF-V481-009":708,"SEF-V481-010":709,"SEF-V481-011":709,"SEF-V481-012":710,"SEF-V481-013":701,"SEF-V481-014":706,"SEF-V481-015":707,"SEF-V481-016":702,"SEF-V482-001":353,"SEF-V482-002":393,"SEF-V482-003":365,"SEF-V482-004":396,"SEF-V482-005":363,"SEF-V482-006":362,"SEF-V482-007":364,"SEF-V482-008":394,"SEF-V482-009":394,"SEF-V482-010":395,"SEF-V483-001":315,"SEF-V483-002":313,"SEF-V483-003":314,"SEF-V483-004":316,"SEF-V483-005":309,"SEF-V483-006":310,"SEF-V483-007":311,"SEF-V483-008":308,"SEF-V483-009":308,"SEF-V483-010":317,"SEF-V483-011":312,"SEF-V483-012":312,"SEF-V483-013":311,"SEF-V483-014":308,"SEF-V483-015":312,"SEF-V483-016":308,"SEF-V484-001":897,"SEF-V484-002":898,"SEF-V484-003":897,"SEF-V484-004":898,"SEF-V484-005":892,"SEF-V484-006":894,"SEF-V484-007":893,"SEF-V484-008":892,"SEF-V484-009":894,"SEF-V484-010":893,"SEF-V484-011":637,"SEF-V484-012":637,"SEF-V484-013":639,"SEF-V484-014":639,"SEF-V485-001":428,"SEF-V485-002":431,"SEF-V485-003":425,"SEF-V485-004":425,"SEF-V485-005":425,"SEF-V485-006":425,"SEF-V485-007":427,"SEF-V485-008":430,"SEF-V485-009":426,"SEF-V485-010":432,"SEF-V485-011":429,"SEF-V486-001":830,"SEF-V486-002":831,"SEF-V486-003":835,"SEF-V486-004":833,"SEF-V486-005":834,"SEF-V486-006":832,"SEF-V486-007":680,"SEF-V486-008":683,"SEF-V486-009":681,"SEF-V486-010":682,"SEF-V486-011":98,"SEF-V486-012":111,"SEF-V486-013":101,"SEF-V486-014":124,"SEF-V486-015":100,"SEF-V486-016":103,"SEF-V486-017":348,"SEF-V486-018":349,"SEF-V486-019":341,"SEF-V486-020":339,"SEF-V486-021":340,"SEF-V486-022":343,"SEF-V486-023":604,"SEF-V486-024":601,"SEF-V486-025":602,"SEF-V486-026":448,"SEF-V486-027":445,"SEF-V486-028":447,"SEF-V486-029":261,"SEF-V486-030":446,"SEF-V487-001":102,"SEF-V487-002":99,"SEF-V487-003":603,"SEF-V487-004":591,"SEF-V487-005":606,"SEF-V487-006":444,"SEF-V487-007":442,"SEF-L01-A-01":295,"SEF-L01-A-02":295,"SEF-L01-A-03":298,"SEF-L01-A-04":296,"SEF-L01-A-05":679,"SEF-L01-A-06":804,"SEF-L01-B-01":301,"SEF-L01-B-02":302,"SEF-L01-B-03":696,"SEF-L01-B-04":805,"SEF-L01-B-05":690,"SEF-L01-B-06":806,"SEF-L01-C-01":338,"SEF-L01-C-02":325,"SEF-L01-C-03":331,"SEF-L01-C-04":337,"SEF-L01-D-01":330,"SEF-L01-D-02":331,"SEF-L01-D-03":331,"SEF-L01-D-04":332,"SEF-L01-E-01":641,"SEF-L01-E-02":641,"SEF-L01-E-03":632,"SEF-L01-E-04":632,"SEF-L01-F-01":897,"SEF-L01-F-02":899,"SEF-L01-F-03":634,"SEF-L01-F-04":636,"SEF-L01-F-05":633,"SEF-L01-F-06":638,"SEF-L02-E-03":294,"SEF-L02-E-06":528,"SEF-L02-E-08":297,"SEF-L02-E-09":877,"SEF-L02-E-10":877,"SEF-L02-E-15":686,"SEF-L02-E-16":874,"SEF-L02-E-17":878,"SEF-L02-E-18":876,"SEF-L02-E-19":875,"SEF-L04-028":44,"SEF-L05-014":414,"SEF-L05-024":517,"SEF-L06-007":228,"SEF-L06-029":869,"SEF-L07-002":568,"SEF-L08-002":717,"SEF-L09-029":204,"SEF-L10-015":153,"SEF-L10-018":183,"SEF-L10-021":47,"SEF-L03-005":856,"SEF-L03-021":505,"SEF-L03-024":501,"SEF-L04-029":18,"SEF-L05-022":534,"SEF-L06-004":434,"SEF-L06-017":291,"SEF-L06-021":306,"SEF-L07-008":807,"SEF-L07-015":479,"SEF-L08-027":34,"SEF-L08-020":140,"SEF-L09-023":554,"SEF-L09-028":677,"SEF-L10-005":116,"SEF-L10-013":109,"SEF-L10-030":462,"SEF-L03-028":441,"SEF-L04-003":518,"SEF-L04-004":449,"SEF-L05-013":748,"SEF-L10-016":150,"SEF-L06-018":293,"SEF-L06-026":250,"SEF-L06-027":401,"SEF-L07-013":672,"SEF-L07-028":737,"SEF-L08-021":37,"SEF-L08-023":142,"SEF-L09-003":433,"SEF-L09-015":407,"SEF-L09-018":865,"SEF-L09-019":640,"SEF-L10-020":50,"SEF-L08-026":33,"SEF-L13-001":887,"SEF-L13-002":786,"SEF-L13-003":496,"SEF-L13-004":454,"SEF-L13-005":304,"SEF-L13-006":500,"SEF-L13-007":238,"SEF-L13-008":247,"SEF-L13-009":223,"SEF-L13-010":425,"SEF-L13-011":164,"SEF-L13-012":46,"SEF-L13-013":155,"SEF-L13-014":868,"SEF-L13-015":617,"SEF-L13-016":363,"SEF-L13-017":594,"SEF-L13-018":578,"SEF-L13-019":364,"SEF-L13-020":767,"SEF-L14-001":76,"SEF-L14-002":81,"SEF-L14-003":92,"SEF-L14-004":93,"SEF-L14-006":786,"SEF-L14-007":475,"SEF-L14-013":600,"SEF-L14-015":242,"SEF-L14-016":244,"SEF-L15-001":485,"SEF-L15-002":492,"SEF-L15-003":490,"SEF-L15-004":529,"SEF-L15-005":265,"SEF-L15-008":135,"SEF-L15-009":305,"SEF-L16-001":520,"SEF-L16-002":523,"SEF-L16-003":491,"SEF-L16-004":488,"SEF-L16-005":521,"SEF-L16-006":227,"SEF-L16-007":232,"SEF-L16-008":1,"SEF-L16-009":203,"SEF-L17-001":796,"SEF-L17-002":797,"SEF-L17-003":798,"SEF-L17-004":796,"SEF-L17-005":794,"SEF-L17-006":802,"SEF-L17-007":801,"SEF-L17-008":663,"SEF-L17-009":507,"SEF-L17-010":524,"SEF-L17-011":327,"SEF-L17-012":795,"SEF-L18-001":867,"SEF-L18-002":867,"SEF-L18-003":870,"SEF-L18-004":901,"SEF-L18-005":901,"SEF-L18-006":384,"SEF-L18-007":386,"SEF-L18-008":383,"SEF-L19-001":420,"SEF-L19-002":420,"SEF-L19-003":207,"SEF-L19-004":205,"SEF-L19-005":208,"SEF-L19-006":209,"SEF-L19-007":347,"SEF-L19-008":232,"SEF-L20-001":827,"SEF-L20-002":592,"SEF-L20-003":858,"SEF-L20-004":171,"SEF-L20-005":615,"SEF-L20-006":48,"SEF-L21-001":496,"SEF-L21-002":495,"SEF-L21-003":468,"SEF-L21-004":339,"SEF-L21-005":198,"SEF-L21-006":199,"SEF-L21-007":649,"SEF-L22-001":419,"SEF-L22-002":418,"SEF-L22-003":244,"SEF-L22-004":228,"SEF-L22-005":231,"SEF-L22-006":230,"SEF-L22-007":823,"SEF-L23-001":900,"SEF-L23-002":455,"SEF-L23-003":352,"SEF-L23-004":351,"SEF-L23-005":613,"SEF-L23-006":847,"SEF-L24-001":535,"SEF-L24-002":243,"SEF-L24-003":595,"SEF-L24-004":46,"SEF-L24-005":410,"SEF-L24-006":758,"SEF-L25-001":725,"SEF-L25-002":727,"SEF-L25-003":722,"SEF-L25-004":726,"SEF-L25-005":728,"SEF-L25-006":723,"SEF-L25-007":718,"SEF-L25-008":719,"SEF-L26-001":48,"SEF-L26-002":45,"SEF-L26-003":104,"SEF-L26-004":223,"SEF-L26-005":228,"SEF-L26-006":231,"SEF-L27-001":74,"SEF-L27-002":62,"SEF-L27-003":747,"SEF-L27-004":612,"SEF-L27-005":824,"SEF-L27-006":329,"SEF-L28-001":742,"SEF-L28-002":754,"SEF-L28-003":403,"SEF-L28-004":598,"SEF-L28-005":873,"SEF-L28-006":615,"SEF-L28-007":432,"SEF-L29-001":165,"SEF-L29-002":758,"SEF-L29-003":820,"SEF-L29-004":818,"SEF-L29-005":864,"SEF-L29-006":151,"SEF-L30-001":856,"SEF-L30-002":110,"SEF-L30-003":30,"SEF-L30-004":247,"SEF-L30-005":226,"SEF-L31-001":559,"SEF-L31-002":813,"SEF-L31-003":209,"SEF-L31-004":611,"SEF-L31-005":593,"SEF-L32-001":750,"SEF-L32-002":759,"SEF-L32-003":149,"SEF-L32-004":740,"SEF-L32-005":622,"SEF-L33-001":204,"SEF-L33-002":405,"SEF-L33-003":741,"SEF-L33-004":197,"SEF-L33-005":648,"SEF-L34-001":526,"SEF-L34-002":487,"SEF-L34-003":244,"SEF-L34-004":48,"SEF-L34-005":424,"SEF-L35-001":901,"SEF-L35-002":181,"SEF-L35-003":100,"SEF-L35-004":441,"SEF-L35-005":403,"SEF-L36-001":756,"SEF-L36-002":757,"SEF-L36-003":216,"SEF-L36-004":422,"SEF-L36-005":166,"SEF-L37-001":421,"SEF-L37-002":241,"SEF-L37-003":207,"SEF-L37-004":739,"SEF-L37-005":389,"SEF-L38-001":846,"SEF-L38-002":577,"SEF-L38-003":52,"SEF-L38-004":9,"SEF-L38-005":11,"SEF-L39-001":840,"SEF-L39-002":573,"SEF-L39-003":553,"SEF-L39-004":611,"SEF-L39-005":211,"SEF-L40-001":848,"SEF-L40-002":576,"SEF-L40-003":551,"SEF-L40-004":615,"SEF-L40-005":206,"SEF-L41-001":845,"SEF-L41-002":849,"SEF-L41-003":550,"SEF-L41-004":842,"SEF-L41-005":621,"SEF-L42-001":239,"SEF-L42-002":246,"SEF-L42-003":395,"SEF-L42-004":150,"SEF-L42-005":621,"SEF-L43-001":244,"SEF-L43-002":207,"SEF-L43-003":616,"SEF-L43-004":595,"SEF-L43-005":845,"SEF-L44-001":850,"SEF-L44-002":615,"SEF-L44-003":243,"SEF-L44-004":597,"SEF-L44-005":594,"SEF-L45-001":149,"SEF-Q26-M1-001":883,"SEF-Q26-M1-002":886,"SEF-Q26-M1-003":884,"SEF-Q26-M1-004":882,"SEF-Q26-M1-005":748,"SEF-Q26-M1-006":742,"SEF-Q26-M1-007":644,"SEF-Q26-M1-008":434,"SEF-Q26-M1-009":534,"SEF-Q26-M1-010":543,"SEF-Q26-M1-011":547,"SEF-Q26-M1-012":291,"SEF-Q26-M1-013":269,"SEF-Q26-M1-014":289,"SEF-Q26-M1-015":269,"SEF-Q26-M1-016":250,"SEF-Q26-M2-001":326,"SEF-Q26-M2-002":333,"SEF-Q26-M2-003":328,"SEF-Q26-M2-004":97,"SEF-Q26-M2-005":353,"SEF-Q26-M2-006":902,"SEF-Q26-M2-007":557,"SEF-Q26-M2-008":844,"SEF-Q26-M2-009":841,"SEF-Q26-M2-010":577,"SEF-Q26-M2-011":577,"SEF-Q26-M2-012":843,"SEF-Q26-M2-013":843,"SEF-Q26-M2-014":871,"SEF-Q26-M2-015":612,"SEF-Q26-M2-016":397,"SEF-Q26-M2-017":740,"SEF-Q26-M2-018":385,"SEF-Q26-M2-019":738,"SEF-Q26-M2-020":571,"SEF-Q26-M2-021":716,"SEF-Q26-M2-022":560,"SEF-Q26-M2-023":76,"SEF-Q26-M3-001":807,"SEF-Q26-M3-002":788,"SEF-Q26-M3-003":822,"SEF-Q26-M3-005":507,"SEF-Q26-M3-006":508,"SEF-Q26-M3-007":454,"SEF-Q26-M4-001":11,"SEF-Q26-M4-002":10,"SEF-Q26-M4-003":181,"SEF-Q26-M4-004":182,"SEF-Q26-M4-005":74,"SEF-Q26-M4-006":72,"SEF-Q26-M5-001":66,"SEF-Q26-M5-002":156,"SEF-Q26-M5-003":203,"SEF-Q26-M5-004":414,"SEF-Q26-M5-005":881,"SEF-Q26-M5-006":881,"SEF-Q26-M5-007":552,"SEF-Q26-M5-008":27,"SEF-Q26-M5-009":28,"SEF-Q26-M5-010":752,"SEF-Q26-M6-001":436,"SEF-Q26-M6-002":517,"SEF-Q26-M6-003":508,"SEF-Q26-M6-005":496,"SEF-Q26-M6-006":496,"SEF-Q26-M6-007":895,"SEF-Q26-M6-008":890,"SEF-Q26-M6-009":321,"SEF-Q26-M6-010":321,"SEF-Q26-M6-011":852,"SEF-Q26-M6-012":853,"V1-M1-001":791,"V1-M1-002":489,"V1-M1-003":751,"V1-M1-004":650,"V1-M2-001":614,"V1-M2-002":851,"V1-M3-001":724,"V1-M3-002":122,"V1-M3-003":13,"V1-M3-004":12,"V1-M3-005":413,"V1-M3-006":412,"V1-M3-007":415,"V1-M4-001":333,"V1-M4-002":334,"V1-M4-003":423,"V1-M4-004":221,"V1-M4-005":220,"V1-M4-006":144,"V1-M4-007":143,"V1-M4-008":49,"V1-M5-001":467,"V1-M5-002":474,"V1-M5-003":857,"V1-M5-004":861,"V1-M5-005":443,"V1-M5-006":493,"V1-M6-001":694,"V1-M6-002":540,"V1-M6-003":877,"V1-M6-004":875,"V1-M6-005":879,"V1-M6-006":630,"V2-M1-001":748,"V2-M1-002":839,"V2-M1-003":839,"V2-M1-004":748,"V2-M1-005":748,"V2-M1-006":699,"V2-M1-007":697,"V2-M1-008":748,"V2-M1-009":700,"V2-M1-010":645,"V2-M1-011":748,"V2-M1-012":748,"V2-M1-013":742,"V2-M1-014":644,"V2-M1-015":882,"V2-M1-016":632,"V2-M1-017":632,"V2-M1-018":641,"V2-M1-019":534,"V2-M1-020":533,"V2-M1-021":534,"V2-M1-022":434,"V2-M1-023":545,"V2-M1-024":434,"V2-M1-025":533,"V2-M1-026":541,"V2-M1-027":541,"V2-M1-028":546,"V2-M1-029":533,"V2-M1-030":543,"V2-M1-031":543,"V2-M1-032":434,"V2-M1-033":250,"V2-M1-034":293,"V2-M1-035":285,"V2-M1-036":293,"V2-M1-037":269,"V2-M1-038":290,"V2-M1-039":277,"V2-M1-040":288,"V2-M1-041":288,"V2-M1-042":306,"V2-M1-043":288,"V2-M1-044":290,"V2-M1-045":319,"V2-M1-046":274,"V2-M2-001":583,"V2-M2-002":567,"V2-M2-003":584,"V2-M2-004":564,"V2-M2-005":566,"V2-M2-006":557,"V2-M2-007":845,"V2-M2-008":846,"V2-M2-009":844,"V2-M2-010":847,"V2-M2-011":574,"V2-M2-012":572,"V2-M2-013":851,"V2-M2-015":843,"V2-M2-016":842,"V2-M2-017":373,"V2-M2-018":356,"V2-M2-019":389,"V2-M2-020":389,"V2-M2-021":377,"V2-M2-022":375,"V2-M2-023":569,"V2-M2-024":568,"V2-M2-025":385,"V2-M2-026":387,"V2-M2-027":734,"V2-M2-028":733,"V2-M2-029":401,"V2-M2-030":372,"V2-M2-031":401,"V2-M2-032":353,"V2-M2-033":396,"V2-M2-034":394,"V2-M2-035":718,"V2-M2-036":739,"V2-M2-037":722,"V2-M2-038":725,"V2-M2-039":723,"V2-M2-040":728,"V2-M2-041":614,"V2-M2-042":612,"V2-M3-001":685,"V2-M3-002":688,"V2-M3-003":769,"V2-M3-004":788,"V2-M3-005":689,"V2-M3-006":684,"V2-M3-007":822,"V2-M3-008":828,"V2-M3-011":807,"V2-M3-012":790,"V2-M3-013":755,"V2-M3-014":766,"V2-M3-015":652,"V2-M3-016":651,"V2-M3-017":759,"V2-M3-018":760,"V2-M3-019":485,"V2-M3-020":488,"V2-M3-021":520,"V2-M3-022":526,"V2-M3-023":486,"V2-M3-024":489,"V2-M3-025":272,"V2-M3-026":273,"V2-M3-027":266,"V2-M3-028":265,"V2-M3-029":264,"V2-M3-030":263,"V2-M3-031":438,"V2-M3-032":440,"V2-M3-033":284,"V2-M3-034":283,"V2-M3-035":678,"V2-M3-036":674,"V2-M3-037":675,"V2-M3-038":673,"V2-M3-039":682,"V2-M3-040":683,"V2-M3-041":681,"V2-M3-042":683,"V2-M4-001":184,"V2-M4-002":185,"V2-M4-003":181,"V2-M4-004":185,"V2-M4-005":180,"V2-M4-006":185,"V2-M4-007":167,"V2-M4-008":146,"V2-M4-009":186,"V2-M4-010":190,"V2-M4-011":63,"V2-M4-012":74,"V2-M4-013":155,"V2-M4-014":163,"V2-M4-015":155,"V2-M4-016":74,"V2-M4-017":68,"V2-M4-018":74,"V2-M4-019":60,"V2-M4-020":57,"V2-M4-021":137,"V2-M4-022":136,"V2-M4-023":140,"V2-M4-024":139,"V2-M4-025":139,"V2-M4-026":142,"V2-M4-027":36,"V2-M4-028":41,"V2-M4-029":176,"V2-M4-030":174,"V2-M4-031":177,"V2-M4-032":175,"V2-M4-033":99,"V2-M4-034":102,"V2-M4-035":125,"V2-M4-036":124,"V2-M4-037":11,"V2-M4-038":9,"V2-M4-039":171,"V2-M4-040":172,"V2-M5-001":213,"V2-M5-002":239,"V2-M5-003":223,"V2-M5-004":228,"V2-M5-005":211,"V2-M5-006":201,"V2-M5-007":753,"V2-M5-008":754,"V2-M5-009":226,"V2-M5-010":225,"V2-M5-011":216,"V2-M5-012":214,"V2-M5-013":872,"V2-M5-014":640,"V2-M5-015":829,"V2-M5-016":865,"V2-M5-017":830,"V2-M5-018":833,"V2-M5-019":552,"V2-M5-020":551,"V2-M5-021":97,"V2-M5-022":87,"V2-M5-023":97,"V2-M5-024":84,"V2-M5-025":88,"V2-M5-026":80,"V2-M5-027":339,"V2-M5-028":343,"V2-M5-029":336,"V2-M5-030":335,"V2-M5-031":345,"V2-M5-032":346,"V2-M5-033":341,"V2-M5-034":331,"V2-M5-035":59,"V2-M5-036":64,"V2-M5-037":205,"V2-M5-038":204,"V2-M5-039":17,"V2-M5-040":15,"V2-M6-001":458,"V2-M6-002":472,"V2-M6-003":475,"V2-M6-004":476,"V2-M6-005":464,"V2-M6-006":466,"V2-M6-007":895,"V2-M6-008":887,"V2-M6-009":896,"V2-M6-010":891,"V2-M6-011":635,"V2-M6-012":639,"V2-M6-013":854,"V2-M6-014":856,"V2-M6-015":587,"V2-M6-016":585,"V2-M6-017":607,"V2-M6-018":607,"V2-M6-019":859,"V2-M6-020":861,"V2-M6-021":596,"V2-M6-022":591,"V2-M6-023":793,"V2-M6-024":795,"V2-M6-025":506,"V2-M6-026":507,"V2-M6-027":509,"V2-M6-028":510,"V2-M6-029":446,"V2-M6-030":447,"V2-M6-031":493,"V2-M6-032":496,"V2-M6-033":576,"V2-M6-034":579,"V2-M6-035":578,"V2-M6-036":580,"V2-M6-037":300,"V2-M6-038":299,"V2-M6-039":878,"V2-M6-040":880,"V2-M6-041":622,"V2-M6-042":620,"V2-M6-043":230,"V2-M6-044":229,"SEF-PN26-M1-001":745,"SEF-PN26-M1-002":745,"SEF-PN26-M1-003":748,"SEF-PN26-M1-004":746,"SEF-PN26-M1-005":275,"SEF-PN26-M1-006":250,"SEF-PN26-M1-007":401,"SEF-PN26-M1-008":848,"SEF-PN26-M1-009":845,"SEF-PN26-M1-010":840,"SEF-PN26-M1-011":393,"SEF-PN26-M1-012":903,"SEF-PN26-M1-013":86,"SEF-PN26-M1-014":70,"SEF-PN26-M1-015":895,"SEF-PN26-M1-016":713,"SEF-PN26-M1-017":726,"SEF-PN26-M1-018":715,"SEF-PN26-M1-019":714,"SEF-PN26-M1-020":548,"SEF-PN26-M1-021":322,"SEF-PN26-M1-022":287,"SEF-PN26-M1-023":288,"SEF-PN26-M1-024":562,"SEF-PN26-M1-025":866,"SEF-PN26-M1-026":644,"SEF-PN26-M1-027":728,"SEF-PN26-M1-028":719,"SEF-PN26-M1-029":842,"SEF-PN26-M1-030":851,"SEF-PN26-M1-031":434,"SEF-PN26-M1-032":276,"SEF-PN26-M1-033":735,"SEF-PN26-M1-034":567,"SEF-PN26-M1-035":398,"SEF-PN26-M1-036":626,"SEF-Q400-A-001":886,"SEF-Q400-A-002":886,"SEF-Q400-A-003":884,"SEF-Q400-A-004":886,"SEF-Q400-A-005":883,"SEF-Q400-A-006":886,"SEF-Q400-A-007":886,"SEF-Q400-A-008":748,"SEF-Q400-A-009":748,"SEF-Q400-A-010":746,"SEF-Q400-A-011":748,"SEF-Q400-A-012":744,"SEF-Q400-A-013":748,"SEF-Q400-A-014":748,"SEF-Q400-A-015":748,"SEF-Q400-A-016":748,"SEF-Q400-A-017":648,"SEF-Q400-A-018":646,"SEF-Q400-A-019":646,"SEF-Q400-A-020":648,"SEF-Q400-A-021":648,"SEF-Q400-A-022":648,"SEF-Q400-A-023":882,"SEF-Q400-A-024":641,"SEF-Q400-A-025":632,"SEF-Q400-A-026":434,"SEF-Q400-A-027":434,"SEF-Q400-A-028":434,"SEF-Q400-A-029":434,"SEF-Q400-A-030":434,"SEF-Q400-A-031":534,"SEF-Q400-A-032":533,"SEF-Q400-A-033":530,"SEF-Q400-A-034":548,"SEF-Q400-A-035":544,"SEF-Q400-A-036":250,"SEF-Q400-A-037":275,"SEF-Q400-A-038":323,"SEF-Q400-A-039":268,"SEF-Q400-A-040":269,"SEF-Q400-A-041":267,"SEF-Q400-A-042":322,"SEF-Q400-A-043":276,"SEF-Q400-A-044":322,"SEF-Q400-A-045":278,"SEF-Q400-A-046":274,"SEF-Q400-A-047":306,"SEF-Q400-A-048":306,"SEF-Q400-A-049":278,"SEF-Q400-A-050":306,"SEF-Q400-A-051":776,"SEF-Q400-A-052":778,"SEF-Q400-A-053":778,"SEF-Q400-A-054":778,"SEF-Q400-A-055":654,"SEF-Q400-A-056":666,"SEF-Q400-A-057":792,"SEF-Q400-A-058":792,"SEF-Q400-A-059":787,"SEF-Q400-A-060":787,"SEF-Q400-A-061":787,"SEF-Q400-A-062":655,"SEF-Q400-A-063":769,"SEF-Q400-A-064":812,"SEF-Q400-A-065":668,"SEF-Q400-A-066":657,"SEF-Q400-A-067":657,"SEF-Q400-A-068":799,"SEF-Q400-A-069":789,"SEF-Q400-A-070":789,"SEF-Q400-A-071":791,"SEF-Q400-A-072":484,"SEF-Q400-A-073":484,"SEF-Q400-A-074":484,"SEF-Q400-A-075":456,"SEF-Q400-A-076":480,"SEF-Q400-A-077":456,"SEF-Q400-A-078":485,"SEF-Q400-A-079":520,"SEF-Q400-A-080":490,"SEF-Q400-A-081":678,"SEF-Q400-A-082":678,"SEF-Q400-A-083":674,"SEF-Q400-A-084":673,"SEF-Q400-A-085":673,"SEF-Q400-A-086":673,"SEF-Q400-A-087":677,"SEF-Q400-A-088":677,"SEF-Q400-A-089":673,"SEF-Q400-A-090":675,"SEF-Q400-A-091":279,"SEF-Q400-A-092":280,"SEF-Q400-A-093":280,"SEF-Q400-A-094":283,"SEF-Q400-A-095":284,"SEF-Q400-A-096":288,"SEF-Q400-A-097":288,"SEF-Q400-A-098":288,"SEF-Q400-A-099":680,"SEF-Q400-A-100":683,"SEF-Q400-B-001":700,"SEF-Q400-B-002":700,"SEF-Q400-B-003":699,"SEF-Q400-B-004":839,"SEF-Q400-B-005":839,"SEF-Q400-B-006":839,"SEF-Q400-B-007":399,"SEF-Q400-B-008":367,"SEF-Q400-B-009":725,"SEF-Q400-B-010":391,"SEF-Q400-B-011":391,"SEF-Q400-B-012":400,"SEF-Q400-B-013":583,"SEF-Q400-B-014":728,"SEF-Q400-B-015":562,"SEF-Q400-B-016":563,"SEF-Q400-B-017":563,"SEF-Q400-B-018":582,"SEF-Q400-B-019":370,"SEF-Q400-B-020":373,"SEF-Q400-B-021":373,"SEF-Q400-B-022":372,"SEF-Q400-B-023":356,"SEF-Q400-B-024":374,"SEF-Q400-B-025":847,"SEF-Q400-B-026":736,"SEF-Q400-B-027":731,"SEF-Q400-B-028":731,"SEF-Q400-B-029":735,"SEF-Q400-B-030":377,"SEF-Q400-B-031":380,"SEF-Q400-B-032":388,"SEF-Q400-B-033":378,"SEF-Q400-B-034":732,"SEF-Q400-B-035":382,"SEF-Q400-B-036":357,"SEF-Q400-B-037":379,"SEF-Q400-B-038":360,"SEF-Q400-B-039":566,"SEF-Q400-B-040":567,"SEF-Q400-B-041":564,"SEF-Q400-B-042":557,"SEF-Q400-B-043":848,"SEF-Q400-B-044":560,"SEF-Q400-B-045":393,"SEF-Q400-B-046":902,"SEF-Q400-B-047":739,"SEF-Q400-B-048":739,"SEF-Q400-B-049":365,"SEF-Q400-B-050":394,"SEF-Q400-B-051":364,"SEF-Q400-B-052":842,"SEF-Q400-B-053":577,"SEF-Q400-B-054":851,"SEF-Q400-B-055":462,"SEF-Q400-B-056":462,"SEF-Q400-B-057":472,"SEF-Q400-B-058":472,"SEF-Q400-B-059":458,"SEF-Q400-B-060":456,"SEF-Q400-B-061":456,"SEF-Q400-B-062":481,"SEF-Q400-B-063":783,"SEF-Q400-B-064":779,"SEF-Q400-B-065":782,"SEF-Q400-B-066":786,"SEF-Q400-B-067":785,"SEF-Q400-B-068":784,"SEF-Q400-B-069":469,"SEF-Q400-B-070":471,"SEF-Q400-B-071":464,"SEF-Q400-B-072":463,"SEF-Q400-B-073":465,"SEF-Q400-B-074":470,"SEF-Q400-B-075":895,"SEF-Q400-B-076":888,"SEF-Q400-B-077":895,"SEF-Q400-B-078":887,"SEF-Q400-B-079":887,"SEF-Q400-B-080":891,"SEF-Q400-B-081":896,"SEF-Q400-B-082":633,"SEF-Q400-B-083":635,"SEF-Q400-B-084":637,"SEF-Q400-B-085":639,"SEF-Q400-B-086":897,"SEF-Q400-B-087":898,"SEF-Q400-B-088":894,"SEF-Q400-B-089":700,"SEF-Q400-B-090":839,"SEF-Q400-B-091":845,"SEF-Q400-B-092":845,"SEF-Q400-B-093":846,"SEF-Q400-B-094":844,"SEF-Q400-B-095":903,"SEF-Q400-B-096":353,"SEF-Q400-B-097":719,"SEF-Q400-B-098":718,"SEF-Q400-B-099":843,"SEF-Q400-B-100":895,"SEF-Q400-C-001":155,"SEF-Q400-C-002":155,"SEF-Q400-C-003":155,"SEF-Q400-C-004":62,"SEF-Q400-C-005":74,"SEF-Q400-C-006":74,"SEF-Q400-C-007":65,"SEF-Q400-C-008":68,"SEF-Q400-C-009":68,"SEF-Q400-C-010":157,"SEF-Q400-C-011":195,"SEF-Q400-C-012":186,"SEF-Q400-C-013":187,"SEF-Q400-C-014":114,"SEF-Q400-C-015":120,"SEF-Q400-C-016":113,"SEF-Q400-C-017":113,"SEF-Q400-C-018":112,"SEF-Q400-C-019":118,"SEF-Q400-C-020":9,"SEF-Q400-C-021":11,"SEF-Q400-C-022":11,"SEF-Q400-C-023":122,"SEF-Q400-C-024":13,"SEF-Q400-C-025":12,"SEF-Q400-C-026":162,"SEF-Q400-C-027":73,"SEF-Q400-C-028":71,"SEF-Q400-C-029":190,"SEF-Q400-C-030":137,"SEF-Q400-C-031":137,"SEF-Q400-C-032":137,"SEF-Q400-C-033":145,"SEF-Q400-C-034":40,"SEF-Q400-C-035":42,"SEF-Q400-C-036":139,"SEF-Q400-C-037":139,"SEF-Q400-C-038":40,"SEF-Q400-C-039":138,"SEF-Q400-C-040":173,"SEF-Q400-C-041":178,"SEF-Q400-C-042":176,"SEF-Q400-C-043":174,"SEF-Q400-C-044":174,"SEF-Q400-C-045":175,"SEF-Q400-C-046":177,"SEF-Q400-C-047":196,"SEF-Q400-C-048":222,"SEF-Q400-C-049":222,"SEF-Q400-C-050":210,"SEF-Q400-C-051":202,"SEF-Q400-C-052":233,"SEF-Q400-C-053":402,"SEF-Q400-C-054":402,"SEF-Q400-C-055":417,"SEF-Q400-C-056":404,"SEF-Q400-C-057":408,"SEF-Q400-C-058":410,"SEF-Q400-C-059":424,"SEF-Q400-C-060":410,"SEF-Q400-C-061":764,"SEF-Q400-C-062":759,"SEF-Q400-C-063":760,"SEF-Q400-C-064":762,"SEF-Q400-C-065":761,"SEF-Q400-C-066":750,"SEF-Q400-C-067":829,"SEF-Q400-C-068":642,"SEF-Q400-C-069":829,"SEF-Q400-C-070":881,"SEF-Q400-C-071":865,"SEF-Q400-C-072":872,"SEF-Q400-C-073":640,"SEF-Q400-C-074":556,"SEF-Q400-C-075":555,"SEF-Q400-C-076":551,"SEF-Q400-C-077":554,"SEF-Q400-C-078":830,"SEF-Q400-C-079":835,"SEF-Q400-C-080":145,"SEF-Q400-C-081":154,"SEF-Q400-C-082":57,"SEF-Q400-C-083":153,"SEF-Q400-C-084":185,"SEF-Q400-C-085":184,"SEF-Q400-C-086":197,"SEF-Q400-C-087":223,"SEF-Q400-C-088":223,"SEF-Q400-C-089":223,"SEF-Q400-C-090":223,"SEF-Q400-C-091":239,"SEF-Q400-C-092":249,"SEF-Q400-C-093":249,"SEF-Q400-C-094":428,"SEF-Q400-C-095":429,"SEF-Q400-C-096":431,"SEF-Q400-C-097":203,"SEF-Q400-C-098":203,"SEF-Q400-C-099":414,"SEF-Q400-C-100":415,"SEF-Q400-D-001":436,"SEF-Q400-D-002":514,"SEF-Q400-D-003":498,"SEF-Q400-D-004":796,"SEF-Q400-D-005":796,"SEF-Q400-D-006":504,"SEF-Q400-D-007":505,"SEF-Q400-D-008":517,"SEF-Q400-D-009":441,"SEF-Q400-D-010":659,"SEF-Q400-D-011":770,"SEF-Q400-D-012":660,"SEF-Q400-D-013":773,"SEF-Q400-D-014":772,"SEF-Q400-D-015":507,"SEF-Q400-D-016":508,"SEF-Q400-D-017":445,"SEF-Q400-D-018":448,"SEF-Q400-D-019":441,"SEF-Q400-D-020":496,"SEF-Q400-D-021":856,"SEF-Q400-D-022":855,"SEF-Q400-D-023":837,"SEF-Q400-D-024":856,"SEF-Q400-D-025":856,"SEF-Q400-D-026":590,"SEF-Q400-D-027":589,"SEF-Q400-D-028":585,"SEF-Q400-D-029":585,"SEF-Q400-D-030":610,"SEF-Q400-D-031":860,"SEF-Q400-D-032":857,"SEF-Q400-D-033":586,"SEF-Q400-D-034":604,"SEF-Q400-D-035":599,"SEF-Q400-D-036":866,"SEF-Q400-D-037":749,"SEF-Q400-D-038":869,"SEF-Q400-D-039":644,"SEF-Q400-D-040":742,"SEF-Q400-D-041":85,"SEF-Q400-D-042":88,"SEF-Q400-D-043":88,"SEF-Q400-D-044":86,"SEF-Q400-D-045":80,"SEF-Q400-D-046":80,"SEF-Q400-D-047":96,"SEF-Q400-D-048":77,"SEF-Q400-D-049":79,"SEF-Q400-D-050":94,"SEF-Q400-D-051":325,"SEF-Q400-D-052":325,"SEF-Q400-D-053":324,"SEF-Q400-D-054":331,"SEF-Q400-D-055":327,"SEF-Q400-D-056":331,"SEF-Q400-D-057":704,"SEF-Q400-D-058":705,"SEF-Q400-D-059":701,"SEF-Q400-D-060":332,"SEF-Q400-D-061":160,"SEF-Q400-D-062":159,"SEF-Q400-D-063":67,"SEF-Q400-D-064":59,"SEF-Q400-D-065":64,"SEF-Q400-D-066":64,"SEF-Q400-D-067":134,"SEF-Q400-D-068":129,"SEF-Q400-D-069":219,"SEF-Q400-D-070":219,"SEF-Q400-D-071":398,"SEF-Q400-D-072":397,"SEF-Q400-D-073":392,"SEF-Q400-D-074":317,"SEF-Q400-D-075":317,"SEF-Q400-D-076":312,"SEF-Q400-D-077":308,"SEF-Q400-D-078":307,"SEF-Q400-D-079":321,"SEF-Q400-D-080":321,"SEF-Q400-D-081":320,"SEF-Q400-D-082":318,"SEF-Q400-D-083":695,"SEF-Q400-D-084":693,"SEF-Q400-D-085":623,"SEF-Q400-D-086":627,"SEF-Q400-D-087":620,"SEF-Q400-D-088":627,"SEF-Q400-D-089":626,"SEF-Q400-D-090":620,"SEF-Q400-D-091":620,"SEF-Q400-D-092":620,"SEF-Q400-D-093":295,"SEF-Q400-D-094":877,"SEF-Q400-D-095":628,"SEF-Q400-D-096":629,"SEF-Q400-D-097":740,"SEF-Q400-D-098":741,"SEF-Q400-D-099":578,"SEF-Q400-D-100":579,"SEF-Q685-A-001":641,"SEF-Q685-A-002":641,"SEF-Q685-A-003":641,"SEF-Q685-A-004":641,"SEF-Q685-A-005":632,"SEF-Q685-A-006":632,"SEF-Q685-A-007":632,"SEF-Q685-A-008":632,"SEF-Q685-A-009":886,"SEF-Q685-A-010":886,"SEF-Q685-A-011":886,"SEF-Q685-A-012":883,"SEF-Q685-A-013":883,"SEF-Q685-A-014":748,"SEF-Q685-A-015":748,"SEF-Q685-A-016":748,"SEF-Q685-A-017":748,"SEF-Q685-A-018":746,"SEF-Q685-A-019":748,"SEF-Q685-A-020":744,"SEF-Q685-A-021":748,"SEF-Q685-A-022":748,"SEF-Q685-A-023":748,"SEF-Q685-A-024":748,"SEF-Q685-A-025":748,"SEF-Q685-A-026":744,"SEF-Q685-A-027":748,"SEF-Q685-A-028":748,"SEF-Q685-A-029":648,"SEF-Q685-A-030":648,"SEF-Q685-A-031":648,"SEF-Q685-A-032":648,"SEF-Q685-A-033":643,"SEF-Q685-A-034":648,"SEF-Q685-A-035":648,"SEF-Q685-A-036":543,"SEF-Q685-A-037":542,"SEF-Q685-A-038":434,"SEF-Q685-A-039":434,"SEF-Q685-A-040":434,"SEF-Q685-A-041":434,"SEF-Q685-A-042":434,"SEF-Q685-A-043":434,"SEF-Q685-A-044":434,"SEF-Q685-A-045":434,"SEF-Q685-A-046":434,"SEF-Q685-A-047":434,"SEF-Q685-A-048":434,"SEF-Q685-A-049":434,"SEF-Q685-A-050":434,"SEF-Q685-A-051":434,"SEF-Q685-A-052":434,"SEF-Q685-A-053":533,"SEF-Q685-A-054":531,"SEF-Q685-A-055":533,"SEF-Q685-A-056":533,"SEF-Q685-A-057":548,"SEF-Q685-A-058":548,"SEF-Q685-A-059":548,"SEF-Q685-A-060":548,"SEF-Q685-A-061":250,"SEF-Q685-A-062":250,"SEF-Q685-A-063":250,"SEF-Q685-A-064":250,"SEF-Q685-A-065":269,"SEF-Q685-A-066":269,"SEF-Q685-A-067":269,"SEF-Q685-A-068":269,"SEF-Q685-A-069":269,"SEF-Q685-A-070":278,"SEF-Q685-A-071":278,"SEF-Q685-A-072":277,"SEF-Q685-A-073":278,"SEF-Q685-A-074":306,"SEF-Q685-A-075":306,"SEF-Q685-A-076":306,"SEF-Q685-A-077":306,"SEF-Q685-A-078":278,"SEF-Q685-A-079":278,"SEF-Q685-A-080":278,"SEF-Q685-A-081":799,"SEF-Q685-A-082":799,"SEF-Q685-A-083":799,"SEF-Q685-A-084":799,"SEF-Q685-A-085":456,"SEF-Q685-A-086":789,"SEF-Q685-A-087":789,"SEF-Q685-A-088":789,"SEF-Q685-A-089":789,"SEF-Q685-A-090":456,"SEF-Q685-A-091":791,"SEF-Q685-A-092":791,"SEF-Q685-A-093":791,"SEF-Q685-A-094":456,"SEF-Q685-A-095":789,"SEF-Q685-A-096":789,"SEF-Q685-A-097":789,"SEF-Q685-A-098":480,"SEF-Q685-A-099":778,"SEF-Q685-A-100":777,"SEF-Q685-A-101":778,"SEF-Q685-A-102":777,"SEF-Q685-A-103":486,"SEF-Q685-A-104":666,"SEF-Q685-A-105":666,"SEF-Q685-A-106":666,"SEF-Q685-A-107":486,"SEF-Q685-A-108":787,"SEF-Q685-A-109":787,"SEF-Q685-A-110":787,"SEF-Q685-A-111":486,"SEF-Q685-A-112":813,"SEF-Q685-A-113":811,"SEF-Q685-A-114":812,"SEF-Q685-A-115":516,"SEF-Q685-A-116":769,"SEF-Q685-A-117":769,"SEF-Q685-A-118":769,"SEF-Q685-A-119":516,"SEF-Q685-A-120":670,"SEF-Q685-A-121":670,"SEF-Q685-A-122":670,"SEF-Q685-A-123":516,"SEF-Q685-A-124":657,"SEF-Q685-A-125":657,"SEF-Q685-A-126":657,"SEF-Q685-A-127":490,"SEF-Q685-A-128":484,"SEF-Q685-A-129":484,"SEF-Q685-A-130":490,"SEF-Q685-A-131":288,"SEF-Q685-A-132":286,"SEF-Q685-A-133":288,"SEF-Q685-A-134":288,"SEF-Q685-A-135":286,"SEF-Q685-A-136":287,"SEF-Q685-A-137":288,"SEF-Q685-A-138":288,"SEF-Q685-A-139":288,"SEF-Q685-A-140":680,"SEF-Q685-A-141":683,"SEF-Q685-A-142":683,"SEF-Q685-A-143":683,"SEF-Q685-A-144":683,"SEF-Q685-A-145":683,"SEF-Q685-A-146":683,"SEF-Q685-A-147":683,"SEF-Q685-A-148":683,"SEF-Q685-A-149":683,"SEF-Q685-A-150":683,"SEF-Q685-A-151":678,"SEF-Q685-A-152":673,"SEF-Q685-A-153":673,"SEF-Q685-A-154":673,"SEF-Q685-A-155":673,"SEF-Q685-A-156":673,"SEF-Q685-A-157":673,"SEF-Q685-A-158":673,"SEF-Q685-A-159":279,"SEF-Q685-A-160":279,"SEF-Q685-A-161":279,"SEF-Q685-A-162":279,"SEF-Q685-A-163":280,"SEF-Q685-A-164":280,"SEF-Q685-A-165":280,"SEF-Q685-A-166":280,"SEF-Q685-A-167":284,"SEF-Q685-A-168":284,"SEF-Q685-A-169":284,"SEF-Q685-A-170":284,"SEF-Q685-B-001":700,"SEF-Q685-B-002":700,"SEF-Q685-B-003":700,"SEF-Q685-B-004":698,"SEF-Q685-B-005":700,"SEF-Q685-B-006":700,"SEF-Q685-B-007":839,"SEF-Q685-B-008":839,"SEF-Q685-B-009":401,"SEF-Q685-B-010":391,"SEF-Q685-B-011":391,"SEF-Q685-B-012":367,"SEF-Q685-B-013":367,"SEF-Q685-B-014":391,"SEF-Q685-B-015":401,"SEF-Q685-B-016":583,"SEF-Q685-B-017":563,"SEF-Q685-B-018":562,"SEF-Q685-B-019":583,"SEF-Q685-B-020":563,"SEF-Q685-B-021":560,"SEF-Q685-B-022":373,"SEF-Q685-B-023":373,"SEF-Q685-B-024":369,"SEF-Q685-B-025":567,"SEF-Q685-B-026":567,"SEF-Q685-B-027":565,"SEF-Q685-B-028":572,"SEF-Q685-B-029":736,"SEF-Q685-B-030":731,"SEF-Q685-B-031":735,"SEF-Q685-B-032":372,"SEF-Q685-B-033":725,"SEF-Q685-B-034":374,"SEF-Q685-B-035":356,"SEF-Q685-B-036":725,"SEF-Q685-B-037":354,"SEF-Q685-B-038":564,"SEF-Q685-B-039":564,"SEF-Q685-B-040":557,"SEF-Q685-B-041":388,"SEF-Q685-B-042":390,"SEF-Q685-B-043":380,"SEF-Q685-B-044":722,"SEF-Q685-B-045":559,"SEF-Q685-B-046":380,"SEF-Q685-B-047":726,"SEF-Q685-B-048":575,"SEF-Q685-B-049":844,"SEF-Q685-B-050":569,"SEF-Q685-B-051":382,"SEF-Q685-B-052":379,"SEF-Q685-B-053":381,"SEF-Q685-B-054":570,"SEF-Q685-B-055":570,"SEF-Q685-B-056":727,"SEF-Q685-B-057":726,"SEF-Q685-B-058":728,"SEF-Q685-B-059":723,"SEF-Q685-B-060":353,"SEF-Q685-B-061":393,"SEF-Q685-B-062":393,"SEF-Q685-B-063":393,"SEF-Q685-B-064":719,"SEF-Q685-B-065":739,"SEF-Q685-B-066":739,"SEF-Q685-B-067":739,"SEF-Q685-B-068":363,"SEF-Q685-B-069":577,"SEF-Q685-B-070":461,"SEF-Q685-B-071":462,"SEF-Q685-B-072":456,"SEF-Q685-B-073":481,"SEF-Q685-B-074":472,"SEF-Q685-B-075":783,"SEF-Q685-B-076":779,"SEF-Q685-B-077":782,"SEF-Q685-B-078":785,"SEF-Q685-B-079":784,"SEF-Q685-B-080":895,"SEF-Q685-B-081":888,"SEF-Q685-B-082":887,"SEF-Q685-B-083":637,"SEF-Q685-B-084":838,"SEF-Q685-B-085":839,"SEF-Q685-B-086":839,"SEF-Q685-B-087":368,"SEF-Q685-B-088":391,"SEF-Q685-B-089":848,"SEF-Q685-B-090":845,"SEF-Q685-B-091":845,"SEF-Q685-B-092":845,"SEF-Q685-B-093":845,"SEF-Q685-B-094":845,"SEF-Q685-B-095":845,"SEF-Q685-B-096":846,"SEF-Q685-B-097":846,"SEF-Q685-B-098":847,"SEF-Q685-B-099":847,"SEF-Q685-B-100":844,"SEF-Q685-B-101":844,"SEF-Q685-B-102":840,"SEF-Q685-B-103":840,"SEF-Q685-B-104":841,"SEF-Q685-B-105":569,"SEF-Q685-B-106":841,"SEF-Q685-B-107":568,"SEF-Q685-B-108":574,"SEF-Q685-B-109":568,"SEF-Q685-B-110":573,"SEF-Q685-B-111":571,"SEF-Q685-B-112":558,"SEF-Q685-B-113":558,"SEF-Q685-B-114":560,"SEF-Q685-B-115":393,"SEF-Q685-B-116":393,"SEF-Q685-B-117":718,"SEF-Q685-B-118":718,"SEF-Q685-B-119":719,"SEF-Q685-B-120":719,"SEF-Q685-B-121":739,"SEF-Q685-B-122":396,"SEF-Q685-B-123":363,"SEF-Q685-B-124":843,"SEF-Q685-B-125":843,"SEF-Q685-B-126":577,"SEF-Q685-B-127":577,"SEF-Q685-B-128":851,"SEF-Q685-B-129":851,"SEF-Q685-B-130":851,"SEF-Q685-B-131":462,"SEF-Q685-B-132":460,"SEF-Q685-B-133":472,"SEF-Q685-B-134":458,"SEF-Q685-B-135":456,"SEF-Q685-B-136":481,"SEF-Q685-B-137":783,"SEF-Q685-B-138":779,"SEF-Q685-B-139":786,"SEF-Q685-B-140":784,"SEF-Q685-B-141":785,"SEF-Q685-B-142":469,"SEF-Q685-B-143":464,"SEF-Q685-B-144":463,"SEF-Q685-B-145":473,"SEF-Q685-B-146":895,"SEF-Q685-B-147":895,"SEF-Q685-B-148":890,"SEF-Q685-B-149":890,"SEF-Q685-B-150":887,"SEF-Q685-B-151":887,"SEF-Q685-B-152":891,"SEF-Q685-B-153":891,"SEF-Q685-B-154":633,"SEF-Q685-B-155":635,"SEF-Q685-B-156":635,"SEF-Q685-B-157":637,"SEF-Q685-B-158":637,"SEF-Q685-B-159":897,"SEF-Q685-B-160":892,"SEF-Q685-B-161":353,"SEF-Q685-B-162":842,"SEF-Q685-B-163":362,"SEF-Q685-B-164":395,"SEF-Q685-B-165":895,"SEF-Q685-B-166":895,"SEF-Q685-B-167":891,"SEF-Q685-B-168":635,"SEF-Q685-B-169":633,"SEF-Q685-B-170":897,"SEF-Q685-C-001":155,"SEF-Q685-C-002":65,"SEF-Q685-C-003":169,"SEF-Q685-C-004":168,"SEF-Q685-C-005":63,"SEF-Q685-C-006":195,"SEF-Q685-C-007":186,"SEF-Q685-C-008":188,"SEF-Q685-C-009":189,"SEF-Q685-C-010":189,"SEF-Q685-C-011":190,"SEF-Q685-C-012":190,"SEF-Q685-C-013":5,"SEF-Q685-C-014":120,"SEF-Q685-C-015":3,"SEF-Q685-C-016":126,"SEF-Q685-C-017":118,"SEF-Q685-C-018":9,"SEF-Q685-C-019":9,"SEF-Q685-C-020":11,"SEF-Q685-C-021":11,"SEF-Q685-C-022":10,"SEF-Q685-C-023":123,"SEF-Q685-C-024":123,"SEF-Q685-C-025":121,"SEF-Q685-C-026":13,"SEF-Q685-C-027":12,"SEF-Q685-C-028":162,"SEF-Q685-C-029":73,"SEF-Q685-C-030":137,"SEF-Q685-C-031":137,"SEF-Q685-C-032":40,"SEF-Q685-C-033":42,"SEF-Q685-C-034":42,"SEF-Q685-C-035":42,"SEF-Q685-C-036":139,"SEF-Q685-C-037":139,"SEF-Q685-C-038":39,"SEF-Q685-C-039":43,"SEF-Q685-C-040":36,"SEF-Q685-C-041":173,"SEF-Q685-C-042":173,"SEF-Q685-C-043":178,"SEF-Q685-C-044":176,"SEF-Q685-C-045":174,"SEF-Q685-C-046":174,"SEF-Q685-C-047":174,"SEF-Q685-C-048":175,"SEF-Q685-C-049":175,"SEF-Q685-C-050":177,"SEF-Q685-C-051":177,"SEF-Q685-C-052":222,"SEF-Q685-C-053":222,"SEF-Q685-C-054":210,"SEF-Q685-C-055":202,"SEF-Q685-C-056":233,"SEF-Q685-C-057":402,"SEF-Q685-C-058":402,"SEF-Q685-C-059":403,"SEF-Q685-C-060":417,"SEF-Q685-C-061":404,"SEF-Q685-C-062":410,"SEF-Q685-C-063":410,"SEF-Q685-C-064":424,"SEF-Q685-C-065":424,"SEF-Q685-C-066":410,"SEF-Q685-C-067":410,"SEF-Q685-C-068":764,"SEF-Q685-C-069":762,"SEF-Q685-C-070":764,"SEF-Q685-C-071":810,"SEF-Q685-C-072":759,"SEF-Q685-C-073":187,"SEF-Q685-C-074":187,"SEF-Q685-C-075":187,"SEF-Q685-C-076":195,"SEF-Q685-C-077":190,"SEF-Q685-C-078":115,"SEF-Q685-C-079":137,"SEF-Q685-C-080":137,"SEF-Q685-C-081":138,"SEF-Q685-C-082":178,"SEF-Q685-C-083":176,"SEF-Q685-C-084":174,"SEF-Q685-C-085":174,"SEF-Q685-C-086":174,"SEF-Q685-C-087":192,"SEF-Q685-C-088":196,"SEF-Q685-C-089":222,"SEF-Q685-C-090":402,"SEF-Q685-C-091":410,"SEF-Q685-C-092":410,"SEF-Q685-C-093":761,"SEF-Q685-C-094":765,"SEF-Q685-C-095":829,"SEF-Q685-C-096":829,"SEF-Q685-C-097":881,"SEF-Q685-C-098":881,"SEF-Q685-C-099":865,"SEF-Q685-C-100":640,"SEF-Q685-C-101":640,"SEF-Q685-C-102":556,"SEF-Q685-C-103":555,"SEF-Q685-C-104":555,"SEF-Q685-C-105":551,"SEF-Q685-C-106":551,"SEF-Q685-C-107":553,"SEF-Q685-C-108":830,"SEF-Q685-C-109":831,"SEF-Q685-C-110":835,"SEF-Q685-C-111":145,"SEF-Q685-C-112":145,"SEF-Q685-C-113":50,"SEF-Q685-C-114":56,"SEF-Q685-C-115":56,"SEF-Q685-C-116":154,"SEF-Q685-C-117":57,"SEF-Q685-C-118":153,"SEF-Q685-C-119":57,"SEF-Q685-C-120":146,"SEF-Q685-C-121":51,"SEF-Q685-C-122":185,"SEF-Q685-C-123":185,"SEF-Q685-C-124":184,"SEF-Q685-C-125":184,"SEF-Q685-C-126":183,"SEF-Q685-C-127":182,"SEF-Q685-C-128":180,"SEF-Q685-C-129":181,"SEF-Q685-C-130":181,"SEF-Q685-C-131":185,"SEF-Q685-C-132":197,"SEF-Q685-C-133":197,"SEF-Q685-C-134":223,"SEF-Q685-C-135":223,"SEF-Q685-C-136":223,"SEF-Q685-C-137":223,"SEF-Q685-C-138":223,"SEF-Q685-C-139":212,"SEF-Q685-C-140":223,"SEF-Q685-C-141":212,"SEF-Q685-C-142":197,"SEF-Q685-C-143":239,"SEF-Q685-C-144":249,"SEF-Q685-C-145":249,"SEF-Q685-C-146":249,"SEF-Q685-C-147":428,"SEF-Q685-C-148":428,"SEF-Q685-C-149":429,"SEF-Q685-C-150":429,"SEF-Q685-C-151":203,"SEF-Q685-C-152":203,"SEF-Q685-C-153":203,"SEF-Q685-C-154":203,"SEF-Q685-C-155":415,"SEF-Q685-C-156":412,"SEF-Q685-C-157":41,"SEF-Q685-C-158":41,"SEF-Q685-C-159":142,"SEF-Q685-C-160":137,"SEF-Q685-C-161":750,"SEF-Q685-C-162":809,"SEF-Q685-C-163":829,"SEF-Q685-C-164":642,"SEF-Q685-C-165":642,"SEF-Q685-C-166":239,"SEF-Q685-C-167":239,"SEF-Q685-C-168":433,"SEF-Q685-C-169":428,"SEF-Q685-C-170":414,"SEF-Q685-D-001":436,"SEF-Q685-D-002":500,"SEF-Q685-D-003":505,"SEF-Q685-D-004":796,"SEF-Q685-D-005":796,"SEF-Q685-D-006":517,"SEF-Q685-D-007":441,"SEF-Q685-D-008":659,"SEF-Q685-D-009":660,"SEF-Q685-D-010":773,"SEF-Q685-D-011":507,"SEF-Q685-D-012":507,"SEF-Q685-D-013":445,"SEF-Q685-D-014":261,"SEF-Q685-D-015":496,"SEF-Q685-D-016":496,"SEF-Q685-D-017":493,"SEF-Q685-D-018":590,"SEF-Q685-D-019":589,"SEF-Q685-D-020":585,"SEF-Q685-D-021":585,"SEF-Q685-D-022":610,"SEF-Q685-D-023":609,"SEF-Q685-D-024":587,"SEF-Q685-D-025":587,"SEF-Q685-D-026":607,"SEF-Q685-D-027":607,"SEF-Q685-D-028":608,"SEF-Q685-D-029":860,"SEF-Q685-D-030":599,"SEF-Q685-D-031":604,"SEF-Q685-D-032":866,"SEF-Q685-D-033":749,"SEF-Q685-D-034":869,"SEF-Q685-D-035":612,"SEF-Q685-D-036":742,"SEF-Q685-D-037":97,"SEF-Q685-D-038":95,"SEF-Q685-D-039":97,"SEF-Q685-D-040":85,"SEF-Q685-D-041":85,"SEF-Q685-D-042":88,"SEF-Q685-D-043":88,"SEF-Q685-D-044":88,"SEF-Q685-D-045":80,"SEF-Q685-D-046":80,"SEF-Q685-D-047":77,"SEF-Q685-D-048":77,"SEF-Q685-D-049":79,"SEF-Q685-D-050":79,"SEF-Q685-D-051":76,"SEF-Q685-D-052":76,"SEF-Q685-D-053":94,"SEF-Q685-D-054":94,"SEF-Q685-D-055":94,"SEF-Q685-D-056":77,"SEF-Q685-D-057":348,"SEF-Q685-D-058":350,"SEF-Q685-D-059":341,"SEF-Q685-D-060":338,"SEF-Q685-D-061":325,"SEF-Q685-D-062":340,"SEF-Q685-D-063":331,"SEF-Q685-D-064":331,"SEF-Q685-D-065":331,"SEF-Q685-D-066":344,"SEF-Q685-D-067":324,"SEF-Q685-D-068":327,"SEF-Q685-D-069":701,"SEF-Q685-D-070":704,"SEF-Q685-D-071":705,"SEF-Q685-D-072":708,"SEF-Q685-D-073":332,"SEF-Q685-D-074":326,"SEF-Q685-D-075":335,"SEF-Q685-D-076":336,"SEF-Q685-D-077":160,"SEF-Q685-D-078":159,"SEF-Q685-D-079":64,"SEF-Q685-D-080":64,"SEF-Q685-D-081":69,"SEF-Q685-D-082":69,"SEF-Q685-D-083":67,"SEF-Q685-D-084":67,"SEF-Q685-D-085":59,"SEF-Q685-D-086":59,"SEF-Q685-D-087":132,"SEF-Q685-D-088":129,"SEF-Q685-D-089":22,"SEF-Q685-D-090":21,"SEF-Q685-D-091":20,"SEF-Q685-D-092":150,"SEF-Q685-D-093":52,"SEF-Q685-D-094":219,"SEF-Q685-D-095":219,"SEF-Q685-D-096":204,"SEF-Q685-D-097":420,"SEF-Q685-D-098":623,"SEF-Q685-D-099":627,"SEF-Q685-D-100":624,"SEF-Q685-D-101":627,"SEF-Q685-D-102":619,"SEF-Q685-D-103":620,"SEF-Q685-D-104":627,"SEF-Q685-D-105":618,"SEF-Q685-D-106":315,"SEF-Q685-D-107":317,"SEF-Q685-D-108":317,"SEF-Q685-D-109":317,"SEF-Q685-D-110":312,"SEF-Q685-D-111":312,"SEF-Q685-D-112":308,"SEF-Q685-D-113":308,"SEF-Q685-D-114":312,"SEF-Q685-D-115":312,"SEF-Q685-D-116":308,"SEF-Q685-D-117":308,"SEF-Q685-D-118":321,"SEF-Q685-D-119":321,"SEF-Q685-D-120":320,"SEF-Q685-D-121":318,"SEF-Q685-D-122":454,"SEF-Q685-D-123":592,"SEF-Q685-D-124":295,"SEF-Q685-D-125":877,"SEF-Q685-D-126":878,"SEF-Q685-D-127":876,"SEF-Q685-D-128":875,"SEF-Q685-D-129":628,"SEF-Q685-D-130":629,"SEF-Q685-D-131":630,"SEF-Q685-D-132":631,"SEF-Q685-D-133":621,"SEF-Q685-D-134":397,"SEF-Q685-D-135":576,"SEF-Q685-D-136":740,"SEF-Q685-D-137":741,"SEF-Q685-D-138":853,"SEF-Q685-D-139":627,"SEF-Q685-D-140":578,"SEF-Q685-D-141":514,"SEF-Q685-D-142":498,"SEF-Q685-D-143":500,"SEF-Q685-D-144":501,"SEF-Q685-D-145":797,"SEF-Q685-D-146":798,"SEF-Q685-D-147":794,"SEF-Q685-D-148":795,"SEF-Q685-D-149":771,"SEF-Q685-D-150":662,"SEF-Q685-D-151":770,"SEF-Q685-D-152":448,"SEF-Q685-D-153":446,"SEF-Q685-D-154":496,"SEF-Q685-D-155":493,"SEF-Q685-D-156":854,"SEF-Q685-D-157":855,"SEF-Q685-D-158":837,"SEF-Q685-D-159":856,"SEF-Q685-D-160":856,"SEF-Q685-D-161":860,"SEF-Q685-D-162":857,"SEF-Q685-D-163":859,"SEF-Q685-D-164":861,"SEF-Q685-D-165":863,"SEF-Q685-D-166":596,"SEF-Q685-D-167":601,"SEF-Q685-D-168":602,"SEF-Q685-D-169":595,"SEF-Q685-D-170":871,"SEF-Q685-D-171":644,"SEF-Q685-D-172":742,"SEF-Q685-D-173":747,"SEF-Q685-D-174":612,"SEF-Q685-D-175":866,"SEF-EDITORIAL-S1-V5-04":700,"SEF-EDITORIAL-S1-V5-07":884,"SEF-EDITORIAL-S1-V5-09":743,"SEF-EDITORIAL-S2-V2-04":548,"SEF-EDITORIAL-S2-V2-08":543,"SEF-EDITORIAL-S1-V15-20H":837,"SEF-EDITORIAL-S4-V16-MIN":721,"SEF-EDITORIAL-S4-V16-MAX":720};
  // V37 candidate: explicit preference is distinct from observed mastery.
  // Recompute from the existing journal: no new save fields and no fabricated evidence.
  function difficultyPace(state){
    const votes=new Map();
    for(const f of state.difficultyFeedback||[])if(f.session<=state.completed&&['increase','same','decrease'].includes(f.choice))votes.set(f.session,f.choice);
    let requested=0;
    for(const [,v] of [...votes].sort((a,b)=>a[0]-b[0]))requested=clamp(requested+(v==='increase'?1:v==='decrease'?-1:0),-4,4);
    const last=(state.journal||[]).filter(e=>e.mode==='parcours'&&e.session===state.completed).at(-1);
    const independent=last?.answers?.length===10?last.answers.filter(a=>!weakAnswer(a)).length:0;
    const effective=requested>0?(independent===10?requested:independent>=8?Math.min(1,requested):0):requested;
    return {requested,effective,independent,lookahead:effective>0?Math.min(3,effective):0};
  }
  // V47: explicit curriculum coverage. The exact ID groups are authoritative;
  // matching concept/auction/answer is reported separately, never mistaken for
  // a complete proof of an equivalent teaching decision.
  // V47 calendar correction: distinguish conditional advanced groups from
  // the core of their original course. Preserve every ID and the original
  // schedule for historical comparisons. Destinations are ordinary courses.
  // C47 cue-bids are explicitly scheduled in the competitive synthesis C63.
  const V47_REPORTS=[
    [17,2,18],[20,1,21],[21,4,22],[22,1,23],
    [33,1,36],[38,3,39],
    [47,1,63],[47,2,63],[47,3,63],[47,4,63]
  ];
  const V47_SCHEDULE=PROGRAMME65.map(p=>({...p,g:p.g.map(g=>[g[0],g[1].slice(),g[2]])}));
  for(const [from,index,to] of V47_REPORTS){
    const g=V47_SCHEDULE[from-1].g[index];
    g[2]='report_S'+to;
    const dest=V47_SCHEDULE[to-1].g;
    // Do not duplicate an existing contrast slot if the destination
    // already contains some of its exact cards.
    const overlap=dest.find(h=>['objectif','transition','réinvestissement','transfert'].includes(h[0])&&h[1].length&&h[1].every(id=>g[1].includes(id)));
    if(overlap)overlap[1]=[...new Set([...overlap[1],...g[1]])];
    else dest.push(['objectif',g[1].slice(),'apres_exposition']);
  }
  function v47CalendarEnabled(options){
    return options?.coherenceFullOrder===true&&options.v40Relevance!==false&&options.v47Coverage!==false&&options.v47Calendar!==false;
  }
  // V50 candidate curriculum: correct teaching roles, not native concept keys
  // or prerequisite evidence. All old card IDs remain in the programme.
  const V50_SCHEDULE=V47_SCHEDULE.map(p=>({...p,g:p.g.map(g=>[g[0],g[1].slice(),g[2]])}));
  const searchMajor=['SEF-042-2','SEF-Q400-A-064','SEF-Q685-A-114','SEF-Q685-A-116','SEF-Q685-A-117'];
  const economic=V50_SCHEDULE[10].g[0];
  economic[1]=economic[1].filter(id=>!searchMajor.includes(id));
  V50_SCHEDULE[10].g.push(['transition',searchMajor,'initial']);
  V50_SCHEDULE[13].g[0][1].push('SEF-Q26-M2-006');
  // A 2/1 auto-forcing rebid is not interchangeable with the initial
  // reverse at the two level. Keep the advanced contrast conditional.
  V50_SCHEDULE[19].g.push(['objectif',['SEF-V424-003'],'apres_exposition']);
  V50_SCHEDULE[48].g[0][0]='rappel';
  function v50TeachingRole(q,course){
    if(course===11&&searchMajor.includes(q.id))return 'recherche_majeure_sans_5_4';
    if(course===14&&q.id==='SEF-Q26-M2-006')return 'texas_mineur_fort';
    if(course===20&&q.id==='SEF-V424-003')return 'bicolore_cher_apres_2_sur_1';
    if(course===49&&q.id==='V2-M5-038')return 'rappel_michaels';
    return null;
  }
  const v47Program=options=>v47CalendarEnabled(options)?(options.v50Curriculum===true?V50_SCHEDULE:V47_SCHEDULE):PROGRAMME65;
  // Do not introduce the opposed-SA convention before C27, including via
  // legacy V27 lookahead. Existing attempted cards remain available for
  // remediation; an in-progress course is never reconstructed.
  function v47CalendarAllowed(q,state,options){
    if(!v47CalendarEnabled(options)||state.completed>=26)return true;
    const c=metadata(q)?.concept;
    if(!['sa1.stayman.contre','sa1.texas.contre'].includes(c))return true;
    return Object.hasOwn(state.entries||{},q.id);
  }
  function v47Groups(s,options={}){
    return (v47Program(options)[s]?.g||[]).map((g,i)=>({index:i,role:g[0],ids:g[1],timing:g[2]}))
      .filter(g=>['objectif','transition','réinvestissement','transfert'].includes(g.role)&&!/^report_S/.test(g.timing));
  }
  function v47Decision(q){
    return JSON.stringify([metadata(q)?.concept,metadata(q)?.stage,bid(q),
      (q.auction||[]).map(a=>a.replace(/\s*\([^)]*\)/g,'').trim())]);
  }
  // A missed initial/transition group may become admissible later.
  // Derive the debt from actual past ordinary attempts, not the current
  // answers or a claimed mastery status. No persistent debt schema.
  function v47DeferredGroups(state,exercises,options={}){
    const s=state.completed,byId=new Map(exercises.map(q=>[q.id,q]));
    if(s<4||s>=63)return [];
    const journal=(state.journal||[]).filter(ev=>ev.mode==='parcours'&&ev.session<=s);
    const complete=new Set(journal.filter(ev=>ev.answers?.length===10).map(ev=>ev.session));
    const attempted=new Set(journal.flatMap(ev=>ev.answers.filter(a=>a.result!=='skipped').map(a=>a.id)));
    const keys=new Set([...attempted].map(id=>byId.get(id)).filter(Boolean).map(v47Decision));
    const debts=[];
    for(let i=Math.max(3,s-8);i<s;i++){
      if(!complete.has(i+1))continue; // do not reconstruct missing history
      for(const g of v47Groups(i,options)){
        if(!['objectif','transition'].includes(g.role)||g.timing==='apres_trois_cas')continue;
        const qs=g.ids.map(id=>byId.get(id)).filter(Boolean);
        if(!qs.length||qs.some(q=>attempted.has(q.id)||keys.has(v47Decision(q))))continue;
        debts.push({...g,origin:i+1});
      }
    }
    return debts;
  }
  // Preparation addresses actual native blockers of imminent advanced
  // groups. Never advance an untaught concept or widen a native gate.
  function v47PreparationTargets(state,exercises,deck,options={},ev=null,eligible=null){
    const s=state.completed;if(s<15||s>=62)return [];
    const e=ev||evidence(state,exercises),byId=new Map(exercises.map(q=>[q.id,q]));
    const pool=eligible||eligiblePool(exercises,state,e,options);
    const scheduled=new Set(v47Program(options).slice(0,s+1).flatMap(p=>p.g.filter(g=>!/^report_S/.test(g[2])).flatMap(g=>g[1])));
    const selected=deck.map(q=>typeof q==='string'?byId.get(q):q).filter(Boolean);
    const selectedConcepts=new Set(selected.map(q=>metadata(q).concept));
    const selectedIds=new Set(selected.map(q=>q.id)),selectedFamilies=new Set(selected.map(family));
    const results=[];
    for(let i=s+1;i<Math.min(65,s+4);i++)for(const g of v47Groups(i,options)){
      if(!['objectif','transition'].includes(g.role))continue;
      const targets=g.ids.map(id=>byId.get(id)).filter(Boolean);
      if(!targets.length||targets.some(q=>evaluate(q,state,e,options).eligible))continue;
      for(const target of targets){
        const m=metadata(target),reasons=evaluate(target,state,e,options).reasons;
        // Calendar-only blocks do not justify adding a preparatory exercise.
        const exposures=reasons.filter(r=>r.startsWith('exposure:')).map(r=>r.split(':')[1]);
        const lower=(e.byConcept.get(m.concept)||[]).filter(q=>q.difficulty<target.difficulty);
        const proofKeys=lower.length?[m.concept]:m.requires.map(r=>r.concept);
        const proof=proofKeys.flatMap(c=>(e.proofs.get(c)||[]).filter(r=>r.difficulty<target.difficulty));
        const proofFamilies=new Set(proof.map(r=>r.family));
        const proofSessions=new Set(proof.map(r=>r.session));
        const needsProof=reasons.includes('difficulty-independent')||reasons.includes('difficulty-foundation');
        const keys=new Set([...exposures,...(needsProof?proofKeys:[])]);
        for(const c of keys){
          if(!e.seen.has(c)||selectedConcepts.has(c)||e.weakConcept[c]||e.localFragility.has(c))continue;
          // Exposure needs a new ID. Independent practice needs a different
          // session and preferably a new family, rather than a second
          // question in a course that already exercises the concept.
          const cards=pool.filter(q=>{
            if(metadata(q).concept!==c||q.difficulty>3||!scheduled.has(q.id)||selectedIds.has(q.id)||selectedFamilies.has(family(q)))return false;
            if(!evaluate(q,state,e).eligible)return false;
            if(exposures.includes(c)&&!e.seen.get(c).has(q.id))return true;
            if(!needsProof||!proofKeys.includes(c)||q.difficulty>=target.difficulty)return false;
            if(!proofFamilies.has(family(q)))return true;
            const available=new Set(pool.filter(x=>metadata(x).concept===c&&x.difficulty<target.difficulty&&scheduled.has(x.id)).map(family));
            return proofSessions.size<(target.difficulty===5?3:2)&&available.size<=proofFamilies.size;
          });
          if(cards.length)results.push({course:i+1,index:g.index,concept:c,targetId:target.id,reasons,ids:cards.map(q=>q.id)});
        }
      }
    }
    const unique=new Map();
    for(const r of results){const k=r.concept;if(!unique.has(k))unique.set(k,r);else{const old=unique.get(k);if(old.course===r.course&&old.index===r.index)old.ids=[...new Set([...old.ids,...r.ids])];}}
    return [...unique.values()];
  }
  function v47CoverageReceipt(state,exercises,deck,options={}){
    const s=state.completed,e=evidence(state,exercises),byId=new Map(exercises.map(q=>[q.id,q]));
    const nativePool=new Set(eligiblePool(exercises,state,e,options).map(q=>q.id));
    const calendarPool=new Set(exercises.filter(q=>nativePool.has(q.id)&&v47CalendarAllowed(q,state,options)).map(q=>q.id));
    const selected=new Set(deck.map(q=>typeof q==='string'?q:q.id));
    const keys=new Set([...selected].map(id=>byId.get(id)).filter(Boolean).map(v47Decision));
    const i01=i01ObservedReceipt(state,exercises,deck,options);
    return v47Groups(s,options).map((g,i)=>{
      const cards=g.ids.map(id=>byId.get(id)).filter(Boolean);
      const exact=cards.filter(q=>selected.has(q.id)).map(q=>q.id);
      const equivalent=cards.filter(q=>keys.has(v47Decision(q))).map(q=>q.id);
      const eligible=cards.filter(q=>nativePool.has(q.id)).map(q=>q.id);
      const blocked=cards.filter(q=>!nativePool.has(q.id)).map(q=>({id:q.id,reasons:evaluate(q,state,e,options).reasons.length?
        evaluate(q,state,e,options).reasons:['native-pool-exclusion']}));
      return {...g,...(i===0&&i01.length?{i01Planning:i01}:{}),exact,equivalent,eligible,calendarEligible:eligible.filter(id=>calendarPool.has(id)),calendarBlocked:eligible.filter(id=>!calendarPool.has(id)),blocked,missingIds:g.ids.filter(id=>!byId.has(id))};
    });
  }
  // Calendar changes are tentative at identical history. Preserve explicit
  // remediation and every already represented group common to both curricula.
  // If a safe historical deck exists, reject a regressing calendar proposal.
  // V48: repeated correct answers are evidence for a particular decision,
  // not for an entire concept. Separate obvious opening passes from threshold
  // cases; do not merge convention meanings or different suit sequences.
  function v48RecallKey(q){
    const c=metadata(q)?.concept,base=v47Decision(q);
    // R08: four explicitly reviewed 17 H acceptances of a 4SA quantitative invitation.
    // The omitted enemy passes do not change this decision. No other auction is normalized.
    if(c==='chelem.quantitatif.suite'&&q.h===17&&bid(q)==='6SA'&&
       ['SEF-Q685-D-136','SEF-L32-004','SEF-Q400-D-097','SEF-Q26-M2-017'].includes(q.id))
      return JSON.stringify([c,metadata(q)?.stage,'6SA',['Vous : 1SA','Partenaire : 4SA']]);
    if(c==='ouv.passe')return base+'|'+(q.h<=5?'franc':q.h<=8?'faible':q.h<=10?'limite':'frontiere');
    if(c==='ouv.mineure'||c==='ouv.majeure'){
      const sh=q.shape||[];
      return base+'|'+JSON.stringify([q.h<=13?'minimum':q.h<=17?'moyen':'fort',sh[0]>=5,sh[1]>=5,Math.sign((sh[2]||0)-(sh[3]||0)),Math.min(...sh)<=1]);
    }
    if(c==='sa1.seuil')return base+'|'+JSON.stringify([q.h,Math.max(...(q.shape||[]))>=5]);
    // R07: Stayman initiation, not opener's answer. A single four-card major
    // is a different choice comparison from two majors or the 5-4 transfer.
    if(c==='sa1.stayman'&&bid(q)==='2♣'&&Array.isArray(q.shape)&&q.shape.length===4){
      const [p,h]=q.shape;
      if(p===4&&h===4)return base+'|deux-quatriemes';
      if(Math.max(p,h)>=5&&Math.min(p,h)===4)return base+'|majeures-5-4';
      if((p===4&&h<4)||(h===4&&p<4))return base+'|une-quatrieme';
    }
    return base;
  }
  function v48RecallEvidence(state,exercises){
    const byId=new Map(exercises.map(q=>[q.id,q])),map=new Map(),s=state.completed;
    for(const ev of state.journal||[]){
      if(ev.mode!=='parcours'||ev.session>s)continue;
      for(const a of ev.answers||[]){
        const q=byId.get(a.id);if(!q)continue;
        const k=v48RecallKey(q);
        if(!map.has(k))map.set(k,[]);
        map.get(k).push({id:q.id,session:ev.session,family:family(q),situation:JSON.stringify(q.hand||[]),weak:weakAnswer(a)});
      }
    }
    return map;
  }
  function v48RecallStatus(q,state,history){
    const rows=history.get(v48RecallKey(q))||[];
    const lastWeak=rows.reduce((last,r)=>r.weak?Math.max(last,r.session):last,-1);
    const clean=state.completed>=32?rows.filter(r=>!r.weak&&r.session>lastWeak):rows.slice(rows.findLastIndex(r=>r.weak)+1);
    const sessions=new Set(clean.map(r=>r.session)),families=new Set(clean.map(r=>r.family));
    const situations=new Set(clean.filter(r=>r.situation&&r.situation!=='[]').map(r=>r.situation));
    const age=clean.length?state.completed-clean.at(-1).session+1:999;
    return {successes:clean.length,sessions:sessions.size,families:families.size,age,lastSession:clean.at(-1)?.session??-1,
      stable:clean.length>=3&&sessions.size>=2&&families.size>=2&&(state.completed<32||situations.size>=2)&&age<=4};
  }
  function v48Improve(chosen,exercises,state,options){
    const s=state.completed;
    if(options.v48Relevance===false||!v47CalendarEnabled(options)||s<3||s>=63||chosen.length!==10)return chosen;
    const e=evidence(state,exercises),pace=difficultyPace(state);
    const errorRate=e.recent.length?e.recent.filter(x=>weakAnswer(x.a)).length/e.recent.length:1;
    if(errorRate>=.5||pace.effective<0)return chosen;
    const byId=new Map(exercises.map(q=>[q.id,q])),history=v48RecallEvidence(state,exercises);
    const current=v47Groups(s,options),original=v47Groups(s,{...options,v47Calendar:false});
    const debts=v47DeferredGroups(state,exercises,options);
    const allGroups=[...current,...original,...debts].map(g=>({ids:new Set(g.ids),keys:new Set(g.ids.map(id=>byId.get(id)).filter(Boolean).map(v47Decision))}));
    const currentIds=new Set(current.flatMap(g=>g.ids)),currentKeys=new Set([...currentIds].map(id=>byId.get(id)).filter(Boolean).map(v47Decision));
    const scheduled=new Set(v47Program(options).slice(0,s+1).flatMap(p=>p.g.filter(g=>!/^report_S/.test(g[2])).flatMap(g=>g[1])));
    const safeReasons=new Set(['nouveau_qcm','rappel_nouvelle_situation','rappel_question','complement_catalogue','equilibre_ouvertures','pertinence_v40']);
    const native=eligiblePool(exercises,state,e,options).filter(q=>scheduled.has(q.id)&&v47CalendarAllowed(q,state,options)&&evaluate(q,state,e).eligible&&q.difficulty<=3);
    const status=q=>v48RecallStatus(q,state,history);
    const weakConcept=q=>e.weakConcept[metadata(q).concept]||e.localFragility.has(metadata(q).concept);
    const protectedEntry=q=>state.entries?.[q.id]&&weakAnswer(state.entries[q.id]);
    // Consolidation/review responses are not autonomous mastery evidence.
    // Recent unresolved failures on the same decision nevertheless prevent
    // suppressing its elementary retrieval.
    const recentFailure=new Map();
    for(const q of exercises){
      const r=state.entries?.[q.id];
      if(r&&weakAnswer(r)&&r.lastSession>=s-5){
        const k=v48RecallKey(q);recentFailure.set(k,Math.max(recentFailure.get(k)??-1,r.lastSession));
      }
    }
    const unresolved=q=>(recentFailure.get(v48RecallKey(q))??-1)>=status(q).lastSession-1;
    const covered=(arr,g,exact)=>arr.some(v=>g.ids.has(v.id)||!exact&&g.keys.has(v47Decision(byId.get(v.id))));
    let final=chosen.slice();
    const budget=errorRate>=.2?1:2;
    for(let round=0;round<budget;round++){
      const selected=final.map(v=>byId.get(v.id)),selectedKeys=new Set(selected.map(v48RecallKey));
      const donors=final.map((v,i)=>({v,i,q:byId.get(v.id)})).filter(({v,q})=>{
        if(!safeReasons.has(v.reason)||q.difficulty>2||weakConcept(q)||protectedEntry(q)||!status(q).stable||unresolved(q))return false;
        // Never displace a group-specific task or a possible contrast of
        // thresholds merely because a different decision in its concept succeeded.
        if(currentIds.has(q.id)||currentKeys.has(v47Decision(q)))return false;
        if(!/^(ouv\.|mineur\.base|majeur\.base|majeur\.soutien|sa1\.seuil$|red\.base$)/.test(metadata(q).concept))return false;
        return true;
      }).sort((a,b)=>a.q.difficulty-b.q.difficulty||status(b.q).successes-status(a.q).successes||a.i-b.i);
      const prep=v47PreparationTargets(state,exercises,selected,options,e,native);
      const prepIds=new Set(prep.flatMap(p=>p.ids));
      const candidates=native.filter(q=>!selected.some(v=>v.id===q.id||family(v)===family(q))&&
        !selectedKeys.has(v48RecallKey(q))&&!Object.hasOwn(e.lastFamily,family(q))&&!protectedEntry(q)&&
        !status(q).stable&&(currentIds.has(q.id)||prepIds.has(q.id)));
      const rank=q=>(currentIds.has(q.id)?200:0)+(prepIds.has(q.id)?100:0)+(!e.seen.has(metadata(q).concept)?50:0)+q.difficulty*5;
      candidates.sort((a,b)=>rank(b)-rank(a)||a.id.localeCompare(b.id));
      let changed=false;
      for(const d of donors){
        for(const q of candidates){
          if(q.difficulty<d.q.difficulty)continue;
          let trial=final.map((v,i)=>i===d.i?{id:q.id,kind:Object.hasOwn(state.entries||{},q.id)?'revision':'nouveau',reason:'pertinence_v48'}:v);
          trial=vp2Admit(trial,state,exercises,options);if(!trial)continue;
          if(allGroups.some(g=>covered(final,g,true)&&!covered(trial,g,true)||covered(final,g,false)&&!covered(trial,g,false)))continue;
          const cards=trial.map(v=>byId.get(v.id));
          const oldCards=final.map(v=>byId.get(v.id));
          if(new Set(cards.map(family)).size<new Set(oldCards.map(family)).size||cards.filter(openingPass).length>oldCards.filter(openingPass).length)continue;
          const ordered=logicalOrder(trial.map(v=>({...v,exercise:byId.get(v.id)})),state).map(v=>v.exercise);
          if(!passOrderOK(ordered,s)||!learningOrderOK(ordered,state))continue;
          if(typeof options.observe==='function')options.observe({session:s+1,v48Relevance:true,oldId:d.q.id,id:q.id,evidence:status(d.q),target:currentIds.has(q.id)?'objectif':'preparation'});
          final=trial;changed=true;break;
        }
        if(changed)break;
      }
      if(!changed)break;
    }
    // C5: keep the opening-pass retrieval, but practise a genuine threshold.
    // Two clean examples support a contrast, not a declaration of mastery.
    if(s===4&&errorRate<.2&&final.filter(v=>v.reason==='pertinence_v48').length<budget){
      const donor=final.find(v=>v.id==='SEF-N022-1'&&safeReasons.has(v.reason));
      const old=donor&&byId.get(donor.id);
      if(old&&!weakConcept(old)&&!protectedEntry(old)){
        const past=[...history.values()].flat().filter(r=>metadata(byId.get(r.id))?.concept==='ouv.passe');
        const recentWeak=exercises.some(q=>metadata(q)?.concept==='ouv.passe'&&state.entries?.[q.id]&&weakAnswer(state.entries[q.id])&&state.entries[q.id].lastSession>=s-5);
        if(past.every(r=>!r.weak)&&new Set(past.map(r=>r.family)).size>=2&&!recentWeak){
          const thresholds=['SEF-Q26-M1-002','SEF-Q26-M1-001','SEF-Q400-A-004','SEF-Q400-A-005','SEF-Q400-A-006'];
          const selected=final.map(v=>byId.get(v.id));
          for(const id of thresholds){
            const q=native.find(v=>v.id===id);
            if(!q||metadata(q).concept!=='ouv.passe'||bid(q)!=='Passe'||q.difficulty!==old.difficulty||q.h<9||Math.max(...q.shape)!==5||selected.some(v=>v.id===q.id||family(v)===family(q))||Object.hasOwn(e.lastFamily,family(q))||protectedEntry(q))continue;
            let trial=final.map(v=>v.id===old.id?{id:q.id,kind:'nouveau',reason:'contraste_v48'}:v);
            trial=vp2Admit(trial,state,exercises,options);if(!trial)continue;
            if(allGroups.some(g=>covered(final,g,true)&&!covered(trial,g,true)||covered(final,g,false)&&!covered(trial,g,false)))continue;
            const ordered=logicalOrder(trial.map(v=>({...v,exercise:byId.get(v.id)})),state).map(v=>v.exercise);
            if(!passOrderOK(ordered,s)||!learningOrderOK(ordered,state))continue;
            if(typeof options.observe==='function')options.observe({session:s+1,v48Contrast:true,oldId:old.id,id:q.id,reason:'passe_seuil_c5'});
            final=trial;break;
          }
        }
      }
    }
    // Three exact duplicate pairs from the V43 qualitative audit.
    // These are reviewed semantic contrasts, not blanket equivalence classes.
    // C13: same four spades/three hearts, same Stayman answer, strength irrelevant.
    // C30: 6 HLD support after a third-seat major, suit mirror; retain the
    //      10 H near-threshold case and test fourth-seat Drury if available.
    // C49: Ace of hearts without a diamond control, two indistinguishable
    //      reasoning tasks; a king control is a genuinely different mechanism.
    const pairs=[
      {course:13,ids:['SEF-L43-005','SEF-Q685-B-094'],match:q=>metadata(q).concept==='sa2.stayman.reponse'&&['3♦','3♥','3SA'].includes(bid(q)),reason:'stayman_2sa_contraste'},
      {course:30,ids:['SEF-V4-099-2','SEF-V4-105-2'],match:q=>q.id==='SEF-Q400-B-077',reason:'drury_quatrieme_position'},
      {course:49,ids:['SEF-V483-005','SEF-Q400-D-076'],match:q=>q.id==='SEF-V483-006',reason:'controle_roi_vs_as'}
    ];
    const pair=pairs.find(p=>p.course===s+1);
    if(pair&&errorRate<.2&&final.filter(v=>v.reason==='pertinence_v48').length<budget&&pair.ids.every(id=>final.some(v=>v.id===id))){
      const pairCards=pair.ids.map(id=>byId.get(id));
      if(pairCards.every(q=>q&&!weakConcept(q)&&!protectedEntry(q)&&!recentFailure.has(v48RecallKey(q)))){
        const already=final.map(v=>byId.get(v.id));
        const alternatives=native.filter(q=>pair.match(q)&&currentIds.has(q.id)&&!already.some(v=>v.id===q.id||family(v)===family(q))&&
          !Object.hasOwn(e.lastFamily,family(q))&&!protectedEntry(q)&&q.difficulty<=3&&
          (pair.course!==13||!already.some(v=>metadata(v).concept==='sa2.stayman.reponse'&&bid(v)===bid(q)))&&
          (pair.course!==30||!already.some(v=>metadata(v).concept==='drury.init'&&v.auction.some(a=>a.includes('4e position')))));
        alternatives.sort((a,b)=>a.difficulty-b.difficulty||a.id.localeCompare(b.id));
        let done=false;
        for(const id of pair.ids.slice().reverse()){
          const donor=final.find(v=>v.id===id);
          if(!safeReasons.has(donor.reason))continue;
          for(const q of alternatives){
            if(q.difficulty!==byId.get(id).difficulty)continue;
            let trial=final.map(v=>v.id===id?{id:q.id,kind:'nouveau',reason:'contraste_v48'}:v);
            trial=vp2Admit(trial,state,exercises,options);if(!trial)continue;
            if(allGroups.some(g=>covered(final,g,true)&&!covered(trial,g,true)||covered(final,g,false)&&!covered(trial,g,false)))continue;
            const ordered=logicalOrder(trial.map(v=>({...v,exercise:byId.get(v.id)})),state).map(v=>v.exercise);
            if(!passOrderOK(ordered,s)||!learningOrderOK(ordered,state))continue;
            if(typeof options.observe==='function')options.observe({session:s+1,v48Contrast:true,pair:pair.ids,oldId:id,id:q.id,reason:pair.reason});
            final=trial;done=true;break;
          }
          if(done)break;
        }
      }
    }
    // Audited contrast extension: keep a useful retrieval or a duplicate witness,
    // never infer mastery from a single success or from a related convention.
    const extraContrasts=[{"course":5,"old":"SEF-N005-3","targets":["SEF-N011-2"],"min":3,"delta":0,"tag":"mineure_proche"},{"course":12,"old":"SEF-Q400-A-033","targets":["SEF-V4-009-1","SEF-Q400-A-095"],"min":2,"delta":1,"current":true,"tag":"essai_plutot_que_reponse_mineure"},{"course":30,"old":"SEF-V4-105-2","targets":["SEF-V4-103-1","SEF-Q685-B-149","SEF-Q26-M6-008"],"witness":"SEF-V4-099-2","delta":1,"tag":"drury_seuil_ou_position"},{"course":48,"old":"SEF-Q400-D-072","targets":["SEF-Q400-D-073"],"witness":"SEF-V44-013","delta":0,"tag":"quantitatif_15_contre_16"},{"course":48,"old":"SEF-004-1","targets":["SEF-Q685-B-007","SEF-Q685-B-084","SEF-N021-1","SEF-N021-2","V2-M1-002"],"min":3,"delta":1,"tag":"2sa_mineure_cinquieme"},{"course":48,"old":"SEF-005-1","targets":["SEF-Q685-B-007","SEF-Q685-B-084","SEF-N021-2","SEF-N021-1","V2-M1-002"],"min":3,"delta":1,"tag":"2sa_mineure_cinquieme"},{"course":55,"old":"SEF-007-1","targets":["SEF-V44-003","SEF-Q400-A-020","SEF-L33-005"],"min":3,"delta":0,"tag":"ouverture_majeure_seuil_barrage"},{"course":55,"old":"SEF-Q685-A-009","targets":["SEF-Q685-A-011","SEF-Q26-M1-002","SEF-Q26-M1-001","SEF-Q400-A-004","SEF-Q685-A-013"],"min":3,"delta":0,"tag":"passe_courte_seuil"},{"course":55,"old":"SEF-Q400-A-005","targets":["SEF-Q685-A-011","SEF-Q685-A-013"],"min":3,"delta":0,"tag":"passe_distribution"}];
    if(errorRate<.2&&!final.some(v=>v.reason==='contraste_v48')&&final.filter(v=>v.reason==='pertinence_v48').length<budget){
      const selected=final.map(v=>byId.get(v.id));
      for(const rule of extraContrasts.filter(r=>r.course===s+1)){
        const donor=final.find(v=>v.id===rule.old&&safeReasons.has(v.reason)),old=donor&&byId.get(donor.id);
        if(!old||weakConcept(old)||protectedEntry(old)||recentFailure.has(v48RecallKey(old)))continue;
        const concept=metadata(old).concept;
        const hasRecentWeak=exercises.some(q=>metadata(q)?.concept===concept&&state.entries?.[q.id]&&weakAnswer(state.entries[q.id])&&state.entries[q.id].lastSession>=s-5);
        if(hasRecentWeak)continue;
        if(rule.witness){
          const witness=selected.find(q=>q.id===rule.witness);
          if(!witness||weakConcept(witness)||protectedEntry(witness)||recentFailure.has(v48RecallKey(witness)))continue;
        }else{
          const past=[...history.values()].flat().filter(r=>metadata(byId.get(r.id))?.concept===concept&&bid(byId.get(r.id))===bid(old));
          if(past.some(r=>r.weak)||past.length<rule.min||new Set(past.map(r=>r.family)).size<2||new Set(past.map(r=>r.session)).size<2)continue;
        }
        let done=false;
        for(const id of rule.targets){
          const q=native.find(v=>v.id===id);
          if(!q||q.difficulty<old.difficulty||q.difficulty>old.difficulty+rule.delta||rule.current&&!currentIds.has(q.id)||selected.some(v=>v.id===q.id||family(v)===family(q))||Object.hasOwn(e.lastFamily,family(q))||protectedEntry(q)||weakConcept(q))continue;
          let trial=final.map(v=>v.id===old.id?{id:q.id,kind:'nouveau',reason:'contraste_v48'}:v);
          trial=vp2Admit(trial,state,exercises,options);if(!trial)continue;
          if(allGroups.some(g=>covered(final,g,true)&&!covered(trial,g,true)||covered(final,g,false)&&!covered(trial,g,false)))continue;
          const trialCards=trial.map(v=>byId.get(v.id));
          if(new Set(trialCards.map(family)).size<new Set(selected.map(family)).size||trialCards.filter(openingPass).length>selected.filter(openingPass).length)continue;
          const ordered=logicalOrder(trial.map(v=>({...v,exercise:byId.get(v.id)})),state).map(v=>v.exercise);
          if(!passOrderOK(ordered,s)||!learningOrderOK(ordered,state))continue;
          if(typeof options.observe==='function')options.observe({session:s+1,v48Contrast:true,oldId:old.id,id:q.id,reason:rule.tag});
          final=trial;done=true;break;
        }
        if(done)break;
      }
    }
    if(final.every((v,i)=>v.id===chosen[i].id))return chosen;
    return logicalOrder(final.map(v=>({...v,exercise:byId.get(v.id)})),state).map(v=>({id:v.id,kind:v.kind,reason:v.reason}));
  }
  function select(exercises,state,n=10,options={}){
    const run=o=>{const chosen=selectV47(exercises,state,n,o);return n===10?v48Improve(chosen,exercises,state,o):chosen;};
    if(options.v50Curriculum!==true||!v47CalendarEnabled(options)||n!==10||state.completed<10||state.completed>=65)return run(options);
    const oldEvents=[],newEvents=[],oldOptions={...options,v50Curriculum:false,observe:e=>oldEvents.push(e)};
    const nextOptions={...options,observe:e=>newEvents.push(e)};
    const old=run(oldOptions),candidate=run(nextOptions);
    const map=new Map(exercises.map(q=>[q.id,q])),oldIds=new Set(old.map(x=>x.id)),nextIds=new Set(candidate.map(x=>x.id));
    const keySet=deck=>new Set(deck.map(x=>v47Decision(map.get(x.id))));
    const oldKeys=keySet(old),nextKeys=keySet(candidate),s=state.completed;
    const groups=[...v47Groups(s,oldOptions),...v47Groups(s,{...oldOptions,v47Calendar:false}),...v47DeferredGroups(state,exercises,oldOptions)].filter(g=>!(s===48&&g.origin===undefined&&g.ids.length===1&&g.ids[0]==='V2-M5-038'));
    const protectedReasons=new Set(['rappel_erreur_aide','renforcement_lacune','transfert_contexte','rappel_transfert_v40','couverture_v47','report_v47','preparation_v47','contraste_v39','contraste_v48']);
    const lost=old.filter(x=>!nextIds.has(x.id)&&(protectedReasons.has(x.reason)||state.entries?.[x.id]&&weakAnswer(state.entries[x.id])));
    const lostGroups=groups.filter(g=>{
      const keys=g.ids.map(id=>map.get(id)).filter(Boolean).map(v47Decision);
      return g.ids.some(id=>oldIds.has(id))&&!g.ids.some(id=>nextIds.has(id))||keys.some(k=>oldKeys.has(k))&&!keys.some(k=>nextKeys.has(k));
    });
    const invalid=candidate.filter(x=>!oldIds.has(x.id)&&(!eligibility(map.get(x.id),state,exercises).eligible||!v47CalendarAllowed(map.get(x.id),state,options)));
    if(vp2Gate(state,exercises,options,n)&&old.length!==candidate.length)return candidate.length>old.length?candidate:old;
    const unsafe=old.length!==candidate.length||nextIds.size!==candidate.length||lost.length||lostGroups.length||invalid.length||
      new Set(candidate.map(x=>family(map.get(x.id)))).size<new Set(old.map(x=>family(map.get(x.id)))).size;
    const observe=typeof options.observe==='function'?options.observe:()=>{};
    for(const ev of (unsafe?oldEvents:newEvents))observe(ev);
    if(unsafe)observe({session:s+1,v50CurriculumGuard:true,lost:lost.map(x=>x.id),groups:lostGroups.map(g=>({index:g.index,origin:g.origin})),invalid:invalid.map(x=>x.id)});
    return unsafe?old:candidate;
  }
  function selectV47(exercises,state,n=10,options={}){

    if(!v47CalendarEnabled(options)||state.completed<3||state.completed>=65||n!==10)
      return selectCore(exercises,state,n,options);
    const byId=new Map(exercises.map(q=>[q.id,q]));
    const priorEvents=[],candidateEvents=[];
    const prior=selectCore(exercises,state,n,{...options,v47Calendar:false,observe:e=>priorEvents.push(e)});
    const candidate=selectCore(exercises,state,n,{...options,observe:e=>candidateEvents.push(e)});
    const s=state.completed,oldGroups=v47Groups(s,{...options,v47Calendar:false}),newGroups=v47Groups(s,options);
    const groupKey=g=>JSON.stringify([g.role,g.ids.slice().sort(),g.timing]);
    const common=newGroups.filter(g=>oldGroups.some(h=>groupKey(h)===groupKey(g)));
    const priorIds=new Set(prior.map(x=>x.id)),nextIds=new Set(candidate.map(x=>x.id));
    const protectedReasons=new Set(['rappel_erreur_aide','renforcement_lacune','transfert_contexte','rappel_transfert_v40']);
    const protectedLost=prior.filter(x=>protectedReasons.has(x.reason)&&!nextIds.has(x.id)&&v47CalendarAllowed(byId.get(x.id),state,options));
    const groupLost=common.filter(g=>g.ids.some(id=>priorIds.has(id))&&!g.ids.some(id=>nextIds.has(id)));
    const lostDecision=common.filter(g=>{
      const keys=new Set(g.ids.map(id=>byId.get(id)).filter(Boolean).map(v47Decision));
      return prior.some(x=>keys.has(v47Decision(byId.get(x.id))))&&!candidate.some(x=>keys.has(v47Decision(byId.get(x.id))));
    });
    const unsafe=candidate.length!==prior.length||protectedLost.length||groupLost.length||lostDecision.length;
    const canFallback=prior.every(x=>v47CalendarAllowed(byId.get(x.id),state,options));
    const fallback=unsafe&&canFallback&&(!vp2Gate(state,exercises,options,n)||prior.length>=candidate.length);
    const observe=typeof options.observe==='function'?options.observe:()=>{};
    for(const ev of (fallback?priorEvents:candidateEvents))observe(ev);
    if(unsafe)observe({session:s+1,v47CalendarGuard:true,fallback,protectedLost:protectedLost.map(x=>x.id),groupLost:groupLost.map(g=>g.index),lostDecision:lostDecision.map(g=>g.index)});
    return fallback?prior:candidate;
  }
  // VP2/M01: opt-in orchestrator, only fresh ordinary S4–S65 / 10 questions.
  // The coordinator installs all three pure modules explicitly. No silent fixture.
  const vp2Cache=new WeakMap();
  function vp2Gate(state,exercises,options={},n=10){
    const modules=options.vp2M01||globalThis.QPJBVP2Modules;
    if(!modules||n!==10||options.programme65===false||state.completed<3||state.completed>=65)return null;
    if(!['classify','rankRecall','policy'].every(k=>typeof modules[k]==='function'))throw Error('VP2 M01: missing M02/M03/M04 module');
    let cached=vp2Cache.get(state);
    if(!cached||cached.completed!==state.completed){cached={completed:state.completed,byOptions:new WeakMap()};vp2Cache.set(state,cached);}
    if(cached.byOptions.has(options))return cached.byOptions.get(options);
    const course=state.completed+1, reviews=options.r02ReviewHistory||options.coordR01ReviewHistory||[];
    const history=JSON.parse(JSON.stringify(state));delete history.active;
    const byId=new Map(exercises.map(q=>[q.id,q]));
    const rows=(history.journal||[]).filter(j=>j.mode==='parcours'&&j.session<=state.completed).flatMap(j=>j.answers.map(a=>({...a,session:j.session,mode:'parcours'})));
    const reviewRows=reviews.filter(r=>r.after<=state.completed).flatMap(r=>(r.answers||[]).map(a=>({...a,session:r.after,mode:'revision_generale'})));
    const answered=rows.concat(reviewRows).filter(a=>['correct','wrong'].includes(a.result)).sort((a,b)=>a.session-b.session||(a.mode===b.mode?0:a.mode==='parcours'?-1:1));
    const exact=new Map(),byDecision=new Map();
    for(const a of answered){const q=byId.get(a.id);if(!q)continue;exact.set(a.id,a);const k=v48RecallKey(q);if(!byDecision.has(k))byDecision.set(k,[]);byDecision.get(k).push(a);}
    const nativeEvidence=v48RecallEvidence(history,exercises),eligibilityEvidence=evidence(history,exercises);
    const ctx={course,session:course,exercises,metadataById:prerequis.byId,reviewHistory:reviews,answered,exact,byDecision,
      decisionKey:v48RecallKey,nativeRecallStatus:q=>v48RecallStatus(q,history,nativeEvidence),
      nativeSemantic:q=>coordRoleR02(q,history,reviews)|| (coordRecall(q,history,reviews)?{kind:'revision',reason:coordRecall(q,history,reviews)}:course<40&&r01NewBranch(q,history,reviews)?{kind:'nouveau',reason:'nouveau_qcm'}:null),
      nativePace:difficultyPace(history), eligibility:q=>evaluate(q,history,eligibilityEvidence,options).eligible&&v47CalendarAllowed(q,history,options), options:{difficultyV37:options.difficultyV37===true}};
    const policy=modules.policy(history,ctx);
    if(!policy||![2,3].includes(policy.maxRevisions)||!(policy.targetDifficulty===null||Number.isInteger(policy.targetDifficulty)&&policy.targetDifficulty>=1&&policy.targetDifficulty<=5)||typeof policy.reason!=='string')throw Error('VP2 M01: invalid M04 policy');
    // Even a faulty M04 cannot authorize a third recall without observed failure/help.
    const hasWeak=[...answered,...Object.values(history.entries||{})].some(a=>a.result==='wrong'||a.assisted||a.hadFreeError);
    const cap=Math.min(policy.maxRevisions,hasWeak?3:2), roles=new Map(), ranks=new Map();
    function role(q){
      if(!q)throw Error('VP2 M01: unknown card');
      if(!roles.has(q.id)){
        const r=modules.classify(q,history,ctx);
        if(!r||!['revision','nouveau'].includes(r.kind)||typeof r.reason!=='string'||r.evidence===undefined)throw Error('VP2 M01: invalid M02 role '+q.id);
        // Never present a known exact question as new. Do not mask an erroneous module.
        if(r.kind==='nouveau'&&(exact.has(q.id)||['correct','wrong'].includes(history.entries?.[q.id]?.result)))throw Error('VP2 M01: M02 marked attempted card new '+q.id);
        roles.set(q.id,r);
      }
      return roles.get(q.id);
    }
    function rank(q){
      if(!ranks.has(q.id)){
        const r=modules.rankRecall(q,history,ctx);
        if(!r||!Number.isFinite(r.score)||typeof r.protected!=='boolean'||typeof r.reason!=='string'||!Object.hasOwn(r,'deferUntil'))throw Error('VP2 M01: invalid M03 rank '+q.id);
        ranks.set(q.id,r);
      }
      return ranks.get(q.id);
    }
    function label(row,q){
      const r=role(q),old=row.kind;
      let reason=row.reason;
      if(r.kind==='revision'){
        if(rank(q).protected||history.entries[q.id]&&weakAnswer(history.entries[q.id]))reason='rappel_erreur_aide';
        else if(old!=='revision'||!SELECTION_REASONS.includes(reason))reason=exact.has(q.id)||history.entries[q.id]?'rappel_question':'rappel_nouvelle_situation';
      }else if(old==='revision'||!SELECTION_REASONS.includes(reason))reason='nouveau_qcm';
      return {...row,kind:r.kind,reason};
    }
    const gate={cap,policy,role,rank,label,byId,ctx,history};cached.byOptions.set(options,gate);return gate;
  }
  function vp2OrderFeasible(rows,state,gate){
    const byId=new Map(rows.map(r=>[r.exercise?.id||r.id,r.kind]));
    const cards=rows.map(r=>r.exercise||gate.byId.get(r.id));
    // Any prerequisite edge from a novel card to a recall is incompatible
    // with the mandatory recall prefix, whatever final ordering is used.
    return learningPairs(cards,state).every(([a,b])=>byId.get(a)!=='nouveau'||byId.get(b)!=='revision');
  }
  function vp2Admit(rows,state,exercises,options){
    const gate=vp2Gate(state,exercises,options);
    if(!gate)return rows;
    if(rows.some(row=>gate.role(row.exercise||gate.byId.get(row.id)).evidence.usable===false))return null;
    const result=rows.map(row=>gate.label(row,row.exercise||gate.byId.get(row.id)));
    if(result.length>10||new Set(result.map(x=>x.exercise?.id||x.id)).size!==result.length||result.filter(x=>x.kind==='revision').length>gate.cap||!vp2OrderFeasible(result,state,gate))return null;
    return result;
  }
  function vp2RecallReport(state,exercises,options,chosenIds){
    const gate=vp2Gate(state,exercises,options);if(!gate)return null;
    const selected=new Set(chosenIds),course=state.completed+1,e=evidence(state,exercises);
    const due=eligiblePool(exercises,state,e,options).filter(q=>v47CalendarAllowed(q,state,options)&&gate.role(q).kind==='revision'&&gate.rank(q).protected);
    const debts=due.filter(q=>!selected.has(q.id)).map(q=>{
      const r=gate.rank(q),nextR=5*Math.ceil(course/5),proposal=r.deferUntil;
      const ordinary=Number.isInteger(proposal)&&proposal>course&&proposal<=65&&proposal<=nextR;
      return {id:q.id,decision:gate.ctx.decisionKey(q),reason:r.reason,score:r.score,
        destination:ordinary?{kind:'ordinaire',course:proposal}:{kind:'revision_generale',after:nextR},status:'a_reexaminer_non_garanti'};
    });
    return {course,cap:gate.cap,policy:gate.policy.reason,selected:chosenIds.slice(),deferred:debts};
  }

  function selectCore(exercises,state,n=10,options={}){

    const s=state.completed,limit=clamp(int(n,10),1,20),e=evidence(state,exercises);
    const vp2=vp2Gate(state,exercises,options,limit);
    // Candidate #396 : départage après S20, à score et strate pédagogique identiques.
    const durableSelection=s>=20&&durable?.schema==='QPJB_DURABLE_INTEGRATION_V1'
      ?durable.prepareSelection({history:state,exercises,metadataById:prerequis.byId,nowMs:Date.now()}):null;
    let pool=eligiblePool(exercises,state,e,options).filter(q=>v47CalendarAllowed(q,state,options));
    const pace=options.difficultyV37===true&&s>0?difficultyPace(state):{effective:0,lookahead:0};
    if(options.difficultyV37Pause===true&&pace.effective>0){pace.effective=0;pace.lookahead=0;}
    const accelerated=pace.effective>0,prudent=pace.effective<0;
    // Only the *program composition* window moves, never eligibility or mastery.
    const upcoming=accelerated?v47Program(options).slice(s+1,Math.min(65,s+1+pace.lookahead)):[];
    const aheadIds=new Set(upcoming.flatMap(p=>p.g.filter(g=>['objectif','transition'].includes(g[0])).flatMap(g=>g[1])));
    const aheadConcepts=new Set(exercises.filter(q=>aheadIds.has(q.id)).map(q=>metadata(q).concept));
    const calendarEarly=options.difficultyV37Calendar===true?new Set(pool.filter(q=>!evaluate(q,state,e).eligible).map(q=>q.id)):new Set();
    const paceProofs=accelerated?v37ProofIds(state):new Map();
    const ahead=q=>aheadConcepts.has(metadata(q).concept)&&!e.seen.has(metadata(q).concept)&&metadata(q).stage<=1&&q.difficulty<=3&&metadata(q).requires.every(r=>(paceProofs.get(r.concept)?.size||0)>=r.minExposure);
    const program=options.programme65!==false&&s<65&&limit===10?v47Program(options)[s]:null;
    const pastProgram=program?v47Program(options).slice(0,s):[];
    const recentTen=(state.journal||[]).filter(ev=>ev.mode==='parcours'&&ev.session>s-10&&ev.session<=s);
    const solidRecent=recentTen.length===10&&recentTen.every(ev=>ev.answers.length===10&&ev.answers.every(a=>!weakAnswer(a))); 
    // One introductory bridge in the preceding lesson, only for a clean trajectory.
    // Selection uses the existing eligible pool, never advances a calendar gate.
    const v23Bridge=solidRecent?({31:['V2-M6-013','SEF-V45-001'],32:['SEF-V45-005'],39:['SEF-V45-024'],40:['SEF-Q400-D-048']}[s]||[]):[];

    // V25: narrowly scoped thematic contrasts for autonomous learners. All cards
    // must still pass eligiblePool; no prerequisite or difficulty rule changes.
    const v25Focus=solidRecent&&program?({
      32:['fortes.ouverture'],33:['fortes.relais'],34:['fortes.redemande'],35:['fortes.suite','fortes.redemande'],
      36:['forcing.base','forcing.troisieme'],37:['forcing.quatrieme','forcing.troisieme'],38:['forcing.troisieme','forcing.quatrieme'],
      46:['michaels.defense'],47:['chelem.quantitatif','sa1.seuil','sa2.seuil'],
      49:['chelem.splinter','chelem.blackwood.declenchement','chelem.controles','chelem.cles'],
      50:['chelem.cles','chelem.splinter.variante'],51:['chelem.cles','chelem.blackwood.suite','chelem.blackwood.declenchement']
    }[s]||[]):[];
    const v25Extra=solidRecent?({
      33:['SEF-Q685-D-161','SEF-Q400-D-032'],
      34:['V1-M5-004','SEF-V45-008','SEF-V475-007','V2-M6-019','V2-M6-020','SEF-Q685-D-163','SEF-Q685-D-164','SEF-Q685-D-165'],
      36:['SEF-L17-005','SEF-Q400-D-007','SEF-V411-007','SEF-Q400-D-009'],
      37:['SEF-Q400-D-012','SEF-Q400-D-013','SEF-Q400-D-014','SEF-Q400-D-010','SEF-Q685-D-010','SEF-Q400-D-011','SEF-V480-003'],
      38:['SEF-L17-005','SEF-Q685-D-147','SEF-V480-002','SEF-V480-005','SEF-V480-008','SEF-V480-010','SEF-V480-015','SEF-Q685-D-149','SEF-Q685-D-150','SEF-L17-002','SEF-L17-003','SEF-L17-012','SEF-Q685-D-145','SEF-Q685-D-146','SEF-Q685-D-148','SEF-Q400-D-012','SEF-Q400-D-013','SEF-Q400-D-014'],
      45:['SEF-V44-013'],
      47:['SEF-Q400-D-073','SEF-Q685-D-135','SEF-L40-002','SEF-Q400-D-071','SEF-PN26-M1-035','SEF-L13-018']
    }[s]||[]):[];
    const v26Focus=solidRecent&&program?({"19": ["red.bicolore", "red.bicolore_cher", "second.bicolore_cher"], "23": ["reveil.base", "reveil.deux_faible"], "26": ["sa1.stayman.contre", "sa1.texas.contre"], "41": ["multilandy.reponse", "multilandy.suite", "rubensohl.init"], "54": ["sa.gambling"], "62": ["rubensohl.init", "rubensohl.naturel", "rubensohl.reponse", "rubensohl.suite", "competitif.truscott"], "21": ["reveil.base"], "22": ["reveil.base"]}[s]||[]):[];
    const v26Ids=pool.filter(q=>v26Focus.includes(metadata(q).concept)).map(q=>q.id);
    const v27Focus=solidRecent&&program?({"13": ["sa1.texas_mineur"], "14": ["sa1.texas_mineur.reponse"], "15": ["sa1.texas_mineur.suite"], "24": ["sa1.stayman.contre", "sa1.texas.contre"], "25": ["sa1.stayman.contre", "sa1.texas.contre"], "26": ["sa1.stayman.contre", "sa1.texas.contre"], "30": ["drury.reponse"], "31": ["drury.reponse", "drury.suite"], "34": ["fortes.redemande"], "35": ["fortes.redemande", "fortes.suite"], "46": ["michaels.defense"], "47": ["michaels.defense"], "48": ["michaels.defense"], "63": ["michaels.reveil"], "64": ["chelem.quantitatif.suite", "michaels.reveil"]}[s]||[]):[];
    const v27Ids=pool.filter(q=>v27Focus.includes(metadata(q).concept)).map(q=>q.id);
    // V28: order introductory proofs before the lesson on continuations; never bypass eligibility.
    const v28Groups=solidRecent?({30:[['SEF-V45-001']],31:[['SEF-V45-005']],32:[['SEF-V45-007']],33:[['SEF-Q400-D-032','V1-M5-003','SEF-Q685-D-162']],34:[['V2-M6-019','SEF-V45-008'],['V1-M5-004','V2-M6-020'],['SEF-V475-007','SEF-Q685-D-165']],42:[['SEF-V45-041']],43:[['SEF-V45-047']],44:[['V1-M4-004']],46:[['V1-M4-005'],['V1-M4-003'],['V2-M5-038']],47:[['V2-M5-038','SEF-L09-029']]}[s]||[]):[];
    const currentIds=new Set([...v28Groups.flat(),...(program?.g.filter(g=>!v47CalendarEnabled(options)||!/^report_S/.test(g[2])).flatMap(g=>g[1])||[]),...v25Extra,...v26Ids,...v27Ids]);
    const priorIds=new Set(pastProgram.flatMap(p=>p.g.filter(g=>!v47CalendarEnabled(options)||!/^report_S/.test(g[2])).flatMap(g=>g[1])));
    const permitted=new Set([...currentIds,...priorIds,...v23Bridge]);
    // The existing first two lessons retain their specific hard constraints.
    // Later lessons may reuse previously scheduled candidates (including
    // deferred groups), but never discover a future group as a filler.
    if(program&&s>=2){
      const planned=pool.filter(q=>permitted.has(q.id)||e.seen.get(metadata(q).concept)?.has(q.id));
      const knownBasic=pool.filter(q=>e.seen.has(metadata(q).concept)&&metadata(q).stage===0&&q.difficulty<=2);
      const safe=[...new Map([...planned,...knownBasic,...(accelerated?pool.filter(q=>ahead(q)||(e.seen.has(metadata(q).concept)&&q.difficulty>=2&&q.difficulty<=3)):[])].map(q=>[q.id,q])).values()];
      if(new Set(safe.map(family)).size>=limit)pool=safe;
      else if(new Set(planned.map(family)).size>=limit)pool=planned;
    }
    if(s===1||s===2&&!program){const early=pool.filter(q=>!minorSupport(q)&&(!majorSupport(q)||majorThree(q)));if(new Set(early.map(family)).size>=limit)pool=early;}
    const previous=state.entries||{};
    const passCap=s===0?3:s===2?1:passWeakness(state,e)?2:1;
    const selected=[],ids=new Set(),families=new Set(),themes={},answers={},contexts={},concepts={};
    const curriculum=options?.coherenceM1?.schema==='QPJB_COHERENCE_M1_V1'?options.coherenceM1:null;
    const maintenancePolicy=options?.coherenceM4?.schema==='QPJB_COORDINATOR_M4_V1'?options.coherenceM4:null;
    const atomic=options?.coherenceAtomic?.schema==='QPJB_COORDINATOR_ATOMIC_V1'?options.coherenceAtomic:null;
    const atomicSlots=[];
    let m1Changed=false,m4Changed=false;
    const reportDecision=typeof options?.observe==='function'?options.observe:()=>{};
    const targetByTheme=Object.fromEntries(ROADMAP.map(([t])=>[t,levelFor(state,exercises,t)]));
    const totalRecent=e.recent.length,weakRecent=e.recent.filter(({a})=>weakAnswer(a)).length;
    const decision=q=>V23_DECISIONS[q.id]||null;
    const lastDecision=new Map(), latestExact=new Map();
    if(program&&s>=5){
      const byId=new Map(exercises.map(q=>[q.id,q]));
      for(const ev of state.journal||[]){
        if(ev.mode!=='parcours'||ev.session>s)continue;
        for(const a of ev.answers||[]){
          const q=byId.get(a.id),k=q&&decision(q);
          if(k)lastDecision.set(k,{session:ev.session-1,weak:weakAnswer(a)});
          if(q)latestExact.set(q.id,{session:ev.session-1,weak:weakAnswer(a)});
        }
      }
    }

    const rate=totalRecent?weakRecent/totalRecent:0;
    const profile=rate>=.5?'weak':rate>=.2?'middle':'strong';

    // V17: one late discovery slot, only among already scheduled and fully eligible concepts.
    // Capture before the easy-only pool filter; never lower a native gate.
    const lateCoverage=program&&s>=55&&s<65?pool.filter(q=>!e.seen.has(metadata(q).concept)):[];
    // Les niveaux avancés éligibles ne deviennent pas obligatoires quand
    // l'élève échoue encore souvent. Préférer les variantes élémentaires.
    // Après la phase de découverte, une variante avancée locale peut être
    // rencontrée si ses propres preuves existent et si elle apporte de la nouveauté.
    if(profile==='weak'){
      const easy=pool.filter(q=>q.difficulty<=3);
      const easyFamilies=new Set(easy.map(family));
      const novelEasy=[...easyFamilies].filter(key=>!Object.hasOwn(e.lastFamily,key)).length;
      // Avant l'introduction de toutes les rubriques, ou tant que le
      // réservoir de variantes élémentaires est ample, ne pas accélérer.
      // Les éligibilités avancées restent fondées sur leurs propres preuves.
      if(easyFamilies.size>=limit&&(s<INTRO.chelem||
        novelEasy>Math.max(2*limit,easyFamilies.size/4)))pool=easy;
    }
    const quotas=profile==='weak'?[2,3,4,1]:profile==='middle'?[4,3,2,1]:[5,3,1,1];
    const buckets={discovery:0,maintenance:0,weakness:0,transfer:0};
    // Le rappel par une autre main est un vrai rappel. Réserver les reprises
    // exactes à une fraction de la séance ; ne pas sacrifier la couverture.
    let repeatedFamilies=0,passChosen=0,hardChosen=0;
    const repeatBudget=profile==='weak'?2:profile==='middle'?1:0;
    const passCount=()=>passChosen;
    const mOf=q=>metadata(q);
    const fresh=q=>!previous[q.id];
    const due=q=>previous[q.id]&&previous[q.id].due<=s&&previous[q.id].lastSession<s;
    const bad=q=>previous[q.id]&&weakAnswer(previous[q.id]);
    const weak=q=>bad(q)&&due(q)||!!e.weakConcept[mOf(q).concept];
    const oldTheme=q=>s-(e.lastTheme[q.theme]??(INTRO[q.theme]-1));
    const oldFamily=q=>s-(e.lastFamily[family(q)]??-999);
    const oldConcept=q=>s-(e.lastConcept[mOf(q).concept]??-999);
    const novelFamily=q=>!Object.hasOwn(e.lastFamily,family(q));
    const dueMaintenanceConcepts=new Set(pool.filter(q=>due(q)&&!bad(q)).map(q=>mOf(q).concept));
    const maintenance=q=>due(q)&&!bad(q)||
      (e.seen.has(mOf(q).concept)&&(oldTheme(q)>=5||oldConcept(q)>=5||
        (oldConcept(q)>=3&&dueMaintenanceConcepts.has(mOf(q).concept))));
    const transfer=q=>fresh(q)&&!!e.weakContext[context(q)]&&!e.weakConcept[mOf(q).concept];
    function classify(q){
      if(weak(q))return 'weakness';
      if(maintenance(q))return 'maintenance';
      if(transfer(q))return 'transfer';
      return fresh(q)?'discovery':'maintenance';
    }
    function score(q,category){
      const m=mOf(q),t=q.theme,age=s-INTRO[t],r=previous[q.id];
      // An old saved theme level is preserved; absence of local journal
      // does not magically confer mastery of an unobserved concept.
      // If the new acceleration is unsafe, preserve the native V36 adaptive
      // selection for this lesson. No new calendar exception or increased weight.
      // This keeps the legacy (bounded) complexity preference, not the new pace.
      const nativeFallback=options.difficultyV37===true&&pace.requested>0&&pace.independent<=7;
      const preference=options.difficultyV37===true&&!nativeFallback?(category==='weakness'||bad(q)&&due(q)?Math.min(0,pace.effective):pace.effective):(state.difficultyAdjustment||0);
      const target=clamp((e.localTargets.get(m.concept)||targetByTheme[t]||1)+preference,1,5);
      let value= -(pace.effective&&category!=='weakness'?110:48)*Math.abs(q.difficulty-target)-32*(themes[t]||0)
        -24*(answers[bid(q)]||0)-22*(contexts[context(q)]||0)-25*(concepts[m.concept]||0)
        +Math.min(70,oldTheme(q)*9)+Math.min(35,oldConcept(q)*3);
      if(program&&s>=2&&currentIds.has(q.id))value+=55;
      if(program&&s>=2&&priorIds.has(q.id)&&!e.seen.has(m.concept))value+=65;
      if(!r)value+=55;
      if(novelFamily(q))value+=250;
      if(oldFamily(q)<=2)value-=170;
      else if(oldFamily(q)<=5)value-=85;
      else if(oldFamily(q)<=8)value-=30;
      if(!Object.hasOwn(e.lastTheme,t))value+=age>=3?150:85;
      if(!e.seen.has(m.concept))value+=m.stage<=1?100:25;
      if(FOUNDATIONS.includes(t)&&oldTheme(q)>=5)value+=100;
      if(age<=2&&m.stage<=1)value+=35;
      if(profile==='weak'&&q.difficulty>=3)value-=q.difficulty>=4?170:35;
      if(category==='weakness'){
        value+=Math.min(75,(e.weakConcept[m.concept]||0)*8); if(e.localFragility.has(m.concept)&&novelFamily(q)&&q.difficulty<=target)value+=45;
        // Chez les élèves fragiles, favoriser un rappel à distance courte sans
        // dépasser le budget de reprises ni rendre les erreurs anciennes inéligibles.
        if(bad(q)&&due(q))value+=180+(profile==='weak'&&r&&s-r.lastSession>=3&&s-r.lastSession<=8?100:0);
      }
      if(category==='maintenance'&&due(q)&&!bad(q))value+=40;
      if(category==='transfer')value+=Math.min(60,(e.weakContext[context(q)]||0)*8);
      if(accelerated&&category!=='weakness'&&!weak(q)&&!due(q)){
        if(ahead(q)&&!concepts[m.concept])value+=160;
        if(q.theme==='ouv'&&q.difficulty<=2&&e.proofs.has(m.concept)&&oldConcept(q)<4)value-=180;
      }
      if(prudent&&category!=='weakness'&&q.difficulty>=3)value-=45*Math.abs(pace.effective);
      if(vp2&&vp2.role(q).kind==='revision')value+=Math.max(-100,Math.min(100,vp2.rank(q).score))+(vp2.rank(q).protected?200:0);
      if(vp2&&vp2.policy.targetDifficulty!==null&&vp2.role(q).kind==='nouveau'&&category!=='weakness'){
        // VP3 early pilot: give sustained autonomous success more weight, only in the native admissible pool.
        const earlyChallenge=s>=3&&s<15&&vp2.policy.apply&&vp2.policy.automatic>0&&vp2.policy.effective>0&&vp2.policy.evidence.completeHistory&&vp2.policy.evidence.historicalWeak===0&&!weak(q)&&!e.localFragility.has(m.concept);
        value-=(earlyChallenge?110:12)*Math.abs(q.difficulty-vp2.policy.targetDifficulty);
      }
      return value;
    }
    // S6–20: distinguish a mastered opening rule from a merely unseen hand.
    // Keep lesson objectives, unresolved errors, and genuinely spaced retrieval.
    const openingCore=new Set(['ouv.passe','ouv.mineure','ouv.majeure','ouv.sa1','ouv.sa2']);
    const lessonGoals=new Set(program?.g.filter(g=>['objectif','transition','transfert','réinvestissement'].includes(g[0])&&!/^report_S/.test(g[2])).flatMap(g=>g[1])||[]);
    function consolidatedOpening(q){
      const c=mOf(q).concept,h=e.localHistory.get(c)||[];
      if(!openingCore.has(c)||q.difficulty>2||!h.length||h.at(-1).weak||e.localFragility.has(c)||e.weakConcept[c])return false;
      const lastFailure=h.findLastIndex(r=>r.weak),clean=h.slice(lastFailure+1).filter(r=>!r.weak);
      return new Set(clean.map(r=>r.session)).size>=2&&new Set(clean.map(r=>r.family)).size>=2;
    }
    function choose(list,category,forcedReason,priority=false){
      const moreHard=profile!=='weak'||hardChosen<2||
        !pool.some(v=>v.difficulty<=3&&!ids.has(v.id)&&(!openingPass(v)||passCount()<passCap));
      const recallCount=vp2?selected.filter(v=>v.kind==='revision').length:0;
      const vp2Available=q=>!vp2||(vp2.role(q).evidence.usable!==false&&!(vp2.role(q).kind==='revision'&&vp2.rank(q).reason==='rappel_trop_recent'&&QPJBVP2Recall.vp1DecisionKey(q,v48RecallKey).startsWith('M03:'))&&((vp2.role(q).kind!=='revision'||recallCount<vp2.cap)&&vp2OrderFeasible([...selected,{exercise:q,kind:vp2.role(q).kind}],state,vp2)));
      // Reviewed equivalence: same explicit refusal task, same auction, same H,
      // 12H and 5 Hearts, same level. One recall suffices in this block;
      // a later failure can trigger another recall in a later block.
      const earlyRefusalIds=new Set(['SEF-Q685-A-140','SEF-Q400-A-099','SEF-V486-007']);
      const sameRefusal=(q,v)=>earlyRefusalIds.has(q.id)&&earlyRefusalIds.has(v.id)&&q.h===12&&v.h===12&&q.shape[1]===5&&v.shape[1]===5&&q.difficulty===2&&v.difficulty===2&&q.context===v.context&&v48RecallKey(q)===v48RecallKey(v);
      const repeatedRefusal=q=>vp2&&s>=3&&s<15&&vp2.role(q).kind==='revision'&&selected.some(r=>r.kind==='revision'&&sameRefusal(q,r.exercise));
      const baseAvailable=q=>vp2Available(q)&&!repeatedRefusal(q)&&!ids.has(q.id)&&(!openingPass(q)||passCount()<passCap)&&
        (q.difficulty<=3||moreHard)&&(!calendarEarly.has(q.id)||selected.filter(v=>calendarEarly.has(v.exercise.id)).length<2);
      // Quand le réservoir de familles nouvelles se raréfie, ne pas
      // concentrer la séance dans une seule rubrique si un rappel éligible
      // et de famille distincte permet de conserver la diversité.
      const diversify=s>=65&&Object.values(themes).some(n=>n>=5)&&
        pool.some(q=>baseAvailable(q)&&!families.has(family(q))&&(themes[q.theme]||0)<5);
      const v25Mixed=s===38&&v25Focus.length&&selected.filter(v=>v25Focus.includes(mOf(v.exercise).concept)).length>=8&&
        pool.some(q=>baseAvailable(q)&&!families.has(family(q))&&!v25Focus.includes(mOf(q).concept));
      const available=q=>baseAvailable(q)&&(!diversify||(themes[q.theme]||0)<5)&&(!v25Mixed||!v25Focus.includes(mOf(q).concept)||forcedReason==='rappel_erreur_aide');
      const distinct=q=>available(q)&&!families.has(family(q));
      // Relecture élève : limiter les répétitions identiques à S37 et les
      // ouvertures élémentaires à S55 chez les élèves autonomes. Ne jamais
      // supprimer une remédiation explicite ni bloquer le remplissage.
      const weakRepeat=q=>mOf(q).concept==='forcing.base'&&q.h<10&&/^2[♥♠]$/.test(bid(q));
      const elementary=q=>q.theme==='ouv'&&q.difficulty<=2;
      const limited=q=>forcedReason!=='rappel_erreur_aide'&&(
        s===36&&profile!=='weak'&&weakRepeat(q)&&selected.filter(v=>weakRepeat(v.exercise)).length>=2||
        s===54&&profile==='strong'&&elementary(q)&&selected.filter(v=>elementary(v.exercise)).length>=3||
        s>=60&&profile==='strong'&&q.difficulty<=2&&['ouv','majeur','mineur','sa'].includes(q.theme)&&
          selected.filter(v=>v.exercise.difficulty<=2&&['ouv','majeur','mineur','sa'].includes(v.exercise.theme)).length>=2);
      const redundantOpening=q=>program&&s>=5&&s<20&&forcedReason!=='rappel_erreur_aide'&&
        !lessonGoals.has(q.id)&&consolidatedOpening(q)&&!weak(q)&&
        (oldConcept(q)<12||selected.some(v=>consolidatedOpening(v.exercise)&&!lessonGoals.has(v.exercise.id)));
      let candidates=list.filter(available);
      if(candidates.some(redundantOpening)&&pool.some(q=>distinct(q)&&!redundantOpening(q)&&!limited(q)))candidates=candidates.filter(q=>!redundantOpening(q));
      if(candidates.some(limited)&&pool.some(q=>distinct(q)&&!limited(q)))candidates=candidates.filter(q=>!limited(q));
      if(!candidates.length)return false;
      const unique=candidates.filter(distinct);
      if(unique.length)candidates=unique;
      else if(pool.some(distinct))return false;
      let unseen=candidates.filter(novelFamily);
      const explicitRecall=forcedReason==='rappel_erreur_aide';
      // Do not suppress explicit remediation, first discovery or distributed proof.
      const debt=q=>new Set((e.proofs.get(mOf(q).concept)||[]).map(p=>p.session)).size<2;
      const protectedDecision=q=>explicitRecall||weak(q)||(!e.seen.has(mOf(q).concept)&&!concepts[mOf(q).concept])||
        ((debt(q)||new Set((e.proofs.get(mOf(q).concept)||[]).map(p=>p.family)).size<2&&novelFamily(q))&&oldConcept(q)>=3&&!concepts[mOf(q).concept]);
      const redundancy=q=>{
        if(!program||s<10||!solidRecent||protectedDecision(q)||!decision(q))return 0;
        const k=decision(q),past=lastDecision.get(k),exact=latestExact.get(q.id);
        let n=selected.filter(v=>decision(v.exercise)===k).length*440;
        if(past&&!past.weak&&s-past.session<=3)n+=220;
        if(exact&&!exact.weak)n+=160;
        return n;
      };
      if(!explicitRecall&&s>=10&&solidRecent){
        const localRepeat=q=>decision(q)&&selected.some(v=>decision(v.exercise)===decision(q))&&concepts[mOf(q).concept]&&!weak(q);
        const distinctDecision=candidates.filter(q=>!localRepeat(q));
        if(distinctDecision.length)candidates=distinctDecision;
        else if(forcedReason!=='complement_catalogue'&&pool.some(q=>distinct(q)&&!localRepeat(q)&&!limited(q)&&!redundantOpening(q)))return false;
        const min=Math.min(...candidates.map(redundancy));
        if(min===0)candidates=candidates.filter(q=>redundancy(q)===0);
        // V24: never restore an unfiltered repetitive candidate through the old unseen list.
        unseen=candidates.filter(novelFamily);
        if(priority&&!forcedReason&&candidates.every(q=>lessonGoals.has(q.id)&&redundancy(q)>0)){
          const groupConcepts=new Set(candidates.map(q=>mOf(q).concept));
          const contrast=pool.filter(q=>lessonGoals.has(q.id)&&distinct(q)&&!limited(q)&&!redundantOpening(q)&&
            groupConcepts.has(mOf(q).concept)&&redundancy(q)===0&&!localRepeat(q));
          if(contrast.length){candidates=contrast;unseen=candidates.filter(novelFamily);}
        }
      }

      if(unseen.length&&!explicitRecall)candidates=unseen;
      else if(!unseen.length&&!priority&&!explicitRecall&&repeatedFamilies>=repeatBudget&&
        pool.some(q=>distinct(q)&&novelFamily(q)))return false;
      const balanced=candidates.filter(q=>(themes[q.theme]||0)<(s===0?limit:4));
      if(balanced.length)candidates=balanced;
      else if(s>0&&!priority&&pool.some(q=>distinct(q)&&
        (unseen.length?novelFamily(q):true)&&(themes[q.theme]||0)<4))return false;
      // Les trois phases n'interviennent qu'après les filtres existants.
      // Aucun bonus ne peut lever un prérequis, un quota ou un rappel explicite.
      const usePolicy=!explicitRecall&&(s>=20||!priority||(s===1&&forcedReason==='equilibre_ouvertures'));
      const deltas=usePolicy&&typeof sessionPlan.rankPedagogy==='function'?
        new Map(sessionPlan.rankPedagogy({session:s+1,candidates,metadataById:prerequis.byId,
          history:state,selected,category:category||null}).map(r=>[r.id,r.delta])):new Map();
      // #419: only the already filtered native candidates are available to curriculum.
      const m1Context={session:s+1,candidates,metadataById:prerequis.byId,history:state,selected,category:category||null,priority,forcedReason};
      const allowM1=curriculum&&s>=2&&s<65&&!priority&&!forcedReason;
      let rankPool=candidates,m1Deltas=new Map();
      if(allowM1){
        const proposed=curriculum.prefer(m1Context),byId=new Map(candidates.map(q=>[q.id,q]));
        if(Array.isArray(proposed)&&proposed.length&&new Set(proposed.map(q=>q.id)).size===proposed.length&&proposed.every(q=>byId.get(q.id)===q))rankPool=proposed;
        for(const row of curriculum.rank(m1Context)){
          if(byId.has(row.id)&&Number.isFinite(row.delta)&&Math.abs(row.delta)<=100)m1Deltas.set(row.id,row.delta);
        }
      }
      const ranked=rankPool.map(q=>({q,v:score(q,category)+(deltas.get(q.id)||0)+(m1Deltas.get(q.id)||0)-redundancy(q)}));
      ranked.sort((a,b)=>b.v-a.v||hash(a.q.id+'#'+s)-hash(b.q.id+'#'+s)||a.q.id.localeCompare(b.q.id));
      let m1Choice=null,m4Choice=null;
      if(allowM1&&typeof curriculum.compose==='function'&&!m1Changed){
        const flagsById=Object.fromEntries(ranked.map(({q})=>[q.id,{due:!!due(q),bad:!!bad(q),novelFamily:novelFamily(q),firstConcept:!e.seen.has(mOf(q).concept),overdueCore:oldConcept(q)>=5,stage:mOf(q).stage}]));
        const proposed=curriculum.compose({...m1Context,changed:m1Changed,flagsById},ranked);
        const index=proposed?ranked.findIndex(x=>x.q.id===proposed.id):-1;
        if(index>0){m1Choice=proposed;ranked.unshift(...ranked.splice(index,1));m1Changed=true;}
      }
      // Experimental maintenance swaps are constrained to the same native
      // maintenance bucket, with one optional swap, and cannot displace
      // discovery, explicit errors or protected priority selections.
      if(maintenancePolicy&&s>=65&&!m4Changed&&!priority&&!forcedReason&&category==='maintenance'&&ranked.length>1){
        const flagsById=Object.fromEntries(ranked.map(({q})=>[q.id,{due:!!due(q),bad:!!bad(q),novelFamily:novelFamily(q),firstConcept:!e.seen.has(mOf(q).concept),age:oldConcept(q),stage:mOf(q).stage}]));
        const proposed=maintenancePolicy.choose({...m1Context,flagsById,selected,ranked});
        const index=proposed?ranked.findIndex(x=>x.q.id===proposed.id):-1;
        if(index>0){m4Choice=proposed;ranked.unshift(...ranked.splice(index,1));m4Changed=true;}
      }
      // #396: preserve the historical winning pedagogical stratum, not just
      // its numeric score. Cross-concept ties displaced foundational review.
      const stratum=q=>JSON.stringify([q.theme,mOf(q).concept,mOf(q).stage,q.difficulty,
        context(q),bid(q),classify(q),fresh(q),novelFamily(q),oldFamily(q),!!due(q),!!bad(q)]);
      const q=durableSelection&&!explicitRecall&&!priority&&!forcedReason
        ?durable.chooseWithinStratum(ranked,stratum,eligible=>durableSelection.rank({candidates:eligible,selected,category,priority,forcedReason}))
        :ranked[0].q;
      if(m1Choice||m4Choice)reportDecision({session:s+1,actualId:q.id,m1Choice,m4Choice});
      if(atomic&&s>=2&&s<65&&!forcedReason&&['discovery','maintenance'].includes(category)&&
         fresh(q)&&novelFamily(q)&&!due(q)&&!bad(q)){
        const key=v=>JSON.stringify([v.theme,mOf(v).concept,mOf(v).stage,mOf(v).minSession,mOf(v).requires,
         v.difficulty,context(v),bid(v),microKey(v),axisKey(v),classify(v),fresh(v),novelFamily(v),oldFamily(v),!!due(v),!!bad(v)]);
        const rows=ranked.filter(r=>fresh(r.q)&&novelFamily(r.q)&&!due(r.q)&&!bad(r.q)&&
          r.q.theme===q.theme&&r.q.difficulty===q.difficulty).map(r=>({...r,key:key(r.q)}));
        if(rows.length>1&&rows.some(r=>r.q===q))atomicSlots.push({index:selected.length,baseline:q,rows,category,priority});
      }
      const m=mOf(q),cat=category||classify(q);
      ids.add(q.id);families.add(family(q));themes[q.theme]=(themes[q.theme]||0)+1;
      if(!novelFamily(q))repeatedFamilies++;
      if(openingPass(q))passChosen++;
      if(q.difficulty>=4)hardChosen++;
      answers[bid(q)]=(answers[bid(q)]||0)+1;contexts[context(q)]=(contexts[context(q)]||0)+1;
      concepts[m.concept]=(concepts[m.concept]||0)+1;buckets[cat]++;
      const isFresh=fresh(q),isAlternate=isFresh&&cat==='maintenance'&&e.seen.has(m.concept);
      const kind=!isFresh||isAlternate?'revision':'nouveau';
      // La provenance de rappel prime sur le motif de quota/équilibre.
      // Une main inconnue d'une notion jamais exposée reste une découverte.
      const reason=isAlternate?'rappel_nouvelle_situation':!isFresh?
        (due(q)&&bad(q)?'rappel_erreur_aide':'rappel_question'):
        forcedReason||(cat==='weakness'?'renforcement_lacune':
        cat==='transfer'?'transfert_contexte':'nouveau_qcm');
      const row={exercise:q,kind,reason};
      selected.push(vp2?vp2.label(row,q):row);return true;
    }
    function opening(answer,simple=false){
      const options=pool.filter(q=>q.theme==='ouv'&&bid(q)===answer&&(!simple||simplePass(q)));
      return choose(options,'discovery','equilibre_ouvertures',true);
    }
    // Reprise des contraintes #291, mais aucun ordre de réponses imposé.
    if(s===0&&limit>=8){
      const targets=limit===8?['1♣','1♦','1♥','1♠','1SA','1♣','1♦','Passe']:
        limit===9?['1♣','1♦','1♥','1♠','1SA','1♣','1♦','Passe','Passe']:
        ['1♣','1♦','1♥','1♠','1SA','1♣','1♦','Passe','Passe','Passe'];
      for(const answer of targets){
        let candidates=[];
        if(program&&answer==='1♣'){
          const seen=selected.some(v=>bid(v.exercise)===answer);
          candidates=pool.filter(q=>q.theme==='ouv'&&bid(q)===answer&&(seen?q.shape[3]>q.shape[2]:q.shape[3]===3&&q.shape[2]===3));
        }else if(program&&answer==='1♦'){
          const seen=selected.some(v=>bid(v.exercise)===answer);
          candidates=pool.filter(q=>q.theme==='ouv'&&bid(q)===answer&&(seen?q.shape[2]>q.shape[3]:q.shape[2]===4&&q.shape[3]===4));
        }else if(program&&answer==='Passe'&&!selected.some(v=>openingPass(v.exercise)&&v.exercise.h>=10))
          candidates=pool.filter(q=>simplePass(q)&&q.h>=10&&q.shape.every(n=>n>=2&&n<=4));
        if(!candidates.length||!choose(candidates,'discovery','equilibre_ouvertures',true))opening(answer,answer==='Passe');
      }
    }
    if(s===1&&limit>=10){
      if(program){
        for(const [answer,n] of [['1♣',3],['1♦',4]])
          if(!choose(pool.filter(q=>q.theme==='ouv'&&bid(q)===answer&&q.shape[2]===n&&q.shape[3]===n),'discovery','equilibre_ouvertures',true))opening(answer);
      }else{opening('1♣');opening('1♦');}
      const passes=pool.filter(openingPass);
      if(!choose(passes.filter(q=>bad(q)&&due(q)),'weakness','rappel_erreur_aide'))
        choose(passes,'maintenance','equilibre_ouvertures',true);
      for(const lead of ['1♣','1♦']){
        choose(pool.filter(q=>opener(q)===lead&&minorMajor4(q)),'discovery',null,true);
        choose(pool.filter(q=>opener(q)===lead&&minorNotrump(q)),'discovery',null,true);
      }
      for(const lead of ['1♥','1♠'])choose(pool.filter(q=>opener(q)===lead&&majorThree(q)),'discovery',null,true);
      if(selected.length<limit)choose(pool.filter(q=>q.theme==='majeur'&&!majorSupport(q)&&q.difficulty<=2),'discovery',null,true);
    }
    // Garantie de découverte et d'entretien, avant les quotas indicatifs.
    if(s>=2){
      if(vp2)for(let i=0;i<vp2.cap&&selected.length<limit;i++){
        if(!choose(pool.filter(q=>vp2.role(q).kind==='revision'&&vp2.rank(q).protected),'weakness','rappel_erreur_aide',true))break;
      }
      if(vp2&&s===4){
        const first=['SEF-V49-018','SEF-044-1','SEF-N117-1','SEF-Q400-A-052','SEF-Q685-A-099','SEF-Q685-A-100','SEF-Q685-A-101','SEF-N124-1','SEF-V49-037'];
        const reserve=ids=>{if(selected.some(x=>ids.includes(x.exercise.id)))return true;for(const id of ids){if(selected.length<limit&&choose(pool.filter(q=>q.id===id&&vp2.role(q).kind==='nouveau'),'discovery','couverture_v47',true))return true;}return false;};
        reserve(first);
        // M05: same auction, five vs six Hearts (1SA vs 2 Hearts).
        reserve(['SEF-N124-1']);reserve(['SEF-048-1']);
      }
      // Une erreur récente mérite une réponse ciblée sans prendre toute la séance.
      if(selected.length<limit&&buckets.weakness<quotas[2]){
        const recallLimit=profile==='weak'?2:1;
        for(let i=0;i<recallLimit&&selected.length<limit&&repeatedFamilies<Math.max(1,repeatBudget);i++)
          if(!choose(pool.filter(q=>due(q)&&bad(q)),'weakness','rappel_erreur_aide'))break;
      }

      // One early introduction after real error recalls, before generic objectives.
      // A new concept may be introduced only once per lesson by this reservation.
      if(accelerated&&s<20&&selected.length<limit-2){
        choose(pool.filter(q=>calendarEarly.has(q.id)&&ahead(q)&&novelFamily(q)&&!concepts[mOf(q).concept]),'discovery',null,true);
      }
      // The late discovery is subordinate to explicit error recalls. It takes at
      // most one of the ten existing slots, with all native quotas still active.
      if(lateCoverage.length&&selected.length<limit-2)
        choose(lateCoverage.filter(q=>!concepts[mOf(q).concept]),'discovery',null,true);

      // V24: give a single introduction of Gambling a spaced contrast, not
      // three nearly identical follow-ups in the next lesson. Native pool only.
      if(program&&s>=59&&s<65&&solidRecent&&selected.length<limit-2){
        const c='sa.gambling',history=e.localHistory.get(c)||[];
        if(history.length&&new Set(history.map(r=>r.session)).size===1&&s-(e.lastConcept[c]??s)>=5){
          const options=pool.filter(q=>mOf(q).concept===c&&novelFamily(q));
          choose(options,'maintenance',null,true);
        }
      }
      // V20: protect distributed practice even when advanced objectives take
      // six slots. Revisit a concept taught in just one previous lesson,
      // using an eligible new family, rather than a second basic opening.
      if(program&&s>=55&&s<65&&profile==='strong'&&solidRecent&&selected.length<limit-2){
        const debts=[];
        for(const [c,history] of e.localHistory){
          const sessions=new Set(history.map(r=>r.session));
          if(sessions.size!==1||s-history.at(-1).session<5||concepts[c])continue;
          const options=pool.filter(q=>mOf(q).concept===c&&novelFamily(q));
          const fallback=pool.filter(q=>mOf(q).concept===c&&oldFamily(q)>=5&&!weak(q));
          if(options.length||fallback.length)debts.push({c,age:s-history.at(-1).session,options:options.length?options:fallback});
        }
        debts.sort((a,b)=>b.age-a.age||a.c.localeCompare(b.c));
        for(const debt of debts)if(choose(debt.options,'maintenance',null,true))break;
      }

      // V22: one distributed-practice slot for a fragile learner, after explicit
      // error recalls and late discovery, before the thematic fill. A second
      // exposure is not proof of mastery. Never widen the eligible pool.
      if(program&&s>=30&&s<65&&profile==='weak'&&selected.length<limit-2){
        const debts=[];
        for(const [c,history] of e.localHistory){
          const last=history.at(-1), age=s-last.session-1;
          if(new Set(history.map(r=>r.session)).size!==1||age<3||concepts[c])continue;
          const target=Math.min(3,e.localTargets.get(c)||1);
          const options=pool.filter(q=>mOf(q).concept===c&&q.difficulty<=3&&novelFamily(q));
          if(options.length)debts.push({c,age,weak:history.every(r=>r.weak),options:options.filter(q=>q.difficulty<=target),fallback:options});
        }
        debts.sort((a,b)=>Number(b.weak)-Number(a.weak)||b.age-a.age||a.c.localeCompare(b.c));
        for(const debt of debts){
          const cat=debt.weak?'weakness':'maintenance';
          if(choose(debt.options,cat,null,true)||choose(debt.fallback,cat,null,true))break;
        }
      }

      // Retry persistent unresolved errors using a different eligible family.
      const sustained=(state.journal||[]).filter(ev=>ev.mode==='parcours'&&ev.session>s-15&&ev.session<=s);
      const persistent=sustained.length===15&&sustained.every(ev=>ev.answers.length===10)&&sustained.reduce((n,ev)=>n+ev.answers.filter(weakAnswer).length,0)>=83;
      if(program&&s>=20&&s<65&&profile==='weak'&&persistent&&selected.length<limit-2){
        const debts=[];
        for(const [c,history] of e.localHistory){
          const last=history.at(-1), age=s-last.session-1;
          if(age<3||concepts[c]||!last.weak||last.skipped)continue;
          const lastClean=history.findLastIndex(a=>!a.weak);
          const failures=history.slice(lastClean+1).filter(a=>a.weak&&!a.skipped);
          if(failures.length<2)continue;
          const options=pool.filter(q=>mOf(q).concept===c&&q.difficulty<=Math.min(3,e.localTargets.get(c)||1));
          const novel=options.filter(novelFamily);
          const cards=novel.length?novel:[];
          if(cards.length)debts.push({c,age,cards,failures:failures.length});
        }
        debts.sort((a,b)=>b.age-a.age||b.failures-a.failures||a.c.localeCompare(b.c));
        for(const debt of debts)if(choose(debt.cards,'weakness',null,true))break;
      }
      // A two-weak double is not taught completely by minimal answers alone.
      // Retry the contrast only after the two introductory exposures required
      // by the catalogue; no same-session unlock and no eligibility bypass.
      if(program&&s>=23&&s<=27&&selected.length<limit-2&&
         ![...(e.seen.get('contre.deux_faible')||[])].some(id=>exercises.some(q=>q.id===id&&bid(q)==='2SA'))){
        choose(pool.filter(q=>mOf(q).concept==='contre.deux_faible'&&bid(q)==='2SA'&&q.difficulty===3),null,null,true);
      }
      // A missed Rubensohl introduction otherwise waits until S65 and leaves
      // its continuation inaccessible (two distinct introduction IDs required).
      // Retry the notion in a different eligible situation, not the same card.
      if(program&&s>=43&&s<=47&&e.seen.get('rubensohl.init')?.size===1&&
         !selected.some(v=>mOf(v.exercise).concept==='rubensohl.init')&&selected.length<limit-2){
        choose(pool.filter(q=>mOf(q).concept==='rubensohl.init'&&fresh(q)&&novelFamily(q)),null,null,true);
      }
      if(v23Bridge.length&&selected.length<limit-2)
        choose(pool.filter(q=>v23Bridge.includes(q.id)&&!e.seen.has(mOf(q).concept)),null,'transition_v23',true);
      if(program){
        // Native choose() still enforces ID/family diversity, opening Passe
        // caps, local difficulty and scoring. Explicit error recall above wins.
        if(s===33&&v25Focus.length&&selected.length<limit-2)choose(pool.filter(q=>v25Extra.includes(q.id)&&!e.seen.has(mOf(q).concept)),null,null,true);
        if(s===36&&solidRecent&&selected.length<limit-2)choose(pool.filter(q=>q.id==='SEF-Q400-D-009'&&!e.seen.has(mOf(q).concept)),null,null,true);
        if(s===45&&solidRecent&&selected.length<limit-2)choose(pool.filter(q=>v25Extra.includes(q.id)&&!e.seen.has(mOf(q).concept)),null,null,true);
        if(s>=55&&s<64&&solidRecent&&selected.length<limit-2){
          const c='chelem.splinter.variante',h=e.localHistory.get(c)||[];
          if(h.length&&s-h.at(-1).session>=4){
            const distinct=pool.filter(q=>mOf(q).concept===c&&novelFamily(q));
            if(distinct.length)choose(distinct,null,null,true);
            else if(new Set(h.map(r=>r.session)).size===1)choose(pool.filter(q=>mOf(q).concept===c&&oldFamily(q)>=4),null,null,true);
          }
        }
        // V26: theme-first reserve, after explicit error recall and existing introductory bridges.
        if(s===64&&solidRecent&&selected.length<limit-2){
          const c='chelem.blackwood.suite',proofs=e.proofs.get(c)||[];
          if(e.seen.has(c)&&new Set(proofs.map(p=>p.session)).size<2){
            const choices=pool.filter(q=>mOf(q).concept===c&&oldConcept(q)>=5&&!ids.has(q.id));
            if(!choose(choices.filter(novelFamily),'maintenance',null,true))choose(choices,'maintenance',null,true);
          }
        }
        for(const group of v28Groups){
          if(selected.length>=limit-4)break;
          if(!selected.some(v=>group.includes(v.exercise.id)))choose(pool.filter(q=>group.includes(q.id)&&!ids.has(q.id)),null,null,true);
        }
        // V27: explicitly select contrasts and prerequisite bridges, still from the native pool.
        if(v27Focus.length){
          const reserved={13:[['SEF-PN26-M1-011'],['SEF-Q400-B-096','SEF-V482-001'],['SEF-Q26-M2-006','SEF-PN26-M1-012']],14:[['SEF-Q400-B-047','SEF-L37-004']],15:[['SEF-Q400-B-049','SEF-V482-003']],24:[['SEF-L25-001'],['SEF-L25-004']],25:[['SEF-L25-003'],['SEF-Q685-B-057']],26:[['SEF-L25-002','SEF-Q685-B-056'],['SEF-L25-006','SEF-Q685-B-059'],['V2-M2-040','SEF-Q685-B-058'],['SEF-Q685-B-036','SEF-Q685-B-033'],['SEF-Q685-B-044','V2-M2-037'],['SEF-PN26-M1-017','SEF-Q685-B-047']],30:[['SEF-V4-102-1','V2-M6-011','SEF-Q685-B-155']],31:[['SEF-V4-107-3','SEF-Q685-B-169'],['SEF-V484-014','SEF-V484-013'],['SEF-V484-002','SEF-Q400-B-087'],['SEF-L01-F-02'],['SEF-Q400-B-086']],34:[['SEF-V45-007','SEF-Q400-D-031'],['V1-M5-004'],['SEF-Q400-D-032']],35:[['SEF-V45-008','V2-M6-019'],['SEF-V475-007','SEF-Q685-D-165']],45:[['V1-M4-004']],46:[['V1-M4-005'],['V1-M4-003']],47:[['V1-M4-004','V1-M4-003','V1-M4-005']],48:[['V2-M5-038','SEF-L09-029'],['V2-M5-037','SEF-L19-004']]}[s]||[];
          for(const group of (s===47&&v28Groups.length?[]:reserved)){
            if(selected.length>=limit-(s===26?3:4))break;
            if(!selected.some(v=>group.includes(v.exercise.id)))choose(pool.filter(q=>group.includes(q.id)&&!ids.has(q.id)),null,null,true);
          }
          if([63,64].includes(s)){
            const c='michaels.reveil',p=e.proofs.get(c)||[];
            if(new Set(p.map(x=>x.session)).size<2&&selected.length<limit-2)choose(pool.filter(q=>mOf(q).concept===c&&novelFamily(q)&&q.id==='SEF-V44-060'),'maintenance',null,true);
          }
          if(s===64){
            const c='chelem.quantitatif.suite',proofs=e.proofs.get(c)||[];
            if(new Set(proofs.map(p=>p.session)).size<2&&selected.length<limit-2)choose(pool.filter(q=>mOf(q).concept===c&&novelFamily(q)), 'maintenance',null,true);
          }
        }
        if(v26Focus.length){
          const precise=q=>v26Focus.includes(mOf(q).concept)&&(![21,22].includes(s)||q.difficulty<=2&&mOf(q).stage===0&&(s===21?bid(q)==='Passe':bid(q)!=='Passe'))&&(s!==54||q.auction.length>0)&&!(s===26&&/iBridge/i.test(q.explain));
          const count=()=>selected.filter(v=>precise(v.exercise)).length;
          const distinct=q=>!ids.has(q.id)&&!families.has(family(q))&&!selected.some(v=>decision(q)&&decision(v.exercise)===decision(q));
          const nonrecent=q=>{const p=lastDecision.get(decision(q));return !p||p.weak||s-p.session>3;};
          const target=[21,22].includes(s)?1:s===45?1:s===54?3:s===62?2:s===26?3:4;
          // After a first lesson on Gambling, explicitly work the responder, not another opening.
          if(s===54){
            for(const answer of ['Passe','4♣']){
              if(selected.length>=limit-4)break;
              const choices=pool.filter(q=>precise(q)&&q.auction[0].startsWith('Partenaire : 3SA')&&bid(q)===answer&&distinct(q));
              if(!choose(choices.filter(novelFamily),null,null,true))choose(choices,null,null,true);
            }
          }
          if(s===62){for(const prefix of ['rubensohl.','competitif.truscott'])if(selected.length<limit-4)choose(pool.filter(q=>precise(q)&&mOf(q).concept.startsWith(prefix)&&distinct(q)&&novelFamily(q)&&nonrecent(q)&&(prefix==='competitif.truscott'?bid(q)==='2SA':mOf(q).concept!=='rubensohl.naturel')),null,null,true);}
          if(s===23){for(const answer of ['Contre','1SA'])if(selected.length<limit-4)choose(pool.filter(q=>precise(q)&&bid(q)===answer&&distinct(q)&&novelFamily(q)&&nonrecent(q)),null,null,true);}
          while(count()<target&&selected.length<limit-4){
            const candidates=pool.filter(q=>precise(q)&&distinct(q)&&novelFamily(q)&&(s===54||nonrecent(q))&&!(s===23&&selected.some(v=>precise(v.exercise)&&bid(v.exercise)===bid(q))));
            if(!choose(candidates,null,null,true))break;
          }
        }
        let activeGroups=program.g.filter(g=>!/^report_S/.test(g[2])&&['objectif','transition','réinvestissement','transfert'].includes(g[0]));
        if(v25Focus.length){
          // Prefer the actual stated lesson aim, not a recently completed introductory group.
          const byId=new Map(exercises.map(q=>[q.id,q]));
          // Keep existing proof groups except repeat of introductory Michaels in quantitative lesson.
          if(s===47)activeGroups=activeGroups.filter(g=>!g[1].every(id=>byId.has(id)&&mOf(byId.get(id)).concept==='michaels.defense'));
          if(s===49)activeGroups=activeGroups.map(g=>g[1].some(id=>byId.has(id)&&mOf(byId.get(id)).concept==='chelem.cles')?[g[0],g[1].filter(id=>['SEF-V45-050','SEF-V45-055','SEF-V45-051'].includes(id)),g[2]]:g);
          if(s===35)activeGroups=activeGroups.filter(g=>!g[1].every(id=>byId.has(id)&&mOf(byId.get(id)).concept==='fortes.redemande'));
 
        }
        // S60: keep the positive/negative opening contrast, then respond or
        // compete over a two-bid. Avoid a second isomorphic opening ahead of
        // the intended wake-up and counter decisions.
        if(s===59&&profile==='strong'&&solidRecent&&activeGroups.length===10){
          const groups=activeGroups.slice();activeGroups.splice(0,10,...[0,1,8,3,4,6,7,9,2,5].map(i=>groups[i]));
        }
        if(s===64&&profile==='strong'){
          // S65: mixed synthesis of already encountered eligible concepts.
          const areas=[['second.bicolore_cher','red.bicolore_cher','forcing.base','forcing.quatrieme.suite'],
            ['roudi.suite','drury.suite','forcing.troisieme.suite'],
            ['sa1.stayman.contre','sa1.texas.contre','sa2.stayman.suite'],
            ['multilandy.choix','multilandy.reponse','rubensohl.naturel','michaels.defense'],
            ['chelem.blackwood.suite','chelem.blackwood.dame_rois','chelem.quantitatif.suite','chelem.splinter.variante']];
          for(const area of areas){if(selected.length>=limit-3)break;
            choose(pool.filter(q=>area.includes(mOf(q).concept)&&e.seen.has(mOf(q).concept)&&!concepts[mOf(q).concept]&&oldConcept(q)>=2&&q.difficulty>=3),null,null,true);
          }
        }
        const focusWindow=s>=5&&s<20;
        const advancedFocus=s>=20&&s<64&&profile==='strong'&&solidRecent;
        const goalLimit=focusWindow?(profile==='weak'?4:profile==='middle'?6:7):(advancedFocus?6:profile==='weak'?3:profile==='middle'?4:5);
        // One explicit bridge to the next lesson; prerequisites still enforced.
        if(s===10){const alternatives=pool.filter(q=>mOf(q).concept==='fit.2sa'&&bid(q)==='2SA'&&fresh(q)&&novelFamily(q)); if(e.seen.has('fit.2sa')){if(!choose(alternatives,null,null,true))choose(pool.filter(q=>q.id==='SEF-PN26-M1-022'),null,null,true);}else choose(pool.filter(q=>q.id==='SEF-PN26-M1-022'),null,null,true);}
        // V39: reserve actual decisions before a generic group fills the deck.
        // The native pool, independent-family checks and error recalls remain in force.
        if((options.v39EarlyReview===true||options.coherenceFullOrder===true&&options.v39EarlyReview!==false)&&[6,7,10].includes(s)){
          const preferenceIds=['SEF-V412-006','SEF-V413-001','SEF-V418-001','SEF-V420-006'];
          const priorities=s===6?[
            q=>lessonGoals.has(q.id)&&mOf(q).concept==='sa1.stayman.reponse'&&bid(q)==='2♦',
            q=>lessonGoals.has(q.id)&&mOf(q).concept==='sa1.stayman.reponse'&&/^2[♥♠]$/.test(bid(q))
          ]:s===7?[
            q=>lessonGoals.has(q.id)&&mOf(q).concept==='sa1.stayman.suite'&&/^4[♥♠]$/.test(bid(q)),
            q=>lessonGoals.has(q.id)&&mOf(q).concept==='sa1.stayman.suite'&&/^(2SA|3SA)$/.test(bid(q))
          ]:[q=>preferenceIds.includes(q.id)];
          for(const match of priorities){
            if(selected.length>=goalLimit)break;
            if(!selected.some(v=>match(v.exercise)))
              choose(pool.filter(q=>match(q)&&!calendarEarly.has(q.id)&&q.difficulty<=3&&novelFamily(q)),null,null,true);
          }
        }
        // S12: teach opposing decisions, not several copies of a refusal.
        if(s===11){
          const slots=[
            q=>q.id==='SEF-V4-009-1',q=>q.id==='SEF-V4-010-1',
            q=>mOf(q).concept==='fit.2sa'&&bid(q)==='2SA',
            q=>mOf(q).concept==='fit.2sa.suite'&&/^3[♥♠]$/.test(bid(q)),
            q=>mOf(q).concept==='fit.2sa.suite'&&/^4[♥♠]$/.test(bid(q))
          ];
          for(const match of slots){
            if(selected.length>=goalLimit)break;
            if(!selected.some(v=>match(v.exercise)))choose(pool.filter(q=>lessonGoals.has(q.id)&&match(q)&&(!(s===36||s===37)||oldFamily(q)>1)&&(![21,35].includes(s)||!previous[q.id]||previous[q.id].lastSession<s)&&(!v25Focus.length||v25Focus.includes(c(q))||!e.seen.has(c(q)))&&!(v25Focus.length&&s===35&&c(q)==='fortes.redemande'&&bid(q)==='2SA'&&selected.some(v=>c(v.exercise)==='fortes.redemande'))),null,null,true);
          }
        }
        // V25: separate the introductory code from the later key-count practice.
        if(v25Focus.length){
          const slotIds={
            33:[['SEF-V45-006','SEF-Q400-D-027','SEF-Q685-D-019'],['SEF-Q400-D-028'],['SEF-V45-010','SEF-Q400-D-029','SEF-Q685-D-021'],['SEF-V45-011'],['SEF-V45-012'],['SEF-Q685-D-024','SEF-V475-001']],
            34:[['SEF-Q400-D-032','SEF-Q685-D-162','V1-M5-003'],['V1-M5-004']],
            35:[['SEF-Q685-D-031','SEF-Q400-D-034'],['SEF-Q400-D-033'],['SEF-V475-010','SEF-Q685-D-166'],['SEF-V486-025','SEF-Q685-D-168'],['SEF-V45-008','V2-M6-019','SEF-Q685-D-163'],['SEF-V475-007','SEF-Q685-D-165']],
            37:[['SEF-Q26-M6-002','SEF-Q400-D-008'],['SEF-Q400-D-010'],['SEF-Q400-D-012','SEF-V480-003'],['SEF-Q400-D-013','SEF-Q685-D-010']],
            38:[['SEF-L17-002','SEF-Q685-D-145'],['SEF-L17-003','SEF-Q685-D-146'],['SEF-L17-005','SEF-Q685-D-147'],['SEF-V480-002','SEF-V480-008'],['SEF-V480-005','SEF-Q685-D-150','SEF-V480-015'],['SEF-V480-010','SEF-Q685-D-149']],
            47:[['SEF-Q400-D-073'],['SEF-L40-002','SEF-Q685-D-135']],
            49:[['SEF-V45-050'],['SEF-V45-055'],['SEF-Q400-D-079','SEF-Q26-M6-009'],['SEF-Q400-D-080','SEF-Q26-M6-010'],['SEF-Q400-D-093']],
            50:[['SEF-V45-054','SEF-Q400-D-086'],['SEF-PN26-M1-036','SEF-Q400-D-089','SEF-Q685-D-101'],['V1-M6-002']]
          }[s]||[];
          for(const keys of slotIds){if(selected.length>=limit-3)break;
            if(!selected.some(v=>keys.includes(v.exercise.id)))choose(pool.filter(q=>keys.includes(q.id)),null,null,true);
          }
        }
        // V21: targeted contrasts, only for sustained independent success.
        if(advancedFocus){
          const c=q=>mOf(q).concept;
          const is=(concept,answer)=>q=>c(q)===concept&&bid(q)===answer;
          const id=(...keys)=>q=>keys.includes(q.id);
          const slots={
            20:[id('SEF-Q400-C-067'),id('SEF-Q400-C-069'),id('SEF-Q685-C-097')],
            21:[id('SEF-V3-094-1'),id('SEF-Q685-C-095','SEF-V3-091-1'),id('SEF-Q685-C-163','SEF-V3-095-1'),is('barrage.reponse','Passe'),is('barrage.reponse','3♥')],
            22:[is('barrage.reponse','2SA'),q=>c(q)==='barrage.reponse'&&/^4[♥♠]$/.test(bid(q)),q=>c(q)==='barrage.reponse'&&/^3[♦♥]$/.test(bid(q))],
            33:[id('SEF-V45-005','SEF-V45-006','SEF-Q685-D-018'),id('SEF-V45-009','SEF-Q400-D-028'),id('SEF-V45-010'),id('SEF-V45-011'),id('SEF-V45-012')],
            41:[id('SEF-V479-001','SEF-V479-002','SEF-Q400-D-048'),id('SEF-V479-003','SEF-Q400-D-049'),id('SEF-V479-007'),id('SEF-L14-001','SEF-Q26-M2-023'),id('SEF-V486-021')],
            35:[id('SEF-V486-023','SEF-Q400-D-034','SEF-Q685-D-031'),id('SEF-Q400-D-033'),id('SEF-Q400-D-031','SEF-V45-007'),id('SEF-Q685-D-162','V1-M5-003','SEF-Q400-D-032'),id('SEF-Q400-D-003')],
            36:[id('SEF-Q400-D-002'),id('SEF-Q400-D-006'),id('SEF-Q400-D-005'),id('SEF-L17-001')],
            37:[id('SEF-Q685-D-141'),id('SEF-Q26-M6-002','SEF-Q400-D-008'),id('SEF-Q400-D-009'),id('SEF-Q685-D-004','SEF-L17-004'),id('SEF-Q685-D-005','SEF-Q400-D-004')],
            42:[id('SEF-V481-013')],
            43:[is('rubensohl.reponse','3♣'),is('rubensohl.reponse','3♦'),is('rubensohl.reponse','3♠'),is('rubensohl.reponse','3SA'),is('rubensohl.reponse','3♥')],
            53:[id('SEF-Q685-D-032'),id('SEF-L27-004'),id('SEF-Q26-M2-014'),id('SEF-Q400-D-038'),id('V2-M1-013'),id('V2-M1-014')]
          }[s]||[];
          for(const match of slots){
            if(selected.length>=goalLimit)break;
            if(!selected.some(v=>match(v.exercise)))choose(pool.filter(q=>lessonGoals.has(q.id)&&match(q)&&(!(s===36||s===37)||oldFamily(q)>1)&&(![21,35].includes(s)||!previous[q.id]||previous[q.id].lastSession<s)&&(!v25Focus.length||v25Focus.includes(c(q))||!e.seen.has(c(q)))&&!(v25Focus.length&&s===35&&c(q)==='fortes.redemande'&&bid(q)==='2SA'&&selected.some(v=>c(v.exercise)==='fortes.redemande'))),null,null,true);
          }
        }
        let goalCount=selected.filter(v=>activeGroups.some(g=>g[1].includes(v.exercise.id))).length;
        const eligibleFor=g=>pool.filter(q=>g[1].includes(q.id));
        const countGroup=g=>selected.filter(v=>g[1].includes(v.exercise.id)).length;
        // A group never consumes the entire deck just because it has many IDs.
        for(let pass=0;pass<((focusWindow||advancedFocus)?4:2)&&goalCount<goalLimit;pass++){
          for(const g of activeGroups){
            if(selected.length>=limit||goalCount>=goalLimit)break;
            if(countGroup(g)>pass)continue;
            if(g[2]==='apres_trois_cas'&&selected.filter(v=>metadata(v.exercise).concept==='sa1.stayman.reponse').length<3)continue;
            // S25: actual Truscott before negative examples, within native eligibility.
            const group=eligibleFor(g);
            const positiveTruscott=q=>mOf(q).concept==='competitif.truscott'&&bid(q)==='2SA'&&['1♥','1♠'].includes(opener(q));
            if(s===24&&g[1].includes('SEF-V413-012')&&!selected.some(v=>positiveTruscott(v.exercise))&&
                choose(group.filter(positiveTruscott),null,null,true)){goalCount++;continue;}
            // Start the contrast with a confirmed major fit.
            if(s===27&&group.some(q=>mOf(q).concept==='sa2.texas.suite')&&
                !selected.some(v=>mOf(v.exercise).concept==='sa2.texas.suite'&&['4♥','4♠'].includes(bid(v.exercise)))&&
                choose(group.filter(q=>mOf(q).concept==='sa2.texas.suite'&&['4♥','4♠'].includes(bid(q))),null,null,true)){goalCount++;continue;}
            // S28: prefer the opposite conclusion once the same lesson has
            // already provided an example of a confirmed fit.
            if(s===27&&group.some(q=>mOf(q).concept==='sa2.texas.suite')&&
                selected.some(v=>mOf(v.exercise).concept==='sa2.texas.suite'&&bid(v.exercise)!=='Passe')&&
                !selected.some(v=>mOf(v.exercise).concept==='sa2.texas.suite'&&bid(v.exercise)==='Passe')&&
                choose(group.filter(q=>mOf(q).concept==='sa2.texas.suite'&&bid(q)==='Passe'),null,null,true)){goalCount++;continue;}
            const contrastGroup=advancedFocus&&[21,35,36,37,43,53].includes(s)?group.filter(q=>(!(s===36||s===37)||oldFamily(q)>1)&&(![21,35].includes(s)||!previous[q.id]||previous[q.id].lastSession<s)&&!selected.some(v=>mOf(v.exercise).concept===mOf(q).concept&&bid(v.exercise)===bid(q)&&opener(v.exercise)===opener(q))):group;
            const localDistinct=q=>!selected.some(v=>decision(q)&&decision(v.exercise)===decision(q));
            const groupHasNovel=contrastGroup.some(q=>!ids.has(q.id)&&!families.has(family(q))&&localDistinct(q));
            const otherGoal=pool.some(q=>lessonGoals.has(q.id)&&!ids.has(q.id)&&!families.has(family(q))&&localDistinct(q));
            if(s>=10&&solidRecent&&!groupHasNovel&&otherGoal&&contrastGroup.length&&contrastGroup.every(q=>(e.seen.has(mOf(q).concept)||concepts[mOf(q).concept])&&!weak(q)))continue;
            if(s>=10&&solidRecent&&contrastGroup.length&&contrastGroup.every(q=>e.seen.has(mOf(q).concept)&&!weak(q))){
              const recent=q=>{const k=decision(q),p=lastDecision.get(k),ex=latestExact.get(q.id);return !!k&&(selected.some(v=>decision(v.exercise)===k)||p&&!p.weak&&s-p.session<=3||ex&&!ex.weak);};
              const free=q=>!ids.has(q.id)&&!families.has(family(q));
              const ready=contrastGroup.filter(free);
              const other=pool.some(q=>lessonGoals.has(q.id)&&free(q)&&!recent(q));
              const needsProof=q=>!concepts[mOf(q).concept]&&new Set((e.proofs.get(mOf(q).concept)||[]).map(p=>p.session)).size<2&&oldConcept(q)>=3;
              if(ready.length&&ready.every(q=>recent(q)&&!needsProof(q))&&other)continue;
            }
            if(choose(contrastGroup,null,null,true))goalCount++;
          }
        }
        // V24: before unrelated recoveries, try remaining distinct current-theme objectives.
        if(s>=10&&solidRecent&&selected.length<limit-2){
          const recent=q=>{const k=decision(q),p=lastDecision.get(k),ex=latestExact.get(q.id);return !!k&&(selected.some(v=>decision(v.exercise)===k)||p&&!p.weak&&s-p.session<=3||ex&&!ex.weak);};
          let count=selected.filter(v=>lessonGoals.has(v.exercise.id)).length;
          const target=Math.min(goalLimit,lessonGoals.size);
          while(count<target&&selected.length<limit-2){
            const candidates=pool.filter(q=>lessonGoals.has(q.id)&&!recent(q)&&!ids.has(q.id)&&!families.has(family(q))&&!(v25Focus.length&&s===49&&mOf(q).concept==='chelem.cles'&&selected.filter(v=>mOf(v.exercise).concept==='chelem.cles').length>=2));
            if(!choose(candidates,null,null,true))break;
            count++;
          }
        }
        // V25: add a different decision in the lesson theme before unrelated maintenance.
        if(v25Focus.length){
          if(s===47&&selected.length<limit-2&&!selected.some(v=>mOf(v.exercise).concept==='michaels.defense'))choose(pool.filter(q=>mOf(q).concept==='michaels.defense'&&oldConcept(q)>=1&&new Set((e.proofs.get(mOf(q).concept)||[]).map(p=>p.session)).size<2),null,null,true);
          const recent=q=>{const k=decision(q),p=lastDecision.get(k),ex=latestExact.get(q.id);return !!k&&(selected.some(v=>decision(v.exercise)===k)||p&&!p.weak&&s-p.session<=3||ex&&!ex.weak);};
          const inFocus=q=>v25Focus.includes(mOf(q).concept);
          while(selected.filter(v=>inFocus(v.exercise)).length<6&&selected.length<limit-2){
            const candidates=pool.filter(q=>inFocus(q)&&!recent(q)&&novelFamily(q)&&!ids.has(q.id)&&!families.has(family(q))&&!(s===49&&mOf(q).concept==='chelem.cles'&&selected.filter(v=>mOf(v.exercise).concept==='chelem.cles').length>=2));
            if(!choose(candidates,null,null,true))break;
          }
        }
        // Distinguish a direct 5SA quantitative from Blackwood continuations.
        // After the core S53 objectives, retry this simple threshold only if
        // the native catalogue prerequisites allow it. Never add a question.
        if(s>=52&&s<=56&&selected.length<limit-2&&
          ![...(e.seen.get('chelem.quantitatif')||[])].some(id=>exercises.some(q=>q.id===id&&bid(q)==='5SA'))&&
          !selected.some(v=>mOf(v.exercise).concept==='chelem.quantitatif'&&bid(v.exercise)==='5SA')){
          choose(pool.filter(q=>mOf(q).concept==='chelem.quantitatif'&&bid(q)==='5SA'&&q.difficulty===3),null,null,true);
        }
        // At most two explicit previous-lesson recoveries; missing prerequisites
        // remain missing, and no same-session answer can unlock a question.
        const pending=pastProgram.flatMap(p=>p.g.filter(g=>(g[0]==='objectif'||g[0]==='transition')&&(!v47CalendarEnabled(options)||!/^report_S/.test(g[2])))).reverse();
        let recovered=0;
        for(const g of pending){
          if(selected.length>=limit-2||recovered>=2)break;
          if(g[1].some(id=>previous[id]))continue;
          if(choose(eligibleFor(g).filter(q=>!e.seen.has(mOf(q).concept)),null,null,true))recovered++;
        }
        const recallIds=new Set(program.g.filter(g=>g[0]==='rappel').flatMap(g=>g[1]));
        if(selected.length<limit-1){
          // Bridge from an older SA decision to the current forcing sequence:
          // find the right contract from the partner's answer, not the convention's name.
          const bridge=pool.filter(q=>mOf(q).concept==='sa1.stayman.suite'&&e.seen.has(mOf(q).concept)&&!concepts[mOf(q).concept]&&oldConcept(q)>=12&&novelFamily(q));
          if(!(s>=37&&s<=40&&solidRecent&&choose(bridge,'maintenance',null,true)))choose(pool.filter(q=>recallIds.has(q.id)&&e.seen.has(mOf(q).concept)),null,null,true);
        }
      }
      // Réserver au plus une découverte éligible et un rappel fondamental
      // ancien, après le rappel explicite des erreurs.
      if(s>=20&&s<65){
        const core=new Set(['ouv.passe','ouv.mineure','ouv.majeure','ouv.sa1','mineur.base','majeur.base','majeur.soutien','sa1.seuil','red.base']);
        if(selected.length<limit)choose(pool.filter(q=>core.has(mOf(q).concept)&&e.seen.has(mOf(q).concept)&&oldConcept(q)>=8&&!concepts[mOf(q).concept]),'maintenance',null,true);
        if(selected.length<limit)choose(pool.filter(q=>!e.seen.has(mOf(q).concept)&&!concepts[mOf(q).concept]),'discovery',null,true);
      }
      // One in-session delayed retrieval of a concrete neglected notion,
      // after lesson objectives and explicit remediation; never add a card.
      if(program&&s>=27&&s<65&&selected.length<limit){
        const neglected=new Set(['competitif.spoutnik','sa1.texas.contre','sa1.stayman.contre',
          'forcing.checkback','multilandy.reponse','chelem.splinter','chelem.blackwood.dame_rois',
          'roudi.suite','rubensohl.reponse','sa2.texas_mineur.reponse','second.bicolore_cher',
          'forcing.base','fortes.suite','multilandy.choix','rubensohl.naturel','chelem.splinter.variante','roudi.reponse']);
        const ready=pool.filter(q=>{
          const c=mOf(q).concept,history=e.proofs.get(c)||[];
          return neglected.has(c)&&e.seen.has(c)&&!concepts[c]&&oldConcept(q)>=7&&
            novelFamily(q)&&new Set(history.map(p=>p.session)).size<2;
        });
        // Two special families have no unused elementary card after their
        // introduction. Without a second distant success their level-4
        // contrasts stay locked. Revisit only when native eligibility allows.
        const locked=new Set(['sa1.texas.contre','chelem.blackwood.dame_rois','sa1.stayman.contre','roudi.suite','second.bicolore_cher','forcing.base','chelem.splinter.variante']);
        const contrast=pool.filter(q=>{
          const c=mOf(q).concept,known=e.seen.get(c);
          if(!locked.has(c)||!known||concepts[c]||!novelFamily(q)||oldConcept(q)<3)return false;
          const previousAnswers=new Set(exercises.filter(v=>known.has(v.id)).map(bid));
          return !previousAnswers.has(bid(q));
        });
        const secondProof=pool.filter(q=>{
          const c=mOf(q).concept,known=e.seen.get(c),history=e.proofs.get(c)||[];
          return locked.has(c)&&known&&known.has(q.id)&&!concepts[c]&&oldConcept(q)>=7&&
            new Set(history.map(p=>p.session)).size<2&&
            !pool.some(v=>mOf(v).concept===c&&novelFamily(v));
        });
        const legacy=c=>['sa1.texas.contre','chelem.blackwood.dame_rois'].includes(c);
        if(!choose(contrast.filter(q=>legacy(mOf(q).concept)),'maintenance',null,true)&&
           !choose(secondProof.filter(q=>legacy(mOf(q).concept)),'maintenance',null,true)&&
           !choose(ready,'maintenance',null,true)&&s>=40)
          choose(contrast.filter(q=>!legacy(mOf(q).concept)),'maintenance',null,true);
        // Independent basic exposure, without lowering the native gate.
        if(s>=27&&selected.length<limit-2){
          const cands=pool.filter(q=>['sa1.stayman.contre','roudi.suite','second.bicolore_cher','forcing.base','chelem.splinter.variante'].includes(mOf(q).concept)&&
            !concepts[mOf(q).concept]&&oldConcept(q)>=5&&novelFamily(q)&&
            new Set((e.proofs.get(mOf(q).concept)||[]).map(p=>p.session)).size<2&&e.seen.has(mOf(q).concept));
          if(!choose(cands,'maintenance',null,true)){
            choose(secondProof.filter(q=>!legacy(mOf(q).concept)&&!concepts[mOf(q).concept]),'maintenance',null,true);
          }
        }
      }
      const priorities=sessionPlan.priorityThemes({roadmap:ROADMAP,completed:s,lastTheme:e.lastTheme,eligibleThemes:pool.map(q=>q.theme)});
      for(const [t] of priorities){
        if(selected.length>=limit||themes[t])continue;
        const known=Object.hasOwn(e.lastTheme,t);
        const options=pool.filter(q=>q.theme===t&&(known||mOf(q).stage<=1));
        if(known){
          if(!choose(options.filter(q=>e.seen.has(mOf(q).concept)&&novelFamily(q)),'maintenance',null,true))
            if(!choose(options.filter(novelFamily),null,null,true))
              choose(options,null,null,true);
        }else choose(options,'discovery',null,true);
      }

    }
    if(accelerated&&program&&s>=2){
      const budget=Math.min(2,pace.lookahead);
      for(let i=0;i<budget&&selected.length<limit;i++){
        if(!choose(pool.filter(q=>ahead(q)&&!concepts[mOf(q).concept]&&novelFamily(q)),'discovery',null,true))break;
      }
    }
    const order=['discovery','maintenance','weakness','transfer'];
    while(selected.length<limit){
      const cats=order.slice().sort((a,b)=>(quotas[order.indexOf(b)]-buckets[b])-(quotas[order.indexOf(a)]-buckets[a]));
      let ok=false;
      if(s===1)ok=choose(pool.filter(q=>minorMajor4(q)||minorNotrump(q)||majorThree(q)||q.theme==='majeur'&&!majorSupport(q)),'discovery');
      if(!ok)for(const cat of cats){
        if(choose(pool.filter(q=>classify(q)===cat),cat)){ok=true;break;}
      }
      if(!ok)ok=choose(pool,null,'complement_catalogue');
      if(!ok)break;
    }
    let final=selected;
    if(atomic&&selected.length===10&&limit===10){
      const proposed=atomic.choose({session:s+1,history:state,exercises,metadataById:prerequis.byId,selected,slots:atomicSlots});
      if(proposed){
        const slot=atomicSlots.find(x=>x.index===proposed.index&&x.baseline.id===proposed.oldId);
        const row=slot?.rows.find(x=>x.q.id===proposed.id),old=selected[proposed.index]?.exercise;
        if(row&&old===slot.baseline&&row.q!==old&&row.q.theme===old.theme&&
           row.q.difficulty===old.difficulty&&openingPass(row.q)===openingPass(old)){
          let trial=selected.map((v,i)=>i===proposed.index?{...v,exercise:row.q}:v);
          trial=vp2Admit(trial,state,exercises,options);
          if(trial&&new Set(trial.map(v=>v.exercise.id)).size===10&&new Set(trial.map(v=>family(v.exercise))).size===10&&
             passOrderOK(logicalOrder(trial,state).map(v=>v.exercise),s)){
            final=trial;reportDecision({session:s+1,actualId:row.q.id,atomicChoice:proposed});
          }
        }
      }
    }
    // V39 S1–12: repair missing decisions at identical history, after native
    // selection. Never reserve extra slots or widen the eligible pool.
    // Preserve native error recalls, all existing target contrasts, and the
    // last representative of every active objective group.
    if(program&&s>=1&&s<=10&&final.length===limit&&limit===10&&(options.v39EarlyReview===true||options.coherenceFullOrder===true&&options.v39EarlyReview!==false)){
      const c=q=>mOf(q).concept;
      const is=(concept,re)=>q=>c(q)===concept&&re.test(bid(q));
      const firstSA=q=>c(q)==='sa1.seuil'&&q.auction[0]?.startsWith('Partenaire : 1SA')&&q.shape[0]<4&&q.shape[1]<4;
      const goals={
        2:[['fit insuffisant',is('majeur.soutien',/^Passe$/)],['soutien simple',is('majeur.soutien',/^2[♥♠]$/)],['soutien invitant',is('majeur.soutien',/^3[♥♠]$/)],['2SA fitté',is('fit.2sa',/^2SA$/)]],
        3:[['Passe sur 1SA',q=>firstSA(q)&&bid(q)==='Passe'],['invitation 2SA',q=>firstSA(q)&&bid(q)==='2SA'],['manche 3SA',q=>firstSA(q)&&bid(q)==='3SA'],['ouvreur minimum',q=>q.id==='SEF-EDITORIAL-S4-V16-MIN'],['ouvreur maximum',q=>q.id==='SEF-EDITORIAL-S4-V16-MAX']],
        6:[['Stayman sans majeure',is('sa1.stayman.reponse',/^2♦$/)],['Stayman une majeure',is('sa1.stayman.reponse',/^2[♥♠]$/)]],
        7:[['Stayman conclusion fittée',is('sa1.stayman.suite',/^4[♥♠]$/)],['Stayman conclusion sans fit',is('sa1.stayman.suite',/^(2SA|3SA)$/)]],
        10:[['préférence après bicolore économique',q=>['SEF-V412-006','SEF-V413-001','SEF-V418-001','SEF-V420-006'].includes(q.id)]]
      }[s]||[];
      const activeGroups=program.g.filter(g=>['objectif','transition','réinvestissement','transfert'].includes(g[0])&&!/^report_S/.test(g[2]));
      const safeRecent=q=>{
        const h=e.localHistory.get(c(q))||[];
        return q.difficulty<=2&&h.length&&oldConcept(q)<=3&&
          !h.some(r=>r.weak)&&new Set(h.map(r=>r.session)).size>=2&&new Set(h.map(r=>r.family)).size>=3;
      };
      // The exact decision key preserves the role and sequence; S3 support
      // and S4 natural SA are intentionally suit-independent.
      const k=q=>{
        const a=bid(q),co=c(q);
        if(co==='majeur.soutien')return co+'|'+a.replace(/[♥♠]/,'M');
        if(co==='sa1.seuil'&&firstSA(q))return co+'|initial|'+a;
        if(co==='ouv.sa2')return co+'|'+a;
        return co+'|'+q.auction.join('|')+'|'+a;
      };
      const count=(arr,match)=>arr.filter(v=>match(v.exercise)).length;
      const protectedDonor=v=>v.reason==='rappel_erreur_aide'||v.reason==='renforcement_lacune'||v.reason==='transfert_contexte'||weak(v.exercise)||bad(v.exercise)||due(v.exercise);
      const replace=(label,match,extra=false)=>{
        if(!extra&&count(final,match))return;
        const eligible=pool.filter(q=>match(q)&&(lessonGoals.has(q.id)||s===10)&&!final.some(v=>v.exercise.id===q.id)&&!calendarEarly.has(q.id)&&q.difficulty<=3&&novelFamily(q));
        const donors=final.map((v,i)=>({v,i,q:v.exercise})).filter(({v,q})=>{
          if(protectedDonor(v)||calendarEarly.has(q.id)||goals.some(([,m])=>m(q)&&count(final,m)===1))return false;
          const repeated=count(final,x=>k(x)===k(q))>1;
          const outside=!lessonGoals.has(q.id)&&safeRecent(q);
          return repeated||outside;
        }).sort((a,b)=>Number(lessonGoals.has(a.q.id))-Number(lessonGoals.has(b.q.id))||a.q.difficulty-b.q.difficulty||a.i-b.i);
        for(const d of donors){
          for(const q of eligible.slice().sort((a,b)=>score(b,classify(b))-score(a,classify(a))||a.id.localeCompare(b.id))){
            if(openingPass(q)!==openingPass(d.q)||final.some((v,i)=>i!==d.i&&family(v.exercise)===family(q)))continue;
            let trial=final.map((v,i)=>i===d.i?{exercise:q,kind:fresh(q)?'nouveau':'revision',reason:'contraste_v39'}:v);
            trial=vp2Admit(trial,state,exercises,options);if(!trial)continue;
            if(activeGroups.some(g=>count(final,x=>g[1].includes(x.id))>0&&!count(trial,x=>g[1].includes(x.id))))continue;
            if(new Set(trial.map(v=>v.exercise.id)).size!==limit||new Set(trial.map(v=>family(v.exercise))).size!==limit)continue;
            if(!passOrderOK(logicalOrder(trial,state).map(v=>v.exercise),s))continue;
            final=trial;reportDecision({session:s+1,v39EarlyReview:true,label,oldId:d.q.id,id:q.id});return;
          }
        }
        reportDecision({session:s+1,v39EarlyReview:true,label,deferred:true,eligible:eligible.length,donors:donors.length});
      };
      for(const [label,match] of goals)replace(label,match);
      if(s===4&&count(final,is('red.base',/.*/))<6)replace('redemande supplémentaire',is('red.base',/.*/),true);
      // S2: the two opening contrasts were intentionally scheduled. Do not
      // delete them or the first natural responses merely to increase novelty.
    }
    // V40 pilot: course S4–S12 only. Prioritize a different reasoning task,
    // not just a different hand. Work at the same native eligibility/history.
    // Keep an actual unresolved mistake; a weak concept alone is too broad.
    if(program&&s>=3&&s<=11&&limit===10&&final.length===limit&&(options.v40Relevance===true||options.coherenceFullOrder===true&&options.v40Relevance!==false)&&profile!=='weak'&&!prudent){
      const c=q=>mOf(q).concept;
      const key=q=>{
        const co=c(q),a=bid(q),o=opener(q);
        if(co==='sa1.texas'||co==='sa2.texas'){
          const len=Math.max(q.shape[0],q.shape[1]),hl=q.h+Math.max(0,len-4);
          const band=co==='sa1.texas'?(hl<=7?'partielle':hl<=10?'invitation':'manche'):'manche';
          return co+'|'+band;
        }
        if(co==='sa1.stayman.suite'||co==='sa2.stayman.suite'){
          // No major, one major without fit, and two majors are distinct
          // pieces of information even when the final contract is 3SA.
          const reply=(q.auction||[]).filter(t=>/^Partenaire\s*:/.test(t)).at(-1)?.match(/:\s*([23](?:SA|[♣♦♥♠]))/)?.[1]||'';
          const kind=/^[23]♦$/.test(reply)?'aucune':/^[23][♥♠]$/.test(reply)?'une':/^[23]SA$/.test(reply)?'deux':reply;
          return co+'|'+kind+'|'+a.replace(/[♥♠]/,'M');
        }
        if(co==='red.base'&&a==='1SA')return co+'|regulier|1SA';
        if(co==='red.base'&&a==='2SA')return co+'|regulier|2SA';
        if(co==='mineur.soutien'&&minorSupport(q))return co+'|'+a[0];
        if(co==='majeur.base'&&a==='Passe'&&q.h<5)return co+'|Passe-faible';
        if(co==='ouv.passe')return co+'|'+(q.h<=5?'franc':q.h<=8?'faible':q.h<=10?'limite':'frontiere');
        if(co==='ouv.sa1'||co==='ouv.sa2')return co+'|'+a;
        if(co==='sa1.seuil'&&o==='1SA'&&q.auction.length===1){
          // A threshold or length adjustment is a different reasoning task,
          // not merely another hand with the same obvious answer.
          const five=Math.max(q.shape[2],q.shape[3])>=5;
          if(a==='2SA')return co+'|'+a+'|'+(five?'HL':'H');
          if(a==='Passe')return co+'|'+a+'|'+(q.h===7||five&&q.h===6?'frontiere':five?'HL':'franc');
          return co+'|'+a;
        }
        return decision(q)!=null?co+'|'+decision(q):decisionPattern(q,'v40');
      };
      const repairKey=q=>{
        const a=bid(q),o=opener(q);
        if(c(q)==='majeur.base'&&/^1[♥♠]$/.test(o)&&/^2[♣♦♥]$/.test(a)&&a[1]!==o[1])
          return 'majeur.base|2sur1';
        return key(q);
      };
      const history=new Map(),conceptHistory=new Map(),repairHistory=new Map(),byId=new Map(exercises.map(q=>[q.id,q]));
      for(const ev of state.journal||[]){
        if(ev.mode!=='parcours'||ev.session>s)continue;
        for(const a of ev.answers||[]){
          const q=byId.get(a.id);if(!q)continue;
          const row={n:ev.session,weak:weakAnswer(a),q};
          const k=key(q);if(!history.has(k))history.set(k,[]);history.get(k).push(row);
          repairHistory.set(repairKey(q),row);
          const co=c(q);if(!conceptHistory.has(co))conceptHistory.set(co,[]);conceptHistory.get(co).push(row);
        }
      }
      const last=k=>history.get(k)?.at(-1);
      const unresolved=q=>!!last(key(q))?.weak||bad(q);
      const recentSuccess=q=>{const x=last(key(q));return !!x&&!x.weak&&s-x.n<4;};
      const soundConcept=q=>{const h=conceptHistory.get(c(q))||[],i=h.findLastIndex(x=>x.weak),clean=h.slice(i+1);
        return new Set(clean.map(x=>family(x.q))).size>=2&&new Set(clean.map(x=>x.n)).size>=2;};
      const basic=q=>q.difficulty<=2&&/^(ouv\.|mineur\.|majeur\.|sa1\.seuil$)/.test(c(q));
      const trivial=q=>q.difficulty===1&&bid(q)==='Passe'&&q.h<=5;
      const explicit=v=>v.reason==='rappel_erreur_aide'&&bad(v.exercise);
      const repairRelevant=q=>repairHistory.get(repairKey(q))?.weak&&
        !final.some(v=>repairKey(v.exercise)===repairKey(q));
      const goals=program.g.filter(g=>['objectif','transition','réinvestissement','transfert'].includes(g[0])&&!/^report_S/.test(g[2]));
      const goalKeys=new Set(exercises.filter(q=>lessonGoals.has(q.id)).map(key));
      const goal=q=>lessonGoals.has(q.id)||goalKeys.has(key(q))||(s===10&&['SEF-V412-006','SEF-V413-001','SEF-V418-001','SEF-V420-006'].includes(q.id));
      const hasGoal=(arr,g)=>arr.some(v=>g[1].includes(v.exercise.id));
      const countKey=(arr,k)=>arr.filter(v=>key(v.exercise)===k).length;
      const penalty=v=>{
        const q=v.exercise,k=key(q);
        if(explicit(v)||unresolved(q))return 0;
        const duplicate=countKey(final,k)>1;
        const oldBasic=basic(q)&&(recentSuccess(q)||soundConcept(q)||trivial(q));
        // A planned transition to 2SA isn't a reason to repeat an already
        // mastered opening; its role is different from answering 2SA.
        const staleOpening=s>=3&&q.theme==='ouv'&&recentSuccess(q);
        return (duplicate?600:0)+(!goal(q)?220:0)+(oldBasic?160:0)+(staleOpening?320:0)+(trivial(q)&&!goal(q)?100:0);
      };
      for(let round=0;round<6;round++){
        const donors=final.map((v,i)=>({v,i,p:penalty(v)})).filter(x=>x.p>=380).sort((a,b)=>b.p-a.p||a.i-b.i);
        let changed=false;
        for(const {v,i,p} of donors){
          const old=v.exercise;
          const alternatives=pool.filter(q=>(goal(q)||repairRelevant(q))&&!calendarEarly.has(q.id)&&!final.some(x=>x.exercise.id===q.id||family(x.exercise)===family(q))&&
            !countKey(final,key(q))&&fresh(q)&&novelFamily(q)&&(!recentSuccess(q)||repairRelevant(q))&&(!unresolved(q)||repairRelevant(q))&&q.difficulty<=3&&(!trivial(q)||!basic(q)));
          alternatives.sort((a,b)=>(v.reason==='renforcement_lacune'?Number(!!repairRelevant(b))-Number(!!repairRelevant(a)):0)||Number(lessonGoals.has(b.id))-Number(lessonGoals.has(a.id))||Number(e.seen.has(c(a)))-Number(e.seen.has(c(b)))||score(b,classify(b))-score(a,classify(a))||a.id.localeCompare(b.id));
          for(const q of alternatives){
            // Preserve a distinct explicit learning decision except if it is
            // an already successful opening transition or a stale basic recall.
            let trial=final.map((x,j)=>i===j?{exercise:q,kind:repairRelevant(q)?'revision':'nouveau',reason:repairRelevant(q)?'rappel_transfert_v40':'pertinence_v40'}:x);
            trial=vp2Admit(trial,state,exercises,options);if(!trial)continue;
            if(goals.some(g=>hasGoal(final,g)&&!hasGoal(trial,g)&&!g[1].some(id=>byId.has(id)&&key(byId.get(id))===key(q))&&
              !final.some((x,j)=>j!==i&&g[1].some(id=>byId.has(id)&&key(byId.get(id))===key(x.exercise)))&&
              !(old.theme==='ouv'&&recentSuccess(old)&&g[0]==='transition')))continue;
            if(s===5&&c(old)==='sa1.texas'&&
              final.some(x=>c(x.exercise)==='sa1.texas'&&bid(x.exercise)!==bid(old))&&
              !trial.some(x=>c(x.exercise)==='sa1.texas'&&bid(x.exercise)===bid(old)))continue;
            if(trial.filter(x=>openingPass(x.exercise)).length>passCap||!passOrderOK(logicalOrder(trial,state).map(x=>x.exercise),s))continue;
            final=trial;reportDecision({session:s+1,v40Relevance:true,oldId:old.id,id:q.id,penalty:p});changed=true;break;
          }
          if(changed)break;
        }
        if(!changed)break;
      }
    }
    // V47: recover an uncovered current objective only from the native
    // filtered pool. Compare one swap at identical history, and preserve
    // all existing groups, actual remediation, independent first exposures
    // and difficulty ceilings. No change to eligibility or save schema.
    if(program&&s>=3&&s<65&&limit===10&&final.length===limit&&options.coherenceFullOrder===true&&options.v40Relevance!==false&&options.v47Coverage!==false){
      const groups=v47Groups(s,options),byId=new Map(exercises.map(q=>[q.id,q]));
      const matches=groups.map(g=>new Set(g.ids)),groupKeys=groups.map(g=>new Set(g.ids.map(id=>byId.get(id)).filter(Boolean).map(v47Decision)));
      const exact=(arr,i)=>arr.some(v=>matches[i].has(v.exercise.id));
      const represented=(arr,i)=>arr.some(v=>matches[i].has(v.exercise.id)||groupKeys[i].has(v47Decision(v.exercise)));
      const countDecision=(arr,q)=>arr.filter(v=>v47Decision(v.exercise)===v47Decision(q)).length;
      const cleanHistory=new Map();
      for(const ev of state.journal||[])if(ev.mode==='parcours'&&ev.session<=s)for(const a of ev.answers||[]){
        const q=byId.get(a.id);if(!q)continue;
        const k=v47Decision(q);if(!cleanHistory.has(k))cleanHistory.set(k,[]);
        cleanHistory.get(k).push({session:ev.session,family:family(q),weak:weakAnswer(a)});
      }
      const stable=q=>{
        const h=cleanHistory.get(v47Decision(q))||[];
        const after=h.slice(h.findLastIndex(r=>r.weak)+1);
        return new Set(after.map(r=>r.session)).size>=2&&new Set(after.map(r=>r.family)).size>=2;
      };
      const protectedDonor=v=>{
        const q=v.exercise;
        return ['rappel_erreur_aide','renforcement_lacune','transfert_contexte','rappel_transfert_v40'].includes(v.reason)||
          weak(q)||bad(q)||due(q)||calendarEarly.has(q.id)||ahead(q)||
          !e.seen.has(mOf(q).concept);
      };
      const coveredCount=arr=>groups.filter((_,i)=>exact(arr,i)).length;
      const donorPriority=v=>{
        const q=v.exercise,duplicate=countDecision(final,q)>1,offGoal=!lessonGoals.has(q.id)&&!groups.some((_,i)=>groupKeys[i].has(v47Decision(q)));
        if(protectedDonor(v)||['couverture_v47','report_v47'].includes(v.reason))return -1;
        if(!duplicate&&!(offGoal&&stable(q)&&q.difficulty<=3))return -1;
        // A recent independently successful, elementary off-objective
        // reminder or an actual duplicate is a safer donor than a new task.
        return (duplicate?300:0)+(offGoal?200:0)+(q.difficulty<=2?50:0);
      };
      const budgets=profile==='weak'||prudent?1:2;
      const deferred=options.v47Deferred===false?[]:v47DeferredGroups(state,exercises,options);
      let recovered=false,prepared=false;
      const debtExact=(arr,g)=>arr.some(v=>g.ids.includes(v.exercise.id));
      const debtKeys=new Map(deferred.map(g=>[g,new Set(g.ids.map(id=>byId.get(id)).filter(Boolean).map(v47Decision))]));
      const debtRepresented=(arr,g)=>arr.some(v=>debtKeys.get(g).has(v47Decision(v.exercise)));
      for(let round=0;round<budgets;round++){
        const targets=groups.map((g,i)=>({g,i,cards:pool.filter(q=>matches[i].has(q.id)&&!calendarEarly.has(q.id))}))
          .filter(t=>!represented(final,t.i)&&t.cards.length&&t.g.timing!=='apres_trois_cas')
          .sort((a,b)=>Number(b.g.role==='objectif'||b.g.role==='transition')-Number(a.g.role==='objectif'||a.g.role==='transition')||a.cards.length-b.cards.length||a.i-b.i);
        // Current objectives take precedence. At most one deferred group
        // can use the remaining budget, never at the expense of a represented
        // current group, a protected recall or an independent first exposure.
        if(!recovered&&deferred.length){
          const selectedKeys=new Set(final.map(v=>v47Decision(v.exercise)));
          const past=deferred.filter(g=>!g.ids.some(id=>final.some(v=>v.exercise.id===id)||byId.has(id)&&selectedKeys.has(v47Decision(byId.get(id)))))
            .map(g=>({g,i:-1,cards:pool.filter(q=>g.ids.includes(q.id)&&!calendarEarly.has(q.id)),deferred:true}))
            .filter(t=>t.cards.length)
            .sort((a,b)=>a.g.origin-b.g.origin||a.cards.length-b.cards.length||a.g.index-b.g.index);
          targets.push(...past);
        }
        // Use only a spare substitution after current and deferred objectives.
        if(!prepared&&options.v47Preparation!==false&&profile!=='weak'&&!prudent){
          for(const p of v47PreparationTargets(state,exercises,final.map(v=>v.exercise),options,e,pool)){
            targets.push({g:{index:p.index,role:'preparation'},i:-1,cards:pool.filter(q=>p.ids.includes(q.id)),preparation:p});
          }
        }
        const donors=final.map((v,i)=>({v,i,rank:donorPriority(v)})).filter(d=>d.rank>=0).sort((a,b)=>b.rank-a.rank||a.i-b.i);
        let accepted=false;
        for(const target of targets){
          const candidates=target.cards.filter(q=>!final.some(v=>v.exercise.id===q.id||family(v.exercise)===family(q))&&evaluate(q,state,e).eligible)
            .sort((a,b)=>Number(novelFamily(b))-Number(novelFamily(a))||a.difficulty-b.difficulty||score(b,classify(b))-score(a,classify(a))||a.id.localeCompare(b.id));
          for(const d of donors){
            const old=d.v.exercise;
            for(const q of candidates){
              if(q.difficulty>Math.max(3,old.difficulty)||prudent&&q.difficulty>old.difficulty||profile==='weak'&&q.difficulty>3)continue;
              let trial=final.map((v,i)=>i===d.i?{exercise:q,kind:fresh(q)?'nouveau':'revision',reason:target.preparation?'preparation_v47':target.deferred?'report_v47':'couverture_v47'}:v);
              trial=vp2Admit(trial,state,exercises,options);if(!trial)continue;
              if(groups.some((_,i)=>exact(final,i)&&!exact(trial,i)||represented(final,i)&&!represented(trial,i)))continue;
              if(deferred.some(g=>debtExact(final,g)&&!debtExact(trial,g)||debtRepresented(final,g)&&!debtRepresented(trial,g)))continue;
              if(!target.deferred&&!target.preparation&&coveredCount(trial)<=coveredCount(final))continue;
              const cards=trial.map(v=>v.exercise);
              if(new Set(cards.map(q=>q.id)).size!==limit||new Set(cards.map(family)).size<new Set(final.map(v=>family(v.exercise))).size)continue;
              if(cards.filter(openingPass).length>passCap||cards.filter(q=>q.difficulty>=4).length>final.filter(v=>v.exercise.difficulty>=4).length)continue;
              const ordered=logicalOrder(trial,state).map(v=>v.exercise);
              if(!passOrderOK(ordered,s)||!learningOrderOK(ordered,state))continue;
              reportDecision({session:s+1,v47Coverage:true,group:target.g.index,role:target.g.role,oldId:old.id,id:q.id,
                before:coveredCount(final),after:coveredCount(trial),deferredFrom:target.deferred?target.g.origin:null,preparation:target.preparation||null});
              if(target.deferred)recovered=true;
              if(target.preparation)prepared=true;
              final=trial;accepted=true;break;
            }
            if(accepted)break;
          }
          if(accepted)break;
        }
        if(!accepted)break;
      }
    }
    if(vp2&&final.length!==limit){
      const detail={course:s+1,cap:vp2.cap,selected:final.map(x=>x.exercise.id),novelPool:pool.filter(q=>vp2.role(q).kind==='nouveau').length};
      // Allow alternative native calendar branch to attempt selection; start fails closed if both fail.
      reportDecision({vp2M01Infeasible:detail});
    }
    return logicalOrder(final,state).map(v=>({id:v.exercise.id,kind:v.kind,reason:v.reason}));
  }

  // V1.7 : séance complémentaire de 4 à 10 cas distincts selon la couverture
  // réelle du catalogue ; ne jamais fabriquer ou répéter un cas pour remplir.
  // Le parcours principal reste strictement composé de dix QCM.
  // Un besoin doit être confirmé par au moins deux essais : pas de rattrapage
  // déclenché par une erreur isolée ou une classification non auditée.
  // #506 — experimental additive retrieval: never removes a guided question.
  // Opt-in only, after S65, and never competes with evidenced remediation.
  const RECALL_CORE=Object.freeze(['ouv.passe','ouv.mineure','ouv.majeure','ouv.sa1','mineur.base','majeur.base','majeur.soutien','sa1.seuil','red.base']);
  function foundationRecallPlan(state,exercises,pool,e,limit){
    const s=state.completed,byId=new Map(exercises.map(q=>[q.id,q])),last=new Map();
    if(s<65||limit<4||(state.foundationRecalls||[]).some(ev=>ev.session===s+1))return null;
    // Real answered events only; skipped cards and merely proposed plans
    // are not retrieval. No inferred history on legacy saves.
    for(const ev of state.journal||[]){
      if(!['parcours','consolidation'].includes(ev.mode)||!Number.isInteger(ev.session))continue;
      const at=ev.mode==='consolidation'?ev.session-1:ev.session;
      if(at<1||at>s)continue;
      for(const a of ev.answers||[]){
        if(!['correct','wrong'].includes(a.result))continue;
        const q=byId.get(a.id),c=q&&metadata(q)?.concept;
        if(RECALL_CORE.includes(c))last.set(c,Math.max(last.get(c)||0,at));
      }
    }
    for(const ev of state.foundationRecalls||[]){
      const at=ev.session-1;if(!Number.isInteger(at)||at<65||at>s)continue;
      for(const a of ev.answers||[]){
        if(!['correct','wrong'].includes(a.result))continue;
        const q=byId.get(a.id),c=q&&metadata(q)?.concept;
        if(RECALL_CORE.includes(c))last.set(c,Math.max(last.get(c)||0,at));
      }
    }
    const items=[],usedFamilies=new Set();
    const overdue=RECALL_CORE.filter(c=>last.has(c)&&s-last.get(c)>=10)
      .sort((a,b)=>last.get(a)-last.get(b)||a.localeCompare(b));
    for(const c of overdue){
      if(items.length>=Math.min(6,limit))break;
      const proof=e.proofs.get(c)||[];
      if(e.localFragility.has(c)||e.weakConcept[c]||new Set(proof.map(p=>p.family)).size<2||new Set(proof.map(p=>p.session)).size<2)continue;
      const eligible=pool.filter(q=>{
        const m=metadata(q),r=state.entries?.[q.id],assessment=assessmentOf(r||{});
        return m.concept===c&&m.stage<=1&&q.difficulty<=3&&r&&!weakAnswer(r)&&
          assessment?.result==='correct'&&!assessment.assisted&&s-r.lastSession>=10&&!usedFamilies.has(family(q));
      });
      eligible.sort((a,b)=>state.entries[a.id].lastSession-state.entries[b.id].lastSession||a.difficulty-b.difficulty||a.id.localeCompare(b.id));
      const q=eligible[0];if(!q)continue;
      usedFamilies.add(family(q));items.push({id:q.id,target:'foundation:recall'});
    }
    if(items.length<4)return null;
    return {available:true,reason:'foundation-recall',focus:[{kind:'foundation',key:'recall',label:'Rappel des fondamentaux',score:0}],items:logicalOrder(items,state,x=>byId.get(x.id))};
  }
  // #604 final experiment: separate voluntary practice, never changes the
  // ordinary selector or native assessment. The existing foundation log and
  // active/record/finish/export paths are reused without new proof semantics.
  function supplemental604Plan(state,exercises){
    const s=state.completed,events=state.foundationRecalls||[];
    if(state.active||s<65||events.some(ev=>s+1-ev.session<5))return [];
    const e=evidence(state,exercises),pool=eligiblePool(exercises,state,e),
      byId=new Map(exercises.map(q=>[q.id,q])),last=new Map(),used=new Set();
    function observe(ev,at){
      if(at<1||at>s)return;
      for(const a of ev.answers||[]){
        if(!['correct','wrong'].includes(a.result))continue;
        const q=byId.get(a.id),c=q&&metadata(q)?.concept;
        if(RECALL_CORE.includes(c))last.set(c,Math.max(last.get(c)||0,at));
      }
    }
    for(const ev of state.journal||[])if(['parcours','consolidation'].includes(ev.mode))
      observe(ev,ev.mode==='consolidation'?ev.session-1:ev.session);
    for(const ev of events)observe(ev,ev.session-1);
    const targets=RECALL_CORE.filter(c=>last.has(c)&&s-last.get(c)>=8&&e.seen.has(c))
      .sort((a,b)=>last.get(a)-last.get(b)||a.localeCompare(b));
    const items=[];
    for(const c of targets){
      if(items.length>=6)break;
      const proofs=e.proofs.get(c)||[],known=new Set(proofs.map(p=>p.family));
      const eligible=pool.filter(q=>{
        const m=metadata(q);
        return m.concept===c&&m.stage<=1&&q.difficulty<=3&&
          q.difficulty<=(e.localTargets.get(c)||1)&&!used.has(family(q));
      });
      // New family where feasible; else a spaced known family. No synthetic
      // proof or advancement even when answered correctly.
      eligible.sort((a,b)=>Number(known.has(family(a)))-Number(known.has(family(b)))||
        (e.lastFamily[family(a)]??-999)-(e.lastFamily[family(b)]??-999)||
        a.difficulty-b.difficulty||a.id.localeCompare(b.id));
      const q=eligible[0];if(!q)continue;
      used.add(family(q));items.push({id:q.id,target:'foundation:recall'});
    }
    return items.length>=4?logicalOrder(items,state,x=>byId.get(x.id)):[];
  }
  function startSupplemental604(state,exercises){
    if(state.active)return [];
    const items=supplemental604Plan(state,exercises);
    if(!items.length)return [];
    const byId=new Map(exercises.map(q=>[q.id,q]));
    state.active={ids:items.map(x=>x.id),index:0,answers:{},createdAt:state.completed,
      mode:'consolidation',targets:items.map(x=>x.target)};
    return items.map(x=>byId.get(x.id));
  }
  function consolidationPlan(state,exercises,n=10,options={}){
    if(state.active)return {available:false,reason:'session-active',focus:[],items:[]};
    if(state.lastConsolidatedAt===state.completed)return {available:false,reason:'already-consolidated',focus:[],items:[]};
    const limit=clamp(int(n,10),1,10),minFamilies=Math.min(4,limit),s=state.completed;
    let hasEvidence=false;
    const e=evidence(state,exercises),pool=eligiblePool(exercises,state,e);
    const targets=[];
    function collect(records,labels,kind,identify){
      for(const [key,r] of Object.entries(records||{})){
        if(!Object.hasOwn(labels,key)||!r||r.score>-2||r.attempts<2)continue;
        hasEvidence=true;
        const candidates=pool.filter(x=>identify(x)===key);
        if(new Set(candidates.map(family)).size<minFamilies)continue;
        targets.push({kind,key,label:labels[key],score:r.score,candidates});
      }
    }
    collect(state.micros,MICRO_LABELS,'micro',microKey);
    collect(state.axes,AXIS_LABELS,'axis',axisKey);
    targets.sort((a,b)=>a.score-b.score||b.candidates.length-a.candidates.length||
      (a.kind+':'+a.key).localeCompare(b.kind+':'+b.key));
    const focus=targets.slice(0,2);
    if(!focus.length){
      if(options.foundationRecall===true&&!hasEvidence){
        const recall=foundationRecallPlan(state,exercises,pool,e,limit);
        if(recall)return recall;
      }
      return {available:false,reason:hasEvidence?'pool-insufficient':'no-evidenced-weakness',focus:[],items:[]};
    }
    const items=[],usedIds=new Set(),usedFamilies=new Set(),counts={},bids={},contexts={};
    function choose(target){
      let options=target.candidates.filter(x=>!usedIds.has(x.id)&&!usedFamilies.has(family(x)));
      // Le plafond des Passes concerne les séances ordinaires ; une séance
      // explicitement ciblée sur cette faiblesse confirmée garde son rôle.
      if(!(target.kind==='micro'&&target.key==='ouv:passe'))
        options=options.filter(x=>!openingPass(x)||(bids['ouv|Passe']||0)<(passWeakness(state,e)?2:1));
      if(!options.length)return false;
      // Même en consolidation, ne pas aligner trois fois la même décision.
      const diverse=options.filter(x=>(bids[x.theme+'|'+bid(x)]||0)<2);
      if(diverse.length)options=diverse;
      const contextual=options.filter(x=>!opener(x)||(contexts[context(x)]||0)<2);
      if(contextual.length)options=contextual;
      function score(x){
        const rec=(state.entries||{})[x.id];
        const recent=rec?s-rec.lastSession:999;
        return (rec?-35:65)+(recent<=2?-80:recent<=5?-20:0)
          -28*Math.abs(x.difficulty-(e.localTargets.get(metadata(x).concept)||levelFor(state,exercises,x.theme)))
          -16*(counts[x.theme]||0)-22*(bids[x.theme+'|'+bid(x)]||0)
          -11*(contexts[context(x)]||0);
      }
      options.sort((a,b)=>score(b)-score(a)||hash(a.id+'#'+s)-hash(b.id+'#'+s));
      const x=options[0];
      usedIds.add(x.id);usedFamilies.add(family(x));
      counts[x.theme]=(counts[x.theme]||0)+1;
      bids[x.theme+'|'+bid(x)]=(bids[x.theme+'|'+bid(x)]||0)+1;
      contexts[context(x)]=(contexts[context(x)]||0)+1;
      items.push({id:x.id,target:target.kind+':'+target.key});
      return true;
    }
    for(let i=0;i<limit;i++){
      const primary=focus[i%focus.length];
      if(choose(primary))continue;
      if(!focus.some(t=>t!==primary&&choose(t)))break;
    }
    const available=items.length>=minFamilies;
    let ordered=[];
    if(available){
      const exerciseOf=x=>pool.find(q=>q.id===x.id);
      // The standard course still obeys its strict opening-Pass deadlines.
      // An explicitly targeted optional remediation is a different exercise:
      // its selected cards may legitimately contain more Passes than can fit
      // the ordinary lesson's quotas. Preserve the existing order whenever
      // feasible; only retry this specific impossibility, without changing
      // any IDs, prerequisites, learning-order pairs or assessment evidence.
      try{ordered=logicalOrder(items,state,exerciseOf);}
      catch(error){
        if(error?.message!=='QPJB: ordre des Passes impossible'||!focus.some(t=>t.kind==='micro'&&t.key==='ouv:passe'))throw error;
        ordered=logicalOrder(items,state,exerciseOf,{targetedPassConsolidation:true});
      }
    }
    return {available,reason:available?null:'pool-insufficient',
      focus:focus.map(t=>({kind:t.kind,key:t.key,label:t.label,score:t.score})),
      items:ordered};
  }

  // Bilan borné : un résultat de séance, pas une déclaration de maîtrise.
  // Les libellés proviennent uniquement de la taxonomie déjà auditée.
  function focusLabel(target){
    if(typeof target!=='string')return null;
    const p=target.indexOf(':');
    if(p<0)return null;
    const kind=target.slice(0,p),key=target.slice(p+1);
    return kind==='foundation'&&key==='recall'?'Rappel des fondamentaux':
      kind==='micro'&&Object.hasOwn(MICRO_LABELS,key)?MICRO_LABELS[key]:
      kind==='axis'&&Object.hasOwn(AXIS_LABELS,key)?AXIS_LABELS[key]:null;
  }
  function validCounts(raw){
    if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
    const fields=['total','independent','helped','wrong','skipped'];
    if(fields.some(key=>!Number.isInteger(raw[key])||raw[key]<0||raw[key]>20))return null;
    if(raw.independent+raw.helped+raw.wrong+raw.skipped!==raw.total)return null;
    return Object.fromEntries(fields.map(key=>[key,raw[key]]));
  }
  function emptyCounts(total=0){return {total,independent:0,helped:0,wrong:0,skipped:0}}
  function addOutcome(counts,answer){
    if(answer.result==='skipped')counts.skipped++;
    else if(answer.result==='wrong')counts.wrong++;
    else if(answer.result==='correct'){
      if(answer.assisted||answer.hadFreeError)counts.helped++;
      else counts.independent++;
    }
    counts.total++;
  }
  function reportFor(active,atSession){
    const counts=emptyCounts(),parts=new Map();
    for(let i=0;i<active.ids.length;i++){
      const a=active.answers[i];addOutcome(counts,a);
      const tag=active.targets?.[i];
      if(!focusLabel(tag))continue;
      if(!parts.has(tag))parts.set(tag,emptyCounts());
      addOutcome(parts.get(tag),a);
    }
    const byTarget=[...parts].map(([target,counts])=>({target,counts}));
    // Legacy V1.7 focused sessions have no per-question target metadata:
    // publish the observed total only rather than guessing labels.
    return {atSession,counts,parts:byTarget.length&&
      byTarget.reduce((n,x)=>n+x.counts.total,0)===counts.total?byTarget:[]};
  }
  function startConsolidation(state,exercises,options={}){
    // La séance interrompue, qu'elle soit normale ou complémentaire, prime.
    if(state.active)return start(state,exercises);
    const plan=consolidationPlan(state,exercises,10,options);
    if(!plan.available)return [];
    const byId=new Map(exercises.map(x=>[x.id,x]));
    state.active={ids:plan.items.map(x=>x.id),index:0,answers:{},
      createdAt:state.completed,mode:'consolidation',
      targets:plan.items.map(x=>x.target)};
    return state.active.ids.map(id=>byId.get(id));
  }
  // #578 — explicit S1 V5 only for a pristine profile with the dedicated variants.
  // Never rewrite a begun/legacy session or change later adaptive selection.
  const editorialS1Ids=Object.freeze(["SEF-N023-1","SEF-Q685-B-004","SEF-N012-1","SEF-EDITORIAL-S1-V5-04","SEF-PN26-M1-001","SEF-Q400-A-018","SEF-EDITORIAL-S1-V5-07","SEF-Q400-A-010","SEF-EDITORIAL-S1-V5-09","SEF-006-1"]);
  const editorialS1Ready=(state,byId,options)=>state.completed===0&&
    Array.isArray(options.editorialS1V5)&&options.editorialS1V5.join('|')===editorialS1Ids.join('|')&&
    editorialS1Ids.every(id=>byId.has(id));
  // Exact approved path only after independent, error-free completion of
  // every preceding approved session. Other students retain native selection.
  const editorialEarlyDecks=[editorialS1Ids,...[["SEF-PN26-M1-002","SEF-PN26-M1-004","SEF-Q400-A-026","SEF-EDITORIAL-S2-V2-04","SEF-022-1","SEF-028-1","SEF-016-1","SEF-EDITORIAL-S2-V2-08","SEF-V410-022","SEF-PN26-M1-005"],["SEF-PN26-M1-021","SEF-PN26-M1-032","SEF-Q400-A-041","SEF-Q400-A-039","SEF-N074-1","SEF-N076-2","SEF-Q26-M1-012","SEF-N045-1","SEF-V44-010","SEF-PN26-M1-022"],["SEF-002-1","SEF-004-1","SEF-Q400-B-007","SEF-Q400-B-008","SEF-Q400-B-010","SEF-N091-3","SEF-N041-2","SEF-V44-005","SEF-V44-007","SEF-V44-003"],["SEF-044-1","SEF-N107-2","SEF-Q685-A-100","SEF-N124-1","SEF-048-1","SEF-Q400-A-062","SEF-043-1","SEF-V411-006","SEF-V49-036","SEF-050-2"]]];
  const editorialEarlyDecksV13=[editorialS1Ids,...[["SEF-PN26-M1-002","SEF-PN26-M1-004","SEF-Q400-A-026","SEF-EDITORIAL-S2-V2-04","SEF-022-1","SEF-028-1","SEF-016-1","SEF-EDITORIAL-S2-V2-08","SEF-V410-022","SEF-PN26-M1-005"],["SEF-PN26-M1-021","SEF-PN26-M1-032","SEF-027-1","SEF-V44-010","SEF-Q400-A-041","SEF-N074-1","SEF-N076-2","SEF-Q400-A-039","SEF-Q26-M1-012","SEF-N045-1"],["SEF-Q400-B-007","SEF-Q400-B-008","SEF-Q400-B-010","SEF-N091-3","SEF-002-1","SEF-004-1","SEF-V44-005","SEF-V44-006","SEF-V44-007","SEF-V44-003"],["SEF-044-1","SEF-N107-2","SEF-Q685-A-100","SEF-N124-1","SEF-048-1","SEF-Q400-A-062","SEF-043-1","SEF-V49-042","SEF-V49-036","SEF-050-2"]]];
  function editorialEarlyDeck(state,byId,options,exercises){
    const s=state.completed,deck=editorialEarlyDecks[s];
    if(s<1||s>4||!deck||!Array.isArray(options.editorialS1V5)||
       options.editorialS1V5.join('|')!==editorialS1Ids.join('|')||
       (state.difficultyFeedback||[]).some(f=>f.choice!=='same')||state.difficultyAdjustment||
       (state.foundationRecalls||[]).length)return null;
    const history=state.journal||[];
    if(history.length!==s||!history.every((event,i)=>event.mode==='parcours'&&event.session===i+1&&
       Array.isArray(event.answers)&&event.answers.length===10&&event.answers.every((a,j)=>
       (event.answers.every((v,k)=>v.id===editorialEarlyDecks[i][k])||event.answers.every((v,k)=>v.id===editorialEarlyDecksV13[i][k]))&&a.result==='correct'&&!a.assisted&&!a.hadFreeError)))return null;
    const e=evidence(state,exercises);
    return deck.every(id=>byId.has(id)&&evaluate(byId.get(id),state,e).eligible)?deck:null;
  }
  // V42 pilot: reorder only a fresh ten-card course, preserving prerequisites,
  // membership and the historical skill recurrence. Never touch saved decks.
  function v42SpacingOrder(deck,state){
    if(deck.length!==10)return deck;
    const features=deck.map(q=>({concept:metadata(q)?.concept||'',pattern:decisionPattern(q),
      auction:(q.auction||[]).length?JSON.stringify(q.auction.map(v=>String(v).replace(/\s+/g,' ').trim())):'',
      answer:bid(q),theme:q.theme}));
    const required=learningPairs(deck,state).map(([a,b])=>[deck.findIndex(q=>q.id===a),deck.findIndex(q=>q.id===b)]);
    const add=(seq,i)=>{
      const f=features[i];let cost=0,answers=0,triples=0,auctionNear=0,conceptNear=0;
      for(let d=1;d<=Math.min(seq.length,3);d++){
        const l=features[seq[seq.length-d]];
        if(f.auction&&f.auction===l.auction){cost+=[0,180,65,20][d];auctionNear+=4-d;}
        if(f.pattern&&f.pattern===l.pattern)cost+=[0,140,50,15][d];
        if(f.concept&&f.concept===l.concept){cost+=[0,45,12,4][d];conceptNear+=4-d;}
        if(f.answer===l.answer){cost+=[0,500,35,8][d];if(d===1)answers++;}
      }
      if(seq.length>=2&&f.theme===features[seq.at(-1)].theme&&f.theme===features[seq.at(-2)].theme){cost+=100;triples++;}
      return {cost,answers,triples,auctionNear,conceptNear};
    };
    const original=deck.reduce((a,_,i)=>{const v=add(a.seq,i);return {seq:[...a.seq,i],cost:a.cost+v.cost,answers:a.answers+v.answers,triples:a.triples+v.triples,auctionNear:a.auctionNear+v.auctionNear,conceptNear:a.conceptNear+v.conceptNear};},{seq:[],cost:0,answers:0,triples:0,auctionNear:0,conceptNear:0});
    let beam=[{seq:[],mask:0,cost:0,answers:0,triples:0,auctionNear:0,conceptNear:0,move:0}];
    for(let pos=0;pos<deck.length;pos++){
      const next=[];
      for(const node of beam)for(let i=0;i<deck.length;i++){
        if((node.mask&(1<<i))||required.some(([a,b])=>b===i&&!(node.mask&(1<<a))))continue;
        const v=add(node.seq,i);
        if(node.answers+v.answers>original.answers||node.triples+v.triples>original.triples||node.auctionNear+v.auctionNear>original.auctionNear||node.conceptNear+v.conceptNear>original.conceptNear)continue;
        next.push({seq:[...node.seq,i],mask:node.mask|(1<<i),cost:node.cost+v.cost,answers:node.answers+v.answers,triples:node.triples+v.triples,auctionNear:node.auctionNear+v.auctionNear,conceptNear:node.conceptNear+v.conceptNear,move:node.move+Math.abs(i-pos)});
      }
      if(!next.length)return deck;
      next.sort((a,b)=>a.cost-b.cost||a.move-b.move||a.seq.join(',').localeCompare(b.seq.join(',')));
      beam=next.slice(0,128);
    }
    const best=beam[0];return best.cost<original.cost?best.seq.map(i=>deck[i]):deck;
  }
  // Apply once, immediately after constructing a new course. Preserve the
  // selected IDs, reasons, observed history and native theme skill recurrence.
  // V50: compare the decision situation without treating different answers
  // as identical. Natural suit mirrors only; no equivalence claim for conventions.
  const v50Pairs=[
    ['SEF-EDITORIAL-S4-V16-MIN','SEF-EDITORIAL-S4-V16-MAX'],
    ['SEF-048-1','SEF-050-2'],['SEF-048-1','SEF-Q400-A-062'],
    ['SEF-Q400-C-007','SEF-Q400-C-008'],['SEF-Q400-C-062','SEF-Q400-C-063'],
    ['SEF-Q685-B-055','SEF-Q685-B-108'],['V1-M5-004','SEF-V475-007'],
    ['SEF-Q400-D-005','SEF-L17-001'],['SEF-Q400-D-011','SEF-V480-011'],
    ['SEF-Q400-D-011','SEF-Q685-D-149'],['SEF-V481-007','SEF-V481-010'],
    ['SEF-Q685-C-036','SEF-Q685-C-160'],['SEF-L27-004','SEF-Q400-D-038'],
    ['SEF-Q685-B-072','SEF-N145-1']
  ].map(p=>p.slice().sort().join('|'));
  const v50Natural=/^(ouv\.majeure|mineur\.base|mineur\.soutien|majeur\.soutien|majeur\.base|red\.base|red\.bicolore|second\.base|intervenir\.base|apres_inter\.base|reponse_inter\.base|reveil\.base|apres_fit\.base|barrage\.ouverture|barrage\.reponse)$/;
  function v50Situation(q){
    const c=metadata(q)?.concept||'',a=q.auction||[];
    if(!a.length)return '';
    const seq=a.map(v=>String(v).replace(/[\uFE0E\uFE0F]/g,'').trim().replace(/\s+/g,' ')).join('|');
    const variants=[seq];
    if(v50Natural.test(c))for(let mask=1;mask<4;mask++)variants.push(seq.replace(/[♥♠♣♦]/g,k=>({
      '♥':mask&1?'♠':'♥','♠':mask&1?'♥':'♠','♣':mask&2?'♦':'♣','♦':mask&2?'♣':'♦'
    })[k]));
    return c+'|'+variants.sort()[0];
  }
  function v50SpacingMetrics(deck){
    const f=deck.map(q=>({q,answer:bid(q),concept:metadata(q)?.concept||'',pattern:decisionPattern(q),situation:v50Situation(q),
      auction:(q.auction||[]).length?JSON.stringify(q.auction.map(v=>String(v).replace(/\s+/g,' ').trim())):''}));
    const m={answers:0,triples:0,auctionNear:0,conceptNear:0,patternNear:0,mirrorNear:0,auditedNear:0};
    for(let i=0;i<f.length;i++){
      const a=f[i];
      if(i>=2&&a.q.theme===f[i-1].q.theme&&a.q.theme===f[i-2].q.theme)m.triples++;
      for(let d=1;d<=Math.min(3,i);d++){
        const b=f[i-d],w=4-d;
        if(d===1&&a.answer===b.answer)m.answers++;
        if(a.auction&&a.auction===b.auction)m.auctionNear+=w;
        if(a.concept&&a.concept===b.concept)m.conceptNear+=w;
        if(a.pattern&&a.pattern===b.pattern)m.patternNear+=w;
        if(a.situation&&a.situation===b.situation)m.mirrorNear+=w;
        if(v50Pairs.includes([a.q.id,b.q.id].sort().join('|')))m.auditedNear+=w;
      }
    }
    return m;
  }
  function v50SpacingOrder(deck,state){
    if(deck.length!==10||state.completed<3||state.completed>=65)return deck;
    const initial=v50SpacingMetrics(deck),keys=Object.keys(initial);
    const score=m=>12*m.auditedNear+5*m.mirrorNear+2*m.auctionNear+m.conceptNear+m.patternNear;
    let best=deck.slice(),bestMetrics=initial;
    // Local permutations are deterministic, cheap and never sacrifice a V42 metric.
    for(let round=0;round<4;round++){
      let improved=best,im=bestMetrics;
      for(let i=0;i<10;i++)for(let j=0;j<10;j++){
        if(i===j)continue;
        for(const swap of [false,true]){
          if(swap&&j<i)continue;
          const trial=best.slice();
          if(swap)[trial[i],trial[j]]=[trial[j],trial[i]];
          else trial.splice(j,0,trial.splice(i,1)[0]);
          const m=v50SpacingMetrics(trial);
          if(keys.some(k=>m[k]>initial[k])||score(m)>=score(im)||!passOrderOK(trial,state.completed)||!learningOrderOK(trial,state))continue;
          improved=trial;im=m;
        }
      }
      if(improved===best)break;
      best=improved;bestMetrics=im;
    }
    return best;
  }
  function spaceFreshCourseV51(state,exercises,options={},byId=new Map(exercises.map(q=>[q.id,q]))){
    const active=state.active;
    if(!active)return [];
    const ids=active.ids,deck=ids.map(id=>byId.get(id));
    if(options.coherenceFullOrder!==true||options.v42Spacing===false||options.v40Relevance===false||
       state.completed<3||state.completed>=65||active.createdAt!==state.completed||active.index!==0||
       Object.keys(active.answers||{}).length||active.mode==='consolidation'||deck.some(q=>!q)||
       !Array.isArray(active.selection)||active.selection.length!==ids.length)return deck;
    const historical=active.orderReferenceIds||ids;
    const spaced=v42SpacingOrder(deck,state);
    const proposed=(options.v50Spacing===true?v50SpacingOrder(spaced,state):spaced).map(q=>q.id);
    if(!proposed.some((id,i)=>id!==ids[i])||!validOrderReference(historical,proposed)||
       !passOrderOK(proposed.map(id=>byId.get(id)),state.completed)||!learningOrderOK(proposed.map(id=>byId.get(id)),state))return deck;
    const changed=changedOrderThemes(historical,proposed,byId);
    const base=Object.fromEntries(changed.map(t=>[t,state.skills[t]?{...state.skills[t]}:null]));
    if(changed.length&&!validSkillBase(base,state.completed))return deck;
    const choices=new Map(active.selection.map(x=>[x.id,x]));
    if(proposed.some(id=>!choices.has(id)))return deck;
    active.ids=proposed;
    active.selection=proposed.map(id=>choices.get(id));
    delete active.orderReferenceIds;delete active.orderSkillBase;delete active.orderSkillRecordedIds;
    if(proposed.some((id,i)=>id!==historical[i]))active.orderReferenceIds=historical.slice();
    if(changed.length){active.orderSkillBase=base;active.orderSkillRecordedIds=[];}
    return proposed.map(id=>byId.get(id));
  }
  // C02 pilote: familles de decisions explicites, controlees sur le catalogue effectif.
  // Une reponse anterieure est une exposition, jamais une preuve de maitrise.
  const coordDecisionFamilies=Object.freeze({"SEF-033-1":{"key":"sa1.seuil|3SA|reguliere_sans_M4","h":10},"SEF-041-2":{"key":"sa2.seuil|3SA|reguliere_sans_M4","h":5},"SEF-N100-3":{"key":"sa2.seuil|3SA|reguliere_sans_M4","h":6},"SEF-C-002":{"key":"sa1.seuil|3SA|reguliere_sans_M4","h":10},"SEF-C-012":{"key":"sa2.seuil|3SA|reguliere_sans_M4","h":6},"SEF-PN26-M1-024":{"key":"sa2.seuil|3SA|reguliere_sans_M4","h":6},"SEF-Q400-B-010":{"key":"sa1.seuil|3SA|reguliere_sans_M4","h":10},"SEF-Q400-B-015":{"key":"sa2.seuil|3SA|reguliere_sans_M4","h":5},"SEF-Q400-B-016":{"key":"sa2.seuil|3SA|reguliere_sans_M4","h":6},"SEF-Q685-B-010":{"key":"sa1.seuil|3SA|reguliere_sans_M4","h":10},"SEF-Q685-B-017":{"key":"sa2.seuil|3SA|reguliere_sans_M4","h":6},"SEF-Q685-B-018":{"key":"sa2.seuil|3SA|reguliere_sans_M4","h":7},"SEF-Q685-B-020":{"key":"sa2.seuil|3SA|reguliere_sans_M4","h":6},"SEF-Q685-B-088":{"key":"sa1.seuil|3SA|reguliere_sans_M4","h":10},"SEF-N048-3":{"key":"C03|soutien_coeur_minimum_HLD6","h":2},"SEF-Q400-A-043":{"key":"C03|soutien_coeur_minimum_HLD6","h":2},"SEF-PN26-M1-032":{"key":"C03|soutien_coeur_minimum_HLD6","h":1},"SEF-V486-007":{"key":"C03|refus_2SA_fitte_coeur_12H_peu_offensif","h":0},"SEF-Q400-A-099":{"key":"C03|refus_2SA_fitte_coeur_12H_peu_offensif","h":0},"V1-M5-003":{"key":"C03|2D_FM_redemande_2SA_reguliere","h":24},"SEF-Q685-D-162":{"key":"C03|2D_FM_redemande_2SA_reguliere","h":24},"SEF-Q400-D-032":{"key":"C03|2D_FM_redemande_2SA_reguliere","h":26},"SEF-L17-004":{"key":"C03|troisieme_couleur_soutien_3_coeurs","h":0},"SEF-Q400-D-005":{"key":"C03|troisieme_couleur_soutien_3_coeurs","h":0},"SEF-Q685-D-004":{"key":"C03|troisieme_couleur_soutien_3_coeurs","h":0},"SEF-V49-025":{"key":"C03|soutien_ouvreur_2P_passe_6H_fit44","h":0},"SEF-Q400-A-073":{"key":"C03|soutien_ouvreur_2P_passe_6H_fit44","h":0},"SEF-Q685-A-128":{"key":"C03|soutien_ouvreur_2P_passe_6H_fit44","h":0},"SEF-Q685-A-129":{"key":"C03|soutien_ouvreur_2P_passe_6H_fit44","h":0},"SEF-L06-029":{"key":"C03|gambling_rectification_carreau","h":0},"SEF-Q400-D-038":{"key":"C03|gambling_rectification_carreau","h":0},"SEF-Q685-D-034":{"key":"C03|gambling_rectification_carreau","h":0},"SEF-V481-013":{"key":"C03|rubensohl_rectification_trefle_sur_2C","h":0},"SEF-Q400-D-059":{"key":"C03|rubensohl_rectification_trefle_sur_2C","h":0},"SEF-Q685-D-069":{"key":"C03|rubensohl_rectification_trefle_sur_2C","h":0},"SEF-V4-025-2":{"key":"C03|soutien_intervention_coeur_6H","h":2},"SEF-Q400-C-014":{"key":"C03|soutien_intervention_coeur_6H","h":1},"SEF-PN26-M1-034":{"key":"R01|stayman_2sa_une_M4_manche","h":5},"SEF-Q400-B-039":{"key":"R01|stayman_2sa_une_M4_manche","h":5},"SEF-N101-3":{"key":"R01|stayman_2sa_une_M4_manche","h":7},"SEF-N102-2":{"key":"R01|stayman_2sa_une_M4_manche","h":7},"SEF-Q26-M2-007":{"key":"R01|texas_2sa_six_piques_manche","h":0},"SEF-Q400-B-042":{"key":"R01|texas_2sa_six_piques_manche","h":0},"SEF-049-1":{"key":"R01|1P_1SA_NF_bicolore_economique","h":0},"SEF-Q685-A-122":{"key":"R01|1P_1SA_NF_bicolore_economique","h":0},"SEF-L43-005":{"key":"R01|reponse_3P_stayman_2sa","h":0},"SEF-PN26-M1-009":{"key":"R01|reponse_3P_stayman_2sa","h":0},"SEF-Q400-B-092":{"key":"R01|reponse_3P_stayman_2sa","h":0},"SEF-Q685-B-093":{"key":"R01|reponse_3P_stayman_2sa","h":0},"SEF-Q685-B-094":{"key":"R01|reponse_3P_stayman_2sa","h":0},"SEF-Q685-B-095":{"key":"R01|reponse_3P_stayman_2sa","h":0},"V2-M2-001":{"key":"R01|passe_3H_4coeurs_2sa","h":0},"SEF-Q400-B-018":{"key":"R01|passe_3H_4coeurs_2sa","h":0},"SEF-V45-001":{"key":"R01|ouverture_2C_22H_reguliere","h":0},"SEF-Q400-D-021":{"key":"R01|ouverture_2C_22H_reguliere","h":0},"SEF-EDITORIAL-S1-V15-20H":{"key":"R01|ouverture_2SA_20H_reguliere","h":0},"SEF-005-1":{"key":"R01|ouverture_2SA_20H_reguliere","h":0},"SEF-Q685-D-158":{"key":"R01|ouverture_2SA_20H_reguliere","h":0},"SEF-V475-007":{"key":"R01|2C_2D_3T_neuf_levees","h":0},"SEF-Q685-D-165":{"key":"R01|2C_2D_3T_neuf_levees","h":0},"SEF-Q400-D-002":{"key":"R01|1D_1P_2T_2P_6H_six_P","h":0},"SEF-Q685-D-141":{"key":"R01|1D_1P_2T_2P_6H_six_P","h":0},"SEF-Q685-D-010":{"key":"R01|4e_couleur_repetition_5D_sans_arret_T_2C","h":0},"SEF-V480-011":{"key":"R01|4e_couleur_repetition_5D_sans_arret_T_2C","h":0},"SEF-Q685-A-127":{"key":"R01|cher_1D_1P_2C_3SA_arret_T","h":0},"SEF-Q400-A-080":{"key":"R01|cher_1D_1P_2C_3SA_arret_T","h":0},"SEF-L25-006":{"key":"R01|texas_coeur_contre_fit_arret","h":0},"V2-M2-039":{"key":"R01|texas_coeur_contre_fit_arret","h":0},"SEF-Q685-B-059":{"key":"R01|texas_coeur_contre_fit_arret","h":0},"SEF-V45-007":{"key":"R01|2C_2D_2SA_22H","h":0},"SEF-Q400-D-031":{"key":"R01|2C_2D_2SA_22H","h":0},"V2-M6-019":{"key":"R01|2C_2D_2H_19H_six_H","h":0},"SEF-V45-008":{"key":"R01|2C_2D_2H_19H_six_H","h":0},"SEF-L17-001":{"key":"R01|3e_couleur_6T_3P_soutien_min","h":0},"SEF-Q685-D-005":{"key":"R01|3e_couleur_6T_3P_soutien_min","h":0},"SEF-L25-003":{"key":"R01|stayman_contre_4H_arret_T","h":0},"SEF-Q685-B-044":{"key":"R01|stayman_contre_4H_arret_T","h":0},"SEF-V4-001-1":{"key":"R01|ouvreur_12H_5332_soutien_simple_passe","h":0},"SEF-Q400-A-082":{"key":"R01|ouvreur_12H_5332_soutien_simple_passe","h":0},"SEF-V4-013-3":{"key":"R01|ouvreur_12H_5332_soutien_simple_passe","h":0},"SEF-Q685-A-151":{"key":"R01|ouvreur_12H_5332_soutien_simple_passe","h":0},"SEF-050-2":{"key":"R01|1P_1SA_NF_2P_6P_min","h":0},"SEF-N123-2":{"key":"R01|1P_1SA_NF_2P_6P_min","h":0},"SEF-Q400-A-052":{"key":"R01|1m_1P_1SA_regulier_3P_min","h":0},"SEF-N117-1":{"key":"R01|1m_1P_1SA_regulier_3P_min","h":0},"SEF-044-1":{"key":"R01|1m_1P_1SA_regulier_3P_min","h":0},"SEF-052-1":{"key":"R01|1m_1H_1SA_2H_8H_cinq_H","h":0},"SEF-Q685-A-094":{"key":"R01|1m_1H_1SA_2H_8H_cinq_H","h":0},"SEF-V4-078-1":{"key":"R01|roudi_3H_14H_max","h":0},"SEF-Q685-B-077":{"key":"R01|roudi_3H_14H_max","h":0},"SEF-Q685-B-137":{"key":"R01|roudi_2P_sans_soutien_13H","h":0},"SEF-Q400-B-066":{"key":"R01|roudi_2P_sans_soutien_13H","h":0}});
  function coordRecall(q,state,reviews){
    const target=coordDecisionFamilies[q.id];if(!target)return null;
    const matches=[];
    const r01=target.key.startsWith('R01|');
    if(r01&&state.completed>=40)return null;
    for(const ev of r01?r01History(state,reviews):(state.journal||[])){
      if((!r01&&ev.mode!=='parcours')||ev.session>state.completed)continue;
      for(const a of ev.answers||[]){
        const origin=coordDecisionFamilies[a.id];
        // 5 H sur 2SA est le seuil: 7 H precedents ne prouvent pas que le seuil a ete travaille.
        if(origin&&origin.key===target.key&&origin.h<=target.h&&['correct','wrong'].includes(a.result))matches.push(a);
      }
    }
    return matches.length?(weakAnswer(matches.at(-1))?'rappel_transfert_v40':'rappel_nouvelle_situation'):null;
  }
  const r01NewBranches=Object.freeze([["SEF-L43-005","SEF-PN26-M1-009","SEF-Q400-B-092","SEF-Q685-B-093","SEF-Q685-B-094","SEF-Q685-B-095"],["V2-M2-001","SEF-Q400-B-018"],["SEF-L25-006","V2-M2-039","SEF-Q685-B-059"]]);
  function r01History(state,reviews){
    const courses=(state.journal||[]).filter(ev=>ev.mode==='parcours'&&Number.isInteger(ev.session)&&ev.session>0&&ev.session<=state.completed);
    const extra=(Array.isArray(reviews)?reviews:[]).filter(r=>Number.isInteger(r.after)&&r.after>0&&r.after<=state.completed).map(r=>({session:r.after,mode:'revision_generale',answers:r.answers||[]}));
    return [...courses,...extra].sort((a,b)=>a.session-b.session||Number(a.mode==='revision_generale')-Number(b.mode==='revision_generale'));
  }
  function r01NewBranch(q,state,reviews){
    const branch=r01NewBranches.find(ids=>ids.includes(q.id));if(!branch)return false;
    // Pas de verdict de nouveauté en cas d'historique ancien/incomplet ou de révision différée.
    if(!Array.isArray(reviews)||branch.some(id=>Object.hasOwn(state.entries||{},id)))return false;
    const hist=r01History(state,reviews);
    for(let n=1;n<=state.completed;n++){
      if(!hist.some(ev=>ev.mode==='parcours'&&ev.session===n&&ev.answers.length===10))return false;
      if(n%5===0&&!hist.some(ev=>ev.mode==='revision_generale'&&ev.session===n&&ev.answers.length===10))return false;
    }
    return !hist.some(ev=>(ev.answers||[]).some(a=>branch.includes(a.id)&&['correct','wrong'].includes(a.result)));
  }
  // R02: familles fermées; comparaison par décision, jamais par concept seul.
  const r02Branches=Object.freeze({
    'SEF-L25-002':{group:'stayman_surcontre_punitif',rank:0,contrast:['SEF-Q685-B-044','SEF-Q685-B-036','SEF-L25-001'],newIfUnseen:true},
    'SEF-Q685-B-056':{group:'stayman_surcontre_punitif',rank:0,contrast:['SEF-Q685-B-044','SEF-Q685-B-036','SEF-L25-001'],newIfUnseen:true},
    'SEF-L15-002':{group:'bicolore_cher_conclure_4C',rank:0,contrast:['V1-M1-002'],newIfUnseen:true},
    'SEF-Q400-D-048':{group:'landy_preference_coeur_faible',rank:4},
    'SEF-Q685-D-047':{group:'landy_preference_coeur_faible',rank:5},
    'SEF-Q400-D-051':{group:'rubensohl_2SA_trefle_sur_2coeur',rank:0},
    'SEF-Q685-D-061':{group:'rubensohl_2SA_trefle_sur_2coeur',rank:0},
    'SEF-V479-006':{group:'landy_relais_majeure_longue_54',rank:0},
    'SEF-Q685-D-053':{group:'landy_relais_majeure_longue_54',rank:0},
    'SEF-PN26-M1-036':{group:'rkcb_4cles_3as_roi_atout',rank:0},
    'SEF-Q400-D-089':{group:'rkcb_4cles_3as_roi_atout',rank:0},
    'SEF-Q400-D-085':{group:'rkcb_zero_cle_pique',rank:0},
    'SEF-V45-050':{group:'rkcb_zero_cle_pique',rank:0},
    'SEF-Q685-D-139':{group:'rkcb_zero_cle_pique',rank:0},
    'SEF-048-1':{group:'redemande_2coeurs_13H_2632',rank:0},
    'SEF-Q400-A-055':{group:'redemande_2coeurs_13H_2632',rank:0},
    'SEF-V4-002-1':{group:'essai_general_coeur_15_16H',rank:15},
    'SEF-Q685-A-158':{group:'essai_general_coeur_15_16H',rank:16},
    'SEF-Q685-D-166':{group:'fort_2T_relais_2C_conclure_4C_8H',rank:0},
    'SEF-V475-010':{group:'fort_2T_relais_2C_conclure_4C_8H',rank:0},
    'SEF-Q685-C-166':{group:'truscott_coeur_4atouts_12HLD',rank:0},
    'SEF-Q400-C-091':{group:'truscott_coeur_4atouts_12HLD',rank:0},
    'SEF-V470-005':{group:'truscott_coeur_4atouts_12HLD',rank:0},
    'SEF-L32-004':{group:'quantitatif_1SA_max17H_accepter',rank:0},
    'SEF-Q685-D-136':{group:'quantitatif_1SA_max17H_accepter',rank:0},
    'SEF-Q685-B-145':{group:'roudi_fit_minimum_conclusion_manche',rank:0,contrast:['SEF-Q400-B-073','V1-M5-001'],newIfUnseen:true},
    'SEF-L13-018':{group:'quantitatif_2SA_grand_chelem',rank:0,contrast:['SEF-L40-002','SEF-Q685-D-135'],newIfUnseen:true},
    'SEF-V419-001':{group:'ouverture_tactique_3e_11H_favorable',rank:0,contrast:['SEF-Q26-M1-004','SEF-Q400-A-023'],newIfUnseen:true},
    'SEF-V45-008':{group:'fort_2T_redemande_2C_19H',rank:0,contrast:['SEF-V45-007','SEF-Q685-D-161'],newIfUnseen:true}
  });
  // R02 V4: comparaisons directionnelles fermées; seules les cibles explicites changent de rôle.
  const r02Directed=Object.freeze({"SEF-V3-058-3":{"prior":["SEF-V3-058-3","SEF-C-010","SEF-V3-061-2"],"contrast":["SEF-V3-068-4","SEF-Q685-C-039"],"newIfUnseen":false},"SEF-Q400-C-031":{"prior":["SEF-Q400-C-031","SEF-V3-058-3"],"contrast":["SEF-V3-068-4"],"newIfUnseen":false},"SEF-Q400-C-032":{"prior":["SEF-Q400-C-032","SEF-Q685-C-079","SEF-Q685-C-160"],"contrast":["SEF-Q685-C-159","SEF-Q685-C-035"],"newIfUnseen":false},"SEF-Q400-A-054":{"prior":["SEF-Q400-A-054","SEF-N117-1","SEF-Q685-A-100","SEF-V49-018","SEF-044-1"],"contrast":["SEF-Q400-A-057","SEF-V49-020","SEF-N106-1"],"newIfUnseen":false},"SEF-Q685-A-105":{"prior":["SEF-Q685-A-105","SEF-050-2"],"contrast":["SEF-V411-002","SEF-N107-2"],"newIfUnseen":false},"SEF-V4-048-1":{"prior":["SEF-V4-048-1","SEF-V4-049-1","SEF-V4-050-1"],"contrast":["SEF-Q685-C-115","SEF-Q400-C-083","SEF-Q400-C-082"],"newIfUnseen":false},"SEF-026-3":{"prior":["SEF-026-3","SEF-Q685-A-079","SEF-N049-3","SEF-N050-1"],"contrast":["SEF-029-2","SEF-PN26-M1-021"],"newIfUnseen":false},"SEF-Q400-D-004":{"prior":["SEF-Q400-D-004","SEF-L17-001","SEF-Q685-D-005"],"contrast":["SEF-Q400-D-006","SEF-Q400-D-005"],"newIfUnseen":false},"SEF-V483-001":{"prior":["SEF-V483-001","SEF-Q400-D-074","SEF-Q685-D-106"],"contrast":["SEF-Q685-D-110","SEF-V483-005","SEF-V483-009"],"newIfUnseen":false},"SEF-Q685-D-006":{"prior":["SEF-Q685-D-006","SEF-Q26-M6-002"],"contrast":["SEF-Q400-D-014","SEF-Q400-D-010"],"newIfUnseen":false},"SEF-Q685-D-096":{"prior":["SEF-Q685-D-096","SEF-L09-029","SEF-L33-001","V2-M5-038"],"contrast":["SEF-L19-002","SEF-L19-004"],"newIfUnseen":false},"SEF-V4-075-2":{"prior":["SEF-V4-075-2","SEF-Q685-B-136"],"contrast":["SEF-V4-074-3","SEF-Q685-B-135"],"newIfUnseen":false},"SEF-V486-019":{"prior":["SEF-V486-019","V2-M5-033","SEF-Q685-D-059"],"contrast":["SEF-Q685-D-058","SEF-V486-018"],"newIfUnseen":true},"SEF-L23-002":{"prior":["SEF-L23-002"],"contrast":["SEF-Q26-M6-010","V1-M6-002","SEF-L22-006","V2-M6-043"],"newIfUnseen":true},"SEF-Q26-M3-007":{"prior":["SEF-Q26-M3-007","SEF-L13-004","SEF-Q685-D-122"],"contrast":["SEF-L23-002","SEF-L13-008"],"newIfUnseen":true},"SEF-L27-003":{"prior":["SEF-L27-003","SEF-Q685-D-173"],"contrast":["SEF-Q685-D-032","V2-M6-013"],"newIfUnseen":true},"SEF-Q685-C-148":{"prior":["SEF-Q685-C-148","SEF-V472-001","SEF-Q400-C-094","SEF-V485-001","SEF-Q685-C-147","SEF-Q685-C-169"],"contrast":["SEF-Q400-C-091","SEF-Q685-C-166","SEF-V413-012"],"newIfUnseen":true},"SEF-L19-002":{"prior":["SEF-L19-002"],"contrast":["V2-M5-038","SEF-L09-029","SEF-L33-001","SEF-Q685-D-096"],"newIfUnseen":true},"SEF-V474-005":{"prior":["SEF-V474-005","SEF-V474-007","SEF-Q400-D-096","SEF-Q685-D-130","SEF-Q685-D-132"],"contrast":["V1-M6-006"],"newIfUnseen":true}});
  function coordRoleR02(q,state,reviewHistory){
    const t=r02Branches[q.id]||r02Directed[q.id];if(!t||state.completed<40||state.completed>=65||!Array.isArray(reviewHistory))return null;
    const ev=state.journal||[],done=state.completed;
    // Une absence dans une histoire tronquée ne prouve rien.
    if(ev.filter(e=>e.mode==='parcours'&&e.session<=done).length!==done||
       !Array.from({length:done},(_,i)=>i+1).every(n=>ev.some(e=>e.mode==='parcours'&&e.session===n))||
       reviewHistory.filter(r=>r.after<=done).length!==Math.floor(done/5)||
       !Array.from({length:Math.floor(done/5)},(_,i)=>5*(i+1)).every(n=>reviewHistory.some(r=>r.after===n)))return null;
    const completeRow=e=>Array.isArray(e.answers)&&e.answers.length===10&&
       new Set(e.answers.map(a=>a?.id)).size===10&&e.answers.every(a=>a&&typeof a.id==='string'&&a.id.length>0&&
         ['correct','wrong'].includes(a.result)&&typeof a.assisted==='boolean'&&typeof a.hadFreeError==='boolean'&&typeof a.choice==='string'&&a.choice.length>0);
    if(!ev.filter(e=>e.mode==='parcours'&&e.session<=done).every(completeRow)||
       !reviewHistory.filter(e=>e.after<=done).every(completeRow))return null;
    const history=[...ev.filter(e=>e.mode==='parcours'&&e.session<=done).map(e=>({n:e.session,order:0,answers:e.answers})),
       ...reviewHistory.filter(e=>e.after<=done).map(e=>({n:e.after,order:1,answers:e.answers}))]
       .sort((a,b)=>a.n-b.n||a.order-b.order).flatMap(e=>(e.answers||[]).filter(a=>['correct','wrong'].includes(a.result)));
    const matches=history.filter(a=>{if(t.prior)return t.prior.includes(a.id);const x=r02Branches[a.id];return x&&x.group===t.group&&x.rank<=t.rank;});
    if(matches.length)return {kind:'revision',reason:weakAnswer(matches.at(-1))?'rappel_transfert_v40':'rappel_nouvelle_situation'};
    // 5 cartes déjà vues ne prouvent pas l'exercice de la borne de 4.
    // N'écarter une révision native que pour les branches explicites contrastées.
    if(t.newIfUnseen&&!Object.hasOwn(state.entries||{},q.id)&&history.some(a=>t.contrast.includes(a.id)))return {kind:'nouveau',reason:'nouveau_qcm'};
    return null;
  }
  // R05 proposal: decision-specific precedence, not difficulty sorting.
  // Only cards already present in a newly selected ordinary course; no eligibility override.
  const c10PreEdges=Object.freeze([{"name":"Landy","before":["SEF-V479-003","SEF-Q400-D-049","SEF-Q685-D-049","SEF-Q685-D-050"],"after":"SEF-V479-006"},{"name":"Gambling","before":["SEF-L27-004","SEF-Q26-M2-015","SEF-Q685-D-035","SEF-Q685-D-174","V2-M2-042"],"after":"SEF-Q400-D-038"},{"name":"Texas impossible","before":["SEF-V45-034","SEF-Q685-D-065"],"after":"SEF-Q685-D-070"},{"name":"Dame","before":["V1-M6-005","SEF-V474-001","SEF-L02-E-09","SEF-Q400-D-094","SEF-Q685-D-125"],"after":"V1-M6-006"},{"name":"Multi passe-ou-corrige","before":["SEF-V479-007"],"after":"SEF-V479-011"},{"name":"Michaël pique","before":["SEF-V45-044","SEF-Q400-D-066","SEF-Q685-D-080"],"after":"SEF-V477-007"},{"name":"Michaël cœur","before":["V2-M5-036","SEF-V45-043","SEF-Q400-D-065","SEF-Q685-D-079"],"after":"SEF-Q685-D-089"}]);
  function c10CoSelectedOrder(deck,choices,state){
    const seen=new Set((state.journal||[]).filter(j=>j.mode==='parcours'&&j.session<=state.completed).flatMap(j=>j.answers.filter(a=>['correct','wrong'].includes(a.result)).map(a=>a.id)));
    const edges=[];
    for(const rule of c10PreEdges){
      const target=deck.find(q=>q.id===rule.after);if(!target||rule.before.some(id=>seen.has(id)))continue;
      if(rule.before.some(id=>deck.some(q=>q.id===id&&deck.indexOf(q)<deck.indexOf(target)&&choices.get(q.id)?.kind==='nouveau')))continue;
      const producer=deck.find(q=>rule.before.includes(q.id)&&choices.get(q.id)?.kind==='nouveau');
      if(producer&&choices.get(target.id)?.kind==='nouveau')edges.push([producer.id,target.id]);
    }
    if(!edges.length)return {deck,edges,conflict:null};
    const all=[...learningPairs(deck,state),...edges], recall=deck.filter(q=>choices.get(q.id)?.kind==='revision'), rest=deck.filter(q=>choices.get(q.id)?.kind==='nouveau');
    if(recall.length+rest.length!==deck.length)return {deck,edges,conflict:{type:'unknown-role'}};
    const ordered=recall.slice(), pending=rest.slice();
    while(pending.length){const i=pending.findIndex(q=>all.every(([a,b])=>b!==q.id||ordered.some(v=>v.id===a)));if(i<0)return {deck,edges,conflict:{type:'C10-cycle-or-role-conflict',all}};ordered.push(pending.splice(i,1)[0]);}
    if(!passOrderOK(ordered,state.completed)||!learningOrderOK(ordered,state))return {deck,edges,conflict:{type:'C10-native-guard',all}};
    return {deck:ordered,edges,conflict:null};
  }
  function r05Order(deck,choices,state){
    const c=state.completed+1;
    if(![5,7,9,17].includes(c))return c10CoSelectedOrder(deck,choices,state);
    const ids=new Set(deck.map(q=>q.id)), edges=[], missing=[];
    const one=(candidates,target,strict=false)=>{
      if(!ids.has(target)||choices.get(target)?.kind!=='nouveau')return;
      const available=deck.find(q=>candidates.includes(q.id));
      if(available)edges.push([available.id,target]);
      else if(strict)missing.push({target,candidates});
    };
    const hasEarlier=candidates=>(state.journal||[]).some(ev=>ev.mode==='parcours'&&ev.session<=state.completed&&
      (ev.answers||[]).some(a=>candidates.includes(a.id)&&['correct','wrong'].includes(a.result)));
    if(c===5)one(['SEF-Q400-A-062','SEF-N107-2'],'SEF-V411-006');
    if(c===7){
      const rect=['SEF-PN26-M1-016'];
      for(const id of ['SEF-V3-017-2','SEF-V44-026','SEF-V44-028'])one(rect,id);
      one(['SEF-V3-017-2'],'SEF-V44-026');
      one(['SEF-V3-017-2'],'SEF-V44-028');
      one(['SEF-V44-026'],'SEF-V44-028');
    }
    if(c===9){
      one(['SEF-Q400-A-088'],'SEF-V44-052');
      one(['SEF-V4-002-1'],'SEF-V44-052');
    }
    if(c===17){
      const direct=['V2-M4-014','SEF-V3-050-1','SEF-Q400-C-026','SEF-V3-049-2'];
      if(!hasEarlier(direct))for(const target of ['SEF-V3-057-1','SEF-V3-063-1','SEF-Q685-C-080'])one(direct,target,true);
    }
    if(missing.length)return {deck,edges,conflict:{type:'predecessor-not-selected',missing}};
    if(!edges.length)return {deck,edges,conflict:null};
    const all=[...learningPairs(deck,state),...edges];
    // Never exchange role blocks or reorder the recall prefix.
    const recall=deck.filter(q=>choices.get(q.id)?.kind==='revision');
    const rest=deck.filter(q=>choices.get(q.id)?.kind==='nouveau');
    if(recall.length+rest.length!==deck.length)return {deck,edges,conflict:{type:'unknown-role'}};
    // C07-minimal: C7 only, preserve unrelated positions when compatible with the same precedence edges.
    const result=recall.slice(), pending=rest.slice();
    if(c===7){
      const idx=new Map(rest.map((q,i)=>[q.id,i])), rset=new Set(recall.map(q=>q.id));
      const full=(1<<rest.length)-1, needs=rest.map(q=>all.filter(e=>e[1]===q.id).reduce((m,e)=>idx.has(e[0])?m|(1<<idx.get(e[0])):rset.has(e[0])?m:m|(1<<rest.length),0));
      const memo=new Map();
      const better=(a,b)=>!b||a.cost[0]<b.cost[0]||(a.cost[0]===b.cost[0]&&(a.cost[1]<b.cost[1]||(a.cost[1]===b.cost[1]&&a.cost[2]<b.cost[2])));
      const solve=mask=>{
        if(mask===full)return {order:[],cost:[0,0,0]};
        if(memo.has(mask))return memo.get(mask);
        let k=0;for(let i=0;i<rest.length;i++)if(mask&(1<<i))k++;
        let best=null;
        for(let i=0;i<rest.length;i++)if(!(mask&(1<<i))&&(needs[i]&mask)===needs[i]){
          const tail=solve(mask|(1<<i));if(!tail)continue;
          let inv=0;for(let j=i+1;j<rest.length;j++)if(mask&(1<<j))inv++;
          const cur={order:[i,...tail.order],cost:[tail.cost[0]+(i!==k?1:0),tail.cost[1]+Math.abs(i-k),tail.cost[2]+inv]};if(better(cur,best))best=cur;
        }
        memo.set(mask,best);return best;
      };
      const best=solve(0);if(!best)return {deck,edges,conflict:{type:'cycle-or-role-conflict',all}};
      result.push(...best.order.map(i=>rest[i]));
    }else while(pending.length){
      const index=pending.findIndex(q=>all.every(([a,b])=>b!==q.id||result.some(v=>v.id===a)));
      if(index<0)return {deck,edges,conflict:{type:'cycle-or-role-conflict',all}};
      result.push(pending.splice(index,1)[0]);
    }
    const position=new Map(result.map((q,i)=>[q.id,i]));
    if(!all.every(([a,b])=>position.get(a)<position.get(b))||!passOrderOK(result,state.completed)||!learningOrderOK(result,state))
      return {deck,edges,conflict:{type:'native-or-prefix-guard',all}};
    return {deck:result,edges,conflict:null};
  }
  // M3/C02: strict prefix, on fresh courses only. Semantic roles need an actual prior decision.
  function spaceFreshCourse(state,exercises,options={},byId=new Map(exercises.map(q=>[q.id,q])),fresh=false){
    const warn=message=>Array.isArray(options.c10ProbeWarnings)?options.c10ProbeWarnings.push(message):console.warn(message);
    const deck=spaceFreshCourseV51(state,exercises,options,byId),active=state.active;
    if(options.v52ReviewPrefix!==true||!active||active.mode==='consolidation'||state.completed>=65||
       active.createdAt!==state.completed||active.index!==0||Object.keys(active.answers||{}).length)return deck;
    const choices=new Map((active.selection||[]).map(x=>[x.id,x]));
    if(choices.size!==deck.length||deck.some(q=>!q||!['revision','nouveau'].includes(choices.get(q.id)?.kind))){
      warn('QPJB M3: rôles incomplets, cours '+(state.completed+1));return deck;
    }
    let roleChanged=false;
    if(options.coordSemanticRecall===true&&fresh&&state.completed>=3&&!vp2Gate(state,exercises,options)){
      for(const q of deck){const row=choices.get(q.id);
        const reason=coordRecall(q,state,options.coordR01ReviewHistory);
        if(row.kind==='nouveau'&&reason){choices.set(q.id,{...row,kind:'revision',reason});roleChanged=true;continue;}
        if(state.completed<40&&row.kind==='revision'&&r01NewBranch(q,state,options.coordR01ReviewHistory)){choices.set(q.id,{...row,kind:'nouveau',reason:'nouveau_qcm'});roleChanged=true;}
      }
      if(state.completed>=40&&state.completed<65){
        for(const q of deck){const row=choices.get(q.id),role=coordRoleR02(q,state,options.r02ReviewHistory);
          if(role&&(row.kind!==role.kind||row.reason!==role.reason)){choices.set(q.id,{...row,...role});roleChanged=true;}
        }
      }
    }
    const isRecall=q=>choices.get(q.id).kind==='revision';
    let proposed=[...deck.filter(isRecall),...deck.filter(q=>!isRecall(q))];
    if(options.v52CoverageS4===true&&state.completed===3){const t=proposed.filter(q=>q.id==='SEF-Q400-B-015'&&!isRecall(q));if(t.length){const ordered=proposed.filter(q=>q.id!==t[0].id).concat(t);if(passOrderOK(ordered,state.completed)&&learningOrderOK(ordered,state))proposed=ordered;}}
    if(fresh&&state.completed>=3){
      const r05=r05Order(proposed,choices,state);
      if(r05.conflict)warn('QPJB R05: arbitrage requis '+(state.completed+1)+' '+JSON.stringify(r05.conflict));
      else proposed=r05.deck;
    }
    if(proposed.every((q,i)=>q.id===deck[i].id)){if(roleChanged)active.selection=deck.map(q=>choices.get(q.id));return deck;}
    if(state.completed<3&&[editorialEarlyDecks[state.completed],editorialEarlyDecksV13[state.completed]].some(ids=>ids&&ids.join('|')===deck.map(q=>q.id).join('|'))){warn('QPJB M3: conflit ordre / cours de référence protégé '+(state.completed+1));return deck;}
    const historical=active.orderReferenceIds||active.ids,ids=proposed.map(q=>q.id);
    if(!validOrderReference(historical,ids)||!passOrderOK(proposed,state.completed)||!learningOrderOK(proposed,state)){
      warn('QPJB M3: conflit ordre / prérequis, cours '+(state.completed+1));return deck;
    }
    const changed=changedOrderThemes(historical,ids,byId);
    const base=Object.fromEntries(changed.map(t=>[t,state.skills[t]?{...state.skills[t]}:null]));
    if(changed.length&&!validSkillBase(base,state.completed)){
      warn('QPJB M3: référence historique invalide, cours '+(state.completed+1));return deck;
    }
    active.ids=ids;active.selection=ids.map(id=>choices.get(id));
    delete active.orderReferenceIds;delete active.orderSkillBase;delete active.orderSkillRecordedIds;
    if(ids.some((id,i)=>id!==historical[i]))active.orderReferenceIds=historical.slice();
    if(changed.length){active.orderSkillBase=base;active.orderSkillRecordedIds=[];}
    return proposed;
  }

// Proposed pre-choose reservation kernel. It consumes admissibility and proof
// from native engine / I04, never derives mastery, quotas or calendar rules.
// This module is NOT wired into the V2 engine. Native choose must honor reserve.
function i01Reserve({course,budget,cards,protectedIds=[],facets=[],edges=[],exposedIds=[],masteredIds=[],maxNodes=100000,accept=()=>true,complete=null}) {
  const map=new Map(cards.map(c=>[c.id,c]));
  if(map.size!==cards.length||!Number.isInteger(budget)||budget<0||!Number.isInteger(course)||!Number.isInteger(maxNodes)||maxNodes<1)throw Error('invalid input');
  if(new Set(facets.map(f=>f.id)).size!==facets.length||new Set(edges.map(e=>e.id)).size!==edges.length)throw Error('duplicate obligation');
  for(const f of facets)if(!Array.isArray(f.ids)||!f.ids.length||!Number.isInteger(f.origin)||!Number.isInteger(f.deadline)||f.origin>f.deadline||typeof f.applicable!=='boolean'||typeof f.required!=='boolean')throw Error('invalid facet '+f.id);
  for(const e of edges)if(!['exposure','mastery'].includes(e.mode)||!e.beforeIds?.length||!e.afterIds?.length)throw Error('invalid edge '+e.id);
  for(const c of cards)if(!['revision','nouveau'].includes(c.kind)||typeof c.eligible!=='boolean')throw Error('invalid card '+c.id);
  const prior=new Set(exposedIds), mastery=new Set(masteredIds), hard=new Set(protectedIds);
  const active=facets.filter(f=>f.applicable&&f.origin<=course&&course<=f.deadline&&!f.attemptedEarlier).sort((a,b)=>Number(b.required)-Number(a.required)||a.deadline-b.deadline||a.origin-b.origin||(a.priority??0)-(b.priority??0)||a.id.localeCompare(b.id));
  const has=(set,ids)=>ids.some(id=>set.has(id)); const eligible=id=>map.get(id)?.eligible===true;
  let nodes=0,truncated=false,best=null,mandatoryFailure=null;
  function tick(){if(++nodes>maxNodes){truncated=true;return false;}return true;}
  // Native constraints are supplied as a monotone admissibility predicate on a
  // partial set, and again on the final set. No assumption of exact family rules.
  const feasible=(set)=>set.size<=budget&&[...set].every(eligible)&&accept([...set].map(id=>map.get(id)),false);
  function order(set,links){
    const ids=[...set],rank=new Map(cards.map((c,i)=>[c.id,i])),adj=new Map(ids.map(id=>[id,new Set()])),deg=new Map(ids.map(id=>[id,0]));
    const add=(a,b)=>{if(!adj.get(a).has(b)){adj.get(a).add(b);deg.set(b,deg.get(b)+1);}};
    for(const a of ids)for(const b of ids)if(map.get(a).kind==='revision'&&map.get(b).kind==='nouveau')add(a,b);
    for(const [a,b] of links)add(a,b);
    const out=[];while(out.length<ids.length){const next=ids.filter(id=>!out.includes(id)&&deg.get(id)===0).sort((a,b)=>rank.get(a)-rank.get(b))[0];if(next===undefined)return null;out.push(next);for(const b of adj.get(next))deg.set(b,deg.get(b)-1);}
    return out;
  }
  // Re-evaluate edge closure whenever a predecessor is added; supports OR
  // alternatives and transitive prerequisites. Actual exposure != mastery.
  function close(set,chosenEdges,done){
    if(!tick()||!feasible(set))return;
    const e=edges.find(e=>has(set,e.afterIds)&&!has(e.mode==='mastery'?mastery:prior,e.beforeIds)&&!chosenEdges.has(e.id));
    if(e){if(e.mode==='mastery')return;for(const id of e.beforeIds.filter(eligible)){const copy=new Set(set);copy.add(id);const picked=new Map(chosenEdges);picked.set(e.id,id);close(copy,picked,done);}return;}
    const links=[];for(const e of edges){if(!chosenEdges.has(e.id))continue;for(const id of e.afterIds.filter(id=>set.has(id)))links.push([chosenEdges.get(e.id),id]);}
    const ordered=order(set,links);if(ordered&&accept(ordered.map(id=>map.get(id)),true))done(set,ordered,links);
  }
  // Optional commit adapter: native choose must fill only the remaining places
  // and return a final ordered deck. Never accept a silent loss of reservation.
  function commit(reserved,links){
    if(!complete)return reserved;
    const final=complete(reserved.slice(),links.map(a=>a.slice()),budget-reserved.length);
    if(!Array.isArray(final)||final.length!==budget||new Set(final).size!==final.length||!reserved.every(id=>final.includes(id)))return null;
    const set=new Set(final);if(!feasible(set)||!accept(final.map(id=>map.get(id)),true))return null;
    let newSeen=false;for(const id of final){if(map.get(id).kind==='nouveau')newSeen=true;else if(newSeen)return null;}
    for(const [a,b] of links)if(final.indexOf(a)>=final.indexOf(b))return null;
    for(const e of edges){const targets=e.afterIds.filter(id=>set.has(id));if(!targets.length||has(e.mode==='mastery'?mastery:prior,e.beforeIds))continue;
      if(e.mode==='mastery'||!e.beforeIds.some(a=>set.has(a)&&targets.every(b=>final.indexOf(a)<final.indexOf(b))))return null;}
    return final;
  }
  function better(a,b){if(!b)return true;if(a.count!==b.count)return a.count>b.count;for(let i=0;i<a.bits.length;i++)if(a.bits[i]!==b.bits[i])return a.bits[i]>b.bits[i];return a.ids.length<b.ids.length;}
  function visit(i,set){
    if(!tick()||!feasible(set))return;
    if(i===active.length){close(set,new Map(),(s,ids,links)=>{if(active.some(f=>f.required&&!has(s,f.ids)))return;const final=commit(ids,links);if(!final)return;const bits=active.map(f=>Number(has(s,f.ids)));const r={ids,final,links,bits,count:bits.reduce((a,b)=>a+b,0)};if(better(r,best))best=r;});return;}
    const f=active[i];if(has(set,f.ids)){visit(i+1,set);return;}
    for(const id of f.ids.filter(eligible)){const next=new Set(set);next.add(id);visit(i+1,next);}
    if(!f.required)visit(i+1,set);
  }
  if(!feasible(hard))mandatoryFailure='protected_conflict';else visit(0,hard);
  if(!best&&!mandatoryFailure)mandatoryFailure=truncated?'search_limit':'no_hard_feasible_assignment';
  const ids=best?.ids||[], selected=new Set(ids);
  const receipts=facets.map(f=>{let status;if(!f.applicable)status='not_applicable';else if(course<f.origin)status='not_due';else if(f.attemptedEarlier)status='attempted_earlier';else if(course>f.deadline)status='overdue';else if(!best)status=mandatoryFailure;else if(has(selected,f.ids))status='reserved';else if(truncated)status='search_limit';else if(!f.ids.some(eligible))status='no_eligible_candidate';else status=course===f.deadline?'unresolved_at_deadline':'deferred_conflict';return {id:f.id,status,reserved:f.ids.filter(id=>selected.has(id)),committed:complete?f.ids.filter(id=>best?.final.includes(id)):null,eligible:f.ids.filter(eligible),origin:f.origin,deadline:f.deadline,nextReview:!['reserved','not_due','not_applicable','attempted_earlier','overdue','unresolved_at_deadline'].includes(status)&&course<f.deadline?course+1:null,covered:false};});
  return {status:!best?mandatoryFailure:truncated?'feasible_not_proven_optimal':'optimal_reservation',reserved:ids,committed:complete?best?.final||null:null,precedence:best?.links||[],remaining:best?budget-ids.length:null,receipts,nodes,truncated};
}


  // I01 experimental selection budget. Pilot facettes supplied by mission I01;
  // I02/I03 must ratify semantics and deadline; no earlier calendar placement.
  const I01_PILOT=Object.freeze([
    {"id":"PRE.Landy","origin":42,"deadline":44,"ids":["SEF-V479-003","SEF-Q400-D-049","SEF-Q685-D-049","SEF-Q685-D-050"],"preparation":true},
    {"id":"PRE.Multi passe-ou-corrige","origin":42,"deadline":43,"ids":["SEF-V479-007"],"preparation":true},
    {"id":"PRE.Texas impossible","origin":44,"deadline":44,"ids":["SEF-V45-034","SEF-Q685-D-065"],"preparation":true},
    {"id":"PRE.Michaël pique","origin":45,"deadline":46,"ids":["SEF-V45-044","SEF-Q400-D-066","SEF-Q685-D-080"],"preparation":true},
    {"id":"PRE.Michaël cœur","origin":45,"deadline":46,"ids":["V2-M5-036","SEF-V45-043","SEF-Q400-D-065","SEF-Q685-D-079"],"preparation":true},
    {"id":"PRE.Dame","origin":52,"deadline":53,"ids":["V1-M6-005","SEF-V474-001","SEF-L02-E-09","SEF-Q400-D-094","SEF-Q685-D-125"],"preparation":true},
    {id:'C53.refus4SA',origin:53,deadline:65,ids:['SEF-L33-003','SEF-Q685-D-137']},
    {id:'C53.accepte5SA',origin:53,deadline:65,ids:['SEF-Q26-M6-012','SEF-Q685-D-138']}
  ]);
  function i01Spec(options){
    const spec=options.i01SelectionSpec;
    if(!spec)return null;
    if(spec.schema!=='QPJB_SELECTION_FACETS_V1'||!Array.isArray(spec.facets)||!Array.isArray(spec.edges||[])||!Array.isArray(spec.protectedIds||[])||!Array.isArray(spec.masteredIds||[]))throw Error('I01 schema');
    return spec;
  }
  function i01Facets(state,options){
    const spec=i01Spec(options),data=spec?spec.facets:I01_PILOT;
    return data.filter(f=>f.applicable!==false&&f.origin<=state.completed+1&&state.completed+1<=f.deadline);
  }
  function i01Edges(state,options){
    const c=state.completed+1;
    return (i01Spec(options)?.edges||[]).filter(e=>e.applicable!==false&&(e.origin===undefined||e.origin<=c)&&(e.deadline===undefined||c<=e.deadline));
  }
  function i01ObservedReceipt(state,exercises,deck,options){
    if(!v47CalendarEnabled(options)||options.v50Curriculum!==true)return [];
    const course=state.completed+1,spec=i01Spec(options),facets=spec?spec.facets:i01Facets(state,options);if(!facets.length)return [];
    const ev=evidence(state,exercises);
    const pool=new Set(eligiblePool(exercises,state,ev,options).filter(q=>v47CalendarAllowed(q,state,options)&&evaluate(q,state,ev,options).eligible).map(q=>q.id));
    const actual=deck.map(q=>typeof q==='string'?q:q.id),journal=(state.journal||[]).filter(j=>j.mode==='parcours'&&j.session<=state.completed);
    return facets.map(f=>{const hits=journal.filter(j=>j.session>=f.origin&&j.answers.some(a=>f.ids.includes(a.id)&&['correct','wrong'].includes(a.result))).map(j=>j.session);
      const selected=actual.filter(id=>f.ids.includes(id)),eligible=f.ids.filter(id=>pool.has(id));
      const status=f.applicable===false?'not_applicable':course<f.origin?'not_due':course>f.deadline?(hits.length?'attempted_earlier':'overdue'):selected.length?'selected':hits.length?'attempted_earlier':course===f.deadline?'unresolved_at_deadline':'deferred';
      return {id:f.id,origin:f.origin,deadline:f.deadline,selected,attemptedAt:hits,status,eligible,nextReview:status==='deferred'?course+1:null,deadlineProvisional:spec?f.deadlineProvisional!==false:true,...(spec?{coveredAtOrigin:course===f.origin&&status==='selected'}:{})};});
  }
  // Called on the actual served order, not a reservation or preview. An explicit
  // external hard conflict is never disguised as a successful native fallback.
  function i01FinalConflict(state,deck,options){
    const spec=i01Spec(options);if(!spec||state.completed<3||state.completed>=65)return null;
    const ids=deck.map(q=>q.id),past=(state.journal||[]).filter(j=>j.mode==='parcours'&&j.session<=state.completed);
    const exposed=new Set(past.flatMap(j=>j.answers.filter(a=>['correct','wrong'].includes(a.result)).map(a=>a.id)));
    const mastery=new Set(spec.masteredIds||[]),errors=[];
    for(const id of spec.protectedIds||[])if(!ids.includes(id))errors.push({type:'protected_missing',id});
    for(const f of i01Facets(state,options))if(f.required===true&&!ids.some(id=>f.ids.includes(id))&&!past.some(j=>j.session>=f.origin&&j.answers.some(a=>f.ids.includes(a.id)&&['correct','wrong'].includes(a.result))))errors.push({type:'required_facet_missing',id:f.id});
    for(const e of i01Edges(state,options)){
      const targets=e.afterIds.filter(id=>ids.includes(id));if(!targets.length)continue;
      if(e.beforeIds.some(id=>(e.mode==='mastery'?mastery:exposed).has(id)))continue;
      if(e.mode==='mastery'||!e.beforeIds.some(id=>ids.includes(id)&&targets.every(b=>ids.indexOf(id)<ids.indexOf(b))))errors.push({type:'edge_not_satisfied',id:e.id,mode:e.mode});
    }
    return errors.length?errors:null;
  }
  function i01Plan(chosen,exercises,state,options){
    if(!v47CalendarEnabled(options)||options.v50Curriculum!==true||chosen.length!==10||state.completed<3||state.completed>=65)return {chosen,receipt:[]};
    const course=state.completed+1, facets=i01Facets(state,options),spec=i01Spec(options),edges=i01Edges(state,options);
    if(!facets.length&&!edges.length&&!spec?.protectedIds?.length)return {chosen,receipt:[]};
    const byId=new Map(exercises.map(q=>[q.id,q])),ev=evidence(state,exercises),history=v48RecallEvidence(state,exercises);
    const pool=new Set(eligiblePool(exercises,state,ev,options).filter(q=>v47CalendarAllowed(q,state,options)&&evaluate(q,state,ev,options).eligible).map(q=>q.id));
    const journal=(state.journal||[]).filter(j=>j.mode==='parcours'&&j.session<=state.completed);
    const past=f=>journal.some(j=>(f.preparation||j.session>=f.origin)&&j.answers.some(a=>f.ids.includes(a.id)&&['correct','wrong'].includes(a.result)));
    const current=facets.filter(f=>f.preparation?!past(f):f.origin===course||!past(f));
    const covered=(deck,f)=>deck.some(x=>f.ids.includes(x.id));
    const baseline=chosen.slice(), present=current.filter(f=>covered(baseline,f));
    const goals=[...v47Groups(state.completed,options),...v47Groups(state.completed,{...options,v47Calendar:false}),...v47DeferredGroups(state,exercises,options)];
    const groups=goals.map(g=>({ids:new Set(g.ids),keys:new Set(g.ids.map(id=>byId.get(id)).filter(Boolean).map(v47Decision))}));
    const groupHit=(deck,g,exact)=>deck.some(x=>g.ids.has(x.id)||!exact&&g.keys.has(v47Decision(byId.get(x.id))));
    const preserve=deck=>groups.every(g=>(!groupHit(baseline,g,true)||groupHit(deck,g,true))&&(!groupHit(baseline,g,false)||groupHit(deck,g,false)))&&present.every(f=>covered(deck,f));
    const seenDecision=q=>(history.get(v48RecallKey(q))||[]).length>0;
    // R03 duplicate signature: same decision, strength, shape and options.
    // The independently answered review is evidence of prior exposure, not mastery.
    const signature=q=>JSON.stringify([v47Decision(q),q.h,q.shape,q.choices.slice().sort()]);
    const reviewHistory=options.r02ReviewHistory;
    const reviewComplete=Array.isArray(reviewHistory)&&reviewHistory.length===Math.floor(state.completed/5)&&Array.from({length:Math.floor(state.completed/5)},(_,i)=>5*(i+1)).every(n=>reviewHistory.some(r=>r.after===n&&r.answers?.length===10));
    const duplicateReview=q=>{
      if(!reviewComplete)return false;
      const rows=reviewHistory.flatMap(r=>r.answers.map(a=>({a,at:r.after,review:true}))).concat(journal.flatMap(j=>j.answers.map(a=>({a,at:j.session,review:false}))));
      const related=rows.filter(r=>{const x=byId.get(r.a.id);return x&&v47Decision(x)===v47Decision(q)&&['correct','wrong'].includes(r.a.result);}).sort((a,b)=>a.at-b.at||Number(a.review)-Number(b.review));
      const last=related.at(-1),x=last&&byId.get(last.a.id);
      return !!(last&&last.review&&x.id!==q.id&&signature(x)===signature(q)&&!weakAnswer(last.a));
    };
    const safeDonor=x=>{
      const q=byId.get(x.id),c=metadata(q).concept;
      if(x.kind!=='nouveau'||x.reason!=='nouveau_qcm'||state.entries[x.id]||!ev.seen.has(c)||ev.weakConcept[c]||ev.localFragility.has(c)||coordRecall(q,state))return false;
      // A repeated decision can be removed only if native recall evidence proves stability.
      if(!v48RecallStatus(q,state,history).stable&&!duplicateReview(q))return false;
      // Do not sacrifice a represented objective/debt or an independently identified prerequisite.
      if(groups.some(g=>g.ids.has(x.id)||g.keys.has(v47Decision(q)))||present.some(f=>f.ids.includes(x.id)))return false;
      if(spec?.protectedIds?.includes(x.id)||edges.some(a=>a.beforeIds.includes(x.id)&&baseline.some(b=>a.afterIds.includes(b.id))))return false;
      return true;
    };
    const audit=baseline.map(x=>{const q=byId.get(x.id),c=metadata(q).concept;return {id:x.id,kind:x.kind,reason:x.reason,entry:!!state.entries[x.id],seen:ev.seen.has(c),weak:ev.weakConcept[c]||0,fragile:ev.localFragility.has(c),coord:coordRecall(q,state),decision:seenDecision(q),decisionHistory:history.get(v48RecallKey(q))||[],stable:v48RecallStatus(q,state,history).stable,reviewDuplicate:duplicateReview(q),groups:groups.map((g,i)=>g.ids.has(x.id)||g.keys.has(v47Decision(q))?i:null).filter(x=>x!==null),localTarget:ev.localTargets.get(c)}});
    const donors=baseline.map((x,i)=>({x,i})).filter(d=>safeDonor(d.x));
    const targets=current.filter(f=>!covered(baseline,f)).sort((a,b)=>a.deadline-b.deadline||a.origin-b.origin||facets.indexOf(a)-facets.indexOf(b));
    // Current objectives, then outstanding obligations. Search all feasible
    // substitutions across the available (not quota-derived) donor slots.
    let best=baseline,bestCount=0,bestCost=Infinity;
    function valid(deck){
      const cards=deck.map(x=>byId.get(x.id));
      if(new Set(deck.map(x=>x.id)).size!==10||new Set(cards.map(family)).size<new Set(baseline.map(x=>family(byId.get(x.id)))).size||!preserve(deck))return false;
      const ordered=logicalOrder(deck.map(x=>({...x,exercise:byId.get(x.id)})),state).map(x=>x.exercise);
      const cap=state.completed===0?3:state.completed===2?1:passWeakness(state,ev)?2:1;
      if(cards.filter(openingPass).length>cap||cards.filter(q=>q.difficulty>=4).length>baseline.filter(x=>byId.get(x.id).difficulty>=4).length)return false;
      if(!passOrderOK(ordered,state.completed)||!learningOrderOK(ordered,state))return false;
      return true;
    }
    // Native selection nominates inventory; reserve before final slot allocation.
    const poolIds=new Set([...targets.flatMap(f=>f.ids),...edges.flatMap(e=>e.beforeIds)]);
    const canUse=(q,d)=>{const old=byId.get(d.x.id),local=ev.localTargets.get(metadata(q).concept);
      return q.difficulty<=old.difficulty||(q.difficulty<=3&&local!==undefined&&q.difficulty<=local);};
    const candidates=[...poolIds].map(id=>byId.get(id)).filter(q=>q&&pool.has(q.id)&&!state.entries[q.id]&&!seenDecision(q)&&!coordRecall(q,state)&&!baseline.some(x=>x.id===q.id||family(byId.get(x.id))===family(q))&&donors.some(d=>canUse(q,d)));
    const baselineIds=new Set(baseline.map(x=>x.id)), donorIds=new Set(donors.map(d=>d.x.id));
    const hard=baseline.filter(x=>!donorIds.has(x.id)).map(x=>x.id);
    const cards=[...baseline.map(x=>({id:x.id,kind:x.kind,eligible:true})),...candidates.map(q=>({id:q.id,kind:'nouveau',eligible:true}))];
    const vp2=vp2Gate(state,exercises,options);
    if(vp2)for(const card of cards)card.kind=vp2.role(byId.get(card.id)).kind;
    const exposedIds=[...new Set(journal.flatMap(j=>j.answers.filter(a=>['correct','wrong'].includes(a.result)).map(a=>a.id)))];
    const masteredIds=spec?.masteredIds||[];
    const completedDecks=new Map();
    const facetRows=current.map((f,i)=>({...f,applicable:f.applicable!==false,required:f.required===true,priority:f.priority??i}));
    const accept=(rows,final)=>{if(vp2&&(rows.filter(r=>r.kind==='revision').length>vp2.cap||!vp2OrderFeasible(rows,state,vp2)))return false;const qs=rows.map(r=>byId.get(r.id));if(!qs.every(Boolean))return false;const novel=qs.filter(q=>!baselineIds.has(q.id));return new Set(novel.map(family)).size===novel.length&&!novel.some(q=>qs.some(v=>v.id!==q.id&&family(v)===family(q)));};
    function chooseReserved(reserved,links,remaining){
      const reservedSet=new Set(reserved), extra=reserved.filter(id=>!baselineIds.has(id));
      if(extra.length>donors.length||remaining!==10-reserved.length)return null;
      let answer=null;
      function fill(k,deck,used){
        if(answer)return;
        if(k===extra.length){
          deck=vp2Admit(deck,state,exercises,options);if(!deck)return;
          if(!reserved.every(id=>deck.some(x=>x.id===id))||!valid(deck))return;
          const preliminary=logicalOrder(deck.map(x=>({...x,exercise:byId.get(x.id)})),state);
          const prefix=[...preliminary.filter(x=>x.kind==='revision'),...preliminary.filter(x=>x.kind==='nouveau')];
          const native=r05Order(prefix.map(x=>x.exercise),new Map(deck.map(x=>[x.id,x])),state);
          if(native.conflict)return;
          const ordered=native.deck.map(q=>q.id);
          if(links.some(([a,b])=>ordered.indexOf(a)>=ordered.indexOf(b)))return;
          answer=ordered;completedDecks.set(JSON.stringify(ordered),deck);return;
        }
        const id=extra[k],q=byId.get(id),f=current.find(f=>f.ids.includes(id));
        for(const d of donors){if(used.has(d.i)||reservedSet.has(d.x.id)||!canUse(q,d))continue;
          const trial=deck.map((x,i)=>i===d.i?{id,kind:'nouveau',reason:f?(f.origin===course?'couverture_v47':'report_v47'):'preparation_v47'}:x);
          fill(k+1,trial,new Set([...used,d.i]));
        }
      }
      fill(0,baseline,new Set());return answer;
    }
    let reservation=null;
    const missingLocks=(spec?.protectedIds||[]).filter(id=>!baselineIds.has(id));
    if(missingLocks.length)return {chosen:baseline,receipt:[],audit,blocked:{type:'protected_missing_from_nomination',ids:missingLocks}};
    if(targets.length||edges.length||spec?.protectedIds?.length){
      reservation=i01Reserve({course,budget:10,cards,protectedIds:hard,facets:facetRows,edges,exposedIds,masteredIds,accept,complete:chooseReserved});
      if(reservation.committed)best=completedDecks.get(JSON.stringify(reservation.committed))||baseline;
      if(typeof options.observe==='function')options.observe({session:course,i01Reservation:{status:reservation.status,reserved:reservation.reserved,committed:reservation.committed,receipts:reservation.receipts}});
    }
    const receipt=current.map(f=>({id:f.id,origin:f.origin,deadline:f.deadline,selected:best.filter(x=>f.ids.includes(x.id)).map(x=>x.id),status:covered(best,f)?'selected':course===f.deadline?'unresolved_at_deadline':'deferred',eligible:f.ids.filter(id=>pool.has(id)),donors:donors.map(d=>d.x.id),reason:covered(best,f)?null:'no_safe_assignment',nextReview:covered(best,f)||course===f.deadline?null:course+1}));
    const conflict=spec&&((reservation&&!reservation.committed&&(edges.length||facetRows.some(f=>f.required)||spec.protectedIds?.length))?{type:reservation.status,receipts:reservation.receipts}:null);
    return {chosen:best,receipt,audit,reservation,blocked:conflict||null};
  }

  // Convergence: general rolling prerequisite chain planner. Native evidence,
  // calendar and saved active sessions are unchanged. Only fresh courses.
  function convergencePlan(chosen,state,exercises,options,byId){
    const course=state.completed+1;
    if(!v47CalendarEnabled(options)||options.v50Curriculum!==true||course<4||course>65||chosen.length!==10)return chosen;
    const edges=c10PreEdges, ev=evidence(state,exercises);
    const journal=(state.journal||[]).filter(j=>j.mode==='parcours'&&j.session<=state.completed);
    const past=new Set(journal.flatMap(j=>j.answers.filter(a=>['correct','wrong'].includes(a.result)).map(a=>a.id)));
    const due=edges.map(e=>({...e,origin:Array.from({length:65},(_,i)=>i+1).find(n=>v47Groups(n-1,options).some(g=>g.ids.includes(e.after)))||65}));
    if(!due.some(e=>course>=e.origin-4&&(!past.has(e.after)||!e.before.some(id=>past.has(id))))&&!chosen.some(x=>edges.some(e=>e.after===x.id)))return chosen;
    const pool=eligiblePool(exercises,state,ev,options).filter(q=>v47CalendarAllowed(q,state,options));
    const eligible=new Set(pool.map(q=>q.id));
    const reasonProtected=new Set(['rappel_erreur_aide','renforcement_lacune','transfert_contexte','rappel_transfert_v40','couverture_v47','report_v47','preparation_v47','contraste_v39','contraste_v48']);
    const groups=[...v47Groups(state.completed,options),...v47Groups(state.completed,{...options,v47Calendar:false}),...v47DeferredGroups(state,exercises,options)].map(g=>({...g,keys:new Set(g.ids.map(id=>byId.get(id)).filter(Boolean).map(v47Decision))}));
    const isHit=(qs,g)=>qs.some(q=>g.ids.includes(q.id)||g.keys.has(v47Decision(q)));
    const preview=deck=>{const probe=JSON.parse(JSON.stringify(state)),warnings=[];
      const admitted=vp2Admit(deck,state,exercises,options);
      if(!admitted)return {qs:[],rows:[],ids:new Set(),warnings:['VP2 quota'],violations:[],ok:false};
      const qs=c10Serve(admitted.map(x=>({...x})),probe,exercises,{...options,observe:undefined,c10ProbeWarnings:warnings},byId);
      const rows=probe.active?.selection||[];
      let novel=false,prefix=true;
      for(const row of rows){if(row.kind==='nouveau')novel=true;else if(row.kind!=='revision'||novel)prefix=false;}
      const ids=new Set(qs.map(q=>q.id));
      const violations=edges.filter(e=>ids.has(e.after)&&!e.before.some(id=>past.has(id)||qs.some((q,i)=>q.id===id&&i<qs.findIndex(x=>x.id===e.after)&&rows[i]?.kind==='nouveau')));
      return {qs,rows,ids,warnings,violations,ok:!warnings.length&&qs.length===10&&ids.size===10&&rows.length===10&&prefix&&passOrderOK(qs,state.completed)&&learningOrderOK(qs,state)};
    };
    const base=preview(chosen);if(!base.ok)return chosen;
    let current=chosen, cur=base;
    const reports=[];
    // Unattempted, unprepared target is never a genuine reminder of that
    // decision. Deferring it is explicit; never remove a real error recall.
    const protectedRow=row=>row.kind==='revision'||reasonProtected.has(row.reason)||past.has(row.id)||!!state.entries[row.id];
    const protect=new Set(base.rows.filter(protectedRow).map(row=>row.id));
    const ready=e=>e.before.some(id=>past.has(id));
    const already=e=>e.before.some(id=>cur.ids.has(id));
    const targetIn=e=>cur.ids.has(e.after);
    const sortCards=qs=>qs.slice().sort((a,b)=>a.difficulty-b.difficulty||(metadata(a).stage||0)-(metadata(b).stage||0)||a.id.localeCompare(b.id));
    const foundation=e=>{
      // Actual blockers of producer, not predicted correct answers.
      const blocked=e.before.map(id=>byId.get(id)).filter(Boolean);
      const needs=new Map();
      for(const q of blocked){const m=metadata(q),res=evaluate(q,state,ev,options);
        for(const r of m.requires){const deficit=Math.max(0,r.minExposure-(ev.seen.get(r.concept)?.size||0));if(deficit)needs.set(r.concept,Math.max(needs.get(r.concept)||0,deficit));}
        if(res.reasons.some(v=>v==='difficulty-independent'||v==='difficulty-foundation')){
          const lower=(ev.byConcept.get(m.concept)||[]).filter(x=>x.difficulty<q.difficulty);
          if(lower.length)needs.set(m.concept,Math.max(1,needs.get(m.concept)||0));
        }
      }
      return sortCards(pool.filter(q=>needs.has(metadata(q).concept)&&q.difficulty<=3&&metadata(q).stage<=1&&!past.has(q.id)&&!cur.ids.has(q.id)));
    };
    const canKeep=(trial,removedTarget)=>{
      if(!trial.ok||trial.violations.some(e=>!cur.violations.some(old=>old.after===e.after)))return false;
      if([...protect].some(id=>!trial.ids.has(id)&&id!==removedTarget))return false;
      if(new Set(trial.qs.map(family)).size<new Set(cur.qs.map(family)).size)return false;
      if(trial.qs.filter(q=>q.difficulty>=4).length>base.qs.filter(q=>q.difficulty>=4).length)return false;
      if(trial.qs.filter(openingPass).length>base.qs.filter(openingPass).length)return false;
      // Current group loss is allowed only for the unprepared dependent
      // itself, with explicit debt. No other group or protected recall lost.
      return groups.every(g=>!isHit(cur.qs,g)||isHit(trial.qs,g)||removedTarget&&g.ids.includes(removedTarget));
    };
    const replace=(e,candidates,mode)=>{
      const donors=cur.rows.filter(r=>!protect.has(r.id)&&r.kind==='nouveau'&&!edges.some(x=>x.before.includes(r.id)||x.after===r.id)).map(r=>r.id);
      if(mode==='blocked'&&targetIn(e)&&!past.has(e.after)&&!state.entries[e.after]&&!['rappel_erreur_aide','renforcement_lacune','rappel_transfert_v40'].includes(cur.rows.find(r=>r.id===e.after)?.reason))donors.push(e.after);
      // No new equivalent can duplicate a family already in the deck.
      let tested=0,best=null;
      for(const q of candidates.slice(0,12))for(const id of donors){
        if(++tested>45)break;
        if(!eligible.has(q.id)||cur.ids.has(q.id)||cur.qs.some(x=>x.id!==id&&family(x)===family(q)))continue;
        const k=current.findIndex(x=>x.id===id);if(k<0)continue;
        const draft=current.map((x,i)=>i===k?{id:q.id,kind:'nouveau',reason:mode==='debt'?'report_v47':'preparation_v47'}:x);
        const trial=preview(draft),deferred=id===e.after?id:null;
        if(!canKeep(trial,deferred)||!trial.ids.has(q.id))continue;
        if(mode==='blocked'&&trial.violations.some(x=>x.after===e.after))continue;
        if(mode==='debt'&&!trial.ids.has(e.after))continue;
        const loss=groups.filter(g=>isHit(cur.qs,g)&&!isHit(trial.qs,g)).map(g=>g.ids);
        const score=[trial.violations.length,loss.length,deferred?1:0,q.difficulty,donors.indexOf(id)];
        if(!best||score.some((v,i)=>v<best.score[i]&&score.slice(0,i).every((a,j)=>a===best.score[j])))best={draft,trial,id,q,loss,score};
        if(best&&best.score[0]===0&&best.score[1]===0&&best.score[2]===0)break;
      }
      if(!best)return false;
      reports.push({rule:e.name,mode,added:best.q.id,removed:best.id,loss:best.loss,deferredTarget:best.id===e.after?e.after:null});current=vp2Admit(best.draft,state,exercises,options)||best.draft;cur=best.trial;return true;
    };
    // 1. Resolve immediately selected violations, even if they are new
    // transfers within an already familiar broad concept.
    for(const e of due.filter(e=>cur.violations.some(v=>v.after===e.after))){
      const producers=sortCards(e.before.map(id=>byId.get(id)).filter(q=>q&&eligible.has(q.id)&&!past.has(q.id)&&!cur.ids.has(q.id)));
      if(replace(e,producers,'blocked'))continue;
      replace(e,foundation(e),'blocked');
    }
    // 2. Rolling preparation for every qualified chain, starting before
    // the curriculum deadline, and persisting past it if still unresolved.
    for(const e of due.filter(e=>course>=e.origin-4&&!ready(e)&&!already(e)&&!targetIn(e))){
      const producers=sortCards(e.before.map(id=>byId.get(id)).filter(q=>q&&eligible.has(q.id)&&!cur.ids.has(q.id)));
      if(replace(e,producers,'prepare'))continue;
      replace(e,foundation(e),'prepare');
    }
    // 3. Revisit missed curriculum target as soon as its producer has
    // actually been worked. The journal, not a fictional future, closes it.
    for(const e of due.filter(e=>course>=e.origin&&ready(e)&&!past.has(e.after)&&!targetIn(e))){
      const q=byId.get(e.after);if(q&&eligible.has(q.id))replace(e,[q],'debt');
    }
    if(typeof options.observe==='function'&&(reports.length||cur.violations.length))options.observe({session:course,convergence:{reports,remaining:cur.violations.map(e=>e.after),due:due.filter(e=>course>=e.origin&&!past.has(e.after)&&!cur.ids.has(e.after)).map(e=>e.after)}});
    return current;
  }

  // Rolling facet obligations, reconstructed solely from the actual journal.
  function convergenceFacets(chosen,state,exercises,options,byId){
    const course=state.completed+1;
    if(!v47CalendarEnabled(options)||options.v50Curriculum!==true||course<39||course>65||chosen.length!==10)return chosen;
    const ev=evidence(state,exercises),edges=c10PreEdges;
    const pool=eligiblePool(exercises,state,ev,options).filter(q=>v47CalendarAllowed(q,state,options)),eligible=new Set(pool.map(q=>q.id));
    const journal=(state.journal||[]).filter(j=>j.mode==='parcours'&&j.session<=state.completed&&j.answers?.length===10);
    const complete=new Set(journal.map(j=>j.session)),past=new Set(),lastKey=new Map(),lastId=new Map();
    for(const j of journal)for(const a of j.answers){if(!['correct','wrong'].includes(a.result))continue;const q=byId.get(a.id);if(!q)continue;past.add(a.id);lastId.set(a.id,Math.max(j.session,lastId.get(a.id)||0));const k=v47Decision(q);lastKey.set(k,Math.max(j.session,lastKey.get(k)||0));}
    const group=(g,origin)=>({...g,origin,keys:new Set(g.ids.map(id=>byId.get(id)).filter(Boolean).map(v47Decision))});
    const currentGroups=[...v47Groups(state.completed,options),...v47Groups(state.completed,{...options,v47Calendar:false}),...v47DeferredGroups(state,exercises,options)].map(g=>group(g,course));
    const hits=(qs,g)=>qs.some(q=>g.ids.includes(q.id)||g.keys.has(v47Decision(q)));
    const objective=g=>['objectif','transition'].includes(g.role);
    const attempted=g=>Math.max(0,...g.ids.map(id=>lastId.get(id)||0),...[...g.keys].map(k=>lastKey.get(k)||0));
    const debts=[];
    for(let n=39;n<course;n++)if(complete.has(n))for(const raw of v47Groups(n-1,options)){if(raw.timing==='apres_trois_cas')continue;const g=group(raw,n);if(attempted(g)>=(objective(g)?1:n))continue;debts.push(g);}
    const preview=deck=>{const probe=JSON.parse(JSON.stringify(state)),warnings=[];
      const admitted=vp2Admit(deck,state,exercises,options);
      if(!admitted)return {qs:[],rows:[],ids:new Set(),warnings:['VP2 quota'],violations:[],ok:false};
      const qs=c10Serve(admitted.map(x=>({...x})),probe,exercises,{...options,observe:undefined,c10ProbeWarnings:warnings},byId),rows=probe.active?.selection||[];
      let novel=false,prefix=true;for(const row of rows){if(row.kind==='nouveau')novel=true;else if(row.kind!=='revision'||novel)prefix=false;}
      const ids=new Set(qs.map(q=>q.id)),violations=edges.filter(e=>ids.has(e.after)&&!e.before.some(id=>past.has(id)||qs.some((q,i)=>q.id===id&&i<qs.findIndex(x=>x.id===e.after)&&rows[i]?.kind==='nouveau')));
      return {qs,rows,ids,violations,ok:!warnings.length&&qs.length===10&&ids.size===10&&rows.length===10&&prefix&&passOrderOK(qs,state.completed)&&learningOrderOK(qs,state)};
    };
    const base=preview(chosen);if(!base.ok)return chosen;let result=chosen,cur=base;
    const history=v48RecallEvidence(state,exercises),safeReasons=new Set(['nouveau_qcm','complement_catalogue','equilibre_ouvertures','pertinence_v40','rappel_nouvelle_situation','rappel_question']);
    const donors=()=>cur.rows.filter(r=>{const q=byId.get(r.id);if(!q||!safeReasons.has(r.reason)||edges.some(e=>e.before.includes(r.id)||e.after===r.id))return false;
      if(ev.weakConcept[metadata(q).concept]||ev.localFragility.has(metadata(q).concept)||state.entries[r.id]&&weakAnswer(state.entries[r.id]))return false;
      return r.kind==='nouveau'&&!past.has(r.id)&&!state.entries[r.id]||r.kind==='revision'&&v48RecallStatus(q,state,history).stable;});
    const viable=(q,drop)=>eligible.has(q.id)&&!cur.ids.has(q.id)&&!cur.qs.some(x=>x.id!==drop&&family(x)===family(q))&&!edges.some(e=>e.after===q.id&&!e.before.some(id=>past.has(id)||cur.ids.has(id)&&id!==drop));
    const pick=(tasks,dropTarget=null)=>{let count=0;const ds=dropTarget?[{id:dropTarget}]:donors();if(!ds.length)return false;
      for(const task of tasks)for(const q of task.cards.slice(0,8))for(const d of ds){if(!viable(q,d.id))continue;
        const draft=result.map(x=>x.id===d.id?{id:q.id,kind:past.has(q.id)||state.entries[q.id]?'revision':'nouveau',reason:task.reason}:x);if(!draft.some(x=>x.id===q.id))continue;
        const deck=draft.map(x=>byId.get(x.id));
        if(currentGroups.some(g=>hits(cur.qs,g)&&!hits(deck,g)&&!(dropTarget&&g.ids.includes(dropTarget))))continue;
        if(new Set(deck.map(family)).size<new Set(cur.qs.map(family)).size||deck.filter(openingPass).length>base.qs.filter(openingPass).length)continue;
        if(!dropTarget&&deck.filter(q=>q.difficulty>=4).length>base.qs.filter(q=>q.difficulty>=4).length&&task.type!=='current'&&!(task.type==='current-reinvestment'&&q.difficulty<=(ev.localTargets.get(metadata(q).concept)||0)&&!ev.localFragility.has(metadata(q).concept)))continue;
        if(++count>18)return false;const next=preview(draft);
        if(!next.ok||next.violations.some(e=>!cur.violations.some(x=>x.after===e.after))||dropTarget&&next.violations.some(e=>e.after===dropTarget))continue;
        if(cur.rows.some(r=>r.id!==d.id&&!next.ids.has(r.id)))continue;
        result=vp2Admit(draft,state,exercises,options)||draft;cur=next;
        if(typeof options.observe==='function')options.observe({session:course,facetPlan:{type:task.type,origin:task.origin,added:q.id,removed:d.id,blockedTarget:dropTarget}});return true;
      }return false;};
    const order=qs=>qs.slice().sort((a,b)=>a.difficulty-b.difficulty||(+past.has(a.id))-(+past.has(b.id))||a.id.localeCompare(b.id));
    const candidates=g=>order(g.ids.map(id=>byId.get(id)).filter(q=>q&&eligible.has(q.id)&&!cur.ids.has(q.id)));
    const tasksFor=(gs,type)=>gs.filter(g=>!hits(cur.qs,g)).map(g=>({type,origin:g.origin,reason:type==='current'?'couverture_v47':'report_v47',cards:candidates(g)})).filter(t=>t.cards.length);
    // Defer a never-attempted dependent, never an actual error recall.
    for(const e of cur.violations.slice()){
      if(past.has(e.after)||state.entries[e.after])continue;const row=cur.rows.find(r=>r.id===e.after);if(!row||row.kind!=='nouveau'||!new Set([...safeReasons,'renforcement_lacune','transfert_contexte','couverture_v47','report_v47','preparation_v47']).has(row.reason))continue;
      const producers=order(e.before.map(id=>byId.get(id)).filter(q=>q&&eligible.has(q.id)));
      const target=byId.get(e.after), blockedKey=v47Decision(target);
      const fallback=pool.filter(q=>q.difficulty<=target.difficulty&&v47Decision(q)!==blockedKey&&!cur.ids.has(q.id)&&!past.has(q.id)&&!state.entries[q.id]).sort((a,b)=>(+(metadata(b).concept===metadata(target).concept))-(+(metadata(a).concept===metadata(target).concept))||a.difficulty-b.difficulty||a.id.localeCompare(b.id));
      pick([{type:'producer',origin:course,reason:'preparation_v47',cards:producers},...tasksFor(currentGroups.filter(objective).filter(g=>!g.keys.has(blockedKey)),'current'),{type:'fallback',origin:course,reason:'nouveau_qcm',cards:fallback}],e.after);
    }
    // Give opportunities for missing autonomous proofs before advanced objectives.
    if(course<56)return result;
    const prep=[],coveredConcepts=new Set(cur.qs.map(q=>metadata(q).concept));
    for(let n=course+1;n<=Math.min(65,course+6);n++)for(const g of v47Groups(n-1,options)){
      if(!objective(g))continue;const targets=g.ids.map(id=>byId.get(id)).filter(Boolean);if(!targets.length||targets.some(q=>evaluate(q,state,ev,options).eligible))continue;
      for(const t of targets){const m=metadata(t);if(t.difficulty<4||!evaluate(t,state,ev,options).reasons.includes('difficulty-independent'))continue;
        const keys=(ev.byConcept.get(m.concept)||[]).some(q=>q.difficulty<t.difficulty)?[m.concept]:m.requires.map(r=>r.concept);
        for(const k of keys){if(coveredConcepts.has(k)||!ev.seen.has(k))continue;
          const proofs=(ev.proofs.get(k)||[]).filter(p=>p.difficulty<t.difficulty),sessions=new Set(proofs.map(p=>p.session)),families=new Set(proofs.map(p=>p.family));if(sessions.size>=(t.difficulty===5?3:2))continue;
          const cards=pool.filter(q=>metadata(q).concept===k&&q.difficulty<t.difficulty&&q.difficulty<=3&&!cur.ids.has(q.id)).sort((a,b)=>(+families.has(family(a)))-(+families.has(family(b)))||(+past.has(a.id))-(+past.has(b.id))||a.difficulty-b.difficulty||a.id.localeCompare(b.id));
          if(cards.length&&!prep.some(p=>p.concept===k))prep.push({type:'preparation',concept:k,origin:n,reason:'preparation_v47',cards});
        }
      }
    }
    pick([...tasksFor(currentGroups.filter(objective),'current'),...prep,...tasksFor(currentGroups.filter(g=>!objective(g)),'current-reinvestment'),...tasksFor(debts.filter(objective),'debt'),...tasksFor(debts.filter(g=>!objective(g)),'debt')]);
    // Do the existing objective/preparation pass first, then one guarded catch-up.
    if(course>=63){
      const unseen=tasksFor(currentGroups.filter(g=>!objective(g)&&attempted(g)===0),'current-reinvestment');
      pick(unseen);
    }
    return result;
  }

  // VP3: opt-in revision of fresh S2/S3; only reviewed equivalences.
  function vp3EarlyRepair(chosen,state,exercises,options,byId){
    if(state.completed<1||state.completed>2||state.active||chosen.length!==10)return chosen;
    const pairs={
      'SEF-PN26-M1-002':['SEF-PN26-M1-001'],
      'SEF-PN26-M1-004':['SEF-Q400-A-010'],
      'SEF-N008-2':['SEF-Q400-A-010'],
      'SEF-Q400-A-009':['SEF-PN26-M1-001'],
      'SEF-Q26-M1-003':['SEF-EDITORIAL-S1-V5-07'],
      'SEF-002-3':['SEF-Q685-B-004'],
      'SEF-015-1':['SEF-Q400-A-026','V2-M1-032']
    };
    const history=(state.journal||[]).filter(j=>j.mode==='parcours'&&j.session<=state.completed).flatMap(j=>j.answers.filter(a=>['correct','wrong'].includes(a.result)));
    if((state.journal||[]).length!==state.completed||history.length!==10*state.completed)return chosen;
    const witnesses=id=>history.filter(a=>a.id===id||(pairs[id]||[]).includes(a.id));
    const last=id=>witnesses(id).at(-1);
    const role=row=>{const a=last(row.id);return a?{...row,kind:'revision',reason:weakAnswer(a)?'rappel_erreur_aide':a.id===row.id?'rappel_question':'rappel_nouvelle_situation'}:row;};
    const cap=history.some(weakAnswer)?3:2;
    const ev=evidence(state,exercises),keys=new Set(history.map(a=>v48RecallKey(byId.get(a.id))));
    const pastConcepts=new Set(history.map(a=>metadata(byId.get(a.id)).concept));
    const before=chosen.map(row=>({...row}));
    let rows=before.map(role);
    const order=rs=>[...rs.filter(r=>r.kind==='revision'),...rs.filter(r=>r.kind!=='revision')];
    const valid=rs=>{const ds=rs.map(r=>byId.get(r.id));return rs.length===10&&new Set(rs.map(r=>r.id)).size===10&&(passOrderOK(ds,state.completed)||rs.every((r,i)=>r.id===before[i].id)&&state.completed===1&&[editorialEarlyDecks[1],editorialEarlyDecksV13[1]].some(ids=>ids.join('|')===rs.map(r=>r.id).join('|')))&&learningOrderOK(ds,state);};
    while(rows.filter(r=>r.kind==='revision').length>cap){
      const donors=rows.filter(r=>r.kind==='revision'&&last(r.id)&&!weakAnswer(last(r.id))&&!openingPass(byId.get(r.id)));
      let found=null;
      for(const donor of donors){
        const old=byId.get(donor.id),selected=new Set(rows.map(r=>r.id)),currentKeys=new Set(rows.map(r=>v48RecallKey(byId.get(r.id))));
        const pool=eligiblePool(exercises,state,ev,options).filter(q=>!selected.has(q.id)&&!state.entries[q.id]&&!last(q.id)&&!keys.has(v48RecallKey(q))&&!currentKeys.has(v48RecallKey(q))&&!pastConcepts.has(metadata(q).concept)&&q.difficulty<=Math.max(...rows.map(r=>byId.get(r.id).difficulty))&&!openingPass(q)&&evaluate(q,state,ev,options).eligible&&v47CalendarAllowed(q,state,options));
        pool.sort((a,b)=>Number(b.theme===old.theme)-Number(a.theme===old.theme)||a.difficulty-b.difficulty||a.id.localeCompare(b.id));
        for(const q of pool){const trial=order(rows.map(r=>r.id===donor.id?{id:q.id,kind:'nouveau',reason:'nouveau_qcm'}:r));if(valid(trial)){found=trial;break;}}
        if(found)break;
      }
      if(!found){console.warn('VP3 S2/S3: quota sans substitution admissible C'+(state.completed+1));return before;}
      rows=found;
    }
    rows=order(rows);
    if(!valid(rows)){console.warn('VP3 S2/S3: ordre incompatible C'+(state.completed+1));return before;}
    return rows;
  }
  function start(state,exercises,options={}){
    const byId=new Map(exercises.map(x=>[x.id,x]));
    const editorialReady=editorialS1Ready(state,byId,options);
    const earlyDeck=editorialEarlyDeck(state,byId,options,exercises);
    if(state.active){
      if(state.active.ids.every(id=>byId.has(id))){
        const deck=state.active.ids.map(id=>byId.get(id));
        // Une ancienne séance jamais entamée peut être recalculée.
        // Une séance commencée conserve exactement ses réponses et son ordre.
        const untouched=state.active.mode!=='consolidation'&&state.active.index===0&&
          Object.keys(state.active.answers||{}).length===0;
        if(!untouched||passOrderOK(deck,state.completed)||([editorialEarlyDecks[state.completed],editorialEarlyDecksV13[state.completed]].some(ids=>ids&&state.active.ids.join('|')===ids.join('|'))))return deck;
      }
      state.active=null;
    }
    if(editorialReady&&!Object.keys(state.entries||{}).length&&!(state.journal||[]).length){
      state.active={ids:editorialS1Ids.slice(),index:0,answers:{},createdAt:0,
        selection:editorialS1Ids.map(id=>({id,kind:'nouveau',reason:'equilibre_ouvertures'}))};
      return spaceFreshCourse(state,exercises,options,byId);
    }
    if(earlyDeck){
      let rows=earlyDeck.map(id=>({id,kind:Object.hasOwn(state.entries||{},id)?'revision':'nouveau',
          reason:Object.hasOwn(state.entries||{},id)?'rappel_question':'nouveau_qcm'}));
      rows=vp3EarlyRepair(rows,state,exercises,options,byId);
      state.active={ids:rows.map(r=>r.id),index:0,answers:{},createdAt:state.completed,selection:rows};
      return spaceFreshCourse(state,exercises,options,byId);
    }
    let chosen=select(exercises,state,10,options);
    if(vp2Gate(state,exercises,options)&&chosen.length!==10)throw Error('VP2 M01: insufficient admissible learning inventory C'+(state.completed+1)+' ('+chosen.length+'/10)');
    // M5: S4 explicitly promises transfer to response over 2SA.
    // One existing eligible card, replacing only an ordinary duplicate decision.
    if(options.v52CoverageS4===true&&state.completed===3&&chosen.length===10){
      const target=byId.get('SEF-Q400-B-015');
      const qs=chosen.map(x=>byId.get(x.id));
      const already=qs.some(q=>metadata(q)?.concept==='sa2.seuil'&&q.auction[0]==='Partenaire : 2SA');
      const ev=evidence(state,exercises);
      if(target&&!already&&evaluate(target,state,ev,options).eligible&&v47CalendarAllowed(target,state,options)&&!qs.some(q=>family(q)===family(target))){
        let index=chosen.findLastIndex((x,i)=>x.id==='SEF-Q685-B-015'&&x.kind==='nouveau'&&x.reason==='nouveau_qcm'&&
          qs.some((q,j)=>j!==i&&v47Decision(q)===v47Decision(qs[i]))&&!state.entries[x.id]&&!ev.weakConcept[metadata(qs[i]).concept]);
        // R03 : repli uniquement sur une invitation 1SA redondante, non protégée.
        if(index<0)index=chosen.findLastIndex((x,i)=>x.kind==='nouveau'&&['nouveau_qcm','pertinence_v40'].includes(x.reason)&&
          qs[i].auction.length===1&&qs[i].auction[0]==='Partenaire : 1SA'&&bid(qs[i])==='2SA'&&
          qs.some((q,j)=>j!==i&&v47Decision(q)===v47Decision(qs[i]))&&
          !state.entries[x.id]&&!ev.weakConcept[metadata(qs[i]).concept]&&!ev.localFragility.has(metadata(qs[i]).concept));
        if(index>=0){
          const trial=chosen.map((x,i)=>i===index?{id:target.id,kind:'nouveau',reason:'couverture_v47'}:x);
          const deck=trial.map(x=>byId.get(x.id));
          if(new Set(deck.map(q=>q.id)).size===10&&passOrderOK(deck,state.completed)&&learningOrderOK(deck,state))chosen=vp2Admit(trial,state,exercises,options)||chosen;
        }
      }
    }
    // C05: introduce the 4C pass-or-correct request before first correction.
    // Only the fresh coverage donor in the initial Gambling transfer group.
    if(options.coordSemanticRecall===true&&state.completed===53&&chosen.length===10){
      const requests=['SEF-L27-004','SEF-Q26-M2-015','SEF-Q685-D-035','SEF-Q685-D-174','V2-M2-042'];
      const target=byId.get('SEF-L27-004'),donor='SEF-Q400-D-038';
      const qs=chosen.map(x=>byId.get(x.id));
      const ix=chosen.findIndex(x=>x.id===donor&&x.kind==='nouveau'&&x.reason==='couverture_v47');
      if(ix>=0&&target&&!state.entries[donor]&&!requests.some(id=>Object.hasOwn(state.entries||{},id)||chosen.some(x=>x.id===id))&&
         qs.some(q=>metadata(q)?.concept==='sa.gambling'&&!(q.auction||[]).length)&&
         !qs.some(q=>family(q)===family(target))){
        const ev=evidence(state,exercises);
        if(evaluate(target,state,ev,options).eligible&&v47CalendarAllowed(target,state,options)){
          const trial=chosen.map((x,i)=>i===ix?{id:target.id,kind:'nouveau',reason:'couverture_v47'}:x),nd=trial.map(x=>byId.get(x.id));
          const before=v47CoverageReceipt(state,exercises,qs,options),after=v47CoverageReceipt(state,exercises,nd,options);
          if(new Set(nd.map(q=>q.id)).size===10&&passOrderOK(nd,state.completed)&&learningOrderOK(nd,state)&&
             before.every((g,i)=>(!g.exact.length||after[i].exact.length)&&(!g.equivalent.length||after[i].equivalent.length))){
            chosen=vp2Admit(trial,state,exercises,options)||chosen;
          }
        }
      }
    }
    // C06: narrow C53 test, preserve every recall, reinforcement and represented group.
    if(v47CalendarEnabled(options)&&options.v50Curriculum===true&&state.completed===52&&chosen.length===10){
      const qs=chosen.map(x=>byId.get(x.id)), ev=evidence(state,exercises);
      const ids=['SEF-Q26-M6-012','SEF-Q685-D-138'];
      const idx=chosen.findIndex(x=>x.id==='SEF-Q400-D-064'&&x.kind==='nouveau'&&x.reason==='nouveau_qcm');
      if(idx>=0&&!ids.some(id=>chosen.some(x=>x.id===id))&&!state.entries[chosen[idx].id]&&!ev.weakConcept[metadata(qs[idx]).concept]&&!ev.localFragility.has(metadata(qs[idx]).concept)&&!coordRecall(qs[idx],state)){
        const history=v48RecallEvidence(state,exercises);
        for(const id of ids){
          const q=byId.get(id);
          if(!q||state.entries[id]||qs.some(x=>family(x)===family(q))||coordRecall(q,state)||(history.get(v48RecallKey(q))||[]).length||!evaluate(q,state,ev,options).eligible||!v47CalendarAllowed(q,state,options)||!eligiblePool(exercises,state,ev,options).some(x=>x.id===id))continue;
          const local=ev.localTargets.get(metadata(q).concept);
          if(q.difficulty>qs[idx].difficulty&&!(q.difficulty<=3&&local!==undefined&&q.difficulty<=local))continue;
          const trial=chosen.map((x,i)=>i===idx?{id,kind:'nouveau',reason:'couverture_v47'}:x),deck=trial.map(x=>byId.get(x.id));
          const before=v47CoverageReceipt(state,exercises,qs,options),after=v47CoverageReceipt(state,exercises,deck,options);
          if(new Set(deck.map(q=>q.id)).size===10&&passOrderOK(deck,state.completed)&&learningOrderOK(deck,state)&&before.every((g,i)=>(!g.exact.length||after[i].exact.length)&&(!g.equivalent.length||after[i].equivalent.length))){const admitted=vp2Admit(trial,state,exercises,options);if(admitted){chosen=admitted;break;}}
        }
      }
    }
    const c10NativeChosen=chosen;
    const i01PlanResult=i01Plan(chosen,exercises,state,options);
    if(i01PlanResult.blocked)throw Error('I01 hard conflict: '+JSON.stringify(i01PlanResult.blocked));
    chosen=i01PlanResult.chosen;
    if(!chosen.length)return [];
    // Transactional preview of the same final serving pipeline. Do not commit
    // a selection that fails native dependency ordering after role refinement.
    if(chosen.some((x,i)=>x.id!==c10NativeChosen[i]?.id||x.kind!==c10NativeChosen[i]?.kind||x.reason!==c10NativeChosen[i]?.reason)){
      const probe=JSON.parse(JSON.stringify(state)), warnings=[];
      const trial=c10Serve(chosen.map(x=>({...x})),probe,exercises,{...options,c10ProbeWarnings:warnings},byId);
      let novel=false, prefix=true;
      for(const row of probe.active?.selection||[]){if(row.kind==='nouveau')novel=true;else if(row.kind!=='revision'||novel)prefix=false;}
      if(warnings.length||trial.length!==10||probe.active?.selection?.length!==10||!prefix||!passOrderOK(trial,state.completed)||!learningOrderOK(trial,state)){
        if(i01Spec(options))throw Error('I01 final-order reservation conflict: '+JSON.stringify(warnings));
        if(typeof options.observe==='function')options.observe({session:state.completed+1,c10RejectedReservation:{warnings,prefix,ids:chosen.map(x=>x.id)}});
        chosen=c10NativeChosen;
      }
    }
    chosen=convergencePlan(chosen,state,exercises,options,byId);
    chosen=convergenceFacets(chosen,state,exercises,options,byId);
    if(state.completed>=3){
      const pairs={"SEF-V3-036-1":"SEF-ED-CONV-SEF-V3-036-1","SEF-Q685-D-011":"SEF-ED-CONV-SEF-Q685-D-011"};
      const gate=vp2Gate(state,exercises,options);
      if(gate){for(let i=0;i<chosen.length;i++){
        const row=chosen[i],id=pairs[row.id];if(!id||row.kind!=='nouveau'||state.entries[row.id]||state.entries[id]||chosen.some(x=>x.id===id))continue;
        const old=byId.get(row.id),q=byId.get(id);if(!old||!q||v47Decision(old)!==v47Decision(q)||old.answer!==q.answer||old.difficulty!==q.difficulty||gate.role(q).kind!==gate.role(old).kind||gate.role(q).evidence.usable===false||!gate.ctx.eligibility(q))continue;
        const trial=chosen.map((x,j)=>i===j?{...x,id}:x),oldDeck=chosen.map(x=>byId.get(x.id)),newDeck=trial.map(x=>byId.get(x.id));
        const before=v47CoverageReceipt(state,exercises,oldDeck,options),after=v47CoverageReceipt(state,exercises,newDeck,options);
        if(before.some((g,j)=>(g.exact.length||g.equivalent.length)&&!(after[j]?.exact.length||after[j]?.equivalent.length)))continue;
        const admitted=vp2Admit(trial,state,exercises,options);if(!admitted||admitted.some((r,j)=>r.kind!==chosen[j].kind))continue;
        const probe=JSON.parse(JSON.stringify(state)),warnings=[];
        try{const served=c10Serve(admitted,probe,exercises,{...options,c10ProbeWarnings:warnings},byId);if(served.length===10&&!warnings.length&&served.some(q=>q.id===id))chosen=admitted;}catch(_){/* Safe fallback to original. */}
      }}
    }
    // VP3 pass 7: prepare S63 on an explicitly reviewed, redundant S62 facet.
    // Reserve the upcoming decision before serving the fresh deck; do not
    // touch errors, reports, prior saved decks, or any eligibility thresholds.
    if(state.completed===61&&options.vp3ExactCoverage!==false){
      const targetId='SEF-Q685-D-082', donorId='SEF-Q685-D-173', witnessId='SEF-L27-003';
      const gate=vp2Gate(state,exercises,options),target=byId.get(targetId),donor=byId.get(donorId),witness=byId.get(witnessId);
      const at=chosen.findIndex(r=>r.id===donorId&&r.kind==='nouveau'&&r.reason==='nouveau_qcm');
      const kept=chosen.find(r=>r.id===witnessId&&r.kind==='nouveau');
      let status='no-qualified-pair';
      // Optional anticipation is only suitable after broad, independently
      // observed mastery of the parent convention. Count actual ordinary
      // answers, not overall simulation profile or future answers. Reviews
      // are not used to award new mastery. This is an extra conservative
      // condition, not a change to native eligibility.
      const history=(state.journal||[]).filter(j=>j.mode==='parcours'&&j.session<=state.completed).flatMap(j=>j.answers.filter(a=>metadata(byId.get(a.id))?.concept==='michaels.intervention'&&['correct','wrong'].includes(a.result)).map(a=>({...a,session:j.session})));
      const clean=history.filter(a=>a.result==='correct'&&!weakAnswer(a));
      const mastery=history.length>=5&&clean.length/history.length>=.8&&new Set(clean.map(a=>a.session)).size>=2&&new Set(clean.map(a=>family(byId.get(a.id)))).size>=3&&history.at(-1)?.result==='correct'&&!weakAnswer(history.at(-1));
      const evidenceReport={attempts:history.length,clean:clean.length,sessions:new Set(clean.map(a=>a.session)).size,families:new Set(clean.map(a=>family(byId.get(a.id)))).size,mastery};
      // Guard the explicit equivalence: both solid long clubs, 14 H, outside
      // diamond ace, no other honor, no other four-card major, same opening
      // and distractors. Retain the longer, stronger borderline example.
      const reviewed=(q,n)=>q&&q.h===14&&q.shape[3]===n&&q.hand[3].join(',')===['A','R','D','V','10','9','8','7'].slice(0,n).join(',')&&q.hand[2].includes('A')&&q.auction.length===0&&q.answer==='1♣'&&q.difficulty===5;
      if(gate&&at>=0&&kept&&reviewed(donor,7)&&reviewed(witness,8)&&v48RecallKey(donor)===v48RecallKey(witness)&&JSON.stringify(donor.choices)===JSON.stringify(witness.choices)){
        status=mastery?'not-admitted':'anticipation-mastery-insufficient';
        const deck=chosen.map(r=>byId.get(r.id));
        if(mastery&&target&&gate.ctx.eligibility(target)&&gate.role(target).kind==='nouveau'&&gate.role(target).evidence.usable!==false&&!gate.ctx.byDecision.has(v48RecallKey(target))&&!state.entries[targetId]&&!deck.some(q=>v48RecallKey(q)===v48RecallKey(target)||family(q)===family(target))&&target.difficulty<=donor.difficulty){
          const trial=chosen.map((r,i)=>i===at?{id:targetId,kind:'nouveau',reason:'preparation_v47'}:r);
          const before=v47CoverageReceipt(state,exercises,deck,options),after=v47CoverageReceipt(state,exercises,trial.map(r=>byId.get(r.id)),options);
          const preserve=before.every((g,j)=>{const a=after[j];if(!a)return false;const k=new Set([...a.exact,...a.equivalent].map(id=>byId.get(id)).filter(Boolean).map(v48RecallKey));return [...g.exact,...g.equivalent].map(id=>byId.get(id)).filter(Boolean).every(q=>k.has(v48RecallKey(q)))&&(!g.exact.length||a.exact.length>0);});
          const admitted=preserve?vp2Admit(trial,state,exercises,options):null;
          if(admitted&&admitted.every((r,i)=>r.kind===chosen[i].kind)){
            const probe=JSON.parse(JSON.stringify(state)),warnings=[];
            try{const served=c10Serve(admitted,probe,exercises,{...options,c10ProbeWarnings:warnings,observe:undefined},byId);if(served.length===10&&!warnings.length&&served.some(q=>q.id===targetId)&&served.some(q=>q.id===witnessId)&&!served.some(q=>q.id===donorId)){chosen=admitted;status='reserved';}}catch(_){status='native-rejected';}
          }
        }
      }
      if(typeof options.observe==='function')options.observe({vp3ExactCoverage:{course:62,status,accepted:status==='reserved',target:targetId,donor:donorId,witness:witnessId,evidence:evidenceReport}});
    }
    return c10Serve(chosen,state,exercises,options,byId);
  }
  function c10Serve(chosen,state,exercises,options,byId){
    const vp2=vp2Gate(state,exercises,options);
    const isProbe=Array.isArray(options.c10ProbeWarnings);
    const vp2Failure=(detail)=>{state.active=null;if(isProbe){options.c10ProbeWarnings.push(detail);return [];}throw Error('VP2 M01: '+JSON.stringify(detail));};
    if(vp2){
      const admitted=vp2Admit(chosen,state,exercises,options);
      if(!admitted||admitted.length!==10||admitted.some((r,i)=>r.kind!==chosen[i].kind))return vp2Failure({type:'selection-invariant',course:state.completed+1,cap:vp2.cap});
      const ev=evidence(state,exercises);
      if(admitted.some(r=>!evaluate(byId.get(r.id),state,ev,options).eligible||!v47CalendarAllowed(byId.get(r.id),state,options)))return vp2Failure({type:'eligibility',course:state.completed+1});
    }
    // Le candidat est désactivé pour tous les appels historiques à deux arguments.
    // Le coordinateur doit fournir explicitement le module et passer la recette intégrée.
    let orderReferenceIds=null,orderSkillBase=null;
    const orderModule=options?.coherenceM2;
    if(orderModule?.schema==='QPJB_COHERENCE_M2_V1'&&typeof orderModule.order==='function'){
      const historical=chosen.map(x=>x.id),historicalDeck=historical.map(id=>byId.get(id));
      try{
        const common={session:state.completed+1,history:state,selected:chosen,metadataById:prerequis.byId};
        const plan=orderModule.order({...common,deck:historical,exercises:historicalDeck,preserveThemeOrder:true});
        let proposed=validOrderReference(historical,plan?.ids)&&
          changedOrderThemes(historical,plan.ids,byId).length===0&&passOrderOK(plan.ids.map(id=>byId.get(id)),state.completed)&&learningOrderOK(plan.ids.map(id=>byId.get(id)),state)
          ?plan.ids:historical;
        // A second pass starts from the already certified constrained M2
        // order. It may improve M3 transitions without changing any ID.
        if(options.coherenceFullOrder===true){
          const second=orderModule.order({...common,deck:proposed,exercises:proposed.map(id=>byId.get(id)),
            preserveThemeOrder:false,transitionGroups:options.transitionGroups});
          if(validOrderReference(proposed,second?.ids)&&passOrderOK(second.ids.map(id=>byId.get(id)),state.completed)&&learningOrderOK(second.ids.map(id=>byId.get(id)),state)){
            const changed=changedOrderThemes(historical,second.ids,byId);
            const base=Object.fromEntries(changed.map(t=>[t,state.skills[t]?{...state.skills[t]}:null]));
            if(!changed.length||validSkillBase(base,state.completed)){
              proposed=second.ids;
              if(changed.length)orderSkillBase=base;
            }
          }
        }
        if(proposed.some((id,i)=>id!==historical[i])){
          const byChoice=new Map(chosen.map(x=>[x.id,x]));
          chosen=proposed.map(id=>byChoice.get(id));
          orderReferenceIds=historical;
        }
      }catch(_){ /* Repli historique : aucun nouvel ordre ni état partiel. */ }
    }
    if(state.completed>=1&&state.completed<=2){
      chosen=vp3EarlyRepair(chosen,state,exercises,options,byId);orderReferenceIds=null;orderSkillBase=null;
    }
    state.active={ids:chosen.map(x=>x.id),index:0,answers:{},
      createdAt:state.completed,selection:chosen.map(x=>({
        id:x.id,kind:x.kind,reason:x.reason
      }))};
    if(orderReferenceIds)state.active.orderReferenceIds=orderReferenceIds.slice();
    if(orderReferenceIds&&orderSkillBase){
      state.active.orderSkillBase=orderSkillBase;
      state.active.orderSkillRecordedIds=[];
    }
    const i01Served=spaceFreshCourse(state,exercises,options,byId,true);
    if(vp2){
      const rows=state.active.selection;let novel=false,prefix=true;
      for(const row of rows){if(row.kind==='nouveau')novel=true;else if(row.kind!=='revision'||novel)prefix=false;}
      if(rows.length!==10||rows.filter(r=>r.kind==='revision').length>vp2.cap||!prefix||rows.some((r,i)=>r.id!==i01Served[i]?.id||vp2.role(i01Served[i]).kind!==r.kind)||!passOrderOK(i01Served,state.completed)||!learningOrderOK(i01Served,state))return vp2Failure({type:'served-order-or-role',course:state.completed+1,ids:rows.map(r=>r.id)});
      if(!isProbe&&typeof options.observe==='function')options.observe({vp2M01Recall:vp2RecallReport(state,exercises,options,rows.map(r=>r.id))});
    }
    const i01Conflict=i01FinalConflict(state,i01Served,options);
    if(i01Conflict){state.active=null;throw Error('I01 final hard conflict: '+JSON.stringify(i01Conflict));}
    return i01Served;
  }
  // Read-only study preview: exact same selector options and inactive state.
  // Caller must explicitly report quiz status; unknown/active contexts fail closed.
  function studySuggestions(state,exercises,options={}){
    const planner=options.coherenceM5;
    if(!state||state.active!==null||options.questionActive!==false||options.quizActive!==false||
       planner?.schema!=='QPJB_COHERENCE_M5_V1')return null;
    const phase=options.phase;
    if(phase!=='before'&&phase!=='after')return null;
    const session=phase==='before'?state.completed+1:state.completed;
    if(session<1)return null;
    const copy=JSON.parse(JSON.stringify(state));
    const deck=phase==='before'?start(copy,exercises,{...options,observe:undefined}):undefined;
    if(phase==='before'&&deck.length!==10)return null;
    const objective=options.coherenceM1?.plan?.({session,history:state,metadataById:prerequis.byId,candidates:deck||[]})||null;
    return planner.studyPlan({session,history:state,metadataById:prerequis.byId,
      selected:deck,objective,phase,questionActive:false,quizActive:false});
  }
  function advanceThemeSkill(prior,x,independent,completed){
    const skill=prior?{...prior}:{level:Math.max(1,x.difficulty===1?1:2),
      clean:0,errors:0,lastCleanSession:null,lastLevelChangeSession:null};
    if(independent){
      skill.errors=0;
      // Une seule preuve par rubrique et par séance : trois exercices
      // réussis à la suite ne doivent pas provoquer une promotion immédiate.
      if(x.difficulty>=skill.level&&skill.lastCleanSession!==completed){
        skill.clean++;
        skill.lastCleanSession=completed;
      }
      if(skill.clean>=3&&skill.lastLevelChangeSession!==completed){
        skill.level=Math.min(5,skill.level+1);
        skill.lastLevelChangeSession=completed;
        skill.clean=0;
      }
    }else{
      skill.clean=0;
      skill.errors++;
      if(skill.errors>=2){
        if(skill.lastLevelChangeSession!==completed){
          skill.level=Math.max(1,skill.level-1);
          skill.lastLevelChangeSession=completed;
        }
        skill.errors=0;
      }
    }
    return skill;
  }
  // Validate the snapshot by replaying the actual recording order first.
  // If anything is missing or corrupted, keep the already observed scores.
  function normalizeThemeOrder(state,active,byId){
    if(active.mode==='consolidation'||!validOrderReference(active.ids,active.orderReferenceIds)||
       !validOrderReference(active.ids,active.orderSkillRecordedIds)||!validSkillBase(active.orderSkillBase,state.completed))return false;
    const affected=changedOrderThemes(active.orderReferenceIds,active.ids,byId);
    if(!affected.length||affected.length!==Object.keys(active.orderSkillBase).length||
       affected.some(t=>!Object.hasOwn(active.orderSkillBase,t)))return false;
    const answers=new Map(active.ids.map((id,i)=>[id,active.answers[i]]));
    const replay=(theme,ids)=>{
      let skill=active.orderSkillBase[theme];
      for(const id of ids){
        const q=byId.get(id),a=answers.get(id);
        if(!q||!a)return null;
        if(q.theme===theme)skill=advanceThemeSkill(skill,q,a.result==='correct'&&!a.assisted&&!a.hadFreeError,state.completed);
      }
      return skill;
    };
    const next={};
    for(const theme of affected){
      const actual=replay(theme,active.orderSkillRecordedIds);
      if(!sameSkill(actual,state.skills[theme]))return false;
      const canonical=replay(theme,active.orderReferenceIds);
      if(!canonical)return false;
      next[theme]=canonical;
    }
    for(const [t,v] of Object.entries(next))state.skills[t]=v;
    return true;
  }
  function isFoundationActive(active){
    return active?.mode==='consolidation'&&active.ids?.length>=4&&active.ids.length<=6&&
      active.targets?.length===active.ids.length&&active.targets.every(t=>t==='foundation:recall');
  }
  function record(state,x,result,position,choice,assisted,hadFreeError,firstGuess){
    const active=state.active;
    if(!active||active.ids[position]!==x.id||Object.hasOwn(active.answers,position))return false;
    if(!['correct','wrong','skipped'].includes(result))return false;
    active.answers[position]={result,choice:typeof choice==='string'?choice:null,
      assisted:!!assisted,hadFreeError:!!hadFreeError,
      ...firstGuessEvidence({result,choice,hadFreeError,firstGuess:firstGuess!==x.answer?firstGuess:null})};
    if(isFoundationActive(active))return true;
    // Une réponse juste après une aide (ou une première mauvaise enchère
    // en saisie libre) n'est pas une preuve de maîtrise autonome.
    const independent=result==='correct'&&!assisted&&!hadFreeError;
    const old=state.entries[x.id]||{},streak=independent?(old.streak||0)+1:0;
    const assessment=active.mode==='consolidation'
      ?assessmentOf(old)
      :{result,assisted:!!assisted||!!hadFreeError,lastSession:state.completed};
    state.entries[x.id]={result,assisted:!!assisted||!!hadFreeError,lastSession:state.completed,
      due:state.completed+(independent?(streak===1?3:streak===2?8:18):1),
      seen:(old.seen||0)+1,streak,family:family(x),assessment};
    // V1.9 : la consolidation fournit un entraînement et des révisions réelles,
    // mais pas de preuve indépendante pour les niveaux et micro-compétences.
    // Sinon, sa numérotation (le même "completed" que la séance normale
    // suivante) pourrait bloquer l'évaluation de cette dernière.
    // Les résultats ciblés sont rapportés par finish() et restent traçables.
    if(active.mode==='consolidation')return true;
    state.skills[x.theme]=advanceThemeSkill(state.skills[x.theme],x,independent,state.completed);
    if(active.orderSkillBase&&Array.isArray(active.orderSkillRecordedIds))active.orderSkillRecordedIds.push(x.id);
    const mk=microKey(x);
    if(mk){
      const m=state.micros?.[mk]||{score:0,attempts:0,independent:0,
        lastSession:0,lastScoredSession:null,sessionBase:0,sessionResult:null};
      m.attempts=clamp(m.attempts+1,0,100000);
      if(independent)m.independent=clamp(m.independent+1,0,m.attempts);
      m.lastSession=state.completed;
      // Une séance entière apporte au maximum une preuve au sous-thème.
      // Une erreur dans la même séance prime sur un succès précédent.
      if(m.lastScoredSession!==state.completed){
        m.sessionBase=m.score;
        m.sessionResult=independent?'clean':'weak';
        m.score=clamp(m.sessionBase+(independent?1:-1),-3,3);
        m.lastScoredSession=state.completed;
      }else if(!independent&&m.sessionResult!=='weak'){
        m.sessionResult='weak';
        m.score=clamp(m.sessionBase-1,-3,3);
      }
      if(!state.micros)state.micros={};
      state.micros[mk]=m;
    }

    const ak=axisKey(x);
    if(ak){
      if(!state.axes)state.axes={};
      const a=state.axes[ak]||{score:0,attempts:0,independent:0,
        lastSession:0,lastScoredSession:null,sessionBase:0,sessionResult:null};
      a.attempts=clamp(a.attempts+1,0,100000);
      if(independent)a.independent=clamp(a.independent+1,0,a.attempts);
      a.lastSession=state.completed;
      // Une seule validation par axe et par séance. Une erreur/assistance
      // prime sur les réussites autonomes de la même séance.
      if(a.lastScoredSession!==state.completed){
        a.sessionBase=a.score;
        a.sessionResult=independent?'clean':'weak';
        a.score=clamp(a.sessionBase+(independent?1:-1),-3,3);
        a.lastScoredSession=state.completed;
      }else if(!independent&&a.sessionResult!=='weak'){
        a.sessionResult='weak';
        a.score=clamp(a.sessionBase-1,-3,3);
      }
      state.axes[ak]=a;
    }
    return true;
  }
  function move(state,index){
    if(state.active)state.active.index=clamp(int(index),0,state.active.ids.length-1);
  }
  function finish(state,exercises){
    if(!state.active)return false;
    if(Object.keys(state.active.answers).length!==state.active.ids.length)return false;
    // Journal prospectif : aucune réponse d'une séance ancienne n'est inventée.
    const active=state.active,byId=new Map((exercises||[]).map(x=>[x.id,x]));
    if(isFoundationActive(active)){
      if((state.foundationRecalls||[]).some(ev=>ev.session===state.completed+1))return false;
      const answers=active.ids.map((id,i)=>({id,...active.answers[i]}));
      (state.foundationRecalls??=[]).push({session:state.completed+1,recordedAt:new Date().toISOString(),answers});
      state.active=null;return true;
    }
    normalizeThemeOrder(state,active,byId);
    const record={
      mode:active.mode==='consolidation'?'consolidation':'parcours',
      session:state.completed+1,recordedAt:new Date().toISOString(),
      answers:active.ids.map((id,i)=>{
        const a=active.answers[i],q=byId.get(id);
        const reason=active.selection?.[i];
        return {id,result:a.result,choice:a.choice,assisted:a.assisted,
          hadFreeError:a.hadFreeError,...firstGuessEvidence(a),theme:q?.theme||null,
          difficulty:q?.difficulty??null,family:q?family(q):state.entries[id]?.family||null,
          micro:q?microKey(q):null,axis:q?axisKey(q):null,
          ...(validSelection(reason,id)?{
            selectionKind:reason.kind,selectionReason:reason.reason
          }:{})};
      })
    };
    if(record.mode==='parcours'&&validOrderReference(active.ids,active.orderReferenceIds))
      record.orderReferenceIds=active.orderReferenceIds.slice();
    if(!Array.isArray(state.journal))state.journal=[];
    state.journal.push(record);
    // Les séances ciblées consolident les preuves mais ne débloquent pas
    // artificiellement de nouvelles rubriques du parcours principal.
    if(state.active.mode==='consolidation'){
      state.lastConsolidation=reportFor(state.active,state.completed);
      state.lastConsolidatedAt=state.completed;
    }else state.completed++;
    state.active=null;return true;
  }
  function adjustDifficulty(state,choice){
    const delta={increase:1,same:0,decrease:-1};
    if(!state||state.active||state.completed<1||!Object.hasOwn(delta,choice))return false;
    if(!Array.isArray(state.difficultyFeedback))state.difficultyFeedback=[];
    const previous=state.difficultyFeedback.find(x=>x.session===state.completed);
    const old=previous?delta[previous.choice]:0;
    // R07: replay complete previous votes before replacing the current vote.
    // Clamping is not invertible: subtracting the old vote after saturation loses information.
    const prior=state.difficultyFeedback.filter(x=>x.session<state.completed).slice().sort((a,b)=>a.session-b.session);
    const complete=prior.length===state.completed-1&&prior.every((x,i)=>x.session===i+1&&Object.hasOwn(delta,x.choice))&&state.difficultyFeedback.filter(x=>x.session===state.completed).length<=1;
    const base=complete?prior.reduce((a,x)=>clamp(a+delta[x.choice],-2,2),0):(state.difficultyAdjustment||0)-old;
    state.difficultyAdjustment=clamp(base+delta[choice],-2,2);
    if(previous){previous.choice=choice;previous.recordedAt=new Date().toISOString();}
    else state.difficultyFeedback.push({
      session:state.completed,choice,recordedAt:new Date().toISOString()
    });
    return true;
  }
  // Mesure factuelle, strictement en lecture seule ; aucune cible de proportion
  // inventée et aucune reconstitution de la cause des anciens tirages.
  function selectionDiagnostics(state,last=5){
    const normal=(state.journal||[]).filter(x=>x.mode==='parcours');
    const recent=normal.slice(-clamp(int(last,5),1,100));
    const totals={reasons:{},themes:{},knownReasons:0,unknownReasons:0,questions:0};
    const perSession=recent.map(event=>{
      const reasons={},themes={},answers=event.answers||[];
      let knownReasons=0;
      for(const a of answers){
        themes[a.theme||'inconnue']=(themes[a.theme||'inconnue']||0)+1;
        const reason=SELECTION_REASONS.includes(a.selectionReason)?a.selectionReason:null;
        if(reason){reasons[reason]=(reasons[reason]||0)+1;knownReasons++;}
      }
      const counts=Object.values(themes).sort((a,b)=>b-a);
      const n=answers.length;
      const entry={session:event.session,questions:n,distinctThemes:counts.length,
        themes,reasons,knownReasons,unknownReasons:n-knownReasons,
        largestThemeCount:counts[0]||0,
        largestThemeShare:n?Number(((counts[0]||0)/n).toFixed(3)):0,
        topTwoThemeShare:n?Number(((counts[0]||0)+(counts[1]||0)).toFixed(0)/n):0};
      totals.questions+=n;totals.knownReasons+=knownReasons;totals.unknownReasons+=n-knownReasons;
      for(const [k,v] of Object.entries(themes))totals.themes[k]=(totals.themes[k]||0)+v;
      for(const [k,v] of Object.entries(reasons))totals.reasons[k]=(totals.reasons[k]||0)+v;
      return entry;
    });
    return {lastSessionsRequested:clamp(int(last,5),1,100),
      totalDetailedSessions:normal.length,observedSessions:recent.length,
      ...totals,perSession,
      note:'Les raisons ne sont disponibles que pour les séances créées avec ce suivi. Les séances historiques ne sont pas requalifiées et la répartition n’implique pas à elle seule un défaut pédagogique.'};
  }
  function exportProgress(state,exercises,quizRecords){
    const byId=new Map(exercises.map(q=>[q.id,q]));
    const journal=state.journal||[];
    const archivedJournal=state.audit3000Archive?.journal||[];
    const detailed=new Set([...journal,...archivedJournal.map(x=>x.event)].filter(x=>x.mode==='parcours').map(x=>x.session)).size;
    const questions=Object.entries(state.entries||{}).map(([id,r])=>{
      const q=byId.get(id);
      return {id,theme:q?.theme||null,difficulty:q?.difficulty??null,
        micro:q?microKey(q):null,axis:q?axisKey(q):null,
        family:r.family,lastResult:r.result,lastSession:r.lastSession,
        attemptsRecorded:r.seen,consecutiveIndependentSuccesses:r.streak,
        nextEligibleSession:r.due,assisted:r.assisted,
        assessedResult:r.assessment||null};
    });
    const counts=new Map();
    for(const event of journal)for(const a of event.answers){
      const concept=a.micro||'rubrique:'+(a.theme||'inconnue');
      const key=concept;
      const old=counts.get(key)||{concept:key,attempts:0,correct:0,independent:0};
      old.attempts++;if(a.result==='correct')old.correct++;
      if(a.result==='correct'&&!a.assisted&&!a.hadFreeError)old.independent++;
      counts.set(key,old);
    }
    return {
      format:'QPJB_PROGRESS_EXPORT_1',exportedAt:new Date().toISOString(),
      storageKeys:{parcours:'qpjb-sef-parcours-01',quiz:'qpjb-sef-entrainement-01'},
      limitations:{
        historicalSessionsWithoutDetailedAnswers:Math.max(0,state.completed-detailed),
        note:'Les séances antérieures à la création du journal n’ont pas leurs réponses détaillées reconstituées. Le suivi par question et les anciennes réponses du Quiz sont limités aux données réellement conservées.'+(state.audit3000Archive?' Les observations antérieures à une révision pédagogique sont conservées dans historicalAuditArchive et exclues des preuves actuelles. Les agrégats concernés repartent prudemment sans réévaluation rétroactive.':'')
      },
      summary:{completedSessions:state.completed,recordedDetailedSessions:detailed,
        totalQuestionEntries:questions.length,difficultyAdjustment:state.difficultyAdjustment||0},
      sessions:journal,
      ...(state.audit3000Archive?{historicalAuditArchive:state.audit3000Archive}:{}),
      ...(state.foundationRecalls?.length?{supplementalFoundationPractice:state.foundationRecalls}:{}),
      selectionDiagnostics:selectionDiagnostics(state,5),
      currentSession:state.active||null,
      questions,
      repetitions:{questions:questions.filter(q=>q.attemptsRecorded>1).map(q=>({id:q.id,count:q.attemptsRecorded})),
        concepts:[...counts.values()]},
      mastery:{skills:state.skills,micros:state.micros,axes:state.axes,
        dashboard:dashboard(state,exercises)},
      difficultyFeedback:state.difficultyFeedback||[],
      algorithmState:state,
      quizQuestionHistory:quizRecords||{}
    };
  }
  // Un export est un rapport accompagné de l'état réellement enregistré.
  // Ne jamais réimporter les agrégats du rapport comme s'ils étaient des
  // preuves, ni écrire la clé du Quiz classique en restaurant le parcours.
  function importProgress(raw){
    let backup;
    try{backup=typeof raw==='string'?JSON.parse(raw):raw}
    catch(_){throw Error('Le fichier ne contient pas un JSON valide.')}
    if(!backup||Array.isArray(backup)||backup.format!=='QPJB_PROGRESS_EXPORT_1'||
      backup.storageKeys?.parcours!=='qpjb-sef-parcours-01')
      throw Error('Ce fichier n’est pas un export de progression V1 QPJB.');
    const old=backup.algorithmState;
    if(!old||Array.isArray(old)||old.version!==VERSION||
      !Number.isInteger(old.completed)||old.completed<0||old.completed>100000||
      !old.entries||typeof old.entries!=='object'||Array.isArray(old.entries)||
      !old.skills||typeof old.skills!=='object'||Array.isArray(old.skills)||
      backup.summary?.completedSessions!==old.completed)
      throw Error('État de progression manquant ou incohérent.');
    const restored=loadObserved(old);
    // Un ancien journal incomplet reste incomplet : ni invention ni perte.
    if(Object.keys(restored.entries).length!==Object.keys(old.entries).length||
      (old.active&&!restored.active)||
      restored.journal.length!==(Array.isArray(old.journal)?old.journal.length:0)||
      (restored.foundationRecalls?.length||0)!==(Array.isArray(old.foundationRecalls)?old.foundationRecalls.length:0))
      throw Error('Sauvegarde incohérente : aucune donnée n’a été remplacée.');
    return applyAudit3000Revision(restored,old);
  }
  // Tableau V1.5 : consultation uniquement. Pas de modification du tirage
  // ni de reconstruction spéculative de l'historique.
  const DASH_LABELS={
    upcoming:'À découvrir',available:'Disponible',discovering:'En découverte',
    consolidating:'À consolider',confirmed:'Acquis confirmés',
    unassessed:'Non évalué',working:'En cours',reinforce:'À retravailler',
    repeated:'Réussites répétées'
  };
  function dashboard(state,exercises){
    const entries=state.entries||{};
    const themes=ROADMAP.map(([id,intro])=>{
      const pool=exercises.filter(x=>x.theme===id);
      const seen=pool.filter(x=>Object.hasOwn(entries,x.id));
      const autonomous=x=>entries[x.id].result==='correct'&&!entries[x.id].assisted;
      const independent=seen.filter(autonomous).length;
      const helped=seen.filter(x=>entries[x.id].result==='correct'&&entries[x.id].assisted).length;
      const wrong=seen.filter(x=>entries[x.id].result==='wrong').length;
      const skipped=seen.filter(x=>entries[x.id].result==='skipped').length;
      // Une seule observation par famille, la plus récente. En cas
      // d'égalité, garder la preuve prudente (une erreur prime).
      const families=new Map();
      for(const x of seen){
        const r=assessmentOf(entries[x.id]);if(!r)continue;
        const key=family(x),ok=r.result==='correct'&&!r.assisted,old=families.get(key);
        if(!old||r.lastSession>old.session)families.set(key,{session:r.lastSession,ok});
        else if(r.lastSession===old.session)old.ok=old.ok&&ok;
      }
      const recent=[...families.values()].sort((a,b)=>b.session-a.session);
      // Seules les évaluations ordinaires peuvent valider "Acquis confirmés".
      // Six familles évaluées récentes, avec toutes les égalités de la dernière séance.
      const cutoff=recent[Math.min(5,recent.length-1)]?.session;
      const recentFamily=recent.filter(r=>r.session>=cutoff);
      const doneSessions=new Set(recentFamily.filter(r=>r.ok&&r.session<state.completed).map(r=>r.session));
      const confirmed=recentFamily.length>=3&&recentFamily.every(r=>r.ok)&&doneSessions.size>=3;
      const status=!seen.length?(state.completed>=intro?'available':'upcoming'):
        confirmed?'confirmed':families.size>=3?'consolidating':'discovering';
      return {id,intro,status,total:pool.length,seen:seen.length,independent,helped,wrong,skipped,
        level:seen.length?levelFor(state,exercises,id):null};
    });
    function breakdown(labels,records,kind){
      return Object.entries(labels).map(([id,label])=>{
        const r=(records||{})[id];
        const count=exercises.filter(x=>(kind==='axis'?axisKey(x):microKey(x))===id).length;
        const attempted=!!r&&r.attempts>0;
        const status=!attempted?'unassessed':
          r.score<=-2&&r.attempts>=2?'reinforce':
          r.score===3&&r.independent>=3&&r.lastScoredSession!==null&&
            r.lastScoredSession<state.completed?'repeated':'working';
        return {id,label,status,covered:count,attempts:attempted?r.attempts:0,
          independent:attempted?r.independent:0};
      });
    }
    return {completed:state.completed,active:!!state.active,themes,
      micros:breakdown(MICRO_LABELS,state.micros,'micro'),
      axes:breakdown(AXIS_LABELS,state.axes,'axis'),
      distinct:themes.reduce((a,x)=>a+x.seen,0),
      independent:themes.reduce((a,x)=>a+x.independent,0),
      confirmed:themes.filter(x=>x.status==='confirmed').length,
      practiced:themes.filter(x=>x.seen>0).length,
      total:themes.reduce((a,x)=>a+x.total,0)};
  }
  function summary(state,exercises){
    const available=ROADMAP.filter(pair=>state.completed>=pair[1]);
    const attempted=new Set(Object.keys(state.entries||{}));
    const topicsDone=new Set(exercises.filter(x=>attempted.has(x.id)).map(x=>x.theme));
    return {session:state.completed+1,completed:state.completed,unlocked:available.length,
      practiced:topicsDone.size,seen:attempted.size,active:!!state.active};
  }
  return {vp3EarlyRepair,vp2RecallReport,eligibility,v50TeachingRole,i01Plan,i01FinalConflict,v50SpacingMetrics,v50SpacingOrder,v48RecallKey,v48RecallEvidence,v48RecallStatus,v47CoverageReceipt,v47DeferredGroups,v47PreparationTargets,v47CalendarAllowed,adaptiveDiagnostics,difficultyPace,createForTests:fixture=>{if(!fixture||fixture.schema!=='QPJB_PREREQUIS_V1'||Object.keys(fixture.byId||{}).some(id=>/^SEF-/i.test(id)))throw Error('Fixtures only; production IDs forbidden');return factory(fixture,sessionPlan)},VERSION,ROADMAP,INTRO,audit3000Revision:audit3000Enabled?AUDIT3000_REVISION:null,audit3000Risk:()=>Object.keys(AUDIT3000_RISK),MICRO_LABELS,microKey,weaknesses,AXIS_LABELS,AXIS_AUDIT,axisKey,axisWeaknesses,DASH_LABELS,dashboard,focusLabel,consolidationPlan,startConsolidation,startSupplemental604,empty,load,select,start,spaceFreshCourse,studySuggestions,record,move,finish,adjustDifficulty,exportProgress,importProgress,selectionDiagnostics,SELECTION_REASONS,summary,levelFor};
});
