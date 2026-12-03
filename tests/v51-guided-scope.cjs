'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('quizz.html','utf8'),ctx=vm.createContext({console,window:null,structuredClone});ctx.window=ctx;
for(const m of html.matchAll(/<script[^>]+src="\.\/([^"?]+\.js)(?:\?[^" ]*)?"/g))if(m[1]!=='quizz-coherence-study-ui.js')vm.runInContext(fs.readFileSync(m[1],'utf8'),ctx);
const raw=JSON.parse(html.match(/<script id="training-data" type="application\/json">([\s\S]*?)<\/script>/)[1]).exercises;
const meta=ctx.QPJBPrerequis.byId,tag=Symbol.for('QPJB.guidedStaymanV39'),ids=['SEF-V3-011-1','SEF-V3-013-4','SEF-V416-007','SEF-V3-005-1','SEF-V3-002-1','SEF-V3-006-3','SEF-Q400-B-033'];
const initial=JSON.stringify(raw);
assert(raw.every(q=>q[tag]===undefined));
const prepared=ctx.QPJBRevisionsV17.prepare(ctx.QPJBEditorialS1.prepare(raw,ctx.QPJBPrerequis),meta);
assert.equal(JSON.stringify(raw),initial,'raw catalogue mutated');
assert(raw.every(q=>q[tag]===undefined),'raw card tagged');
assert.equal(prepared.length,3008);
assert.deepEqual(Array.from(prepared.filter(q=>q[tag]===true),q=>q.id).sort(),ids.sort());
for(const q of prepared.filter(q=>q[tag]===true)){
 assert.equal(Object.getOwnPropertyDescriptor(q,tag).enumerable,false);
 assert.equal(JSON.parse(JSON.stringify(q))[tag],undefined);
 assert.notEqual(q,raw.find(x=>x.id===q.id));
}
console.log('PASS exactly seven prepared cards with isolated calendar exceptions, no raw mutation');
