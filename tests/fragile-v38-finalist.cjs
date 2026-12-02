'use strict';
// Candidate B is the sole starting point. Change only how an already
// required contrast is selected; never remove a required contrast, relax
// eligibility or manipulate the synthetic profile/seed.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {patch:base}=require('./fragile-v38-recombined.cjs');
const modes=['B','native-weakness','elementary','planned-first','native-weakness-planned'];
function patch(src,mode){
 assert(modes.includes(mode),'Unknown candidate '+mode);
 src=base(src,'essential-plus');
 const anchor='const chosen=choose(ready,null,null,true);';
 assert.equal(src.split(anchor).length,2);
 if(mode==='B')return src;
 const lines=[];
 if(mode.includes('planned')){
  // Within the same required decision, favor already scheduled material.
  // If that subset cannot be selected, fall back to the full native pool.
  lines.push('const scheduled=ready.filter(q=>lessonGoals.has(q.id));');
 }
 if(mode==='elementary'){
  // Keep the native difficulty target for independent learners. A fragile
  // learner can first encounter the same decision at an elementary level.
  lines.push('const elementary=ready.filter(q=>q.difficulty<=2&&mOf(q).stage<=1);');
  lines.push("const chosen=(profile==='weak'&&choose(elementary,null,null,true))||choose(ready,null,null,true);");
 }else if(mode.includes('native-weakness')){
  lines.push('const chooseContrast=cards=>{const remediation=cards.filter(q=>weak(q));return choose(remediation,\'weakness\',null,true)||choose(cards,null,null,true);};');
  lines.push(mode.includes('planned')?'const chosen=chooseContrast(scheduled)||chooseContrast(ready);':'const chosen=chooseContrast(ready);');
 }else{
  lines.push('const chosen=choose(scheduled,null,null,true)||choose(ready,null,null,true);');
 }
 return src.replace(anchor,lines.join('\n          '));
}
if(require.main===module){
 const [mode,source]=process.argv.slice(2);
 fs.writeFileSync('quizz-parcours.js',patch(fs.readFileSync(source||'quizz-parcours.js','utf8'),mode));
}
module.exports={patch,modes};
