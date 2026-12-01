/* V38 M1: inventory the actual pre-answer display, not merely raw context. */
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const [reference,candidate,outDir]=process.argv.slice(2);
assert(reference&&candidate&&outDir);
function load(dir){
 const html=fs.readFileSync(path.join(dir,'quizz.html'),'utf8'),ctx=vm.createContext({console,window:null,structuredClone});ctx.window=ctx;
 for(const m of html.matchAll(/<script src="\.\/([^"?]+)[^"]*"/g))vm.runInContext(fs.readFileSync(path.join(dir,m[1]),'utf8'),ctx,{filename:m[1]});
 const raw=JSON.parse(html.match(/<script id="training-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
 const meta=ctx.QPJBPrerequis.byId;
 const cards=ctx.QPJBRevisionsV17.prepare(ctx.QPJBEditorialS1.prepare(raw.exercises,ctx.QPJBPrerequis),meta);
 assert.equal(cards.length,3008);assert.equal(new Set(cards.map(q=>q.id)).size,3008);
 return cards.map(q=>{
  const displayContext=ctx.QPJBAuctionNotesV17.displayContext(q,ctx.QPJBEditorialS1.displayContext(q))||'';
  const displayAuction=ctx.QPJBAuctionNotesV17.displayAuction({...q,displayContext});
  const flags=[];
  if(/\b\d+\s*H(?:LD|L)?\b|quatre (?:Piques|Cœurs|Carreaux|Trèfles)|cinq (?:Piques|Cœurs|Carreaux|Trèfles)|main (?:régulière|irrégulière)/i.test(displayContext))flags.push('visible-hand-repeated');
  if(/arrêt|tenue|contrôle|sans majeure|majeure (?:quatrième|cinquième)|forcing|non forcing|vous souhaitez|vous cherchez|vous voulez/i.test(displayContext))flags.push('possible-reasoning-hint');
  if(/adversaires passent|n’avez pas passé|n'avez pas passé/i.test(displayContext))flags.push('ordinary-pass-statement-review');
  if(/vulnérab|position|atout .*agréé|accord|convention|contrôles extérieurs/i.test(displayContext))flags.push('possibly-essential-review');
  if(displayAuction.some(a=>/\([^)]*\)/.test(a)))flags.push('visible-auction-note-review');
  return {id:q.id,concept:meta[q.id].concept,theme:q.theme,difficulty:q.difficulty,stage:meta[q.id].stage,requires:meta[q.id].requires,hand:q.hand,h:q.h,shape:q.shape,auction:q.auction,displayAuction,rawContext:q.context||'',displayContext,answer:q.answer,choices:q.choices,explain:q.explain,flags};
 });
}
const before=load(reference),after=load(candidate);
const byId=new Map(after.map(r=>[r.id,r]));
const changes=[];
for(const q of before){
 const p=byId.get(q.id);assert(p,q.id);
 const immutable=x=>{const {displayContext,displayAuction,flags,...rest}=x;return rest;};
 assert.equal(JSON.stringify(immutable(p)),JSON.stringify(immutable(q)),q.id+' non-presentation content changed');
 if(q.displayContext!==p.displayContext||JSON.stringify(q.displayAuction)!==JSON.stringify(p.displayAuction))changes.push({id:q.id,before:q.displayContext,after:p.displayContext,beforeAuction:q.displayAuction,afterAuction:p.displayAuction});
}
// V38 M4-A: pin the editorial policy independently of implementation.
const approvedGroups=new Map([
 ['Les adversaires passent et vous n’avez pas passé avant cette séquence.',57],
 ["Vous n'avez pas passé et les adversaires passent.",46],
 ["Vous n'avez pas passé et les adversaires sont silencieux.",20],
 ['Le changement de couleur au palier de 2 est auto-forcing (le répondant s’engage aussi à reparler sur une redemande économique non fittée).',20],
 ['Votre partenaire a ouvert en mineure, vous avez répondu en majeure et il a redemandé 1SA (12–14 H). Les adversaires passent.',8],
 ["Après votre Roudi, l'ouvreur a répondu 2♥ : trois Cœurs et une ouverture minimum.",4],
 ['Les adversaires passent. Votre partenaire a décrit un bicolore cher fort, forcing.',3],
 ['Vous avez ouvert de 1♦ et redemandé 1SA. Votre partenaire annonce 2♣ (Roudi à trois réponses).',2],
 ['Barème SEF des As. Les enchères adverses non indiquées sont des Passes.',9],
 ['Réponses conventionnelles aux As.',4],
 ['Les enchères adverses non indiquées sont des Passes.',7],
 ['Drury fitté.',4],
 ['Les adversaires passent. Appliquez le traitement QPJB après Passe initial et ouverture majeure en troisième ou quatrième position.',8]
]);
const explicit=new Set(["SEF-Q400-A-027","SEF-V44-008","SEF-047-1","SEF-N112-2","SEF-N113-1","SEF-V416-004","SEF-V417-009","V2-M3-030","SEF-V44-023","SEF-V49-041","SEF-V411-009","SEF-V44-052","SEF-V44-053","SEF-V423-001","V2-M3-037","V2-M3-038","V2-M3-039","SEF-L14-013","SEF-L01-A-01","SEF-L01-A-02","SEF-L01-A-03","SEF-L01-A-05","SEF-L01-A-06","SEF-L01-B-01","SEF-L01-B-02","SEF-L01-B-03","SEF-L01-B-04","SEF-L01-B-06","V2-M5-029","V2-M5-030","SEF-Q685-D-075","SEF-Q685-D-118","SEF-Q685-D-119"]);
const expected=before.filter(q=>explicit.has(q.id)||approvedGroups.has(q.displayContext));
for(const [t,count] of approvedGroups){
 assert.equal(before.filter(q=>!explicit.has(q.id)&&q.displayContext===t).length,count,'reference group count '+t);
}
assert.equal(expected.length,225);
assert.deepEqual(changes.map(r=>r.id).sort(),Array.from(expected,r=>r.id).sort());
assert(changes.every(r=>r.before&&r.after===''&&JSON.stringify(r.beforeAuction)===JSON.stringify(r.afterAuction)),
 'unexpected auction annotation change: '+JSON.stringify(changes.filter(r=>JSON.stringify(r.beforeAuction)!==JSON.stringify(r.afterAuction)).map(r=>r.id)));
const summary={count:after.length,nonemptyBefore:before.filter(q=>q.displayContext).length,nonemptyAfter:after.filter(q=>q.displayContext).length,visibleNotes:after.filter(q=>q.displayAuction.some(a=>/\([^)]*\)/.test(a))).length,flags:Object.fromEntries([...new Set(after.flatMap(q=>q.flags))].map(f=>[f,after.filter(q=>q.flags.includes(f)).length])),changes,warning:'Flags are review candidates, never editorial verdicts.'};
fs.mkdirSync(outDir,{recursive:true});
fs.writeFileSync(path.join(outDir,'catalogue-before.json'),JSON.stringify(before,null,2));
fs.writeFileSync(path.join(outDir,'catalogue-after.json'),JSON.stringify(after,null,2));
fs.writeFileSync(path.join(outDir,'summary.json'),JSON.stringify(summary,null,2));
const fields=['id','concept','theme','difficulty','stage','rawContext','displayContext','displayAuction','answer','flags'];
const csv=v=>'"'+(typeof v==='string'?v:JSON.stringify(v)).replaceAll('"','""')+'"';
fs.writeFileSync(path.join(outDir,'contexts-review.csv'),'\uFEFF'+[fields.join(';'),...after.map(q=>fields.map(k=>csv(q[k])).join(';'))].join('\r\n'));
console.log(JSON.stringify(summary,null,2));
