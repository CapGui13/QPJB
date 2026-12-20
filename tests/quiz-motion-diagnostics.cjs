const {chromium,webkit}=require('playwright');
const url=process.argv[2]||'http://localhost:8000/quizz-parcours-fixe-preview.html';
async function measure(engine,viewport){
 const browser=await engine.launch();
 try{
 const page=await browser.newPage({viewport,hasTouch:viewport.width<500});
 page.on('pageerror',e=>console.error(engine.name(),e.message));
 await page.goto(url);
 await page.locator('#parcours-start').click();
 const toggle=page.locator('#bid-key-toggle');
 await toggle.waitFor({timeout:15000});
 await page.evaluate(()=>{window.__motion=[];let last=0;function sample(t){if(t-last>=12){last=t;const k=document.querySelector('#bid-keypad');window.__motion.push({t,y:scrollY,h:document.documentElement.scrollHeight,keypad:k?.getBoundingClientRect().height||0});if(window.__motion.length>3000)window.__motion.shift()}requestAnimationFrame(sample)}requestAnimationFrame(sample)});
 for(let i=0;i<4;i++){
 const action=await toggle.getAttribute('aria-expanded')==='true'?'collapse':'open';
 await page.evaluate(()=>window.__motion=[]);
 await toggle.click();
 await page.waitForTimeout(700);
 const samples=await page.evaluate(()=>window.__motion);
 console.log(JSON.stringify({browser:engine.name(),viewport,action,iteration:i,samples}));
 }
 await page.close();
 }finally{await browser.close()}
}
(async()=>{const results=await Promise.allSettled([chromium,webkit].flatMap(engine=>[{width:1649,height:790},{width:390,height:844}].map(viewport=>measure(engine,viewport))));for(const r of results)if(r.status==='rejected'){console.error(r.reason);process.exitCode=1}})();
