'use strict';
// Controlled ablations of the actual V38 selection changes. All edits below
// apply only to in-memory source strings, not to the public engine or catalogue.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),assert=require('node:assert/strict');
const {paths,pair}=require('./durable-m6-campaign.cjs');
const root=path.join(__dirname,'..'),key='quizz-parcours.js';
const reference='9a192ed2c9f9171f8028d18e9feacbc656403d4d';
const [name='faible',rawSeed='47']=process.argv.slice(2),seed=Number(rawSeed),horizon=180;
const git=args=>cp.execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:24*1024*1024});
const moduleName=p=>/^quizz-.*\.js$/.test(p)||p==='parcours-recommandations.js';
const refPaths=[...new Set([...paths,...git(['ls-tree','--name-only',reference]).trim().split('\n').filter(moduleName)])];
const livePaths=[...new Set([...paths,...fs.readdirSync(root).filter(moduleName)])];
const ref=Object.fromEntries(refPaths.map(p=>[p,git(['show',reference+':'+p])]));
const live=Object.fromEntries(livePaths.map(p=>[p,fs.readFileSync(path.join(root,p),'utf8')]));
const replace=(src,anchor,next)=>{assert.equal(src.split(anchor).length,2,'Unique patch anchor '+anchor);return src.replace(anchor,next)};
const reserveAnchor='// These ID groups are semantically reviewed alternatives, not fixed decks.\n      if(program){';
const filterAnchor='if(!program||s<2||s>4||q.difficulty>2||lessonGoals.has(q.id)||weak(q)||due(q))return false;';
const reserve=(src,condition)=>replace(src,reserveAnchor,reserveAnchor.replace('if(program){','if(program&&('+condition+')){'));
const noFilter=src=>replace(src,filterAnchor,'return false;\n      '+filterAnchor);
const noExtras=src=>replace(src,'const v38PlanExtras=program?({','const v38PlanExtras=false?({');
const noRepair=src=>replace(src,'if(program&&s===60&&final.length===limit&&options.v38ReleaseRepair!==false){','if(false&&program&&s===60&&final.length===limit&&options.v38ReleaseRepair!==false){');
const src=live[key];
const variants={
 full:src,
 'no-early-reservations':reserve(src,'s>=5'),
 'no-early-filter':noFilter(src),
 'no-early-both':reserve(noFilter(src),'s>=5'),
 'no-late-reservations':reserve(src,'s<5'),
 'no-all-reservations':reserve(src,'false'),
 'no-all-selection-additions':noRepair(noExtras(reserve(noFilter(src),'false'))),
 'v37-engine-on-live':ref[key]
};
const dir=path.join(root,'v38-ablation');fs.mkdirSync(dir,{recursive:true});
const all=[];
for(const [variant,source] of Object.entries(variants)){
 const result=pair(ref,{...live,[key]:source},name,seed,horizon);
 const first=result.before.events.findIndex((e,i)=>JSON.stringify(e.ids)!==JSON.stringify(result.after.events[i]?.ids));
 const summary={variant,name,seed,horizon,firstDifferentDeck:first<0?null:first+1,violations:{before:result.before.violations,after:result.after.violations},crossResume:result.crossResume,
  checkpoints:result.comparison.map((r,i)=>({session:r.session,review:r.review,deltas:r.deltas,
   transfer:[result.before.checkpoints[i].crossSessionNewFamily,result.after.checkpoints[i].crossSessionNewFamily],
   retention30:[result.before.checkpoints[i].retention30,result.after.checkpoints[i].retention30]}))};
 summary.pass=!summary.violations.before.length&&!summary.violations.after.length&&summary.checkpoints.every(r=>!r.review.length);
 fs.writeFileSync(path.join(dir,variant+'.json'),JSON.stringify(summary,null,2));
 fs.writeFileSync(path.join(dir,variant+'-detail.json'),JSON.stringify(result));
 all.push(summary);console.log(JSON.stringify(summary,null,2));
}
fs.writeFileSync(path.join(dir,'matrix.json'),JSON.stringify(all,null,2));
// This is a diagnostic: retain all red findings. A pass here means that
// the experiment completed, NOT that any specific variant passed.
console.log('ABLATION_VERDICT '+JSON.stringify(all.map(x=>({variant:x.variant,pass:x.pass,first:x.firstDifferentDeck,review:x.checkpoints.flatMap(c=>c.review.map(r=>c.session+':'+r))}))));
if(all.some(x=>x.violations.before.length||x.violations.after.length))process.exitCode=2;
