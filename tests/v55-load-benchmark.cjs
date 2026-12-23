const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const base=process.argv[2]||'http://localhost:8000/QPJB/';
const median=a=>a.slice().sort((x,y)=>x-y)[Math.floor(a.length/2)];
(async()=>{const selected=process.env.PW_BROWSER;assert(!selected||['chromium','webkit'].includes(selected));for(const engine of selected?[{chromium,webkit}[selected]]:[chromium,webkit])for(const viewport of [{width:1649,height:790},{width:390,height:844}]){
 const browser=await engine.launch();try{
 const results={baseline:[],candidate:[]};let signatures={};
 for(let trial=0;trial<3;trial++)for(const type of trial%2?['candidate','baseline']:['baseline','candidate']){
  const context=await browser.newContext({viewport,hasTouch:viewport.width<500,serviceWorkers:'block'});
  const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));const t=Date.now();
  await page.goto(new URL(type==='baseline'?'v55-benchmark-baseline/v55-benchmark-baseline.html':'quizz-parcours-fixe-preview.html',base).href,{waitUntil:'domcontentloaded'});
  try{await page.waitForFunction(()=>window.QPJBFixedPilot&&!document.documentElement.classList.contains('qpjb-fixed-boot'),{},{timeout:30000});}
  catch(error){console.error(JSON.stringify({action:'benchmark-boot-failed',type,trial,browser:engine.name(),viewport,url:page.url(),errors,boot:await page.evaluate(()=>({pilot:!!window.QPJBFixedPilot,boot:document.documentElement.classList.contains('qpjb-fixed-boot'),scripts:[...document.scripts].filter(s=>s.src).map(s=>({url:s.src,integrity:s.integrity}))})).catch(()=>null)}));throw error;}
  const value=await page.evaluate(()=>({state:QPJBFixedPilot.state(),plan:QPJBFixedPilot.plan(),navigation:performance.getEntriesByType('navigation')[0]?.transferSize,ready:performance.getEntriesByName('qpjb-v55-ready')[0]?.startTime||performance.now()}));
  signatures[type]={state:value.state,plan:value.plan};assert.deepEqual(errors,[]);
  results[type].push({wallMs:Date.now()-t,readyMs:Math.round(value.ready),transferBytes:value.navigation});await context.close();
 }
 assert.deepEqual(signatures.baseline,signatures.candidate,'initial state and programme must match baseline');
 const medians=Object.fromEntries(Object.entries(results).map(([k,v])=>[k,{wallMs:median(v.map(x=>x.wallMs)),readyMs:median(v.map(x=>x.readyMs)),transferBytes:median(v.map(x=>x.transferBytes))}]));
 console.log(JSON.stringify({action:'cold-load-benchmark',browser:engine.name(),viewport,results,medians}));
 }finally{await browser.close()}
}})().catch(e=>{console.error(e);process.exitCode=1});
