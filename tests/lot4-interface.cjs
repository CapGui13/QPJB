const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const base='http://127.0.0.1:8765/QPJB/';
(async()=>{
 const browser=await (process.env.PW_BROWSER==='webkit'?webkit:chromium).launch();
 fs.mkdirSync('/tmp/lot4-screenshots',{recursive:true});
 try{
 for(const width of [360,390,1280]){
  const context=await browser.newContext({viewport:{width,height:844},serviceWorkers:'block'});
  const page=await context.newPage();
  for(const [name,route] of [['legacy','quizz.html'],['v55','quizz-parcours-fixe-preview.html']]){
   await page.goto(base+route);
   await page.waitForFunction(()=>document.querySelector('#new')&& !document.documentElement.classList.contains('qpjb-fixed-boot'));
   if(name==='v55')await page.locator('#qpjb-v55-free-return').waitFor();
   const geometry=await page.evaluate(()=>{
    const visible=e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden';
    return {title:document.title,width:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth,
      controls:[...document.querySelectorAll('select')].filter(visible).map(e=>({id:e.id,width:e.getBoundingClientRect().width,columns:getComputedStyle(e.closest('.control-row')||e.parentElement).gridTemplateColumns})),
      smallTargets:[...document.querySelectorAll('button,a,select')].filter(visible).map(e=>({id:e.id,text:e.textContent.trim().slice(0,70),height:e.getBoundingClientRect().height,width:e.getBoundingClientRect().width})).filter(e=>e.height<40||e.width<40)};
   });
   await page.screenshot({path:'/tmp/lot4-screenshots/'+name+'-'+width+'.png',fullPage:true});
   console.log(JSON.stringify({name,width,geometry}));
   assert.ok(geometry.scrollWidth<=geometry.width+1,'No horizontal overflow');
   assert.deepEqual(geometry.smallTargets,[],'Visible controls have at least 40px touch targets');
   if(name==='legacy'){
    assert.equal(geometry.title,'QPJB — Quiz libre');
    if(width===360)assert.ok(geometry.controls.filter(e=>['difficulty','mode'].includes(e.id)).every(e=>e.width>=250),'Narrow selects use full row');
   }else assert.equal(await page.locator('#fixed-import').textContent(),'Importer un fichier de progression (JSON)');
  }
  await context.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
