'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {chromium,webkit}=require('playwright');
const data=require('../v55-src/039.json');const root=require('node:path').resolve(__dirname,'..');const c=vm.createContext({});vm.runInContext(fs.readFileSync(root+'/qpjb-fixed-engine-v55.js','utf8'),c);const E=c.createFixedEngine(data.program,data.cards);
const J=x=>JSON.parse(JSON.stringify(x));const seed=E.empty(),pending=new Set(['SEF-N119-2','SEF-V421-001','SEF-N142-3','SEF-052-1','SEF-V412-006']);
for(let b=0;b<13;b++){assert(E.start(seed,'main'));for(const id of seed.active.ids){let x=E.cards[id];assert(E.answer(seed,pending.has(id)?'qcm':'free',pending.has(id)?x.choices.find(v=>v!==x.answer):x.answer));}assert(E.finish(seed));}
const expected=J(E.conceptPlan(seed));const marker='concept-v3';assert.equal(expected.pairs[0].source,'SEF-N119-2');assert.equal(expected.pairs[0].analogue,'SEF-Q685-A-100');const prev=J(E.conceptPlan(seed,2));assert.equal(prev.pairs[0].analogue,'SEF-V410-004');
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
  assert.equal(await f.locator('#parcours-catchup').isVisible(),true);assert.equal(await f.locator('#fixed-concept-start,#fixed-concept-note,#fixed-concept-next').count(),0);
  assert.match(await f.locator('#parcours-catchup-note').textContent(),/5 carte/);assert.doesNotMatch(await f.locator('#parcours-catchup-wrap').innerText(),/analogue|notion|ciblée/i);
  assert.deepEqual(await f.evaluate(()=>QPJBFixedPilot.state()),J(seed));
  await f.locator('#parcours-catchup').click();
  await f.waitForFunction(marker=>QPJBFixedPilot.state().active?.remedyPolicy===marker,marker);
  assert.deepEqual((await f.evaluate(()=>QPJBFixedPilot.state())).active.ids,expected.ids);
  const a=await f.evaluate(()=>QPJBFixedPilot.state());assert.equal(a.active.answers.length,0);
  // Skip earlier items; answer the hidden analogue freely via real controls.
  const analogueIndex=expected.ids.indexOf(expected.pairs[0].analogue);
  for(let n=1;n<=analogueIndex;n++){await f.locator('#pass').click();await f.waitForFunction(n=>QPJBFixedPilot.state().active?.answers.length===n,n);await f.waitForFunction(n=>document.querySelector('#step')?.textContent.includes((n+1)+' / '),n);}
  const input=f.locator('#free-answer');await input.waitFor({state:'visible'});
  const answer=data.cards[expected.ids[analogueIndex]].answer;
  if(await input.getAttribute('readonly')!==null){await input.click();const m=answer.match(/^([1-7])(SA|[♣♦♥♠])$/);for(const bid of m?[m[1],m[2]]:[answer])await f.locator('#bid-keypad [data-bid-key="'+bid+'"]').click();}
  else await input.fill(answer);
  await f.locator('#free-form').locator('button[type=submit]').click();
  await f.waitForFunction(n=>QPJBFixedPilot.state().active?.answers.length===n,analogueIndex+1);
  let snapshot=await f.evaluate(()=>QPJBFixedPilot.state());assert.equal(snapshot.active.answers[analogueIndex].mode,'free');assert.equal(snapshot.active.answers[analogueIndex].choice,answer);assert((await f.evaluate(()=>QPJBFixedPilot.facts())).pending.includes(expected.pairs[0].source));
  // The actual application entry must restore the exact mixed lot.
  f=await open();await f.waitForFunction(()=>window.QPJBFixedPilot&&!document.documentElement.classList.contains('qpjb-fixed-boot'));assert.deepEqual(await f.evaluate(()=>QPJBFixedPilot.state()),snapshot);
  await f.locator('#parcours-start').click();await f.locator('#pass').waitFor({state:'visible'});
  // Skip the original and the rest, then conclude the lot normally.
  for(let n=analogueIndex+2;n<=expected.ids.length;n++){await f.locator('#pass').click();if(n<expected.ids.length){await f.waitForFunction(n=>QPJBFixedPilot.state().active?.answers.length===n,n);await f.waitForFunction(n=>document.querySelector('#step')?.textContent.includes((n+1)+' / '),n);}}
  await f.locator('#session-summary-title').waitFor({state:'visible'});assert.match(await f.locator('#session-summary-title').textContent(),/Révision personnalisée terminée/);assert.equal(await f.locator('#fixed-concept-next').count(),0);
  const finished=await f.evaluate(()=>QPJBFixedPilot.state());assert.equal(finished.active,null);assert.equal(finished.history.length,14);assert.equal(finished.history[13].remedyPolicy,marker);assert.deepEqual(await f.evaluate(()=>QPJBFixedPilot.facts().pending),J(E.facts(seed).pending));assert.equal(await f.evaluate(()=>QPJBFixedPilot.facts().cursor),13);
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
  console.log('CONCEPT_REMEDY_BROWSER_PASS',JSON.stringify({type,viewport,ids:expected.ids.length,pairs:expected.pairs.length,restored:true,globalBackupRestored:true,legacyErrorsKept:true,programmeUnchanged:true,hiddenSelection:true,sameLength:true}));
  await context.close();
  // A real all-errors S1 scenario has no certified analogue that is not
  // itself pending. The unchanged normal button must retain the exact deck.
  const fallback=E.empty();assert(E.start(fallback,'main'));
  for(const id of fallback.active.ids)assert(E.answer(fallback,'qcm',data.cards[id].choices.find(x=>x!==data.cards[id].answer)));
  assert(E.finish(fallback));assert.equal(E.conceptPlan(fallback).pairs.length,0);
  const c2=await browser.newContext({viewport,reducedMotion:'reduce',serviceWorkers:'block'}),p2=await c2.newPage();
  await c2.addInitScript(({key,seed})=>{if(location.origin!=='null'&&!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(seed))},{key,seed:J(fallback)});
  await p2.goto(base,{waitUntil:'domcontentloaded'});await p2.addStyleTag({content:'#splash{opacity:0!important;visibility:hidden!important;pointer-events:none!important}'});await p2.locator('.training-button-quizz').click();
  await p2.frameLocator('#quizz-frame').locator('#qpjb-v55-free-return').waitFor({state:'visible',timeout:30000});
  const f2=p2.frames().find(f=>new URL(f.url()).pathname.endsWith('/quizz-parcours-fixe-preview.html'));
  await f2.waitForFunction(()=>window.QPJBFixedPilot&&!document.documentElement.classList.contains('qpjb-fixed-boot'));
  await f2.locator('#parcours-catchup').click();await f2.waitForFunction(()=>!!QPJBFixedPilot.state().active);
  const actual=await f2.evaluate(()=>QPJBFixedPilot.state().active);
  assert.deepEqual(actual.ids,J(E.facts(fallback).pending));assert(!Object.hasOwn(actual,'remedyPolicy'));
  assert.equal(await f2.locator('#fixed-concept-start,#fixed-concept-note,#fixed-concept-next').count(),0);
  console.log('CONCEPT_REMEDY_EXACT_FALLBACK_PASS',JSON.stringify({type,viewport,ids:actual.ids.length}));
  await c2.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});

