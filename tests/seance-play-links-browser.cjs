'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const root=process.env.QPJB_SITE_ROOT?path.resolve(process.env.QPJB_SITE_ROOT):path.resolve(__dirname,'..');
const catalogue=JSON.parse(fs.readFileSync(path.join(root,'catalogue.json'),'utf8'));
const server=http.createServer((req,res)=>{try{
 const url=new URL(req.url,'http://127.0.0.1'); const file=path.resolve(root,'.'+decodeURIComponent(url.pathname)); const f=fs.statSync(file).isDirectory()?path.join(file,'index.html'):file;
 if(!f.startsWith(root+path.sep))return res.writeHead(403).end();
 const mime={'.html':'text/html;charset=utf-8','.js':'application/javascript','.json':'application/json','.css':'text/css','.pbn':'text/plain','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml'};
 res.writeHead(200,{'content-type':mime[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res);
 }catch(e){res.writeHead(404).end()}});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({...(process.env.PW_EXECUTABLE?{executablePath:process.env.PW_EXECUTABLE}:{}),headless:true,args:['--no-sandbox']});
 try{
 for(const width of (process.env.QPJB_TEST_WIDTH?[Number(process.env.QPJB_TEST_WIDTH)]:[1280,390,320])){
   const ctx=await browser.newContext({viewport:{width,height:844},serviceWorkers:'block'});let external=[];
   await ctx.route('**/*',r=>{if(r.request().url().startsWith(origin))return r.continue();external.push(r.request().url());return r.abort()});
   const page=await ctx.newPage();await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
   await page.locator('#seance-grid .seance-card').first().waitFor({state:'visible',timeout:30000});
   assert.equal(await page.locator('#seance-grid .seance-card').count(),catalogue.seances.length);
   await page.evaluate(()=>localStorage.setItem('qpjb-blur-enabled','false'));
   const settled=()=>page.waitForFunction(()=>!_viewFadeBusy);let count=0;
   for(const session of catalogue.seances){
     if(width!==1280&&!['Séance 1-01','Séance 2-01','Séance 2-04','SDE Nov 26'].includes(session.folder))continue;
     await settled();await page.locator('.seance-card').filter({hasText:session.folder}).first().click();
     await page.locator('#vseance').waitFor({state:'visible'});
     const byBoard=session.fichiers.map(f=>catalogue.playLinks[session.folder+'/'+f.name.split(' - ')[0]]||'').map(x=>x?x+'&lang=fr':'');
     const expected=byBoard.filter(Boolean);
     assert.deepEqual(await page.locator('#seance-file-list .btn-play').evaluateAll(as=>as.map(a=>a.href)),expected);
     assert.equal(await page.locator('#seance-file-list .file-item').count(),session.fichiers.length);count+=expected.length;
     await settled();await page.locator('#seance-file-list .file-icon').first().click();await page.locator('#vdeal .diag-card').waitFor({state:'visible'});
     const checkBoard=async i=>{
       assert.equal(await page.locator('.btn-play-diag').count(),byBoard[i]?1:0);
       if(byBoard[i]){
         assert.equal(await page.locator('.btn-play-diag').getAttribute('href'),byBoard[i]);
         assert.equal(await page.locator('.btn-play-diag').getAttribute('target'),'_blank');
         assert.equal(await page.locator('.btn-play-diag').evaluate(a=>{const x=a.getBoundingClientRect(),h=a.parentElement.querySelector('.hand-ns').getBoundingClientRect();return x.left<h.right&&x.right>h.left&&x.top<h.bottom&&x.bottom>h.top;}),false,'Play button overlap');
       }
       if(session.folder==='Séance 2-04'&&i===2){
         const lead=page.locator('.lead-card');assert.equal(await lead.count(),1);assert.equal(await lead.textContent(),'D');
         assert.equal(await lead.evaluate(e=>e.closest('.sr').querySelector('.sym').textContent),'♦');
         assert.match(await lead.evaluate(e=>e.closest('.hand').querySelector('.hand-lbl').textContent),/Ouest/);
         assert.equal(await lead.evaluate(e=>getComputedStyle(e).borderRadius),'50%');
         console.log('PASS rendered D♦ lead in Ouest',width);
       }
     };
     await checkBoard(0);
     const last=session.folder==='Séance 2-04'?byBoard.length-1:Math.min(1,byBoard.length-1);
     for(let i=1;i<=last;i++){await page.locator('#btn-next').click();await checkBoard(i);}
     for(let i=last;i>0;i--)await page.locator('#btn-prev').click();
     await checkBoard(0);
     await settled();await page.locator('#vdeal .btn-back').click();await page.locator('#vseance').waitFor({state:'visible'});
     await settled();await page.locator('#vseance .btn-back').click();await page.locator('#vhome').waitFor({state:'visible'});
   }
   await settled();await ctx.setOffline(true);
   await page.locator('.seance-card').filter({hasText:'Séance 1-01'}).first().click();
   await page.locator('#vseance').waitFor({state:'visible'});await settled();
   assert.equal(await page.locator('#seance-file-list .btn-play').count(),catalogue.seances.find(s=>s.folder==='Séance 1-01').fichiers.filter(f=>catalogue.playLinks['Séance 1-01/'+f.name.split(' - ')[0]]).length);
   await page.locator('#seance-file-list .file-icon').first().click();
   await page.locator('#vdeal .diag-card').waitFor({state:'visible'});
   assert.equal(await page.locator('.btn-play-diag').count(),1);
   console.log('PASS offline same-page cached PBNs',width);
   await ctx.setOffline(false);
   assert.equal(external.filter(u=>u.includes('bridge-training.com')).length,0);
   console.log('PASS',width,'viewport',count,'existing links inspected, diagram / navigation / return');
   await ctx.close();
 }
 }finally{await browser.close();server.close()}
})().catch(err=>{console.error(err);process.exitCode=1;server.close()});
