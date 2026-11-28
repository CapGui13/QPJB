'use strict';
// Preserve the red historical alert. Compare the candidate with the immediate editorial
// base on identical seeds, then report actual coverage lost against the historical reference.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process');
const root=path.resolve(__dirname,'..'),prior='99f88cd62854b88309a070425b0051231aca1327',historical='d3f606ffe52e6b9183a45d0ec58e6c2a9b3a92e7';
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'qpjb-m7-f-')),work=path.join(tmp,'prior');
const git=(...args)=>cp.execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:24*1024*1024});
function pair(cwd,h){const r=cp.spawnSync(process.execPath,['tests/durable-m6-campaign.cjs','pair','intermediaire','47',String(h)],{cwd,encoding:'utf8',maxBuffer:64*1024*1024});if(r.error)throw r.error;assert([0,2].includes(r.status),r.stderr);return {status:r.status,...JSON.parse(r.stdout).result};}
function semantic(cwd,r){const fields=['session','day','ids','families','concepts','themes','proof','independent','help','wrong','skipped','corrected','transferProof','crossSessionNewFamily','ineligible','duplicates','short','variety','debt','coreDebt','pending','medianRecall','resumes','exports','latent','retention7','retention30','unseenFamilyProbe','transferN','probeN','learnedConcepts'];
 const trajectory=t=>({events:t.events,violations:t.violations,checkpoints:t.checkpoints.map(c=>Object.fromEntries(fields.map(k=>[k,c[k]])))});
 return {status:r.status,before:trajectory(r.before),after:trajectory(r.after),comparison:r.comparison,crossResume:r.crossResume};
}
const parse=h=>JSON.parse(h.match(/<script id="training-data" type="application\/json">([\s\S]*?)<\/script>/)[1]).exercises;
const hm={exports:{}};new Function('module','require',git('show',historical+':quizz-prerequis.js'))(hm,require);
const cm=require('../quizz-prerequis.js');
function coverage(t,ex,meta){const map=new Map(ex.map(q=>[q.id,q]));const ids=t.events.filter(e=>e.s<=20).flatMap(e=>e.ids);return {concepts:[...new Set(ids.map(id=>meta.byId[id].concept))].sort(),themes:[...new Set(ids.map(id=>map.get(id).theme))].sort()};}
const diff=(a,b)=>a.filter(x=>!b.includes(x));
try{
 git('worktree','add','--detach',work,prior);
 for(const h of [20,180]){
  const a=pair(work,h),b=pair(root,h);
  assert.deepEqual(semantic(work,a),semantic(root,b),'M7-F changed deterministic longitudinal behaviour at S'+h);
  const x=b.before.checkpoints.find(c=>c.session===20),y=b.after.checkpoints.find(c=>c.session===20);
  assert(x&&y,'Missing S20 checkpoint');
  const first=b.before.events.findIndex((e,i)=>JSON.stringify(e.ids)!==JSON.stringify(b.after.events[i].ids));
  const bc=coverage(b.before,parse(git('show',historical+':quizz.html')),hm.exports),ac=coverage(b.after,parse(fs.readFileSync(path.join(root,'quizz.html'),'utf8')),cm);
  console.log(JSON.stringify({horizon:h,status:b.status,firstDifferentHistoricalDeck:first<0?null:first+1,S20:{concepts:{before:x.concepts,after:y.concepts,lost:diff(bc.concepts,ac.concepts),gained:diff(ac.concepts,bc.concepts)},themes:{before:x.themes,after:y.themes,lost:diff(bc.themes,ac.themes),gained:diff(ac.themes,bc.themes)},review:b.comparison.find(c=>c.session===20)?.review},allAlerts:b.comparison.map(c=>({session:c.session,review:c.review})),violations:{before:b.before.violations,after:b.after.violations}},null,2));
 }
 console.log('PASS M7-F delta: historical alerts unchanged compared with 99f88cd at S20 and S180; not a pass of historical-reference.');
}finally{if(fs.existsSync(work))git('worktree','remove','--force',work);fs.rmSync(tmp,{recursive:true,force:true});}
