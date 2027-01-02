// Optional local stress measurement (not an extra CI workflow).
// CHROMIUM=/path/to/chromium QPJB_URL=http://127.0.0.1:8765/QPJB/ node tests/training-mobile-feedback-scroll-stress.cjs
const {chromium,devices}=require('playwright'),assert=require('node:assert/strict');
const base=process.env.QPJB_URL||'http://127.0.0.1:8765/QPJB/';
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});let summary=[];try{for(const [device,viewport] of [['iPhone SE',{width:375,height:667}],['Pixel 7',{width:412,height:732}]])for(const rate of [1,4,8])for(let trial=0;trial<3;trial++){const c=await browser.newContext({...devices[device],viewport,locale:'fr-FR',reducedMotion:'no-preference',serviceWorkers:'allow'}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));const cdp=await c.newCDPSession(p);await cdp.send('Emulation.setCPUThrottlingRate',{rate});await p.goto(base);await p.locator('.training-button[data-training-mode="bidding"]').click();await p.frameLocator('#training-frame').locator('.training-overview').waitFor();const frame=p.frames().find(f=>f.url().includes('qp-training-corrige.html'));
 {
  await frame.evaluate(()=>topic('all'));await frame.locator('.item').first().waitFor();await frame.locator("button.item[onclick=\"item('EN-1m-001')\"]").click();await frame.waitForFunction(()=>id==='EN-1m-001');await frame.waitForFunction(()=>document.querySelector('#root>.footnav')?.getBoundingClientRect().bottom>=innerHeight-2);
  // Visit state retained when returning, uncheck existing response if needed.
  const active=frame.locator('.choices>.choice.selected');if(await active.count())await active.click();
  await frame.waitForFunction(()=>!document.querySelector('.qpjb-bidding-answer-area.is-open'));
  await frame.evaluate(()=>{window.__scrolltrace=[];if(!window.__scrollOriginal){window.__scrollOriginal=window.scrollTo;window.scrollTo=function(arg,...rest){const ar=document.querySelector('.qpjb-bidding-answer-area');window.__scrolltrace.push({time:performance.now(),arg,y:scrollY,area:ar?.getBoundingClientRect().height,scrollHeight:document.scrollingElement.scrollHeight});return window.__scrollOriginal.call(window,arg,...rest)}}});
  await frame.locator('.choices>.choice').filter({hasText:'1♥'}).click();let ok=true;
  try{await frame.waitForFunction(()=>{const r=document.querySelector('.qpjb-answer-area.is-open .feedback')?.getBoundingClientRect(),nav=document.querySelector('#root>.footnav').getBoundingClientRect();return r&&r.top>=-1&&r.top+Math.min(r.height,nav.top-16)<=nav.top+2;},null,{timeout:3500})}catch(e){ok=false}
  const g=await frame.evaluate(()=>{const r=document.querySelector('.qpjb-answer-area.is-open .feedback')?.getBoundingClientRect(),nav=document.querySelector('#root>.footnav').getBoundingClientRect(),ar=document.querySelector('.qpjb-bidding-answer-area');return {r:r&&{top:r.top,height:r.height,bottom:r.bottom},nav:nav.top,y:scrollY,h:innerHeight,max:document.scrollingElement.scrollHeight-innerHeight,area:ar.getBoundingClientRect().height,trace:window.__scrolltrace}});
  const row={device,rate,trial,ok,g};console.log(JSON.stringify(row));summary.push(row);
 }
 assert.deepEqual(errors,[]);await c.close();}
 const failures=summary.filter(x=>!x.ok).length;console.log('Failures',failures,'/',summary.length);if(process.env.QPJB_EXPECT_PASS==='1')assert.equal(failures,0);
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
