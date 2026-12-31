/* BEGIN QPJB CONCEPT POLICY V2 — automatic, unannounced, fixed lot size. */
function fixedConceptPlanV2(planId,allowed,pendingIds,taught,last,maxLot=10){
 if(planId!==fixedConceptDataV1.planId||!allowed)return {ids:[],pairs:[]};
 const rows=fixedConceptDataV1.rows,pending=new Set(pendingIds);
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
/* END QPJB CONCEPT POLICY V2 */
