'use strict';
// Run on the built QPJB archive with PW_BROWSER=chromium or webkit.
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit,devices}=require('playwright');
const root=path.resolve(process.argv[2]||'/tmp/public'),engine=process.env.PW_BROWSER||'chromium';
const mime={'.html':'text/html;charset=utf-8','.js':'application/javascript;charset=utf-8','.css':'text/css;charset=utf-8','.json':'application/json','.webp':'image/webp','.svg':'image/svg+xml','.jpg':'image/jpeg','.png':'image/png','.pbn':'text/plain'};
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://127.0.0.1');
 if(!u.pathname.startsWith('/QPJB/')){res.writeHead(404);res.end();return}
 let f=path.resolve(root,decodeURIComponent(u.pathname.slice(6)));
 if(f!==root&&!f.startsWith(root+path.sep)){res.writeHead(403);res.end();return}
 try{if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');
  res.writeHead(200,{'content-type':mime[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res);
 }catch(_){res.writeHead(404);res.end()}
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port+'/QPJB/';
 assert.ok(['chromium','webkit'].includes(engine));
 const browser=await ({chromium,webkit})[engine].launch({headless:true,args:engine==='chromium'?['--no-sandbox']:[],...(process.env.PW_EXECUTABLE?{executablePath:process.env.PW_EXECUTABLE}:{})});
 try{
 for(const colorScheme of ['dark','light'])for(const mode of ['fixed','free']){
  const c=await browser.newContext({...devices['iPhone 12'],colorScheme,locale:'fr-FR',reducedMotion:'reduce',serviceWorkers:'block'});
  try{
   await c.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
   const page=await c.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto(base,{waitUntil:'domcontentloaded'});
   await page.locator('.training-button[data-training-mode="quizz"]').click();
   const q=page.frameLocator('#quizz-frame');
   await q.locator('#parcours-start').waitFor({state:'visible',timeout:45000});
   if(mode==='free'){
    await q.getByText('Quiz libre',{exact:true}).click();
    await q.locator('#new').click();
   }else await q.locator('#parcours-start').click();
   let light=0,dark=0,feedback=0,entry=0;
   // Inspect only actual shown glyphs. A typed bid is positioned over a separate
   // input, so use that input's actual painted background rather than its parent.
   async function scan(scene){
    const findings=await q.locator('#body').evaluate((host)=>{
     const rgb=s=>{const m=String(s).match(/rgba?\(\s*([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)(?:[, /]+([\d.]+))?\)/);return m?[+m[1],+m[2],+m[3],m[4]===undefined?1:+m[4]]:null};
     const over=(fg,bg)=>fg.slice(0,3).map((v,i)=>Math.round(v*fg[3]+bg[i]*(1-fg[3]))).concat([1]);
     const luminance=c=>c.slice(0,3).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
     function surface(e){
      if(e.matches('.bid-entry-suit')){
       const i=host.querySelector('#free-answer'),a=i.getBoundingClientRect(),b=e.getBoundingClientRect();
       if(b.left<a.left||b.right>a.right||b.top<a.top||b.bottom>a.bottom)throw Error('Entered suit outside the input');
       return rgb(getComputedStyle(i).backgroundColor);
      }
      const chain=[];
      for(let n=e;n;n=n.parentElement){
       const s=getComputedStyle(n);let color=rgb(s.backgroundColor);
       if(/gradient/.test(s.backgroundImage)){const gradient=(s.backgroundImage.match(/rgba?\([^)]*\)/g)||[]).map(rgb).filter(Boolean);if(gradient.length)color=gradient[0]}
       if(color&&color[3]>0)chain.push(color);
      }
      return chain.reverse().reduce((bg,fg)=>over(fg,bg),[255,255,255,1]);
     }
     return [...host.querySelectorAll('*')].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'&&[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.includes('♠'))).map(e=>{
      const s=getComputedStyle(e),bg=surface(e);
      return {text:e.textContent.trim(),cls:e.className,metadata:e.matches('.meta'),color:s.color,bg,dark:luminance(bg)<.35,fill:s.webkitTextFillColor||s.color,stroke:parseFloat(s.webkitTextStrokeWidth||'0'),strokeColor:s.webkitTextStrokeColor,order:s.paintOrder,shadow:s.textShadow,feedback:!!e.closest('.feedback'),entry:e.matches('.bid-entry-suit')};
     });
    });
    // The four distribution labels form one neutral, monochrome text line.
    const distribution=findings.filter(g=>g.metadata);
    assert.equal(distribution.length,1,mode+' '+scene+' distribution ♠ is plain text, like ♥♦♣');
    assert.match(distribution[0].text,/points H · \d+-\d+-\d+-\d+ \(♠-♥-♦-♣\)$/);
    assert.equal(distribution[0].fill,distribution[0].color);
    assert.notEqual(distribution[0].fill,'rgb(22, 25, 29)');
    assert.equal(distribution[0].stroke,0);
    for(const g of findings){
     if(g.metadata)continue;
     assert.equal(g.text,'♠',mode+' '+scene+' apply styling to the suit alone: '+g.text);
     assert.equal(g.fill,'rgb(22, 25, 29)',mode+' '+scene+' black fill: '+JSON.stringify(g));
     assert.ok(Math.abs(g.stroke-(g.dark?1.6:0))<.06,mode+' '+scene+' adaptive stroke: '+JSON.stringify(g));
     if(g.dark){assert.equal(g.strokeColor,'rgb(196, 184, 206)');assert.ok(g.order.startsWith('stroke'));dark++}else light++;
     assert.equal(g.shadow,'none');
     if(g.feedback)feedback++;if(g.entry)entry++;
    }
   }
   for(let i=0;i<10;i++){
    await q.locator('#show-choices').waitFor({state:'visible',timeout:15000});
    await scan('question '+i);
    if(await q.locator('#bid-key-toggle').getAttribute('aria-expanded')!=='true')await q.locator('#bid-key-toggle').click();
    await q.locator('#bid-keypad.is-open').waitFor({state:'visible'});
    await scan('keyboard '+i);
    if(i===0){
     await q.locator('#bid-keypad [data-bid-key="1"]').click();
     await q.locator('#bid-keypad [data-bid-key="♠"]').click();
     assert.equal(await q.locator('#free-answer').inputValue(),'1♠');
     await scan('entry');
     await q.locator('#bid-keypad [data-bid-key="⌫"]').click();
     await q.locator('#bid-keypad [data-bid-key="⌫"]').click();
    }
    await q.locator('#show-choices').click();
    await q.locator('#answers button').first().waitFor({state:'visible'});
    await scan('choices '+i);
    await q.locator('#answers button:not([disabled])').first().click();
    await q.locator('#answer-feedback').waitFor({state:'visible'});
    await scan('feedback '+i);
    if(i<9)await q.locator('#next').click();
   }
   assert.ok(light>0&&dark>0&&entry>0,mode+' : both kinds of surfaces and typed input');
   if(mode==='fixed')assert.ok(feedback>0,'Guided sequence must exercise the formerly dark-on-dark answer and explanation');
   assert.deepEqual(errors,[]);
   console.log('PASS Quiz suits '+engine+' '+colorScheme+' '+mode+': '+light+' light, '+dark+' dark, '+feedback+' feedback, '+entry+' typed');
  }finally{await c.close()}
 }
 // The exact desktop report: course 6, question 1, 0 H, 2-5-3-3.
 const data=require('../v55-src/039.json');
 const vm=require('node:vm'),box=vm.createContext({});
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../qpjb-fixed-engine-v55.js'),'utf8'),box);
 const fixed=box.createFixedEngine(data.program,data.cards),state=fixed.empty();
 const block=data.program.blocks.findIndex(b=>b.kind==='course'&&b.number===6);
 assert.ok(block>=0);assert.equal(data.program.blocks[block].ids[0],'SEF-N082-2');
 for(let i=0;i<block;i++){
  assert.ok(fixed.start(state,'main'));
  for(const id of state.active.ids)assert.ok(fixed.answer(state,'free',fixed.answerFor(id,fixed.currentRevision(id))));
  assert.ok(fixed.finish(state));
 }
 const desktop=await browser.newContext({viewport:{width:1920,height:1080},locale:'fr-FR',reducedMotion:'reduce',serviceWorkers:'block'});
 try{
  await desktop.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  await desktop.addInitScript(saved=>localStorage.setItem('qpjb-preview-v55:qpjb-fixed-interface-v53',saved),JSON.stringify(state));
  const page=await desktop.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base,{waitUntil:'domcontentloaded'});
  await page.locator('.training-button[data-training-mode="quizz"]').click();
  const q=page.frameLocator('#quizz-frame');
  await q.locator('#parcours-start').waitFor({state:'visible',timeout:45000});
  assert.match(await q.locator('#parcours-start').textContent(),/Séance 6/);
  await q.locator('#parcours-start').click();
  await q.locator('#show-choices').waitFor({state:'visible',timeout:15000});
  const visual=await q.locator('#body .meta').evaluate(e=>{
   const s=getComputedStyle(e),spade=e.previousElementSibling.querySelector('.suit:first-child b');
   return {text:e.textContent.trim(),plain:e.childElementCount===0,color:s.color,fill:s.webkitTextFillColor||s.color,
    stroke:parseFloat(s.webkitTextStrokeWidth||'0'),handSpade:(getComputedStyle(spade).webkitTextFillColor||getComputedStyle(spade).color),
    hand:e.previousElementSibling.querySelectorAll('.rank').length};
  });
  assert.deepEqual(visual,{text:'0 points H · 2-5-3-3 (♠-♥-♦-♣)',plain:true,color:visual.color,fill:visual.color,stroke:0,handSpade:'rgb(22, 25, 29)',hand:4});
  assert.notEqual(visual.color,'rgb(22, 25, 29)');assert.deepEqual(errors,[]);
  console.log('PASS exact desktop S6Q1 distribution metadata: '+JSON.stringify(visual));
 }finally{await desktop.close()}
 }finally{await browser.close();server.close()}
})().catch(err=>{console.error(err.stack||err);process.exitCode=1;server.close()});
