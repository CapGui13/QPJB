'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {chromium,webkit,devices}=require('playwright');
const site=path.resolve(process.argv[2]||'_public_site');
const catalogue=JSON.parse(fs.readFileSync(path.join(site,'catalogue.json'),'utf8'));
const mime={'.html':'text/html','.js':'application/javascript','.json':'application/json','.css':'text/css',
 '.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{
 try{
  const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  if(!pathname.startsWith('/QPJB/'))throw Error('outside site');
  let file=path.resolve(site,pathname.slice(6));
  if(file!==site&&!file.startsWith(site+path.sep))throw Error('unsafe');
  if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');
  res.writeHead(200,{'content-type':mime[path.extname(file)]||'application/octet-stream'});
  res.end(fs.readFileSync(file));
 }catch(e){if(!res.headersSent)res.writeHead(404);res.end();}
});
async function scenario(browser,base,legacy){
 const context=await browser.newContext({...devices['iPhone 12'],locale:'fr-FR',serviceWorkers:'block'});
 try{
  const page=await context.newPage();
  const requests=[],errors=[];
  await context.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  page.on('request',r=>{if(r.url().startsWith(base))requests.push(r.url())});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)errors.push(r.status()+' '+r.url())});
  if(legacy){
    const old={...catalogue,images:catalogue.images.map(({name,url})=>({name,url}))};
    await page.addInitScript(data=>{try{localStorage.setItem('qpjb-catalogue-v2',JSON.stringify(data))}catch(_){}},old);
  }
  await page.goto(base,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.querySelector('.splash-stack').classList.contains('intro-ready'));
  const splash=await page.evaluate(()=>({
    prepared:!!window.QPJB_SPLASH_V1,
    purple:document.querySelector('#splash-original').naturalWidth,
    blue:document.querySelector('#splash-blue').naturalWidth,
    opacity:document.querySelector('#splash-blue').classList.contains('ready')
  }));
  assert(splash.prepared&&splash.purple>0&&splash.blue===splash.purple&&splash.opacity);
  await page.waitForFunction(()=>document.querySelector('#splash').classList.contains('fade-out'));
  const thumb=page.locator('.img-thumb').first();
  await thumb.waitFor({state:'visible'});
  await page.waitForFunction(()=>document.querySelector('.img-thumb')?.naturalWidth===270);
  assert.equal(await page.locator('.img-thumb').count(),catalogue.images.length);
  assert.equal(requests.filter(u=>u.includes('/Docs/')).length,0,'no original document requested at startup');
  assert.equal(requests.filter(u=>u.includes('QPJB%20App.png')).length,0,'no original splash requested');
  await page.evaluate(()=>{window.firstThumb=document.querySelector('.img-thumb')});
  await page.evaluate(()=>discoverSeances(true));
  assert(await page.evaluate(()=>window.firstThumb===document.querySelector('.img-thumb')),'unchanged catalogue must not recreate thumbnails');
  await thumb.click();
  await page.waitForFunction(()=>document.querySelector('#lightbox-img-a').naturalWidth>270);
  assert(requests.some(u=>u.includes('/Docs/')&&u.includes('?v=')),'full-size document loaded on demand');
  assert.deepEqual(errors,[]);
  console.log('DOCUMENT_MEDIA_BROWSER_PASS',legacy?'legacy catalogue':'cold start',splash);
 }finally{await context.close()}
}
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port+'/QPJB/';
 try{
  for(const [name,engine] of [['chromium',chromium],['webkit',webkit]]){
   const browser=await engine.launch({headless:true});
   try{
    await scenario(browser,base,false);
    await scenario(browser,base,true);
    console.log('MEDIA_MOBILE_PASS',name);
   }finally{await browser.close()}
  }
 }finally{await new Promise(resolve=>server.close(resolve))}
})().catch(err=>{console.error(err);process.exitCode=1});
