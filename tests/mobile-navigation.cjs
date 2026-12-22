const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const base=process.argv[2]||'http://localhost:8000/QPJB/';
(async()=>{for(const engine of [chromium,webkit])for(const viewport of [{width:320,height:568},{width:375,height:667},{width:768,height:1024}]){
 const browser=await engine.launch();try{
 const page=await browser.newPage({viewport,hasTouch:true,isMobile:true});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base);const button=page.locator('.training-button[data-training-mode="bidding"]');
 await button.waitFor();await page.waitForTimeout(2300);
 await button.scrollIntoViewIfNeeded();
 const before=await page.evaluate(()=>window.scrollY);
 await button.click();const frame=page.frameLocator('#training-frame');
 await frame.locator('.training-overview').waitFor({timeout:30000});
 await page.locator('.training-return').click();await page.locator('#vhome').waitFor({state:'visible'});
 await page.waitForTimeout(900);
 assert.ok(Math.abs(await page.evaluate(()=>window.scrollY)-before)<=3,'home scroll restoration');
 await button.click();await frame.locator('.training-overview').waitFor({timeout:30000});
 for(const size of [viewport,{width:viewport.height,height:viewport.width},viewport]){
 await page.setViewportSize(size);await page.waitForTimeout(300);
 assert.ok(await frame.locator('html').evaluate(el=>el.scrollWidth<=el.clientWidth+2),'training horizontal overflow '+JSON.stringify(size));
 }
 await page.locator('.training-return').click();await page.locator('#vhome').waitFor({state:'visible'});
 await page.locator('.training-button[data-training-mode="quizz"]').click();
 await page.frameLocator('#quizz-frame').locator('#qpjb-v55-free-return').waitFor({timeout:30000});
 assert.ok(await page.frameLocator('#quizz-frame').locator('html').evaluate(el=>el.scrollWidth<=el.clientWidth+2),'quiz horizontal overflow');
 assert.deepEqual(errors,[]);console.log(engine.name(),viewport,'PASS');
 }finally{await browser.close()}
}})().catch(e=>{console.error(e);process.exitCode=1});
