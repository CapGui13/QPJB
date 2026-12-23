'use strict';
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const base=process.argv[2]||'http://127.0.0.1:8765/QPJB/';
const key='qpjb-preview-v55:qpjb-fixed-interface-v53';
const epoch='qpjb-progress-restore-revision';
const marker='qpjb-progress-restore-inflight';
const view=new URL('quizz-parcours-fixe-preview.html',base).href;
(async()=>{
 const type=process.env.PW_BROWSER||'chromium';
 const browser=await ({chromium,webkit})[type].launch({headless:true,args:type==='chromium'?['--no-sandbox','--disable-dev-shm-usage']:[],...(process.env.PW_EXECUTABLE?{executablePath:process.env.PW_EXECUTABLE}:{})});
 const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce',serviceWorkers:'block'});
 const errors=[];
 try{
  async function load(page){page.on('pageerror',e=>errors.push(e.message));await page.goto(view);await page.waitForFunction(()=>window.QPJBFixedPilot&&!document.documentElement.classList.contains('qpjb-fixed-boot'))}
  async function start(page){await page.locator('#parcours-start').click();await page.locator('#pass').waitFor({state:'visible'})}
  async function answerCount(page,n){await page.waitForFunction(({key,n})=>JSON.parse(localStorage.getItem(key))?.active?.answers?.length===n,{key,n})}
  async function raw(page){return page.evaluate(key=>localStorage.getItem(key),key)}
  async function skip(page,n){await page.locator('#pass').click();await answerCount(page,n);await page.waitForFunction(n=>QPJBFixedPilot.state().active?.answers.length===n&&document.querySelector('#step')?.textContent.includes((n+1)+' / '),n)}
  const a=await context.newPage();await load(a);
  const supported=await a.evaluate(()=>typeof navigator.locks?.request==='function');
  if(!supported){await a.locator('#parcours-start').click();await a.locator('#fixed-concurrency-warning').waitFor();assert.equal(await raw(a),null);console.log('PASS safe readonly when Web Locks unavailable');return}
  await start(a);await answerCount(a,0);
  const b=await context.newPage();await b.addInitScript(()=>window.addEventListener('storage',e=>e.stopImmediatePropagation(),true));await load(b);await start(b);const stale=await raw(b);
  await skip(a,1);await skip(a,2);
  const latest=await raw(a);
  await b.locator('#pass').click();await b.locator('#fixed-concurrency-warning').waitFor({state:'visible'});
  assert.equal(await raw(b),latest,'Stale tab must not roll back two recorded answers');
  // Attempt stale destructive actions as well: navigation/reset/import cannot
  // replace the saved record after another tab has advanced the session.
  await b.locator('#back-home').click();
  await b.locator('#progress-reset').waitFor({state:'visible'});
  b.on('dialog',d=>d.accept());
  await b.locator('#progress-reset').click();
  await b.locator('#fixed-import-file').setInputFiles({name:'stale.json',mimeType:'application/json',buffer:Buffer.from(stale)});
  await b.waitForFunction(()=>document.querySelector('#progress-export-status').textContent.includes('Import refusé'));
  assert.equal(await raw(b),latest,'Stale reset/import cannot replace the shared save');
  await b.locator('#fixed-concurrency-warning button').click();
  await b.waitForFunction(()=>window.QPJBFixedPilot&&!document.documentElement.classList.contains('qpjb-fixed-boot')&&QPJBFixedPilot.state().active?.answers.length===2);
  await start(b);await skip(b,3);
  assert.equal(JSON.parse(await raw(a)).active.answers.length,3,'Reload resumes the latest progress');
  // A restore may reproduce the exact same V55 bytes. The epoch must still
  // invalidate every already loaded V55 page.
  const c=await context.newPage();await c.addInitScript(()=>window.addEventListener('storage',e=>e.stopImmediatePropagation(),true));await load(c);await start(c);
  const before=await raw(c);
  await b.evaluate(async({epoch,marker})=>navigator.locks.request('qpjb-progress-write-v1',()=>{
   localStorage.setItem(marker,'test-restore');localStorage.setItem(epoch,'test-restore-epoch');localStorage.removeItem(marker);
  }),{epoch,marker});
  await c.locator('#pass').click();await c.locator('#fixed-concurrency-warning').waitFor({state:'visible'});
  assert.equal(await raw(c),before,'Epoch change with identical V55 bytes blocks stale writes');
  await c.locator('#fixed-concurrency-warning button').click();
  await c.waitForFunction(()=>window.QPJBFixedPilot&&!document.documentElement.classList.contains('qpjb-fixed-boot')&&QPJBFixedPilot.state().active?.answers.length===3);
  await start(c);
  const d=await context.newPage();await d.addInitScript(()=>window.addEventListener('storage',e=>e.stopImmediatePropagation(),true));await load(d);await start(d);
  await Promise.all([c.locator('#pass').click(),d.locator('#pass').click()]);
  await answerCount(c,4);await Promise.race([c.locator('#fixed-concurrency-warning').waitFor(),d.locator('#fixed-concurrency-warning').waitFor()]);
  assert.equal(JSON.parse(await raw(c)).active.answers.length,4,'Concurrent writes commit exactly one answer and reject the other');
  // First actions from another stale tab must also be refused if no prior
  // stale answer was attempted and no storage event was delivered.
  const e=await context.newPage();await e.addInitScript(()=>window.addEventListener('storage',v=>v.stopImmediatePropagation(),true));await load(e);
  const f=await context.newPage();await f.addInitScript(()=>window.addEventListener('storage',v=>v.stopImmediatePropagation(),true));await load(f);
  const old=await raw(e);
  const fresh=await context.newPage();await load(fresh);await start(fresh);await skip(fresh,5);
  const five=await raw(fresh);
  e.on('dialog',d=>d.accept());await e.locator('#progress-reset').click();await e.locator('#fixed-concurrency-warning').waitFor();
  assert.equal(await raw(e),five,'Direct stale reset must fail without any earlier conflict');
  f.on('dialog',d=>d.accept());await f.locator('#fixed-import-file').setInputFiles({name:'old.json',mimeType:'application/json',buffer:Buffer.from(old)});
  await f.locator('#fixed-concurrency-warning').waitFor();await f.waitForFunction(()=>document.querySelector('#progress-export-status').textContent.includes('Import refusé'));
  assert.equal(await raw(f),five,'Direct stale import must fail without any earlier conflict');
  // The actual V55 UI must display the revised key while preserving an
  // already answered historic card and an interrupted historic first guess.
  const cardsData=require('../v55-src/039.json'),target='QPJB-V40-S27Q7';
  const engineContext=require('node:vm').createContext({});
  require('node:vm').runInContext(require('node:fs').readFileSync(require('node:path').join(__dirname,'../qpjb-fixed-engine-v55.js'),'utf8'),engineContext);
  const oldCards=JSON.parse(JSON.stringify(cardsData.cards));oldCards[target].answer='3♣';
  const oldEngine=engineContext.createFixedEngine(cardsData.program,oldCards);
  const targetBlock=cardsData.program.blocks.findIndex(b=>b.ids.includes(target)),seed=oldEngine.empty();
  for(let i=0;i<targetBlock;i++){assert(oldEngine.start(seed,'main'));for(const id of seed.active.ids)assert(oldEngine.answer(seed,'free',oldCards[id].answer));assert(oldEngine.finish(seed))}
  assert(oldEngine.start(seed,'main'));
  while(seed.active.ids[seed.active.answers.length]!==target){const id=seed.active.ids[seed.active.answers.length];assert(oldEngine.answer(seed,'free',oldCards[id].answer))}
  const beforeTarget=seed.active.answers.length;
  const gradeContext=async record=>{
   const ctx=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce',serviceWorkers:'block'});
   await ctx.addInitScript(({key,record})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(record))},{key,record});
   return ctx;
  };
  const draft=JSON.parse(JSON.stringify(seed));draft.active.draft='2SA';
  const historic=await gradeContext(draft);
  try{
   const page=await historic.newPage();await load(page);await start(page);
   assert.equal(await page.evaluate(()=>QPJBFixedPilot.card('QPJB-V40-S27Q7').answer),'2SA','published card uses new key');
   await page.locator('#answers button[aria-label$=": 3♣"]').click();await answerCount(page,beforeTarget+1);
   const answer=JSON.parse(await raw(page)).active.answers.at(-1);
   assert.equal(answer.choice,'3♣');assert.equal(answer.firstGuess,'2SA');assert.equal(Object.hasOwn(answer,'gradingRevision'),false);
   await page.waitForFunction(()=>document.querySelector('#answer-feedback')?.innerText.includes('La réponse attendue désormais est 2SA'));
  }finally{await historic.close()}
  const current=await gradeContext(seed);
  try{
   const page=await current.newPage();await load(page);await start(page);
   await page.locator('#free-answer').fill('2SA');await page.locator('#free-form button[type=submit]').click();await answerCount(page,beforeTarget+1);
   const answer=JSON.parse(await raw(page)).active.answers.at(-1);
   assert.equal(answer.choice,'2SA');assert.equal(answer.mode,'free');assert.equal(answer.gradingRevision,1);
   await page.waitForFunction(()=>document.querySelector('#answer-feedback')?.innerText.includes('Bonne réponse'));
   await page.reload();await page.waitForFunction(()=>window.QPJBFixedPilot&&!document.documentElement.classList.contains("qpjb-fixed-boot")&&QPJBFixedPilot.state().active?.answers.at(-1)?.gradingRevision===1);
  }finally{await current.close()}
  console.log('PASS historic V55 draft and revised fresh answer in real UI');
  // Simulate older Safari: the local-storage write must not become an unsafe
  // check-and-set when Web Locks are unavailable.
  const unsupported=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce',serviceWorkers:'block'});
  try{
   await unsupported.addInitScript(()=>Object.defineProperty(navigator,'locks',{value:undefined}));
   const page=await unsupported.newPage();await load(page);await page.locator('#parcours-start').click();
   await page.locator('#fixed-concurrency-warning').waitFor();
   assert.equal(await raw(page),null,'No unsafe local write without Web Locks');
  }finally{await unsupported.close()}
  assert.deepEqual(errors,[],'No uncaught page errors');
  console.log('PASS V55 stale answer/reset/import without storage events, reload, restore revision, simultaneous writer, no-lock protection');
 }finally{await context.close();await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
