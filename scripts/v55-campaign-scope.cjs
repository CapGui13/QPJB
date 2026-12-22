'use strict';
// An immutable green run authorises reuse only if every campaign input and
// the exact campaign commands are unchanged. Manual dispatch always runs.
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const {git,api,jobsFor}=require('./ci-publication-state.cjs');
const REFERENCE='a626cafc580c3a88a7ef892ba9ea9a896a12ad4c';
const RUN=51090295880;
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
function historicalProof(read=api){
 const run=read('actions/runs/'+RUN);
 assert.equal(run.id,RUN);assert.equal(run.head_sha,REFERENCE);assert.equal(run.path,WORKFLOW);
 assert.equal(run.conclusion,'success');assert.equal(run.status,'completed');
 assert.equal(run.repository?.id,Number(process.env.GITHUB_REPOSITORY_ID));
 assert.equal(run.head_repository?.id,run.repository.id);
 const jobs=jobsFor(run,read).filter(j=>j.name==='historical-comparison');
 assert.equal(jobs.length,1);const j=jobs[0];
 assert(j.run_id===run.id&&j.run_attempt===run.run_attempt&&j.status==='completed'&&j.conclusion==='success');
 return true;
}
function decide(head,event,deps={git,historicalProof}){
 if(event==='workflow_dispatch')return {run:true,reason:'Explicit full historical recipe'};
 try{
  const snapshotA=inputSnapshot(REFERENCE,deps.git),snapshotB=inputSnapshot(head,deps.git);
  assert(snapshotA.length>=10&&snapshotB.length>=10,'Incomplete input inventory');
  assert.deepEqual(snapshotA,snapshotB,'Historical campaign inputs changed');
  assert.equal(campaignBody(deps.git(['show',REFERENCE+':'+WORKFLOW])),campaignBody(deps.git(['show',head+':'+WORKFLOW])),'Campaign commands changed');
  assert(deps.historicalProof(),'Previous run proof not available');
  return {run:false,reason:'Exact campaign inputs (catalogue JSON and module blobs) and commands unchanged since successful run '+RUN};
 }catch(e){return {run:true,reason:String(e.message).split('\n')[0]};}
}
if(require.main===module){
 const head=git(['rev-parse','HEAD']).trim();
 const plan=decide(head,process.env.GITHUB_EVENT_NAME);
 fs.appendFileSync(process.env.GITHUB_OUTPUT,'run='+plan.run+'\n');
 console.log(JSON.stringify({reference:REFERENCE,runId:RUN,head,...plan}));
}
module.exports={REFERENCE,RUN,WORKFLOW,isInput,inputSnapshot,campaignBody,decide};
