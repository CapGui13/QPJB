'use strict';
// Candidate variants only; execute in an ephemeral workflow checkout.
// Move the editorial block AFTER native remediation, then optionally charge
// its non-plan contrasts to the same objective budget as native groups.
const fs=require('node:fs'),assert=require('node:assert/strict');
function patch(src,mode){
 assert(['after-remediation','shared-budget'].includes(mode));
 const start='      // V38 M2-A — protect audited sub-decisions, not a global difficulty';
 const end='      // One early introduction after real error recalls, before generic objectives.';
 const target='        let activeGroups=program.g.filter(g=>';
 for(const anchor of [start,end,target])assert.equal(src.split(anchor).length,2,'Unique '+anchor);
 const a=src.indexOf(start),b=src.indexOf(end);
 assert(a>=0&&b>a);
 const block=src.slice(a,b);
 src=src.slice(0,a)+src.slice(b);
 src=src.replace(target,block+target);
 if(mode==='shared-budget'){
  const anchor='let goalCount=selected.filter(v=>activeGroups.some(g=>g[1].includes(v.exercise.id))).length;';
  assert.equal(src.split(anchor).length,2);
  // A reserved contrast is already a learning objective, not a free slot.
  // Never double count a card that also belongs to an active group.
  src=src.replace(anchor,'let goalCount=selected.filter(v=>v38ReservedIds.has(v.exercise.id)||activeGroups.some(g=>g[1].includes(v.exercise.id))).length;');
 }
 return src;
}
if(require.main===module){
 const file='quizz-parcours.js';
 fs.writeFileSync(file,patch(fs.readFileSync(file,'utf8'),process.argv[2]));
}
module.exports={patch};
