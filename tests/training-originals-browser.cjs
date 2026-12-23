'use strict';
// Navigateur mobile, données source, révélation et préservation des résultats historiques.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium,webkit,devices}=require('playwright');
const root=path.resolve(__dirname,'..');
const mime={'.js':'text/javascript;charset=utf-8','.html':'text/html;charset=utf-8','.css':'text/css;charset=utf-8','.json':'application/json'};
const server=http.createServer((req,res)=>{
 const pathname=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);
 if(!pathname.startsWith('/QPJB/')){res.writeHead(404);res.end();return}
 let file=path.resolve(root,pathname.slice('/QPJB/'.length));
 if(!file.startsWith(root+path.sep)){res.writeHead(403);res.end();return}
 try{if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');
  res.writeHead(200,{'content-type':mime[path.extname(file)]||'application/octet-stream'});
  fs.createReadStream(file).pipe(res);
 }catch(e){res.writeHead(404);res.end()}
});
(async()=>{
 await new Promise(ok=>server.listen(8774,'127.0.0.1',ok));
 const type=process.env.PW_BROWSER||'chromium';
 assert(['chromium','webkit'].includes(type));
 const browser=await ({chromium,webkit})[type].launch({headless:true,args:type==='chromium'?['--no-sandbox']:[],...(process.env.PW_EXECUTABLE?{executablePath:process.env.PW_EXECUTABLE}:{})});
 const errors=[];
 try{
  const context=await browser.newContext({...devices['iPhone 12'],locale:'fr-FR'});
  const page=await context.newPage();
  page.on('pageerror',e=>errors.push(e.message));
  const base='http://127.0.0.1:8774/QPJB/';
  // Le vrai document d'entraînement dans un parent qui reproduit son protocole de navigation.
  await page.route(base,route=>route.fulfill({contentType:'text/html',body:`<meta name="viewport" content="width=device-width"><iframe style="width:100%;height:90vh;border:0" src="entrainement/qp-training-corrige.html?embedded=1&mode=bidding"></iframe><script>window.addEventListener('message',e=>{if(e.origin===location.origin&&e.data.type==='qpjb-training-nav-request')e.source.postMessage({type:'qpjb-training-nav-apply',seq:e.data.seq},location.origin)})</script>`}));
  await page.addInitScript(()=>{if(!localStorage.getItem('QPJB_TRAINING_QCM_V1'))localStorage.setItem('QPJB_TRAINING_QCM_V1',JSON.stringify({
   'EN-1m-001':{done:true,ok:true,validated:true,attempts:4},
   'SRC-BH-001-S01-01':{done:true,ok:true,validated:true,attempts:3}
  }))});
  await page.goto(base);
  const frame=page.frames().find(f=>f.url().includes('qp-training-corrige'))||await new Promise(resolve=>page.on('framenavigated',f=>{if(f.url().includes('qp-training-corrige'))resolve(f)}));
  await frame.locator('.training-overview').waitFor();
  assert.match(await frame.locator('.training-overview').innerText(),/2\/730 validés/);
  assert.equal(await frame.evaluate(()=>D.bidding.filter(x=>x.exerciseFormat==='original_free').length),92);
  assert.equal(await frame.locator('a[href="./originaux.html"]').count(),0);
  await frame.evaluate(()=>topic('1sa'));
  await frame.locator(`button.item[onclick="item('SRC-BH-001-S01-01')"]`).waitFor();
  await frame.locator(`button.item[onclick="item('SRC-BH-001-S01-01')"]`).click();
  await frame.locator('.bidding-keyboard').waitFor();
  assert.equal(await frame.locator('#bidding-free-analysis').count(),0);
  await frame.locator('[data-bid-key="1"]').click();await frame.locator('[data-bid-key="SA"]').click();
  await frame.locator('[data-bid-key="2"]').click();await frame.locator('[data-bid-key="SA"]').click();
  await frame.locator('[data-bid-key="3"]').click();await frame.locator('[data-bid-key="SA"]').click();
  await frame.locator('.bidding-validate').click();
  await frame.locator('#bidding-free-analysis').waitFor();
  assert.match(await frame.locator('#bidding-free-analysis').innerText(),/17 H réguliers/);
  assert.match(await frame.locator('#bidding-free-analysis').innerText(),/Bonne réponse/,'The exact audited pair sequence receives an automatic correct score');
  assert.equal(await frame.locator('button[onclick="biddingAssessFree(true)"]').count(),0);
  const result=await frame.evaluate(()=>JSON.parse(localStorage.getItem('QPJB_TRAINING_QCM_V1')));
  assert.equal(result['EN-1m-001'].attempts,4);
  assert.equal(result['SRC-BH-001-S01-01'].attempts,4);
  assert.equal(result['SRC-BH-001-S01-01'].validated,true);
  assert.equal(result['SRC-BH-001-S01-01'].history.at(-1).pick,'1SA – 2SA – 3SA');
  assert.equal(result['SRC-BH-001-S01-01'].history.at(-1).answerMode,'free_bid');
  await frame.evaluate(()=>typ('play'));
  await frame.locator('.training-overview h1').filter({hasText:'Jeu de la carte'}).waitFor();
  assert.equal(await frame.evaluate(()=>D.play.length),235);
  assert.equal(await frame.evaluate(()=>D.play.filter(x=>x.exerciseFormat==='original_free').length),47);
  for(const [theme,id] of [['entames','SRC-BH-079-S01-01'],['defense','SRC-BH-001-C02-01'],['impasses','SRC-BH-048-S02-01']]){
   await frame.evaluate(theme=>playTopic(theme),theme);
   const item=frame.locator(`button.item[onclick="item('${id}')"]`);
   await item.waitFor();await item.click();
   await frame.locator('button[onclick="revealPlay()"]').waitFor();
   assert.equal(await frame.locator('#original-analysis').count(),0);
   await frame.locator('button[onclick="revealPlay()"]').click();
   await frame.locator('button[onclick="assess(false)"]').click();
   assert.equal(await frame.evaluate(id=>JSON.parse(localStorage.getItem('QPJB_TRAINING_QCM_V1'))[id].validated,id),false);
  }
  // Counter-audit: the actual East holdings must be present in rendered DOM.
  for(const [id,expected] of [
   ['SRC-BH-113-S02-01',['V 10 3','10 9 6 4 2']],
   ['SRC-BH-121-S02-01',['6 4 3 2','V 9 5']]
  ]){
   const check=await frame.evaluate(id=>{
    const x=D.play.find(e=>e.id===id);
    const wrapper=document.createElement('div');
    wrapper.innerHTML=originalDefenseDiagram(x);
    const east=wrapper.querySelector('.deal-seat[data-seat="east"]');
    const north=wrapper.querySelector('.deal-seat[data-seat="north"]');
    return {east:east?.innerText||east?.textContent||'',north:!!north,seatCount:wrapper.querySelectorAll('.deal-seat').length};
   },id);
   assert.equal(check.north,true,id+' missing North');
   assert.equal(check.seatCount,2,id+' expected both known hands');
   for(const cards of expected)assert.ok(check.east.includes(cards),id+' missing actual cards '+cards);
  }
  const diagramReport=await frame.evaluate(()=>{
   const errors=[];let hands=0;
   const ranks=v=>(String(v).match(/10|[ARDV2-9]/g)||[]).join(' ');
   function verify(id,markup,expected){
    const wrapper=document.createElement('div');wrapper.innerHTML=markup;
    const sections=[...wrapper.querySelectorAll('.deal-seat')];
    if(sections.length!==Object.keys(expected).length)errors.push(id+': unexpected seat count');
    for(const [seat,hand] of Object.entries(expected)){
     const section=sections.find(s=>s.dataset.seat===seat);
     if(!section){errors.push(id+': missing '+seat);continue}
     const rows=[...section.querySelectorAll('.deal-cards li')];
     const actual=Object.fromEntries(rows.map(row=>[row.querySelector('.deal-suit').textContent,ranks(row.querySelector('.deal-ranks').textContent)]));
     for(const [i,suit] of [...'♠♥♦♣'].entries())if((actual[suit]||'')!==ranks(hand[i]))errors.push(id+': '+seat+' '+suit+' card mismatch');
     hands++;
    }
   }
   for(const [id,d] of Object.entries(ORIGINAL_PLAY_DIAGRAMS))verify(id,originalPlayDiagram({id}),{north:d.north,south:d.south});
   // BH091 source p.1: Sud declares, West is on opening lead. Freeze
   // the four hands independently rather than trusting a renderer seat map.
   const westLeadExpected={
    'SRC-BH-091-S01-01':['8 5 3','R V 5 2','D 9 5','A 6 4'],
    'SRC-BH-091-S01-02':['9 6 2','R V 10 7 2','7','D V 9 4'],
    'SRC-BH-091-S01-05':['7 3','R V 5 2','D 6 5 4 2','R 7'],
    'SRC-BH-091-S01-06':['A V 10 3','A 6 2','9 4','R D 9 3']
   };
   for(const [id,h] of Object.entries(westLeadExpected)){
    if(!Object.hasOwn(ORIGINAL_LEAD_HANDS,id))errors.push(id+': missing source lead');
    const markup=originalLeadDiagram({id});verify(id,markup,{west:h});
    const wrapper=document.createElement('div');wrapper.innerHTML=markup;
    if(!wrapper.querySelector('.deal-viewer[data-perspective="west"] .deal-seat.south[data-seat="west"]'))errors.push(id+': West must face the player');
   }
   for(const [id,h] of Object.entries(ORIGINAL_LEAD_HANDS))if(!Object.hasOwn(westLeadExpected,id))verify(id,originalLeadDiagram({id}),{south:h});
   for(const [id,d] of Object.entries(ORIGINAL_DEFENSE_DIAGRAMS))if(!d.partial)verify(id,originalDefenseDiagram({id}),{north:d.north,east:d.east});
   function verifyStructured(id,markup,expected){
    const wrapper=document.createElement('div');wrapper.innerHTML=markup;
    const blocks=[...wrapper.querySelectorAll('.original-hand')];
    if(blocks.length!==expected.length){errors.push(id+': structured hand count');return}
    blocks.forEach((block,i)=>{
     const rows=[...block.querySelectorAll('strong')].map(e=>ranks(e.textContent));
     if(JSON.stringify(rows)!==JSON.stringify(expected[i].map(ranks)))errors.push(id+': structured hand ranks mismatch');
     hands++;
    });
   }
   for(const [id,d] of Object.entries(ORIGINAL_STRUCTURED_BIDDING))verifyStructured(id,originalBiddingDiagram({id}),[d.hand]);
   for(const [id,pair] of Object.entries(ORIGINAL_PAIR_HANDS))verifyStructured(id,originalPairDiagram({id}),pair);
   for(const [id,h] of Object.entries({...ORIGINAL_REVIEWED_HANDS,...ORIGINAL_ADDITIONAL_HANDS})){
    const expected=h.split(' | ');
    verifyStructured(id,originalContext(h),[expected]);
   }
   return {hands,errors};
  });
  console.log('IMPORTED DIAGRAM CONTENT: '+JSON.stringify(diagramReport));
  assert.ok(diagramReport.hands>0);
  assert.deepEqual(diagramReport.errors,[]);
  // Tous les sujets intégrés doivent être rendables, sans correction visible par défaut.
  const rendered=await frame.evaluate(()=>{
   let n=0;
   for(const [mode,items] of [['bidding',D.bidding],['play',D.play]])for(const x of items.filter(x=>x.exerciseFormat==='original_free')){
    cat=mode==='bidding'?trainingBiddingTheme(x):'play';ptopic=mode==='play'?playTopicId(x):'all';id=x.id;sessionIds=[];playSeen=false;redoAttempt=null;
    biddingSubmitted=null;biddingDraft='';biddingSequenceDraft=[];
    const markup=mode==='bidding'?quizBFree(x):quizOriginal(x);
    if(mode==='bidding'?(!markup.includes('bidding-keyboard')||markup.includes('id="bidding-free-analysis"')):(!markup.includes('Découvrir le corrigé')||markup.includes('id="original-analysis"')))throw Error(x.id);
    n++;
   }
   return n;
  });
  assert.equal(rendered,139);
  await frame.evaluate(()=>{cat='1m';id='EN-1m-001';view='quiz';redoAttempt=null;render()});
  await frame.locator('.choice').first().waitFor();
  assert.ok(await frame.locator('.choice').count()>=3,'QCM historique toujours utilisable');
  // Vérifier les vrais DOM des imports, aux deux tailles de fenêtre.
  for(const size of [{width:390,height:844},{width:1440,height:900}]){
   await page.setViewportSize(size);
   const report=await frame.evaluate(()=>{
    const failures=[];let count=0;
    for(const [mode,items] of [['bidding',D.bidding],['play',D.play]])for(const x of items.filter(x=>x.exerciseFormat==='original_free')){
     cat=mode==='bidding'?trainingBiddingTheme(x):'play';ptopic=mode==='play'?playTopicId(x):'all';id=x.id;sessionIds=[];playSeen=false;redoAttempt=null;view='quiz';
     biddingSubmitted=null;biddingDraft='';biddingSequenceDraft=[];render();
     const root=document.getElementById('root');
     if(root.scrollWidth>root.clientWidth+4)failures.push(x.id+': horizontal overflow');
     if(root.querySelector('#original-analysis,#bidding-free-analysis'))failures.push(x.id+': premature correction');
     if(/Sources et références|SHA-256 sujet|Extrait du corrigé original|Précision éditoriale/.test(root.textContent))failures.push(x.id+': source metadata exposed');
     if(mode==='bidding'){
      if(!root.querySelector('.bidding-keyboard')||!root.querySelector('.bidding-auction'))failures.push(x.id+': missing keyboard/auction');
      biddingSubmitted={pick:'Passe',ambiguity:true};render();
      if(!root.querySelector('#bidding-free-analysis'))failures.push(x.id+': missing bidding correction');
      if(root.querySelector('.bidding-keyboard'))failures.push(x.id+': redundant keyboard after analysis');
     }else{
      revealPlay();
      if(!root.querySelector('#original-analysis'))failures.push(x.id+': missing correction');
      if(/Sources et références|SHA-256 sujet|Extrait du corrigé original|Précision éditoriale|selon le corrigé/i.test(root.textContent))failures.push(x.id+': source metadata exposed after reveal');
      if(root.querySelector('button[onclick="revealPlay()"]'))failures.push(x.id+': redundant reveal');
     }
     count++;
    }
    return {count,failures};
   });
   assert.equal(report.count,139);
   assert.deepEqual(report.failures,[],JSON.stringify(size));
   console.log('IMPORT DOM QUALITY '+size.width+'px: '+report.count);
  }
  // Actual West-oriented exercise shown by the user: contract is above the grid at every width.
  for(const width of [320,360,390,1280]){
   await page.setViewportSize({width,height:844});
   await frame.evaluate(()=>{cat='play';const x=D.play.find(e=>e.id==='JC-BH-129-01');ptopic=playTopicId(x);id=x.id;sessionIds=[];playSeen=false;redoAttempt=null;view='quiz';render()});
   const info=await frame.locator('.deal-viewer-shell').evaluate(shell=>{
    const badge=shell.querySelector('.deal-heading .deal-contract'),heading=shell.querySelector('.deal-heading'),grid=shell.querySelector('.deal-viewer');
    const b=badge.getBoundingClientRect(),h=heading.getBoundingClientRect(),g=grid.getBoundingClientRect(),r=shell.getBoundingClientRect(),c=getComputedStyle(badge);
    return {text:badge.textContent.trim(),above:h.bottom<=g.top+1,inside:b.left>=r.left&&b.right<=r.right+1,
      oneLine:b.height<=parseFloat(c.lineHeight)+parseFloat(c.paddingTop)+parseFloat(c.paddingBottom)+3,
      overflow:shell.scrollWidth>shell.clientWidth+1,west:!!grid.querySelector('.deal-seat.south[data-seat="west"]'),
      dummy:!!grid.querySelector('.deal-seat.west[data-seat="north"]'),centerContract:!!grid.querySelector('.deal-center .deal-contract')};
   });
   assert.equal(info.text.replace(/[\uFE0E\uFE0F]/g,''),'Contrat : 4♥ par Sud');
   assert.ok(info.above&&info.inside&&info.oneLine&&!info.overflow&&info.west&&info.dummy&&!info.centerContract,JSON.stringify({width,info}));
  }
  for(const size of [{width:390,height:844},{width:1440,height:900}]){
   await page.setViewportSize(size);
   const report=await frame.evaluate(()=>{
    const failures=[];let count=0;
    for(const [mode,items] of [['bidding',D.bidding],['play',D.play]])for(const x of items.filter(x=>x.exerciseFormat!=='original_free')){
     cat=mode==='bidding'?trainingBiddingTheme(x):'play';ptopic=mode==='play'?playTopicId(x):'all';id=x.id;sessionIds=[];playSeen=false;redoAttempt=null;view='quiz';
     try{
      render();
      const root=document.getElementById('root');
      if(root.scrollWidth>root.clientWidth+4)failures.push(x.id+': horizontal overflow');
      if(!root.querySelector('.panel'))failures.push(x.id+': missing panel');
     }catch(e){failures.push(x.id+': '+e.message)}
     count++;
    }
    return {count,failures};
   });
   assert.equal(report.count,826);
   console.log('HISTORICAL DOM QUALITY '+size.width+'px: '+report.count+' · '+JSON.stringify(report.failures));
   assert.deepEqual(report.failures,[],JSON.stringify(size));
  }
  assert.deepEqual(errors,[],'Aucune erreur JavaScript');
  console.log('INTEGRATION BROWSER OK : '+type+' · accès 139 · correction masquée · sauvegarde sans perte · navigation');
 }finally{await browser.close();await new Promise(ok=>server.close(ok))}
})().catch(e=>{console.error(e.stack||e);process.exitCode=1;server.close()});
