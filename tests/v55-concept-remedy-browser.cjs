'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {chromium,webkit}=require('playwright');
const data=require('../v55-src/039.json');
const c=vm.createContext({});vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'../qpjb-fixed-engine-v55.js'),'utf8'),c);const E=c.createFixedEngine(data.program,data.cards);
const J=x=>JSON.parse(JSON.stringify(x));
const seed=E.empty();assert(E.start(seed,'main'));
for(let i=0;i<10;i++){let id=seed.active.ids[i],q=data.cards[id];assert(E.answer(seed,i<5?'qcm':'free',i<5?q.choices.find(x=>x!==q.answer):q.answer));}
assert(E.finish(seed));const expected=J(E.conceptPlan(seed));
const key='qpjb-preview-v55:qpjb-fixed-interface-v53';
const base=process.argv[2]||'http://127.0.0.1:18913/QPJB/';
(async()=>{
 const type=process.env.PW_BROWSER||'chromium',browser=await ({chromium,webkit})[type].launch({headless:true,args:type==='chromium'?['--no-sandbox','--disable-dev-shm-usage']:[],...(process.env.PW_EXECUTABLE?{executablePath:process.env.PW_EXECUTABLE}:{})});
 try{
 for(const viewport of [{width:1280,height:800},{width:375,height:667}]){
  const context=await browser.newContext({viewport,reducedMotion:'reduce',serviceWorkers:'block'});const errors=[];
  await context.addInitScript(({key,seed})=>{if(location.origin!=='null'&&!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(seed))},{key,seed:J(seed)});
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
  const open=async()=>{await page.goto(base,{waitUntil:'domcontentloaded'});await page.addStyleTag({content:'#splash{opacity:0!important;visibility:hidden!important;pointer-events:none!important}'});if(await page.locator('.training-button-quizz').isVisible())await page.locator('.training-button-quizz').click();await page.frameLocator('#quizz-frame').locator('#qpjb-v55-free-return').waitFor({state:'visible',timeout:30000});return page.frames().find(f=>new URL(f.url()).pathname.endsWith('/quizz-parcours-fixe-preview.html'));};
  let f=await open();assert(f);await f.waitForFunction(()=>window.QPJBFixedPilot&&!document.documentElement.classList.contains('qpjb-fixed-boot'));
  assert.equal(await f.locator('#parcours-catchup').isVisible(),true);assert.equal(await f.locator('#fixed-concept-start').isVisible(),true);
  assert.match(await f.locator('#fixed-concept-note').textContent(),/3 situations analogues/);
  assert.deepEqual(await f.evaluate(()=>QPJBFixedPilot.state()),J(seed));
  await f.locator('#fixed-concept-start').click();
  await f.waitForFunction(()=>QPJBFixedPilot.state().active?.remedyPolicy==='concept-v1');
  assert.deepEqual((await f.evaluate(()=>QPJBFixedPilot.state())).active.ids,expected.ids);
  const a=await f.evaluate(()=>QPJBFixedPilot.state());assert.equal(a.active.answers.length,0);
  // Answer the first analogue freely, through the real keyboard/form.
  const input=f.locator('#free-answer');await input.waitFor({state:'visible'});
  const answer=data.cards[expected.ids[0]].answer;
  if(await input.getAttribute('readonly')!==null){await input.click();const m=answer.match(/^([1-7])(SA|[♣♦♥♠])$/);for(const bid of m?[m[1],m[2]]:[answer])await f.locator('#bid-keypad [data-bid-key="'+bid+'"]').click();}
  else await input.fill(answer);
  await f.locator('#free-form').locator('button[type=submit]').click();
  await f.waitForFunction(()=>QPJBFixedPilot.state().active?.answers.length===1);
  let snapshot=await f.evaluate(()=>QPJBFixedPilot.state());assert.equal(snapshot.active.answers[0].mode,'free');assert.equal(snapshot.active.answers[0].choice,answer);assert((await f.evaluate(()=>QPJBFixedPilot.facts())).pending.includes(expected.pairs[0].source));
  // The actual application entry must restore the exact mixed lot.
  f=await open();await f.waitForFunction(()=>window.QPJBFixedPilot&&!document.documentElement.classList.contains('qpjb-fixed-boot'));assert.deepEqual(await f.evaluate(()=>QPJBFixedPilot.state()),snapshot);
  await f.locator('#parcours-start').click();await f.locator('#pass').waitFor({state:'visible'});
  // Skip the original and the rest, then conclude the lot normally.
  for(let n=2;n<=expected.ids.length;n++){await f.locator('#pass').click();if(n<expected.ids.length){await f.waitForFunction(n=>QPJBFixedPilot.state().active?.answers.length===n,n);await f.waitForFunction(n=>document.querySelector('#step')?.textContent.includes((n+1)+' / '),n);}}
  await f.locator('#session-summary-title').waitFor({state:'visible'});assert.match(await f.locator('#session-summary-title').textContent(),/Révision par notion terminée/);
  const finished=await f.evaluate(()=>QPJBFixedPilot.state());assert.equal(finished.active,null);assert.equal(finished.history.length,2);assert.equal(finished.history[1].remedyPolicy,'concept-v1');assert.deepEqual(await f.evaluate(()=>QPJBFixedPilot.facts().pending),J(E.facts(seed).pending));assert.equal(await f.evaluate(()=>QPJBFixedPilot.facts().cursor),1);
  f=await open();await f.waitForFunction(()=>window.QPJBFixedPilot&&!document.documentElement.classList.contains('qpjb-fixed-boot'));assert.deepEqual(await f.evaluate(()=>QPJBFixedPilot.state()),finished);
  // Exercise the real global backup adapter in the parent app with synthetic
  // browser data, including its lock and exact restore of the tagged lot.
  await page.waitForFunction(()=>!!window.QPJBProgressBackup);
  const restored=await page.evaluate(async key=>{
    const B=QPJBProgressBackup,raw=localStorage.getItem(key),snapshot=B.parse(B.exportSnapshot(localStorage));
    if(snapshot.entries.find(x=>x.key===key)?.value!==raw)throw Error('Missing targeted lot in global snapshot');
    localStorage.removeItem(key);const plan=B.plan(localStorage,snapshot);
    await navigator.locks.request(B.LOCK,()=>B.applyLocked(localStorage,snapshot,JSON.stringify(plan.previous.entries),crypto.randomUUID()));
    return JSON.parse(localStorage.getItem(key));
  },key);
  assert.deepEqual(restored,finished);
  f=await open();await f.waitForFunction(()=>window.QPJBFixedPilot&&!document.documentElement.classList.contains('qpjb-fixed-boot'));assert.deepEqual(await f.evaluate(()=>QPJBFixedPilot.state()),finished);
  assert.equal(await f.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.deepEqual(errors,[]);
  console.log('CONCEPT_REMEDY_BROWSER_PASS',JSON.stringify({type,viewport,ids:expected.ids.length,pairs:expected.pairs.length,restored:true,globalBackupRestored:true,legacyErrorsKept:true,programmeUnchanged:true}));
  await context.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
