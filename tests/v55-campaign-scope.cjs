'use strict';
const assert=require('node:assert/strict');
const {REFERENCE,WORKFLOW,isInput,campaignBody,decide}=require('../scripts/v55-campaign-scope.cjs');
for(const f of ['quizz.html','quizz-parcours.js','quizz-durable-m6-lab.js','parcours-recommandations.js','tests/durable-m6-campaign.cjs','tests/editorial-m7-integration.cjs','audits/audit3000-20261127/INTEGRATION-CATALOGUE.json','audits/refonte-editoriale/lot-1.json'])assert(isInput(f),f);
for(const f of ['entrainement/training-app.js','scripts/build_public_site.py','service-worker.js','docs/audit.md'])assert(!isInput(f),f);
const head='b'.repeat(40);
const inputs=Array.from({length:12},(_,i)=>'100644 blob '+String(i).padStart(40,'0')+'\tquizz-x'+i+'.js');inputs.push('100644 blob '+'a'.repeat(40)+'\tquizz.html');
const html='<script id="training-data" type="application/json">{"exercises":[]}</script>';
const workflow='jobs:\n  historical-comparison:\n    steps:\n      - uses: actions/setup-node@v4\n        with:\n          node-version: 22\n      - run: |\n          node tests/durable-m6-campaign.cjs pair aide 11 180\n      - uses: actions/upload-artifact@v4\n  performance:\n    steps: []\n';
const fake=(changed=[],command=workflow,proof=true,candidateHTML=html)=>({git(args){
 const ref=args[args[0]==='ls-tree'?3:1];
 if(args[0]==='ls-tree')return (ref===REFERENCE?inputs:[...inputs.map(x=>x.endsWith('\tquizz.html')?x.replace('a'.repeat(40),'b'.repeat(40)):x),...changed]).join('\0')+'\0';
 assert.equal(args[0],'show');if(ref.endsWith(':quizz.html'))return ref===REFERENCE+':quizz.html'?html:candidateHTML;return ref===REFERENCE+':'+WORKFLOW?workflow:command;
},historicalProof:()=>proof});
assert.equal(decide(head,'pull_request',fake()).run,false);
assert.equal(decide(head,'pull_request',fake([],workflow,true,html+'<style>body{color:red}</style>')).run,false);
assert.equal(decide(head,'pull_request',fake([],workflow,true,html.replace('[]','[1]'))).run,true);
assert.equal(decide(head,'workflow_dispatch',fake()).run,true);
assert.equal(decide(head,'pull_request',fake(['100644 blob '+'f'.repeat(40)+'\tentrainement/training-app.js'])).run,false);
assert.equal(decide(head,'pull_request',fake(['100644 blob '+'f'.repeat(40)+'\tquizz-new.js'])).run,true);
assert.equal(decide(head,'pull_request',fake([],workflow.replace('aide 11','aide 47'))).run,true);
assert.equal(decide(head,'pull_request',fake([],workflow.replace('node-version: 22','node-version: 24'))).run,true);
assert.equal(decide(head,'pull_request',fake([],workflow,false)).run,true);
assert.throws(()=>campaignBody('unknown'));
console.log('V55_CAMPAIGN_SCOPE_PASS');
{
 const {RUN,BASE,CHECKED,TREE,historicalProof}=require('../scripts/v55-campaign-scope.cjs');
 const repoId=1243322652,repo={id:repoId};
 const raw={id:RUN,head_sha:REFERENCE,path:WORKFLOW,conclusion:'success',status:'completed',run_attempt:1,repository:repo,head_repository:repo,event:'pull_request',head_branch:'fix/pedagogical-audit-corrections',pull_requests:[{number:759,base:{ref:'main',sha:BASE,repo},head:{sha:REFERENCE,repo}}]};
 function proof(change=()=>{},base=BASE,ancestral=true){
  const run=structuredClone(raw),merge={sha:CHECKED,parents:[{sha:BASE},{sha:REFERENCE}],tree:{sha:TREE}},ref={sha:REFERENCE,tree:{sha:TREE}};
  const job={name:'historical-comparison',run_id:RUN,run_attempt:1,status:'completed',conclusion:'success',steps:[{name:'Run git worktree add --detach /tmp/reference 70444e8591b3e3f4bf450e38bd3f0afd63b63293',status:'completed',conclusion:'success'}]};
  change({run,merge,ref,job}); const read=path=>{if(path==='actions/runs/'+RUN)return run;if(path==='git/commits/'+CHECKED)return merge;if(path==='git/commits/'+REFERENCE)return ref;if(path==='actions/runs/'+RUN+'/attempts/1/jobs?per_page=100')return {jobs:[job],total_count:1};throw Error('Unknown source '+path)};
  return historicalProof(head,read,()=>base,()=>ancestral);
 }
 const previous=process.env.GITHUB_REPOSITORY_ID;process.env.GITHUB_REPOSITORY_ID=String(repoId);
 try{
  assert.equal(proof(),true);
  for(const mutation of [x=>x.run.conclusion='failure',x=>x.run.run_attempt=2,x=>x.run.event='workflow_dispatch',x=>x.run.pull_requests[0].number=758,x=>x.run.pull_requests[0].base.sha=head,x=>x.run.pull_requests[0].head.repo.id=9,x=>x.merge.parents.reverse(),x=>x.merge.tree.sha=head,x=>x.ref.tree.sha=head,x=>x.job.conclusion='skipped',x=>x.job.steps[0].conclusion='failure',x=>x.job.steps=[]])assert.throws(()=>proof(mutation));
  assert.throws(()=>proof(()=>{},head));assert.throws(()=>proof(()=>{},BASE,false));
 }finally{if(previous===undefined)delete process.env.GITHUB_REPOSITORY_ID;else process.env.GITHUB_REPOSITORY_ID=previous;}
 console.log('V55_HISTORICAL_PR_PROOF_PASS');
}
