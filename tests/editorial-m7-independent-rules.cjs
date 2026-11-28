'use strict';
// M7 supplementary independent, deliberately narrow rule checks.
// This does not substitute for a human SEF review of all 3000 cases.
function audit(exercises,ed){
 const fail=(v,m)=>{if(!v)throw Error(m)};
 const ranks={A:4,R:3,D:2,V:1,'10':0,'9':0,'8':0,'7':0,'6':0,'5':0,'4':0,'3':0,'2':0};
 const idx={'♠':0,'♥':1,'♦':2,'♣':3};
 const rules={},ids=new Set(),review=new Set(),pointChecks=[],regularChecks=[];
 const stats={total:exercises.length,valid:0,masked:0,shortened:0,full:0,blackwood:0,blackwoodHidden:0};
 const check=(name,q,ok)=>{
  const r=rules[name]??={checked:0,flags:[]};r.checked++;review.add(q.id);if(!ok)r.flags.push(q.id);
 };
 const regular=shape=>['2,3,3,5','2,3,4,4','3,3,3,4'].includes([...shape].sort((a,b)=>a-b).join(','));
 for(const q of exercises){
  fail(!ids.has(q.id),'duplicate '+q.id);ids.add(q.id);
  fail(q.hand.length===4&&q.hand.flat().length===13&&q.hand.every(s=>new Set(s).size===s.length&&s.every(c=>Object.hasOwn(ranks,c))),'cards '+q.id);
  fail(q.hand.flat().reduce((n,c)=>n+ranks[c],0)===q.h,'H '+q.id);
  fail(JSON.stringify(q.hand.map(s=>s.length))===JSON.stringify(q.shape),'shape '+q.id);
  fail(q.choices.includes(q.answer)&&new Set(q.choices).size===q.choices.length&&q.explain.trim(),'answer/explanation '+q.id);stats.valid++;
  const display=ed.displayContext(q);
  if(!display)stats.masked++;else if(display===q.context.trim())stats.full++;else stats.shortened++;
  if(/blackwood|rkcb|30[–-]41|41[–-]30/i.test(q.context)){stats.blackwood++;if(!display)stats.blackwoodHidden++;}
  const lead=q.explain.match(/^(?:Avec\s+|Main (?:régulière|irrégulière) de\s+)?(\d{1,2})\s*H\b(?!\s*(?:[–-]|à))/i);
  if(lead){pointChecks.push(q.id);fail(+lead[1]===q.h,'initial explicit H '+q.id);}
  if(/^(?:Avec\s+)?(?:(\d{1,2})\s*H(?:\s*(?:et|dans)\s*(?:une\s*)?)?|(?:Une |Main )?)(?:main\s+)?réguli[eè]r(?:e|s)\b/i.test(q.explain)){regularChecks.push(q.id);fail(regular(q.shape),'explicit regular shape '+q.id);}
  const ac=q.auction.filter(x=>!/:\s*Passe\b/i.test(x));
  const bids=ac.map(x=>x.match(/:\s*([1-7](?:SA|[♣♦♥♠])|Contre|Surcontre)/i)?.[1]);
  const [s,h,k,t]=q.shape,reg=regular(q.shape),hl=q.h+q.shape.reduce((n,x)=>n+Math.max(0,x-4),0);
  // Opening rule follows the simple H ranges explicitly taught in S1 V5.
  // Exclude close 5-card-major/SA choices and irregular two-suit exceptions.
  if(q.theme==='ouv'&&!q.auction.length&&q.difficulty<=2){
   let want;
   if(reg&&Math.max(s,h)<5&&q.h>=15&&q.h<=17)want='1SA';
   else if(reg&&Math.max(s,h)<5&&q.h>=20&&q.h<=21)want='2SA';
   else if(q.h>=12&&q.h<=19&&!(reg&&q.h>=15&&q.h<=17)){
    if(Math.max(s,h)>=5&&Math.max(k,t)<5)want=s>=h?'1♠':'1♥';
    if(Math.max(s,h)<5)want=k>t||k===4&&t===4?'1♦':'1♣';
   }else if(hl<12&&Math.max(...q.shape)<=5)want='Passe';
   if(want&&q.choices.includes(want))check('ouverture_simple_V5',q,q.answer===want);
  }
  if(ac.length===1&&/^Partenaire : 1[♣♦]/.test(ac[0])&&q.theme==='mineur'&&!q.auction.some(x=>/^Vous : Passe/.test(x))&&q.h>=6&&q.h<=10&&Math.max(s,h)===4&&Math.max(k,t)<=4){
   const want=h===4?'1♥':'1♠';if(q.choices.includes(want))check('priorite_majeure',q,q.answer===want);
  }
  if(ac.length===1&&/^Partenaire : 1[♥♠]/.test(ac[0])&&q.theme==='majeur'&&!q.auction.some(x=>/^Vous : Passe/.test(x))&&q.h>=6&&q.h<=9&&reg&&q.shape[idx[bids[0][1]]]===3&&hl+q.shape.filter(x=>x===2).length<=10&&q.choices.includes('2'+bids[0][1]))check('soutien_simple_3',q,q.answer==='2'+bids[0][1]);
  if(ac.length===2&&/^Vous : 1[♣♦]/.test(ac[0])&&/^Partenaire : 1♥/.test(ac[1])&&q.answer==='2SA')check('2SA_saut_sans_4P',q,s<4);
  if(ac.length===3&&/^Partenaire : 1♣/.test(ac[0])&&/^Vous : 1♦/.test(ac[1])&&/^Partenaire : 1♥/.test(ac[2])&&q.answer==='1♠')check('4e_couleur_1P',q,hl>=8&&s>=4);
  if(q.theme==='intervenir'&&ac.length===1&&/^Adversaire : 1[♣♦♥♠]/.test(ac[0])&&/^1[♣♦♥♠]$/.test(q.answer)&&q.answer!==bids[0])check('intervention_naturelle_1',q,hl>=8&&q.shape[idx[q.answer[1]]] >=5);
  if(q.theme==='apres_inter'&&ac.length===2&&/^Partenaire : 1[♣♦]/.test(ac[0])&&/^Adversaire : 1[♥♠]/.test(ac[1])&&q.answer==='1SA')check('1SA_apres_intervention',q,hl>=8&&hl<=10);
  if(q.theme==='drury'&&q.answer==='2♣'&&q.auction.some(x=>/^Vous : Passe/.test(x))&&ac.length===1&&/^Partenaire : 1[♥♠]/.test(ac[0])){
   const n=q.shape[idx[bids[0][1]]],hld=hl+q.shape.reduce((v,k)=>v+(k===0?3:k===1?2:k===2?1:0),0)+2*Math.max(0,n-3);
   check('Drury_3atouts_11HLD',q,n>=3&&hld>=11);
  }
  if(ac.length===1&&/^Partenaire : [12]SA/.test(ac[0])&&q.theme==='sa'&&/^[23][♦♥]$/.test(q.answer)&&/texas/i.test(q.explain)&&!/(trèfle|carreau).{0,15}texas|texas.{0,15}(trèfle|carreau)/i.test(q.explain))check('texas_majeur_longueur',q,q.shape[q.answer[1]==='♦'?1:0]>=5);
  if(ac.length===2&&/^Vous : [12]SA/.test(ac[0])&&/^Partenaire : [23][♦♥].*texas/i.test(ac[1])&&q.theme==='sa'&&/rectification/i.test(q.explain)&&!/(maximum|super|fitté|fit|saut)/i.test(q.explain)){
   const want=bids[1][0]+(bids[1][1]==='♦'?'♥':'♠');if(q.choices.includes(want))check('rectification_texas_simple',q,q.answer===want);
  }
 }
 fail(stats.total===3000&&stats.valid===3000&&stats.blackwoodHidden===0,'global coverage/Blackwood');
 fail(Object.values(rules).every(x=>x.checked>0&&x.flags.length===0),'rule flags '+JSON.stringify(rules));
 return {...stats,explicitH:pointChecks.length,explicitRegular:regularChecks.length,distinctRuleIds:review.size,ruleChecks:Object.values(rules).reduce((n,x)=>n+x.checked,0),rules};
}
module.exports=audit;
if(require.main===module){
 const fs=require('node:fs'),path=require('node:path');
 const html=fs.readFileSync(path.resolve(__dirname,'../quizz.html'),'utf8');
 const data=JSON.parse(html.match(/<script id="training-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
 console.log(JSON.stringify(audit(data.exercises,require('../quizz-editorial-s1.js')),null,2));
}
