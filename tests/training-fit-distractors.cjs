'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),load=dir=>new Function(fs.readFileSync(path.join(dir,'entrainement/training-bidding-presentation.js'),'utf8')+'\nreturn QPJB_BIDDING_PRESENTATION;')();
const p=load(root);
const revised={
 'EN-redemande-004':['3♠','4♠'],
 'EN-redemande-011':['3♣','3♠'],
 'EN-BH-085-01':['3♠'],
 'EN-BH-090-01':['3♣','3♦'],
 'EN-BH-090-05':['4♣','4♦'],
 'EN-BH-094-03':['4♦'],
 'EN-BH-027-05':['4♣']
};
const expected={
 'EN-redemande-004':'Passe','EN-redemande-011':'3♥','EN-BH-085-01':'Passe','EN-BH-090-01':'Passe','EN-BH-090-05':'Passe','EN-BH-094-03':'4♠','EN-BH-027-05':'Passe'
};
const D=new Function(fs.readFileSync(path.join(root,'entrainement/training-data.js'),'utf8')+'\nreturn D;')();
assert.equal(Object.keys(p).length,730);assert.equal(D.bidding.length,638);
for(const [id,bids] of Object.entries(revised)){
 const x=D.bidding.find(v=>v.id===id),v=p[id];assert.deepEqual(v.acceptedBids,[expected[id]]);
 assert(!v.analysis&&!v.choices,'no grading or analysis rewrite '+id);
 for(const bid of bids){assert(x.choices.includes(bid));assert(!v.acceptedBids.includes(bid));assert(v.distractorNotes[bid].length>20);assert(!/ferait perdre le fit|ne constitue pas une couleur à annoncer|dépasse inutilement le niveau du contrat adapté/.test(v.distractorNotes[bid]));}
}
assert.match(p['EN-BH-094-03'].distractorNotes['4♦'],/splinter.*courte à Carreau.*As-Dame-5/);
assert.match(p['EN-BH-090-05'].distractorNotes['4♦'],/contrôle.*ouverture minimale/);
assert.deepEqual(p['EN-2sa-001'].acceptedBids,['4♠']);assert.match(p['EN-2sa-001'].analysis,/garantit au moins trois Piques/);
assert.deepEqual(p['EN-redemande-021'].acceptedBids,['3♠']);assert.match(p['EN-redemande-021'].analysis,/18 HLD/);
const cards=t=>t.replace(/10/g,'X').replace(/[^ARDV2-9X]/g,'');
const actualPartnerExamples=['EN-intervention-009','EN-BH-087-01','EN-BH-092-06','EN-BH-119-04','EN-BH-084-04'];
for(const id of actualPartnerExamples){
 const x=D.bidding.find(v=>v.id===id),text=p[id].analysis||x.explanation;
 const m=text.match(/♠\s*\/?\s*([ARDV0-9X\s-]+?)\s*[,;]?\s*♥\s*\/?\s*([ARDV0-9X\s-]+?)\s*[,;]?\s*♦\s*\/?\s*([ARDV0-9X\s-]+?)\s*[,;]?\s*♣\s*\/?\s*([ARDV0-9X\s-]+)/u);
 assert(m,id+' partner example');const sample=m.slice(1).map(cards),own=x.hand.map(cards);
 assert.equal(sample.join('').length,13,id);for(let suit=0;suit<4;suit++){assert.equal(new Set(sample[suit]).size,sample[suit].length,id);assert(![...sample[suit]].some(r=>own[suit].includes(r)),id+' duplicated card');}
}
for(const id of ['EN-intervention-010','EN-redemande-012','EN-BH-117-01'])assert(p[id].analysis&&!/♠.*♥.*♦.*♣/.test(p[id].analysis),id+' legacy invalid example remains masked');

if(require.main===module&&process.argv[2]){
 const old=load(process.argv[2]);assert.deepEqual(Object.keys(p),Object.keys(old));
 const changed=Object.keys(p).filter(k=>JSON.stringify(p[k])!==JSON.stringify(old[k]));
 assert.deepEqual(changed.sort(),Object.keys(revised).sort());
 for(const id of changed){const a={...p[id]},b={...old[id]};delete a.distractorNotes;delete b.distractorNotes;assert.deepEqual(a,b);const changedBids=Object.keys(p[id].distractorNotes).filter(k=>p[id].distractorNotes[k]!==old[id].distractorNotes?.[k]);assert.deepEqual(changedBids.sort(),revised[id].sort());}
 for(const f of ['training-data.js','training-data-bidding.js','training-data-play.js','training-originals-data.js','training-app.js','training-originals-integration.js'])assert.deepEqual(fs.readFileSync(path.join(root,'entrainement',f)),fs.readFileSync(path.join(process.argv[2],'entrainement',f)));
}
console.log('PASS 730 projections, exactly 7 exercises and 11 visible explanations; historical data, grades and choices intact');
module.exports=revised;
