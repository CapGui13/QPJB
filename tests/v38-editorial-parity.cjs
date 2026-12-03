'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const [before,after]=process.argv.slice(2).map(p=>JSON.parse(fs.readFileSync(p,'utf8')));
for(const k of Object.keys(before)){
 if(k==='variant')continue;
 assert.deepEqual(after[k],before[k],'Editorial-only trajectory changed: '+k);
}
console.log(JSON.stringify({profile:after.profile,seed:after.seed,lessons:after.rows.length,revisions:after.rev,exact:true,transfer:after.transfer,unresolved:after.unresolved}));
