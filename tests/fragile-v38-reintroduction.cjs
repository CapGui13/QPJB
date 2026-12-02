'use strict';
// Reintroduction experiment: every variant begins with the V38 source with
// ALL four selection additions disabled (raw control matches V37); then
// exactly one reviewed improvement or a narrowly defined lesson group is on.
// No change to public options, catalogue, texts, or validation thresholds.
const fs=require('node:fs'),assert=require('node:assert/strict');
const reference='9a192ed2c9f9171f8028d18e9feacbc656403d4d';
const variants={
 control:{},
 filter:{filter:true},
 plan:{plan:true},
 repair:{repair:true},
 s3:{reserve:'s===2'},
 s4:{reserve:'s===3'},
 s5:{reserve:'s===4'},
 s7s8:{reserve:'s===6||s===7'},
 s25:{reserve:'s===24'},
 essential:{reserve:'[2,3,6,7,24].includes(s)'},
 other:{reserve:'![2,3,4,6,7,24].includes(s)'}
};
function patch(src,mode){
 assert(Object.hasOwn(variants,mode),'Unknown candidate '+mode);
 const v=variants[mode];
 const replace=(anchor,next)=>{assert.equal(src.split(anchor).length,2,'Unique patch anchor '+anchor);src=src.replace(anchor,next)};
 const reserve='// These ID groups are semantically reviewed alternatives, not fixed decks.\n      if(program){';
 replace(reserve,reserve.replace('if(program){','if(program&&('+ (v.reserve||'false') +')){'));
 if(!v.filter){
  const anchor='if(!program||s<2||s>4||q.difficulty>2||lessonGoals.has(q.id)||weak(q)||due(q))return false;';
  replace(anchor,'return false;\n      '+anchor);
 }
 if(!v.plan)replace('const v38PlanExtras=program?({','const v38PlanExtras=false?({');
 if(!v.repair)replace('if(program&&s===60&&final.length===limit&&options.v38ReleaseRepair!==false){','if(false&&program&&s===60&&final.length===limit&&options.v38ReleaseRepair!==false){');
 return src;
}
function coverage(dir){
 // Read-only diagnostics use EXACT slot definitions from the existing
 // semantic guard. Full unchanged guard is run separately for each variant.
 const source=fs.readFileSync('tests/v38-m2-compare.cjs','utf8');
 const anchor='const measure=r=>';
 assert.equal(source.split(anchor).length,2);
 const prefix=source.split(anchor)[0];
 const proc={argv:['node','coverage',dir]};
 const rows=new Function('require','process',prefix+'\nreturn {contrasts,missing:candidate.missingObjectiveConcepts,transfer:[base.transfer,candidate.transfer],delay:[base.objectiveDelay,candidate.objectiveDelay],unresolved:[base.unresolved,candidate.unresolved],s5Redemandes:[b[4].questions.filter(q=>q.concept==="red.base").length,c[4].questions.filter(q=>q.concept==="red.base").length]};')(require,proc);
 console.log(JSON.stringify(rows,null,2));
}
if(require.main===module){
 const [mode,arg]=process.argv.slice(2);
 if(mode==='coverage')coverage(arg);
 else if(mode==='list')console.log(Object.keys(variants).join(' '));
 else{
  const file='quizz-parcours.js';
  fs.writeFileSync(file,patch(fs.readFileSync(arg||file,'utf8'),mode));
 }
}
module.exports={patch,variants};
