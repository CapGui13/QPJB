const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const base=process.argv[2]||'http://localhost:8000/QPJB/';
(async()=>{for(const engine of [chromium,webkit]){
 const browser=await engine.launch();try{
 for(const colorScheme of ['light','dark'])for(const width of [320,375,1024]){
 const page=await browser.newPage({viewport:{width,height:800},colorScheme,reducedMotion:'reduce'});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'quizz-parcours-fixe-preview.html');
 await page.waitForFunction(()=>window.QPJBFixedPilot&&!document.documentElement.classList.contains('qpjb-fixed-boot'));
 await page.locator('#parcours-start').click();await page.locator('#show-choices').click();await page.locator('#answers button:not([disabled])').first().click();
 const p=page.locator('#answer-feedback .feedback-explanation').first();await p.waitFor();
 const style=await p.evaluate(el=>({font:getComputedStyle(el).fontSize,line:parseFloat(getComputedStyle(el).lineHeight),overflow:el.scrollWidth-el.clientWidth,text:el.textContent.trim()}));
 assert.equal(style.font,'15px');assert.ok(style.line>=26);assert.ok(style.overflow<=2);assert.ok(style.text.length>0);assert.deepEqual(errors,[]);
 console.log(engine.name(),colorScheme,width,'PASS',style.font,style.line);await page.close();
 }
 }finally{await browser.close()}
}})().catch(e=>{console.error(e);process.exitCode=1});
