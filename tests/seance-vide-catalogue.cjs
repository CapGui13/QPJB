'use strict';
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const session='Séance 2-05';
const catalogue=JSON.parse(fs.readFileSync(path.join(root,'catalogue.json'),'utf8'));
const config=JSON.parse(fs.readFileSync(path.join(root,'config.json'),'utf8'));
const generator=fs.readFileSync(path.join(root,'scripts/build_catalogue.py'),'utf8');
const home=fs.readFileSync(path.join(root,'index.html'),'utf8');
const matching=catalogue.seances.filter(s=>s.folder===session);
assert.equal(matching.length,1,'one session 2-05');
assert.ok(catalogue.seances.every(s=>!/^Séance \d+-\d+ .+$/.test(s.folder)),'numbered sessions have canonical names');
assert.ok(fs.existsSync(path.join(root,session)),'session directory exists');
// Exécute les véritables fonctions d'accueil avec le catalogue public.
const vm=require('node:vm');
const grid={innerHTML:'',addEventListener(){}}, count={textContent:''};
const sandbox={document:{getElementById:id=>id==='seance-grid'?grid:count},descMap:catalogue.descMap,esc:s=>String(s)};
vm.createContext(sandbox);
const start=home.indexOf('function seanceDisplayName(');
const end=home.indexOf('function renderSeanceGrid(',start);
const next=home.indexOf('\nfunction ',end+1);
assert.ok(start>=0&&end>start&&next>end,'home grouping functions present');
vm.runInContext(home.slice(start,next),sandbox);
sandbox.sessions=catalogue.seances;
const sorted=vm.runInContext('sessions.slice().sort(compareSeances).map(s=>s.folder)',sandbox);
assert.deepEqual(Array.from(sorted),[
 ...catalogue.seances.filter(s=>/^Séance 1-/.test(s.folder)).map(s=>s.folder).sort((a,b)=>a.localeCompare(b,'fr',{numeric:true})),
 ...catalogue.seances.filter(s=>/^Séance 2-/.test(s.folder)).map(s=>s.folder).sort((a,b)=>a.localeCompare(b,'fr',{numeric:true})),
 'SDE Nov 26'
],'Saison 1, Saison 2, puis séances spéciales');
vm.runInContext('renderSeanceGrid(sessions)',sandbox);
const tokens=[...grid.innerHTML.matchAll(/<div class="seance-separator" role="separator"><\/div>|data-folder="([^"]+)"/g)].map(m=>m[1]||'separator');
assert.deepEqual(tokens,Array.from(sorted).flatMap((folder,i,a)=>{
 const group=s=>/^Séance 1-/.test(s)?1:/^Séance 2-/.test(s)?2:3;
 return i>0&&group(folder)!==group(a[i-1])?['separator',folder]:[folder];
}));
assert.equal(tokens.filter(s=>s==='separator').length,2);
assert.ok(!/Saison 1|Saison 2|Séances spéciales/.test(grid.innerHTML),'no visible section labels');
assert.deepEqual([...grid.innerHTML.matchAll(/data-folder="([^"]+)"/g)].map(m=>m[1]),Array.from(sorted));
assert.equal(count.textContent,'('+catalogue.seances.length+')');
assert.equal(tokens[tokens.indexOf('SDE Nov 26')-1],'separator');

assert.equal(matching[0].fichiers.length,8,'eight published PBNs');
assert.equal(catalogue.descMap[session],config.descriptions[session],'same description');
assert.equal(fs.existsSync(path.join(root,session,'.seance-vide')),false,'no empty-session marker once populated');
assert.ok(generator.includes('(folder / ".seance-vide").is_file()'),'generator still supports future empty sessions');
assert.ok(home.includes('Séance en préparation : aucune donne publiée pour le moment.'),'empty-session fallback remains generic');
const expected=[
  {
    "name": "B1 - laisser passer pour couper la communication.pbn",
    "sha": "86e38e8aa1e755ac9145e96a0b3870af7cbf2b98"
  },
  {
    "name": "B2 - affranchissement orienté.pbn",
    "sha": "9184833b93b37c9269d1b3caa3071e78fc616c0f"
  },
  {
    "name": "B3 - impasse orientée.pbn",
    "sha": "d5e5378918bb53c9be5ad890d8e2b810701316b6"
  },
  {
    "name": "B4 - laisser passer & désarmement.pbn",
    "sha": "30d42f7a22522e846740d7a25446c1b792ecf295"
  },
  {
    "name": "B5 - affranchissement orienté.pbn",
    "sha": "0e73b763a60b51bc76deb44f7c5feb9da99261e3"
  },
  {
    "name": "B6 - refus d'impasse.pbn",
    "sha": "a230c0950802e502fecc27dae211fe920ae01a06"
  },
  {
    "name": "B7 - impasse orientée.pbn",
    "sha": "665d416c7d2b30f15a42ed5478b8efbbf424baa6"
  },
  {
    "name": "B8 - laisser passer.pbn",
    "sha": "400905fc81a99188a56eccf7b87d5b4f495d41de"
  }
];
for(const [index,item] of expected.entries()){
  const entry=matching[0].fichiers[index];
  assert.equal(entry.name,item.name,'PBN order and filename B'+(index+1));
  const buffer=fs.readFileSync(path.join(root,session,item.name));
  assert.equal(crypto.createHash('sha1').update(`blob ${buffer.length}\0`).update(buffer).digest('hex'),item.sha,'original bytes preserved: '+item.name);
  const text=buffer.toString('latin1');
  const deal=/\[Deal\s+"[NESW]:([^"]+)"\]/.exec(text);
  assert.ok(deal,'PBN has Deal: '+item.name);
  const cards=deal[1].split(' ').flatMap(h=>h.split('.').flatMap((s,i)=>[...s].map(c=>i+':'+c)));
  assert.equal(cards.length,52,'52 cards: '+item.name);
  assert.equal(new Set(cards).size,52,'all cards unique: '+item.name);
  assert.ok(/\[Contract\s+"[^"]+"\]/.test(text),'contract present: '+item.name);
  assert.equal(entry.download_url,'./'+encodeURIComponent(session)+'/'+encodeURIComponent(item.name).replace(/[!'()*]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase()),'download path valid: '+item.name);
}
console.log('Séance 2-05 : 8 PBN et intégrité des blobs Git OK');
