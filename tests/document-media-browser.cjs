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
  // Capture the real animation at invocation, rather than racing a
  // 380ms transient object and recomputing pose after viewport movement.
  await page.evaluate(()=>{
    const animate=Element.prototype.animate;
    Element.prototype.animate=function(keyframes,options){
      const result=animate.call(this,keyframes,options);
      if(this.id==='lightbox-img-a'&&options?.duration===380&&!window.__documentOpeningProof){
        const pose=documentThumbPose(this,lightboxIdx),style=document.createElement('div').style;
        if(pose){style.transform=pose.transform;style.clipPath=pose.clipPath;}
        const frames=result.effect.getKeyframes();
        const thumb=document.querySelectorAll('.img-thumb')[lightboxIdx].getBoundingClientRect();
        const track=document.querySelector('#lightbox-track').getBoundingClientRect(),matrix=new DOMMatrix(frames[0].transform);
        const scale=Math.hypot(matrix.m11,matrix.m12);
        const centerError=Math.hypot(track.left+track.width/2+matrix.m41-thumb.left-thumb.width/2,track.top+track.height/2+matrix.m42-thumb.top-thumb.height/2);
        const cover=Math.max(thumb.width/this.offsetWidth,thumb.height/this.offsetHeight);
        // Verify geometry before any animation/scroll can change layout. CSS
        // serialization differences (scale vs scale(x,y)) are immaterial.
        const clip=(frames[0].clipPath.match(/-?[\d.]+px/g)||[]).map(parseFloat);
        const expectedCrop=[Math.max(0,(this.offsetHeight-thumb.height/scale)/2),Math.max(0,(this.offsetWidth-thumb.width/scale)/2)];
        window.__documentOpeningProof={duration:result.effect.getTiming().duration,from:frames[0],to:frames.at(-1),pose:pose?{transform:style.transform,clipPath:style.clipPath}:null,centerError,scale,cover,clip,expectedCrop};
      }
      return result;
    };
  });
  await thumb.click();
  await page.waitForFunction(()=>document.querySelector('#lightbox-img-a').naturalWidth>270);
  assert(requests.some(u=>u.includes('/Docs/')&&u.includes('?v=')),'full-size document loaded on demand');
  // The actual HD layer starts at the clicked thumb's position with a square
  // crop, then expands proportionally to its full aspect ratio.
  await page.waitForFunction(()=>!!window.__documentOpeningProof);
  const opening=await page.evaluate(()=>window.__documentOpeningProof);
  assert.equal(opening.duration,380);
  assert(opening.pose&&opening.centerError<2&&Math.abs(opening.scale-opening.cover)<.002,'opening center and cover scale match clicked thumbnail');
  assert(opening.clip.length>=2&&Math.abs(opening.clip[0]-opening.expectedCrop[0])<1&&Math.abs(opening.clip[1]-opening.expectedCrop[1])<1,'opening crop matches thumbnail aspect ratio');
  assert.equal(opening.to.transform,'none');
  await page.waitForFunction(()=>!_documentOpening&&parseFloat(getComputedStyle(document.querySelector('#lightbox-img-a')).opacity)>.98);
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
    // Sample every rendered frame through close. Alpha may only decrease;
    // a closed layer never becomes visible again when restoring its styles.
    await page.evaluate(()=>{
      window.__closePaint=[];const paint=()=>{
        const lb=document.querySelector('#lightbox'),style=getComputedStyle(lb);
        window.__closePaint.push({open:lb.classList.contains('open'),returning:lb.classList.contains('returning'),alpha:parseFloat(style.backgroundColor.match(/[, ]([\d.]+)\)$/)?.[1]||'0'),visibility:style.visibility,opacity:Number(style.opacity)});
        if(window.__closePaint.length<60)requestAnimationFrame(paint);
      };requestAnimationFrame(paint);
    });
    await page.locator('.lightbox-close').click();
    const closed=()=>page.waitForFunction(()=>!document.querySelector('#lightbox').classList.contains('open')&&!document.querySelector('#lightbox').classList.contains('returning')&&document.body.style.overflow==='');
    await closed();await page.waitForFunction(()=>window.__closePaint.length===60);
    const paints=await page.evaluate(()=>window.__closePaint);
    const closedPaints=paints.filter(p=>!p.open&&!p.returning),returning=paints.filter(p=>p.returning);
    assert(closedPaints.length&&closedPaints.every(p=>p.visibility==='hidden'&&p.opacity===0),'closed lightbox cannot paint a black frame');
    assert(returning.length>=2&&returning.every((p,i)=>!i||p.alpha<=returning[i-1].alpha+.015),'backdrop alpha decreases during close');
    // Vertical motion follows the finger, short drags settle back, and a
    // committed drag returns to the visible thumb rather than flying below it.
    await thumb.click();await page.waitForFunction(()=>imgA().naturalWidth>270&&!_documentOpening&&getComputedStyle(imgA()).opacity==='1');
    const touch=async(type,dx,dy)=>page.evaluate(({type,dx,dy})=>{
      const ev=new Event(type,{bubbles:true,cancelable:true}),p={clientX:innerWidth/2+dx,clientY:innerHeight/2+dy};
      Object.defineProperty(ev,'touches',{value:type==='touchend'?[]:[p]});Object.defineProperty(ev,'changedTouches',{value:[p]});
      document.dispatchEvent(ev);
    },{type,dx,dy});
    await touch('touchstart',0,0);await touch('touchmove',5,35);
    await page.waitForTimeout(120);
    const drag=await page.evaluate(()=>({x:new DOMMatrix(getComputedStyle(imgA()).transform).m41,y:new DOMMatrix(getComputedStyle(imgA()).transform).m42,background:getComputedStyle(document.querySelector('#lightbox')).backgroundColor}));
    assert(Math.abs(drag.x-5)<1&&Math.abs(drag.y-35)<1,'image follows finger exactly');
    assert.notEqual(drag.background,'rgba(0, 0, 0, 0.95)');
    await touch('touchend',5,35);
    await page.waitForFunction(()=>document.querySelector('#lightbox').classList.contains('open')&&getComputedStyle(imgA()).transform==='none');
    await touch('touchstart',0,0);await touch('touchmove',15,140);
    await touch('touchend',15,140);
    const close=await page.evaluate(()=>({returning:document.querySelector('#lightbox').classList.contains('returning'),target:imgA().style.transform,clip:imgA().style.clipPath,pose:(()=>{const p=documentThumbPose(imgA(),0);if(!p)return null;const style=document.createElement('div').style;style.transform=p.transform;style.clipPath=p.clipPath;return {transform:style.transform,clipPath:style.clipPath}})(),busy:_lbBusy}));
    assert(close.returning&&close.busy&&close.pose&&close.target===close.pose.transform&&close.clip===close.pose.clipPath,'committed gesture returns to the thumbnail');
    // Extra touch and navigation cannot interrupt close and strand the overlay.
    await touch('touchstart',0,0);await touch('touchmove',10,55);await touch('touchend',10,55);
    await page.evaluate(()=>navLightbox(1));await closed();
    await thumb.click();await page.waitForFunction(()=>imgA().naturalWidth>270&&!_documentOpening&&getComputedStyle(imgA()).opacity==='1');
    assert.equal(await page.evaluate(()=>lightboxIdx),0,'reopen resets to selected document');
    // Last thumbnail is outside the visible horizontal strip. No teleportation:
    // keep the release target close to the finger and fade out.
    for(let i=1;i<catalogue.images.length;i++){await page.locator('#lightbox-next').click();await expectDoc(i);}
    assert.equal(await page.evaluate(()=>documentThumbPose(imgA(),lightboxIdx)),null);
    await touch('touchstart',0,0);await touch('touchmove',0,120);await touch('touchend',0,120);
    const fallback=await page.evaluate(()=>({target:new DOMMatrix(imgA().style.transform).m42,opacity:imgA().style.opacity}));
    assert(fallback.target>=120&&fallback.target<=216&&fallback.opacity==='0','offscreen target settles a short distance');
    await closed();
    await page.emulateMedia({reducedMotion:'reduce'});
    await thumb.click();await page.waitForFunction(()=>imgA().naturalWidth>270&&!_documentOpening&&getComputedStyle(imgA()).opacity==='1');
    assert(await page.evaluate(()=>documentReducedMotion()&&documentThumbPose(imgA(),0)===null));
    await page.locator('.lightbox-close').click();await closed();
    console.log('DOCUMENT_MOTION_PASS','HD opening, thumbnail geometry, reversal, fast swipe, cancel, vertical drag and return, reopen, offscreen fallback, reduced motion');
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
// The official, byte-verified offline V55 HTML also serves the short-lived
// prewarm response; a corrupted copy must instead be recovered from network.
async function quizWarmScenario(browser,base){
 const context=await browser.newContext({...devices['iPhone 12'],locale:'fr-FR',serviceWorkers:'allow'});
 try{
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>Object.defineProperty(navigator,'connection',{configurable:true,value:{effectiveType:'2g',saveData:true}}));
  await page.goto(base,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!navigator.serviceWorker?.controller,null,{timeout:35000});
  assert.equal(await page.locator('#quizz-frame').getAttribute('src'),'about:blank');
  const canonical=new URL('quizz-parcours-fixe-preview.html?v=55-ui3',base).href;
  const expected=createHash('sha256').update(fs.readFileSync(path.join(site,'quizz-parcours-fixe-preview.html'))).digest('hex');
  const warm=async url=>page.evaluate(async url=>{
    const response=await fetch(url,{headers:{'X-QPJB-Prewarm':'1'}});
    const bytes=await response.arrayBuffer();
    const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
    return {status:response.status,digest};
  },url);
  const hits=()=>served.filter(url=>url.includes('/quizz-parcours-fixe-preview.html')).length;
  assert.deepEqual(await warm(canonical),{status:200,digest:expected});
  const alias=new URL('quizz-parcours-fixe-preview.html?embedded=1&rev=cache-reuse-test',base).href;
  let previous=hits();
  assert.deepEqual(await warm(alias),{status:200,digest:expected});
  assert.equal(hits(),previous,'Verified canonical cache reused without network');
  // Corrupt the actual runtime cache location, not the in-memory response for
  // a previous alias. The next fresh prewarm must request and repair it.
  await page.evaluate(async url=>{
    let found=false;
    for(const name of await caches.keys()){
      const cache=await caches.open(name);
      if(await cache.match(url)){
        await cache.put(url,new Response('corrupt V55',{headers:{'content-type':'text/html'}}));found=true;
      }
    }
    if(!found)throw Error('canonical V55 cache missing');
  },canonical);
  const repair=new URL('quizz-parcours-fixe-preview.html?embedded=1&rev=cache-repair-test',base).href;
  previous=hits();
  assert.deepEqual(await warm(repair),{status:200,digest:expected});
  assert.equal(hits(),previous+1,'Corrupt canonical refetched once');
  const repaired=await page.evaluate(async url=>{
    for(const name of await caches.keys()){
      const cached=await (await caches.open(name)).match(url);
      if(cached){
        const body=await cached.arrayBuffer();
        return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',body)),b=>b.toString(16).padStart(2,'0')).join('');
      }
    }
    return null;
  },canonical);
  assert.equal(repaired,expected,'Canonical cache repaired with exact runtime bytes');
  const offlineReady=await page.evaluate(()=>new Promise(resolve=>{
    const channel=new MessageChannel(),timer=setTimeout(()=>resolve(false),90000);
    channel.port1.onmessage=e=>{clearTimeout(timer);channel.port1.close();resolve(e.data?.ok)};
    navigator.serviceWorker.controller.postMessage({type:'QPJB_PREFETCH_OFFLINE'},[channel.port2]);
  }));
  assert(offlineReady,'Runtime fully available offline');
  await context.setOffline(true);
  await page.goto(repair);
  await page.waitForFunction(()=>!!window.QPJBFixedPilot&&!document.documentElement.classList.contains('qpjb-fixed-boot'));
  await page.reload();
  await page.waitForFunction(()=>!!window.QPJBFixedPilot&&!document.documentElement.classList.contains('qpjb-fixed-boot'));
  assert.deepEqual(errors,[]);
  console.log('QUIZ_WARM_CACHE_PASS','verified alias without network, corrupt cache recovered, offline exact reload');
  // The expanded free catalogue is packed into the verified cached HTML. It must
  // be usable offline without requesting its source module as a separate resource.
  await page.goto(new URL('quizz.html?legacy=1',base).href);
  await page.waitForFunction(()=>!!window.QPJBFixeQuizLibre&&document.querySelector('#new'));
  const added=await page.evaluate(()=>QPJBFixeQuizLibre.additions.find(q=>q.id.startsWith('QPJB-')));
  assert(added,'Newly selectable guided case available offline');
  await page.evaluate(q=>localStorage.setItem('qpjb-sef-entrainement-v22',JSON.stringify({[q.id]:{seen:true,ok:false,lastResult:'wrong',attempts:1}})),added);
  await page.reload();
  await page.locator('#topic').selectOption(added.theme);await page.locator('#difficulty').selectOption(String(added.difficulty));
  await page.locator('#selection-mode').selectOption('review');await page.locator('#new').click();
  await page.locator('#body .hand').waitFor();
  assert.equal((await page.locator('#body .hand .suit .rank').allTextContents()).join('|'),added.hand.map(x=>x.join('')).join('|'));
  await page.locator('#show-choices').click();
  await page.locator('#answers button').filter({hasText:added.answer}).click();
  await page.locator('.feedback').waitFor();
  const outcome=await page.evaluate(id=>JSON.parse(localStorage.getItem('qpjb-sef-entrainement-v22'))[id],added.id);
  assert.equal(outcome.lastResult,'correct');assert.equal(outcome.attempts,2);
  assert.deepEqual(errors,[],'Offline expanded free quiz has no runtime errors');
  console.log('QUIZ_FIXED_FREE_OFFLINE_PASS',added.id);

 }finally{await context.close()}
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
    await quizWarmScenario(browser,base);
    console.log('MEDIA_MOBILE_PASS',name);
   }finally{await browser.close()}
  }
 }finally{await new Promise(resolve=>server.close(resolve))}
})().catch(err=>{console.error(err);process.exitCode=1});
