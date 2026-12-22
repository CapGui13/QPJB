'use strict';
// Domain routing is additive to the legacy classifier; never a shortcut
// around the attested base or static integrity gate.
const assert=require('node:assert/strict');
const {git,ancestor}=require('./ci-publication-state.cjs');
const {routineRange}=require('./ci-routine.cjs');
const BIDDING=1,RESILIENCE=2,BOTH=BIDDING|RESILIENCE;
const SESSION=/^(?:Séance [0-9]+-[0-9]{2}(?: Mumu)?|SDE (?:Jan|Feb|Fév|Mar|Apr|Avr|May|Mai|Jun|Juin|Jul|Aug|Aoû|Sep|Sept|Oct|Nov|Dec|Déc) [0-9]{2})\//;
function pathDomains(p){
 if(/^(?:entrainement\/|tests\/training-|tests\/qpjb-original-bidding-diagnostic\.cjs$)/.test(p))return BIDDING;
 if(/^(?:index\.html$|service-worker\.js$|site-update\.js$|qpjb-.*\.css$|scripts\/build_(?:public_site|catalogue)\.py$|scripts\/ci-|tests\/ci-|tests\/lot4-interface\.cjs$|\.github\/workflows\/|AGENTS\.md$)/.test(p))return BOTH;
 if(/^(?:quizz|qpjb-fixed-|qpjb-progress-backup|parcours-recommandations|v55-src\/|tests\/(?:v55-|quizz-|qpjb-progress-backup|post-audit-resilience|lot3-offline-performance|site-update|document-media-cache|cache-revalidation|qpjb-offline-diagnostics))/.test(p))return RESILIENCE;
 if(SESSION.test(p)||/^Docs\/[^/]+\.(?:png|jpe?g|gif|webp)$/i.test(p)||p==='config.json')return 0;
 // Do not infer safety from a filename we don't know. The old classifier
 // may independently prove DOC_ONLY or QUICK, in which case no browser is needed.
 return null;
}
function changedPaths(base,head){
 return git(['diff','--name-only','--no-renames','-z',base,head]).split('\0').filter(Boolean);
}
function cumulativeDomains(base,head,legacyLevel){
 assert(ancestor(base,head),'Invalid domain range');
 // Same narrow, already validated routine QCM contract: no changes in answer,
 // code or IDs. Do not turn a pure correction of text into a full browser run.
 const routine=routineRange(base,head);
 if(routine?.length&&routine.every(r=>r.scope==='qcm'))return 0;
 const first=git(['rev-list','--first-parent','--reverse',base+'..'+head]).trim().split('\n').filter(Boolean);
 if(first.length&&git(['rev-parse',first[0]+'^1']).trim()!==base)return BOTH;
 const rows=git(['rev-list','--topo-order','--reverse','--parents',base+'..'+head]).trim().split('\n').filter(Boolean);
 if(rows.length>128)return BOTH;
 const paths=new Set(changedPaths(base,head));
 for(const row of rows){
  const [commit,parent]=row.split(' ');
  if(!parent)return BOTH;
  for(const p of changedPaths(parent,commit))paths.add(p);
 }
 let mask=0;
 for(const p of paths){
  const bits=pathDomains(p);
  if(bits===null){
   if(['FULL','TARGETED'].includes(legacyLevel))return BOTH;
  }else mask|=bits;
 }
 return mask;
}
function domainLevel(mask,legacy){
 assert([0,1,2,3].includes(mask),'Unknown domain mask');
 return mask===BOTH?'DOMAINS':mask===BIDDING?'BIDDING':mask===RESILIENCE?'RESILIENCE':legacy==='FULL'?'TARGETED':legacy;
}
module.exports={BIDDING,RESILIENCE,BOTH,pathDomains,cumulativeDomains,domainLevel};
