'use strict';
// Exact same durable guard and reference as v38-durable-reference.
// Compare orthogonal source bundles; hybrid bundles are diagnosis only.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),assert=require('node:assert/strict');
const {paths,pair}=require('./durable-m6-campaign.cjs');
const root=path.join(__dirname,'..');
const reference='9a192ed2c9f9171f8028d18e9feacbc656403d4d';
const [name,rawSeed,mode]=process.argv.slice(2);
assert(['engine-only','other-only'].includes(mode));
const seed=Number(rawSeed),horizon=180;
const git=args=>cp.execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:24*1024*1024});
const moduleName=p=>/^quizz-.*\.js$/.test(p)||p==='parcours-recommandations.js';
const beforePaths=[...new Set([...paths,...git(['ls-tree','--name-only',reference]).trim().split('\n').filter(moduleName)])];
const afterPaths=[...new Set([...paths,...fs.readdirSync(root).filter(moduleName)])];
const before=Object.fromEntries(beforePaths.map(p=>[p,git(['show',reference+':'+p])]));
const after=Object.fromEntries(afterPaths.map(p=>[p,fs.readFileSync(path.join(root,p),'utf8')]));
const key='quizz-parcours.js';
assert.notEqual(before[key],after[key],'engine actually differs');
const candidate=mode==='engine-only'?{...before,[key]:after[key]}:{...after,[key]:before[key]};
const changed=Object.keys(candidate).filter(k=>candidate[k]!==before[k]);
console.error('BUNDLE '+JSON.stringify({mode,name,seed,changed}));
const result=pair(before,candidate,name,seed,horizon);
const summary={reference,name,seed,mode,changed,crossResume:result.crossResume,violations:{before:result.before.violations,after:result.after.violations},checkpoints:result.comparison.map((r,i)=>{
 const a=result.before.checkpoints[i],b=result.after.checkpoints[i];
 return {session:r.session,review:r.review,deltas:r.deltas,transfer:[a.crossSessionNewFamily,b.crossSessionNewFamily],retention30:[a.retention30,b.retention30]};
})};
fs.writeFileSync('v38-diagnosis-detail.json',JSON.stringify(result,null,2));
console.log(JSON.stringify(summary,null,2));
if(result.before.violations?.length||result.after.violations?.length||result.comparison.some(r=>r.review.length))process.exitCode=2;
