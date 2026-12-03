'use strict';
// A test-only factorial ablation of three suspect changes in raw engine calls.
// No source file, answer, model, catalogue or historical threshold is rewritten.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),assert=require('node:assert/strict');
const {paths,pair}=require('./durable-m6-campaign.cjs');
const root=path.resolve(__dirname,'..'),[name,rawSeed,rawHorizon,mode='default']=process.argv.slice(2);
const seed=Number(rawSeed),horizon=Number(rawHorizon);
const publicSha='557d139c53b11d269610486e7ee99304ea6d05f1';
const git=args=>cp.execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:24*1024*1024});
const moduleName=p=>/^quizz-.*\.js$/.test(p)||p==='parcours-recommandations.js';
const before=Object.fromEntries([...new Set([...paths,...git(['ls-tree','--name-only',publicSha]).trim().split('\n').filter(moduleName)])].map(p=>[p,git(['show',publicSha+':'+p])]));
const after=Object.fromEntries([...new Set([...paths,...fs.readdirSync(root).filter(moduleName)])].map(p=>[p,fs.readFileSync(path.join(root,p),'utf8')]));
const source=after['quizz-parcours.js'],publicSource=before['quizz-parcours.js'];
const start='function start(state,exercises,options={}){';
const calendar=/    \/\/ V39: align only the explicitly scheduled S7\/S8 elementary Stayman\n[\s\S]*?return \{\.\.\.m,minSession:v39Calendar\};\n/;
assert.equal(source.split(start).length,2);
assert.equal([...source.matchAll(new RegExp(calendar.source,'g'))].length,1);
assert(!publicSource.includes('const v39Calendar='));
const lab=require('../quizz-durable-m6-lab.js');
const overrides=mode==='half'?{half:lab.PROFILES[name].half*.5}:{};
assert(['default','half'].includes(mode));
const outDir=path.join(root,'ablation');fs.mkdirSync(outDir,{recursive:true});
const rows=[];
for(let mask=0;mask<8;mask++){
 const labels=[...(mask&1?['V39 choix']:[]),...(mask&2?['V40 pertinence']:[]),...(mask&4?['V39 calendrier']:[])];
 let variant=source;
 if(mask&3)variant=variant.replace(start,start+'\n    options={...options,'+(mask&1?'v39EarlyReview:false,':'')+(mask&2?'v40Relevance:false,':'')+'};');
 if(mask&4)variant=variant.replace(calendar,'');
 const p=pair(before,{...after,'quizz-parcours.js':variant},name,seed,horizon,{overrides});
 assert(p.crossResume.checked);
 const comparable=r=>({events:r.events,checkpoints:r.checkpoints,violations:r.violations});
 const exact=JSON.stringify(comparable(p.before))===JSON.stringify(comparable(p.after));
 const summary={mask,disabled:labels,exact,violations:{before:p.before.violations,after:p.after.violations},
   checkpoints:p.comparison.map((c,i)=>({session:c.session,review:c.review,deltas:c.deltas,transfer:[p.before.checkpoints[i].crossSessionNewFamily,p.after.checkpoints[i].crossSessionNewFamily],commonTransfer:c.commonTransfer?.delta??null}))};
 fs.writeFileSync(path.join(outDir,'mask-'+mask+'.json'),JSON.stringify(p));
 rows.push(summary);
}
console.log(JSON.stringify({reference:publicSha,name,seed,horizon,mode,rows},null,2));
