
(()=>{'use strict';
// A hidden, speculative frame may run all parsing/rendering, but not persist
// anything. An ordinary load still performs the existing migrations.
let qpjbSpeculativeBoot=false,qpjbSpeculativePending=false;
try{qpjbSpeculativeBoot=window.parent!==window&&window.frameElement?.dataset.qpjbSpeculative==='1'}catch(_){}

/* V51 test autonome : stockage local prioritaire, repli onglet puis mémoire.
   Ce module ne modifie aucun calcul ni aucune sélection de QCM. */
const testStorage=(()=>{
 const key='qpjb-preview-v55-fallback-v1', cache=new Map(), prefix='qpjb-preview-v55:';
 const activeKeys=['qpjb-sef-entrainement-v25','qpjb-sef-parcours-v25','qpjb-sef-entrainement-v22','qpjb-sef-parcours-v22','qpjb-fixed-interface-v1','qpjb-fixed-interface-v2','qpjb-fixed-interface-v3','qpjb-fixed-interface-v12','qpjb-fixed-interface-v13','qpjb-fixed-interface-v14','qpjb-fixed-interface-v15','qpjb-fixed-interface-v16','qpjb-fixed-interface-v17','qpjb-fixed-interface-v18','qpjb-fixed-interface-v19','qpjb-fixed-interface-v20','qpjb-fixed-interface-v21','qpjb-fixed-interface-v22','qpjb-fixed-interface-v24','qpjb-fixed-interface-v25','qpjb-fixed-interface-v53'];
 let native=null,tab=null,mode='local',reason='';
 try{native=window.localStorage}catch(e){reason=String(e.message||e);mode='memory'}
 try{tab=window.sessionStorage}catch(e){}
 function report(){if(typeof document!=='undefined')document.dispatchEvent(new Event('qpjb-test-storage-change'))}
 function snapshot(){return JSON.stringify(Object.fromEntries(activeKeys.filter(k=>cache.has(k)).map(k=>[k,cache.get(k)])))}
 function persistFallback(){
   if(qpjbSpeculativeBoot){qpjbSpeculativePending=true;return;}
   try{if(!tab)throw Error('sessionStorage indisponible');tab.setItem(key,snapshot());mode='session'}
   catch(e){mode='memory';try{tab?.removeItem(key)}catch(_){} }
   report();
 }
 try{const prior=tab?.getItem(key);if(prior){const parsed=JSON.parse(prior);for(const k of activeKeys)if(typeof parsed[k]==='string')cache.set(k,parsed[k]);mode='session';reason='Reprise de la sauvegarde de secours de cet onglet.'}}catch(e){}
 if(mode==='local'&&!qpjbSpeculativeBoot)try{if(!native)throw Error('localStorage indisponible');const probe=key+'-probe';native.setItem(probe,'1');native.removeItem(probe)}catch(e){reason=String(e.message||e);mode='memory';persistFallback()}
 else if(mode==='memory')persistFallback();
 function getItem(k){k=String(k);if(cache.has(k))return cache.get(k);try{const v=native?.getItem(prefix+k)??null;if(v!==null)cache.set(k,v);return v}catch(e){if(mode==='local'){reason=String(e.message||e);persistFallback()}return null}}
 function setItem(k,v){if(qpjbSpeculativeBoot){qpjbSpeculativePending=true;return;}k=String(k);v=String(v);cache.set(k,v);if(mode==='local'){try{native.setItem(prefix+k,v);return}catch(e){reason=String(e.message||e)}}persistFallback()}
 function keys(){const all=new Set(cache.keys());try{for(let i=0;i<native.length;i++){const k=native.key(i);if(k?.startsWith(prefix))all.add(k.slice(prefix.length))}}catch(e){}return [...all]}
 // Lire la valeur brute sans le cache de cet onglet : le cache est volontairement
 // conservé pour le secours local, mais ne peut pas servir de référence concurrente.
 function freshItem(k){return native.getItem(prefix+String(k))}
 function activateSpeculative(){
   if(!qpjbSpeculativeBoot||qpjbSpeculativePending||mode!=='local'||!native)return false;
   try{const probe=key+'-probe';native.setItem(probe,'1');native.removeItem(probe)}catch(_){return false}
   qpjbSpeculativeBoot=false;
   return true;
 }
 return {getItem,setItem,freshItem,activateSpeculative,key:i=>keys()[i]??null,get length(){return keys().length},get mode(){return mode},get reason(){return reason}};
})();


/* Navigation Quizz — fondu commandé par la page mère, identique aux autres écrans. */
const quizEmbedded=window.parent!==window&&new URLSearchParams(location.search).get('embedded')==='1';
if(quizEmbedded)document.documentElement.classList.add('quizz-embedded');
let quizParentMedia=null,quizParentScroll=false;
try{if(quizEmbedded)quizParentMedia=window.parent.matchMedia('(min-width: 768px) and (pointer: fine)')}catch(_){}
function syncQuizScrollMode(){
 quizParentScroll=!!quizParentMedia?.matches;
 document.documentElement.classList.toggle('quizz-parent-scroll',quizParentScroll);
 if(quizParentScroll&&window.scrollY!==0)window.scrollTo({top:0,behavior:'instant'});
}
syncQuizScrollMode();
// Laisser le navigateur gérer la molette, y compris son inertie naturelle.
 // Secours seulement si le geste vertical n'a entraîné aucun défilement.
let quizWheelPending=null,quizWheelTimer=0;
function clearQuizWheel(){
 if(quizWheelTimer)clearTimeout(quizWheelTimer);
 quizWheelTimer=0;quizWheelPending=null;
}
if(quizEmbedded)window.addEventListener('wheel',event=>{
 if(!quizParentScroll||event.defaultPrevented||event.ctrlKey||
    event.shiftKey||!event.deltaY||Math.abs(event.deltaX)>Math.abs(event.deltaY)){
   clearQuizWheel();return;
 }
 for(const el of event.composedPath()){
   if(!(el instanceof Element)||el===document.body||el===document.documentElement)continue;
   if(el.tagName==='SELECT'&&document.activeElement===el){clearQuizWheel();return;}
   if(!/^(auto|scroll|overlay)$/.test(getComputedStyle(el).overflowY))continue;
   if(event.deltaY<0&&el.scrollTop>0){clearQuizWheel();return;}
   if(event.deltaY>0&&el.scrollTop+el.clientHeight<el.scrollHeight-1){clearQuizWheel();return;}
 }
 const parent=window.parent,top=parent.scrollY;
 const scale=event.deltaMode===1?16:event.deltaMode===2?parent.innerHeight:1;
 const delta=event.deltaY*scale;
 // Ne jamais annuler le geste natif ni doubler un mouvement déjà effectué.
 if(quizWheelPending&&(top!==quizWheelPending.top||window.scrollY!==quizWheelPending.inner||
    Math.sign(delta)!==Math.sign(quizWheelPending.delta)))clearQuizWheel();
 if(quizWheelPending){quizWheelPending.delta+=delta;return;}
 quizWheelPending={top,inner:window.scrollY,delta};
 quizWheelTimer=setTimeout(()=>{
   const pending=quizWheelPending;
   clearQuizWheel();
   if(!pending||!quizParentScroll||!window.frameElement?.getBoundingClientRect().height||
      parent.scrollY!==pending.top||window.scrollY!==pending.inner)return;
   const root=parent.document.scrollingElement;
   if(!root||pending.delta<0&&pending.top<=0||
      pending.delta>0&&pending.top>=root.scrollHeight-parent.innerHeight-1)return;
   parent.scrollBy({top:pending.delta,behavior:'instant'});
 },90);
},{passive:true});
function quizReportView(){
 if(quizEmbedded)window.parent.postMessage({type:'qpjb-quizz-view',session:document.body.classList.contains('session-mode')},location.origin);
}
let quizNavigationSeq=0,quizPendingAction=null,quizLocalBusy=false,quizSettingsScroll=0;
let quizDeferredAction=null;
function quizRunDeferred(){
 if(quizPendingAction||quizLocalBusy||!quizDeferredAction)return;
 const next=quizDeferredAction;
 quizDeferredAction=null;
 quizFadeNavigate(next);
}
function quizScrollY(){
 try{if(quizEmbedded&&window.parent.matchMedia('(min-width: 768px) and (pointer: fine)').matches)return window.parent.scrollY}catch(_){}
 return window.scrollY;
}
function quizScrollTo(y){
 const top=Math.max(0,Math.round(y));
 try{
   if(quizEmbedded&&window.parent.matchMedia('(min-width: 768px) and (pointer: fine)').matches){
     window.parent.scrollTo({top,behavior:'instant'});return;
   }
 }catch(_){}
 window.scrollTo({top,behavior:'instant'});
}
function quizFadeNavigate(action){
 if(quizPendingAction||quizLocalBusy){quizDeferredAction=action;return;}
 // Respect de la préférence d'accessibilité : pas d'attente ni d'animation.
 if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){action();return;}
 if(!quizEmbedded){
   quizLocalBusy=true;
   let overlay=document.getElementById('qpjb-quiz-local-fade');
   if(!overlay){overlay=document.createElement('div');overlay.id='qpjb-quiz-local-fade';document.body.appendChild(overlay);}
   overlay.classList.add('fade-in');
   setTimeout(()=>{
     try{action()}finally{
       requestAnimationFrame(()=>requestAnimationFrame(()=>{
         overlay.classList.remove('fade-in');
         setTimeout(()=>{quizLocalBusy=false;quizRunDeferred()},460);
       }));
     }
   },255);
   return;
 }
 const seq=++quizNavigationSeq;
 const pending={seq,action,timeout:null};
 quizPendingAction=pending;
 pending.timeout=setTimeout(()=>{
   if(quizPendingAction!==pending)return;
   quizPendingAction=null;
   action();
   if(quizDeferredAction)setTimeout(quizRunDeferred,120);
 },3500);
 window.parent.postMessage({type:'qpjb-quizz-nav-request',seq},location.origin);
}
window.addEventListener('message',e=>{
 if(!quizEmbedded||e.source!==window.parent||e.origin!==location.origin)return;
 if(e.data?.type!=='qpjb-quizz-nav-apply')return;
 const seq=e.data.seq;
 const pending=quizPendingAction;
 if(pending?.seq===seq){
   clearTimeout(pending.timeout);
   quizPendingAction=null;
   try{pending.action()}catch(error){console.error('QPJB Quizz : navigation',error)}
   if(quizDeferredAction)setTimeout(quizRunDeferred,120);
 }
 window.parent.postMessage({type:'qpjb-quizz-nav-done',seq},location.origin);
});
let quizHeightScheduled=false;
function quizReportHeight(){
 if(!quizEmbedded||quizHeightScheduled)return;
 quizHeightScheduled=true;
 requestAnimationFrame(()=>{
   quizHeightScheduled=false;
   // scrollHeight et min-height:100dvh sont au moins la hauteur actuelle de
   // l'iframe : ils empêchaient son rétrécissement après une longue question.
   const shell=document.querySelector('.app-shell');
   const height=quizParentScroll&&shell?
     Math.max(200,Math.ceil(shell.getBoundingClientRect().bottom+window.scrollY)+2):
     Math.ceil(Math.max(document.documentElement.scrollHeight,document.body.scrollHeight,document.body.getBoundingClientRect().bottom));
   window.parent.postMessage({type:'qpjb-quizz-height',height},location.origin);
 });
}
const DATA=JSON.parse(document.querySelector('#training-data').textContent);
const editorialBaseCount=DATA.exercises.length;
DATA.exercises=window.QPJBRevisionsV17.prepare(window.QPJBEditorialS1.prepare(DATA.exercises,window.QPJBPrerequis),window.QPJBPrerequis.byId);
if(window.QPJBParcours?.audit3000Revision!=='audit3000-guided-v1'){
 const message=document.createElement('p');
 message.setAttribute('role','alert');
 message.textContent='Mise à jour QPJB incomplète. Reconnectez-vous et rechargez cette page. Votre progression n’a pas été modifiée.';
 document.body.prepend(message);
 throw Error('Incompatible QPJB catalogue and guided engine revisions');
}
const $=id=>document.getElementById(id);
const qCount=$('qpjb-qcm-count'),qNotice=$('qpjb-qcm-notice');
const qN=editorialBaseCount.toLocaleString('fr-FR');
const qFamilies=new Set(DATA.exercises.filter(x=>!window.QPJBEditorialS1.isVariant(x.id)).map(x=>x.caseFamily||x.id)).size.toLocaleString('fr-FR');
if(qCount)qCount.textContent=qN+' exercices sélectionnés';
if(qNotice)qNotice.textContent=qN+' exercices après diversification et enrichissement de la base, regroupés en '+qFamilies+' familles pédagogiques indicatives';

const saveKey='qpjb-sef-entrainement-v25';
const legacySaveKey='qpjb-sef-entrainement-01';
// Restore previously stored answers from an earlier local prototype when available.
let saved={};try{
  let raw=testStorage.getItem(saveKey)??testStorage.getItem(legacySaveKey);
  if(!raw){
    for(let i=0;i<testStorage.length;i++){
      const k=testStorage.key(i);
      if(k && /^qpjb-sef-.*-prototype-01$/.test(k)){
        raw=testStorage.getItem(k);break;
      }
    }
  }
  saved=JSON.parse(raw||'{}')||{};
}catch(e){};
// Correction pédagogique du Stayman de 6 H : seule cette question doit être refaite.
// L'ancien historique est archivé, sans effacer les autres progrès du navigateur.
const revisedStaymanId='SEF-V49-016',revisedStaymanCode='SEF-2026-11-01-stayman-6H';
if(saved[revisedStaymanId]&&saved[revisedStaymanId].pedagogicalRevision!==revisedStaymanCode){
 const former=saved[revisedStaymanId];
 saved[revisedStaymanId]={...former,archivedPreRevision:former,pedagogicalRevision:revisedStaymanCode,
  seen:false,ok:false,lastResult:null,assisted:false,attempts:0,correct:0,wrong:0,skipped:0,
  streak:0,independentCorrect:0,assistedCorrect:0,history:[],first:null,last:null};
 try{testStorage.setItem(saveKey,JSON.stringify(saved))}catch(e){}
}
// Archivage non destructif : les exercices rectifiés redeviennent à travailler.
const revisedSefNov2126={
 // V4.110 : trois anciennes réussites à 1SA après 1♣–1♦ ne doivent plus compter comme maîtrisées.
 // L'historique antérieur est archivé uniquement pour ces exercices.
 'SEF-047-1':'sef-2026-11-05-v4110-sans-walsh-redemande-coeur',
 'SEF-N112-2':'sef-2026-11-05-v4110-sans-walsh-redemande-coeur',
 'SEF-N113-1':'sef-2026-11-05-v4110-sans-walsh-redemande-pique',
 'SEF-V49-005':'sef-2026-11-05-v491-sef-mineure-cinquieme-sans-walsh',
 'SEF-V44-060':'sef-2026-11-05-v488-sef-v44-060',
 'SEF-V416-012':'sef-2026-11-05-v488-sef-v416-012',
 'SEF-V416-013':'sef-2026-11-05-v488-sef-v416-013',
 'SEF-C-005':'sef-2026-11-05-v488-sef-c-005',

 'SEF-V44-014':'sef-2026-11-04-2nt-11h-3nt-correction',
 'SEF-V4-099-2':'sef-2026-11-02-drury-support-6h-heart',
 'SEF-V4-105-2':'sef-2026-11-02-drury-support-6h-spade',
 'SEF-C2-011':'sef-2026-11-02-drury-neutral-context',
 'SEF-C2-012':'sef-2026-11-02-roudi-neutral-context',
 'SEF-V45-003':'sef-2026-11-02-fortes-neutral-context',
 'SEF-V4-097-1':'sef24-drury-10hld-heart',
 'SEF-V4-103-1':'sef24-drury-10hld-spade',
 'SEF-V44-067':'sef24-2nt-fit-short-heart',
 'SEF-V44-068':'sef24-2nt-fit-short-spade',
 'SEF-V421-004':'sef24-nonforcing-response-10h',
 'SEF-V410-025':'sef24-spoutnik-natural-spade-after-1diamond-1heart',
 'SEF-V418-005':'sef24-spoutnik-natural-spade-after-1club-1heart',
 'SEF-V420-009':'audit3000-20261127',
 'SEF-V3-075-3':'sef24-hld-11-2nt-fit-after-overcall',
 'SEF-V420-011':'sef24-fit4-10hld-2heart-after-overcall',
 'SEF-V421-008':'sef24-fit4-10hld-2spade-after-overcall',
 'SEF-V425-008':'sef24-fit4-14hld-cuebid-after-overcall',
 'SEF-V4-053-3':'sef-reveil-14hl-contre-♥',
 'SEF-V4-055-1':'sef-reveil-14hl-contre-♦',
 'SEF-V4-056-1':'sef-reveil-14hl-contre-♣',
 'SEF-V4-069-1':'sef-reveil-14hl-contre-♥',
 'SEF-V3-044-1':'sef-nt-direct-16h-diamonds',
 'SEF-V3-045-2':'sef-nt-direct-16h-hearts',
 'SEF-V3-046-3':'sef-nt-direct-16h-spades',
 'SEF-021-1':'sef-2026-11-02-p1-review',
 'SEF-021-2':'sef-2026-11-02-p1-review',
 'SEF-N031-1':'sef-2026-11-02-p1-review',
 'SEF-N040-1':'sef-2026-11-02-p1-review',
 'SEF-N040-2':'sef-2026-11-02-p1-review',
 'SEF-N047-1':'sef-2026-11-02-p1-review',
 'SEF-N047-2':'sef-2026-11-02-p1-review',
 'SEF-V49-009':'sef-2026-11-02-p1-review',
 'SEF-V4-026-3':'sef-2026-11-02-p1-review',
 'SEF-V4-034-1':'sef-2026-11-02-p1-review',
 'SEF-V4-038-1':'sef-2026-11-02-p1-review',
 'SEF-V4-042-4':'sef-2026-11-02-p1-review',
 'SEF-V4-026-4':'sef-2026-11-02-barrage-shortness',
 'SEF-V4-030-1':'sef-2026-11-02-barrage-shortness',
 'SEF-V4-034-4':'sef-2026-11-02-barrage-shortness',
 'SEF-V4-038-4':'sef-2026-11-02-barrage-shortness',
 'SEF-V4-042-1':'sef-2026-11-02-barrage-shortness',
 'SEF-020-1':'audit3000-20261127',
 'SEF-N031-2':'audit3000-20261127',
 'SEF-V412-014':'sef-2026-11-02-minor-shortness',
 'SEF-V412-015':'audit3000-20261127',
 'SEF-V4-101-2':'sef-2026-11-02-p2-handclarity',
 'SEF-V4-107-3':'sef-2026-11-02-p2-handclarity',
 'SEF-V3-069-1':'sef-2026-11-02-p2-handclarity',
 'SEF-V3-093-3':'sef-2026-11-02-barrage-revision',
 'SEF-V3-095-2':'sef-2026-11-02-barrage-revision',
 'SEF-V3-104-4':'sef-2026-11-02-barrage-revision',
 'SEF-V3-107-1':'sef-2026-11-02-barrage-revision',
 'SEF-V3-107-2':'audit3000-20261127',
 'SEF-V3-100-2':'sef-2026-11-02-barrage-quality',
 'V2-M1-031':'audit3000-20261127',
 'SEF-Q685-A-037':'audit3000-20261127',
 'SEF-Q685-A-071':'audit3000-20261127',
 'SEF-Q685-A-073':'audit3000-20261127',
 'SEF-Q685-A-074':'audit3000-20261127',
 'SEF-Q685-A-075':'audit3000-20261127',
 'SEF-Q685-A-076':'audit3000-20261127',
 'SEF-Q685-A-077':'audit3000-20261127',
 'SEF-Q400-A-039':'audit3000-20261127',
 'SEF-Q400-A-024':'audit3000-20261127',
 'SEF-V44-017':'audit3000-20261127',
 'SEF-V44-018':'audit3000-20261127',
 'SEF-V412-001':'audit3000-20261127',
 'SEF-V4-050-2':'audit3000-20261127',
 'SEF-V4-053-4':'audit3000-20261127',
 'SEF-V4-055-3':'audit3000-20261127',
 'SEF-V4-056-2':'audit3000-20261127',
 'SEF-V44-058':'audit3000-20261127',
 'SEF-V44-059':'audit3000-20261127',
 'SEF-V44-061':'audit3000-20261127',
 'SEF-L20-005':'audit3000-20261127',
 'SEF-Q400-C-078':'audit3000-20261127',
 'SEF-Q400-C-079':'audit3000-20261127',
 'SEF-Q685-C-114':'audit3000-20261127',
 'SEF-Q685-C-115':'audit3000-20261127',
 'SEF-Q400-C-063':'audit3000-20261127',
 'SEF-Q400-C-089':'audit3000-20261127',
 'SEF-Q685-C-069':'audit3000-20261127',
 'SEF-Q685-C-071':'audit3000-20261127',
 'SEF-Q685-D-043':'audit3000-20261127',
 'SEF-Q685-D-061':'audit3000-20261127',
 'SEF-Q685-D-062':'audit3000-20261127',
 'SEF-Q685-D-063':'audit3000-20261127',
 'SEF-Q685-D-064':'audit3000-20261127',
 'SEF-Q685-D-065':'audit3000-20261127',
 'SEF-Q685-D-066':'audit3000-20261127',
 'SEF-Q685-D-067':'audit3000-20261127',
 'SEF-Q685-D-068':'audit3000-20261127',
 'SEF-Q685-D-085':'audit3000-20261127',
 'SEF-Q400-D-018':'audit3000-20261127',
 'SEF-V45-017':'audit3000-20261127',
 'SEF-L30-001':'audit3000-20261127',
 'SEF-L33-005':'audit3000-20261127',
 'SEF-V44-022':'audit3000-20261127',
 'SEF-V411-006':'audit3000-20261127',
 'SEF-V416-004':'audit3000-20261127',
 'SEF-V417-009':'audit3000-20261127',
 'V2-M3-030':'audit3000-20261127',
 'SEF-Q685-A-111':'audit3000-20261127',
 'SEF-Q685-A-127':'audit3000-20261127',
 'SEF-Q685-A-130':'audit3000-20261127',
 'SEF-N091-1':'audit3000-20261127',
 'SEF-V44-026':'audit3000-20261127',
 'SEF-V44-027':'audit3000-20261127',
 'SEF-Q400-B-036':'audit3000-20261127',
 'SEF-V44-031':'audit3000-20261127',
 'SEF-Q685-B-052':'audit3000-20261127',
 'SEF-Q685-B-063':'audit3000-20261127',
 'SEF-Q685-B-132':'audit3000-20261127',
 'SEF-V44-064':'audit3000-20261127',
 'V2-M6-005':'audit3000-20261127',
 'SEF-Q400-B-071':'audit3000-20261127',
 'SEF-Q685-B-143':'audit3000-20261127',
 'SEF-Q685-B-167':'audit3000-20261127',
 'SEF-L08-020':'audit3000-20261127',
 'V2-M4-023':'audit3000-20261127',
 'SEF-Q400-C-039':'audit3000-20261127',
 'SEF-Q685-C-040':'audit3000-20261127',
 'SEF-V3-086-2':'audit3000-20261127',
 'SEF-L14-002':'audit3000-20261127-final',
 'SEF-L29-003':'audit3000-20261127-final',
 'SEF-Q26-M2-002':'audit3000-20261127-final',
};
let revisedSefProgress=false;
for(const [id,revision] of Object.entries(revisedSefNov2126)){
 if(!saved[id]||saved[id].pedagogicalRevision===revision)continue;
 const former=saved[id];
 saved[id]={...former,archivedPreRevision:former,pedagogicalRevision:revision,
   seen:false,ok:false,lastResult:null,assisted:false,attempts:0,correct:0,wrong:0,skipped:0,
   streak:0,independentCorrect:0,assistedCorrect:0,history:[],first:null,last:null};
 revisedSefProgress=true;
}
if(revisedSefProgress){try{testStorage.setItem(saveKey,JSON.stringify(saved))}catch(e){}}
const michaelsRevisionMigration=QPJBRevisionsV17.reviseMichaelsFree(saved);
if(michaelsRevisionMigration.changed){saved=michaelsRevisionMigration.records;try{testStorage.setItem(saveKey,JSON.stringify(saved))}catch(_){}}
let deck=[],position=0,answered=false,selection=null,sessionResults={},sessionChoices={},sessionStages={};
const parcoursKey='qpjb-sef-parcours-v25';
const legacyParcoursKey='qpjb-sef-parcours-01';
const revisionApi=QPJBRevisionsV17.create(QPJBParcours,DATA.exercises,window.QPJBPrerequis.byId,coherenceOptions());
let guidedState,parcoursState,loadError=null;
try{guidedState=revisionApi.load(testStorage.getItem(parcoursKey)??testStorage.getItem(legacyParcoursKey));}catch(e){guidedState=revisionApi.empty();loadError=String(e.message||e);}
parcoursState=guidedState.course;
const activeGuided=()=>guidedState.catchupActive||guidedState.reviewActive||parcoursState.active;
const catchingUp=()=>!!guidedState.catchupActive;
const reviewing=()=>!!guidedState.reviewActive;
const fixedContextV26=Object.freeze({"SEF-N023-1":"","SEF-Q685-B-004":"","SEF-Q400-A-018":"","SEF-N012-1":"","SEF-EDITORIAL-S1-V15-20H":"","SEF-PN26-M1-001":"","SEF-EDITORIAL-S1-V5-07":"","SEF-Q400-A-010":"","SEF-EDITORIAL-S1-V5-09":"","SEF-006-1":"","SEF-PN26-M1-002":"","QPJB-V33-S2Q2":"","SEF-Q400-A-026":"","SEF-EDITORIAL-S2-V2-04":"","SEF-022-1":"","SEF-PN26-M1-005":"","SEF-016-1":"","SEF-EDITORIAL-S2-V2-08":"","SEF-V410-022":"","SEF-028-1":"","SEF-PN26-M1-021":"","SEF-PN26-M1-032":"","SEF-Q400-A-041":"","SEF-Q400-A-039":"","SEF-N074-1":"","SEF-N076-2":"","SEF-Q26-M1-012":"","SEF-N045-1":"","SEF-V44-010":"","SEF-PN26-M1-022":"","QPJB-V33-S4Q1":"","SEF-N088-1":"","SEF-032-1":"","QPJB-V33-S4Q4":"","SEF-Q685-B-010":"","SEF-EDITORIAL-S4-V16-MIN":"","SEF-EDITORIAL-S4-V16-MAX":"","SEF-Q400-B-015":"","QPJB-V33-S4Q9":"","V2-M1-027":"","SEF-V49-036":"","SEF-048-1":"","SEF-Q685-A-100":"","SEF-Q685-A-108":"","SEF-V410-004":"","SEF-N124-1":"","SEF-050-2":"","SEF-044-1":"","SEF-V424-001":"","SEF-V411-006":"","SEF-002-3":"","SEF-Q400-A-036":"","SEF-Q400-B-005":"","SEF-Q400-A-042":"","SEF-Q400-A-055":"","SEF-Q400-A-097":"","SEF-N003-1":"","SEF-N028-2":"","SEF-V49-021":"","SEF-Q400-A-056":"","SEF-N082-2":"","SEF-039-2":"","SEF-V44-016":"","SEF-040-2":"","SEF-034-1":"","SEF-036-1":"","SEF-Q685-A-113":"","SEF-049-1":"","SEF-045-1":"","SEF-V411-003":"","SEF-PN26-M1-016":"","SEF-V3-017-2":"","SEF-V44-026":"","SEF-V44-031":"","SEF-V44-028":"","SEF-V3-011-1":"","SEF-V3-013-4":"","SEF-V416-007":"","SEF-V3-015-1":"","SEF-V49-022":"","SEF-V49-040":"","SEF-V3-006-3":"","SEF-V4-001-1":"","SEF-V3-001-1":"","SEF-V3-002-1":"","SEF-V410-001":"","SEF-V3-018-1":"","SEF-V422-007":"","SEF-V3-005-1":"","QPJB-V33-S8Q10":"","SEF-V412-001":"","SEF-N101-3":"","SEF-N104-1":"","SEF-Q26-M2-007":"","V2-M2-001":"","SEF-Q400-A-088":"","SEF-V4-002-1":"","QPJB-V33-S9Q8":"","SEF-V44-023":"Accord QPJB : essai généralisé conventionnel après le soutien direct de l’ouvreur.","SEF-V49-024":"","SEF-V4-009-1":"","SEF-L38-001":"","SEF-V486-008":"","SEF-V3-004-1":"","SEF-Q26-M2-008":"","SEF-V4-010-1":"","SEF-Q26-M2-021":"","SEF-L40-001":"","SEF-V486-007":"","SEF-L23-006":"","SEF-N119-2":"","SEF-Q400-A-072":"","SEF-Q400-B-093":"","SEF-Q400-A-081":"","SEF-N103-2":"","SEF-Q685-B-029":"","SEF-Q685-A-037":"","SEF-V3-003-1":"","SEF-Q685-B-039":"","SEF-Q685-B-106":"","SEF-Q685-A-118":"","SEF-Q400-A-067":"","SEF-V410-008":"","SEF-V421-001":"","SEF-N142-3":"","SEF-V410-019":"","SEF-N146-2":"","SEF-052-1":"","SEF-V412-006":"","V2-M3-032":"","SEF-Q685-A-141":"","SEF-V486-009":"","SEF-V423-003":"","SEF-Q685-A-137":"","SEF-Q685-A-163":"","SEF-Q685-A-170":"","SEF-Q685-A-147":"","V2-M3-034":"","SEF-V416-005":"","QPJB-V33-S12Q10":"","SEF-L07-002":"","SEF-V3-024-1":"","SEF-V416-012":"","V2-M2-011":"","SEF-Q685-B-103":"","SEF-Q26-M2-009":"","SEF-V482-001":"","SEF-PN26-M1-011":"","QPJB-V33-S13Q9":"","SEF-Q685-B-122":"","SEF-V410-006":"","SEF-Q685-A-093":"","SEF-Q685-A-081":"","SEF-V421-002":"","SEF-V416-003":"","SEF-V413-013":"","SEF-V424-004":"","V1-M1-001":"","V2-M3-001":"","V2-M3-002":"","SEF-L25-008":"","SEF-PN26-M1-028":"","SEF-Q400-B-047":"","SEF-V3-028-1":"","SEF-Q400-C-007":"Vulnérabilité favorable.","SEF-Q400-C-010":"Vulnérabilité favorable.","SEF-Q400-C-026":"Vulnérabilité favorable.","SEF-Q685-C-004":"Vous êtes vulnérables, les adversaires non vulnérables.","SEF-Q400-C-027":"Vulnérabilité favorable.","SEF-Q400-C-008":"Vulnérabilité favorable.","SEF-V49-041":"Accord QPJB : essai généralisé conventionnel après le soutien direct de l’ouvreur.","SEF-V418-006":"","SEF-Q685-B-107":"","SEF-Q685-B-021":"","SEF-V482-002":"","SEF-Q685-A-088":"","SEF-Q400-B-048":"","SEF-V3-029-4":"","SEF-Q685-C-005":"Tous non vulnérables.","SEF-Q685-C-028":"Tous non vulnérables.","SEF-V482-003":"","SEF-V482-005":"","SEF-V482-010":"","SEF-V482-009":"","SEF-L13-011":"","SEF-L27-002":"","SEF-L27-001":"","SEF-Q26-M4-006":"Tous non vulnérables.","SEF-Q685-C-029":"Tous non vulnérables.","SEF-Q400-C-009":"Vulnérabilité favorable.","SEF-L15-001":"","SEF-L16-001":"","SEF-L15-003":"","SEF-L16-002":"","SEF-L16-003":"","SEF-V3-057-1":"","SEF-V3-068-4":"","SEF-V3-070-2":"","SEF-V44-040":"","V2-M4-022":"","SEF-Q685-C-013":"Tous non vulnérables.","SEF-V4-045-1":"","SEF-V4-028-1":"","SEF-L10-005":"","SEF-V413-009":"","SEF-Q685-C-078":"Tous non vulnérables.","SEF-V486-015":"Tous non vulnérables.","SEF-V44-055":"","SEF-V486-011":"Tous non vulnérables.","SEF-V486-016":"Tous non vulnérables.","SEF-V44-041":"","SEF-V410-025":"","SEF-V410-026":"","SEF-V412-018":"","SEF-Q400-C-059":"Vulnérabilité favorable.","SEF-V44-042":"","SEF-V3-075-3":"","SEF-V473-006":"","SEF-V473-007":"","SEF-L21-005":"","SEF-Q400-C-061":"Vulnérabilité favorable.","SEF-Q400-C-062":"Vulnérabilité favorable.","V2-M3-018":"","V1-M1-004":"","SEF-Q400-C-091":"Vulnérabilité favorable.","SEF-V44-045":"Contre d’appel.","SEF-V44-043":"Vulnérabilité favorable. Contre d’appel adverse.","SEF-L19-008":"","SEF-Q400-C-095":"Vous êtes non vulnérable contre des adversaires vulnérables.","SEF-Q400-C-094":"Vulnérabilité favorable.","SEF-L34-001":"","SEF-Q400-A-078":"","SEF-Q400-A-079":"","SEF-V410-029":"","SEF-L26-004":"","SEF-V410-027":"","SEF-Q400-C-064":"Vulnérabilité favorable.","SEF-Q400-C-093":"Vous êtes non vulnérable contre des adversaires vulnérables.","SEF-Q400-C-096":"","SEF-L22-004":"","SEF-V419-001":"Vulnérabilité favorable.","SEF-V422-001":"","SEF-V422-002":"","V2-M5-015":"Vulnérabilité favorable.","SEF-Q26-M5-005":"Vulnérabilité favorable.","SEF-Q26-M5-006":"Vulnérabilité défavorable.","SEF-V3-099-3":"Vulnérabilité favorable.","SEF-Q685-C-100":"Tous non vulnérables.","SEF-V426-004":"","SEF-V426-003":"","SEF-L41-003":"","SEF-Q685-C-108":"Tous non vulnérables.","SEF-Q685-C-109":"Tous non vulnérables.","SEF-Q685-C-110":"Tous non vulnérables.","SEF-V470-008":"2♥ adverse faible. Tous non vulnérables.","SEF-V470-009":"2♥ adverse faible. Tous non vulnérables.","SEF-V470-011":"2♠ adverse faible. Tous non vulnérables.","SEF-V476-001":"","SEF-V476-002":"","SEF-V476-008":"","SEF-V476-003":"","SEF-V476-006":"","SEF-V476-007":"","V2-M5-007":"","SEF-L28-002":"","SEF-V4-048-1":"","SEF-V4-061-2":"","SEF-V4-053-3":"","SEF-V4-056-2":"","SEF-V4-055-3":"","SEF-V4-057-2":"","SEF-L32-003":"","SEF-L10-015":"","SEF-V4-054-2":"","V2-M4-002":"Tous non vulnérables.","V2-M4-001":"Les deux camps sont non vulnérables.","SEF-Q685-C-126":"Vulnérabilité favorable.","SEF-L42-001":"","SEF-L14-016":"","SEF-L20-005":"","V1-M3-002":"","SEF-L38-005":"","SEF-L38-004":"","SEF-Q26-M4-001":"","SEF-Q26-M4-002":"","SEF-L05-014":"1SA adverse naturel : 15–17 H. Tous non vulnérables. Vous n’avez pas passé d’entrée. Accord Landyk du parcours QPJB.","V1-M3-005":"1SA adverse naturel : 15–17 H. Tous non vulnérables. Vous n’avez pas passé d’entrée. Accord Landyk du parcours QPJB.","SEF-Q685-C-156":"Vulnérabilité favorable. Vous n’avez pas passé d’entrée. Intervention naturelle à 1SA.","SEF-L16-009":"","SEF-Q400-C-098":"1SA adverse naturel : 16–18 HL. Tous non vulnérables. Vous n’avez pas passé d’entrée.","SEF-L40-003":"","SEF-L39-003":"","SEF-L28-005":"3♥ naturel forcing, au moins sixième.","V2-M4-029":"Ouverture adverse de 2♠ faible.","V2-M4-030":"","V2-M4-032":"Ouverture adverse de 2♠ faible.","SEF-V4-053-4":"","V2-M4-020":"Tous non vulnérables.","SEF-L35-002":"","V2-M2-017":"","V2-M2-037":"Accord QPJB en cas de Contre d’entame sur Stayman : la tenue Trèfle détermine la réponse.","V2-M2-038":"Accord QPJB en cas de Contre d’entame sur Stayman : la tenue Trèfle détermine la réponse.","SEF-Q685-B-056":"","SEF-L25-004":"","SEF-L25-005":"","SEF-L25-006":"","SEF-Q685-B-047":"","SEF-PN26-M1-027":"","SEF-Q400-B-009":"","SEF-Q685-B-044":"","SEF-L38-002":"","V1-M2-002":"Accord QPJB : réponse conventionnelle avec les deux majeures cinquièmes sur 2SA.","V2-M2-013":"","SEF-Q26-M2-012":"","SEF-L41-004":"","SEF-Q26-M2-013":"","SEF-PN26-M1-029":"","SEF-L39-002":"","SEF-Q26-M2-020":"","SEF-L31-001":"","SEF-V4-073-1":"","SEF-Q685-B-074":"","SEF-V4-080-2":"","V2-M6-001":"","SEF-N137-1":"","SEF-Q685-B-136":"","SEF-V4-076-3":"","SEF-V4-095-2":"","SEF-V4-084-1":"","SEF-Q400-B-065":"","SEF-C2-011":"","SEF-Q400-B-075":"","SEF-Q26-M6-008":"","SEF-L13-001":"","V2-M6-009":"","V2-M6-010":"","SEF-V4-107-3":"Vulnérabilité favorable.","SEF-V4-102-1":"","SEF-V484-014":"","SEF-V484-001":"","SEF-V44-064":"","V1-M5-002":"","SEF-V44-065":"","SEF-Q400-B-069":"","V2-M6-003":"","V2-M6-004":"","SEF-Q685-B-083":"","SEF-V484-004":"","SEF-V484-005":"","SEF-V484-010":"","SEF-Q685-B-045":"","SEF-Q685-B-058":"","SEF-Q685-B-033":"","SEF-Q685-B-059":"","SEF-Q685-B-130":"","V2-M2-016":"","SEF-Q400-B-067":"","SEF-V44-066":"","SEF-Q400-B-080":"","SEF-L01-F-04":"","SEF-V45-001":"","V2-M6-014":"","SEF-Q400-D-023":"","SEF-V45-003":"","SEF-V45-004":"","SEF-L03-005":"","SEF-Q685-D-159":"","SEF-Q685-D-018":"","SEF-Q400-D-027":"","SEF-V45-009":"","SEF-V45-010":"","SEF-V45-011":"","SEF-V45-012":"","SEF-V475-001":"","SEF-V475-002":"","V2-M6-016":"","SEF-V475-003":"","V2-M6-018":"","SEF-V475-005":"","SEF-Q400-D-029":"","SEF-V45-007":"","V1-M5-003":"","V2-M6-019":"","V2-M6-020":"","SEF-V475-007":"","SEF-Q400-D-034":"","SEF-Q400-D-033":"","SEF-V475-009":"","SEF-V475-010":"","SEF-Q685-D-168":"","SEF-PN26-M1-025":"Vulnérabilité favorable.","SEF-Q400-D-037":"","SEF-Q685-D-175":"Vulnérabilité favorable.","V2-M2-041":"3SA Gambling.","SEF-Q26-M2-015":"3SA Gambling.","SEF-L06-029":"","SEF-Q26-M2-014":"","SEF-Q26-M1-006":"","SEF-PN26-M1-026":"","SEF-Q400-D-040":"","SEF-L30-001":"","SEF-Q685-D-173":"","SEF-L14-013":"","SEF-L13-017":"","V2-M6-021":"","V2-M6-022":"","SEF-L24-003":"","SEF-V487-005":"3♣ : sept très beaux Trèfles, environ neuf levées de jeu.","SEF-V486-024":"","SEF-V475-008":"","SEF-Q685-D-157":"","SEF-Q685-D-019":"","SEF-Q685-D-025":"","SEF-Q685-D-028":"","SEF-Q685-D-163":"","SEF-Q685-D-169":"","SEF-L27-004":"3SA Gambling.","SEF-Q685-D-171":"","SEF-Q685-D-166":"","SEF-Q685-D-164":"","SEF-Q26-M6-001":"","SEF-V425-003":"","SEF-L17-001":"","SEF-L17-004":"","SEF-Q400-D-006":"","SEF-V45-015":"","SEF-Q400-D-008":"","SEF-V480-001":"","SEF-V45-017":"","SEF-L17-010":"","SEF-Q685-D-145":"","SEF-L17-003":"","SEF-Q685-D-147":"","SEF-V45-020":"","SEF-V480-009":"","SEF-V480-004":"","SEF-V480-008":"","SEF-V480-015":"","SEF-L05-024":"","SEF-L17-008":"","SEF-L17-009":"","SEF-Q26-M3-006":"","V2-M6-027":"","V2-M6-028":"","SEF-Q400-D-017":"","SEF-Q400-D-018":"","SEF-V486-029":"","SEF-V487-006":"","SEF-Q26-M6-005":"","V2-M6-031":"","SEF-V45-023":"Vous êtes non vulnérable.","SEF-V45-026":"Vous êtes non vulnérable.","SEF-V45-030":"Vous êtes non vulnérable.","SEF-V45-025":"Vous êtes non vulnérable.","V2-M5-021":"Vulnérabilité favorable.","SEF-V45-028":"Vous êtes non vulnérable.","SEF-Q685-D-046":"Vulnérabilité favorable.","SEF-Q685-D-038":"Tous non vulnérables.","SEF-Q685-D-042":"Vulnérabilité favorable.","SEF-V45-029":"Vous êtes non vulnérable.","SEF-V479-003":"1SA adverse : 15–17 H.","SEF-V479-001":"1SA adverse : 15–17 H.","SEF-V479-007":"1SA adverse : 15–17 H.","SEF-V479-008":"","SEF-V479-009":"1SA adverse : 15–17 H.","SEF-V479-010":"","SEF-V479-011":"","SEF-Q685-D-052":"","SEF-V479-016":"1SA adverse : 15–17 H.","SEF-V479-014":"","SEF-V480-002":"","SEF-V480-012":"","SEF-V45-021":"","SEF-V486-028":"","SEF-V487-007":"","SEF-Q685-D-154":"","SEF-Q685-D-155":"","SEF-Q685-D-045":"Vulnérabilité favorable.","SEF-Q685-D-053":"","SEF-V479-015":"","SEF-V486-019":"Tous non vulnérables.","SEF-V486-021":"Tous non vulnérables.","SEF-Q685-D-063":"","SEF-V45-031":"","SEF-V45-035":"","SEF-V45-037":"","SEF-V45-039":"","SEF-V45-036":"","SEF-V45-040":"","SEF-L21-004":"","SEF-V481-001":"","SEF-V481-003":"","SEF-V481-005":"","SEF-V481-012":"","SEF-V481-015":"","SEF-Q26-M2-003":"","V2-M5-029":"","V2-M5-030":"","V2-M5-031":"","SEF-Q400-D-059":"","SEF-V45-041":"Vulnérabilité favorable.","SEF-V45-047":"Vulnérabilité favorable.","SEF-V45-043":"Vulnérabilité favorable.","SEF-V45-044":"Vulnérabilité favorable.","SEF-V45-049":"Vulnérabilité favorable.","SEF-Q685-D-078":"Vulnérabilité favorable.","SEF-C2-008":"Vulnérabilité favorable.","SEF-Q685-D-082":"Vulnérabilité favorable.","SEF-V477-003":"","SEF-V477-006":"","SEF-V45-045":"Vulnérabilité favorable.","SEF-V45-046":"Vulnérabilité favorable.","SEF-V477-004":"","SEF-V478-003":"","SEF-V478-004":"Vulnérabilité favorable.","SEF-L29-006":"","SEF-Q685-D-092":"Non vulnérable.","SEF-Q685-D-093":"Non vulnérable.","SEF-V44-060":"","V1-M4-008":"Les deux camps non vulnérables.","SEF-L04-028":"Tous non vulnérables.","SEF-L26-002":"","SEF-L13-012":"","V1-M4-006":"Vulnérabilité favorable. Accord QPJB : bicolores précisés après soutien mineur adverse.","V1-M4-007":"Vulnérabilité favorable. Accord QPJB : bicolores précisés après soutien mineur adverse.","SEF-Q26-M5-008":"Tournoi par paires. Vulnérabilité favorable.","SEF-L04-029":"Vulnérabilité favorable. Intervention du partenaire : Michaël précisé Cœurs–Trèfles.","SEF-Q400-D-073":"","SEF-L40-002":"","SEF-V487-003":"","SEF-V481-006":"","SEF-L14-002":"Grille Lévy du parcours QPJB.","SEF-Q685-D-073":"","SEF-V481-002":"","SEF-Q685-D-081":"Vulnérabilité favorable.","SEF-Q26-M5-002":"Vulnérabilité favorable.","SEF-V478-008":"Vulnérabilité favorable.","SEF-L42-004":"","SEF-Q26-M2-017":"","SEF-L44-001":"","V2-M5-037":"","V1-M4-003":"","V1-M4-005":"","SEF-L09-029":"","SEF-L19-003":"","SEF-V473-010":"","SEF-L22-001":"","SEF-L31-003":"","SEF-L36-004":"","SEF-L37-003":"","SEF-V483-010":"","SEF-V483-005":"","SEF-V483-008":"","SEF-L02-E-03":"","SEF-L02-E-15":"","V2-M6-038":"","SEF-Q26-M6-009":"","SEF-Q400-D-082":"","V1-M6-001":"","SEF-L37-002":"","SEF-Q685-D-098":"Atout Pique agréé. 4SA Blackwood.","SEF-V45-055":"Atout Cœur agréé. 4SA Blackwood.","SEF-Q400-D-086":"Atout Pique agréé. 4SA Blackwood.","SEF-C2-009":"Atout Cœur agréé. 4SA Blackwood.","SEF-C2-010":"Atout Cœur agréé. 4SA Blackwood.","SEF-L01-A-01":"","SEF-L01-A-03":"","SEF-L01-B-03":"","SEF-L02-E-10":"Atout Pique agréé. 4SA Blackwood.","SEF-L02-E-09":"Atout Pique agréé. 4SA Blackwood.","SEF-V483-004":"","SEF-V483-006":"","SEF-V483-009":"","SEF-V483-011":"","SEF-V483-014":"","SEF-Q685-D-116":"","SEF-L01-A-04":"","SEF-Q400-D-083":"","SEF-Q400-D-084":"","SEF-L01-B-04":"","V1-M6-005":"Atout Pique agréé. 4SA Blackwood. Contrôles extérieurs vérifiés. Les enchères antérieures établissent au moins une clé chez le partenaire.","V1-M6-004":"Atout Pique agréé. 4SA Blackwood. Contrôles vérifiés. Le bilan de levées justifie le petit chelem avec quatre clés et la Dame.","SEF-V474-001":"Atout Pique agréé. 4SA Blackwood. Contrôles vérifiés.","SEF-V474-002":"Atout Cœur agréé. 4SA Blackwood. Le chelem ne peut être envisagé sans la Dame d’atout.","SEF-V474-003":"Atout Cœur agréé. 4SA Blackwood. Contrôles vérifiés. Le petit chelem est envisageable même sans la Dame d’atout.","SEF-L02-E-16":"Atout Pique agréé. 4SA Blackwood. Contrôles extérieurs vérifiés.","SEF-L02-E-19":"Atout Cœur agréé. 4SA Blackwood. Fit huitième. Contrôles extérieurs vérifiés. Le bilan préalable exclut le grand chelem.","SEF-L02-E-17":"Atout Pique agréé. 4SA Blackwood. Contrôles vérifiés.","V2-M6-040":"Atout Pique agréé. 4SA Blackwood. Contrôles extérieurs vérifiés. Les enchères antérieures situent exactement une clé chez le partenaire. Le bilan justifie le petit chelem avec quatre clés et la Dame ; avec toutes les clés et la Dame, une recherche du grand reste utile.","SEF-L01-B-02":"","SEF-L19-004":"","SEF-L22-002":"","SEF-Q400-D-091":"Atout Pique agréé. 4SA Blackwood.","SEF-PN26-M1-036":"Atout Cœur agréé. 4SA Blackwood.","SEF-Q400-D-080":"","SEF-V45-058":"","SEF-V483-016":"","SEF-L01-A-06":"","SEF-Q685-D-128":"Atout Cœur agréé. 4SA Blackwood. Fit huitième, contrôles vérifiés. Le bilan préalable justifie le petit chelem avec les cinq clés et la Dame, mais exclut le grand.","SEF-L02-E-08":"","SEF-V474-004":"Atout Pique agréé. 4SA Blackwood.","SEF-V474-005":"Atout Pique agréé. 4SA Blackwood.","SEF-V474-008":"Atout Cœur agréé. 4SA Blackwood.","SEF-V474-009":"Atout Cœur agréé. 4SA Blackwood.","V1-M6-006":"Atout Pique agréé. 4SA Blackwood.","SEF-V474-010":"Atout Cœur agréé. 4SA Blackwood.","SEF-L41-005":"Atout Pique agréé. 4SA Blackwood.","SEF-L42-005":"Atout Pique agréé. 4SA Blackwood.","SEF-V474-007":"Atout Pique agréé. 4SA Blackwood.","V1-M6-003":"Atout Pique agréé. 4SA Blackwood.","SEF-Q26-M2-016":"","SEF-L33-003":"","SEF-L32-004":"","V2-M6-033":"","V2-M6-034":"","SEF-L13-018":"","SEF-Q26-M6-011":"","SEF-Q26-M6-012":"","V2-M6-036":"","SEF-L22-007":"","SEF-Q400-D-081":"","SEF-L23-002":"","SEF-L13-008":"Contre d'appel adverse.","SEF-L19-005":"","SEF-L22-006":"Accord QPJB : cue-bid sauté dans la couleur adverse = Splinter.","V2-M6-044":"Accord QPJB : cue-bid sauté dans la couleur adverse = Splinter.","SEF-L28-004":"","SEF-L29-004":"","SEF-L30-004":"","V1-M6-002":"","SEF-L02-E-06":"","SEF-L01-B-06":"","SEF-Q685-D-097":"","SEF-Q685-D-095":"","SEF-Q400-D-078":"","SEF-L32-005":"Atout Pique agréé. 4SA Blackwood. La chicane Carreau a été reconnue utile.","V2-M6-042":"Atout Pique agréé. 4SA Blackwood.","SEF-L27-005":"","SEF-L44-004":"","SEF-L40-005":"","SEF-L28-001":"","SEF-Q26-M1-007":"","SEF-Q685-D-033":"","V2-M2-042":"","SEF-L23-005":"3SA Gambling.","SEF-V475-006":"","SEF-L29-005":"","SEF-V487-004":"","SEF-L01-F-03":"","SEF-L01-F-06":"","SEF-Q685-D-133":"Atout Pique agréé. 4SA Blackwood.","SEF-Q400-D-094":"Atout Pique agréé. 4SA Blackwood. Contrôles vérifiés.","SEF-L02-E-18":"Atout Cœur agréé. 4SA Blackwood. Fit huitième. Contrôles extérieurs vérifiés. Le bilan préalable exclut le chelem sans la Dame d’atout.","SEF-Q400-D-099":"","SEF-L20-002":"","SEF-L42-002":"","SEF-L01-B-05":"","SEF-L13-014":"","SEF-V484-011":"","SEF-L20-003":"","SEF-L20-001":"","SEF-Q26-M3-003":"","SEF-L31-002":"Système sans Walsh.","SEF-Q26-M3-002":"","SEF-Q685-A-091":"","SEF-L34-002":"","V2-M3-024":"","SEF-Q685-A-123":"","SEF-L04-004":"","SEF-L21-002":"","SEF-L18-006":"","SEF-V416-009":"","SEF-L18-008":"","SEF-L37-005":"","V2-M2-020":"","SEF-L25-002":"","V2-M2-039":"","V2-M2-040":"","SEF-L25-007":"","V2-M2-012":"","SEF-V44-050":"","SEF-V44-053":"","SEF-Q400-A-083":"Vulnérabilité favorable.","SEF-L21-007":"","SEF-L06-007":"","SEF-L22-005":"","SEF-L34-003":"","SEF-L09-003":"Tous non vulnérables. Contre d’appel adverse.","SEF-L44-003":"","SEF-L16-007":"Accord QPJB : Spoutnik généralisé et 2SA fitté, avec traitement des soutiens forts.","SEF-V473-001":"","SEF-V473-002":"Votre camp est non vulnérable, les adversaires vulnérables.","SEF-V473-003":"","SEF-V473-004":"","SEF-L30-003":"","SEF-L35-003":"","SEF-V472-005":"Accord QPJB : Contre et Surcontre de soutien.","SEF-V472-006":"Accord QPJB : Contre et Surcontre de soutien.","SEF-L36-002":"Accord QPJB : développements du Spoutnik généralisé avec cue-bid sauté tricolore.","SEF-L29-003":"","SEF-L13-015":"","SEF-L39-004":"","SEF-L40-004":"","SEF-V486-004":"Vous avez ouvert en première position.","SEF-V486-005":"","SEF-V486-006":"Vous avez ouvert en première position.","SEF-V476-015":"","SEF-V476-012":"","SEF-L45-001":"","SEF-Q685-C-129":"Tous non vulnérables.","SEF-L15-002":"","SEF-L21-003":"","SEF-Q26-M2-010":"","SEF-Q400-B-014":"","SEF-L36-003":"Accord QPJB : enchères de rencontre après intervention naturelle.","SEF-Q26-M5-004":"1SA adverse naturel : 15–17 H. Tous non vulnérables. Vous n’avez pas passé d’entrée. Accord Landyk du parcours QPJB.","SEF-L30-005":"L’ouvreur a six Piques au moins et une ouverture strictement minimum.","SEF-L43-002":"","SEF-L29-001":"","SEF-Q685-C-049":"Tous non vulnérables.","SEF-L13-005":"","SEF-L13-006":"","SEF-L03-021":"","SEF-L17-012":"","V2-M6-025":"","V2-M6-029":"","SEF-L04-003":"","SEF-L21-001":"","SEF-L14-007":"","SEF-Q400-B-074":"","SEF-Q400-D-039":"","SEF-Q685-D-036":"","SEF-Q400-D-036":"","SEF-Q685-D-035":"","V2-M6-015":"","V2-M6-017":"","SEF-Q685-D-165":"","SEF-L31-005":"","SEF-L43-004":"","SEF-L27-003":"","SEF-L14-003":"","SEF-V479-004":"","SEF-L19-007":"","SEF-L23-003":"","SEF-V45-034":"","SEF-L17-011":"","SEF-V481-016":"","SEF-L26-001":"","SEF-L19-002":"","SEF-L19-006":"","SEF-Q685-D-112":"","SEF-V483-013":"","SEF-L01-A-02":"","SEF-Q685-D-105":"Atout Cœur agréé. 4SA Blackwood.","SEF-Q685-D-125":"Atout Pique agréé. 4SA Blackwood. Contrôles vérifiés.","SEF-Q685-D-132":"Atout Pique agréé. 4SA Blackwood.","SEF-Q685-D-126":"Atout Pique agréé. 4SA Blackwood. Contrôles vérifiés.","V2-M6-041":"Atout Pique agréé. 4SA Blackwood. Contrôles extérieurs vérifiés. Une éventuelle chicane Carreau a été reconnue utile par les enchères antérieures.","SEF-L41-002":"","SEF-Q685-D-140":"","SEF-L16-004":"","SEF-L16-005":"","V2-M2-019":"","V2-M2-026":"","SEF-L24-002":"","SEF-V485-011":"Vous n’avez pas passé d’entrée. Vulnérabilité défavorable.","SEF-L24-006":"Contre d’appel adverse.","V2-M5-040":"Vulnérabilité favorable.","SEF-L33-001":"","SEF-Q685-D-127":"Atout Cœur agréé. 4SA Blackwood. Fit huitième, contrôles vérifiés. Le bilan préalable exclut le chelem sans la Dame d’atout.","SEF-Q685-D-172":"","V2-M6-006":"","SEF-V480-010":"","SEF-Q685-A-127":"","SEF-Q685-C-170":"Tous non vulnérables. Vous n’avez pas passé d’entrée. Intervention naturelle à 1SA.","SEF-V476-010":"","SEF-L38-003":"","SEF-Q685-D-075":"","SEF-Q685-D-094":"","SEF-Q685-D-123":"","QPJB-V35-R3Q1":"","QPJB-V35-S21Q1":"Vulnérabilité favorable.","QPJB-V35-S29Q9":"","QPJB-V35-S34Q4":"3SA Gambling.","QPJB-V35-S38Q4":"","QPJB-V35-S39Q7":"Vulnérabilité favorable.","QPJB-V35-S40Q4":"2♦ : majeure sixième indéterminée ; 2♠ : passe-ou-corrige.","QPJB-V35-S44Q3":"2♦ : Michaël, les deux majeures.","QPJB-V35-R9Q7":"2♠ : Michaël, Cœurs et Trèfles. Vulnérabilité favorable.","QPJB-V35-S53Q1":"","QPJB-V35-S53Q2":"","QPJB-V35-S53Q4":"","QPJB-V35-S58Q1":"","QPJB-V35-S58Q2":"","QPJB-V35-S58Q3":"Vulnérabilité favorable.","QPJB-V35-S58Q4":"","QPJB-V35-S60Q1":"","QPJB-V35-S60Q5":"","QPJB-V35-S63Q1":"","QPJB-V35-S63Q2":"","QPJB-V35-S63Q4":"Contre adverse : bicolore mineure-majeure.","QPJB-V37-S2Q1":"","QPJB-V37-S5Q7":"","QPJB-V37-S6Q4":"","QPJB-V37-S12Q3":"","QPJB-V37-S12Q7":"Vulnérabilité favorable.","QPJB-V37-S13Q10":"","QPJB-V38-S15Q3":"","QPJB-V38-S16Q9":"Tous non vulnérables.","QPJB-V38-S19Q1":"","QPJB-V38-S24Q4":"","QPJB-V38-S26Q10":"","QPJB-V38-S28Q10":"","QPJB-V38-S31Q7":"","QPJB-V38-S35Q8":"","QPJB-V38-S44Q2":"","QPJB-V38-S45Q2":"Vulnérabilité favorable.","QPJB-V38-S25Q6":"1SA adverse naturel : 15–17 H. Tous non vulnérables. Vous n’avez pas passé d’entrée.","QPJB-V38-S25Q7":"1SA adverse naturel : 15–17 H. Tous non vulnérables. Vous n’avez pas passé d’entrée.","QPJB-V38-R12Q6":"1SA adverse naturel : 15–17 H. Tous non vulnérables. Vous n’avez pas passé d’entrée.","QPJB-V38-S45Q4":"Vulnérabilité favorable.","QPJB-V38-S45Q5":"Vulnérabilité favorable.","QPJB-V38-R9Q2":"","QPJB-V38-S50Q2":"Atout Pique agréé. 4SA Blackwood. Contrôles extérieurs vérifiés.","QPJB-V38-S50Q4":"Atout Cœur agréé. 4SA Blackwood.","QPJB-V38-S50Q5":"Atout Cœur agréé. 4SA Blackwood. Contrôles extérieurs vérifiés.","QPJB-V38-S50Q6":"Atout Pique agréé. 4SA Blackwood. Fit huitième, contrôles extérieurs vérifiés.","QPJB-V38-S50Q7":"Atout Cœur agréé. 4SA Blackwood. Fit huitième, contrôles extérieurs vérifiés.","QPJB-V38-S50Q9":"Atout Pique agréé. 4SA Blackwood. Contrôles extérieurs vérifiés.","QPJB-V38-R10Q9":"Atout Cœur agréé. 4SA Blackwood. Fit huitième, contrôles vérifiés.","QPJB-V38-R11Q3":"Atout Cœur agréé. 4SA Blackwood. Fit huitième, contrôles extérieurs vérifiés.","QPJB-V38-S56Q3":"","QPJB-V38-S62Q5":"","QPJB-V38-S62Q7":"","QPJB-V38-S64Q8":"Atout Pique agréé. 4SA Blackwood. La chicane Carreau a été reconnue utile par les enchères précédentes.","QPJB-V38-S64Q10":"","QPJB-V38-S65Q10":"Atout Cœur agréé. 4SA Blackwood.","QPJB-V38-S53Q3":"Contre d’appel adverse.","QPJB-V38-S61Q9":"","QPJB-V38-S65Q3":"","QPJB-V39-S34Q10":"","QPJB-V39-S51Q3":"Atout Cœur agréé. 4SA Blackwood.","QPJB-V39-S51Q4":"Atout Pique agréé. 4SA Blackwood. Contrôles extérieurs vérifiés.","QPJB-V39-S51Q9":"Atout Pique agréé. 4SA Blackwood.","QPJB-V39-S55Q1":"","QPJB-V39-S55Q2":"","QPJB-V39-S62Q1":"","QPJB-V39-S62Q2":"","QPJB-V39-S62Q3":"","QPJB-V39-S65Q10":"Atout Pique agréé. 4SA Blackwood.","V2-M3-020":"","SEF-Q400-D-003":"","SEF-V473-009":"","SEF-V49-019":"","SEF-Q685-A-121":"","SEF-V477-005":"","SEF-V424-003":"","SEF-Q400-B-073":"","SEF-Q685-D-067":"","SEF-Q685-C-039":"","SEF-Q685-A-125":"","SEF-Q400-A-037":"","SEF-Q400-D-098":"","SEF-Q400-C-024":"","SEF-N120-1":"","SEF-Q685-B-077":"","SEF-Q400-A-099":"","SEF-Q685-C-016":"","SEF-Q400-B-057":"","SEF-Q400-D-055":"","SEF-V3-095-1":"","SEF-Q400-B-035":"","V1-M5-006":"","SEF-Q400-B-033":"","SEF-V3-086-2":"","QPJB-V52-S43Q5":"Vulnérabilité favorable.","QPJB-V52-S64Q2":"Atout Pique agréé. 4SA Blackwood. Contrôles extérieurs vérifiés.","SEF-V3-031-2":"","QPJB-V40-S15Q3":"","SEF-Q685-C-003":"","QPJB-V40-S16Q4":"","V2-M4-014":"","QPJB-V48-S62Q1":"","QPJB-V47-S19Q6":"","QPJB-V47-S20Q1":"Vulnérabilité favorable.","SEF-V44-063":"","QPJB-V48-R5Q10":"","SEF-Q685-D-010":"","QPJB-V47-S35Q3":"","SEF-Q685-C-027":"","QPJB-V48-S37Q9":"","QPJB-V48-S37Q8":"","QPJB-V40-S27Q6":"","QPJB-V40-S27Q7":"","SEF-Q400-D-063":"Vulnérabilité favorable.","QPJB-V47-S53Q6":"Atout Cœur agréé. 4SA Blackwood.","QPJB-V47-S54Q4":"","QPJB-V48-S55Q4":"","SEF-V425-001":"","SEF-V480-005":"","V2-M3-022":"","V2-M3-014":"","QPJB-V46-S58Q1":"","QPJB-V47-S58Q3":"Vulnérabilité favorable.","QPJB-V46-S58Q7":"","QPJB-V46-S59Q6":"","QPJB-V47-S59Q7":"","QPJB-V47-S59Q8":"Contre d’appel.","SEF-Q400-C-077":"","QPJB-V47-S62Q5":"","V2-M3-040":"","SEF-V471-004":"","QPJB-V47-S62Q8":"Intervention naturelle.","SEF-V425-006":"Intervention naturelle.","V1-M4-002":"","QPJB-V45-S64Q1":"Atout Pique agréé. 4SA Blackwood. Contrôles extérieurs vérifiés.","QPJB-V45-S64Q2":"","QPJB-V47-S64Q5":"Atout Cœur agréé, fit huitième. 4SA Blackwood.","QPJB-V45-S65Q4":"","QPJB-V47-S65Q9":"","QPJB-V47-S65Q10":"Atout Pique agréé, fit au moins neuvième. 4SA Blackwood."});
const pilotContext=x=>sessionType==='fixed'&&Object.hasOwn(fixedContextV26,x.id)?fixedContextV26[x.id]:window.QPJBAuctionNotesV17.displayContext(x,window.QPJBEditorialS1.displayContext(x));
const pilotAuction=x=>window.QPJBAuctionNotesV17.displayAuction({...x,displayContext:pilotContext(x)});
// Read-only diagnostics for the V37 guided course.
window.QPJBPilotV17={getState:()=>JSON.parse(JSON.stringify(guidedState)),getCard:id=>DATA.exercises.find(q=>q.id===id),reviewDue:()=>revisionApi.reviewDue(guidedState)};

let sessionType='libre';
function saveParcours(){
 try{if(loadError)return false;testStorage.setItem(parcoursKey,JSON.stringify(guidedState));return true}
 catch(_){return false}
}
function resetMyProgress(){return fixedReset();

 const status=$('progress-export-status');
 if(!window.confirm('Recommencer le Quiz V37 à zéro sur cet appareil ? Exporte ta progression actuelle avant de continuer si tu souhaites la conserver. Les anciennes sauvegardes antérieures à V25 restent archivées.'))return;
 try{
   // Store explicit empty states so legacy progress is not imported again after reset.
   testStorage.setItem(saveKey,'{}');
   testStorage.setItem(parcoursKey,JSON.stringify(revisionApi.empty()));
   if(testStorage.mode==='memory'){saved={};guidedState=revisionApi.empty();parcoursState=guidedState.course;loadError=null;exitSession();renderHomePlaceholder();stats();status.textContent='Progression remise à zéro.';}else window.location.reload();
 }catch(err){status.textContent='Remise à zéro impossible : '+String(err.message||err);}
}
// Import via le bouton historique : validation V1 effectuée avant cet appel.
// Ne pas altérer les historiques du Quiz libre ni réinventer les révisions d'une sauvegarde V1.
window.QPJBRestoreImportedProgress=function(report,validatedCourse){
 throw Error('Ancien format non migré dans ce pilote.');
 const status=$('progress-export-status');
 const hasEnvelope=Object.hasOwn(report,'guidedV17');
 const envelope=report.guidedV17;
 if(hasEnvelope&&(!envelope||envelope.schema!=='QPJB_V15_LOCAL'||JSON.stringify(envelope.course)!==JSON.stringify(report.algorithmState)))
   throw Error('Enveloppe guidée incohérente : progression actuelle conservée.');
 const next=revisionApi.load(hasEnvelope?envelope:validatedCourse);
 if(next.course.completed!==validatedCourse.completed||(!hasEnvelope&&next.legacyThrough!==validatedCourse.completed))
   throw Error('Migration incohérente : progression actuelle conservée.');
 if(!window.confirm('Restaurer '+next.course.completed+' séance(s) terminée(s) à la place de '+parcoursState.completed+' ? Une copie locale de votre progression guidée actuelle sera conservée. Le Quiz libre ne sera pas modifié.')){
   status.textContent='Import annulé : progression actuelle conservée.';return;
 }
 // Si la copie de sécurité ne peut être écrite et relue, ne rien remplacer.
 const previous=JSON.stringify(guidedState),key=parcoursKey+'-avant-import-'+new Date().toISOString().replace(/[:.]/g,'-');
 window.localStorage.setItem(key,previous);
 if(window.localStorage.getItem(key)!==previous)throw Error('Copie de sécurité non vérifiée : progression actuelle conservée.');
 const rawNext=JSON.stringify(next);
 testStorage.setItem(parcoursKey,rawNext);
 if(testStorage.getItem(parcoursKey)!==rawNext)throw Error('Écriture de la progression non vérifiée.');
 guidedState=next;parcoursState=next.course;loadError=null;
 exitSession();renderHomePlaceholder();stats();
 status.textContent='Sauvegarde restaurée. '+(!hasEnvelope?'Historique antérieur conservé sans créer de révisions fictives. ':'')+(testStorage.mode==='local'?'':'Stockage de secours actif : exportez votre progression.');
};
function exportMyProgress(){return fixedExport();

 const status=$('progress-export-status');
 try{
   const exported=QPJBParcours.exportProgress(parcoursState,DATA.exercises,saved);exported.guidedV17=guidedState;
   const data=new Blob([JSON.stringify(exported,null,2)],{type:'application/json;charset=utf-8'});
   const url=URL.createObjectURL(data),a=document.createElement('a');
   a.href=url;a.download='QPJB_progression_'+new Date().toISOString().slice(0,10)+'.json';
   document.body.appendChild(a);a.click();a.remove();
   setTimeout(()=>URL.revokeObjectURL(url),5000);
   status.textContent='Progression exportée : les historiques absents sont signalés dans le JSON.';
 }catch(err){
   status.textContent='Export impossible : '+String(err.message||err);
 }
}
// LOT A : couverture évaluée affichée uniquement ; aucun impact moteur/sauvegarde.
function parcoursEvaluationCoverage(state,exercises){
 const themes=new Map();
 for(const x of exercises){
  let info=themes.get(x.theme);
  if(!info){info={all:new Set(),evaluated:new Set()};themes.set(x.theme,info)}
  const key=String(x.caseFamily||x.id);
  info.all.add(key);
  const entry=state.entries?.[x.id];
  if(!entry)continue;
  // assessment garde la dernière évaluation ordinaire, même après consolidation.
  // Repli historique identique au moteur V1 pour les états sans ce champ.
  const evidence=Object.hasOwn(entry,'assessment')?entry.assessment:entry;
  if(evidence&&(evidence.result==='correct'||evidence.result==='wrong'))info.evaluated.add(key);
 }
 return themes;
}
function professeurDashboardHTML(){
 const api=window.QPJBProfesseur;
 if(!api||!parcoursState.completed)return '';
 try{
   const report=api.learningReport(parcoursState,DATA.exercises);
   if(!report.objectives.length&&!report.axes.length)return '';
   const objectives=report.objectives.map(o=>'<li><strong>'+escapeHTML(o.label)+'</strong><span> '+escapeHTML(o.objective)+'</span></li>').join('');
   const axes=report.axes.map(a=>'<li><strong>'+escapeHTML(a.label)+'</strong><span> '+a.families+' familles distinctes, '+a.sessions+' séances.</span></li>').join('');
   return '<details class="parcours-dashboard-group" id="parcours-dashboard-professeur"><summary>Objectifs d’apprentissage</summary>'+
     (objectives?'<p class="parcours-dashboard-note">À travailler à partir de tes dernières réponses :</p><ul class="parcours-dashboard-list">'+objectives+'</ul>':'')+
     (axes?'<p class="parcours-dashboard-note">Points à vérifier à partir de plusieurs réponses différentes (hypothèses, pas un diagnostic certain) :</p><ul class="parcours-dashboard-list">'+axes+'</ul>':'')+
     '<p class="parcours-dashboard-note">Ce bilan ne valide pas à lui seul la maîtrise d’une notion.</p></details>';
 }catch(error){console.warn('QPJB : bilan pédagogique indisponible',error);return ''}
}
function parcoursDashboard(){
 const host=$('parcours-dashboard-content');if(!host)return;
 const d=QPJBParcours.dashboard(parcoursState,DATA.exercises);
 const labels=QPJBParcours.DASH_LABELS;
 const coverage=parcoursEvaluationCoverage(parcoursState,DATA.exercises);
 const pill=(status)=>'<span class="parcours-dashboard-state" data-status="'+escapeHTML(status)+'">'+escapeHTML(status==='confirmed'?'Réussites confirmées':labels[status])+'</span>';
 const kpi=(value,label)=>'<div class="parcours-dashboard-kpi"><strong>'+escapeHTML(value)+'</strong><span>'+escapeHTML(label)+'</span></div>';
 const row=(id,label,status,note)=>'<li class="parcours-dashboard-row" data-item="'+escapeHTML(id)+'"><div class="parcours-dashboard-row-title"><strong>'+escapeHTML(label)+'</strong>'+pill(status)+'</div><span class="parcours-dashboard-row-note">'+escapeHTML(note)+'</span></li>';
 const section=(id,label,note,list)=>'<details class="parcours-dashboard-group" id="'+id+'"><summary>'+escapeHTML(label)+'</summary><p class="parcours-dashboard-note">'+escapeHTML(note)+'</p><ul class="parcours-dashboard-list">'+list.join('')+'</ul></details>';
 const openIds=[...host.querySelectorAll('details[open]')].map(x=>x.id);
 const overview='<div class="parcours-dashboard-kpis">'+kpi(d.completed,'Séances terminées')+
   kpi(d.distinct+' / '+d.total,'QCM distincts vus')+kpi(d.independent,'Réussis sans aide')+
   kpi(d.practiced+' / '+d.themes.length,'Rubriques vues')+'</div>';
 const note='';
 const topicRows=d.themes.map(t=>{
   const name=DATA.themes.find(x=>x.id===t.id)?.name.replace(/^\d+\s*·\s*/,'')||t.id;
   const evidence=coverage.get(t.id);
   const families=(evidence?.evaluated.size||0)+' / '+(evidence?.all.size||0)+' familles évaluées';
   const scope=t.status==='confirmed'?' · Confirmation limitée aux situations récemment évaluées, pas à toute la rubrique.':'';
   const detail=t.seen?families+' · '+t.seen+'/'+t.total+' QCM vus · '+t.independent+' sans aide · '+t.helped+' aidés · '+t.wrong+' erreurs · '+t.skipped+' passés · Niveau cible '+t.level+'/5'+scope:
     t.status==='upcoming'?'Prévue à partir de la séance '+(t.intro+1):'Disponible dans le parcours';
   return row(t.id,name,t.status,detail);
 });
 const competencyRows=arr=>arr.map(x=>row(x.id,x.label,x.status,
   x.attempts?x.independent+' réussite(s) sans aide / '+x.attempts+' passages enregistrés · '+x.covered+' QCM classés':
   'Pas encore évalué · '+x.covered+' QCM classés'));
 host.innerHTML=overview+note+
   section('parcours-dashboard-themes','Rubriques · '+d.practiced+' / '+d.themes.length+' vues',
     '« Réussites confirmées » : plusieurs familles distinctes réussies sans aide lors de séances ordinaires différentes, parmi les dernières évaluations. Cela ne valide pas tous les QCM ni toute la rubrique. Les questions passées et la consolidation ciblée sans évaluation ordinaire ne comptent pas comme familles évaluées.',topicRows)+
   section('parcours-dashboard-micros','Micro-compétences · '+d.micros.length,
     'Résultats enregistrés depuis le suivi des sous-thèmes, une preuve au maximum par séance.',competencyRows(d.micros))+
   section('parcours-dashboard-axes','Compétences transversales · '+d.axes.length,
     'Fit, force et palier : uniquement sur les 105 QCM audités. Les passages incluent les questions passées.',competencyRows(d.axes))+professeurDashboardHTML();
 for(const id of openIds){const node=document.getElementById(id);if(node)node.open=true}
}
// Résultat strictement descriptif : jamais de "maîtrise validée" après une seule séance.
function consolidationReportHTML(report,title='Dernière consolidation'){
 if(!report||!report.counts)return '';
 const c=report.counts;
 const pct=c.total?Math.round(100*c.independent/c.total):0;
 const headline=escapeHTML(title);
 const lines=(report.parts||[]).map(item=>{
   const label=QPJBParcours.focusLabel(item.target);
   if(!label)return '';
   const n=item.counts;
   return '<li><strong>'+escapeHTML(label)+'</strong><span>'+
     n.independent+' / '+n.total+' sans aide · '+n.helped+' aidée(s) ou corrigée(s) · '+
     n.wrong+' erreur(s) · '+n.skipped+' passée(s)</span></li>';
 }).join('');
 return '<h3>'+headline+'</h3><p><strong>'+c.independent+' / '+c.total+
   ' réponses justes sans aide ('+pct+' %)</strong></p><p>'+
   c.helped+' avec aide ou correction · '+c.wrong+' erreur(s) · '+c.skipped+
   ' question(s) passée(s).</p>'+(lines?'<ul>'+lines+'</ul>':'')+
   '<p class="parcours-report-note">Ce bilan décrit cette séance uniquement. Il ne confirme pas, à lui seul, la maîtrise de ces notions.</p>';
}
// Lecture seule : aucun score, tirage, QCM ou stockage n'est modifié.
// Lecture seule : le panneau reflète les preuves et les limites déjà calculées par M4.
function parcoursRecommendations(){
 const panel=$('parcours-recommendations');
 if(!panel||!window.QPJBParcoursRecommandations)return;
 if(!parcoursState.completed&&!parcoursState.active){panel.hidden=true;return;}
 let report;
 try{
   report=window.QPJBParcoursRecommandations.buildReport(parcoursState,{
     parcours:QPJBParcours,exercises:DATA.exercises,maxRecommendations:3
   });
 }catch(error){
   panel.hidden=true;
   console.warn('QPJB : recommandations indisponibles',error);
   return;
 }
 if(report.status!=='ok'||!report.recommendations?.length){panel.hidden=true;return;}
 const list=$('parcours-recommendations-list');
 if(!list)return;
 list.replaceChildren();
 for(const item of report.recommendations){
   const li=document.createElement('li');
   const heading=document.createElement('strong');
   const detail=document.createElement('span');
   heading.textContent=item.title;
   detail.textContent=item.message;
   li.append(heading,detail);
   // Ne jamais convertir les constats, réserves ou actions en HTML.
   for(const [className,label,key] of [
     ['parcours-advice-observed','Constat','observed'],
     ['parcours-advice-caveat','Réserve','caveat'],
     ['parcours-advice-action','Pour avancer','action']
   ]){
     const value=item.explanation?.[key];
     if(typeof value!=='string'||!value.trim())continue;
     const line=document.createElement('p');
     const prefix=document.createElement('b');
     line.className=className;
     prefix.textContent=label+' : ';
     line.append(prefix,document.createTextNode(value));
     li.appendChild(line);
   }
   list.appendChild(li);
 }
 const limitsHost=$('parcours-recommendations-limits');
 if(limitsHost){
   const notes=Array.isArray(report.limitations)
     ?report.limitations.filter(value=>typeof value==='string'&&value.trim()):[];
   const items=limitsHost.querySelector('ul');
   if(items){
     items.replaceChildren();
     for(const value of notes){
       const li=document.createElement('li');
       li.textContent=value;
       items.appendChild(li);
     }
   }
   limitsHost.hidden=!notes.length;
 }
 panel.hidden=false;
}
function coherenceOptions(){
 const m3=window.QPJB_COHERENCE_M3;
 return {coordSemanticRecall:true,v52CoverageS4:true,v52ReviewPrefix:true,v50Curriculum:true,v50Spacing:true,difficultyV37:true,difficultyV37Calendar:true,editorialS1V5:window.QPJBEditorialS1.ids,coherenceAtomic:window.QPJBReprise6D,coherenceM2:window.QPJBCoherenceM2,coherenceFullOrder:!!m3,
  transitionGroups:m3?[{simple:m3.TEXAS_ELEMENTARY,complex:m3.TEXAS},{simple:m3.STAYMAN_SIMPLE,complex:m3.STAYMAN_FOURTH}]:[]};
} // #419 isolated candidate; M1/M4 selection remains disabled.
function hideDurableStudy(){
 window.QPJBCoherenceStudyUI?.clear($('coherence-study'));
 const host=$('durable-study');if(!host)return;
 host.hidden=true;
 for(const id of ['durable-lesson-output','durable-mastery-output','durable-concept'])$(id)?.replaceChildren();
 for(const id of ['durable-lessons','durable-mastery'])if($(id))$(id).open=false;
}
function renderDurableStudy(){
 const api=window.QPJBDurableIntegration,host=$('durable-study');
 if(!host)return;
 hideDurableStudy();
 const blocked=()=>!!activeGuided()||document.body.classList.contains('session-mode');
 if(blocked()||api?.schema!=='QPJB_DURABLE_INTEGRATION_V1')return;
 const mode=$('durable-mode'),concept=$('durable-concept'),open=$('durable-open-lesson'),out=$('durable-lesson-output');
 const node=(parent,tag,value)=>{const el=document.createElement(tag);if(value!==undefined)el.textContent=String(value);parent.appendChild(el);return el};
 function fill(){
  out.replaceChildren();concept.replaceChildren();
  const options=api.available({history:parcoursState,mode:mode.value,questionActive:blocked()});
  const placeholder=node(concept,'option',options.length?'Choisir une notion':'Aucune notion disponible');placeholder.value='';
  for(const item of options){const option=node(concept,'option',item.title);option.value=item.concept}
  concept.value='';open.disabled=true;
 }
 mode.onchange=()=>{fill();quizReportHeight()};concept.onchange=()=>{out.replaceChildren();open.disabled=!concept.value;quizReportHeight()};
 open.onclick=()=>{
  out.replaceChildren();if(blocked()||!concept.value)return;
  const lesson=api.lesson({history:parcoursState,concept:concept.value,mode:mode.value,questionActive:blocked()});
  if(!lesson)return;
  node(out,'h4',lesson.title);
  if(lesson.objective)node(out,'p',lesson.objective);
  node(out,'p',lesson.rule);
  if(lesson.typicalError)node(out,'p','À éviter : '+lesson.typicalError);
  const defs=lesson.definitions||[];if(defs.length){const ul=node(out,'ul');for(const d of defs)node(ul,'li',d)}
  function examples(parent,items){
   for(const example of items||[]){
    const detail=node(parent,'details');node(detail,'summary','Exemple commenté (hors évaluation)');
    if(example.context)node(detail,'p',example.context);
    if(Array.isArray(example.hand))node(detail,'p',example.hand.map((s,i)=>['♠','♥','♦','♣'][i]+' '+s.join(' ')).join(' · '));
    if(Array.isArray(example.auction)&&example.auction.length)node(detail,'p',example.auction.join(' / '));
    node(detail,'p','Enchère : '+example.answer);if(example.comment)node(detail,'p',example.comment);
    detail.ontoggle=()=>quizReportHeight();
   }
  }
  function checks(parent,items){
   for(const check of items||[]){const d=node(parent,'details');node(d,'summary',check.prompt);node(d,'p',check.answer);d.ontoggle=()=>quizReportHeight()}
  }
  examples(out,lesson.examples);
  checks(out,lesson.checks);
  for(const e of lesson.extensions||[]){
   const detail=node(out,'details');node(detail,'summary',e.title||'Approfondissement');
   if(e.rule)node(detail,'p',e.rule);if(e.typicalError)node(detail,'p','À éviter : '+e.typicalError);
   examples(detail,e.examples);checks(detail,e.checks);
   detail.ontoggle=()=>quizReportHeight();
  }
  if(lesson.reminder&&lesson.kind!=='reminder')node(out,'p','À retenir : '+lesson.reminder);
  quizReportHeight();
 };
 const mastery=$('durable-mastery'),report=$('durable-mastery-output');
 mastery.hidden=parcoursState.completed===0;
 mastery.ontoggle=()=>{
  report.replaceChildren();if(!mastery.open||blocked())return;
  const m=api.mastery({history:parcoursState,exercises:DATA.exercises,metadataById:window.QPJBPrerequis.byId,nowMs:Date.now()});
  if(!m){node(report,'p','Historique détaillé insuffisant.');return}
  const rows=Object.values(m.concepts),list=node(report,'ul');
  node(list,'li',rows.filter(v=>v.evidence.exposureIds.length).length+' notions rencontrées');
  node(list,'li',rows.filter(v=>v.evidence.status==='first_autonomous').length+' notions avec première réussite autonome observée');
  node(list,'li',rows.filter(v=>v.evidence.status==='multi_family_multi_session').length+' notions réussies sans aide sur plusieurs familles et séances');
  node(list,'li',rows.filter(v=>v.fragile).length+' notions avec fragilité observée');
  node(list,'li',rows.filter(v=>v.reviewDue===true).length+' notions dont le rappel est suggéré');
  node(list,'li',m.pairs.filter(p=>p.kind==='transfer'&&p.status==='observed_candidate').length+' paires avec un indice de transfert observé');
  if(m.quality.unknownTimeEvents||m.quality.clockRollback||m.quality.missingDetailedSessions)node(report,'p','Certaines dates ou anciennes séances ne sont pas exploitables : elles ne sont pas reconstituées.');
  node(report,'p','Ces indices sont descriptifs ; ils ne changent ni tes scores ni ton niveau.');
  quizReportHeight();
 };
 $('durable-lessons').ontoggle=()=>quizReportHeight();
 fill();host.hidden=false;
 window.QPJBCoherenceStudyUI?.mount({host:$('coherence-study'),getState:()=>parcoursState,exercises:DATA.exercises,
  getOptions:coherenceOptions,engine:QPJBParcours,planner:window.QPJBCoherenceM5,lessons:api,blocked,reportHeight:quizReportHeight});
}
function foundationRecallActive(){
 const a=parcoursState.active;
 return a?.mode==='consolidation'&&a.ids?.length>=4&&a.ids.length<=6&&a.targets?.length===a.ids.length&&a.targets.every(t=>t==='foundation:recall');
}
const foundationOptions=()=>({foundationRecall:false});
function parcoursHomeStatus(){return fixedHome();

 const summary=QPJBParcours.summary(parcoursState,DATA.exercises);
 const button=$('parcours-start'),status=$('parcours-status');
 if(!button||!status)return;
 const pending=revisionApi.reviewDue(guidedState),active=activeGuided(),finished=parcoursState.completed>=65&&!active&&!pending;
 button.disabled=!!loadError||finished;
 button.textContent=loadError?'Sauvegarde illisible — exporte avant toute réinitialisation':finished?'Parcours terminé':catchingUp()?'Reprendre mon rattrapage →':reviewing()?'Reprendre ma révision →':active?(foundationRecallActive()?'Reprendre mes rappels →':parcoursState.active?.mode==='consolidation'?'Reprendre ma consolidation →':'Reprendre ma séance →'):pending?'Séance '+revisionApi.position(guidedState)+' — Révision →':summary.completed?'Séance '+revisionApi.position(guidedState)+' du parcours →':'Commencer mon parcours →';
 const resumeHelp=$('parcours-resume-help');if(resumeHelp)resumeHelp.hidden=!active;
 const proposal=QPJBParcours.consolidationPlan(parcoursState,DATA.exercises,10,foundationOptions());
 const focusBox=$('parcours-consolidation-wrap');
 if(focusBox){
   focusBox.hidden=!proposal.available||pending||reviewing()||catchingUp()||finished||!!loadError;
   if(proposal.available){
     const recall=proposal.reason==='foundation-recall';
     $('parcours-consolidation').textContent=recall?'Réviser mes fondamentaux →':'Consolider mes difficultés →';
     $('parcours-consolidation-note').textContent=recall?
       proposal.items.length+' rappels facultatifs de notions déjà travaillées. Hors score, sans changement du prochain tirage.':
       proposal.items.length+' situations ciblées : '+proposal.focus.map(x=>x.label).join(' · ')+'. Entraînement facultatif : le niveau est évalué dans les séances normales.';
   }
 }
 const catchup=revisionApi.catchupPlan(guidedState);
 const catchupBox=$('parcours-catchup-wrap');
 catchupBox.hidden=!!loadError||!!active||!catchup.ready||(!catchup.complete&&!catchup.pending);
 if(!catchupBox.hidden){
   $('parcours-catchup').disabled=!catchup.items.length;
   $('parcours-catchup-note').textContent=catchup.pending+' cartes déjà travaillées restent à réussir sans aide. '+(catchup.items.length?'Prochain lot facultatif : '+catchup.items.length+' exercices. ':'Aucun exercice admissible à proposer. ')+(catchup.blocked?catchup.blocked+' cartes non admissibles. ':'')+' Hors parcours et hors évaluation du niveau.';
 }
 const lastReport=$('parcours-consolidation-report');
 if(lastReport){
   lastReport.hidden=!parcoursState.lastConsolidation;
   if(parcoursState.lastConsolidation)
     lastReport.innerHTML=consolidationReportHTML(parcoursState.lastConsolidation);
 }
 const intro=QPJBParcours.ROADMAP.filter(([theme,at])=>at===summary.completed)
   .map(([theme])=>DATA.themes.find(t=>t.id===theme)?.name.replace(/^\d+\s*·\s*/,'')).filter(Boolean);
 const next=intro.length?'Nouveauté : '+intro.join(' et ')+'.':'Consolider les notions déjà découvertes.';
 const weak=QPJBParcours.weaknesses(parcoursState,2).map(x=>x.label);
 const review=weak.length?' À renforcer : '+weak.join(' ; ')+'.':'';
 const axes=QPJBParcours.axisWeaknesses(parcoursState,1).map(x=>x.label);
 const transverse=axes.length?' Compétence à consolider : '+axes.join(' ; ')+'.':'';
 status.textContent='V37 · '+summary.completed+'/65 apprentissages · '+guidedState.reviews.length+'/13 révisions réalisées'+(guidedState.deferredReviews.length?' · '+guidedState.deferredReviews.length+' révision(s) écartée(s) : historique incomplet ou corrigé':'')+' · '+summary.seen+' QCM vus. '+(active?'Une séance est en cours.':pending?'Révision des cinq derniers apprentissages.':next)+review+transverse+(loadError?' Erreur de sauvegarde : '+loadError:'');
 parcoursDashboard();
 parcoursRecommendations();
 renderDurableStudy();
}
function startParcours(mode){return fixedStart(mode==='catchup'?'remedy':'main');

 const resuming=Boolean(activeGuided());
 if(loadError){parcoursHomeStatus();return;}
 sessionType='parcours';
 try{deck=mode==='catchup'&&!activeGuided()?revisionApi.startCatchup(guidedState):mode==='consolidation'&&!catchingUp()&&!reviewing()&&!revisionApi.reviewDue(guidedState)&&!parcoursState.active
   ?QPJBParcours.startConsolidation(parcoursState,DATA.exercises,foundationOptions())
   :revisionApi.start(guidedState);}catch(e){$('parcours-status').textContent='Impossible de démarrer : '+String(e.message||e);return;}
 if(!deck.length){parcoursHomeStatus();return}
 const a=activeGuided();
 position=a.index||0;sessionResults={};sessionStages={};sessionChoices={};bidKeyboardOpen=false;
 for(const [index,value] of Object.entries(a.answers)){
   sessionResults[index]={...value};sessionStages[index]={choicesShown:!!value.assisted,freeWrong:!!value.hadFreeError,firstGuess:value.firstGuess||null,draft:'',error:''};
 }
 answered=!!sessionResults[position];selection=sessionResults[position]?.choice||null;
 saveParcours();enterSession();render();focusQuizQuestion();
 if(resuming)announceQuizChange('Séance reprise. Question '+(position+1)+' sur '+deck.length+'.');
}
let bidKeyboardOpen=false,bidKeyboardPreferred=false;
const escapeHTML=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const mix=arr=>{let a=arr.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};

/* Ordre de cherté identique à Training, avec les mêmes places pour Passe/Contre/Surcontre. */
function sortedBridgeChoices(values){
 const extra={PASSE:0,PASS:0,CONTRE:1,X:1,SURCONTRE:2,XX:2};
 const suits={'♣':0,T:0,'♦':1,K:1,'♥':2,C:2,'♠':3,P:3,SA:4,NT:4};
 const score=value=>{
  const raw=String(value).trim().replace(/[\uFE0E\uFE0F\s]/g,'').toUpperCase();
  if(Object.prototype.hasOwnProperty.call(extra,raw))return extra[raw];
  const match=raw.match(/^([1-7])(♣|♦|♥|♠|SA|NT|T|K|C|P)$/);
  return match?10+(Number(match[1])-1)*5+suits[match[2]]:null;
 };
 const entries=values.slice();
 if(entries.some(value=>score(value)===null))return entries;
 return entries.sort((a,b)=>score(a)-score(b));
}

const bidSuitClass=s=>({"♠":'bid-spade',"♥":'bid-heart',"♦":'bid-diamond',"♣":'bid-club'}[s]||'');
function richText(text){return escapeHTML(text).replace(/[♠♥♦♣]/g,m=>`<span class="bid-suit ${bidSuitClass(m)}">${m}</span>`)}
function spadeText(text){return escapeHTML(text).replace(/♠/g,'<span class="bid-suit bid-spade">♠</span>')}
function richBid(text){return `<span class="choice-label">${richText(text)}</span>`}
function normalizeBid(input){
 const raw=String(input||'').trim();if(!raw)return null;
 const value=raw.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/œ/gi,'oe').toUpperCase().replace(/[\s.'’_\-]/g,'');
 if(['P','PAS','PASSE'].includes(value))return 'Passe';
 if(['X','CONTRE','CTRE'].includes(value))return 'Contre';
 if(['XX','SURCONTRE'].includes(value))return 'Surcontre';
 const m=value.match(/^([1-7])(.+)$/);if(!m)return null;
 const aliases={'♣':'♣',T:'♣',TREFLE:'♣',TREFLES:'♣','♦':'♦',K:'♦',CARREAU:'♦',CARREAUX:'♦','♥':'♥',C:'♥',COEUR:'♥',COEURS:'♥','♠':'♠',P:'♠',PIQUE:'♠',PIQUES:'♠',SA:'SA',SANSATOUT:'SA',SANSATOUTS:'SA'};
 const suit=aliases[m[2]];return suit?m[1]+suit:null;
}

function bidKeypadHTML(){
 const row=(values,kind)=>`<div class='bid-key-row bid-key-${kind}'>${values.map(v=>`<button type='button' data-bid-key='${v}' aria-label='${v==="⌫"?"Effacer":v}'>${v}</button>`).join('')}</div>`;
 return `<div class='quiz-bid-actions'><button type='button' id='bid-key-toggle' class='bid-key-toggle' aria-controls='bid-keypad' aria-expanded='false'><span class="bid-suit bid-spade">♠</span> Clavier bridge</button><button type='button' id='show-choices' class='free-reveal'>Voir les 4 propositions</button></div>
 <div id='bid-keypad' class='bid-keypad' hidden aria-label='Clavier de bridge'>
 ${row(['1','2','3','4','5','6','7','⌫'],'levels')}
 ${row(['♣','♦','♥','♠','SA'],'suits')}
 ${row(['Passe','Contre','Surcontre'],'calls')}

 </div>`;
}
function updateBidEntryDisplay(){
 const field=$('free-answer'),output=$('bid-entry-display');if(!field||!output)return;
 const raw=field.value,parsed=normalizeBid(raw),display=parsed||raw;
 const m=String(display).match(/^([1-7])(♣|♦|♥|♠|SA)?$/);
 output.innerHTML=m
  ?'<span class="bid-entry-level">'+escapeHTML(m[1])+'</span>'+(m[2]?'<span class="bid-entry-suit" data-suit="'+escapeHTML(m[2])+'">'+escapeHTML(m[2])+'</span>':'')
  :'<span class="bid-entry-call">'+escapeHTML(display)+'</span>';
 field.classList.toggle('has-bid-display',Boolean(raw));
}
let bidKeyboardMotionToken=0, bidKeyboardScrollOrigin=null;
/* Le repli se termine avant toute reconstruction du corrigé (WebKit compris). */
function setBidKeyboardOpen(open,afterClose){
 const token=++bidKeyboardMotionToken;
 bidKeyboardOpen=Boolean(open);
 const keypad=$('bid-keypad'),toggle=$('bid-key-toggle'),input=$('free-answer');
 if(!keypad){if(!open&&afterClose)afterClose();return}
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 toggle?.setAttribute('aria-expanded',String(bidKeyboardOpen));
 input?.setAttribute('aria-expanded',String(bidKeyboardOpen));
 if(!open&&keypad.hidden){if(afterClose)afterClose();return}
 const current=keypad.hidden?0:keypad.getBoundingClientRect().height;
 // The keypad itself animates the document extent. Never leave a minimum-height spacer behind.
 const shell=$('body');if(shell)shell.style.minHeight='';
 if(!open&&keypad.contains(document.activeElement))toggle?.focus({preventScroll:true});
 keypad.hidden=false;
 keypad.style.setProperty('--bid-keypad-open-height',Math.ceil(open?keypad.scrollHeight+22:current)+'px');
 void keypad.offsetHeight;
 keypad.classList.toggle('is-open',Boolean(open));
 const start=performance.now();
 const tick=now=>{
   if(token!==bidKeyboardMotionToken||!keypad.isConnected)return;
   quizReportHeight();
   if(open){
     let page=window,offset=0;
     try{if(quizParentScroll){page=window.parent;offset=window.frameElement.getBoundingClientRect().top}}catch(_){}
     const nav=$('next')?.closest('.nextrow')||keypad;
     const delta=nav.getBoundingClientRect().bottom+offset-(page.visualViewport?.height||page.innerHeight)+16;
     if(delta>2)page.scrollBy({top:reduced?delta:Math.min(delta,12),behavior:'instant'});
   }
   if(!reduced&&now-start<360){requestAnimationFrame(tick);return}
   if(!open){keypad.hidden=true;bidKeyboardScrollOrigin=null;if(afterClose)afterClose()}
   quizReportHeight();
 };
 requestAnimationFrame(tick);
}
function pressBidKey(key){
 const stage=stageAt(position),field=$('free-answer'),help=$('bid-key-help');
 if(!field)return;
 if(key==='⌫')stage.draft=/^[1-7][♣♦♥♠]$|^[1-7]SA$/.test(stage.draft)?stage.draft[0]:'';
 else if(/^[1-7]$/.test(key))stage.draft=key;
 else if(['♣','♦','♥','♠','SA'].includes(key)){
   const level=String(stage.draft).match(/^([1-7])/);
   if(!level){const keys=$('bid-keypad')?.querySelectorAll('[data-bid-key]');keys?.forEach(btn=>{if(/^[1-7]$/.test(btn.dataset.bidKey)){btn.classList.add('bid-key-invalid');setTimeout(()=>btn.classList.remove('bid-key-invalid'),350)}});return}
   stage.draft=level[1]+key;
 }else if(['Passe','Contre','Surcontre'].includes(key))stage.draft=key;
 else return;
 stage.error='';
 field.value=stage.draft;
 updateBidEntryDisplay();
 field.setAttribute('aria-invalid','false');
 field.removeAttribute('aria-describedby');
 $('bid-free-error')?.remove();
 if(help)help.textContent=normalizeBid(stage.draft)?'Enchère prête : appuie sur Valider.':'Choisis maintenant une couleur ou SA.';
}

function stageAt(index){return sessionStages[index]||(sessionStages[index]={choicesShown:false,freeWrong:false,firstGuess:null,draft:'',error:''})}
function announceQuizChange(message){const status=$('qpjb-quiz-announcement');if(status)status.textContent=message}
function setQuizSkipTarget(target,label){const link=document.querySelector('.qpjb-quiz-skip');if(link){link.setAttribute('href','#'+target);link.textContent=label}}
function focusQuizQuestion(){const el=$('question-heading');if(el){setQuizSkipTarget('question-heading','Aller directement à la question');const field=$('free-answer');(field&&!field.readOnly&&!window.matchMedia('(pointer:coarse)').matches?field:el).focus({preventScroll:true})}else {setQuizSkipTarget('back-home','Retour aux paramètres de séance');$('back-home')?.focus({preventScroll:true})}}
function renderChoicesWithFocus(){render();announceQuizChange('Quatre propositions disponibles.');$('answers')?.querySelector('button')?.focus({preventScroll:true})}

/* Montrer le corrigé vers le bas sans replacer l'exercice en haut. */
function quizFollowTarget(target, duration=320){
 const token=++bidKeyboardMotionToken;
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const start=performance.now();
 const tick=now=>{
   if(token!==bidKeyboardMotionToken||!target?.isConnected)return;
   quizReportHeight();
   let page=window,offset=0;
   try{if(quizParentScroll){page=window.parent;offset=window.frameElement.getBoundingClientRect().top}}catch(_){}
   const viewport=page===window&&window.visualViewport?window.visualViewport.height:page.innerHeight;
   const delta=target.getBoundingClientRect().bottom+offset-viewport+16;
   if(delta>2)page.scrollBy({top:reduced?delta:Math.min(delta,12),behavior:'instant'});
   if(!reduced&&now-start<duration+160)requestAnimationFrame(tick);
 };
 requestAnimationFrame(tick);
}
function revealQuizFeedback(){
 const feedback=$('answer-feedback'),next=$('next');
 if(!feedback||!next)return;
 feedback.focus({preventScroll:true});
 quizFollowTarget(next,420);
}

function finalizeAnswer(x,choice,mode){
 if(sessionType==='fixed')return fixedAction(()=>finalizeAnswerNow(x,choice,mode));
 return finalizeAnswerNow(x,choice,mode);
}
function finalizeAnswerNow(x,choice,mode){
 if(answered||x.id!==deck[position]?.id)return;
 const stage=stageAt(position),result=choice===x.answer?'correct':'wrong',assisted=mode==='qcm';
 if(recordAttempt(x,result,choice,{mode,assisted,firstGuess:stage.firstGuess,hadFreeError:stage.freeWrong})===false)return;
 selection=choice;answered=true;
 sessionResults[position]={result,choice,mode,assisted,firstGuess:stage.firstGuess,hadFreeError:stage.freeWrong};
 const finish=()=>{render();announceQuizChange('Réponse enregistrée. Le corrigé est disponible.');revealQuizFeedback()};
 quizReplaceContent(finish,()=>$('next'));
}
function submitFreeAnswer(x){
 if(sessionType==='fixed')return fixedAction(()=>submitFreeAnswerNow(x));
 return submitFreeAnswerNow(x);
}
function submitFreeAnswerNow(x){
 if(answered||x.id!==deck[position]?.id||stageAt(position).choicesShown)return;
 const stage=stageAt(position),bid=normalizeBid(stage.draft);
 if(!bid){stage.error='Enchère non reconnue. Écris un palier et une couleur (P, C, K, T ou SA), ou Passe, Contre, Surcontre.';render();$('free-answer')?.focus({preventScroll:true});return}
 stage.error='';
 if(bid===x.answer){finalizeAnswerNow(x,bid,'libre');return}
 stage.firstGuess=bid;stage.freeWrong=true;stage.choicesShown=true;
 if(sessionType==='fixed'){if(!fixedEngine.setDraft(fixedState,bid)||!fixedSave())return}
 transitionToChoices();
}
function quizReplaceContent(renderContent,target){
 const body=$('body'),reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 body.style.minHeight='';
 const before=body.getBoundingClientRect().height;
 ++bidKeyboardMotionToken;bidKeyboardOpen=false;bidKeyboardScrollOrigin=null;
 body.getAnimations?.().forEach(a=>a.cancel());
 renderContent();
 const after=body.getBoundingClientRect().height;
 if(!reduced&&body.animate&&Math.abs(before-after)>1){
   body.animate([{minHeight:before+'px'},{minHeight:after+'px'}],{duration:280,easing:'ease-in-out'});
 }
 quizReportHeight();
 const node=target?.();if(node)quizFollowTarget(node,420);
}
function transitionToChoices(){
 quizReplaceContent(renderChoicesWithFocus,()=>$('answers'));
}
function showChoices(){
 if(sessionType==='fixed')return fixedAction(showChoicesNow);
 return showChoicesNow();
}
function showChoicesNow(){if(answered)return;const stage=stageAt(position);stage.choicesShown=true;stage.error='';
 if(sessionType==='fixed'){try{localStorage.setItem(fixedRevealKey(),'1')}catch(_){}}
 transitionToChoices();
}
function auctionSpeaker(call){
  const label=String(call).split(':',1)[0].trim().toLowerCase();
  if(label==='vous'||label==='réponse')return [0];
  if(label==='partenaire')return [2];
  if(label==='adversaire')return [1,3];
  return [0];
}
function auctionValue(call){
  const raw=String(call),i=raw.indexOf(':');
  const value=(i>=0?raw.slice(i+1):raw).trim();
  return value.replace(/\s*\([^)]*\)\s*$/,'');
}
function auctionPositions(auction){
  // Choose the chronologically closest candidate seats for sparse annotations.
  // Final next turn belongs to Sud (the learner).
  let candidates=[{idx:0,at:[],miss:0}];
  for(const call of auction){
    const nxt=[];
    for(const state of candidates)for(const seat of auctionSpeaker(call)){
      let absolute,gap;
      if(state.at.length===0){absolute=seat;gap=0;}
      else{
        const previous=state.at[state.at.length-1],mod=previous%4;
        const jump=(seat-mod+4)%4||4;
        absolute=previous+jump;gap=jump-1;
      }
      nxt.push({idx:state.idx+1,at:[...state.at,absolute],miss:state.miss+gap});
    }
    candidates=nxt;
  }
  if(!auction.length)return {positions:[],turn:0};
  const ranked=candidates.map(state=>{
    const last=state.at[state.at.length-1];
    const untilSouth=(4-last%4)%4||4;
    const turn=last+untilSouth;
    return {...state,turn,cost:state.miss+untilSouth-1};
  }).sort((a,b)=>a.cost-b.cost||a.turn-b.turn||a.at[0]-b.at[0]);
  return {positions:ranked[0].at,turn:ranked[0].turn};
}
function auctionHTML(auction){
  const {positions,turn}=auctionPositions(auction);
  const cells=Array.from({length:turn+4},()=>({text:'—',empty:true}));
  auction.forEach((call,i)=>{cells[positions[i]]={text:auctionValue(call),raw:String(call),empty:false}});
  cells[turn]={text:'?',ask:true};
  const rows=[];
  for(let offset=0;offset<=turn;offset+=4){
    const tds=[];
    for(let seat=0;seat<4;seat++){
      const cell=cells[offset+seat];
      if(cell.ask)tds.push('<td class="ask pulse" aria-label="Au tour de Sud" title="À Sud de parler"><span class="turn-question">?</span></td>');
      else if(cell.empty)tds.push('<td class="auction-empty">—</td>');
      else tds.push(`<td title="${escapeHTML(cell.raw)}">${richBid(cell.text)}</td>`);
    }
    rows.push(`<tr>${tds.join('')}</tr>`);
  }
  return `<div class="auction-wrap"><div class="auction-label">Séquence d’enchères</div><table class="auc" aria-label="Séquence des enchères par joueur"><thead><tr><th scope="col">Sud</th><th scope="col">Ouest</th><th scope="col">Nord</th><th scope="col">Est</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
}
function makeOptions(){const t=$('topic');t.innerHTML='<option value="all">Tout le programme — toutes rubriques</option>'+DATA.themes.map(x=>`<option value="${x.id}">${escapeHTML(x.name)}</option>`).join('')}
function themePool(){return DATA.exercises.filter(x=>!window.QPJBEditorialS1.isVariant(x.id)&&($('topic').value==='all'||x.theme===$('topic').value))}
function difficultyPool(){const choice=$('difficulty').value;return themePool().filter(x=>!['1','2','3','4','5'].includes(choice)||x.difficulty===Number(choice))}
function updateLevelCounts(){
 const a=themePool(),choice=$('difficulty').value;
 const counts=[1,2,3,4,5].map(n=>a.filter(x=>x.difficulty===n).length);
 $('levels-available').innerHTML=counts.map((c,i)=>`<span class="level-count ${choice===String(i+1)?'active':''}">Niv. ${i+1} · ${c}</span>`).join('');
 $('new').textContent=choice==='progressive'?'Nouvelle séance progressive →':'Nouvelle séance aléatoire →';
}
function shuffledPriority(arr){
 const groups=new Map();
 for(const x of arr){const key=x.caseFamily||x.id.replace(/-\d+$/, '');if(!groups.has(key))groups.set(key,[]);groups.get(key).push(x)}
 const variants=[...groups.values()].map(g=>[...mix(g.filter(x=>!saved[x.id]?.ok)),...mix(g.filter(x=>!!saved[x.id]?.ok))]);
 const unseen=mix(variants.filter(g=>g.some(x=>!saved[x.id]?.ok)));
 const mastered=mix(variants.filter(g=>g.every(x=>!!saved[x.id]?.ok)));
 const ordered=[...unseen,...mastered],out=[];
 while(ordered.some(g=>g.length)){for(const g of ordered)if(g.length)out.push(g.shift())}
 return out;
}
function enterSession(){
 bidKeyboardPreferred=false;
 hideDurableStudy();
 quizSettingsScroll=quizScrollY();
 document.body.classList.add('session-mode');
 document.body.classList.toggle('parcours-session',['parcours','fixed'].includes(sessionType));
 quizReportView();
 quizScrollTo(0);
 quizReportHeight();
}
function exitSession(){
 setQuizSkipTarget('parcours-start','Aller directement à la préparation');
 document.body.classList.remove('session-mode');
 document.body.classList.remove('parcours-session');
 parcoursHomeStatus();
 quizReportView();
 quizReportHeight();
 // Restaurer la position de la liste de réglages après le redimensionnement de l'iframe.
 setTimeout(()=>{quizScrollTo(quizSettingsScroll);(['parcours','fixed'].includes(sessionType)?$('parcours-start'):$('new'))?.focus({preventScroll:true})},80);
}
function renderHomePlaceholder(){
 parcoursHomeStatus();
 $('step').textContent='Préparer une séance';
 $('theme-name').textContent='';
 $('level-name').textContent='';
 $('body').innerHTML=`<div class="home-placeholder"><h2>Paramétrer puis lancer une séance</h2><p class="subhead">Choisissez une rubrique, un niveau et la taille de la séance. Le bouton <strong>Nouvelle séance aléatoire</strong> ouvre ensuite directement la question 1.</p><ul><li>Les séquences privilégient d’abord des situations différentes.</li><li>Le mode intelligent adapte le niveau aux résultats ; les erreurs restent à retravailler.</li><li>Les résultats sont conservés dans ce navigateur.</li></ul></div>`;
}
function getRecord(x){
  const raw=saved[x.id];
  if(!raw||typeof raw!=='object')return null;
  const lastResult=['correct','wrong','skipped'].includes(raw.lastResult)?raw.lastResult:
    (raw.ok?'correct':raw.seen?'wrong':null);
  return {...raw,lastResult};
}
function recordAttempt(x,result,choice,meta={}){
 if(sessionType==='fixed')return fixedRecord(x,result,choice,meta);
  if(!['correct','wrong','skipped'].includes(result))throw Error('Résultat invalide');
  if(sessionType==='parcours'&&activeGuided()){
    if(!revisionApi.record(guidedState,x,result,position,choice,Boolean(meta.assisted),meta.hadFreeError,meta.firstGuess))throw Error('Réponse incohérente ou déjà enregistrée');
    saveParcours();
    if(catchingUp()||foundationRecallActive()||reviewing())return;
  }
  const prev=getRecord(x)||{};
  const at=new Date().toISOString();
  const history=Array.isArray(prev.history)?prev.history.slice(-11):[];
  const assisted=Boolean(meta.assisted);
  history.push({at,result,choice:choice||null,mode:meta.mode||'qcm',assisted,firstGuess:meta.firstGuess||null,hadFreeError:Boolean(meta.hadFreeError)});
  // Les anciennes sauvegardes possèdent seen/ok ; les nouvelles des compteurs explicites.
  // Conserver les zéros explicites (notamment lorsqu'un exercice a seulement été passé).
  const priorCount=(key,legacy)=>Number.isFinite(prev[key])?prev[key]:legacy;
  const attempts=priorCount('attempts',Number(Boolean(prev.seen)))+(result==='skipped'?0:1);
  const correct=priorCount('correct',Number(Boolean(prev.ok)))+(result==='correct'?1:0);
  const wrong=priorCount('wrong',Number(Boolean(prev.seen&&!prev.ok&&prev.lastResult!=='skipped')))+(result==='wrong'?1:0);
  const skipped=priorCount('skipped',0)+(result==='skipped'?1:0);
  saved[x.id]={...prev,seen:true,ok:result==='correct'&&!assisted,lastResult:result,assisted,
    attempts,correct,wrong,skipped,streak:result==='correct'&&!assisted?(Number(prev.streak)||0)+1:0,
    independentCorrect:(Number(prev.independentCorrect)||0)+(result==='correct'&&!assisted?1:0),
    assistedCorrect:(Number(prev.assistedCorrect)||0)+(result==='correct'&&assisted?1:0),
    first:prev.first||at,last:at,history,...(x.id===QPJBRevisionsV17.MICHAELS_REVISION.id?{pedagogicalRevision:QPJBRevisionsV17.MICHAELS_REVISION.version}:{})};
  try{testStorage.setItem(saveKey,JSON.stringify(saved))}catch(e){}

}
function adaptiveLevel(){
  let level=1;
  for(let i=1;i<5;i++){
    const attempts=DATA.exercises.filter(x=>x.difficulty===i).map(getRecord).filter(v=>v&&v.lastResult&&v.lastResult!=='skipped');
    if(attempts.length<8)break;
    const accuracy=attempts.filter(v=>v.lastResult==='correct'&&!v.assisted).length/attempts.length;
    if(accuracy<0.75)break;
    level=i+1;
  }
  return level;
}
function diverseTake(arr,n){
  const take=n?Math.min(n,arr.length):arr.length;
  const chosen=[],used=new Set(),reserve=[];
  for(const x of arr){
    const key=x.caseFamily||x.id.replace(/-\d+$/,'');
    if(!used.has(key)&&chosen.length<take){chosen.push(x);used.add(key)}
    else reserve.push(x);
  }
  return chosen.concat(reserve.slice(0,take-chosen.length));
}
// Écarter les variantes proches sans retirer de question ni changer la sélection.
function spaceCloseFamilies(items,minGap=3){
 const remaining=items.slice(),out=[];
 const family=x=>x.caseFamily||x.id.replace(/-\d+$/,'');
 while(remaining.length){
  const recent=new Set(out.slice(-minGap).map(family));
  const index=remaining.findIndex(x=>!recent.has(family(x)));
  out.push(remaining.splice(index<0?0:index,1)[0]);
 }
 return out;
}
function earlyContrast(session,deck,exercises,metadataById){
 if(![3,5].includes(session)||!Array.isArray(deck)||deck.length!==10||new Set(deck.map(q=>q.id)).size!==10||!metadataById)return null;
 const byId=new Map(exercises.map(q=>[q.id,q])),concept=q=>metadataById[q.id]?.concept;
 const bid=q=>String(q.answer||'').replace(/[\s\uFE0E\uFE0F]/g,'');
 const major=q=>{const lead=String(q.auction?.[0]||'').match(/^Partenaire\s*:\s*1([♥♠])$/)?.[1];return concept(q)==='majeur.soutien'&&q.auction.length===1&&lead&&q.shape?.[lead==='♠'?0:1]===3?lead:null};
 const role=q=>{
  if(concept(q)!=='red.base'||q.auction?.length!==2)return null;
  const first=String(q.auction[0]).match(/^Vous\s*:\s*1([♠♥♦♣])$/)?.[1],second=String(q.auction[1]).match(/^Partenaire\s*:\s*1([♠♥♦♣]|SA)$/)?.[1];
  if(!first||!second)return null;
  if(bid(q)==='1SA'&&second!=='SA'&&q.h>=12&&q.h<=14)return 'regular';
  if(bid(q)==='2'+first&&q.shape?.['♠♥♦♣'.indexOf(first)]>=6)return 'repeat';
  if(second!=='SA'&&second!==first&&bid(q)==='2'+second&&q.shape?.['♠♥♦♣'.indexOf(second)]>=4)return 'support';
  return null;
 };
 let id=null,why=null,valid=null;
 if(session===3){
  const source=deck.find(q=>major(q)&&bid(q)==='2'+major(q));
  if(!source||deck.some(q=>major(q)&&bid(q)==='Passe'))return null;
  const suit=major(source);id=suit==='♥'?'SEF-PN26-M1-021':'SEF-030-1';
  why='Un fit 5–3 ne suffit pas toujours pour soutenir.';
  valid=q=>major(q)===suit&&bid(q)==='Passe';
 }else{
  const covered=new Set(deck.map(role).filter(Boolean));
  if(covered.size!==2)return null;
  const missing=['regular','repeat','support'].find(r=>!covered.has(r));
  id={regular:'SEF-V49-037',repeat:'SEF-N122-1',support:'SEF-V49-021'}[missing];
  why={regular:'Une main régulière minimale se distingue d’un soutien ou d’une répétition.',repeat:'Une longue sixième peut justifier une répétition économique.',support:'Quatre cartes dans la couleur répondue permettent de reconnaître un fit.'}[missing];
  valid=q=>role(q)===missing;
 }
 const example=byId.get(id);
 if(!example||deck.some(q=>q.id===id)||!valid(example)||example.difficulty>2||!metadataById[id]||metadataById[id].minSession>session-1)return null;
 return {id,why,example};
}
function finishSession(){
 if(sessionType==='fixed')return fixedFinish();
 setQuizSkipTarget('session-summary-title','Aller directement au bilan');
 if(sessionType==='parcours'){
   const recall=foundationRecallActive(),wasReview=reviewing(),wasCatchup=catchingUp(),focused=wasCatchup||wasReview||parcoursState.active?.mode==='consolidation';
   const advanced=revisionApi.finish(guidedState);parcoursState=guidedState.course;
   if(!advanced){alert('Séance incomplète ou réponse incohérente. Aucune séance validée.');return;}
   saveParcours();
   const outcomes=Object.values(sessionResults);
   const independent=outcomes.filter(r=>r.result==='correct'&&!r.assisted).length;
   const helped=outcomes.filter(r=>r.result==='correct'&&r.assisted).length;
   const incorrect=outcomes.filter(r=>r.result==='wrong'||r.result==='skipped').length;
   const pace=QPJBParcours.difficultyPace(parcoursState);
   const paceLabel=pace.requested===0?'normal':(pace.requested>0?'+'+pace.requested:String(pace.requested))+' / 4';
   const paceNotice=pace.independent>=10?
     'Une hausse peut avancer certaines nouvelles notions si leurs prérequis sont démontrés.':
     pace.independent>=8?'Une hausse reste modérée : certaines notions demandent encore de la pratique.':
     'Une hausse est enregistrée, mais l’accélération des nouvelles notions est suspendue tant que les bases demandent de la pratique.';
   $('body').innerHTML='<section class="session-summary" aria-labelledby="session-summary-title"><h2 id="session-summary-title" tabindex="-1">'+(wasCatchup?'Rattrapage terminé !':wasReview?'Révision terminée !':recall?'Rappels terminés !':focused?'Consolidation terminée !':'Séance du parcours terminée !')+'</h2><p class="subhead">'+outcomes.length+(wasCatchup?' exercices de rattrapage. Seules les réussites sans aide ni première erreur soldent une carte. Ton parcours et ton niveau restent inchangés.':recall?' rappels effectués. Ces réponses sont conservées séparément, sans modifier ton niveau ni ton prochain tirage.':' situations travaillées. Les notions difficiles reviendront en révision.')+'</p><dl class="session-summary-stats"><div><dt>Réussies sans aide</dt><dd>'+independent+'</dd></div><div><dt>Avec propositions</dt><dd>'+helped+'</dd></div><div><dt>Erreurs ou questions passées</dt><dd>'+incorrect+'</dd></div></dl></section>'+
     (focused&&!recall&&!wasReview&&!wasCatchup?'<div class="parcours-report">'+consolidationReportHTML(parcoursState.lastConsolidation,'Bilan ciblé')+'</div>':'')+
     (focused?'<div class="nextrow"><button id="done-home">← Accueil</button><button id="repeat" class="primary">'+(wasCatchup?'Autres erreurs →':'Séance suivante →')+'</button></div>':
       '<fieldset class="difficulty-feedback"><legend>Comment as-tu trouvé cette séance ?</legend>'+
       '<p id="difficulty-feedback-info">Réglage actuel : '+escapeHTML(paceLabel)+'. Continuer conserve ce réglage ; les demandes successives se cumulent. '+escapeHTML(paceNotice)+' Les rappels nécessaires et les révisions prévues sont conservés.</p>'+
       '<div class="difficulty-feedback-actions">'+
       '<button type="button" data-difficulty-feedback="increase">Trop facile — Augmenter la difficulté</button>'+
       '<button type="button" data-difficulty-feedback="same" class="primary">Niveau adapté — Continuer</button>'+
       '<button type="button" data-difficulty-feedback="decrease">Trop difficile — Diminuer la difficulté</button>'+
       '</div></fieldset><div class="nextrow"><button id="done-home">← Accueil</button></div>');
   if(false&&advanced&&!focused){
     const cue=earlyContrast(parcoursState.completed,deck,DATA.exercises,window.QPJBPrerequis?.byId);
     if(cue&&QPJBParcours.eligibility(cue.example,parcoursState,DATA.exercises).eligible){
       const x=cue.example,hand=x.hand.map((cards,i)=>['♠','♥','♦','♣'][i]+' '+cards.join(' ')).join(' · ');
       const panel=document.createElement('section');panel.className='parcours-report';panel.setAttribute('aria-label','Contraste à retenir');panel.dataset.earlyContrast=x.id;
       panel.innerHTML='<h3>Contraste à retenir</h3><p>Exemple expliqué — hors score. '+escapeHTML(cue.why)+'</p><p>'+escapeHTML(x.auction.join(' — '))+'</p><p>'+escapeHTML(hand)+' · '+x.h+' H</p><p><strong>'+escapeHTML(x.answer)+'</strong> — '+escapeHTML(x.explain)+'</p>';
       $('body').querySelector('.session-summary').after(panel);
     }
   }
   if(focused){$('repeat').disabled=wasCatchup&&!revisionApi.catchupPlan(guidedState).items.length;$('repeat').onclick=()=>quizFadeNavigate(()=>startParcours(wasCatchup?'catchup':undefined));}
   else $('body').querySelectorAll('[data-difficulty-feedback]').forEach(button=>{
     button.onclick=()=>{
       if(!QPJBParcours.adjustDifficulty(parcoursState,button.dataset.difficultyFeedback))return;
       if(!saveParcours()){alert('Sauvegarde locale indisponible : la séance suivante ne sera pas démarrée.');return}
       quizFadeNavigate(startParcours);
     };
   });
   $('done-home').onclick=()=>quizFadeNavigate(()=>{exitSession();renderHomePlaceholder();stats()});
   parcoursHomeStatus();$('session-summary-title')?.focus({preventScroll:true});quizReportHeight();return;
 }
 const outcomes=Object.values(sessionResults);
 const autonomous=outcomes.filter(r=>r.result==='correct'&&!r.assisted).length;
 const helped=outcomes.filter(r=>r.result==='correct'&&r.assisted).length;
 const wrong=outcomes.filter(r=>r.result==='wrong').length;
 const skipped=outcomes.filter(r=>r.result==='skipped').length;
 const retry=wrong+skipped+helped>0?'<button type="button" class="primary" id="repeat-errors">Revoir sans aide</button>':'';
 $('body').innerHTML=`<section class="session-summary" aria-labelledby="session-summary-title"><h2 id="session-summary-title" tabindex="-1">Fin de la séance !</h2><p class="subhead">${outcomes.length} exercice(s) traités sur ${deck.length}.</p><dl class="session-summary-stats"><div><dt>Réussis sans propositions</dt><dd>${autonomous}</dd></div><div><dt>Réussis avec propositions</dt><dd>${helped}</dd></div><div><dt>Erreurs définitives</dt><dd>${wrong}</dd></div><div><dt>Questions passées</dt><dd>${skipped}</dd></div></dl></section><div class="nextrow"><button id="done-home">← Paramètres</button><button class="primary" id="repeat">Nouvelle séance</button></div>${retry}`;
 $('repeat').onclick=()=>quizFadeNavigate(start);
 $('done-home').onclick=()=>quizFadeNavigate(()=>{exitSession();renderHomePlaceholder();stats()});
 if(retry)$('repeat-errors').onclick=()=>quizFadeNavigate(()=>{$('selection-mode').value='review';start()});
 $('session-summary-title')?.focus({preventScroll:true});quizReportHeight();
}
function setPosition(newPosition){
 quizFadeNavigate(()=>{
   position=newPosition;bidKeyboardOpen=false;
   if(sessionType==='parcours'){if(catchingUp())guidedState.catchupActive.index=Math.max(0,Math.min(deck.length-1,newPosition));else if(reviewing())guidedState.reviewActive.index=Math.max(0,Math.min(deck.length-1,newPosition));else QPJBParcours.move(parcoursState,newPosition);saveParcours()}
   const result=sessionResults[position]||null;
   answered=!!result;
   selection=result?.choice||null;
   render();
   announceQuizChange('Question '+(position+1)+' sur '+deck.length+'.');
   quizScrollTo(0);focusQuizQuestion();
   if(bidKeyboardPreferred&&$('bid-keypad')?.classList.contains('is-open'))quizFollowTarget($('next')?.closest('.nextrow')||$('bid-keypad'),500);
 });
}
function skipCurrent(){
 if(sessionType==='fixed')return fixedAction(skipCurrentNow);
 return skipCurrentNow();
}
function skipCurrentNow(){
  if(answered||!deck[position])return;
  const x=deck[position];
  const stage=stageAt(position);
  if(recordAttempt(x,'skipped',null,{mode:'skip',firstGuess:stage.firstGuess,hadFreeError:stage.freeWrong})===false)return;
  sessionResults[position]={result:'skipped',choice:null,assisted:false,hadFreeError:stage.freeWrong};
  answered=true;
  if(position===deck.length-1){
    const finish=()=>quizFadeNavigate(()=>{finishSession();stats();quizScrollTo(0)});
    // Avec le mouvement réduit, le fondu est synchrone. Ne pas demander le
    // verrou de fin de séance tant que celui de la dernière réponse est détenu.
    if(sessionType==='fixed')setTimeout(finish,0);else finish();
  }else setPosition(position+1);
}
function start(){
  return; // Quiz libre désactivé dans cette préversion ; utiliser le quiz actuel.
  sessionType='libre';
  const chosen=$('difficulty').value;
  const objective=$('selection-mode').value;
  let arr=difficultyPool();
  if(objective==='new')arr=arr.filter(x=>!getRecord(x)?.seen);
  if(objective==='review')arr=arr.filter(x=>{const r=getRecord(x);return r?.seen&&(r.lastResult!=='correct'||r.assisted)});
  if(objective==='revision')arr=arr.filter(x=>{const r=getRecord(x);return r?.lastResult==='correct'&&!r.assisted});
  const n=Number($('mode').value);
  if(objective==='smart'&&chosen==='progressive'){
    const level=adaptiveLevel();
    const ordered=shuffledPriority(arr);
    // Priorité au niveau actuellement travaillé, aux erreurs et aux situations nouvelles.
    const priority=x=>{
      const r=getRecord(x);
      const need=r?.lastResult==='wrong'?0:r?.assisted?1:r?.lastResult==='skipped'?1:!r?.seen?2:3;
      return Math.abs(x.difficulty-level)*10+need;
    };
    ordered.sort((a,b)=>priority(a)-priority(b));
    deck=diverseTake(ordered,n);
  }else if(chosen==='progressive'){
    const pools=[1,2,3,4,5].map(level=>({level,items:shuffledPriority(arr.filter(x=>x.difficulty===level))}));
    if(!n){deck=pools.flatMap(p=>p.items)}
    else{
      const chosenByLevel=new Map(pools.map(p=>[p.level,[]]));
      const active=pools.filter(p=>p.items.length);
      let remaining=Math.min(n,arr.length);
      while(remaining>0&&active.some(p=>p.items.length)){
        for(const p of active){if(remaining<=0)break;if(p.items.length){chosenByLevel.get(p.level).push(p.items.shift());remaining--}}
      }
      deck=[1,2,3,4,5].flatMap(level=>chosenByLevel.get(level));
    }
  }else{
    deck=diverseTake(shuffledPriority(arr),n);
  }
  deck=spaceCloseFamilies(deck);
  position=0;answered=false;selection=null;sessionResults={};sessionChoices={};sessionStages={};bidKeyboardOpen=false;
  updateLevelCounts();enterSession();render();focusQuizQuestion();
}
function stats(){
  const outcomes=Object.values(sessionResults);
  const completed=outcomes.length;
  const good=outcomes.filter(r=>r.result==='correct').length;
  $('done').textContent=completed;
  $('right').textContent=good;
  $('total').textContent=deck.length;
  $('progresslabel').textContent=deck.length?('Exercice '+Math.min(position+1,deck.length)+' / '+deck.length+' · '+completed+' traités'):'Progression';
  $('progressbar').style.width=(deck.length?100*completed/deck.length:0)+'%';
  $('session-progress-label').textContent=deck.length?'Question '+Math.min(position+1,deck.length)+' / '+deck.length+' · '+completed+' réponse'+(completed===1?'':'s')+' enregistrée'+(completed===1?'':'s'):'Aucune séance en cours';
  $('session-progressbar').style.width=(deck.length?100*completed/deck.length:0)+'%';
}
function conventionNote(x){
  const notes=[];
  const context=pilotContext(x);
  const showContext=!!context;
  if(showContext)notes.push(context);
  const speakers={'vous':'Sud','partenaire':'Nord','adversaire':'Adversaire','réponse':'Sud'};
  for(const call of pilotAuction(x)){
    const m=String(call).match(/^\s*([^:]+)\s*:\s*(.*?)\s+\(([^)]*)\)\s*$/);
    if(!m)continue;
    const detail=m[3].trim();
    if(!detail)continue;
    if(showContext&&context.toLowerCase().includes(detail.toLowerCase()))continue;
    const seat=speakers[m[1].trim().toLowerCase()]||m[1].trim();
    notes.push(`${seat} : ${m[2].trim()} — ${detail}`);
  }
  const unique=[...new Set(notes)];
  if(!unique.length)return '';
  return '<div class="context-note" aria-label="Précisions utiles">'+unique.map(v=>'<p>'+richText(v)+'</p>').join('')+'</div>';
}
function supplement(q,type,result){
 if(type!=='parcours'||!['correct','wrong'].includes(result)||!["SEF-037-1","SEF-038-1","SEF-039-2","SEF-039-1","SEF-040-2","SEF-N082-2","SEF-N084-1","SEF-N085-1","SEF-N087-2","SEF-V44-015","SEF-V44-016","SEF-V49-017","SEF-C-003","V2-M2-018","V2-M2-030"].includes(q.id))return '';
 const s=String(q.explain||'');
 // All existing paired contrasts are preserved as-is.
 if(/2♦[^.!;]{0,35}Texas Cœur/i.test(s)&&/2♥[^.!;]{0,35}Texas Pique/i.test(s))return '';
 return "Sur 1SA, 2♦ est le Texas Cœur (rectification normale à 2♥) ; 2♥ est le Texas Pique (rectification normale à 2♠).";
}
function professeurFeedbackHTML(x,current){
 if(!current||!window.QPJBProfesseur||sessionType==='parcours'&&foundationRecallActive())return '';
 try{
   const args={exercise:x,answer:current,history:sessionType==='parcours'?parcoursState:null};
   const result=(sessionType==='parcours'?window.QPJBDurableIntegration?.feedback(args):null)||window.QPJBProfesseur.feedback(args);
   const lines=[];
   if(result.feedback||result.reminder)lines.push('<p class="feedback-explanation">'+spadeText(result.feedback||result.reminder)+'</p>');
   if(result.checkNext)lines.push('<p class="feedback-explanation"><strong>Pour progresser : </strong>'+spadeText(result.checkNext)+'</p>');
   if(!lines.length)return '';
   return '<div class="professeur-feedback" aria-label="Conseil personnalisé">'+lines.join('')+'</div>';
 }catch(error){console.warn('QPJB : remédiation indisponible',error);return ''}
}
function render(){
 const x=deck[position];stats();
 if(!x){
   $('body').innerHTML='<h2>Aucun exercice pour cette combinaison de rubrique, de niveau et de mode de révision.</h2><p class="subhead">Essaie une autre sélection ou la séance intelligente.</p>';
   $('theme-name').textContent='Sélection';$('level-name').textContent='';$('step').textContent='Aucun exercice';
   return;
 }
 const t=DATA.themes.find(t=>t.id===x.theme);
 $('theme-name').textContent=t?.name||'';
 $('step').textContent=(sessionType==='parcours'?(catchingUp()?'Rattrapage · ':reviewing()?'Révision · ':foundationRecallActive()?'Rappels · ':parcoursState.active?.mode==='consolidation'?'Consolidation · ':'Parcours · '):'Exercice ')+(position+1)+' / '+deck.length;
 if(sessionType==='parcours')$('parcours-session-banner').textContent=catchingUp()?'Rattrapage facultatif · '+deck.length+' exercices · hors niveau et calendrier':reviewing()?'Séance '+revisionApi.position(guidedState)+' — Révision des cinq derniers apprentissages':foundationRecallActive()?'Rappels des fondamentaux · '+deck.length+' situations · entraînement facultatif hors score':parcoursState.active?.mode==='consolidation'
   ?'Consolidation ciblée · '+deck.length+' situations adaptées à mes difficultés · entraînement sans validation du niveau'
   :'Mon parcours · séance '+revisionApi.position(guidedState)+' · difficulté adaptée à mes résultats';
 $('level-name').textContent='Niveau '+x.difficulty+' · '+['','Très facile','Facile','Intermédiaire','Difficile','Très difficile'][x.difficulty];
 if(sessionType==='fixed'){$('step').textContent=fixedActiveLabel()+' · '+(position+1)+' / '+deck.length;$('parcours-session-banner').textContent=fixedActiveLabel()+' · parcours fixe';}
 $('back-home').textContent=['parcours','fixed'].includes(sessionType)?'← Suspendre ma séance':'← Paramètres de séance';
 const seq=auctionHTML(pilotAuction(x));
 const hands=x.hand.map((s,i)=>`<div class="suit"><b>${['♠','♥','♦','♣'][i]}</b><span class="rank">${escapeHTML(s.join(''))}</span></div>`).join('');
 const stage=stageAt(position);
 const current=sessionResults[position]||null;
 if(!sessionChoices[x.id])sessionChoices[x.id]=sortedBridgeChoices(sessionType==='fixed'?x.choices:(window.QPJBProfesseur?.displayChoices(x,current)||x.choices));
 const choices=sessionChoices[x.id];
 const displayChoices=stage.choicesShown||Boolean(current?.assisted);
 const answers=displayChoices?`<div class="answers" id="answers" role="group" aria-label="Quatre propositions de réponse">${choices.map((o,i)=>`<button type="button" data-choice="${i}" aria-label="Proposition ${i+1} : ${escapeHTML(o)}" class="${answered?(o===x.answer?'good':o===selection?'bad':''):''}" ${answered?'disabled':''}>${richBid(o)}</button>`).join('')}</div>`:'';
 const prompt=!answered&&!displayChoices?`<form id="free-form" class="free-answer-form" autocomplete="off"><label for="free-answer">Ton enchère, sans propositions</label><div class="free-entry-row"><input id="free-answer" name="bid" type="text" value="${escapeHTML(stage.draft)}" placeholder="Écris ton enchère" enterkeyhint="done" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-invalid="${Boolean(stage.error)}" ${stage.error?'aria-describedby="bid-free-error"':''}/><span class="bid-entry-display" id="bid-entry-display" aria-hidden="true"></span><button type="submit" class="primary">Valider</button></div>${bidKeypadHTML()}${stage.error?`<p id="bid-free-error" class="free-entry-error" role="alert">${escapeHTML(stage.error)}</p>`:''}</form>`:!answered&&displayChoices?`<div class="quiz-bid-actions"><button type="button" class="bid-key-toggle" disabled><span class="bid-suit bid-spade">♠</span> Clavier bridge</button><button type="button" class="free-reveal" disabled>Voir les 4 propositions</button></div>`:'';
 const freeError=!answered&&stage.freeWrong?`<p class="free-retry-note" role="status">Ta première enchère (${richBid(stage.firstGuess)}) n’est pas la réponse attendue. À toi de choisir parmi ces quatre propositions.</p>`:'';
 const verdict=current?.result==='skipped'?'Question passée · Bonne réponse : '+richBid(x.answer):
   current?.result==='correct'?(current.assisted?'✓ Bonne réponse avec les propositions !':'✓ Bonne réponse sans aide !'):'Bonne réponse : '+richBid(x.answer);
 const personalised=answered&&sessionType!=='fixed'?professeurFeedbackHTML(x,current):'';
 const reviewBadge=answered&&current?.assisted?'<p class="free-retry-note">À retravailler</p>':'';
 const feedback=answered?`<section class="feedback" id="answer-feedback" role="region" tabindex="-1" aria-labelledby="answer-verdict"><strong id="answer-verdict">${verdict}</strong><h3 class="feedback-heading" id="feedback-explanation-heading">Explication</h3><p class="feedback-explanation" aria-labelledby="feedback-explanation-heading">${spadeText(x.explain)}${(()=>{const cue=supplement(x,parcoursState.active?.mode==="consolidation"?"consolidation":sessionType,current?.result);return cue?" "+spadeText(cue):""})()}</p>${personalised}${reviewBadge}</section>`:'';
 $('body').innerHTML=`<h2 class="seat-headline">Vous êtes en Sud</h2>${seq}<div class="hand" role="img" tabindex="0" aria-label="Votre main : ${x.hand.map((s,i)=>['Pique','Coeur','Carreau','Trèfle'][i]+' '+s.join(' ')).join(', ')}">${hands}</div><div class="meta">${x.h} points H · ${x.shape.join('-')} (♠-♥-♦-♣)</div>${conventionNote(x)}<h3 class="question" id="question-heading" tabindex="-1">Quelle enchère convient le mieux ?</h3>${prompt}${freeError}${answers}${feedback}<div class="nextrow session-navigation"><button id="previous" ${position===0?'disabled':''}>← Question précédente</button><button id="pass" ${answered?'disabled':''}>Passer</button><button id="next" class="primary" ${!answered?'disabled':''}>${position===deck.length-1?'Terminer la séance':'Question suivante →'}</button></div>`;
 if(answered){const turnCell=$('body').querySelector('.auc .ask');if(turnCell)turnCell.classList.remove('pulse')}
 if(displayChoices)$('answers').querySelectorAll('button').forEach(btn=>btn.addEventListener('click',()=>choose(x,Number(btn.dataset.choice))));
 if(!answered&&!displayChoices){

   const field=$('free-answer'),isTouch=window.matchMedia('(pointer:coarse)').matches;
   if(isTouch){field.readOnly=true;field.setAttribute('inputmode','none');}
   field.addEventListener('input',e=>{stage.draft=e.target.value;if(stage.error){stage.error='';field.setAttribute('aria-invalid','false');field.removeAttribute('aria-describedby');$('bid-free-error')?.remove()}updateBidEntryDisplay()});
   updateBidEntryDisplay();
   field.addEventListener('click',()=>{if(isTouch){bidKeyboardPreferred=true;setBidKeyboardOpen(true)}});
   field.addEventListener('focus',()=>{if(isTouch){bidKeyboardPreferred=true;setBidKeyboardOpen(true)}});
   $('bid-key-toggle').onclick=()=>{bidKeyboardPreferred=!bidKeyboardOpen;setBidKeyboardOpen(bidKeyboardPreferred)};

   $('bid-keypad').querySelectorAll('[data-bid-key]').forEach(btn=>
     btn.addEventListener('click',()=>pressBidKey(btn.dataset.bidKey)));
   if(bidKeyboardPreferred){bidKeyboardOpen=true;const keypad=$('bid-keypad');keypad.hidden=false;keypad.classList.add('is-open');keypad.style.setProperty('--bid-keypad-open-height','none');$('bid-key-toggle').setAttribute('aria-expanded','true');field.setAttribute('aria-expanded','true');}else setBidKeyboardOpen(false);
   $('free-form').addEventListener('submit',e=>{e.preventDefault();stage.draft=$('free-answer').value;submitFreeAnswer(x)});
   $('show-choices').onclick=showChoices;
 }
 $('previous').onclick=()=>setPosition(Math.max(0,position-1));
 $('pass').onclick=skipCurrent;
 $('next').onclick=()=>{if(!answered)return;if(position===deck.length-1){quizFadeNavigate(()=>{finishSession();stats();quizScrollTo(0)})}else setPosition(position+1)};
}
function choose(x,i){
 if(answered)return;
 const stage=stageAt(position);
 if(!stage.choicesShown)return;
 const sel=sessionChoices[x.id]?.[i];
 if(!sel)return;
 finalizeAnswer(x,sel,'qcm');
}
document.addEventListener('keydown',event=>{
 if(event.key!=='Enter'||event.repeat||event.isComposing||event.defaultPrevented||event.ctrlKey||event.altKey||event.metaKey||event.shiftKey)return;
 const target=event.target,next=$('next'),feedback=$('answer-feedback');
 if(!answered||!next||next.disabled||!feedback||!feedback.contains(target))return;
 event.preventDefault();next.click();
});
/* Parcours fixe : le journal est la seule source de vérité. Aucun calcul de maîtrise ni sélection adaptative. */
const fixedData=JSON.parse(document.getElementById('fixed-data').textContent);
let fixedProgram=fixedData.program;
const fixedCardsFor=p=>Object.fromEntries([...new Set(p.blocks.flatMap(b=>b.ids))].map(id=>[id,fixedData.cards[id]]));
let fixedEngine=createFixedEngine(fixedProgram,fixedCardsFor(fixedProgram));
const fixedCompatibleIds=["SEF-001-1","SEF-002-3","SEF-004-1","SEF-005-1","SEF-006-1","SEF-015-1","SEF-016-1","SEF-022-1","SEF-027-2","SEF-028-1","SEF-032-1","SEF-033-1","SEF-034-1","SEF-036-1","SEF-038-1","SEF-039-2","SEF-040-2","SEF-044-1","SEF-045-1","SEF-047-1","SEF-048-1","SEF-049-1","SEF-050-2","SEF-051-1","SEF-052-1","SEF-054-1","SEF-C-006","SEF-C2-001","SEF-C2-003","SEF-C2-006","SEF-C2-007","SEF-EDITORIAL-S1-V15-20H","SEF-EDITORIAL-S1-V5-07","SEF-EDITORIAL-S1-V5-09","SEF-EDITORIAL-S2-V2-04","SEF-EDITORIAL-S2-V2-08","SEF-EDITORIAL-S4-V16-MAX","SEF-EDITORIAL-S4-V16-MIN","SEF-L01-A-05","SEF-L01-F-02","SEF-L02-E-17","SEF-L02-E-18","SEF-L02-E-19","SEF-L03-005","SEF-L06-018","SEF-L13-004","SEF-L13-018","SEF-L13-020","SEF-L15-001","SEF-L15-002","SEF-L17-001","SEF-L17-003","SEF-L19-001","SEF-L19-002","SEF-L19-004","SEF-L20-002","SEF-L22-003","SEF-L23-006","SEF-L25-002","SEF-L25-003","SEF-L27-003","SEF-L27-004","SEF-L28-001","SEF-L30-003","SEF-L32-002","SEF-L32-004","SEF-L33-001","SEF-L33-003","SEF-L38-001","SEF-L38-003","SEF-L40-001","SEF-L40-002","SEF-L41-005","SEF-N008-2","SEF-N011-2","SEF-N012-1","SEF-N023-1","SEF-N045-1","SEF-N054-1","SEF-N055-1","SEF-N066-3","SEF-N068-1","SEF-N074-1","SEF-N076-2","SEF-N078-2","SEF-N082-2","SEF-N088-1","SEF-N091-3","SEF-N098-1","SEF-N101-3","SEF-N102-2","SEF-N104-1","SEF-N105-1","SEF-N106-1","SEF-N119-2","SEF-N120-1","SEF-N123-2","SEF-N124-1","SEF-N125-1","SEF-N145-1","SEF-PN26-M1-001","SEF-PN26-M1-002","SEF-PN26-M1-004","SEF-PN26-M1-005","SEF-PN26-M1-011","SEF-PN26-M1-013","SEF-PN26-M1-016","SEF-PN26-M1-021","SEF-PN26-M1-022","SEF-PN26-M1-024","SEF-PN26-M1-029","SEF-PN26-M1-032","SEF-PN26-M1-036","SEF-Q26-M1-004","SEF-Q26-M1-007","SEF-Q26-M1-010","SEF-Q26-M1-012","SEF-Q26-M2-006","SEF-Q26-M2-007","SEF-Q26-M2-008","SEF-Q26-M2-009","SEF-Q26-M2-014","SEF-Q26-M2-015","SEF-Q26-M2-016","SEF-Q26-M2-021","SEF-Q26-M2-022","SEF-Q26-M3-006","SEF-Q26-M4-006","SEF-Q26-M5-007","SEF-Q26-M6-002","SEF-Q26-M6-007","SEF-Q26-M6-010","SEF-Q26-M6-012","SEF-Q400-A-002","SEF-Q400-A-004","SEF-Q400-A-009","SEF-Q400-A-010","SEF-Q400-A-018","SEF-Q400-A-023","SEF-Q400-A-026","SEF-Q400-A-033","SEF-Q400-A-035","SEF-Q400-A-036","SEF-Q400-A-037","SEF-Q400-A-039","SEF-Q400-A-041","SEF-Q400-A-042","SEF-Q400-A-044","SEF-Q400-A-050","SEF-Q400-A-051","SEF-Q400-A-055","SEF-Q400-A-059","SEF-Q400-A-062","SEF-Q400-A-064","SEF-Q400-A-067","SEF-Q400-A-071","SEF-Q400-A-072","SEF-Q400-A-076","SEF-Q400-A-081","SEF-Q400-A-088","SEF-Q400-A-090","SEF-Q400-A-097","SEF-Q400-A-099","SEF-Q400-B-004","SEF-Q400-B-005","SEF-Q400-B-010","SEF-Q400-B-012","SEF-Q400-B-015","SEF-Q400-B-018","SEF-Q400-B-020","SEF-Q400-B-030","SEF-Q400-B-033","SEF-Q400-B-035","SEF-Q400-B-041","SEF-Q400-B-047","SEF-Q400-B-049","SEF-Q400-B-054","SEF-Q400-B-057","SEF-Q400-B-060","SEF-Q400-B-068","SEF-Q400-B-073","SEF-Q400-B-074","SEF-Q400-B-075","SEF-Q400-B-076","SEF-Q400-B-082","SEF-Q400-B-086","SEF-Q400-B-093","SEF-Q400-B-094","SEF-Q400-B-096","SEF-Q400-B-099","SEF-Q400-C-002","SEF-Q400-C-009","SEF-Q400-C-012","SEF-Q400-C-014","SEF-Q400-C-017","SEF-Q400-C-024","SEF-Q400-C-026","SEF-Q400-C-031","SEF-Q400-C-040","SEF-Q400-C-042","SEF-Q400-C-050","SEF-Q400-C-053","SEF-Q400-C-054","SEF-Q400-C-057","SEF-Q400-C-062","SEF-Q400-C-067","SEF-Q400-C-071","SEF-Q400-C-075","SEF-Q400-C-077","SEF-Q400-C-083","SEF-Q400-C-089","SEF-Q400-C-095","SEF-Q400-D-002","SEF-Q400-D-003","SEF-Q400-D-004","SEF-Q400-D-005","SEF-Q400-D-006","SEF-Q400-D-009","SEF-Q400-D-010","SEF-Q400-D-011","SEF-Q400-D-013","SEF-Q400-D-014","SEF-Q400-D-023","SEF-Q400-D-025","SEF-Q400-D-028","SEF-Q400-D-030","SEF-Q400-D-031","SEF-Q400-D-032","SEF-Q400-D-033","SEF-Q400-D-038","SEF-Q400-D-041","SEF-Q400-D-045","SEF-Q400-D-048","SEF-Q400-D-049","SEF-Q400-D-051","SEF-Q400-D-052","SEF-Q400-D-055","SEF-Q400-D-059","SEF-Q400-D-060","SEF-Q400-D-061","SEF-Q400-D-063","SEF-Q400-D-066","SEF-Q400-D-070","SEF-Q400-D-073","SEF-Q400-D-074","SEF-Q400-D-076","SEF-Q400-D-079","SEF-Q400-D-085","SEF-Q400-D-093","SEF-Q400-D-098","SEF-Q685-A-013","SEF-Q685-A-033","SEF-Q685-A-035","SEF-Q685-A-042","SEF-Q685-A-044","SEF-Q685-A-053","SEF-Q685-A-063","SEF-Q685-A-073","SEF-Q685-A-085","SEF-Q685-A-091","SEF-Q685-A-095","SEF-Q685-A-099","SEF-Q685-A-103","SEF-Q685-A-108","SEF-Q685-A-113","SEF-Q685-A-118","SEF-Q685-A-121","SEF-Q685-A-123","SEF-Q685-A-125","SEF-Q685-A-127","SEF-Q685-A-129","SEF-Q685-A-132","SEF-Q685-A-137","SEF-Q685-A-147","SEF-Q685-A-151","SEF-Q685-A-164","SEF-Q685-A-170","SEF-Q685-B-002","SEF-Q685-B-004","SEF-Q685-B-010","SEF-Q685-B-018","SEF-Q685-B-022","SEF-Q685-B-024","SEF-Q685-B-027","SEF-Q685-B-029","SEF-Q685-B-036","SEF-Q685-B-044","SEF-Q685-B-046","SEF-Q685-B-055","SEF-Q685-B-057","SEF-Q685-B-062","SEF-Q685-B-066","SEF-Q685-B-070","SEF-Q685-B-076","SEF-Q685-B-077","SEF-Q685-B-078","SEF-Q685-B-081","SEF-Q685-B-088","SEF-Q685-B-090","SEF-Q685-B-094","SEF-Q685-B-099","SEF-Q685-B-103","SEF-Q685-B-108","SEF-Q685-B-112","SEF-Q685-B-122","SEF-Q685-B-128","SEF-Q685-B-133","SEF-Q685-B-134","SEF-Q685-B-135","SEF-Q685-B-136","SEF-Q685-B-137","SEF-Q685-B-139","SEF-Q685-B-143","SEF-Q685-B-144","SEF-Q685-B-145","SEF-Q685-B-146","SEF-Q685-B-150","SEF-Q685-B-156","SEF-Q685-B-158","SEF-Q685-B-162","SEF-Q685-B-169","SEF-Q685-C-003","SEF-Q685-C-004","SEF-Q685-C-008","SEF-Q685-C-013","SEF-Q685-C-014","SEF-Q685-C-016","SEF-Q685-C-027","SEF-Q685-C-028","SEF-Q685-C-029","SEF-Q685-C-030","SEF-Q685-C-031","SEF-Q685-C-039","SEF-Q685-C-042","SEF-Q685-C-052","SEF-Q685-C-055","SEF-Q685-C-061","SEF-Q685-C-063","SEF-Q685-C-068","SEF-Q685-C-070","SEF-Q685-C-071","SEF-Q685-C-080","SEF-Q685-C-091","SEF-Q685-C-097","SEF-Q685-C-099","SEF-Q685-C-102","SEF-Q685-C-104","SEF-Q685-C-108","SEF-Q685-C-111","SEF-Q685-C-114","SEF-Q685-C-118","SEF-Q685-C-119","SEF-Q685-C-123","SEF-Q685-C-125","SEF-Q685-C-127","SEF-Q685-C-132","SEF-Q685-C-133","SEF-Q685-C-152","SEF-Q685-C-155","SEF-Q685-C-157","SEF-Q685-C-160","SEF-Q685-C-162","SEF-Q685-C-163","SEF-Q685-C-164","SEF-Q685-C-166","SEF-Q685-D-004","SEF-Q685-D-006","SEF-Q685-D-010","SEF-Q685-D-018","SEF-Q685-D-019","SEF-Q685-D-024","SEF-Q685-D-031","SEF-Q685-D-032","SEF-Q685-D-034","SEF-Q685-D-039","SEF-Q685-D-047","SEF-Q685-D-048","SEF-Q685-D-052","SEF-Q685-D-055","SEF-Q685-D-060","SEF-Q685-D-065","SEF-Q685-D-067","SEF-Q685-D-070","SEF-Q685-D-071","SEF-Q685-D-074","SEF-Q685-D-077","SEF-Q685-D-082","SEF-Q685-D-085","SEF-Q685-D-088","SEF-Q685-D-089","SEF-Q685-D-092","SEF-Q685-D-101","SEF-Q685-D-105","SEF-Q685-D-106","SEF-Q685-D-135","SEF-Q685-D-141","SEF-Q685-D-145","SEF-Q685-D-146","SEF-Q685-D-147","SEF-Q685-D-149","SEF-Q685-D-157","SEF-Q685-D-160","SEF-Q685-D-161","SEF-Q685-D-162","SEF-Q685-D-163","SEF-Q685-D-165","SEF-Q685-D-170","SEF-V3-001-1","SEF-V3-002-1","SEF-V3-004-1","SEF-V3-005-1","SEF-V3-006-3","SEF-V3-011-1","SEF-V3-013-4","SEF-V3-015-1","SEF-V3-017-2","SEF-V3-018-1","SEF-V3-021-2","SEF-V3-024-1","SEF-V3-028-4","SEF-V3-031-2","SEF-V3-035-4","SEF-V3-037-1","SEF-V3-049-2","SEF-V3-050-1","SEF-V3-052-1","SEF-V3-057-1","SEF-V3-063-1","SEF-V3-068-4","SEF-V3-074-2","SEF-V3-075-2","SEF-V3-086-2","SEF-V3-094-1","SEF-V3-095-1","SEF-V3-099-3","SEF-V3-103-4","SEF-V3-107-1","SEF-V4-001-1","SEF-V4-002-1","SEF-V4-009-1","SEF-V4-010-1","SEF-V4-015-3","SEF-V4-025-2","SEF-V4-026-4","SEF-V4-027-1","SEF-V4-028-1","SEF-V4-034-4","SEF-V4-048-1","SEF-V4-050-2","SEF-V4-051-3","SEF-V4-052-1","SEF-V4-058-3","SEF-V4-065-1","SEF-V4-077-1","SEF-V4-078-1","SEF-V4-079-3","SEF-V4-082-1","SEF-V4-083-1","SEF-V4-098-1","SEF-V4-100-2","SEF-V4-105-2","SEF-V410-001","SEF-V410-004","SEF-V410-013","SEF-V410-022","SEF-V410-025","SEF-V411-003","SEF-V411-006","SEF-V411-013","SEF-V412-001","SEF-V412-009","SEF-V413-009","SEF-V413-011","SEF-V413-012","SEF-V413-013","SEF-V416-007","SEF-V419-001","SEF-V421-012","SEF-V422-007","SEF-V423-002","SEF-V423-003","SEF-V424-001","SEF-V424-003","SEF-V425-001","SEF-V425-006","SEF-V426-003","SEF-V44-003","SEF-V44-010","SEF-V44-013","SEF-V44-014","SEF-V44-016","SEF-V44-023","SEF-V44-026","SEF-V44-028","SEF-V44-031","SEF-V44-045","SEF-V44-046","SEF-V44-052","SEF-V44-060","SEF-V44-062","SEF-V44-063","SEF-V45-001","SEF-V45-002","SEF-V45-004","SEF-V45-005","SEF-V45-007","SEF-V45-008","SEF-V45-011","SEF-V45-012","SEF-V45-013","SEF-V45-016","SEF-V45-022","SEF-V45-023","SEF-V45-027","SEF-V45-042","SEF-V45-047","SEF-V45-048","SEF-V45-050","SEF-V45-052","SEF-V45-053","SEF-V45-054","SEF-V45-057","SEF-V45-058","SEF-V470-005","SEF-V470-008","SEF-V470-009","SEF-V470-010","SEF-V471-004","SEF-V472-002","SEF-V473-009","SEF-V474-001","SEF-V474-004","SEF-V474-005","SEF-V475-007","SEF-V475-009","SEF-V476-002","SEF-V476-005","SEF-V477-001","SEF-V477-005","SEF-V477-007","SEF-V479-002","SEF-V479-003","SEF-V479-004","SEF-V479-005","SEF-V479-006","SEF-V479-007","SEF-V479-011","SEF-V480-002","SEF-V480-003","SEF-V480-005","SEF-V480-011","SEF-V481-007","SEF-V481-010","SEF-V481-013","SEF-V481-014","SEF-V483-001","SEF-V483-002","SEF-V483-003","SEF-V483-004","SEF-V483-006","SEF-V483-007","SEF-V483-013","SEF-V483-014","SEF-V484-002","SEF-V484-013","SEF-V485-003","SEF-V486-001","SEF-V486-007","SEF-V486-008","SEF-V486-017","SEF-V486-018","SEF-V486-021","SEF-V486-025","SEF-V486-026","SEF-V486-027","SEF-V486-029","SEF-V486-030","SEF-V49-003","SEF-V49-013","SEF-V49-018","SEF-V49-019","SEF-V49-020","SEF-V49-022","SEF-V49-024","SEF-V49-036","SEF-V49-041","V1-M1-001","V1-M1-002","V1-M1-004","V1-M3-005","V1-M3-006","V1-M4-002","V1-M4-003","V1-M4-004","V1-M4-005","V1-M5-001","V1-M5-003","V1-M5-004","V1-M5-006","V1-M6-002","V1-M6-003","V1-M6-004","V1-M6-005","V1-M6-006","V2-M1-013","V2-M1-014","V2-M1-019","V2-M1-027","V2-M1-046","V2-M2-002","V2-M2-018","V2-M2-030","V2-M3-001","V2-M3-002","V2-M3-014","V2-M3-015","V2-M3-018","V2-M3-020","V2-M3-022","V2-M3-033","V2-M3-034","V2-M3-038","V2-M3-039","V2-M3-040","V2-M4-001","V2-M4-005","V2-M4-010","V2-M4-014","V2-M4-019","V2-M4-022","V2-M4-027","V2-M4-030","V2-M5-022","V2-M5-028","V2-M5-036","V2-M5-038","V2-M6-011","V2-M6-013","V2-M6-019","V2-M6-032","V2-M6-043","V2-M6-044"];
const fixedRuntimeFor=p=>{const engine=createFixedEngine(p,fixedCardsFor(p));return {program:p,engine,migration:createFixedMigration(engine,createPrototypeEngine(p,engine.cards),fixedCompatibleIds.filter(id=>Object.hasOwn(engine.cards,id)))}};
let fixedMigration=fixedRuntimeFor(fixedProgram).migration;
function fixedSetRuntime(r){fixedProgram=r.program;fixedEngine=r.engine;fixedMigration=r.migration;}
function fixedRuntimeForImport(raw){const p=raw?.schema==='QPJB_FIXE_PROTO_1'||raw?.planId===fixedData.legacyProgram.id?fixedData.legacyProgram:raw?.planId===fixedData.previousProgram.id?fixedData.previousProgram:raw?.planId===fixedData.v11Program.id?fixedData.v11Program:raw?.planId===fixedData.v12Program.id?fixedData.v12Program:raw?.planId===fixedData.v13Program.id?fixedData.v13Program:raw?.planId===fixedData.v14Program.id?fixedData.v14Program:raw?.planId===fixedData.v15Program.id?fixedData.v15Program:raw?.planId===fixedData.v16Program.id?fixedData.v16Program:raw?.planId===fixedData.v17Program.id?fixedData.v17Program:raw?.planId===fixedData.v18Program.id?fixedData.v18Program:raw?.planId===fixedData.v19Program.id?fixedData.v19Program:raw?.planId===fixedData.v20Program.id?fixedData.v20Program:raw?.planId===fixedData.v21Program.id?fixedData.v21Program:raw?.planId===fixedData.v22Program.id?fixedData.v22Program:raw?.planId===fixedData.v23Program.id?fixedData.v23Program:raw?.planId===fixedData.v24Program.id?fixedData.v24Program:raw?.planId===fixedData.v32Program.id?fixedData.v32Program:raw?.planId===fixedData.v34Program.id?fixedData.v34Program:raw?.planId===fixedData.v36Program.id?fixedData.v36Program:raw?.planId===fixedData.v37Program.id?fixedData.v37Program:raw?.planId===fixedData.v38Program.id?fixedData.v38Program:raw?.planId===fixedData.v39Program.id?fixedData.v39Program:raw?.planId===fixedData.v40Program.id?fixedData.v40Program:raw?.planId===fixedData.v41Program.id?fixedData.v41Program:raw?.planId===fixedData.v42Program.id?fixedData.v42Program:raw?.planId===fixedData.v43Program.id?fixedData.v43Program:raw?.planId===fixedData.v44Program.id?fixedData.v44Program:raw?.planId===fixedData.v45Program.id?fixedData.v45Program:raw?.planId===fixedData.v46Program.id?fixedData.v46Program:raw?.planId===fixedData.v47Program.id?fixedData.v47Program:raw?.planId===fixedData.v48Program.id?fixedData.v48Program:raw?.planId===fixedData.v49Program.id?fixedData.v49Program:raw?.planId===fixedData.v50Program.id?fixedData.v50Program:raw?.planId===fixedData.v51Program.id?fixedData.v51Program:fixedData.program;return fixedRuntimeFor(p);}
const fixedKey='qpjb-fixed-interface-v53';
const fixedRestoreEpochKey='qpjb-progress-restore-revision',fixedRestoreMarkerKey='qpjb-progress-restore-inflight';
let fixedState=fixedEngine.empty(),fixedError='',fixedBaseline=null,fixedEpoch=null,fixedEpochReadable=false,fixedBlocked=false,fixedBusy=false;
try{fixedEpoch=window.localStorage.getItem(fixedRestoreEpochKey);fixedEpochReadable=true}catch(_){}
try{const raw=testStorage.getItem(fixedKey);fixedBaseline=raw;if(raw){const p=JSON.parse(raw),r=fixedRuntimeForImport(p);const loaded=r.migration.load(p);fixedSetRuntime(r);fixedState=loaded}}catch(e){fixedError=String(e.message||e)}
const fixedById=new Map(DATA.exercises.map(q=>[q.id,q]));
// V33: explicit local variants for the fixed course only; shared catalogue remains intact.
for(const [id,baseId] of Object.entries(fixedData.localVariantsV33||{})){const base=fixedById.get(baseId),local=fixedData.cards[id];if(!base||!local||!/^QPJB-V(?:33|35|37|38|39|40|45|46|47|48|52)-/.test(id)||fixedById.has(id))throw Error('Variante locale invalide: '+id);fixedById.set(id,{...base,...local});}

for(const [id,q] of Object.entries(fixedData.cards)){
 const native=fixedById.get(id);
 if(!native)throw Error('Carte du programme absente : '+id);
 for(const field of ['hand','auction','context','answer','choices','explain','difficulty'])if(!(field==='explain'&&Object.hasOwn(fixedData.explanationOverrides,id))&&JSON.stringify(native[field])!==JSON.stringify(q[field]))throw Error('Carte incompatible : '+id+' / '+field);
}
// The displayed hand is authoritative, never inherit stale H/shape from its source card.
const fixedHandStats=hand=>({h:hand.flat().reduce((sum,rank)=>sum+({A:4,R:3,D:2,V:1}[rank]||0),0),shape:hand.map(suit=>suit.length)});
const fixedDisplayById=new Map([...fixedById].map(([id,q])=>[id,{...q,...fixedHandStats(q.hand),explain:Object.hasOwn(fixedData.explanationOverrides,id)?fixedData.explanationOverrides[id]:q.explain}]));
// Même verrou que la restauration globale. Comparer les octets bruts, pas
// les objets réhydratés ni la copie en cache : import, reset et suppression
// doivent tous invalider une page ancienne. Pas de fusion de progressions.
const fixedWriteLock='qpjb-progress-write-v1';
function fixedBlock(reason){
 fixedBlocked=true;
 let warning=document.getElementById('fixed-concurrency-warning');
 if(!warning){
   warning=document.createElement('aside');warning.id='fixed-concurrency-warning';warning.setAttribute('role','alert');
   warning.style.cssText='max-width:680px;margin:12px auto;padding:12px 14px;border:2px solid #d6a957;border-radius:10px;background:#302a22;color:#fff4d0;font:650 15px/1.45 system-ui,sans-serif;position:relative;z-index:10';
   const message=document.createElement('p');message.style.margin='0 0 8px';warning.append(message);
   const reload=document.createElement('button');reload.type='button';reload.textContent='Recharger la progression';reload.onclick=()=>location.reload();warning.append(reload);
   document.body.prepend(warning);
 }
 warning.firstElementChild.textContent=reason;
 quizReportHeight();
 return false;
}
function fixedCurrent(){
 if(fixedBlocked)return false;
 try{
   if(fixedEpochReadable&&(window.localStorage.getItem(fixedRestoreEpochKey)!==fixedEpoch||window.localStorage.getItem(fixedRestoreMarkerKey)!==null))
     return fixedBlock('Restauration de progression détectée. Cette action est bloquée : recharge cette page pour reprendre la sauvegarde restaurée.');
   if(testStorage.mode!=='local')return true;
   if(testStorage.freshItem(fixedKey)!==fixedBaseline)
     return fixedBlock('Progression modifiée dans un autre onglet ou restaurée. Cette action est bloquée : la sauvegarde actuelle reste intacte. Recharge cette page pour reprendre.');
 }catch(_){return fixedBlock('Impossible de vérifier la sauvegarde partagée. Cette action est bloquée pour protéger ta progression. Recharge cette page.')}
 return true;
}
function fixedAction(action){
 if(qpjbSpeculativeBoot)return false;
 if(fixedBusy||fixedBlocked)return false;
 const run=()=>{
   if(!fixedCurrent())return false;
   const previous=JSON.stringify(fixedState),runtime={program:fixedProgram,engine:fixedEngine,migration:fixedMigration},error=fixedError;
   try{return action()}finally{
     if(fixedBlocked){fixedState=JSON.parse(previous);fixedSetRuntime(runtime);fixedError=error}
   }
 };
 // Les modes de secours ne touchent pas la sauvegarde locale d'un autre onglet.
 if(testStorage.mode!=='local')return run();
 if(!navigator.locks||typeof navigator.locks.request!=='function')
   return fixedBlock('Ce navigateur ne permet pas de sécuriser la sauvegarde entre onglets. La progression n’a pas été modifiée. Ouvre l’application dans un navigateur récent.');
 fixedBusy=true;
 let entered=false;
 return navigator.locks.request(fixedWriteLock,{mode:'exclusive'},()=>{entered=true;return run()}).catch(error=>{
   if(entered)throw error;
   console.error('QPJB — écriture protégée',error);
   return fixedBlock('Impossible de sécuriser cette modification. La progression partagée n’a pas été remplacée. Recharge cette page.');
 }).finally(()=>{fixedBusy=false});
}
function fixedSave(){
 if(fixedError||!fixedCurrent())return false;
 const raw=JSON.stringify(fixedState);
 testStorage.setItem(fixedKey,raw);
 // Le secours session/mémoire garde le comportement existant sans écraser un autre onglet.
 if(testStorage.mode==='local'){
   try{if(testStorage.freshItem(fixedKey)!==raw)return fixedBlock('La sauvegarde a changé pendant l’écriture. Recharge pour reprendre la progression actuelle.')}
   catch(_){return fixedBlock('Sauvegarde non vérifiable. Recharge pour reprendre la progression actuelle.')}
 }
 fixedBaseline=raw;
 return true;
}
window.addEventListener('storage',e=>{
 if(e.key===null||e.key==='qpjb-preview-v55:'+fixedKey||e.key===fixedRestoreEpochKey||e.key===fixedRestoreMarkerKey)fixedCurrent();
});
function fixedLabel(b){return b?b.kind==='review'?'Révision générale R'+b.number:'Séance '+b.number:'Parcours terminé'}
function fixedActiveLabel(){return fixedState.active?.remedyPolicy==='concept-v1'?'Révision par notion':fixedState.active?.kind==='remedy'?'Révision personnalisée':fixedLabel(fixedEngine.facts(fixedState).next)}
/* Descriptive dashboard for the fixed programme. Never used by the selector. */
function fixedDashboardModel(s,engine){
 const f=engine.facts(s), tally=()=>({correct:0,help:0,wrong:0,skip:0,total:0});
 const add=(t,a)=>{t[engine.outcome(a)]++;t.total++};
 const main=tally(),remedy=tally(),active=tally(), rows=[], lots=[];
 let position=f.historicalPosition;
 for(const lot of s.history){
   const t=tally();for(const a of lot.answers){add(t,a);add(lot.kind==='main'?main:remedy,a)}
   if(lot.kind==='main')rows.push({index:position++,t});else lots.push({after:position,t});
 }
 const byIndex=new Map(rows.map(r=>[r.index,r.t]));
 if(s.active)for(const a of s.active.answers)add(active,a);
 const calendar=engine.blocks.map((b,i)=>({index:i,kind:b.kind,number:b.number,status:i<f.historicalPosition?'historical':byIndex.has(i)?'done':i===f.cursor?(s.active?.kind==='main'?'active':'next'):'future',t:byIndex.get(i)||null}));
 return {cursor:f.cursor,completed:f.fixedCompleted,historical:f.historicalPosition,pending:f.pending.length,remedies:f.remedies,main,remedy,active,activeKind:s.active?.kind||null,activeLength:s.active?.ids.length||0,calendar,lots,courses:calendar.filter(b=>b.status==='done'&&b.kind==='course').length,reviews:calendar.filter(b=>b.status==='done'&&b.kind==='review').length};
}
function fixedRenderDashboard(){
 const host=$('parcours-dashboard-content');if(!host)return;
 const open=new Set([...host.querySelectorAll('details[open]')].map(e=>e.id));
 if(fixedError){host.textContent='Sauvegarde illisible : aucun bilan fiable disponible. Restaure un export compatible.';return;}
 const d=fixedDashboardModel(fixedState,fixedEngine);
 const kpi=(id,v,l)=>`<div class="parcours-dashboard-kpi"><strong id="${id}">${v}</strong><span>${l}</span></div>`;
 const stats=t=>`<span class="parcours-dashboard-row-note">${t.correct} sans aide · ${t.help} avec aide · ${t.wrong} erreurs · ${t.skip} passées</span>`;
 const group=(id,label,body)=>`<details class="parcours-dashboard-group" id="${id}"${open.has(id)?' open':''}><summary>${label}</summary>${body}</details>`;
 const states={historical:['Ancienne progression','unknown'],done:['Effectuée','confirmed'],active:['En cours','working'],next:['À venir ensuite','available'],future:['À venir','unknown']};
 const row=b=>{const [label,status]=states[b.status];return `<li class="parcours-dashboard-row" data-fixed-index="${b.index}" data-fixed-status="${b.status}"><div class="parcours-dashboard-row-title"><strong>${b.kind==='review'?'Révision générale R':'Séance '}${b.number}</strong><span class="parcours-dashboard-state" data-status="${status}">${label}</span></div>${b.t?stats(b.t):b.status==='active'?stats(d.active):b.status==='historical'?'<span class="parcours-dashboard-row-note">Non validée dans ce programme fixe.</span>':''}</li>`};
 let calendar='';for(let i=0;i<13;i++){const blocks=d.calendar.slice(i*6,(i+1)*6);const n=blocks.filter(b=>b.status==='done').length;calendar+=group('fixed-calendar-'+(i+1),`Séances ${i*5+1}–${i*5+5} · ${n}/6 blocs effectués`,`<ul class="parcours-dashboard-list">${blocks.map(row).join('')}</ul>`);}
 const lotRows=d.lots.map((l,i)=>`<li class="parcours-dashboard-row"><div class="parcours-dashboard-row-title"><strong>Révision personnalisée ${i+1}</strong><span class="parcours-dashboard-state">Après la position ${l.after}/78</span></div>${stats(l.t)}</li>`).join('');
 const summary=(name,t)=>`<li class="parcours-dashboard-row"><strong>${name} · ${t.total} réponses</strong>${stats(t)}</li>`;
 host.innerHTML=`<div class="parcours-dashboard-kpis">${kpi('fixed-kpi-courses',d.courses+'/65','Cours effectués')}${kpi('fixed-kpi-reviews',d.reviews+'/13','Révisions générales effectuées')}${kpi('fixed-kpi-remedies',d.remedies,'Révisions personnalisées')}${kpi('fixed-kpi-pending',d.pending,'Cartes en erreur')}</div><p class="parcours-dashboard-note" id="fixed-dashboard-position">Position ${d.cursor}/78 · ${d.completed} blocs effectués dans le programme fixe.${d.historical?' '+d.historical+' positions antérieures non validées dans ce programme.':''}</p><progress id="fixed-dashboard-progress" aria-label="Blocs effectivement terminés dans le parcours fixe" max="78" value="${d.completed}" style="width:100%;accent-color:#9470c1"></progress><p class="parcours-dashboard-note">Bilan descriptif des réponses enregistrées, pas une certification de maîtrise. Une première enchère erronée compte comme erreur ; une réussite avec aide ne solde pas une erreur. Les réponses passées sans erreur constatée ne créent pas de carte en erreur.</p><ul class="parcours-dashboard-list">${summary('Parcours principal terminé',d.main)}${summary('Remédiations terminées',d.remedy)}${d.activeKind?summary('Bloc en cours ('+d.active.total+'/'+d.activeLength+')',d.active):''}</ul>${group('fixed-calendar','Détail des 65 cours et 13 révisions générales',calendar)}${group('fixed-remedy-history','Historique des révisions personnalisées ('+d.remedies+')',lotRows?'<ul class="parcours-dashboard-list">'+lotRows+'</ul>':'<p class="parcours-dashboard-note">Aucune révision personnalisée terminée.</p>')}`;
}
if(typeof module!=='undefined'&&module.exports)module.exports=fixedDashboardModel;

function fixedHome(){
 const f=fixedEngine.facts(fixedState),a=fixedState.active,button=$('parcours-start');
 button.disabled=!!fixedError||(!a&&!f.next);button.textContent=a?'Reprendre : '+fixedActiveLabel()+' →':f.next?'Commencer : '+fixedLabel(f.next)+' →':'Parcours terminé';
 $('parcours-status').textContent=(f.historicalPosition?'Position '+f.cursor+'/78 · '+f.fixedCompleted+' blocs effectués depuis la reprise':f.cursor+'/78 blocs')+(fixedProgram.id===fixedData.legacyProgram.id?' · Programme V9 conservé':fixedProgram.id===fixedData.previousProgram.id?' · Programme V10 conservé':fixedProgram.id===fixedData.v11Program.id?' · Programme V11':fixedProgram.id===fixedData.v12Program.id?' · Programme V12':fixedProgram.id===fixedData.v13Program.id?' · Programme V13':fixedProgram.id===fixedData.v14Program.id?' · Programme V14':fixedProgram.id===fixedData.v15Program.id?' · Programme V15':fixedProgram.id===fixedData.v16Program.id?' · Programme V16':fixedProgram.id===fixedData.v17Program.id?' · Programme V17':fixedProgram.id===fixedData.v18Program.id?' · Programme V18':fixedProgram.id===fixedData.v19Program.id?' · Programme V19':fixedProgram.id===fixedData.v20Program.id?' · Programme V20':fixedProgram.id===fixedData.v21Program.id?' · Programme V21':fixedProgram.id===fixedData.v22Program.id?' · Programme V22':fixedProgram.id===fixedData.v23Program.id?' · Programme V23':fixedProgram.id===fixedData.v24Program.id?' · Programme V24':fixedProgram.id===fixedData.v32Program.id?' · Programme V32':(fixedProgram.id===fixedData.v34Program.id?' · Programme V34':(fixedProgram.id===fixedData.v36Program.id?' · Programme V36':(fixedProgram.id===fixedData.v37Program.id?' · Programme V37':(fixedProgram.id===fixedData.v38Program.id?' · Programme V38':(fixedProgram.id===fixedData.v39Program.id?' · Programme V39':fixedProgram.id===fixedData.v40Program.id?' · Programme V40':fixedProgram.id===fixedData.v41Program.id?' · Programme V41':fixedProgram.id===fixedData.v42Program.id?' · Programme V42':fixedProgram.id===fixedData.v43Program.id?' · Programme V43':fixedProgram.id===fixedData.v44Program.id?' · Programme V44':fixedProgram.id===fixedData.v45Program.id?' · Programme V45':fixedProgram.id===fixedData.v46Program.id?' · Programme V46':fixedProgram.id===fixedData.v47Program.id?' · Programme V47':fixedProgram.id===fixedData.v48Program.id?' · Programme V48':' · Programme V49'))))))+' · '+f.remedies+' révision(s) personnalisée(s) · '+f.pending.length+' carte(s) en erreur'+(f.remaining&&f.pending.length<5?' / 5 avant la prochaine proposition':'')+(fixedError?' · Sauvegarde illisible : '+fixedError:'');
 $('parcours-resume-help').hidden=!a;
 $('parcours-catchup-wrap').hidden=!!fixedError||!!a||!f.allowed;
 $('parcours-catchup').disabled=!f.allowed;
 $('parcours-catchup').textContent='Revoir mes erreurs →';
 $('parcours-catchup-note').textContent='Révision facultative : '+Math.min(f.pending.length,10)+' carte(s). Tu peux aussi continuer le parcours.';
 const targeted=!fixedError&&!a?fixedEngine.conceptPlan(fixedState):{ids:[],pairs:[]};
 const cb=$('fixed-concept-start'),cn=$('fixed-concept-note');if(cb&&cn){cb.hidden=cn.hidden=!targeted.pairs.length;cb.disabled=!targeted.pairs.length;cn.textContent=targeted.pairs.length?'Révision ciblée : '+targeted.pairs.length+' situations analogues sur les notions associées à des erreurs, puis les cartes à retravailler. '+targeted.ids.length+' exercices au total. Une réussite sur une autre main ne valide pas automatiquement la carte initiale.':'';}
 fixedRenderDashboard();
 fixedMigrationNotice();
 quizReportHeight();
}
function fixedRevealKey(){const a=fixedState.active;return fixedKey+':revealed:'+JSON.stringify([fixedState.history.length,a.kind,a.ids,position]);}
function fixedStart(kind='main'){return fixedAction(()=>fixedStartNow(kind))}
function fixedStartNow(kind='main'){
 if(fixedError)return;
 if(!fixedState.active&&!fixedEngine.start(fixedState,kind))return;
 const a=fixedState.active;sessionType='fixed';deck=a.ids.map((id,i)=>{
   const q=fixedDisplayById.get(id),revision=a.answers[i]?a.answers[i].gradingRevision:(i===a.answers.length&&a.draft?a.draftRevision:fixedEngine.currentRevision(id));
   const answer=fixedEngine.answerFor(id,revision);
   return answer===q.answer?q:{...q,answer,explain:'Cette tentative conserve sa notation antérieure. La réponse attendue désormais est '+q.answer+'. '+q.explain};
 });
 sessionResults={};sessionStages={};sessionChoices={};bidKeyboardOpen=false;
 for(const [i,v] of a.answers.entries()){
   const result=v.mode==='skip'?'skipped':v.choice===fixedEngine.answerFor(v.id,v.gradingRevision)?'correct':'wrong';
   sessionResults[i]={result,choice:v.choice,mode:v.mode,assisted:v.mode==='qcm',hadFreeError:!!(v.firstGuess||v.historicalError),firstGuess:v.firstGuess};
   sessionStages[i]={choicesShown:v.mode==='qcm',freeWrong:!!(v.firstGuess||v.historicalError),firstGuess:v.firstGuess,draft:'',error:''};
 }
 position=Math.min(a.answers.length,deck.length-1);answered=!!sessionResults[position];selection=sessionResults[position]?.choice||null;
 if(a.draft&&a.answers.length<deck.length)sessionStages[position]={choicesShown:true,freeWrong:true,firstGuess:a.draft,draft:'',error:''};
 try{if(!answered&&localStorage.getItem(fixedRevealKey())==='1')stageAt(position).choicesShown=true}catch(_){}
 if(!fixedSave())return;enterSession();render();focusQuizQuestion();
}
function fixedRecord(x,result,choice,meta){
 const mode=result==='skipped'?'skip':meta.assisted?'qcm':'free';
 if(position!==fixedState.active.answers.length||!fixedEngine.answer(fixedState,mode,choice,meta.firstGuess||null))throw Error('Réponse fixe incohérente');
 if(!fixedSave())return false;
 try{localStorage.removeItem(fixedRevealKey())}catch(_){}
 return true;
}
function fixedFinish(){return fixedAction(fixedFinishNow)}
function fixedFinishNow(){
 const a=fixedState.active;if(!a||!fixedEngine.finish(fixedState)){alert('Séance incomplète.');return}
 if(fixedSave()===false)return;const f=fixedEngine.facts(fixedState),outcomes=a.answers.map(r=>fixedEngine.outcome(r)),ind=outcomes.filter(r=>r==='correct').length,help=outcomes.filter(r=>r==='help').length,wrong=outcomes.filter(r=>r==='wrong').length,skipped=outcomes.filter(r=>r==='skip').length;
 $('body').innerHTML=`<section class="session-summary"><h2 id="session-summary-title" tabindex="-1">${a.remedyPolicy==='concept-v1'?'Révision par notion terminée !':a.kind==='remedy'?'Révision personnalisée terminée !':'Séance terminée !'}</h2><dl class="session-summary-stats"><div><dt>Réussies sans aide</dt><dd>${ind}</dd></div><div><dt>Réussies avec propositions</dt><dd>${help}</dd></div><div><dt>Erreurs (première enchère comprise)</dt><dd>${wrong}</dd></div><div><dt>Passées</dt><dd>${skipped}</dd></div></dl><p>${f.pending.length} carte(s) en erreur.</p></section><div class="nextrow"><button id="done-home">← Accueil</button>${f.allowed?'<button id="fixed-remedy-next" class="primary">Revoir mes erreurs →</button>':''}${f.allowed&&fixedEngine.conceptPlan(fixedState).pairs.length?'<button id="fixed-concept-next">Travailler les notions →</button>':''}${f.next?'<button id="fixed-main-next">Continuer : '+fixedLabel(f.next)+' →</button>':''}</div>`;
 $('done-home').onclick=()=>quizFadeNavigate(()=>{exitSession();renderHomePlaceholder();stats()});
 if(f.allowed)$('fixed-remedy-next').onclick=()=>quizFadeNavigate(()=>fixedStart('remedy'));
 if($('fixed-concept-next'))$('fixed-concept-next').onclick=()=>quizFadeNavigate(()=>fixedStart('concept'));
 if(f.next)$('fixed-main-next').onclick=()=>quizFadeNavigate(()=>fixedStart('main'));
 fixedHome();$('session-summary-title').focus({preventScroll:true});quizReportHeight();
}
function fixedExport(){let value=fixedState;
 if(testStorage.mode==='local'&&(fixedBlocked||!fixedCurrent())){
   try{const raw=testStorage.freshItem(fixedKey);if(raw===null){alert('Aucune progression partagée à exporter. Recharge cette page.');return}value=JSON.parse(raw)}
   catch(_){alert('Impossible de lire la progression actuelle. Recharge cette page.');return}
 }
 const blob=new Blob([JSON.stringify(value,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='QPJB_parcours_fixe_interface.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
function fixedClearRevealMarkers(){try{const keys=Object.keys(localStorage).filter(k=>k.startsWith(fixedKey+':revealed:'));for(const k of keys)localStorage.removeItem(k)}catch(_){}}
function fixedReset(){return fixedAction(fixedResetNow)}
function fixedResetNow(){if(!confirm('Remettre uniquement le parcours fixe à zéro ? Exporte d’abord ton parcours et ton archive historique. Le quiz libre et les anciennes versions restent intacts.'))return;fixedError='';fixedSetRuntime(fixedRuntimeFor(fixedData.program));fixedState=fixedEngine.empty();if(!fixedSave())return;fixedClearRevealMarkers();exitSession();renderHomePlaceholder();stats();$('progress-export-status').textContent='Parcours remis à zéro.'}
function fixedDownloadObject(value,name){const blob=new Blob([JSON.stringify(value,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
function fixedMigrationNotice(){const el=$('fixed-migration-note'),button=$('fixed-legacy-export');if(!el||!button)return;const m=fixedState.migration?.summary;button.hidden=!m;el.textContent=m?m.kind+' : '+m.oldCourses+' cours historiques, '+m.oldReviews+' révisions générales historiques. '+m.transferredBlocks+' blocs repris dans le parcours fixe. '+(m.policy==='position'?m.oldErrorCards+' cartes en erreur reprises à la migration. ':'')+(m.transferredActive?m.transferredActive+' réponses de séance en cours reprises. ':'')+(m.stop||'')+' Export original conservé. Les autres réponses ne valident pas de blocs fixes.':'';}
function fixedInstall(){
 const cb=document.createElement('button'),cn=document.createElement('p');cb.id='fixed-concept-start';cb.type='button';cb.textContent='Travailler les notions →';cb.hidden=true;cb.setAttribute('aria-describedby','fixed-concept-note');cn.id='fixed-concept-note';cn.className='parcours-consolidation-note';cn.hidden=true;cn.setAttribute('role','status');
 $('parcours-catchup-wrap').append(cb,cn);cb.onclick=()=>quizFadeNavigate(()=>fixedStart('concept'));
 $('parcours-card').querySelector('h2').textContent='Mon parcours guidé';$('parcours-card').querySelector('p').textContent='V55 candidate (S1–S65) — 65 cours et 13 révisions générales. Une révision personnalisée est proposée à partir de cinq cartes en erreur.';
 for(const id of ['parcours-consolidation-wrap','parcours-consolidation-report','parcours-recommendations','durable-study'])$(id).hidden=true;
 $('progress-reset').textContent='Remise à zéro du parcours';$('progress-export').textContent='Exporter mon parcours (JSON)';
 const box=$('progress-export').parentNode,input=document.createElement('input'),btn=document.createElement('button');input.id='fixed-import-file';input.type='file';input.accept='.json,application/json';input.hidden=true;btn.id='fixed-import';btn.type='button';btn.textContent='Importer mon parcours';box.insertBefore(btn,$('progress-reset'));box.append(input);btn.onclick=()=>input.click();
 const migrationLabel=document.createElement('label');migrationLabel.textContent='Ancien parcours : ';const policy=document.createElement('select');policy.id='fixed-migration-policy';for(const [v,t] of [['position','Reprendre au niveau atteint (ancien historique séparé)'],['strict','Reprendre seulement les blocs identiques']]){const opt=document.createElement('option');opt.value=v;opt.textContent=t;policy.append(opt)}migrationLabel.append(policy);box.append(migrationLabel);const migNote=document.createElement('p');migNote.id='fixed-migration-note';migNote.setAttribute('role','status');box.append(migNote);const legacyBtn=document.createElement('button');legacyBtn.id='fixed-legacy-export';legacyBtn.type='button';legacyBtn.textContent='Exporter mon historique ancien';legacyBtn.hidden=true;legacyBtn.onclick=()=>{if(fixedState.migration)fixedDownloadObject(fixedState.migration.source,'QPJB_historique_ancien.json')};box.append(legacyBtn);
 input.onchange=async()=>{try{if(!input.files[0])return;$('progress-export-status').textContent='Import en cours…';const file=input.files[0];if(file.size>8*1024*1024)throw Error('Fichier trop volumineux (8 Mo maximum).');const raw=JSON.parse(await file.text());const imported=await fixedAction(()=>{let next,message;const runtime=fixedRuntimeForImport(raw);
 if(raw.schema==='QPJB_FIXE_INTERFACE_1'){next=runtime.migration.load(raw);message='Restaurer ce parcours fixe ? Exporte d’abord ta progression actuelle si tu souhaites la conserver.';}
 else{if(fixedError||fixedState.history.length||fixedState.active||fixedState.migration)throw Error('Exporte ton parcours fixe puis remets-le à zéro avant une migration. Aucun remplacement automatique.');next=runtime.migration.migrate(raw,raw.schema==='QPJB_FIXE_PROTO_1'?'strict':policy.value);const m=next.migration.summary;message=m.kind+' : '+m.oldCourses+' cours historiques, '+m.oldReviews+' révisions historiques. '+m.transferredBlocks+' blocs compatibles repris. '+(m.policy==='position'?m.historicalPosition+' positions antérieures non validées dans le programme fixe ; '+m.oldErrorCards+' cartes en erreur reprises. ':'')+(m.transferredActive?m.transferredActive+' réponses en cours reprises. ':'')+(m.stop||'')+' Les autres données restent archivées, pas de validation fictive. Pour un ancien parcours adaptatif, les identifiants sont comparés aux catalogues VP2/VP3 connus (le fichier ne certifie pas son catalogue source). Importer ?';}
 if(!confirm(message)){$('progress-export-status').textContent='Import annulé.';return;}fixedSetRuntime(runtime);fixedState=next;fixedError='';if(!fixedSave())return;fixedClearRevealMarkers();exitSession();renderHomePlaceholder();$('progress-export-status').textContent='Parcours restauré.'+(testStorage.mode==='local'?'':' Stockage de secours : exporte la progression.');});if(imported===false)$('progress-export-status').textContent='Import refusé : recharge la page avant de modifier la progression.';}catch(e){$('progress-export-status').textContent='Import refusé : '+String(e.message||e)}finally{input.value=''}};
 const notice=document.createElement('p');notice.id='fixed-storage-notice';notice.setAttribute('role','status');box.append(notice);const update=()=>{notice.textContent=testStorage.mode==='local'?'':'Stockage de secours ('+testStorage.mode+'). Exporte ton parcours avant de fermer.'};document.addEventListener('qpjb-test-storage-change',update);update();
 window.QPJBFixedPilot={migrationPreview:(raw,policy)=>fixedMigration.convert(raw,policy).summary,state:()=>JSON.parse(JSON.stringify(fixedState)),facts:()=>fixedEngine.facts(fixedState),plan:()=>JSON.parse(JSON.stringify(fixedProgram)),card:id=>fixedData.cards[id]?{...fixedData.cards[id],explain:fixedData.explanationOverrides[id]||fixedData.cards[id].explain}:undefined};
}

makeOptions();$('progress-reset').addEventListener('click',resetMyProgress);$('progress-export').addEventListener('click',exportMyProgress);$('parcours-dashboard').addEventListener('toggle',()=>quizReportHeight(),true);$('parcours-start').addEventListener('click',()=>quizFadeNavigate(startParcours));
$('parcours-catchup').addEventListener('click',()=>quizFadeNavigate(()=>startParcours('catchup')));$('parcours-consolidation').addEventListener('click',()=>quizFadeNavigate(()=>startParcours('consolidation')));$('new').addEventListener('click',()=>quizFadeNavigate(start));$('topic').addEventListener('change',()=>{updateLevelCounts();renderHomePlaceholder();stats()});$('mode').addEventListener('change',()=>{renderHomePlaceholder();stats()});$('selection-mode').addEventListener('change',()=>{renderHomePlaceholder();stats()});$('difficulty').addEventListener('change',()=>{updateLevelCounts();renderHomePlaceholder();stats()});$('back-home').addEventListener('click',()=>quizFadeNavigate(()=>{exitSession();renderHomePlaceholder();stats()}));
$('restart-session').addEventListener('click',()=>quizFadeNavigate(()=>sessionType==='fixed'?fixedStart():start()));

function installTestStorageNotice(){
 const el=document.createElement('aside');el.id='qpjb-test-storage-notice';el.setAttribute('role','status');
 el.style.cssText='max-width:520px;margin:12px auto;padding:12px 14px;border:1px solid #a68b57;border-radius:8px;background:#302a22;color:#f6e5bb;font:14px/1.45 system-ui,sans-serif;position:relative;z-index:10';
 const message=document.createElement('div');el.append(message);
 const controls=document.createElement('div');controls.style.cssText='display:flex;flex-wrap:wrap;gap:8px;margin-top:8px';el.append(controls);
 const save=document.createElement('button');save.type='button';save.textContent='Télécharger ma sauvegarde';controls.append(save);
 const restore=document.createElement('button');restore.type='button';restore.textContent='Restaurer une sauvegarde';controls.append(restore);
 const input=document.createElement('input');input.type='file';input.accept='.json,application/json';input.hidden=true;el.append(input);
 const detail=document.createElement('small');detail.style.display='block';el.append(detail);
 const update=()=>{el.hidden=testStorage.mode==='local';message.textContent=testStorage.mode==='session'?'Sauvegarde de secours dans cet onglet : tu peux poursuivre toutes les séances. Télécharge une sauvegarde avant de fermer Chrome.':'Sauvegarde navigateur indisponible : tu peux poursuivre toutes les séances en mémoire. Ne ferme ni ne recharge cet onglet sans télécharger une sauvegarde.';};
 save.onclick=()=>{try{const payload={schema:'QPJB_V51_TEST_BACKUP_V1',guidedState,saved};const blob=new Blob([JSON.stringify(payload)],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='QPJB_V51_sauvegarde_'+new Date().toISOString().replace(/[:.]/g,'-')+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);detail.textContent='Sauvegarde téléchargée.'}catch(e){detail.textContent='Export impossible : '+String(e.message||e)}};
 restore.onclick=()=>input.click();
 input.onchange=async()=>{try{const file=input.files[0];if(!file)return;const data=JSON.parse(await file.text());const isBackup=data?.schema==='QPJB_V51_TEST_BACKUP_V1',isReport=data?.format==='QPJB_PROGRESS_EXPORT_1'&&data?.storageKeys?.parcours==='qpjb-sef-parcours-01';const rawState=isBackup?data.guidedState:isReport?data.guidedV17:null;const rawSaved=isBackup?data.saved:isReport?data.quizQuestionHistory:null;if(!rawState||typeof rawState!=='object'||Array.isArray(rawState)||!rawSaved||typeof rawSaved!=='object'||Array.isArray(rawSaved))throw Error('Ce fichier ne contient pas une sauvegarde autonome complète.');const restored=revisionApi.load(rawState);if(isReport&&(!data.algorithmState||JSON.stringify(data.algorithmState)!==JSON.stringify(rawState.course)))throw Error('État de progression incohérent dans le rapport.');if(!confirm('Remplacer la progression actuelle par cette sauvegarde ?'))return;guidedState=restored;parcoursState=restored.course;saved=rawSaved;loadError=null;testStorage.setItem(saveKey,JSON.stringify(saved));saveParcours();exitSession();renderHomePlaceholder();stats();detail.textContent='Sauvegarde restaurée.'}catch(e){detail.textContent='Restauration impossible : '+String(e.message||e)}finally{input.value=''}};
 document.body.prepend(el);document.addEventListener('qpjb-test-storage-change',update);update();
 // Keep restore available on a fresh page even when local storage is operational.
 const reopen=document.createElement('button');reopen.type='button';reopen.textContent='Restaurer une sauvegarde de test V51';reopen.style.cssText='display:block;margin:10px auto;font-size:12px';reopen.onclick=()=>{el.hidden=false;input.click()};document.body.append(reopen);
}

fixedInstall();updateLevelCounts();renderHomePlaceholder();stats();
if(qpjbSpeculativeBoot)window.QPJBFixedActivateSpeculative=()=>{
 if(!fixedCurrent()||!testStorage.activateSpeculative())return false;
 delete window.QPJBFixedActivateSpeculative;return true;
};
if(quizEmbedded){
 const returnLink=document.getElementById('qpjb-quiz-return');
 returnLink?.addEventListener('click',event=>{
   event.preventDefault();
   window.parent.postMessage({type:'qpjb-quizz-exit'},location.origin);
 });
 if('ResizeObserver' in window)new ResizeObserver(quizReportHeight).observe(document.body);
 window.addEventListener('resize',quizReportHeight);
 quizParentMedia?.addEventListener('change',()=>{syncQuizScrollMode();quizReportHeight()});
 quizReportView();
 quizReportHeight();
 