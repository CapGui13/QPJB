'use strict';
// Four controlled combinations, all on the same V38 source. No changes
// outside the temporary checkout; no test-specific runtime behaviour.
const fs=require('node:fs'),assert=require('node:assert/strict');
const modes=['trio','essential-plus','swap-strict','swap-flex'];
function patch(src,mode){
 assert(modes.includes(mode),'Unknown combination '+mode);
 const replace=(anchor,next)=>{assert.equal(src.split(anchor).length,2,'Unique patch anchor '+anchor);src=src.replace(anchor,next)};
 const reserve='// These ID groups are semantically reviewed alternatives, not fixed decks.\n      if(program){';
 const condition=mode==='trio'?'[6,7].includes(s)':mode==='essential-plus'?'[2,3,6,7,24].includes(s)':'[6,7,24].includes(s)';
 replace(reserve,reserve.replace('if(program){','if(program&&('+condition+')){'));
 // Retain independently passing early redundancy filter and S61 repair.
 // Leave the separate, not individually certified plan additions out.
 replace('const v38PlanExtras=program?({','const v38PlanExtras=false?({');
 if(mode.startsWith('swap-')){
 const anchor='    // V38 release: the individually reviewed S61 misplaced reminder.';
 replace(anchor,`    // S3/S4: first build the full native lesson. Cover missing semantic
    // decisions by replacing redundant slots, not taking additional slots.
    // Keep every already covered required contrast and exact error recall.
    if(program&&[2,3].includes(s)&&final.length===limit){
      const flexible=${mode==='swap-flex'};
      const ans=(concept,re)=>q=>mOf(q).concept===concept&&re.test(bid(q));
      const firstSA=q=>mOf(q).concept==='sa1.seuil'&&q.auction[0]?.startsWith('Partenaire : 1SA')&&q.shape[0]<4&&q.shape[1]<4;
      const slots=s===2?[ans('majeur.soutien',/^Passe$/),ans('majeur.soutien',/^2[♥♠]$/),ans('majeur.soutien',/^3[♥♠]$/),ans('fit.2sa',/^2SA$/)]:
        [q=>firstSA(q)&&bid(q)==='Passe',q=>firstSA(q)&&bid(q)==='2SA',q=>firstSA(q)&&bid(q)==='3SA',
          q=>q.id==='SEF-EDITORIAL-S4-V16-MIN',q=>q.id==='SEF-EDITORIAL-S4-V16-MAX'];
      const covers=(deck,match)=>deck.some(v=>match(v.exercise));
      for(const [slot,match] of slots.entries()){
        if(covers(final,match))continue;
        const alternatives=pool.filter(q=>match(q)&&fresh(q)&&novelFamily(q)&&!calendarEarly.has(q.id)&&
          !evaluate(q,state,e,options).reasons.length&&!final.some(v=>v.exercise.id===q.id||family(v.exercise)===family(q)));
        alternatives.sort((a,b)=>a.difficulty-b.difficulty||score(b,classify(b))-score(a,classify(a))||a.id.localeCompare(b.id));
        let changed=false;
        for(const q of alternatives){
          const indices=final.map((v,i)=>({v,i})).filter(({v,i})=>{
            const old=v.exercise,sameConcept=mOf(old).concept===mOf(q).concept;
            if(v.reason==='rappel_erreur_aide'||v38ReservedIds.has(old.id)||due(old)||bad(old)||
               old.theme!==q.theme||openingPass(old)!==openingPass(q)||q.difficulty>old.difficulty)return false;
            if(!sameConcept&&(!flexible||weak(old)||classify(old)!==classify(q)))return false;
            if(weak(old)&&(!flexible||!sameConcept||!weak(q)))return false;
            // Do not lose the last exposure to any previous required slot.
            if(slots.some(p=>p(old)&&!p(q)&&!final.some((v,j)=>j!==i&&p(v.exercise))))return false;
            // Same-concept replacement keeps the curriculum/weakness bucket.
            // Cross-concept replacements require another card for that old concept.
            return sameConcept||final.some((v,j)=>j!==i&&mOf(v.exercise).concept===mOf(old).concept);
          }).sort((a,b)=>Number(mOf(b.v.exercise).concept===mOf(q).concept)-Number(mOf(a.v.exercise).concept===mOf(q).concept)||
            Number(fresh(b.v.exercise))-Number(fresh(a.v.exercise))||b.i-a.i);
          for(const {v,i} of indices){
            const cat=classify(q),isAlternate=cat==='maintenance'&&e.seen.has(mOf(q).concept);
            const trial=final.map((x,j)=>j===i?{...x,exercise:q,kind:isAlternate?'revision':'nouveau',
              reason:isAlternate?'rappel_nouvelle_situation':cat==='weakness'?'renforcement_lacune':cat==='transfer'?'transfert_contexte':'nouveau_qcm'}:x);
            const ordered=logicalOrder(trial,state).map(x=>x.exercise);
            if(new Set(ordered.map(x=>x.id)).size!==limit||new Set(ordered.map(family)).size!==limit||
               !passOrderOK(ordered,s)||!learningOrderOK(ordered,state))continue;
            final=trial;changed=true;
            reportDecision({session:s+1,v38Slot:slot,covered:true,oldId:v.exercise.id,id:q.id,swap:true});
            break;
          }
          if(changed)break;
        }
        if(!changed)reportDecision({session:s+1,v38Slot:slot,covered:false,eligible:alternatives.length,swap:true});
      }
    }
`+anchor);
 }
 return src;
}
if(require.main===module){
 const [mode,source]=process.argv.slice(2);
 const file='quizz-parcours.js';
 fs.writeFileSync(file,patch(fs.readFileSync(source||file,'utf8'),mode));
}
module.exports={patch,modes};
