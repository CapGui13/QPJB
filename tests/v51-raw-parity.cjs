'use strict';
// Same model, same pinned public reference, exact trajectory rather than just alert count.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),assert=require('node:assert/strict');
const {paths,pair}=require('./durable-m6-campaign.cjs');
const root=path.resolve(__dirname,'..'),[name,rawSeed,rawHorizon,mode='default']=process.argv.slice(2);
const seed=Number(rawSeed),horizon=Number(rawHorizon),ref='557d139c53b11d269610486e7ee99304ea6d05f1';
const git=args=>cp.execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:24*1024*1024});
const moduleName=p=>/^quizz-.*\.js$/.test(p)||p==='parcours-recommandations.js';
const before=Object.fromEntries([...new Set([...paths,...git(['ls-tree','--name-only',ref]).trim().split('\n').filter(moduleName)])].map(p=>[p,git(['show',ref+':'+p])]));
const after=Object.fromEntries([...new Set([...paths,...fs.readdirSync(root).filter(moduleName)])].map(p=>[p,fs.readFileSync(path.join(root,p),'utf8')]));
const lab=require('../quizz-durable-m6-lab.js'),overrides=mode==='half'?{half:lab.PROFILES[name].half*.5}:{};
const r=pair(before,after,name,seed,horizon,{overrides});
assert.deepEqual(r.before.events,r.after.events,'legacy trajectory changed');
assert.deepEqual(r.before.violations,r.after.violations);
assert.equal(r.after.violations.length,0);
for(const c of r.comparison){assert.equal(c.review.length,0,'legacy alert '+c.session);assert(Object.values(c.deltas).every(v=>v===0),'metric delta '+c.session);assert.equal(c.crossSessionNewFamilyDelta,0);}
console.log(JSON.stringify({name,seed,horizon,mode,events:r.before.events.length,checkpoints:r.comparison.map(c=>({session:c.session,deltas:c.deltas,review:c.review})),crossResume:r.crossResume},null,2));
