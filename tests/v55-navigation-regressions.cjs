'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
function fixture(search='?embedded=1'){
  let observer;
  const elements=new Map();
  class El{
    constructor(tag){this.tagName=tag;this.children=[];this.attrs={};this.style={cssText:''};this.hidden=false;this.textContent='';}
    set id(id){this._id=id;elements.set(id,this)}
    get id(){return this._id}
    setAttribute(k,v){this.attrs[k]=v;if(k==='href')this.href=v}
    addEventListener(type,callback){(this.listeners??={})[type]=callback}
    append(...nodes){this.children.push(...nodes)}
    before(...nodes){this.beforeNodes=nodes}
    querySelector(tag){return this.children.find(e=>e.tagName===tag)||null}
    remove(){this.removed=true}
    removeAttribute(k){delete this.attrs[k]}
  }
  const el=(id,tag='div')=>{const e=new El(tag);e.id=id;return e};
  const card=el('parcours-card'),skip=new El('a'),nav=new El('nav'),back=el('qpjb-quiz-return','a');
  const intro=new El('p'),banner=el('qpjb-build-identification'),box=el('fixed-migration-note');
  card.append(intro);nav.append(back);
  const classes=new Set();
  const document={head:{appendChild(){}},title:'Candidat',body:{classList:{contains:c=>classes.has(c)}},getElementById:id=>elements.get(id)||null,
    querySelector:q=>({'.qpjb-quiz-skip':skip,'.qpjb-quiz-nav':nav,'#parcours-card > p':intro})[q]||null,createElement:t=>new El(t)};
  const messages=[];
  const location={href:'https://test.invalid/QPJB/quizz.html'+search,origin:'https://test.invalid',search,assign:v=>location.assigned=v,replace:v=>{messages.push({replaced:v});location.replaced=v}};
  const parent={postMessage:(data,origin)=>messages.push({data:JSON.parse(JSON.stringify(data)),origin})};
  const ctx=vm.createContext({document,location,parent,navigator:{},URL,URLSearchParams,MutationObserver:class{
    constructor(cb){observer=cb} observe(){}
  }});
  return {ctx,document,location,messages,card,skip,nav,back,intro,banner,box,el,classes,notify(){observer?.()}};
}
function run(file,f){vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),f.ctx)}
const f=fixture();
run('qpjb-fixed-entry-v55.js',f);
assert.equal(f.card.hidden,true);
assert.equal(f.skip.href,'#qpjb-fixed-start');
f.classes.add('session-mode');f.notify();
f.skip.href='#question-heading';f.notify();
assert.equal(f.skip.href,'#question-heading','active question target unchanged');
f.skip.href='#parcours-start';f.classes.delete('session-mode');f.notify();
assert.equal(f.skip.href,'#qpjb-fixed-start','legacy hidden target restored to visible V55 entry');
assert.equal(f.document.getElementById('qpjb-fixed-entry').hidden,false);
const legacy=fixture('?embedded=1&legacy=1');
run('qpjb-fixed-entry-v55.js',legacy);
assert.equal(legacy.card.hidden,false,'archive remains available');
for(const search of ['?embedded=1','']){
  const n=fixture(search);
  n.location.href='https://test.invalid/QPJB/quizz-parcours-fixe-preview.html'+search;
  run('qpjb-fixed-nav-v55.js',n);
  assert.equal(n.document.title,'QPJB — Parcours guidé V55');
  assert.equal(n.back.href,'https://test.invalid/QPJB/');
  assert.equal(n.back.textContent,'← Accueil QPJB');
  assert.equal(n.document.getElementById('qpjb-v55-free-return').href,'https://test.invalid/QPJB/quizz.html'+search);
  assert(n.banner.removed);
  const free=n.document.getElementById('qpjb-v55-free-return');
  if(search){
    let prevented=false;
    free.listeners.click({button:0,preventDefault(){prevented=true}});
    assert.equal(prevented,true);
    assert.equal(n.location.replaced,free.href,'Embedded navigation replaces joint history');
    assert.deepEqual(n.messages,[{data:{type:'qpjb-quizz-loading-free',legacy:false},origin:n.location.origin},{replaced:free.href}],'Loader is announced before replacing the document');
    const archive=n.box.beforeNodes[0].children.find(el=>el.tagName==='a');
    n.messages.length=0;
    archive.listeners.click({button:0,preventDefault(){}});
    assert.deepEqual(n.messages,[{data:{type:'qpjb-quizz-loading-free',legacy:true},origin:n.location.origin},{replaced:archive.href}],'Archive retains its own retry destination');
  }else assert.equal(free.listeners?.click,undefined);
}
console.log('PASS V55 navigation: sortie de séance, archive, retour accueil, retour quiz libre');

function testSummary(source){
  // Exercise the real compiled final-screen function with four distinct outcomes.
  const cards={a:{answer:'1♣'},b:{answer:'1♣'},c:{answer:'1♣'},d:{answer:'1♣'}};
  const answers=[
    {id:'a',mode:'free',choice:'1♣',firstGuess:null},
    {id:'b',mode:'qcm',choice:'1♣',firstGuess:null},
    {id:'c',mode:'qcm',choice:'1♣',firstGuess:'1♦'},
    {id:'d',mode:'skip',choice:null,firstGuess:null}
  ];
  const engine=vm.createContext({});
  vm.runInContext(fs.readFileSync(path.join(root,'qpjb-fixed-engine-v55.js'),'utf8'),engine);
  const api=engine.createFixedEngine({id:'regression',blocks:[]},cards);
  const nodes=new Map();
  const $=id=>{if(!nodes.has(id))nodes.set(id,{focus(){}});return nodes.get(id)};
  const state={active:{kind:'main',answers}};
  const ctx=vm.createContext({fixedState:state,fixedEngine:{...api,finish:s=>{s.active=null;return true},facts:()=>({pending:['c']})},
    fixedSave(){},fixedHome(){},quizReportHeight(){},$,sessionResults:[
      {result:'correct',assisted:false},{result:'correct',assisted:true},
      {result:'correct',assisted:true,hadFreeError:true},{result:'skipped'}
    ]});
  vm.runInContext(source+'\nfixedFinishNow();',ctx);
  const html=$('body').innerHTML;
  assert.deepEqual([...html.matchAll(/<dd>(\d+)<\/dd>/g)].map(m=>Number(m[1])),[1,1,1,1],
    'summary categories must be mutually exclusive and include passed questions');
  console.log('PASS V55 summary: 4 answers, 4 distinct outcomes');
}
module.exports={testSummary};
if(require.main===module){
  const {execFileSync}=require('node:child_process');
  const source=execFileSync('python3',['-c',
    "import sys; sys.path.insert(0,'scripts'); import build_public_site as b; h=b.compile_v55(b.ROOT, packed=False).decode(); assert '<title>QPJB — Parcours guidé V55</title>' in h; assert 'QPJB V55 — ESSAI ISOLÉ — NON HOMOLOGUÉ' not in h; a=h.index('function fixedFinishNow(){'); z=h.index('function fixedExport()',a); print(h[a:z])"
  ],{cwd:root,encoding:'utf8'});
  testSummary(source);
}
