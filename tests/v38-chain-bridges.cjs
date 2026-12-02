'use strict';
// Candidate laboratory only. Patches a temporary copy of the exact current V38
// engine. Never relax evaluate(), proof thresholds, calendar or lesson size.
const fs=require('node:fs'),assert=require('node:assert/strict');
const modes=['drury','fortes','multilandy','dame','cles','michaels','all','plan','plan-balanced','balance62','plan-protected','queen','plan-queen','plan-slack','plan-slack-no-balance','same-concept','contrast-local','coverage-local'];
// Editorial hypothesis only: an explicit queen ask with a five-level
// trump rejection available is a direct convention, no harder than the
// existing D3 positive response with a side king. The higher-level
// forced-small-slam case and 5SA king asks retain their difficulty.
// Never change the prerequisite metadata or an answer/hand/auction.
function patchCatalogue(html,mode){
  if(!['queen','plan-queen'].includes(mode))return html;
  const ids=new Set(['SEF-V474-004','SEF-V474-005','SEF-V474-006','SEF-V474-007','SEF-V474-008','SEF-V474-009','SEF-Q400-D-095','SEF-Q400-D-096','SEF-Q685-D-129','SEF-Q685-D-130','SEF-Q685-D-131','SEF-Q685-D-132']);
  const anchor=/<script id="training-data" type="application\/json">([\s\S]*?)<\/script>/;
  const m=html.match(anchor);assert(m,'catalogue anchor');
  const data=JSON.parse(m[1]);let changed=0;
  for(const q of data.exercises){
    if(!ids.has(q.id))continue;
    assert.equal(q.difficulty,4,q.id+' original difficulty');
    assert(q.auction.some(b=>/question (?:à la )?Dame/i.test(b)),q.id+' explicit queen ask');
    const before=JSON.stringify({...q,difficulty:undefined,difficultyReason:undefined});
    q.difficulty=3;
    q.difficultyReason='Question à la Dame explicitement annoncée ; réponse directe au palier disponible, sans calcul de grand chelem. '+q.difficultyReason;
    assert.equal(JSON.stringify({...q,difficulty:undefined,difficultyReason:undefined}),before,q.id+' unexpected catalogue change');
    changed++;
  }
  assert.equal(changed,ids.size,'all comparable simple queen asks');
  return html.replace(m[0],()=>m[0].replace(m[1],()=>JSON.stringify(data)));
}
function patch(src,mode){
  assert(modes.includes(mode),'unknown chain '+mode);
  if(mode==='queen')return src;
  if(mode==='plan-queen')return patch(src,'plan-balanced');
  if(mode==='plan-slack'||mode==='plan-slack-no-balance'){
    // Ablation: reserve no new priority before any native objective, repair,
    // proof, theme maintenance or accelerated lookahead. Use only remaining
    // generic quota capacity. Keep the S62 balance as an independent factor.
    const balanced=mode==='plan-slack';
    const planned=patch(src,balanced?'plan-balanced':'plan');
    const start='        // V38: test one deferred curricular objective inside the native goal budget.';
    const end='        let goalCount=selected.filter(v=>activeGroups.some(g=>g[1].includes(v.exercise.id))).length;';
    const tail="    const order=['discovery','maintenance','weakness','transfer'];";
    const i=planned.indexOf(start),j=planned.indexOf(end,i);
    assert(i>=0&&j>i&&planned.split(tail).length===2,'slack anchors');
    let bridge=planned.slice(i,j);
    const balanceStart=bridge.indexOf('          if(s===61){');
    const balanceEnd=bridge.indexOf('          if(s===62)',balanceStart);
    assert(balanceStart>=0&&balanceEnd>balanceStart,'S62 ablation block');
    const balance=bridge.slice(balanceStart,balanceEnd);
    bridge=bridge.slice(0,balanceStart)+bridge.slice(balanceEnd);
    const budget="            if(selected.length<limit-3&&selected.filter(v=>activeGroups.some(g=>g[1].includes(v.exercise.id))).length<room){";
    const room="            const room=focusWindow?0:(profile==='weak'?3:profile==='middle'?4:5);\n";
    const group="                activeGroups=[['transition',alternatives.map(q=>q.id),'v38_pont_differe'],...activeGroups];\n";
    assert(bridge.split(budget).length===2&&bridge.split(room).length===2&&bridge.split(group).length===2,'slack budget anchors');
    bridge=bridge.replace(budget,"            if(selected.length<limit){").replace(room,'').replace(group,'');
    bridge=bridge.replace("mode:'plan'","mode:"+JSON.stringify(mode));
    const early=balanced?"        if(totalRecent>=20&&rate<=.20&&pace.requested>0){\n          const c=q=>mOf(q).concept;\n"+balance+"        }\n":'';
    const late="    if(program&&selected.length<limit){\n"+bridge+"    }\n";
    return (planned.slice(0,i)+early+planned.slice(j)).replace(tail,late+tail);
  }
  if(mode==='plan-protected'){
    const planned=patch(src,'plan-balanced');
    const start='        // V38: test one deferred curricular objective inside the native goal budget.';
    const end='        let goalCount=selected.filter(v=>activeGroups.some(g=>g[1].includes(v.exercise.id))).length;';
    const recall="        const recallIds=new Set(program.g.filter(g=>g[0]==='rappel').flatMap(g=>g[1]));";
    const i=planned.indexOf(start),j=planned.indexOf(end,i);
    assert(i>=0&&j>i&&planned.split(recall).length===2,'native group anchors');
    let bridge=planned.slice(i,j);
    const balanceStart=bridge.indexOf('          if(s===61){');
    const balanceEnd=bridge.indexOf('          if(s===62)',balanceStart);
    assert(balanceStart>=0&&balanceEnd>balanceStart,'S62 balancing block');
    const balance=bridge.slice(balanceStart,balanceEnd);
    bridge=bridge.slice(0,balanceStart)+bridge.slice(balanceEnd);
    const budget="            if(selected.length<limit-3&&selected.filter(v=>activeGroups.some(g=>g[1].includes(v.exercise.id))).length<room){";
    assert.equal(bridge.split(budget).length,2,'bridge budget');
    bridge=bridge.replace(budget,"            if(selected.length<limit-2&&(goalCount>=goalLimit||!activeGroups.some(g=>pool.some(q=>g[1].includes(q.id)&&!ids.has(q.id)&&!families.has(family(q)))))){");
    bridge=bridge.replace("                activeGroups=[['transition',alternatives.map(q=>q.id),'v38_pont_differe'],...activeGroups];\n","");
    bridge=bridge.replace("            const room=focusWindow?0:(profile==='weak'?3:profile==='middle'?4:5);\n","");
    bridge=bridge.replace("mode:'plan'","mode:'plan-protected'");
    // Preserve S62 curriculum balance before selection. Defer the extra
    // bridge until after native current objectives and native recoveries.
    const before="        if(totalRecent>=20&&rate<=.20&&pace.requested>0){\n          const c=q=>mOf(q).concept;\n"+balance+"        }\n";
    return (planned.slice(0,i)+before+planned.slice(j)).replace(recall,bridge+recall);
  }

  if(mode==='plan-balanced'){
    const planned=patch(src,'plan'),old="          if(s===61){\n            for(const k of ['chelem.cles','chelem.controles']){\n              if(!selected.some(v=>c(v.exercise)===k))groups.push([...lessonGoals].filter(id=>exercises.some(q=>q.id===id&&c(q)===k)));\n            }\n          }";
    assert.equal(planned.split(old).length,2,'S62 goal balance anchor');
    return planned.replace(old,"          if(s===61){\n            // S62 expressly asks for all three dimensions, not five\n            // consecutive strong-opening decisions. Reorder existing groups\n            // inside the native budget, and count previously selected topics.\n            const first=[];\n            for(const k of ['chelem.controles','chelem.cles','fortes.ouverture','fortes.redemande']){\n              if(selected.some(v=>c(v.exercise)===k))continue;\n              const g=activeGroups.find(g=>pool.some(q=>g[1].includes(q.id)&&c(q)===k&&!ids.has(q.id)&&!families.has(family(q))));\n              if(g&&!first.includes(g))first.push(g);\n            }\n            activeGroups=[...first,...activeGroups.filter(g=>!first.includes(g))];\n          }");
  }
  if(mode==='balance62'){
    const anchor='        let goalCount=selected.filter(v=>activeGroups.some(g=>g[1].includes(v.exercise.id))).length;';
    assert.equal(src.split(anchor).length,2,'S62 native goal budget anchor');
    const block="        if(s===61&&totalRecent>=20&&rate<=.20&&pace.requested>0){\n          const c=q=>mOf(q).concept;\n          if(s===61){\n            // S62 expressly asks for all three dimensions, not five\n            // consecutive strong-opening decisions. Reorder existing groups\n            // inside the native budget, and count previously selected topics.\n            const first=[];\n            for(const k of ['chelem.controles','chelem.cles','fortes.ouverture','fortes.redemande']){\n              if(selected.some(v=>c(v.exercise)===k))continue;\n              const g=activeGroups.find(g=>pool.some(q=>g[1].includes(q.id)&&c(q)===k&&!ids.has(q.id)&&!families.has(family(q))));\n              if(g&&!first.includes(g))first.push(g);\n            }\n            activeGroups=[...first,...activeGroups.filter(g=>!first.includes(g))];\n          }\n        }\n";
    return src.replace(anchor,block+anchor);
  }
  if(mode==='plan'){
    const anchor="        let goalCount=selected.filter(v=>activeGroups.some(g=>g[1].includes(v.exercise.id))).length;";
    assert.equal(src.split(anchor).length,2,'native goal budget anchor');
    const fragment="        // V38: test one deferred curricular objective inside the native goal budget.\n        // No post-selection exchange, no additional slot and no eligibility exception.\n        if(totalRecent>=20&&rate<=.20&&pace.requested>0){\n          const c=q=>mOf(q).concept;\n          const seen=keys=>keys.some(id=>previous[id]||selected.some(v=>v.exercise.id===id));\n          const groups=[];\n          const miss=(keys)=>{if(!seen(keys))groups.push(keys);};\n          if(s>=32&&s<=34){\n            miss(['SEF-V484-001','SEF-V484-003','SEF-Q400-B-086','SEF-Q685-B-159','SEF-Q685-B-170','SEF-L01-F-01']);\n            miss(['SEF-V484-002','SEF-V484-004','SEF-Q400-B-087']);\n          }\n          if(s>=35&&s<=37)miss(['V1-M5-004','SEF-V45-008','V2-M6-019','V2-M6-020','SEF-V475-007','SEF-Q685-D-163','SEF-Q685-D-164']);\n          if(s>=42&&s<=44){\n            miss(['SEF-V479-003','SEF-Q400-D-049','SEF-Q685-D-049','SEF-Q685-D-050']);\n            miss(['SEF-V479-007','SEF-L14-001','SEF-Q26-M2-023','SEF-Q685-D-051','SEF-Q685-D-052']);\n          }\n          if(s===45&&(e.seen.get('michaels.intervention')?.size||0)<3)\n            groups.push(['SEF-V45-041','SEF-V45-042','SEF-V45-047','SEF-V45-048','SEF-Q400-D-061','SEF-Q400-D-063','SEF-Q685-D-077','SEF-Q685-D-078','SEF-Q685-D-083','SEF-Q685-D-084','V2-M5-036','SEF-Q685-D-081','SEF-Q685-D-082']);\n          if(s>=46&&s<=50){\n            miss(['V1-M4-003']);miss(['V1-M4-005']);miss(['V1-M4-004']);\n          }\n          if(s>=54&&s<=59){\n            if(new Set((e.proofs.get('chelem.blackwood.dame_rois')||[]).map(p=>p.session)).size<2&&s-(e.lastConcept['chelem.blackwood.dame_rois']??s)>=3)groups.push(['V1-M6-006']);\n            miss(['SEF-V474-004','SEF-Q400-D-095','SEF-Q685-D-129','SEF-Q685-D-131']);\n            miss(['SEF-V474-005','SEF-Q400-D-096','SEF-Q685-D-130','SEF-Q685-D-132']);\n          }\n          if(s===61){\n            for(const k of ['chelem.cles','chelem.controles']){\n              if(!selected.some(v=>c(v.exercise)===k))groups.push([...lessonGoals].filter(id=>exercises.some(q=>q.id===id&&c(q)===k)));\n            }\n          }\n          if(s===62){miss(['SEF-V473-009']);miss(['SEF-V473-010']);}\n          for(const keys of groups){\n            const available=exercises.filter(q=>keys.includes(q.id)&&!ids.has(q.id)&&!families.has(family(q))&&!calendarEarly.has(q.id)&&evaluate(q,state,e).eligible);\n            const ready=available.filter(q=>!previous[q.id]&&novelFamily(q));\n            const spaced=available.filter(q=>q.id==='V1-M6-006'&&oldFamily(q)>=3);\n            const alternatives=ready.length?ready:spaced;\n            if(!alternatives.length)continue;\n            // Expand the planned pool only with the explicit, normally eligible\n            // bridge for this window; remove the expansion after choose.\n            const originalPool=pool;\n            pool=[...new Map([...pool,...alternatives].map(q=>[q.id,q])).values()];\n            const room=focusWindow?0:(profile==='weak'?3:profile==='middle'?4:5);\n            if(selected.length<limit-3&&selected.filter(v=>activeGroups.some(g=>g[1].includes(v.exercise.id))).length<room){\n              if(choose(alternatives,null,null,true)){\n                activeGroups=[['transition',alternatives.map(q=>q.id),'v38_pont_differe'],...activeGroups];\n                reportDecision({session:s+1,v38Slot:'chain',covered:true,v38ChainBridge:true,mode:'plan',id:selected.at(-1).exercise.id});\n                pool=originalPool;break;\n              }\n            }\n            pool=originalPool;\n          }\n        }\n";
    return src.replace(anchor,fragment+anchor);
  }
  const anchor='    // V38 release: the individually reviewed S61 misplaced reminder.';
  assert.equal(src.split(anchor).length,2,'unique insertion anchor');
  const fragment=String.raw`
    // Experimental V38 bridge laboratory: at most one exchange in a lesson.
    // The target must be truly eligible and the displaced decision secure.
    if(program&&final.length===limit&&totalRecent>=20&&rate<=.20&&pace.requested>0){
      const mode=MODE_TOKEN,c=q=>mOf(q).concept,has=p=>final.some(v=>p(v.exercise));
      const enabled=k=>mode==='all'||mode==='same-concept'||mode==='contrast-local'||mode==='coverage-local'||mode===k;
      const prior=p=>exercises.some(q=>p(q)&&e.seen.get(c(q))?.has(q.id));
      const proofCount=k=>new Set((e.proofs.get(k)||[]).map(p=>p.session)).size;
      const is=(k,re)=>q=>c(q)===k&&re.test(bid(q));
      const druryLow=is('drury.suite',/^2[♥♠]$/),druryFour=is('drury.suite',/^3[♥♠]$/);
      const strongReg=is('fortes.redemande',/^2SA$/),strongSuit=is('fortes.redemande',/^[23][♣♦♥♠]$/);
      const relay=is('multilandy.reponse',/^2♦$/);
      const passCorrect=q=>c(q)==='multilandy.reponse'&&['SEF-L14-001','SEF-Q685-D-051','SEF-Q685-D-052','SEF-Q26-M2-023','SEF-V479-007'].includes(q.id);
      const queenBase=q=>q.id==='V1-M6-006',queenNo=q=>['SEF-V474-004','SEF-Q400-D-095','SEF-Q685-D-129','SEF-Q685-D-131'].includes(q.id);
      const queenYes=q=>['SEF-V474-005','SEF-Q400-D-096','SEF-Q685-D-130','SEF-Q685-D-132'].includes(q.id);
      const mInter=q=>c(q)==='michaels.intervention'&&q.difficulty<=3,mDef=q=>c(q)==='michaels.defense'&&q.difficulty<=3;
      const mCue1=q=>q.id==='SEF-V473-009',mCue2=q=>q.id==='SEF-V473-010';
      const rules=[];
      const missing=(p,extra=[])=>{if(!prior(p)&&!has(p))rules.push({p,extra});};
      // S32 introduces the response. The continuation cannot use that
      // exposure until a subsequent completed lesson.
      if(enabled('drury')&&s>=32&&s<=34){
        missing(druryLow,['SEF-L01-F-01']);
        missing(druryFour,['SEF-V484-002','SEF-V484-004']);
      }
      // V1-M5-004 is the single audited D3 positive suit example, with
      // its own prior-redemand requirement. It is not a D4 shortcut.
      if(enabled('fortes')&&s>=35&&s<=38){
        missing(strongSuit,['V1-M5-004']);
        if(proofCount('fortes.redemande')<2&&!has(strongReg))rules.push({p:strongReg,extra:['SEF-Q685-D-162','SEF-Q685-D-029']});
      }
      if(enabled('multilandy')&&s>=42&&s<=44){missing(relay);missing(passCorrect);}
      if(enabled('michaels')){
        if(s===45&&(e.seen.get('michaels.intervention')?.size||0)<3&&!has(mInter))
          rules.push({p:mInter,extra:['V2-M5-036','SEF-Q685-D-081','SEF-Q685-D-082']});
        if(s>=46&&s<=50&&proofCount('michaels.defense')<3&&!has(mDef))
          rules.push({p:mDef});
        if(s===62){missing(mCue1);missing(mCue2);}
      }
      if(enabled('dame')&&s>=54&&s<=59){
        // The catalogue has only one lower-level family for this concept.
        // Independent spaced retrieval of that card is legitimate; same-day
        // proof or an early repeat is not. Do not waive native eligibility.
        if(proofCount('chelem.blackwood.dame_rois')<2&&e.seen.get('chelem.blackwood.dame_rois')?.has('V1-M6-006')&&s-(e.lastConcept['chelem.blackwood.dame_rois']??s)>=3&&!has(queenBase))
          rules.push({p:queenBase,repeat:true});
        missing(queenNo);missing(queenYes);
      }
      if(enabled('cles')&&s===61){
        for(const k of ['chelem.cles','chelem.controles'])if(!has(q=>c(q)===k))
          rules.push({p:q=>c(q)===k&&lessonGoals.has(q.id)});
      }
      const local=mode==='same-concept'||mode==='contrast-local'||mode==='coverage-local';
      let swapped=false;
      for(const rule of rules){
        const source=[...new Map([...pool,...exercises.filter(q=>(rule.extra||[]).includes(q.id))].map(q=>[q.id,q])).values()];
        const alternatives=source.filter(q=>rule.p(q)&&!calendarEarly.has(q.id)&&evaluate(q,state,e,options).eligible&&
          (rule.repeat?oldFamily(q)>=3:fresh(q)&&novelFamily(q))&&!final.some(v=>v.exercise.id===q.id||family(v.exercise)===family(q)));
        const diagnostic=local?{session:s+1,v38Slot:'chain-diagnostic',mode,matched:0,inPool:0,calendar:0,eligible:0,freshDistinct:alternatives.length,donors:{},concepts:[]}:null;
        if(diagnostic){
          const matched=exercises.filter(rule.p);
          diagnostic.matched=matched.length;
          diagnostic.concepts=[...new Set(matched.map(c))];
          diagnostic.inPool=source.filter(rule.p).length;
          diagnostic.calendar=source.filter(q=>rule.p(q)&&!calendarEarly.has(q.id)).length;
          diagnostic.eligible=source.filter(q=>rule.p(q)&&!calendarEarly.has(q.id)&&evaluate(q,state,e,options).eligible).length;
          // Distinguish an absent pool candidate from an actually unavailable
          // exercise. This is diagnostic only: never bypass the native gate.
          if(mode==='coverage-local'){
            diagnostic.catalogueEligible=0;
            diagnostic.catalogueEligibleOutsideSource=0;
            diagnostic.catalogueReasons={};
            diagnostic.catalogueIds=[];
            for(const q of matched){
              const gate=evaluate(q,state,e,options);
              if(gate.eligible&&!calendarEarly.has(q.id)){
                diagnostic.catalogueEligible++;
                const inSource=source.some(v=>v.id===q.id);
                if(!inSource)diagnostic.catalogueEligibleOutsideSource++;
                diagnostic.catalogueIds.push({id:q.id,difficulty:q.difficulty,inSource,fresh:fresh(q),novel:novelFamily(q)});
              }else{
                const reasons=gate.eligible?['calendarEarly']:gate.reasons||['unknown'];
                for(const why of reasons)diagnostic.catalogueReasons[why]=(diagnostic.catalogueReasons[why]||0)+1;
              }
            }
          }
        }
        const blocked=why=>{if(diagnostic)diagnostic.donors[why]=(diagnostic.donors[why]||0)+1;return false;};
        alternatives.sort((a,b)=>a.difficulty-b.difficulty||score(b,classify(b))-score(a,classify(a))||a.id.localeCompare(b.id));
        for(const q of alternatives){
          const indices=final.map((v,i)=>({v,i})).filter(({v})=>{
            const old=v.exercise,k=c(old),h=e.localHistory.get(k)||[],clean=h.slice(h.findLastIndex(x=>x.weak)+1).filter(x=>!x.weak&&!x.skipped);
            if(local&&k!==c(q)){
              if(mode!=='coverage-local')return blocked('different-concept');
              // A new concept may replace only a surplus instance of an
              // already represented concept. No concept coverage is lost.
              if(!final.some(x=>x!==v&&c(x.exercise)===k))return blocked('unique-concept');
              if(old.theme!==q.theme)return blocked('different-theme');
            }
            if(weak(old)||bad(old)||due(old)||e.localFragility.has(k)||v38ReservedIds.has(old.id)||v.reason==='rappel_erreur_aide'||calendarEarly.has(old.id))return blocked('protected-recovery');
            if(openingPass(old)!==openingPass(q))return blocked('opening-pass');
            if(local){
              const key=decision(old),last=key&&lastDecision.get(key);
              const repeated=key&&final.some(x=>x!==v&&decision(x.exercise)===key);
              if(!repeated&&!(last&&!last.weak&&s-last.session<=3))return blocked('nonredundant-decision');
              const groups=program.g.filter(g=>['objectif','transition','réinvestissement','transfert'].includes(g[0])&&!/^report_S/.test(g[2])&&g[1].includes(old.id));
              if(groups.some(g=>!g[1].includes(q.id)&&!final.some(x=>x!==v&&g[1].includes(x.exercise.id))))return blocked('unique-current-group');
              if(mode==='contrast-local'||mode==='coverage-local'){
                // Same concept AND same difficulty. Replace only a redundant
                // decision or a recent autonomous exact success. No changes
                // to eligibility, review, recovery or mastery proofs.
                const exact=latestExact.get(old.id);
                if(old.difficulty!==q.difficulty)return blocked('difficulty-change');
                if(!repeated&&!(exact&&!exact.weak&&s-exact.session<=3))return blocked('no-recent-exact-success');
              }
            }else if(lessonGoals.has(old.id))return blocked('current-goal');
            if(mode!=='contrast-local'&&mode!=='coverage-local'&&(oldConcept(old)>5||new Set(clean.map(x=>x.session)).size<2||new Set(clean.map(x=>x.family)).size<3))return blocked('donor-proof');
            if(rules.some(r=>r.p(old)))return blocked('other-target');
            if(diagnostic)diagnostic.donors.usable=(diagnostic.donors.usable||0)+1;
            return true;
          });
          for(const {v,i} of indices){
            const trial=final.map((x,j)=>j===i?{...x,exercise:q,kind:e.seen.has(c(q))?'revision':'nouveau',reason:e.seen.has(c(q))?'rappel_nouvelle_situation':'nouveau_qcm'}:x);
            const ordered=logicalOrder(trial,state).map(x=>x.exercise);
            if(new Set(ordered.map(x=>x.id)).size!==limit||new Set(ordered.map(family)).size!==limit||!passOrderOK(ordered,s)||!learningOrderOK(ordered,state)){blocked('ordering');continue;}
            final=trial;swapped=true;reportDecision({session:s+1,v38Slot:'chain',covered:true,v38ChainBridge:true,mode,oldId:v.exercise.id,id:q.id});break;
          }
          if(swapped)break;
        }
        if(diagnostic)reportDecision({...diagnostic,covered:swapped});
        if(swapped)break;
      }
    }
`.replace('MODE_TOKEN',JSON.stringify(mode));
  return src.replace(anchor,fragment+anchor);
}
function report(a,b,mode){
  assert.equal(a.profile,b.profile,'paired profile');
  assert.equal(a.seed,b.seed,'paired seed');
  assert.equal(a.errorModel||'positional',b.errorModel||'positional','paired error model');
  const courses=r=>r.timeline.filter(t=>!t.review);
  const window=(r,from,to,p)=>courses(r).filter(t=>t.n>=from&&t.n<=to).some(t=>t.questions.some(p));
  const ans=(k,re)=>q=>q.concept===k&&re.test(q.answer),key=(...ids)=>q=>ids.includes(q.id);
  const metrics=r=>({
    druryTrois:window(r,32,35,ans('drury.suite',/^2[♥♠]$/)),
    druryQuatre:window(r,32,35,ans('drury.suite',/^3[♥♠]$/)),
    fortesReg:window(r,35,39,ans('fortes.redemande',/^2SA$/)),
    fortesCouleur:window(r,35,39,ans('fortes.redemande',/^[23][♣♦♥♠]$/)),
    landyRelais:window(r,42,45,ans('multilandy.reponse',/^2♦$/)),
    landyPasseCorrige:window(r,42,45,key('SEF-L14-001','SEF-Q685-D-051','SEF-Q685-D-052','SEF-Q26-M2-023','SEF-V479-007')),
    dameAbsente:window(r,53,60,key('SEF-V474-004','SEF-Q400-D-095','SEF-Q685-D-129','SEF-Q685-D-131')),
    dameSansRoi:window(r,53,60,key('SEF-V474-005','SEF-Q400-D-096','SEF-Q685-D-130','SEF-Q685-D-132')),
    controles62:window(r,62,62,ans('chelem.controles',/^4[♣♦♥♠]$/)),
    cles62:window(r,62,62,ans('chelem.cles',/^5[♣♦♥♠]$/)),
    michaelsPasse:window(r,47,51,key('V1-M4-004')),
    michaelsContre:window(r,47,51,key('V1-M4-005')),
    michaelsSA:window(r,47,51,key('V1-M4-003')),
    michaelsCue1:window(r,63,63,key('SEF-V473-009')),
    michaelsCue2:window(r,63,63,key('SEF-V473-010'))
  });
  const old=metrics(a),next=metrics(b);
  const lostConcepts=a.presented.filter(x=>!b.presented.includes(x));
  const lostContrasts=Object.keys(old).filter(k=>old[k]&&!next[k]);
  const gainedContrasts=Object.keys(next).filter(k=>!old[k]&&next[k]);
  const identical=JSON.stringify(a.events)===JSON.stringify(b.events);
  const swaps=b.observations.filter(x=>x.v38ChainBridge);
  const perLesson=new Map();
  for(const s of swaps){
    perLesson.set(s.session,(perLesson.get(s.session)||0)+1);
    assert(perLesson.get(s.session)<=1,'more than one bridge per lesson');
  }
  for(const t of b.timeline.filter(t=>t.review)){
    const prior=new Set(courses(b).filter(k=>k.n>t.after-5&&k.n<=t.after).flatMap(k=>k.questions.map(q=>q.concept)));
    assert(t.questions.every(q=>prior.has(q.concept)),'novel concept in review');
  }
  const accepted=!lostConcepts.length&&!lostContrasts.length&&!b.missingObjectiveConcepts.length&&
    b.transfer>=a.transfer&&b.unresolved<=a.unresolved&&
    (a.profile==='fragile'?identical:gainedContrasts.length>0);

  // Diagnostic only: replay the same course-only debt definition used by both
  // recipes. Distinguish new failed IDs from unrepaired shared errors.
  // Differences describe trajectories, not causal effects of one bridge.
  function debt(r){
    const history=new Map(),unresolved=new Map();
    for(const t of courses(r))for(const q of t.questions){
      const h=history.get(q.id)||[];
      h.push({lesson:t.n,result:q.result,assisted:q.assisted});
      history.set(q.id,h);
      if(q.result==='wrong')unresolved.set(q.id,{id:q.id,concept:q.concept,lesson:t.n});
      else if(q.result==='correct'&&!q.assisted)unresolved.delete(q.id);
    }
    assert.equal(unresolved.size,r.unresolved,'diagnostic reconstructs native debt');
    return {history,unresolved};
  }
  const ad=debt(a),bd=debt(b);
  function difference(x,y){
    return [...x.unresolved.values()].filter(q=>!y.unresolved.has(q.id)).map(q=>{
      const other=y.history.get(q.id)||[];
      const sameFailure=other.some(v=>v.result==='wrong');
      return {...q,otherAttempts:other,category:!other.length?'not-presented':sameFailure?'repaired-in-other':'no-error-in-other'};
    });
  }
  const divergentCourses=[];
  for(const [i,t] of courses(a).entries()){
    const u=courses(b)[i];if(!u)continue;
    const added=u.questions.filter(q=>!t.questions.some(v=>v.id===q.id));
    const removed=t.questions.filter(q=>!u.questions.some(v=>v.id===q.id));
    if(added.length||removed.length)divergentCourses.push({lesson:t.n,added:added.map(q=>q.id),removed:removed.map(q=>q.id),bridge:swaps.filter(v=>v.session===t.n).map(v=>v.id)});
  }
  const diagnosis={candidateOnlyDebt:difference(bd,ad),baselineOnlyDebt:difference(ad,bd),divergentCourses};
  return {mode,profile:a.profile,seed:a.seed,accepted,identical,swaps,diagnosis,
    baseline:{transfer:a.transfer,unresolved:a.unresolved,contrasts:old},
    candidate:{transfer:b.transfer,unresolved:b.unresolved,contrasts:next},
    lostConcepts,lostContrasts,gainedContrasts,missingObjectives:b.missingObjectiveConcepts};
}
if(require.main===module){
  const [command,...args]=process.argv.slice(2);
  if(command==='patch'){
    const [mode,file='quizz-parcours.js']=args;
    fs.writeFileSync(file,patch(fs.readFileSync(file,'utf8'),mode));
    if(['queen','plan-queen'].includes(mode))fs.writeFileSync('quizz.html',patchCatalogue(fs.readFileSync('quizz.html','utf8'),mode));
  }else if(command==='report'){
    const [mode,base,candidate]=args;
    const a=JSON.parse(fs.readFileSync(base,'utf8')),b=JSON.parse(fs.readFileSync(candidate,'utf8'));
    const result=report(a,b,mode);console.log(JSON.stringify(result,null,2));
    if(!result.accepted)process.exitCode=1;
  }else throw Error('usage: patch MODE [file] | report MODE baseline.json candidate.json');
}
module.exports={patch,patchCatalogue,report,modes};
