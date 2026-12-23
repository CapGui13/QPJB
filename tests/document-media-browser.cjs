'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {chromium,webkit,devices}=require('playwright');
const site=path.resolve(process.argv[2]||'_public_site');
const catalogue=JSON.parse(fs.readFileSync(path.join(site,'catalogue.json'),'utf8'));
const {createHash}=require('node:crypto');
const extraSource=catalogue.images.find(x=>x.url.endsWith('.png')&&x.thumb);
assert(extraSource,'PNG fixture required');
const extraBytes=Buffer.concat([fs.readFileSync(path.join(site,decodeURIComponent(extraSource.url))),Buffer.from('\n')]);
const extraDigest=createHash('sha256').update(extraBytes).digest('hex');
const extra={name:'08 - Fiche ajoutée.png',url:'./Docs/08%20-%20Fiche%20ajout%C3%A9e.png',
 fullUrl:'./Docs/08%20-%20Fiche%20ajout%C3%A9e.png?v='+extraDigest,thumb:'./media/thumbs/v1-'+extraDigest+'.webp'};
const extraThumb=fs.readFileSync(path.join(site,extraSource.thumb));
let updated=false;
const served=[];
const mime={'.html':'text/html','.js':'application/javascript','.json':'application/json','.css':'text/css',
 '.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{
 try{
  const url=new URL(req.url,'http://localhost');
  const pathname=decodeURIComponent(url.pathname);
  served.push(url.pathname+url.search);
  if(updated&&pathname==='/QPJB/catalogue.json'){
    res.writeHead(200,{'content-type':'application/json','cache-control':'no-store'});
    res.end(JSON.stringify({...catalogue,images:[...catalogue.images,extra]}));return;
  }
  if(updated&&pathname==='/QPJB/'+decodeURIComponent(extra.url.slice(2))){
    res.writeHead(200,{'content-type':'image/png'});res.end(extraBytes);return;
  }
  if(updated&&pathname==='/QPJB/'+extra.thumb.slice(2)){
    res.writeHead(200,{'content-type':'image/webp'});res.end(extraThumb);return;
  }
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
  await page.waitForFunction(()=>parseFloat(getComputedStyle(document.querySelector('#lightbox-img-a')).opacity)>.98);
  if(!legacy){
    const expectDoc=async index=>{
      await page.waitForFunction(index=>lightboxIdx===index&&!_lbBusy&&document.querySelector('#lightbox-img-a').naturalWidth>270&&document.querySelector('#lightbox-img-a').src===new URL(lightboxImages[index].url,location.href).href,index);
    };
    const swipe=async points=>page.evaluate(points=>{
      const y=innerHeight/2,x=innerWidth/2;
      for(let i=0;i<points.length;i++){
        const type=i===0?'touchstart':i===points.length-1?'touchend':'touchmove';
        const ev=new Event(type,{bubbles:true,cancelable:true});
        const point={clientX:x+points[i],clientY:y};
        Object.defineProperty(ev,'touches',{value:type==='touchend'?[]:[point]});
        Object.defineProperty(ev,'changedTouches',{value:[point]});
        document.dispatchEvent(ev);
      }
    },points);
    await page.locator('#lightbox-next').click();await expectDoc(1);
    // Reversal uses the actual document on the final side, not the first side dragged towards.
    await swipe([0,-90,180,180]);await expectDoc(0);
    // Fast consecutive gestures must settle on the newest document and retain HD.
    await swipe([0,-180,-180]);await page.waitForTimeout(60);await swipe([0,-180,-180]);await expectDoc(2);
    // An interrupted partial drag has no stale second image or stuck scroll lock.
    await page.evaluate(()=>{
      const x=innerWidth/2,y=innerHeight/2;
      for(const [type,dx] of [['touchstart',0],['touchmove',50],['touchcancel',50]]){
        const ev=new Event(type,{bubbles:true,cancelable:true}),p={clientX:x+dx,clientY:y};
        Object.defineProperty(ev,'touches',{value:type==='touchcancel'?[]:[p]});Object.defineProperty(ev,'changedTouches',{value:[p]});document.dispatchEvent(ev);
      }
    });
    await expectDoc(2);assert.equal(await page.locator('#lightbox-img-b').evaluate(el=>parseFloat(getComputedStyle(el).opacity)),0);
    await page.locator('.lightbox-close').click();
    await page.waitForFunction(()=>!document.querySelector('#lightbox').classList.contains('open')&&!document.querySelector('#lightbox').classList.contains('closing')&&document.body.style.overflow==='');
    console.log('DOCUMENT_MOTION_PASS','HD opening, reversal, fast swipe, cancel, close');
  }
  assert.deepEqual(errors,[]);
  console.log('DOCUMENT_MEDIA_BROWSER_PASS',legacy?'legacy catalogue':'cold start',splash);
 }finally{await context.close()}
}
async function offlineScenario(browser,base){
 const context=await browser.newContext({...devices['iPhone 12'],locale:'fr-FR',serviceWorkers:'allow'});
 try {
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{Object.defineProperty(navigator,'connection',{configurable:true,value:{type:'unknown',effectiveType:'2g',saveData:true}})});
  await page.goto(base,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!navigator.serviceWorker?.controller,null,{timeout:35000});
  await page.waitForFunction(()=>document.querySelector('#splash').classList.contains('fade-out'));
  assert.equal(await page.locator('#training-frame').getAttribute('src'),'about:blank','Save-data skips eager training preparation');
  // User explicitly opts in on the constrained emulated network; stays opted in on reload.
  assert.equal(await page.locator('#qpjb-offline-controls').isVisible(),false,'Offline controls stay hidden on the home screen');
  // Reveal the retained control only inside this regression test.
  await page.locator('#qpjb-offline-controls').evaluate(el=>el.removeAttribute('data-qpjb-feature-hidden'));
  await page.locator('#qpjb-offline-download').click();
  await page.waitForFunction(()=>document.querySelector('#docs-offline-status')?.dataset.ready==='true',null,{timeout:90000});
  const entries=await page.evaluate(async()=>{
    const cache=await caches.open('qpjb-media-v1');
    return (await cache.keys()).map(req=>req.url);
  });
  for (const img of catalogue.images) {
    assert(entries.includes(new URL(img.fullUrl,base).href),'original stored without opening: '+img.name);
    if(img.thumb)assert(entries.includes(new URL(img.thumb,base).href),'thumbnail stored: '+img.name);
  }
  // Simulate a later publication. No existing asset may be fetched a second time.
  updated=true;
  const previous=served.length;
  await page.reload({waitUntil:'domcontentloaded',timeout:30000});
  await page.waitForFunction(count=>document.querySelectorAll('.img-thumb').length===count,catalogue.images.length+1);
  await page.waitForFunction(()=>document.querySelector('#docs-offline-status')?.dataset.ready==='true',null,{timeout:90000});
  const freshRequests=served.slice(previous);
  assert(freshRequests.includes(new URL(extra.fullUrl,base).pathname+new URL(extra.fullUrl,base).search),'new original fetched automatically');
  assert(freshRequests.includes(new URL(extra.thumb,base).pathname),'new thumbnail fetched automatically');
  for(const img of catalogue.images){
    const u=new URL(img.fullUrl,base);
    assert(!freshRequests.includes(u.pathname+u.search),'existing original must not be fetched again: '+img.name);
  }
  await context.setOffline(true);
  await page.reload({waitUntil:'domcontentloaded',timeout:30000});
  await page.waitForFunction(()=>document.querySelector('#docs-offline-status')?.dataset.ready==='true',null,{timeout:35000});
  const thumbs=page.locator('.img-thumb');
  const allImages=[...catalogue.images,extra];
  assert.equal(await thumbs.count(),allImages.length);
  for(let i=0;i<allImages.length;i++){
    await thumbs.nth(i).scrollIntoViewIfNeeded();
    await page.waitForFunction(i=>document.querySelectorAll('.img-thumb')[i].naturalWidth===270,i);
    // Verify full-resolution image decoding via the actual offline service worker.
    const decoded=await page.evaluate(url=>new Promise(resolve=>{
      const image=new Image();
      image.onload=()=>resolve(image.naturalWidth>270);
      image.onerror=()=>resolve(false);
      image.src=url;
    }),new URL(allImages[i].fullUrl,base).href);
    assert(decoded,'original available offline: '+allImages[i].name);
  }
  await thumbs.first().click();
  await page.waitForFunction(()=>document.querySelector('#lightbox-img-a').naturalWidth>270);
  assert.deepEqual(errors,[]);
  console.log('DOCUMENTS_OFFLINE_PASS',allImages.length,'previously unopened originals including newly published document');
  console.log('DOCUMENTS_UPDATE_PASS','new document downloaded, existing originals reused');
 }finally{updated=false;await context.close()}
}
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port+'/QPJB/';
 try{
  for(const [name,engine] of [['chromium',chromium],['webkit',webkit]].filter(([name])=>!process.env.PW_BROWSER||name===process.env.PW_BROWSER)){
   const browser=await engine.launch({headless:true,...(process.env.PW_EXECUTABLE?{executablePath:process.env.PW_EXECUTABLE,args:name==='chromium'?['--no-sandbox','--disable-dev-shm-usage']:[]}:{} )});
   try{
    await scenario(browser,base,false);
    await scenario(browser,base,true);
    await offlineScenario(browser,base);
    console.log('MEDIA_MOBILE_PASS',name);
   }finally{await browser.close()}
  }
 }finally{await new Promise(resolve=>server.close(resolve))}
})().catch(err=>{console.error(err);process.exitCode=1});
