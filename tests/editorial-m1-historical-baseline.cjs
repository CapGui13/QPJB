'use strict';
// Reproduce the historical diagnostic on the frozen M1 base, not on a
// mutable reference; the V5 browser path is covered by the dedicated tests.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process');
const root=path.resolve(__dirname,'..'),base='792e0e31c26b291649e5e45f065bb828a9abd191';
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'qpjb-m1-base-')),work=path.join(dir,'base');
const git=(...args)=>cp.execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:24*1024*1024});
function campaign(cwd){
 const run=cp.spawnSync(process.execPath,['tests/durable-m6-campaign.cjs','pair','intermediaire','47','20'],{cwd,encoding:'utf8',maxBuffer:64*1024*1024});
 if(run.error)throw run.error;
 assert([0,2].includes(run.status),run.stderr||'Unexpected campaign exit '+run.status);
 const {result}=JSON.parse(run.stdout);
 return {status:run.status,review:result.comparison.map(c=>c.review),beforeViolations:result.before.violations,afterViolations:result.after.violations,comparison:result.comparison.map(c=>({review:c.review,commonTransfer:c.commonTransfer,crossSessionNewFamilyDelta:c.crossSessionNewFamilyDelta}))};
}
try{
 git('worktree','add','--detach',work,base);
 const baseline=campaign(work),candidate=campaign(root);
 console.log(JSON.stringify({base,baseline,candidate},null,2));
 assert.deepEqual(candidate,baseline,'Historical diagnostic changed relative to immediate base');
 console.log('PASS: identical historical diagnostic against frozen M1 base (including any pre-existing review flags).');
}finally{
 if(fs.existsSync(work))git('worktree','remove','--force',work);
 fs.rmSync(dir,{recursive:true,force:true});
}
