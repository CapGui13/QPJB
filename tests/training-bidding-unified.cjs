
'use strict';
const assert=require('node:assert/strict');
const {chromium,webkit,devices}=require('playwright');
const fs=require('node:fs'),path=require('node:path');
const base=process.argv[2]||'http://127.0.0.1:8765/QPJB/';
const artifact=process.env.PW_ARTIFACT_DIR;
(async()=>{
 const type=process.env.PW_BROWSER||'chromium';
 const browser=await ({chromium,webkit})[type].launch({headless:true,args:type==='chromium'?['--no-sandbox','--disable-dev-shm-usage']:[],...(process.env.PW_EXECUTABLE?{executablePath:process.env.PW_EXECUTABLE}:{})});
 const qcm='EN-1m-001',free='SRC-BH-126-S01-02',ambiguous='SRC-BH-136-S01-01',special='EN-BH-137-01';
 try{
  for(const viewport of [{width:1280,height:900},{width:390,height:844}]){
   const context=await browser.newContext({...(viewport.width<500?devices['iPhone 12']:{}),viewport,locale:'fr-FR',reducedMotion:'reduce',serviceWorkers:'allow'});
   const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>{if(!localStorage.getItem('QPJB_TRAINING_QCM_V1'))localStorage.setItem('QPJB_TRAINING_QCM_V1',JSON.stringify({'SRC-BH-126-S01-02':{done:true,ok:true,validated:true,attempts:2,history:[{pick:'auto-évaluation source',ok:true,at:'2026-01-01'}]},'EN-redemande-021':{done:true,ok:true,validated:true,attempts:4,pick:'4♠',history:[{pick:'4♠',ok:true,at:'2026-01-01'}]},'EN-BH-084-04':{done:true,ok:true,validated:true,attempts:2,pick:'Non',history:[{pick:'Non',ok:true,at:'2026-01-01'}]},'EN-2sa-001':{done:true,ok:true,validated:true,attempts:2,pick:'3SA',history:[{pick:'3SA',ok:true,at:'2026-01-01'}]}}))});
   await page.goto(base);
   await page.waitForFunction(()=>!!navigator.serviceWorker?.controller,null,{timeout:35000});
   const warmed=await page.evaluate(()=>new Promise((resolve,reject)=>{const channel=new MessageChannel(),timer=setTimeout(()=>reject(Error('Warm timeout')),90000);channel.port1.onmessage=e=>{clearTimeout(timer);resolve(e.data.ok)};navigator.serviceWorker.controller.postMessage({type:'QPJB_PREFETCH_OFFLINE'},[channel.port2])}));
   assert.equal(warmed,true);
   const getFrame=async()=>{
    await page.locator('.training-button[data-training-mode="bidding"]').click();
    await page.frameLocator('#training-frame').locator('.training-overview').waitFor();
    return page.frames().find(f=>f.url().includes('qp-training-corrige.html'));
   };
   let frame=await getFrame();
   const metadata=await frame.evaluate(()=>({bidding:D.bidding.length,free:D.bidding.filter(x=>x.exerciseFormat==='original_free').length,unmapped:D.bidding.filter(x=>!x.presentation).length}));
   assert.deepEqual({bidding:metadata.bidding,free:metadata.free},{bidding:730,free:92});
   // The independent pedagogical projection lands in a separate patch. UI-only
   // regression may opt into verified fixtures, but release mode requires real data.
   if(process.env.QPJB_UI_FIXTURES==='1')await frame.evaluate(()=>{D.bidding.find(x=>x.id==='SRC-BH-126-S01-02').presentation={context:'',acceptedBids:['2♠'],ambiguous:false};D.bidding.find(x=>x.id==='SRC-BH-136-S01-01').presentation={context:'',acceptedBids:['Passe','1♠'],ambiguous:true}});
   else {
    assert.equal(metadata.unmapped,0,'All bidding exercises need source-reviewed presentation');
    const audit=await frame.evaluate(()=>{
      const errors=[];const counts={bidding:0,free:0,ambiguous:0,fit:0,main:0};
      // A context is an indispensable situation or system agreement, not a rule reminder.
      // Any new formulation requires an explicit pedagogical review.
      const allowedContexts=new Set(["", "Après intervention, la paire conserve un soutien à saut propositionnel en majeure.", "Donneur : Est. Vulnérabilité : personne.", "Donneur : Sud.", "La paire applique le principe d’arrivée rapide après 2 sur 1.", "La paire joue le Stayman à quatre réponses.", "La paire joue le chassé-croisé après Stayman.", "La paire joue les enchères de rencontre après une intervention du partenaire.", "La paire joue les soutiens majeurs à saut propositionnels.", "La paire joue les soutiens à saut constructifs après ouverture mineure.", "La paire joue les soutiens à saut constructifs en mineure après intervention.", "La paire ne joue pas de bicolore conventionnel dans cette séquence.", "La paire ne joue pas l’essai généralisé à 2SA après le soutien simple en majeure.", "La paire ne joue pas l’essai généralisé à 2SA.", "Le 2 sur 1 n’est pas systématiquement forcing de manche.", "Les Texas sont conservés après une intervention à 1SA.", "Soutiens directs au poids : méthode d’initiation.", "Sur 2♦ forcing de manche, la paire utilise les réponses aux As.", "Vulnérabilité : Est-Ouest.", "Vulnérabilité : Nord-Sud.", "Vulnérabilité : Personne.", "Vulnérabilité : Tous.", "Vulnérabilité : personne.", "Vulnérabilité : personne. La paire ne joue pas de bicolore conventionnel dans cette séquence.", "Vulnérabilité : tous."]);
      for(const x of D.bidding){
       const box=document.createElement('div');box.innerHTML=quizB(x);counts.bidding++;
       if(x.exerciseFormat==='qcm_fit')counts.fit++;
       else if(x.exerciseFormat==='qcm_main')counts.main++;
       else if(!box.querySelector('.suits')||[...box.querySelectorAll('.suits')].some(h=>h.querySelectorAll('.suit').length!==4))errors.push(x.id+' four suit rows');
       const grid=box.querySelector('.bidding-auction');
       if(!grid)errors.push(x.id+' no grid');
       else{
        const marker=[...grid.querySelectorAll('.ask')];
        if(!marker.length&&!['qcm_fit','qcm_main'].includes(x.exerciseFormat))errors.push(x.id+' no question marker');
        if(marker.length===1){const actual=['Sud','Ouest','Nord','Est'][marker[0].cellIndex];if(actual!==biddingMeta(x).seat)errors.push(x.id+' wrong question seat');}
       }
       const pupilContext=box.querySelector('.source-context')?.textContent.trim()||'';
       if(!allowedContexts.has(pupilContext)||pupilContext!==(x.presentation.context||''))errors.push(x.id+' unreviewed pre-answer context '+pupilContext);
       if(box.querySelector('details')||/Énoncé détaillé|Sources et références|SHA-256 sujet|Exercice ADAPTÉ/.test(box.textContent))errors.push(x.id+' redundant/provenance display');
       if(x.exerciseFormat==='original_free'){counts.free++;if(biddingAccepted(x).ambiguous)counts.ambiguous++;if(!box.querySelector('.bidding-keyboard'))errors.push(x.id+' missing keyboard');}
       else if(box.querySelectorAll('.choices>.choice').length!==x.choices.length&&!x.forcingClassification&&!x.distributionClassification)errors.push(x.id+' changed choices');
      }
      return {counts,errors};
    });
    assert.equal(audit.counts.bidding,730);assert.equal(audit.counts.free,92);assert.deepEqual(audit.errors,[]);console.log('PASS all 730 real bidding renderers '+JSON.stringify(audit.counts));
   }
   if(process.env.QPJB_UI_FIXTURES!=='1'){
    const verdicts=await frame.evaluate(()=>{
     let correct=0,incorrect=0,unknown=0;
     for(const x of D.bidding.filter(x=>x.exerciseFormat==='original_free')){
      const accepted=biddingAccepted(x),sequence=biddingIsSequence(x);
      for(const bid of sequence?[]:accepted.bids){if(biddingFreeVerdict(accepted,false,bid,[])!==true)throw Error(x.id);correct++;}
      for(const parts of sequence?accepted.sequences:[]){if(biddingFreeVerdict(accepted,true,'',parts)!==true)throw Error(x.id);correct++;}
      const outside=['Passe','Contre','Surcontre','7SA'].find(b=>!accepted.bids.includes(b)&&!accepted.sequences.some(seq=>seq.length===1&&seq[0]===b));
      const result=biddingFreeVerdict(accepted,sequence,outside,[outside]);
      if(result===false)incorrect++;else if(result===null)unknown++;else throw Error(x.id);
     }
     return {correct,incorrect,unknown};
    });
    assert.deepEqual(verdicts,{correct:101,incorrect:82,unknown:10}); // 4♦ preferred, existing 3♥ accepted (BH029 two majors)
   }
   const open=async target=>{
    await frame.evaluate(()=>topic('all'));
    await frame.locator('.item').first().waitFor();
    await frame.locator('button.item[onclick="item(\''+target+'\')"]').click();
    await frame.locator('.bidding-unified').waitFor();
    await frame.waitForFunction(target=>id===target,target);
   };
   const layout=async(seat,choices)=>{
    const g=await frame.evaluate(()=>{const panel=document.querySelector('.bidding-unified');const hand=panel.querySelector('.suits'),rows=hand?[...hand.querySelectorAll('.suit')].map(e=>e.getBoundingClientRect().top):[];const auction=panel.querySelector('.bidding-auction'),ask=auction?.querySelector('td.ask');return {suits:rows,handBottom:hand?.getBoundingClientRect().bottom,auctionTop:auction?.getBoundingClientRect().top,seat:ask?auction.querySelectorAll('th')[ask.cellIndex]?.textContent:null,choiceCount:panel.querySelectorAll('.choices>.choice').length,details:panel.querySelectorAll('details').length,prompt:panel.querySelector('.bidding-prompt').textContent,overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth+2,body:panel.innerText}});
    assert.equal(g.suits.length,4);assert(g.suits.every((y,i)=>i===0||y>g.suits[i-1]+5),'Four distinct suit rows');
    assert(g.auctionTop>=g.handBottom-1,'Auction below hand');assert.equal(g.seat,seat);
    assert.equal(g.choiceCount,choices);assert.equal(g.details,0);assert.equal(g.overflow,false);
    assert.equal(g.prompt,'Quelle est votre enchère ?');assert(!/Énoncé détaillé|PDF|Fichier source|Exercice ADAPTÉ/.test(g.body));
   };
   // Safari may resolve click/visible before text inside an animated panel is painted.
   // Wait for the exact expected visible text, not merely a mounted feedback element.
   const paintedText=async(selector,expected)=>{
    await frame.waitForFunction(({selector,pattern,flags})=>{
     const node=document.querySelector(selector);
     return !!node&&!node.closest('[aria-hidden="true"]')&&new RegExp(pattern,flags).test(node.innerText);
    },{selector,pattern:expected.source,flags:expected.flags});
    return frame.locator(selector).innerText();
   };
   const checkVerdict=async(ok)=>{
    const heading=frame.locator('.bidding-unified .feedback h3').first();
    const expected=ok?'✓ Bonne réponse':'✕ Mauvaise réponse';
    const color=ok?'rgb(134, 226, 178)':'rgb(255, 158, 169)';
    assert.equal(await heading.textContent(),expected);
    assert.deepEqual(await heading.evaluate(e=>[getComputedStyle(e).color,getComputedStyle(e).webkitTextFillColor]),[color,color]);
   };
   // CSS may adapt to the actual surface, not the operating-system theme.
   const spadeColor=async(locator,outlined)=>{
    const g=await locator.evaluate(e=>{
     const s=getComputedStyle(e),rgb=v=>(v.match(/[\d.]+/g)||[]).map(Number);
     const lum=v=>v.slice(0,3).map(n=>n/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4).reduce((a,n,i)=>a+n*[.2126,.7152,.0722][i],0);
     const ratio=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
     let bg=[];for(let n=e;n;n=n.parentElement){const v=rgb(getComputedStyle(n).backgroundColor);if(v.length===3||v[3]===1){bg=v;break;}}
     return {color:s.color,fill:s.webkitTextFillColor,stroke:s.webkitTextStrokeWidth,strokeColor:s.webkitTextStrokeColor,paint:s.paintOrder,contrast:bg.length?ratio(rgb(parseFloat(s.webkitTextStrokeWidth)>0?s.webkitTextStrokeColor:s.color),bg):0};
    });
    assert.equal(g.color,'rgb(22, 25, 29)');assert.equal(g.fill,g.color);
    if(outlined){assert(Math.abs(parseFloat(g.stroke)-1.6)<.06,'external spade stroke '+g.stroke);assert.equal(g.strokeColor,'rgb(196, 184, 206)');assert.match(g.paint,/^stroke/);}
    else assert.equal(parseFloat(g.stroke),0);
    assert(g.contrast>=4.5,'spade contrast '+JSON.stringify(g));
   };
   const lightSpade=true,darkSpade=false;
   // Regression reports from exercises 388 and 218 on the published app.
   for(const scheme of ['light','dark']){
    await page.emulateMedia({colorScheme:scheme});
    await open('EN-BH-050-05');
    const note=await frame.locator('.source-context').evaluate(e=>{
      const s=getComputedStyle(e);return [s.color,s.webkitTextFillColor,s.backgroundColor];
    });
    assert.deepEqual(note,['rgb(246, 240, 252)','rgb(246, 240, 252)','rgb(61, 50, 74)']);
    await open('EN-2sa-003');
    await frame.locator('.choices>.choice').filter({hasText:'3♥'}).click();await paintedText('.feedback',/Bonne réponse/);
    await frame.locator('.postsolution-trigger').click();
    const solution=frame.locator('.feedback .symbol-suit.suit-black:not(.suit-club)');
    assert(await solution.count()>=3,'Piques in correction and alternatives');
    for(let i=0;i<await solution.count();i++)await spadeColor(solution.nth(i),true);
    for(const choice of await frame.locator('.choices .symbol-suit.suit-black:not(.suit-club)').all())await spadeColor(choice,false);
    const explanation=await frame.locator('.postsolution-item p').first().evaluate(e=>[getComputedStyle(e).color,getComputedStyle(e.closest('.postsolution-item')).backgroundColor]);
    assert.deepEqual(explanation,['rgb(246, 240, 252)','rgb(56, 44, 72)']);
   }
   await page.emulateMedia({colorScheme:'light'});
   if(process.env.QPJB_UI_FIXTURES!=='1'){
    await open('EN-BH-123-01');
    assert.equal(await frame.locator('.source-context').count(),0,'No course reminder before answering BH123');
    assert.equal(await frame.locator('.bidding-unified .feedback').count(),0);
    await frame.locator('.choices>.choice').filter({hasText:'Passe'}).click();
    await paintedText('.feedback',/8 à 18 HL/);
    await checkVerdict(true);
   }
   // 4♦ after 1♥–1♠ cannot be rejected as higher than 4♠. The
   // source-reviewed explanation now describes the short suit required
   // if the pair uses the opener's splinter, without changing the grade.
   await open('EN-BH-094-03');
   await frame.locator('.choices>.choice').filter({hasText:'4♦'}).click();
   await paintedText('.feedback',/splinter.*courte à Carreau.*As-Dame-5/);
   await checkVerdict(false);
   await frame.locator('.choices>.choice').filter({hasText:'4♠'}).click();
   await paintedText('.feedback',/Bonne réponse/);await checkVerdict(true);
   await frame.locator('.postsolution-trigger').click();
   await paintedText('.postsolution-body',/splinter.*courte à Carreau.*As-Dame-5/);
   await open(qcm);await layout('Sud',4);
   if(artifact){await page.waitForTimeout(500);await page.screenshot({path:path.join(artifact,'qcm-'+viewport.width+'.png'),fullPage:true});}
   const correct=frame.locator('.choices>.choice').filter({hasText:'1♥'});await correct.click();
   await frame.waitForFunction(()=>document.querySelector('.qpjb-answer-area.is-open .feedback')?.innerText.includes('Bonne réponse'));assert.match(await paintedText('.feedback',/Bonne réponse/),/Bonne réponse/);await checkVerdict(true);
   const wrongSpade=frame.locator('.choices>.choice').filter({hasText:'1♠'});
   await spadeColor(wrongSpade.locator('.symbol-suit.suit-black:not(.suit-club)'),darkSpade);
   await wrongSpade.click();await paintedText('.feedback',/Mauvaise réponse/);
   await spadeColor(wrongSpade.locator('.symbol-suit.suit-black:not(.suit-club)'),darkSpade);
   if(process.env.QPJB_UI_FIXTURES!=='1'){
    await open('EN-BH-077-02');
    await spadeColor(frame.locator('.suits .sym.black:not(.suit-club)'),lightSpade);
    await spadeColor(frame.locator('.bidding-auction .symbol-suit.suit-black:not(.suit-club)'),lightSpade);
    const rightSpade=frame.locator('.choices>.choice').filter({hasText:'4♠'});
    await spadeColor(rightSpade.locator('.symbol-suit.suit-black:not(.suit-club)'),darkSpade);
    await rightSpade.click();await paintedText('.feedback',/Bonne réponse/);
    await spadeColor(rightSpade.locator('.symbol-suit.suit-black:not(.suit-club)'),darkSpade);
    // 12 H + singleton (2 D), eight-card fit minimum. L at trump is not counted.
    const revisedHld=await paintedText('.feedback',/au moins 14 HLD/);
    assert.match(revisedHld,/12 H et 2 D/);assert.match(revisedHld,/au moins 14 HLD/);
    assert.doesNotMatch(revisedHld,/16\s*HLD/);
    assert.doesNotMatch(await frame.locator('.feedback').innerText(),/Cette fois/i);
    await open('EN-BH-033-P2-02');await frame.locator('.choices>.choice').filter({hasText:'3SA'}).click();
    assert.match(await paintedText('.feedback',/13-14 HL/),/13-14 HL/);
    assert.doesNotMatch(await frame.locator('.feedback').innerText(),/barème|document/i);
   }
   // Regression: a restored exercise must replace, not append, its verdict.
   // Preserve the first-try assessment and visit count when the choice changes.
   if(process.env.QPJB_UI_FIXTURES!=='1'){
    const target='EN-BH-078-02';
    await open(target);
    const chooseBid=async(bid)=>{await frame.locator('.choices>.choice').filter({hasText:bid}).click();};
    const verdicts=()=>frame.evaluate(()=>[...document.querySelectorAll('.bidding-unified .feedback h3')].filter(e=>!e.closest('[aria-hidden="true"]')).map(e=>e.textContent));
    const verifySingle=async(ok)=>{
     const text=ok?'✓ Bonne réponse':'✕ Mauvaise réponse';
     await paintedText('.qpjb-answer-area .feedback h3',new RegExp(text));
     assert.deepEqual(await verdicts(),[text],'One current verdict after a return or changed choice');
     assert.equal(await frame.locator('.bidding-unified .qpjb-answer-area').count(),1);
    };
    await chooseBid('3♥');await verifySingle(false);
    const first=await frame.evaluate(()=>JSON.parse(localStorage.getItem('QPJB_TRAINING_QCM_V1'))[id]);
    const next=await frame.evaluate(()=>sessionIds[sessionIds.indexOf(id)+1]);
    assert(next);
    await frame.locator('.footnav .btn').last().click();await frame.waitForFunction(v=>id===v,next);
    await frame.locator('.footnav .btn').first().click();await frame.waitForFunction(v=>id===v,target);
    await verifySingle(false);
    await chooseBid('4♥');await verifySingle(true);
    const last=await frame.evaluate(()=>JSON.parse(localStorage.getItem('QPJB_TRAINING_QCM_V1'))[id]);
    assert.equal(last.attempts,first.attempts);assert.equal(last.validated,first.validated);
    assert.equal(last.history.at(-1).ok,true);assert.equal(last.history.length,first.history.length+1);
    await chooseBid('4♥');await frame.waitForFunction(()=>!document.querySelector('.qpjb-answer-area.is-open'));
    assert.deepEqual(await verdicts(),[],'Unchecking hides every verdict');
    await chooseBid('3♥');await verifySingle(false);
   }
   await open(free);await layout('Sud',0);
   await spadeColor(frame.locator('[data-bid-key="♠"] .symbol-suit.suit-black:not(.suit-club)'),lightSpade);
   if(artifact){await page.waitForTimeout(500);await page.screenshot({path:path.join(artifact,'free-'+viewport.width+'.png'),fullPage:true});}
   // Invalid textual input must not create an attempt or reveal a result.
   await frame.locator('#bidding-free-input').fill('9SA');
   await frame.locator('.bidding-validate').click();assert.match(await paintedText('#bidding-free-error',/enchère valide/),/enchère valide/);
   assert.equal(await frame.locator('#bidding-free-analysis').count(),0);
   await frame.locator('[data-bid-key="2"]').click();
   const prior=await frame.evaluate(()=>sessionIds[sessionIds.indexOf(id)-1]);
   if(prior){
    await frame.locator('.footnav .btn').first().click();await frame.waitForFunction(v=>id===v,prior);
    await frame.locator('.footnav .btn').last().click();await frame.waitForFunction(v=>id===v,free);
    assert.equal(await frame.locator('#bidding-free-input').inputValue(),'2','Keyboard draft survives previous/next');
   }
   await frame.locator('[data-bid-key="♠"]').click();
   await frame.locator('.bidding-validate').click();await frame.locator('#bidding-free-analysis').waitFor();
   assert.match(await paintedText('#bidding-free-analysis',/Bonne réponse/),/Bonne réponse/);await checkVerdict(true);
   const saved=await frame.evaluate(()=>JSON.parse(localStorage.getItem('QPJB_TRAINING_QCM_V1')));
   assert.equal(saved[free].attempts,3);assert.equal(saved[free].history[0].pick,'auto-évaluation source');assert.equal(saved[free].history.at(-1).pick,'2♠');assert.equal(saved[free].history.at(-1).ok,true);
   // Wrong attempt on a different visit retains the first-answer progress rule.
   await open(free);await frame.locator('[data-bid-key="Passe"]').click();await frame.locator('.bidding-validate').click();
   assert.match(await paintedText('#bidding-free-analysis',/Mauvaise réponse/),/Mauvaise réponse/);await checkVerdict(false);
   const incorrect=await frame.evaluate(()=>JSON.parse(localStorage.getItem('QPJB_TRAINING_QCM_V1')));
   assert.equal(incorrect[free].attempts,4);assert.equal(incorrect[free].history.at(-1).pick,'Passe');assert.equal(incorrect[free].validated,false);
   {
    // Accepted alternatives receive automatic scores even when a case is open.
    for(const bid of ['Passe','1♠']){
     await open(ambiguous);
     if(bid==='Passe')await frame.locator('[data-bid-key="Passe"]').click();
     else{await frame.locator('[data-bid-key="1"]').click();await frame.locator('[data-bid-key="♠"]').click();}
     await frame.locator('.bidding-validate').click();await paintedText('#bidding-free-analysis',/Bonne réponse/);await checkVerdict(true);
     assert.equal(await frame.locator('button[onclick*="biddingAssessFree"]').count(),0);
     assert.doesNotMatch(await frame.locator('#bidding-free-analysis').innerText(),/Votre réponse|Réponse attendue|notation automatique fiable/);
     assert.equal(await frame.evaluate(id=>JSON.parse(localStorage.getItem('QPJB_TRAINING_QCM_V1'))[id].history.at(-1).answerMode,ambiguous),'free_bid');
    }
    const savedAlternatives=await frame.evaluate(id=>JSON.parse(localStorage.getItem('QPJB_TRAINING_QCM_V1'))[id],ambiguous);
    assert.equal(savedAlternatives.attempts,2);assert.deepEqual(savedAlternatives.history.map(h=>h.pick),['Passe','1♠']);
    if(process.env.QPJB_UI_FIXTURES!=='1'){
     const target='SRC-BH-140-S01-03';
     await open(target);await frame.locator('[data-bid-key="3"]').click();await frame.locator('[data-bid-key="♦"]').click();await frame.locator('.bidding-validate').click();
     await paintedText('#bidding-free-analysis',/Bonne réponse/);await checkVerdict(true);
     assert.equal(await frame.locator('button[onclick*="biddingAssessFree"]').count(),0);
     assert.doesNotMatch(await frame.locator('#bidding-free-analysis').innerText(),/Votre réponse|Réponse attendue|notation automatique fiable/);
     const acceptedRecord=await frame.evaluate(id=>JSON.parse(localStorage.getItem('QPJB_TRAINING_QCM_V1'))[id],target);
     assert.equal(acceptedRecord.attempts,1);assert.equal(acceptedRecord.history.at(-1).answerMode,'free_bid');
     const next=await frame.evaluate(()=>sessionIds[sessionIds.indexOf(id)+1]);
     await frame.locator('.footnav .btn').last().click();await frame.waitForFunction(v=>id===v,next);
     await frame.locator('.footnav .btn').first().click();await frame.waitForFunction(v=>id===v,target);
     await paintedText('#bidding-free-analysis',/Bonne réponse/);
     assert.deepEqual(await frame.evaluate(id=>JSON.parse(localStorage.getItem('QPJB_TRAINING_QCM_V1'))[id],target),acceptedRecord);
     await open(target);await frame.locator('[data-bid-key="Passe"]').click();await frame.locator('.bidding-validate').click();
     await paintedText('#bidding-free-analysis',/Réponse à comparer/);
     assert.doesNotMatch(await frame.locator('#bidding-free-analysis').innerText(),/notation automatique fiable/);
     assert.deepEqual(await frame.evaluate(id=>JSON.parse(localStorage.getItem('QPJB_TRAINING_QCM_V1'))[id],target),acceptedRecord);
     await frame.locator('button[onclick="biddingAssessFree(false)"]').click();
     const assessed=await frame.evaluate(id=>JSON.parse(localStorage.getItem('QPJB_TRAINING_QCM_V1'))[id],target);
     assert.equal(assessed.attempts,2);assert.equal(assessed.history.at(-1).answerMode,'free_bid_self');
    }
   }
   if(process.env.QPJB_UI_FIXTURES!=='1'){
    const retained=await frame.evaluate(()=>JSON.parse(localStorage.getItem('QPJB_TRAINING_QCM_V1'))['EN-redemande-021']);
    assert.equal(retained.validated,true);assert.equal(retained.pick,'4♠');assert.equal(retained.attempts,4);
    await open('EN-redemande-021');assert.equal(await frame.locator('.choices>.choice').count(),4);
    assert.deepEqual(await frame.evaluate(()=>current().choices),['4♠','4♣','4SA','Passe'],'Raw options and old accepted source answer are not rewritten');
    assert.equal(await frame.evaluate(()=>current().correct),'4♠');
    // Historic stored result stays validated; a fresh visit intentionally has no answer selected.
    assert.equal(await frame.locator('.choices>.choice.selected').count(),0);
    // Simulate restoring that historic visit state (rather than a fresh attempt).
    await frame.evaluate(()=>{redoAttempt={...saved[id]};chosen=redoAttempt.pick;render()});
    const historicChoice=frame.locator('.choices>.choice').filter({hasText:'4♠'});
    assert.match(await historicChoice.getAttribute('class'),/selected correct/);
    assert.match(await paintedText('.feedback',/Bonne réponse/),/Bonne réponse/);
    assert.match(await paintedText('.feedback',/Réponse attendue désormais\s*:\s*3♠/),/Réponse attendue désormais\s*:\s*3♠/);
    assert.deepEqual(await frame.evaluate(()=>JSON.parse(localStorage.getItem('QPJB_TRAINING_QCM_V1'))[id]),retained);
    await frame.evaluate(()=>{redoAttempt=null;chosen=null;render()});
    await frame.locator('.choices>.choice').filter({hasText:'3♠'}).click();
    // The correction expands on requestAnimationFrame; WebKit can return from click before the text is visible.
    await frame.waitForFunction(()=>document.querySelector('.qpjb-answer-area.is-open .feedback')?.innerText.includes('Bonne réponse'));
    assert.match(await paintedText('.feedback',/Bonne réponse/),/Bonne réponse/,'Newly audited 3♠ is scored as correct');
    const corrected=await frame.evaluate(()=>JSON.parse(localStorage.getItem('QPJB_TRAINING_QCM_V1'))['EN-redemande-021']);
    assert.equal(corrected.attempts,5);assert.equal(corrected.history[0].pick,'4♠');assert.equal(corrected.history[0].ok,true);assert.equal(corrected.history.at(-1).pick,'3♠');assert.equal(corrected.history.at(-1).ok,true);
    await frame.locator('.choices>.choice').filter({hasText:'4♠'}).click();
    await frame.waitForFunction(()=>document.querySelector('.qpjb-answer-area.is-open .feedback')?.innerText.includes('Mauvaise réponse'));
    assert.match(await paintedText('.feedback',/Mauvaise réponse/),/Mauvaise réponse/,'Old 4♠ no longer accepted for a new answer');await checkVerdict(false);
    const changed=await frame.evaluate(()=>JSON.parse(localStorage.getItem('QPJB_TRAINING_QCM_V1'))['EN-redemande-021']);
    assert.equal(changed.validated,true,'Changing an answer cannot rewrite its first-attempt evaluation');assert.equal(changed.history.at(-1).ok,false);
    // Two newly audited keys: preserve the recorded result and test the new one on a fresh visit.
    for(const revised of [{id:'EN-BH-084-04',old:'Non',now:'Peut-être'},{id:'EN-2sa-001',old:'3SA',now:'4♠'}]){
      await open(revised.id);
      const readRecord=()=>frame.evaluate(target=>JSON.parse(localStorage.getItem('QPJB_TRAINING_QCM_V1'))[target],revised.id);
      const retainedRevision=await readRecord();
      assert.equal(retainedRevision.pick,revised.old);assert.equal(retainedRevision.ok,true);assert.equal(retainedRevision.attempts,2);
      assert.deepEqual(await frame.evaluate(r=>[biddingBidCorrect(current(),r.old),biddingBidCorrect(current(),r.now),biddingChoices(current()).includes(r.now)],revised),[false,true,true]);
      await frame.evaluate(()=>{redoAttempt={...saved[id]};chosen=redoAttempt.pick;render()});
      assert.match(await paintedText('.feedback',/Bonne réponse/),/Bonne réponse/);
      assert.match(await paintedText('.feedback',/Réponse attendue désormais/),/Réponse attendue désormais/);
      assert.deepEqual(await readRecord(),retainedRevision,'historical attempt remains byte-equivalent');
      await frame.evaluate(()=>{redoAttempt=null;chosen=null;render()});
      await frame.locator('.choices>.choice').filter({hasText:revised.now}).click();
      await frame.waitForFunction(()=>document.querySelector('.qpjb-answer-area.is-open .feedback')?.innerText.includes('Bonne réponse'));
      const updated=await readRecord();
      assert.equal(updated.attempts,3);assert.equal(updated.history[0].pick,revised.old);assert.equal(updated.history[0].ok,true);
      assert.equal(updated.history.at(-1).pick,revised.now);assert.equal(updated.history.at(-1).ok,true);
      await frame.locator('.choices>.choice').filter({hasText:revised.old}).click();
      await frame.waitForFunction(()=>document.querySelector('.qpjb-answer-area.is-open .feedback')?.innerText.includes('Mauvaise réponse'));
      const rechecked=await readRecord();assert.equal(rechecked.validated,true);assert.equal(rechecked.history.at(-1).ok,false);
    }
    await open('EN-suite-repondant-003');await frame.locator('.choices>.choice').filter({hasText:'6♠'}).click();
    await frame.waitForFunction(()=>document.querySelector('.qpjb-answer-area.is-open .feedback')?.innerText.includes('Réponses possibles'));
    assert.match(await paintedText('.feedback',/Réponses possibles/),/Réponses possibles/,'Source-guided QCM retains the accepted alternatives and no invented grade');
    assert.match(await paintedText('.feedback',/6♠/),/6♠/);
    assert.match(await frame.locator('.choices>.choice.selected').getAttribute('class'),/selected correct/,'Accepted guided alternative is green, without automatic grading');
    assert.equal(await frame.locator('.feedback .postsolution-item').filter({hasText:'Pourquoi pas 6♠'}).count(),0);
    const guidedTarget='EN-suite-repondant-003';
    const guidedBefore=await frame.evaluate(()=>JSON.parse(localStorage.getItem('QPJB_TRAINING_QCM_V1')||'{}')[id]);
    const guidedNext=await frame.evaluate(()=>sessionIds[sessionIds.indexOf(id)+1]);
    await frame.locator('.footnav .btn').last().click();await frame.waitForFunction(v=>id===v,guidedNext);
    await frame.locator('.footnav .btn').first().click();await frame.waitForFunction(v=>id===v,guidedTarget);
    await frame.locator('.choices>.choice').filter({hasText:'Passe'}).click();
    await paintedText('.qpjb-answer-area .feedback',/Réponses possibles/);
    assert.equal(await frame.locator('.bidding-unified .feedback').count(),1,'One source correction after return');
    assert.match(await frame.locator('.choices>.choice.selected').getAttribute('class'),/selected wrong/);
    assert.deepEqual(await frame.evaluate(()=>JSON.parse(localStorage.getItem('QPJB_TRAINING_QCM_V1')||'{}')[id]),guidedBefore,'No automatic grading in source mode');

    await open('SRC-BH-135-S01-05');await frame.locator('[data-bid-key="1"]').click();await frame.locator('[data-bid-key="♦"]').click();await frame.locator('.bidding-validate').click();
    assert.match(await paintedText('#bidding-free-analysis',/Bonne réponse/),/Bonne réponse/,'Audited alternative free response accepted');
    // Every pair task: three full sequences plus the two successive missing bids.
    for(const [pair,bids] of [
     ['SRC-BH-001-S01-01',['1SA','2SA','3SA']],
     ['SRC-BH-004-1-S01-01',['2♠']],
     ['SRC-BH-004-1-S01-02',['4♠']],
     ['SRC-BH-004-2-S01-01',['1SA','2♣','2♠','3SA']],
     ['SRC-BH-005-S01-01',['1♥','1♠','2♥','3♥','4♥']]
    ]){
     await open(pair);
     for(const bid of bids){await frame.locator('[data-bid-key="'+bid[0]+'"]').click();await frame.locator('[data-bid-key="'+bid.slice(1)+'"]').click();}
     await frame.locator('.bidding-validate').click();
     assert.match(await paintedText('#bidding-free-analysis',/Bonne réponse/),/Bonne réponse/,pair+' must receive the audited automatic score');
     assert.equal(await frame.evaluate(pair=>JSON.parse(localStorage.getItem('QPJB_TRAINING_QCM_V1'))[pair].history.at(-1).pick,pair),bids.join(' – '));
    }
    const projection=await frame.evaluate(()=>({ambiguous:D.bidding.filter(x=>x.presentation?.ambiguous).length,multi:D.bidding.filter(x=>x.presentation?.acceptedBids?.length>1).length,choices:D.bidding.filter(x=>x.presentation?.choices).length,analyses:D.bidding.filter(x=>x.presentation?.analysis).length}));
    // Exact reviewed projection: two extra defensible alternatives,
    // a replaced obsolete 2SA-Texas choice, and 29 newly projected explanations.
    // Four additional analysis overrides place the course reminder after the answer.
    // The global audit adds two choice projections to remove impossible calls.
    assert.deepEqual(projection,{ambiguous:35,multi:39,choices:18,analyses:214});
    assert.deepEqual(await frame.evaluate(()=>D.bidding.filter(x=>x.presentation?.choices).map(x=>x.id).sort()),[
      'EN-1m-009','EN-1m-011','EN-1m-014','EN-1m-020','EN-1m-027','EN-2sa-001',
      'EN-BH-025-01','EN-BH-055-06','EN-BH-070-01','EN-BH-103-05','EN-BH-113-01','EN-BH-113-03',
      'EN-BH-117-02','EN-BH-117-03','EN-BH-134-02','EN-BH-134-04','EN-BH-140-06','EN-redemande-021'
    ],'Only the reviewed choice projections are active');
    // 2♥ is below the standing 2♠ contract in the first case, and repeats
    // the standing 2♥ contract in the second. Neither is a legal next call.
    // Keep the source, accepted answer, and original position of that answer.
    for(const repair of [
      {id:'EN-BH-134-02',last:'2♠',source:['2SA','3SA','3♠','2♥'],shown:['2SA','3SA','3♠','Passe'],answer:'2SA',note:/deux/},
      {id:'EN-BH-134-04',last:'2♥',source:['3♥','2♥','4♥','3SA'],shown:['3♥','Passe','4♥','3SA'],answer:'3♥',note:/manche/}
    ]){
      await open(repair.id);
      const effective=await frame.evaluate(r=>{
        const x=current(),last=biddingMeta(x).rows.flat().filter(b=>/^[1-7](?:[♣♦♥♠]|SA)$/.test(b)).at(-1);
        return {source:x.choices,shown:biddingChoices(x),sourceAnswer:x.correct,accepted:x.presentation.acceptedBids,last};
      },repair);
      assert.deepEqual(effective,{source:repair.source,shown:repair.shown,sourceAnswer:repair.answer,accepted:[repair.answer],last:repair.last},repair.id+' source and corrected projection');
      const labels=(await frame.locator('.choices>.choice').allInnerTexts()).map(v=>v.replace(/[\uFE0E\uFE0F]/g,''));
      assert.equal(labels.length,4);assert(!labels.includes('2♥'));assert(labels.includes('Passe'));
      assert.deepEqual([...labels].sort(),[...repair.shown].sort());
      await frame.locator('.choices>.choice').filter({hasText:/^Passe$/}).click();
      assert.match(await paintedText('.feedback',/Mauvaise réponse/),/Mauvaise réponse/);
      assert.match(await frame.locator('.feedback').innerText(),repair.note,repair.id+' corrected distractor explanation');
      await frame.locator('.choices>.choice').filter({hasText:repair.answer}).click();
      assert.match(await paintedText('.feedback',/Bonne réponse/),/Bonne réponse/);
      assert.equal(await frame.evaluate(target=>JSON.parse(localStorage.getItem('QPJB_TRAINING_QCM_V1'))[target].history.at(-1).pick,repair.id),repair.answer);
    }
    const movedReminders=await frame.evaluate(()=>['EN-BH-117-06','EN-BH-123-01','EN-BH-123-02','EN-BH-123-05'].map(id=>{
     const p=D.bidding.find(x=>x.id===id)?.presentation;
     return [id,p?.context,p?.analysis?.includes(id==='EN-BH-117-06'?'5 à 9–10 H':'8 à 18 HL')];
    }));
    assert.deepEqual(movedReminders,[['EN-BH-117-06','',true],['EN-BH-123-01','',true],['EN-BH-123-02','',true],['EN-BH-123-05','',true]]);
    await open('EN-BH-078-05');await frame.locator('.choices>.choice').filter({hasText:'Passe'}).click();await frame.locator('.source-correction').waitFor();
    assert.match(await paintedText('.source-correction',/Réponses possibles/),/Réponses possibles/);
    assert.equal(await frame.evaluate(()=>JSON.parse(localStorage.getItem('QPJB_TRAINING_QCM_V1'))['EN-BH-078-05']||null),null,'No invented grade for underdetermined alternative');
   }
   await open(special);assert.equal(await frame.locator('.choices>.choice').count(),2);assert.match(await paintedText('.bidding-prompt',/fit majeur/),/fit majeur/);
   await context.setOffline(true);await page.reload({waitUntil:'domcontentloaded'});frame=await getFrame();
   assert.equal(await frame.evaluate(()=>D.bidding.length),730);
   await open(free);await layout('Sud',0);
   assert.equal(await frame.evaluate(id=>JSON.parse(localStorage.getItem('QPJB_TRAINING_QCM_V1'))[id].attempts,free),4);
   if(process.env.QPJB_UI_FIXTURES!=='1'){
    await frame.locator('[data-bid-key="2"]').click();await frame.locator('[data-bid-key="♠"]').click();await frame.locator('.bidding-validate').click();
    assert.match(await paintedText('#bidding-free-analysis',/Bonne réponse/),/Bonne réponse/,'Real projection can grade offline');
    assert.equal(await frame.evaluate(id=>JSON.parse(localStorage.getItem('QPJB_TRAINING_QCM_V1'))[id].attempts,free),5);
   }
   assert.deepEqual(errors,[]);
   console.log('PASS unified bidding '+viewport.width+'px: QCM, free keyboard, safe score, old history, special fit, offline persistence '+JSON.stringify(metadata));
   await context.close();
  }
  // Real PBN view and a card-play exercise: exercise, white hands and contract
  // are intentionally distinct surfaces. Use the actual navigation and data.
  for(const scheme of ['light','dark']){
   const context=await browser.newContext({viewport:{width:1280,height:920},locale:'fr-FR',colorScheme:scheme,reducedMotion:'reduce'});
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(base);
   await page.locator('.seance-card[data-folder="Séance 1-03"]').click();
   await page.waitForFunction(()=>!_viewFadeBusy);
   await page.locator('#seance-file-list .file-item').filter({hasText:'B6 - 3P - transfert de coupe'}).locator('.file-icon').click();
   await page.locator('#deal-content .diag-grid').waitFor();
   const pbn=await page.locator('#deal-content').evaluate(root=>({board:root.querySelector('.board-num').textContent,spades:[...root.querySelectorAll('.cs,.c-s')].map(e=>{
    const s=getComputedStyle(e);return {where:e.closest('.badge-contract')?'contract':e.closest('.hand')?'hand':e.closest('.cmt')?'comment':'auction',fill:s.webkitTextFillColor,stroke:parseFloat(s.webkitTextStrokeWidth),outline:s.webkitTextStrokeColor,paint:s.paintOrder};
   })}));
   assert.match(pbn.board,/B6.*3P/);assert(pbn.spades.some(e=>e.where==='contract'));assert.equal(pbn.spades.filter(e=>e.where==='hand').length,4);
   for(const where of ['auction','comment'])assert(pbn.spades.some(e=>e.where===where),'PBN has '+where+' spades');
   for(const e of pbn.spades){
    const dark=scheme==='dark'||e.where==='contract';assert.equal(e.fill,'rgb(22, 25, 29)');assert(Math.abs(e.stroke-(dark?1.6:0))<.06,'PBN adaptive stroke '+JSON.stringify(e));
    if(dark){assert.equal(e.outline,'rgb(196, 184, 206)');assert.match(e.paint,/^stroke/);}
   }
   await page.goto(base);
   await page.locator('.training-button[data-training-mode="play"]').click();
   await page.frameLocator('#training-frame').locator('.training-overview').waitFor();
   const frame=page.frames().find(f=>f.url().includes('qp-training-corrige.html'));
   await frame.evaluate(()=>playTopic('all'));await frame.locator('.item').first().waitFor();
   await frame.locator('button.item[onclick="item(\'JC-BH-042-Q01\')"]').click();
   await frame.locator('.cq-stage').waitFor();
   const card=await frame.locator('.cq-stage').evaluate(root=>[...root.querySelectorAll('.symbol-suit.suit-black:not(.suit-club),.deal-suit.black:not(.suit-club)')].filter(e=>e.textContent.includes('♠')).map(e=>{
    const s=getComputedStyle(e),rgb=v=>(v.match(/[\d.]+/g)||[]).map(Number);
    let bg=[255,255,255];for(let n=e;n;n=n.parentElement){const cs=getComputedStyle(n),grad=cs.backgroundImage.match(/rgba?\([^)]+\)/g),color=rgb(cs.backgroundColor);if(cs.backgroundImage.includes('gradient')&&grad?.length){bg=rgb(grad[0]);break;}if(color.length===3||color[3]===1){bg=color;break;}}
    const l=bg.slice(0,3).map(n=>n/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4).reduce((a,n,i)=>a+n*[.2126,.7152,.0722][i],0);
    return{light:l>=.3,bg,fill:s.webkitTextFillColor,stroke:parseFloat(s.webkitTextStrokeWidth),outline:s.webkitTextStrokeColor,paint:s.paintOrder};
   }));
   assert(card.some(e=>e.light)&&card.some(e=>!e.light),'Card-play sample has both surfaces');
   for(const e of card){assert.equal(e.fill,'rgb(22, 25, 29)');assert(Math.abs(e.stroke-(e.light?0:1.6))<.06,'card surface '+JSON.stringify(e));if(!e.light){assert.equal(e.outline,'rgb(196, 184, 206)');assert.match(e.paint,/^stroke/);}}
   assert.deepEqual(errors,[]);await context.close();
   console.log('PASS real PBN and card-play spade contrast '+scheme);
  }

  // Same viewport-anchored navigation for short and long auctions, with
  // real smooth scrolling on a small iPhone and an Android-sized viewport.
  for(const [device,viewport] of [['iPhone SE',{width:375,height:667}],['Pixel 7',{width:412,height:732}]]){
   const context=await browser.newContext({...devices[device],viewport,locale:'fr-FR',reducedMotion:'no-preference',serviceWorkers:'allow'});
   try{
    const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(base);await page.locator('.training-button[data-training-mode="bidding"]').click();
    await page.frameLocator('#training-frame').locator('.training-overview').waitFor();
    const frame=page.frames().find(f=>f.url().includes('qp-training-corrige.html'));
    const open=async target=>{
     await frame.evaluate(()=>topic('all'));await frame.locator('.item').first().waitFor();
     await frame.locator('button.item[onclick="item(\''+target+'\')"]').click();
     await frame.waitForFunction(target=>id===target,target);
    };
    const position=()=>frame.evaluate(()=>{const n=document.querySelector('#root>.footnav').getBoundingClientRect();return {top:n.top,bottom:n.bottom,h:innerHeight,y:scrollY}});
    await open(qcm);await frame.waitForFunction(()=>document.querySelector('#root>.footnav').getBoundingClientRect().bottom>=innerHeight-2);
    const short=await position();assert.equal(short.y,0,'Short question should not scroll');
    assert(Math.abs(short.bottom-short.h)<2,'Navigation at viewport bottom');
    await frame.locator('.choices>.choice').filter({hasText:'1♥'}).click();
    await frame.waitForFunction(()=>{const r=document.querySelector('.qpjb-answer-area.is-open .feedback')?.getBoundingClientRect(),nav=document.querySelector('#root>.footnav').getBoundingClientRect();return r&&r.top>=-1&&r.top+Math.min(r.height,nav.top-16)<=nav.top+2;});
    const corrected=await position();assert(Math.abs(short.top-corrected.top)<2,'Navigation stable during correction');
    await open('SRC-BH-053-S01-06');
    await frame.waitForFunction(()=>{const hand=document.querySelector('.suits')?.getBoundingClientRect(),form=document.querySelector('.bidding-free-form')?.getBoundingClientRect(),nav=document.querySelector('#root>.footnav').getBoundingClientRect();return scrollY>0&&hand&&hand.top>=0&&form&&form.bottom<=nav.top-3;},null,{timeout:15000});
    const long=await position();assert(Math.abs(short.top-long.top)<2,'Navigation stable on longer auction');
    await frame.locator('[data-bid-key="Passe"]').click();
    await frame.locator('.bidding-validate').click();
    await frame.waitForFunction(()=>{const r=document.querySelector('#bidding-free-analysis')?.getBoundingClientRect(),nav=document.querySelector('#root>.footnav').getBoundingClientRect();return r&&r.top>=-1&&r.top+Math.min(r.height,nav.top-16)<=nav.top+2;});
    const resolved=await position();assert(Math.abs(short.top-resolved.top)<2,'Navigation stable after free answer');
    assert.deepEqual(errors,[]);console.log('PASS unified mobile navigation/scroll '+device,JSON.stringify({short,corrected,long,resolved}));
   }finally{await context.close()}
  }

  // A real CSS transition delayed beyond its nominal timer must not hide the correction.
  await require('./training-mobile-feedback-scroll.cjs').verifyMobileFeedbackScroll(browser,base);

  // The actual BH31 single-suit diagrams have both lateral hands visible.
  // Verify text remains within its physical seat on the narrowest devices.
  {
   const context=await browser.newContext({...devices['iPhone SE'],viewport:{width:320,height:568},locale:'fr-FR',reducedMotion:'reduce'});
   try {
    const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(base);await page.locator('.training-button[data-training-mode="play"]').click();
    await page.frameLocator('#training-frame').locator('.training-overview').waitFor();
    const frame=page.frames().find(f=>f.url().includes('qp-training-corrige.html'));
    for(const target of ['JC-BH-031-Q01','JC-BH-031-Q02','JC-BH-031-Q03','JC-BH-031-Q04']){
     await frame.evaluate(()=>playTopic('all'));await frame.locator('.item').first().waitFor();
     await frame.locator('button.item[onclick="item(\''+target+'\')"]').click();
     await frame.waitForFunction(target=>id===target,target);
     for(const viewport of [{width:320,height:568},{width:375,height:667},{width:412,height:732}]){
      await page.setViewportSize(viewport);
      await frame.waitForFunction(w=>innerWidth===w,viewport.width);
      const measured=await frame.evaluate(()=>{
       const viewer=document.querySelector('.deal-viewer'),west=viewer.querySelector(':scope>.deal-seat.west'),east=viewer.querySelector(':scope>.deal-seat.east'),bad=[];
       for(const el of viewer.querySelectorAll('.deal-seat-name,.deal-ranks,.deal-seat-pos')){
        const seat=el.closest('.deal-seat').getBoundingClientRect(),r=document.createRange();r.selectNodeContents(el);
        for(const box of r.getClientRects())if(box.left<seat.left-1||box.right>seat.right+1||box.bottom>seat.bottom+1)bad.push(el.textContent);
       }
       return {bad,west:west.getBoundingClientRect().right,east:east.getBoundingClientRect().left,
        seats:[...viewer.querySelectorAll('.deal-seat')].map(e=>e.dataset.seat).sort(),overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth+2};
      });
      assert.deepEqual(measured.seats,['east','north','south','west'],'four physical seats');
      assert.deepEqual(measured.bad,[],target+' '+viewport.width+'px seat text remains visible');
      assert(measured.west<measured.east,'lateral positions retained');
      assert.equal(measured.overflow,false);
     }
    }
    assert.deepEqual(errors,[]);console.log('PASS BH31 four diagrams on 320/375/412 px');
   }finally{await context.close()}
  }
  // Card-play screens use desktop width only for that mode; all known hands
  // stay legible on a rotated table and only real auction content is displayed.
  for(const [viewport,touch] of [[{width:1920,height:919},false],[{width:320,height:568},true]]){
   const context=await browser.newContext({...(touch?devices['iPhone SE']:{}),viewport,locale:'fr-FR',reducedMotion:'reduce'});
   try{
    const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(base);await page.locator('.training-button[data-training-mode="play"]').click();
    await page.frameLocator('#training-frame').locator('.training-overview').waitFor();
    const frame=page.frames().find(f=>f.url().includes('qp-training-corrige.html'));
    await frame.evaluate(()=>playTopic('all'));await frame.locator('.item').first().waitFor();
    const open=async target=>{
      await frame.evaluate(target=>{cat='play';ptopic='all';sessionIds=[];view='quiz';id=target;chosen=null;playSeen=false;redoAttempt=null;render();trainingScrollTo(0)},target);
      await page.waitForFunction(()=>document.body.classList.contains('qpjb-training-card-in-quiz'));
      await frame.waitForFunction(()=>document.documentElement.classList.contains('qpjb-card-play-active'));
    };
    await open('JC-BH-020-Q03');
    const before=await frame.evaluate(()=>localStorage.getItem('QPJB_TRAINING_QCM_V1'));
    const known=await frame.evaluate(()=>{
      const view=document.querySelector('.deal-viewer');
      return {central:[...view.querySelectorAll('.deal-center .auction-named-call')].map(e=>e.innerText.trim().replace(/\s+/g,' ')),contract:[...document.querySelectorAll('.deal-contract')].map(e=>e.innerText),seat:view.querySelector('.deal-seat').dataset.seat,options:[...document.querySelectorAll('.cq-option')].map(e=>e.innerText.trim())};
    });
    assert.deepEqual(known.central,['Nord 1SA','Sud 3SA']);assert.deepEqual(known.contract,['Contrat : 3SA']);
    assert.equal(known.seat,'east');assert.deepEqual(known.options.map(v=>v.replace(/[\uFE0E\uFE0F]/g,'')),['♦7','♣2','♠R','♥6']);
    if(!touch){
      await page.waitForFunction(()=>document.body.getBoundingClientRect().width>900);
      const bounds=()=>frame.evaluate(()=>{const n=document.querySelector('.footnav').getBoundingClientRect(),c=document.querySelector('.cq-options,.play-free-panel .btn.primary').getBoundingClientRect();return {nav:n.bottom,content:c.bottom,w:document.body.clientWidth}});
      let a=await bounds();assert(a.nav<viewport.height&&a.content<viewport.height&&a.w>900);
      for(const id of ['JC-BH-017-Q03','JC-BH-114-P2-03']){
       await open(id);
       const b=await bounds();assert(b.nav<viewport.height&&b.content<viewport.height,'No scroll to answer or navigate: '+id+' '+JSON.stringify(b));
       assert(Math.abs(a.nav-b.nav)<2,'Stable desktop navigation');
      }
    }
    const audit=await frame.evaluate(()=>{
     const bad=[],list=D.play.filter(x=>x.reviewStatus!=='a_verifier');
     for(const x of list){
      cat='play';ptopic=playTopicId(x);id=x.id;sessionIds=[];view='quiz';chosen=null;playSeen=false;redoAttempt=null;render();
      const bounds=[...document.querySelectorAll('.deal-seat,.deal-played,.deal-center.has-auction')].map(e=>({label:e.className,r:e.getBoundingClientRect()}));
      const shell=document.querySelector('.deal-viewer-shell');if(shell&&shell.scrollWidth>shell.clientWidth+2)bad.push([x.id,'table overflow']);
      if(document.documentElement.scrollWidth>document.documentElement.clientWidth+2)bad.push([x.id,'page overflow']);
      for(const el of document.querySelectorAll('.deal-ranks,.deal-seat-name,.deal-seat-pos,.auction-flow,.auction-table td,.auction-table th')){
       const box=el.closest('.deal-seat,.auction-box,td,th');if(!box||!el.getClientRects().length)continue;const b=box.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(el);
       if([...range.getClientRects()].some(r=>r.left<b.left-1||r.right>b.right+1||r.bottom>b.bottom+1))bad.push([x.id,'text overflow',el.textContent]);
      }
      for(let i=0;i<bounds.length;i++)for(let j=i+1;j<bounds.length;j++){
       const a=bounds[i].r,b=bounds[j].r;if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2)bad.push([x.id,'diagram overlap',bounds[i].label,bounds[j].label]);
      }
     }
     return {count:list.length,bad};
    });
    assert.equal(audit.count,235);assert.deepEqual(audit.bad,[]);
    assert.equal(await frame.evaluate(()=>localStorage.getItem('QPJB_TRAINING_QCM_V1')),before,'Viewing every card exercise is non-destructive');
    assert.deepEqual(errors,[]);console.log('PASS 235 responsive card exercises, '+viewport.width+'px');
   }finally{await context.close()}
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
