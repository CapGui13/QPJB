'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'),home=fs.readFileSync(path.join(root,'index.html'),'utf8');
const cat=JSON.parse(fs.readFileSync(path.join(root,'catalogue.json'),'utf8'));
const cfg=JSON.parse(fs.readFileSync(path.join(root,'config.json'),'utf8'));
assert.deepEqual(cat.playLinks,cfg.links);
const ctx={URL,playLinks:cat.playLinks};vm.createContext(ctx);
const start=home.indexOf('function bridgeTrainingFr(');
vm.runInContext(home.slice(start,home.indexOf('\nlet descMap',start)),ctx);
let files=0,linked=0;const keys=new Set();
for(const session of cat.seances){
 for(const f of session.fichiers){
  files++;const board=f.name.split(' - ')[0],key=session.folder+'/'+board;
  assert.ok(!keys.has(key),'session/board key unique'); keys.add(key);
  ctx.folder=session.folder;ctx.file=f.name;
  const got=vm.runInContext('playLinkFor(folder,file)',ctx),expected=cat.playLinks[key];
  if(expected){linked++;assert.equal(got,expected+'&lang=fr');}else assert.equal(got,'');
 }
}
assert.ok(files>0);assert.equal(linked,Object.keys(cat.playLinks).length,'no orphaned link or collisions');
for(const value of ['javascript:alert(1)','http://bridge-training.com/player/index.php?dds=abc','https://evil.example/player/index.php?dds=abc','https://bridge-training.com.evil.example/player/index.php?dds=abc','https://bridge-training.com:444/player/index.php?dds=abc','https://user@bridge-training.com/player/index.php?dds=abc','https://bridge-training.com/player/?dds=abc','https://bridge-training.com/player/index.php','https://bridge-training.com/player/index.php?dds=abc&dds=xyz','https://bridge-training.com/player/index.php?dds=abc&return=https://example.com','https://bridge-training.com/player/index.php?dds=abc#foo']){
 ctx.input=value;assert.equal(vm.runInContext('bridgeTrainingFr(input)',ctx),'',value);
}
ctx.playLinks={'B1 - same.pbn':'https://bridge-training.com/player/index.php?dds=fixture','Séance 2-01/B1':'https://bridge-training.com/player/index.php?dds=fixture','Séance 2-02/B1 - same.pbn':'https://bridge-training.com/player/index.php?dds=legacy'};
ctx.file='B1 - same.pbn';ctx.folder='Séance 2-03';assert.equal(vm.runInContext('playLinkFor(folder,file)',ctx),'');
ctx.folder='Séance 2-01';assert.equal(vm.runInContext('playLinkFor(folder,file)',ctx),'https://bridge-training.com/player/index.php?dds=fixture&lang=fr');
ctx.folder='Séance 2-02';assert.equal(vm.runInContext('playLinkFor(folder,file)',ctx),'https://bridge-training.com/player/index.php?dds=legacy&lang=fr');
console.log('PASS',files,'boards,',linked,'existing URLs, no invalid external links and no cross-session filename collisions');
