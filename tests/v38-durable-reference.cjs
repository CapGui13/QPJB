'use strict';
// A separate apples-to-apples diagnostic on the historical durable lab.
// Keep its raw catalogue, model, invariants and review thresholds unchanged.
// This is NOT a replay of the public guided V17/65-session UI.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const {paths,pair}=require('./durable-m6-campaign.cjs');
const root=path.join(__dirname,'..');
const reference='9a192ed2c9f9171f8028d18e9feacbc656403d4d';
const [name='intermediaire',rawSeed='47',rawHorizon='180',mode='default']=process.argv.slice(2);
if(!['default','fragile-budget'].includes(mode))throw Error('Unknown diagnostic mode');
const seed=Number(rawSeed),horizon=Number(rawHorizon);
const git=args=>cp.execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:24*1024*1024});
const moduleName=p=>/^quizz-.*\.js$/.test(p)||p==='parcours-recommandations.js';
const beforePaths=[...new Set([...paths,...git(['ls-tree','--name-only',reference]).trim().split('\n').filter(moduleName)])];
const afterPaths=[...new Set([...paths,...fs.readdirSync(root).filter(moduleName)])];
const before=Object.fromEntries(beforePaths.map(p=>[p,git(['show',reference+':'+p])]));
const after=Object.fromEntries(afterPaths.map(p=>[p,fs.readFileSync(path.join(root,p),'utf8')]));
if(mode==='fragile-budget'){
 // Inject only the test option into the candidate's actual start call.
 // The pinned reference, historical model and all pair guards are unchanged.
 const key='quizz-parcours.js',anchor='function start(state,exercises,options={}){';
 if(after[key].split(anchor).length!==2)throw Error('Exact start instrumentation anchor');
 after[key]=after[key].replace(anchor,anchor+'\n    options={...options,v38FragileBudget:true};');
}
const result=pair(before,after,name,seed,horizon);
const summary={reference,name,seed,horizon,mode,rawCatalogue:[result.before.availableIds,result.after.availableIds],
 crossResume:result.crossResume,violations:{before:result.before.violations,after:result.after.violations},
 checkpoints:result.comparison.map((r,i)=>{
  const a=result.before.checkpoints[i],b=result.after.checkpoints[i];
  return {session:r.session,review:r.review,deltas:r.deltas,transfer:[a.crossSessionNewFamily,b.crossSessionNewFamily],
   retention30:[a.retention30,b.retention30],commonTransfer:r.commonTransfer?{n:r.commonTransfer.n,delta:r.commonTransfer.delta}:null};
 })};
fs.writeFileSync(path.join(root,'v38-durable-detail.json'),JSON.stringify(result,null,2));
console.log(JSON.stringify(summary,null,2));
if(result.before.violations?.length||result.after.violations?.length||result.comparison.some(r=>r.review.length))process.exitCode=2;
