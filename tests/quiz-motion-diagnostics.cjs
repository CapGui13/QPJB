// Run against a locally served production build: node tests/quiz-motion-diagnostics.cjs URL
const {chromium,webkit}=require('playwright');
(async()=>{
 for(const engine of [chromium,webkit]){
 const browser=await engine.launch();
 try{
 for(const viewport of [{width:1649,height:790},{width:390,height:844}]){
 const page=await browser.newPage({viewport});
 await page.goto(process.argv[2]||'http://localhost:8000/quizz-parcours-fixe-preview.html');
 await page.evaluate(()=>{window.__motion=[];let last=0;function sample(t){if(t-last>=12){last=t;const k=document.querySelector('#bid-keypad');window.__motion.push({t,y:scrollY,h:document.documentElement.scrollHeight,keypad:k?.getBoundingClientRect().height||0});if(window.__motion.length>3000)window.__motion.shift()}requestAnimationFrame(sample)}requestAnimationFrame(sample)});
 const start=page.locator('#parcours-start');
 await start.waitFor({timeout:15000}); await start.click();
 const toggle=page.locator('#bid-key-toggle');
 try{await toggle.waitFor({timeout:15000});}catch(e){console.error(await page.locator('body').innerText());await page.screenshot({path:'motion-failure.png'});throw e;}
 if(await toggle.getAttribute('aria-expanded')!=='true')await toggle.click();
 await page.waitForTimeout(600);
 await page.evaluate(()=>window.__motion=[]);
 await toggle.click();
 await page.waitForTimeout(700);
 const samples=await page.evaluate(()=>window.__motion);
 console.log(JSON.stringify({browser:engine.name(),viewport,action:'collapse',samples}));
 await page.close();
 }
 }finally{await browser.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
