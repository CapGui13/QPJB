/* BEGIN QPJB CONCEPT POLICY V3 — automatic, unannounced, fixed lot size. */
const fixedConceptDataV3={planId:fixedConceptDataV1.planId,rows:{...fixedConceptDataV1.rows,...{"SEF-N124-1":["rebid.regular_zone","cas-176",5,2,29],"SEF-044-1":["rebid.regular_zone","cas-044",6,2,30],"SEF-045-1":["rebid.regular_zone","cas-045",6,3,44],"SEF-N119-2":["rebid.regular_zone","cas-171",6,3,81],"SEF-V410-008":["rebid.regular_zone","v410-008",5,3,84],"SEF-N120-1":["rebid.regular_zone","cas-172",6,3,262],"SEF-Q685-A-100":["rebid.regular_zone","reviewed:SEF-Q685-A-100",6,2,483],"SEF-V49-036":["rebid.repeat_strength_length","v49-036",4,2,26],"SEF-048-1":["rebid.repeat_strength_length","cas-048",5,2,27],"SEF-V410-004":["rebid.repeat_strength_length","v410-004",6,2,28],"SEF-V411-003":["rebid.repeat_strength_length","v411-003",6,3,45],"SEF-V421-001":["rebid.repeat_strength_length","v421-cas-001",7,3,85],"SEF-050-2":["rebid.repeat_strength_length","cas-050",7,2,253],"SEF-Q400-A-055":["rebid.repeat_strength_length","reviewed:SEF-Q400-A-055",5,2,484],"SEF-Q400-A-056":["rebid.repeat_strength_length","reviewed:SEF-Q400-A-056",7,2,485],"SEF-V411-006":["rebid.raise_fit_zone","v411-006",6,2,32],"SEF-V49-021":["rebid.raise_fit_zone","v49-021",6,2,37],"SEF-Q685-A-108":["rebid.raise_fit_zone","reviewed:SEF-Q685-A-108",6,2,486],"SEF-L20-001":["rebid.2over1_minimax","LOT20-2026-11-13-001",105,5,248],"SEF-Q26-M3-003":["rebid.2over1_minimax","QUALITE-M3-003",38,4,249],"SEF-016-1":["response.minor_major_priority","cas-016",1,1,12],"SEF-N028-2":["response.minor_major_priority","cas-084",1,2,36],"SEF-Q400-A-026":["response.minor_major_priority","reviewed:SEF-Q400-A-026",1,1,487],"SEF-022-1":["response.minor_sa_zone","cas-022",1,1,10],"V2-M1-027":["response.minor_sa_zone","reserve-20261125-v2-m1-sa-naturel-manche",1,2,25],"SEF-N045-1":["response.minor_new_suit_two","cas-101",1,2,20],"SEF-V410-022":["response.major_one_over_one","v410-022",2,1,13],"SEF-Q400-A-036":["response.major_one_over_one","reviewed:SEF-Q400-A-036",2,1,488],"SEF-N074-1":["response.major_two_over_one","cas-130",2,2,17],"SEF-N076-2":["response.major_two_over_one","cas-132",2,2,18],"SEF-Q26-M1-012":["response.major_two_over_one","QUALITE-20261125-M1-012",2,3,19],"SEF-Q400-A-041":["response.major_two_over_one","reviewed:SEF-Q400-A-041",2,2,489],"SEF-Q400-A-039":["response.major_two_over_one","reviewed:SEF-Q400-A-039",2,2,490],"SEF-V45-009":["strong_2d.no_ace_quality","v45-cas-009",100,3,230],"SEF-V475-001":["strong_2d.no_ace_quality","v475-2k-sans-as-8h",100,3,234],"SEF-V475-002":["strong_2d.no_ace_quality","v475-2k-deux-rois",100,4,235],"V2-M6-016":["strong_2d.no_ace_quality","reserve-v2-m6-relais-deux-rois",100,4,236],"SEF-V45-010":["strong_2d.one_ace_identity","v45-cas-010",100,3,231],"SEF-V45-011":["strong_2d.one_ace_identity","v45-cas-011",100,3,232],"SEF-V45-012":["strong_2d.one_ace_identity","v45-cas-012",100,3,233],"SEF-V475-003":["strong_2d.two_ace_category","v475-2k-deux-as-couleur",100,4,241],"V2-M6-018":["strong_2d.two_ace_category","reserve-v2-m6-relais-deux-as-noirs-mineurs",100,4,242],"SEF-V475-005":["strong_2d.two_ace_category","v475-2k-deux-as-melanges",100,4,243]}}};
function fixedConceptPlanV3(planId,allowed,pendingIds,taught,last,maxLot=10){
 if(planId!==fixedConceptDataV3.planId||!allowed)return {ids:[],pairs:[]};
 const rows=fixedConceptDataV3.rows,pending=new Set(pendingIds);
 const size=Math.min(maxLot,pendingIds.length);
 // Do not announce adaptation indirectly by changing the advertised number
 // of questions. Never insert an analogue where it cannot be spaced.
 if(size<4)return {ids:[],pairs:[]};
 const alternatives=id=>{
   const r=rows[id];
   if(!r)return [];
   return [...taught].filter(other=>{
     const m=rows[other];
     return other!==id&&!pending.has(other)&&m&&m[0]===r[0]&&m[2]===r[2]&&m[1]!==r[1]&&m[4]!==r[4]&&m[3]<=r[3];
   }).sort((a,b)=>(last.get(a)||0)-(last.get(b)||0)||(a<b?-1:a>b?1:0));
 };
 // At most a third of the unchanged lot is devoted to analogues (three
 // maximum). All remaining slots retest the oldest pending cards; an
 // omitted error remains pending. Earlier errors cannot be bypassed
 // merely because a later one has an eligible analogue.
 for(let k=Math.min(3,Math.max(1,Math.floor(size/3)));k>=1;k--){
   const sources=pendingIds.slice(0,size-k),distinct=[],rest=[],concepts=new Set(),pairs=[],used=new Set();
   for(const id of sources){const c=rows[id]?.[0];if(c&&!concepts.has(c)){concepts.add(c);distinct.push(id)}else rest.push(id);}
   for(const source of [...distinct,...rest]){
     if(pairs.length===k)break;
     const analogue=alternatives(source).find(q=>!used.has(q));
     if(!analogue)continue;
     used.add(analogue);pairs.push({source,analogue,concept:rows[source][0]});
   }
   if(pairs.length!==k)continue;
   const earlier=new Map(pairs.map(p=>[p.source,p.analogue]));
   const later=new Set(pairs.map(p=>p.analogue));
   const observed=[...last.values()].reduce((a,b)=>Math.max(a,b),0);
   const salt=planId+'|'+observed+'|'+pendingIds.join('|');
   // Stable state-specific ordering, independent of Math.random or locale.
   const score=id=>{let h=2166136261;for(const c of salt+'|'+id)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
   const pool=[...sources,...later],scores=new Map(pool.map(id=>[id,score(id)]));pool.sort((a,b)=>scores.get(a)-scores.get(b)||(a<b?-1:a>b?1:0));
   // Put two intervening questions between each analogue and its source.
   // The analogue comes first so the previous corrective text cannot
   // directly supply its answer. Bounded backtracking is deterministic.
   const path=[],position=new Map(),remaining=new Set(pool);let visits=0;
   function place(){
     if(!remaining.size)return true;
     if(++visits>6000)return false;
     const i=path.length;
     for(const id of pool){
       if(!remaining.has(id))continue;
       const a=earlier.get(id);
       if(a&&(!position.has(a)||i-position.get(a)<3))continue;
       if(later.has(id)&&i+3>=size)continue;
       remaining.delete(id);position.set(id,i);path.push(id);
       if(place())return true;
       path.pop();position.delete(id);remaining.add(id);
     }
     return false;
   }
   if(place())return {ids:path,pairs};
 }
 return {ids:[],pairs:[]};
}
/* END QPJB CONCEPT POLICY V3 */
