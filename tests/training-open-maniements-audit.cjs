'use strict';
// Open-card lessons: independent audit of visible holdings and known auction seats.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const D=JSON.parse(read('entrainement/training-data.js').trim().slice(8,-1));
const app=read('entrainement/training-app.js');
const auctionMap=JSON.parse(app.match(/const DEAL_AUCTIONS=(\{[^\n]*\});/)[1]);
const actual=new Function('esc','visibleAnswer','cardAuction',app.slice(app.indexOf('function seatFromLabel('),app.indexOf('// Present the unmodified source wording'))+
 ';return {buildCardSeats,parseLegacyDeal,parseSvgDeal,resolveLeadSeat,playerSeatFromExercise,parsePlayedCard,renderLegacyDiagram};')(String,()=>null,()=>'');
let free=0,diagrams=0,sourceFallbacks=0,held=0,partial=0,explicitAuctions=0,conflicts=[];
const rawRank=s=>String(s||'').replace(/10/g,'T').replace(/\s/g,'');
for(const x of D.play){
 if(x.exerciseFormat!=='carte_qcm'){
  free++;
  const html=actual.renderLegacyDiagram(x);
  if(!html.includes('deal-viewer')){sourceFallbacks++;continue;}
  diagrams++;
  let d=x.holdings?{seats:actual.buildCardSeats(x),lead:x.lead}:actual.parseLegacyDeal(x);
  if(!Object.keys(d.seats).length)d=actual.parseSvgDeal(x);
  const seen=new Set();
  for(const [seat,h] of Object.entries(d.seats)){
   let count=0;const suits=new Set();
   for(const row of h.rows){
    assert('♠♥♦♣'.includes(row.suit)&&!suits.has(row.suit),x.id+' suit');suits.add(row.suit);
    const ranks=rawRank(row.ranks);assert(/^[ARDVT98765432]*$/.test(ranks),x.id+' ranks: '+ranks);
    count+=ranks.length;
    for(const c of ranks){assert(!seen.has(row.suit+c),x.id+' duplicate '+row.suit+c);seen.add(row.suit+c);}
   }
   assert(count<=13,x.id+' hand '+seat);held++;if(count!==13){partial++;assert(x.topic==='Maniements de couleur'||x.id==='JC-BH-135-J01'||/^JC-BH-114-P2-0[1-4]$/.test(x.id),x.id+' undocumented partial hand');}
  }
 }
 const a=auctionMap[x.id]||{kind:'inline',text:typeof x.auction==='string'?x.auction:''};
 const order=['south','west','north','east'];
 let calls=[];
 if(a.kind==='seats')calls=a.rows.flatMap(row=>row.map((v,seat)=>({v,seat}))).filter(c=>/^[1-7]/.test(c.v)).map(c=>({...c,strain:c.v.match(/[♠♥♦♣]|SA/)?.[0]}));
 else if(a.text)calls=[...a.text.matchAll(/\b(Sud|Ouest|Nord|Est)\s*:?\s*([1-7])\s*(SA|[♠♥♦♣])/gi)].map(m=>({v:m[2]+m[3],seat:order.indexOf(({sud:'south',ouest:'west',nord:'north',est:'east'})[m[1].toLowerCase()]),strain:m[3]}));
 if(calls.length<2||calls.some(c=>!c.strain||c.seat<0))continue;
 explicitAuctions++;
 const last=calls.at(-1),first=calls.find(c=>c.strain===last.strain&&c.seat%2===last.seat%2),leader=order[(first.seat+1)%4];
 const rawLead=x.lead||actual.parseLegacyDeal(x).lead,hasLead=!!actual.parsePlayedCard(String(rawLead||'').split(/[,;]|\bpuis\b/i)[0]);
 if(x.topic==='Entame'){
  assert.equal(leader,actual.playerSeatFromExercise(x,actual.buildCardSeats(x)),x.id+' expected leader');
 }else if(hasLead&&leader!==actual.resolveLeadSeat(x)){
  conflicts.push(x.id);
  assert.equal(x.id,'JC-013','unexplained physical lead conflict');
  assert.equal(first.seat,2);assert.equal(actual.resolveLeadSeat(x),'west');assert.match(a.note,/Incohérence de la source/);assert.match(a.note,/Nord comme déclarant/);
  assert.deepEqual(a.rows,[['','','1♠','Passe'],['2♥','Passe','3♣','Passe'],['4♣','Passe','5♣','Fin']]);
  assert(x.sourceOriginalAnswerText&&x.questionText.includes('7 de Carreau'),x.id+' original source retained');
 }
}
assert.deepEqual(conflicts,['JC-013']);assert.equal(free,104);
console.log('PASS open-card structure and explicit auction audit',JSON.stringify({free,diagrams,sourceFallbacks,held,partial,explicitAuctions,conflicts}));
