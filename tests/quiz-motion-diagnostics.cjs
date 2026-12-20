const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');fs.mkdirSync('motion-screenshots',{recursive:true});
const url=process.argv[2]||'http://localhost:8000/quizz-parcours-fixe-preview.html';
async function measure(engine,viewport,embedded){
 const browser=await engine.launch();
 try{
 const page=await browser.newPage({viewport,hasTouch:viewport.width<500,reducedMotion:'no-preference'});
 const badAssets=[];page.on('response',r=>{if(r.status()>=400&&new URL(r.url()).origin===new URL(url).origin&&/\.(?:js|css|html)(?:\?|$)/i.test(r.url()))badAssets.push([r.status(),r.url()])});
 const label=`${engine.name()}-${viewport.width}-${embedded?'iframe':'standalone'}`;
 const pageErrors=[];page.on('pageerror',e=>{pageErrors.push(e.message);console.error(engine.name(),e.message)});
 let frame=page;
 if(embedded){await page.goto(new URL('./',url).href);await page.evaluate(()=>qpjbQuizzShow());frame=page.frameLocator('#quizz-frame');const entry=frame.locator('#qpjb-fixed-start');await entry.focus();const prefetch=await frame.locator('link[rel="prefetch"]').evaluateAll(nodes=>nodes.filter(n=>n.href.includes('quizz-parcours-fixe-preview.html')).length);const saveData=await frame.locator('body').evaluate(()=>!!navigator.connection?.saveData);if(!saveData)assert.equal(prefetch,1,'guided parcours should prefetch on focus');const t=Date.now();await entry.click();await frame.locator('#parcours-start').waitFor({timeout:30000});console.log(JSON.stringify({browser:engine.name(),viewport,embedded,loadMs:Date.now()-t}));}else await page.goto(url);
 await frame.locator('#parcours-start').waitFor({timeout:30000});
 await frame.locator('body').evaluate(()=>new Promise((resolve,reject)=>{const end=Date.now()+15000;const check=()=>window.QPJBFixedPilot&&!document.documentElement.classList.contains('qpjb-fixed-boot')?resolve():Date.now()>end?reject(new Error('V55 not ready')):setTimeout(check,30);check()}));
 const resourceProfile=await frame.locator('body').evaluate(()=>({navigationMs:Math.round(performance.getEntriesByType('navigation')[0]?.duration||0),resourceCount:performance.getEntriesByType('resource').length,resourceTransferBytes:performance.getEntriesByType('resource').reduce((n,r)=>n+(r.transferSize||0),0),candidateBannerVisible:!!document.querySelector('#qpjb-build-identification'),bootClassPresent:document.documentElement.classList.contains('qpjb-fixed-boot')}));
 assert.equal(resourceProfile.candidateBannerVisible,false,'candidate banner must never appear in published V55');
 assert.equal(resourceProfile.bootClassPresent,false,'embedded loading veil must clear');
 console.log(JSON.stringify({browser:engine.name(),viewport,embedded,action:'resource-profile',resourceProfile}));
 const startAt=Date.now();
 const preStart=await frame.locator('body').evaluate(()=>({scrollY:window.scrollY,activeId:document.activeElement?.id||''}));
 await frame.locator('#parcours-start').click();
 const toggle=frame.locator('#bid-key-toggle');
 await toggle.waitFor({timeout:15000});
 const startLatencyMs=Date.now()-startAt;
 const startState=await frame.locator('body').evaluate(()=>({scrollY:window.scrollY,parentY:parent.scrollY,activeId:document.activeElement?.id||'',scrollHeight:document.documentElement.scrollHeight}));
 assert.equal(startState.scrollY,0,'starting parcours must land at top of quiz');
 assert(['question-heading','free-answer'].includes(startState.activeId),'parcours must focus its question or answer');
 console.log(JSON.stringify({browser:engine.name(),viewport,embedded,action:'start-parcours',startLatencyMs,preStart,startState}));
 const doc=frame.locator('body'); await doc.evaluate(()=>{window.__motion=[];let last=0;function sample(t){if(t-last>=12){last=t;const k=document.querySelector('#bid-keypad');window.__motion.push({t,y:scrollY,parentY:parent.scrollY,h:document.documentElement.scrollHeight,frameHeight:window.frameElement?.getBoundingClientRect().height||0,keypad:k?.getBoundingClientRect().height||0,hidden:k?.hidden,open:k?.classList.contains('is-open'),margin:k?getComputedStyle(k).marginTop:null,form:document.querySelector('.free-answer-form')?.getBoundingClientRect().height,gap:getComputedStyle(document.querySelector('.free-answer-form')||document.body).rowGap,display:getComputedStyle(document.querySelector('.free-answer-form')||document.body).display,children:[...(document.querySelector('.free-answer-form')?.children||[])].map(e=>({id:e.id,cls:e.className,h:e.getBoundingClientRect().height,mt:getComputedStyle(e).marginTop,mb:getComputedStyle(e).marginBottom})),nextTop:document.querySelector('.nextrow')?.getBoundingClientRect().top,bodyHeight:document.querySelector('#body')?.getBoundingClientRect().height,parentMax:parent.document.documentElement.scrollHeight-parent.innerHeight,frameTop:window.frameElement?.getBoundingClientRect().top||0,viewport:innerHeight});if(window.__motion.length>3000)window.__motion.shift()}requestAnimationFrame(sample)}requestAnimationFrame(sample)});
 for(let i=0;i<4;i++){
 const action=await toggle.getAttribute('aria-expanded')==='true'?'collapse':'open';
 await toggle.scrollIntoViewIfNeeded();
 await doc.evaluate(()=>window.__motion=[]);
 await toggle.click();
 await page.waitForTimeout(700);
 const samples=await doc.evaluate(()=>window.__motion);
 if(action==='collapse'){const end=samples.findIndex(p=>p.hidden);assert(end>0,'collapse must reach hidden');const before=samples[end-1],after=samples[end];console.log('HIDE_CHECK '+JSON.stringify({label,before,after}));assert(Math.abs(after.form-before.form)<=2,'Final hide must not change form height by more than 2px');assert.equal(after.gap,'0px','Effective form gap must be zero');const settled=samples.slice(end,end+8);assert(settled.every(p=>Math.abs(p.parentY-after.parentY)<=2&&Math.abs(p.y-after.y)<=2&&Math.abs(p.frameHeight-after.frameHeight)<=2),'No delayed scroll or iframe jump after hide');console.log('FINAL_FRAME_TRACE '+JSON.stringify({label,iteration:i,frames:samples.slice(Math.max(0,end-10),end+8),lateSteps:samples.slice(Math.max(0,end-5),end+8).map((p,j,a)=>j?{dt:p.t-a[j-1].t,scroll:p.parentY-a[j-1].parentY,own:p.y-a[j-1].y,frame:p.frameHeight-a[j-1].frameHeight,next:p.nextTop-a[j-1].nextTop}:null)}));}
 const parentYs=samples.map(p=>p.parentY);const scrollJump=parentYs.length?Math.max(...parentYs)-Math.min(...parentYs):0;
 if(action==='collapse'){const ownYs=samples.map(p=>p.y);const ownJump=ownYs.reduce((max,y,i)=>i?Math.max(max,Math.abs(y-ownYs[i-1])):max,0);assert(ownJump<=80,`Unexpected single-frame quiz scroll jump ${ownJump}px during keypad collapse`);
 const collapsed=await doc.evaluate(()=>({spacer:document.querySelector('#body').style.minHeight,keypadHeight:document.querySelector('#bid-keypad').getBoundingClientRect().height,hidden:document.querySelector('#bid-keypad').hidden}));assert.deepEqual(collapsed,{spacer:'',keypadHeight:0,hidden:true},'No residual keypad spacer');if(i<2)await page.screenshot({path:`motion-screenshots/${label}-collapsed.png`});}
 const frameHeights=samples.map(p=>p.frameHeight);const frameHeightRange=frameHeights.length?Math.max(...frameHeights)-Math.min(...frameHeights):0;
 const keypadHeights=samples.map(p=>p.keypad);const keypadHeightRange=keypadHeights.length?Math.max(...keypadHeights)-Math.min(...keypadHeights):0;
 console.log(JSON.stringify({browser:engine.name(),viewport,embedded,action,iteration:i,scrollJump,frameHeightRange,keypadHeightRange,samples}));
 const parentStep=parentYs.reduce((max,y,i)=>i?Math.max(max,Math.abs(y-parentYs[i-1])):max,0);if(action==='collapse' && parentStep>80)throw new Error(`Unexpected single-frame parent scroll jump ${parentStep}px on keyboard collapse (${engine.name()}, ${viewport.width}px, embedded=${embedded})`);
 }
 if(await toggle.getAttribute('aria-expanded')!=='true')await toggle.click();
 await page.waitForTimeout(450);
 await doc.evaluate(()=>window.__motion=[]);
 await frame.locator('#show-choices').click();
 await page.waitForTimeout(750);
 assert(await frame.locator('#show-choices').count()===0 || await frame.locator('#show-choices').isDisabled(),'reveal must be irreversible');
 assert(await frame.locator('#bid-key-toggle').count()===0 || await frame.locator('#bid-key-toggle').isDisabled(),'keyboard must be removed or disabled after reveal');
 console.log(JSON.stringify({browser:engine.name(),viewport,embedded,action:'reveal',samples:await doc.evaluate(()=>window.__motion)}));
 const choices=frame.locator('#answers button:not([disabled])');
 assert(await choices.count()>0,'answer choices must be available');
 await doc.evaluate(()=>window.__motion=[]);
 await choices.first().click();
 await page.waitForTimeout(750);
 assert(await frame.locator('#next').isEnabled(),'next must be enabled after answer');
 console.log(JSON.stringify({browser:engine.name(),viewport,embedded,action:'answer',samples:await doc.evaluate(()=>window.__motion)}));
 const engineBefore=await doc.evaluate(()=>QPJBFixedPilot.state());assert.equal(engineBefore.active.answers.length,1);
 const persistedBefore=await doc.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>/fixed|qpjb|parcours/i.test(k))));
 await frame.locator('#next').click();
 await page.waitForTimeout(750);
 const persistedAfter=await doc.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>/fixed|qpjb|parcours/i.test(k))));
 assert(Object.keys(persistedAfter).length>0,'guided quiz must persist progression in localStorage');
 console.log(JSON.stringify({browser:engine.name(),viewport,embedded,action:'persistence-write',keys:Object.keys(persistedAfter),changed:Object.keys(persistedAfter).filter(k=>persistedAfter[k]!==persistedBefore[k])}));
 const nextState=await doc.evaluate(()=>({minHeight:document.querySelector('#body')?.style.minHeight||'',height:document.documentElement.scrollHeight,scrollY:window.scrollY,parentY:parent.scrollY}));
 assert.equal(nextState.minHeight,'','keyboard height reservation must be released on next question');
 assert(await frame.locator('#bid-key-toggle').count()>0,'next question must display the bidding controls');
 // Stress cancellation of in-flight keypad animations after changing question.
 // DOM clicks avoid Playwright's actionability wait and exercise the actual handler.
 const rapid=await doc.evaluate(async()=>{
   const toggle=document.querySelector('#bid-key-toggle');
   const start=toggle.getAttribute('aria-expanded')==='true';
   for(let i=0;i<6;i++){toggle.click();await new Promise(r=>setTimeout(r,45))}
   await new Promise(r=>setTimeout(r,650));
   const keypad=document.querySelector('#bid-keypad');
   return {start,expanded:toggle.getAttribute('aria-expanded')==='true',hidden:keypad.hidden,
     openClass:keypad.classList.contains('is-open'),minHeight:document.querySelector('#body')?.style.minHeight||''};
 });
 assert.equal(rapid.expanded,rapid.start,'even number of rapid toggles must preserve starting state');
 assert.equal(rapid.hidden,!rapid.expanded,'keypad hidden state must agree with expanded state');
 assert.equal(rapid.openClass,rapid.expanded,'keypad CSS state must agree with expanded state');
 if(rapid.expanded)assert.equal(rapid.minHeight,'','expanded keypad must not retain stale collapsed-height reservation');
 console.log(JSON.stringify({browser:engine.name(),viewport,embedded,action:'rapid-toggle',rapid}));
 // A full document reload must not erase the saved guided-quiz state.
 const savedState=await doc.evaluate(()=>QPJBFixedPilot.state());
 const saved=await doc.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>/fixed|qpjb|parcours/i.test(k))));
 await frame.locator('body').evaluate(()=>location.reload());
 await frame.locator('#parcours-start').waitFor({timeout:30000});
 await frame.locator('body').evaluate(()=>new Promise(resolve=>{const check=()=>window.QPJBFixedPilot?resolve():setTimeout(check,30);check()}));
 assert.deepEqual(await frame.locator('body').evaluate(()=>QPJBFixedPilot.state()),savedState);
 const restored=await frame.locator('body').evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>/fixed|qpjb|parcours/i.test(k))));
 assert.deepEqual(restored,saved,'progress storage must survive a full document reload');
 console.log(JSON.stringify({browser:engine.name(),viewport,embedded,action:'persistence-reload',keys:Object.keys(restored).length}));
 console.log(JSON.stringify({browser:engine.name(),viewport,embedded,action:'next',nextState,keyboardExpanded:rapid.expanded}));
 assert.deepEqual(badAssets,[],'no missing runtime assets');
 assert.deepEqual(pageErrors,[],`unexpected page errors in ${engine.name()} ${viewport.width}px embedded=${embedded}`);
 await page.close();
 }finally{await browser.close()}
}
(async()=>{const cases=[chromium,webkit].flatMap(engine=>[{width:1649,height:790},{width:390,height:844}].flatMap(viewport=>[false,true].map(embedded=>({engine,viewport,embedded}))));let failures=0;for(let i=0;i<cases.length;i+=2){const results=await Promise.allSettled(cases.slice(i,i+2).map(c=>measure(c.engine,c.viewport,c.embedded)));for(const r of results)if(r.status==='rejected'){failures++;console.error(r.reason)}}console.log(JSON.stringify({action:'suite-summary',scenarios:cases.length,failures}));if(failures)process.exitCode=1})().catch(e=>{console.error(e);process.exitCode=1});

