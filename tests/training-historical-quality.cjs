'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
function load(name){const s=fs.readFileSync(path.join(__dirname,'../entrainement',name),'utf8');return JSON.parse(s.slice(s.indexOf('['),s.lastIndexOf(']')+1))}
const b=load('training-data-bidding.js'),p=load('training-data-play.js');
const ranks=s=>String(s).match(/10|[ARDV2-9]/g)||[];
const hcp=h=>h.flatMap(ranks).reduce((s,k)=>s+({A:4,R:3,D:2,V:1}[k]||0),0);
const valid=h=>h.length===4&&h.flatMap(ranks).length===13&&h.every(s=>new Set(ranks(s)).size===ranks(s).length);
const order=b=>{const m=String(b).match(/^([1-7])([♣♦♥♠]|SA)$/);return m?+m[1]*5+['♣','♦','♥','♠','SA'].indexOf(m[2]):-1};
assert.equal(new Set([...b,...p].map(x=>x.id)).size,b.length+p.length);
for(const x of b){
 assert.ok(x.explanation&&x.choices.includes(x.correct),x.id);
 assert.equal(new Set(x.choices).size,x.choices.length,x.id);
 if(x.hand.length===4){assert.ok(valid(x.hand),x.id);for(const m of x.explanation.matchAll(/(?:vous (?:avez|possédez|comptez)|la main (?:a|compte)|Sud possède|avec)\s+(?:exactement\s+)?(\d+)\s*H\b(?!L)/gi))assert.equal(+m[1],hcp(x.hand),x.id)}
 else assert.ok(['qcm_main','qcm_fit'].includes(x.exerciseFormat),x.id);
 let last=-1;for(const call of x.auction.flat()){const n=order(call);if(n>=0){assert.ok(n>last,x.id);last=n}}
}
for(const x of p){
 assert.ok(x.prompt&&x.lessonTitle,x.id);
 if(x.exerciseFormat==='carte_qcm')assert.ok(Number.isInteger(x.answerIndex)&&x.answerIndex>=0&&x.answerIndex<x.options.length,x.id);
 for(const h of [x.north,x.south])if(Array.isArray(h)&&h.length===4)assert.ok(valid(h),x.id);
}
console.log('PASS historical structural quality:',b.length,p.length);
// Domain Chromium runs these independent fast checks once, including FULL.
require('./training-pedagogical-revisions-unit.cjs');
require('./pbn-display-alias.cjs');
