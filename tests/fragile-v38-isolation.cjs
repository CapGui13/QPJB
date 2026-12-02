'use strict';
// Counterfactual only: source is patched in memory (raw lab) or in an
// ephemeral Actions checkout (guided harness). No public option is enabled.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),key='quizz-parcours.js';
const replace=(src,anchor,next)=>{assert.equal(src.split(anchor).length,2,'Unique patch anchor: '+anchor);return src.replace(anchor,next)};
function targeted(src){
 const quota='const v38ReservedBefore=v38ReservedIds.size;';
 src=replace(src,quota,quota+'\n        let v38TargetedUsed=false;');
 const slot='const chosen=choose(ready,null,null,true);';
 return replace(src,slot,`// Experimental only: trade at most one previously successful optional
          // contrast for an eligible, spaced, new-family remediation.
          // Do not touch S3-S5, initial exposures, or the recovery loops.
          if(s>=5&&totalRecent>=20&&rate>=.70&&!v38TargetedUsed&&
             v38ReservedIds.size>v38ReservedBefore&&ready.length&&ready.every(q=>!weak(q)&&!due(q))){
            const history=exercises.filter(match).map(q=>latestExact.get(q.id)).filter(Boolean);
            const latest=Math.max(...history.map(r=>r.session));
            const passed=history.length&&history.filter(r=>r.session===latest).every(r=>!r.weak);
            if(passed){
              const remedy=pool.filter(q=>fresh(q)&&novelFamily(q)&&!ids.has(q.id)&&!families.has(family(q))&&
                e.seen.has(mOf(q).concept)&&!concepts[mOf(q).concept]&&oldConcept(q)>=2&&
                weak(q)&&mOf(q).stage<=1&&q.difficulty<=3&&!match(q));
              if(choose(remedy,'weakness',null,false)){
                v38TargetedUsed=true;
                const actual=selected.at(-1).exercise;
                console.error('V38_TARGETED '+JSON.stringify({session:s+1,slot:index,id:actual.id,
                  concept:mOf(actual).concept,rate,totalRecent}));
                continue;
              }
            }
          }
          `+slot);
}
function blanket(src){
 const anchor='function start(state,exercises,options={}){';
 return replace(src,anchor,anchor+'\n    options={...options,v38FragileBudget:true};');
}
const [mode,name='faible',rawSeed='47']=process.argv.slice(2);
if(mode==='patch'){
 const file=path.join(root,key);
 fs.writeFileSync(file,targeted(fs.readFileSync(file,'utf8')));
}else if(mode==='guided-check'){
 const before=JSON.parse(fs.readFileSync(path.join(root,'v38-isolation/baseline.json')));
 const after=JSON.parse(fs.readFileSync(path.join(root,'v38-isolation/candidate.json')));
 if(name!=='fragile')assert.deepEqual(after.events,before.events,'Non-target guided trajectory changed');
}else if(mode==='raw'){
 const {paths,pair}=require('./durable-m6-campaign.cjs');
 const seed=Number(rawSeed),horizon=180,reference='9a192ed2c9f9171f8028d18e9feacbc656403d4d';
 const git=args=>cp.execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:24*1024*1024});
 const moduleName=p=>/^quizz-.*\.js$/.test(p)||p==='parcours-recommandations.js';
 const refPaths=[...new Set([...paths,...git(['ls-tree','--name-only',reference]).trim().split('\n').filter(moduleName)])];
 const livePaths=[...new Set([...paths,...fs.readdirSync(root).filter(moduleName)])];
 const ref=Object.fromEntries(refPaths.map(p=>[p,git(['show',reference+':'+p])]));
 const live=Object.fromEntries(livePaths.map(p=>[p,fs.readFileSync(path.join(root,p),'utf8')]));
 const cap={...live,[key]:blanket(live[key])},candidate={...live,[key]:targeted(live[key])};
 const dir=path.join(root,'v38-isolation');fs.mkdirSync(dir,{recursive:true});
 function compare(label,b,a){
  const traces=[],old=console.error;
  let result;
  console.error=(...args)=>{if(typeof args[0]==='string'&&args[0].startsWith('V38_TARGETED '))traces.push(JSON.parse(args[0].slice(13)));else old(...args)};
  try{result=pair(b,a,name,seed,horizon)}finally{console.error=old}
  const first=result.before.events.findIndex((e,i)=>JSON.stringify(e.ids)!==JSON.stringify(result.after.events[i]?.ids));
  const summary={label,name,seed,horizon,firstDifferentDeck:first<0?null:first+1,
   violations:{before:result.before.violations,after:result.after.violations},crossResume:result.crossResume,
   interventions:traces,checkpoints:result.comparison.map((r,i)=>({session:r.session,review:r.review,deltas:r.deltas,
    transfer:[result.before.checkpoints[i].crossSessionNewFamily,result.after.checkpoints[i].crossSessionNewFamily],
    retention30:[result.before.checkpoints[i].retention30,result.after.checkpoints[i].retention30]}))};
  fs.writeFileSync(path.join(dir,label+'.json'),JSON.stringify(summary,null,2));
  fs.writeFileSync(path.join(dir,label+'-detail.json'),JSON.stringify(result));
  console.log(JSON.stringify(summary,null,2));
  return summary;
 }
 const baseline=compare('v37-v38-default',ref,live);
 const previous=compare('v38-default-blanket',live,cap);
 const trial=compare('v38-default-targeted',live,candidate);
 const total=compare('v37-targeted',ref,candidate);
 // Never weaken existing historical guardrails. Baseline/blanket are diagnostics.
 const fails=x=>x.violations.before.length||x.violations.after.length||x.checkpoints.some(r=>r.review.length);
 if(fails(trial)||fails(total))process.exitCode=2;
 if(name==='autonome'&&(trial.interventions.length||trial.firstDifferentDeck!==null))process.exitCode=2;
}else throw Error('Usage: patch | guided-check PROFILE | raw PROFILE SEED');
