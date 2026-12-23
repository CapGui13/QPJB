'use strict';
// An immutable green run authorises reuse only if every campaign input and
// the exact campaign commands are unchanged. Manual dispatch always runs.
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const {git,api,jobsFor,checkpoint,effectiveBase,ancestor}=require('./ci-publication-state.cjs');
const REFERENCE='aab82f02405b367c926437c86613b54672980b96';
const RUN=51314891021;
const BASE='01511c6cc411c112fe9732f103f8d38cd15f78ea';
const CHECKED='a447b8f1eda8fe4f8be9eb46ec869fbfdd29238a';
const TREE='4b1c894620568ea91598d9c1d5606e4f906eb867';
const WORKFLOW='.github/workflows/v55-consolidated.yml';
function isInput(path){
 return /^(?:quizz\.html$|quizz-.*\.js$|parcours-recommandations\.js$|tests\/durable-m6-.*\.cjs$|tests\/editorial-m7-integration\.cjs$|audits\/audit3000-20261127\/|audits\/refonte-editoriale\/|package(?:-lock)?\.json$|\.npmrc$)/.test(path);
}
function inputSnapshot(ref,read=git){
 const rows=read(['ls-tree','-r','-z',ref]).split('\0').filter(Boolean);
 return rows.filter(row=>isInput(row.slice(row.indexOf('\t')+1))).map(row=>{
  if(row.slice(row.indexOf('\t')+1)!=='quizz.html')return row;
  // Both the campaign and the M7 verifier consume the embedded JSON only.
  // Never infer that a changed catalogue is an interface-only change.
  const html=read(['show',ref+':quizz.html']);
  const blocks=[...html.matchAll(/<script id="training-data" type="application\/json">([\s\S]*?)<\/script>/g)];
  assert.equal(blocks.length,1,'Unknown embedded catalogue shape');
  JSON.parse(blocks[0][1]);
  return row.slice(0,row.indexOf(' blob '))+' catalogue-sha256 '+crypto.createHash('sha256').update(blocks[0][1]).digest('hex')+'\tquizz.html';
 }).sort();
}
function campaignBody(text){
 const a=text.indexOf('\n  historical-comparison:\n'),b=text.indexOf('\n  performance:\n',a+1);
 assert(a>=0&&b>a,'Unknown campaign workflow layout');
 const body=text.slice(a,b),match=/^      - run: \|\n([\s\S]*?)(?=^      - uses:)/m.exec(body);
 const node=/^          node-version: .+$/m.exec(body);
 assert(match&&node,'Missing historical commands or Node version');
 return node[0]+'\n'+match[1];
}
// The previous PR and its synthetic checkout are both pinned. A PR head
// alone is not proof of the tree actually tested by checkout@v4.
function historicalProof(head,read=api,baseOf=(h)=>{const cp=checkpoint(read);assert(cp,'No attested deployment');return effectiveBase(cp.sha,h);},isAncestor=ancestor){
 const repoId=Number(process.env.GITHUB_REPOSITORY_ID);
 assert(Number.isSafeInteger(repoId)&&repoId>0);
 const run=read('actions/runs/'+RUN);
 assert.equal(run.id,RUN);assert.equal(run.head_sha,REFERENCE);assert.equal(run.path,WORKFLOW);
 assert.equal(run.conclusion,'success');assert.equal(run.status,'completed');assert.equal(run.run_attempt,1);
 assert.equal(run.repository?.id,repoId);assert.equal(run.head_repository?.id,repoId);
 assert.equal(run.event,'pull_request');assert.equal(run.head_branch,'fix/pedagogical-audit-corrections');
 const prs=run.pull_requests;assert(Array.isArray(prs)&&prs.length===1,'Unknown source PR');const pr=prs[0];
 assert.equal(pr.number,759);assert.equal(pr.base?.ref,'main');assert.equal(pr.base?.sha,BASE);assert.equal(pr.head?.sha,REFERENCE);
 assert.equal(pr.head?.repo?.id,repoId);assert.equal(pr.base?.repo?.id,repoId);
 const merge=read('git/commits/'+CHECKED),ref=read('git/commits/'+REFERENCE);
 assert.equal(merge.sha,CHECKED);assert.equal(ref.sha,REFERENCE);
 assert.deepEqual(merge.parents?.map(p=>p.sha),[BASE,REFERENCE]);
 assert.equal(merge.tree?.sha,TREE);assert.equal(ref.tree?.sha,TREE);
 assert.equal(baseOf(head),BASE,'Attested deployment changed');assert(isAncestor(REFERENCE,head),'Reviewed reference is not ancestral');
 const jobs=jobsFor(run,read).filter(j=>j.name==='historical-comparison');
 assert.equal(jobs.length,1);const j=jobs[0];
 assert(j.run_id===run.id&&j.run_attempt===run.run_attempt&&j.status==='completed'&&j.conclusion==='success');
 const steps=j.steps?.filter(s=>s.name==='Run git worktree add --detach /tmp/reference 70444e8591b3e3f4bf450e38bd3f0afd63b63293')||[];
 assert.equal(steps.length,1);assert.equal(steps[0].status,'completed');assert.equal(steps[0].conclusion,'success');
 return true;
}
function decide(head,event,deps={git,historicalProof}){
 if(event==='workflow_dispatch')return {run:true,reason:'Explicit full historical recipe'};
 try{
  const snapshotA=inputSnapshot(REFERENCE,deps.git),snapshotB=inputSnapshot(head,deps.git);
  assert(snapshotA.length>=10&&snapshotB.length>=10,'Incomplete input inventory');
  assert.deepEqual(snapshotA,snapshotB,'Historical campaign inputs changed');
  assert.equal(campaignBody(deps.git(['show',REFERENCE+':'+WORKFLOW])),campaignBody(deps.git(['show',head+':'+WORKFLOW])),'Campaign commands changed');
  assert(deps.historicalProof(head),'Previous run proof not available');
  return {run:false,reason:'Exact campaign inputs (catalogue JSON and module blobs) and commands unchanged since successful run '+RUN};
 }catch(e){return {run:true,reason:String(e.message).split('\n')[0]};}
}
if(require.main===module){
 const head=git(['rev-parse','HEAD']).trim();
 const plan=decide(head,process.env.GITHUB_EVENT_NAME);
 fs.appendFileSync(process.env.GITHUB_OUTPUT,'run='+plan.run+'\n');
 console.log(JSON.stringify({reference:REFERENCE,runId:RUN,head,...plan}));
}
module.exports={REFERENCE,RUN,BASE,CHECKED,TREE,WORKFLOW,isInput,inputSnapshot,campaignBody,historicalProof,decide};
