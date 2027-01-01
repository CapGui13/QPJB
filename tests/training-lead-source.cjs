'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),data=JSON.parse(fs.readFileSync(path.join(root,'entrainement/training-data.js'),'utf8').trim().slice(8,-1)),app=fs.readFileSync(path.join(root,'entrainement/training-app.js'),'utf8'),auctions=JSON.parse(app.match(/const DEAL_AUCTIONS=(\{[^\n]+\});/)[1]);
// Hand, entame, opening seat, sequence from the four source subject/solution PDFs
// (Bridge Hebdo 20,21,23,34, page 1 each; SHA256 in audit).
const issues={
 '020':{seat:'east',hands:['RD6/V9862/7543/2','RDV/D984/752/V109','RDV7/D1086/75/942','V10975/AR3/85/742','V8652/R10753/82/6','752/AD43/6/D9874'],keys:['♥6','♥4','♠R','♠V','♥5','♣7']},
 '021':{seat:'west',hands:['7/953/DV854/10972','DV4/RD102/6/R10532','D7/R953/V862/A42','V4/A982/D10985/63','A62/V943/D1052/D10','RV85/1063/RV9/742'],keys:['♠7','♥R','♦6','♦10','♠2','♣2']},
 '023':{seat:'east',hands:['AR75/95/D8542/107','854/V1072/6/D10532','752/R105/V962/RV3','4/R9862/V8652/63','RV2/873/D7/A6542','1098/D103/A543/754'],keys:['♠A','♦6','♠2','♦2','♥3','♦A']},
 '034':{seat:'west',hands:['72/DV83/854/RV72','84/RDV73/R6/10532','95/DV973/862/A74','RD109/A982/985/63','R962/V943/V1082/4','DV965/1063/9/D942'],keys:['♥3','♥R','♥D','♠R','♦V','♣2']}
};
// Chronological non-pass calls with explicit seats, copied from the subjects.
const seq={
'021-Q01':'N1♣ S1♥ N2♥ S4♥','021-Q02':'S1♠ N3♠ S4♠','021-Q03':'S1♠ N2♠ S4♠','021-Q04':'S1♥ N2♣ S2♥ N4♥','021-Q05':'N1♣ S1♦ N1♥ S1♠ N2♠ S4♠','021-Q06':'E1♥ S2♣ O2♥ N4♣ E4♥ S5♣',
'023-Q01':'S1♣ N1♥ S2♥ N4♥','023-Q02':'N1♠ S3♠ N4♠','023-Q03':'N1♠ S2♠','023-Q04':'N1♠ S2♠ N4♠','023-Q05':'N1♥ S2♥ N4♥','023-Q06':'S1♣ N1♥ S3♥ N6♥',
'034-Q05':'S1SA N2♣ S2♥ N3SA','034-Q06':'S1SA N2♥ S2♠ N3SA'};
let n=0,table=0;for(const [issue,refs] of Object.entries(issues))for(let i=0;i<6;i++){
 const key=issue+'-Q0'+(i+1),id='JC-BH-'+key,x=data.play.find(q=>q.id===id),a=auctions[id];assert.equal(x.south.join('/'),refs.hands[i],id);assert.equal(x.options[x.answerIndex],refs.keys[i],id);
 assert.equal(x.southLabel,'Votre main · '+(refs.seat==='east'?'Est':'Ouest'),id);
 const cards=new Set(x.south.flatMap((h,s)=>(h.match(/10|[ARDV2-9]/g)||[]).map(r=>'♠♥♦♣'[s]+r)));assert.equal(cards.size,13,id);assert(x.options.every(c=>cards.has(c)),id+' illegal choice');
 if(seq[key]){assert.equal(a.kind,'seats',id);const calls=a.rows.flatMap(row=>row.map((v,j)=>({v,seat:'SONE'[j]}))).filter(({v})=>v&&v!=='Passe'&&v!=='Fin');assert.equal(calls.map(c=>c.seat+c.v).join(' '),seq[key],id);let last=calls.at(-1),den=last.v.slice(1),camp='SN'.includes(last.seat)?'SN':'OE',declarer=calls.find(c=>camp.includes(c.seat)&&c.v.slice(1)===den).seat;assert.equal('SONE'[('SONE'.indexOf(declarer)+1)%4],refs.seat==='east'?'E':'O',id+' legal first leader');assert.equal(last.v,x.contract,id+' contract');table++;}
 else {assert.equal(a.kind,'inline');assert(a.text.includes('1SA')&&a.text.includes('3SA'));}
 n++;
}
assert.equal(n,24);assert.equal(table,14);assert(data.play.find(x=>x.id==='JC-BH-020-Q05').playPretryHints['1'].includes('également cinquième'));assert(data.play.find(x=>x.id==='JC-BH-023-Q04').playPretryHints['3'].includes('deux couleurs rouges sont cinquièmes'));
console.log('PASS 24 entames source: 24 mains/keys/sièges, 96 cartes proposées détenues, 14 séquences à sièges et déclarant/entame légaux');
