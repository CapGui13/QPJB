/* V38 M1: inventory the actual pre-answer display, not merely raw context. */
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const [reference,candidate,outDir]=process.argv.slice(2);
assert(reference&&candidate&&outDir);
function load(dir,preFinal=false,beforeCourseReview=false){
 const html=fs.readFileSync(path.join(dir,'quizz.html'),'utf8'),ctx=vm.createContext({console,window:null,structuredClone});ctx.window=ctx;
 for(const m of html.matchAll(/<script src="\.\/([^"?]+)[^"]*"/g))if(!/^qpjb-fixed-entry-v55\.js$/.test(m[1]))vm.runInContext(fs.readFileSync(path.join(dir,m[1]),'utf8'),ctx,{filename:m[1]});
 const raw=JSON.parse(html.match(/<script id="training-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
 const meta=ctx.QPJBPrerequis.byId;
 const cards=ctx.QPJBRevisionsV17.prepare(ctx.QPJBEditorialS1.prepare(raw.exercises,ctx.QPJBPrerequis),meta);
 assert.equal(cards.length,3008);assert.equal(new Set(cards.map(q=>q.id)).size,3008);
 return cards.map(q=>{
  const api=ctx.QPJBAuctionNotesV17;
  const displayContext=(preFinal?api.displayContextBeforeFinal:beforeCourseReview?api.displayContextBeforeCourseReview:api.displayContext)(q,ctx.QPJBEditorialS1.displayContext(q))||'';
  const displayAuction=(preFinal?api.displayAuctionBeforeFinal:api.displayAuction)({...q,displayContext});
  const flags=[];
  if(/\b\d+\s*H(?:LD|L)?\b|quatre (?:Piques|Cœurs|Carreaux|Trèfles)|cinq (?:Piques|Cœurs|Carreaux|Trèfles)|main (?:régulière|irrégulière)/i.test(displayContext))flags.push('visible-hand-repeated');
  if(/arrêt|tenue|contrôle|sans majeure|majeure (?:quatrième|cinquième)|forcing|non forcing|vous souhaitez|vous cherchez|vous voulez/i.test(displayContext))flags.push('possible-reasoning-hint');
  if(/adversaires passent|n’avez pas passé|n'avez pas passé/i.test(displayContext))flags.push('ordinary-pass-statement-review');
  if(/vulnérab|position|atout .*agréé|accord|convention|contrôles extérieurs/i.test(displayContext))flags.push('possibly-essential-review');
  if(displayAuction.some(a=>/\([^)]*\)/.test(a)))flags.push('visible-auction-note-review');
  return {id:q.id,concept:meta[q.id].concept,theme:q.theme,difficulty:q.difficulty,stage:meta[q.id].stage,requires:meta[q.id].requires,hand:q.hand,h:q.h,shape:q.shape,auction:q.auction,displayAuction,rawContext:q.context||'',displayContext,answer:q.answer,choices:q.choices,explain:q.explain,flags};
 });
}
const before=load(reference);let after=load(candidate,true);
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
const m4cRemoved=new Set(["SEF-N098-1","SEF-N098-2","SEF-V44-007","SEF-V49-033","SEF-V45-005","SEF-V45-006","SEF-V45-013","SEF-V45-014","SEF-V45-015","SEF-V45-020","SEF-V45-021","SEF-V45-056","SEF-V45-057","SEF-V475-001","SEF-V475-002","SEF-V475-003","SEF-V475-004","SEF-V475-005","SEF-V477-011","SEF-V477-012","SEF-V477-013","SEF-V477-014","SEF-V484-005","SEF-V484-006","SEF-V484-007","SEF-V484-008","SEF-V484-009","SEF-V484-010","SEF-V473-009","SEF-V473-010","SEF-V475-009","SEF-V475-010","SEF-V479-005","SEF-V479-006","SEF-V479-010","SEF-V479-011","SEF-V479-012","SEF-V479-013","SEF-V479-014","SEF-V479-015","SEF-V484-001","SEF-V484-002","SEF-V484-003","SEF-V484-004","SEF-V484-011","SEF-V484-012","SEF-V484-013","SEF-V484-014","SEF-V486-028","SEF-V486-030","SEF-L01-F-01","SEF-L01-F-02","SEF-L14-007","SEF-L21-003","SEF-L18-005","SEF-L35-001","SEF-L19-001","SEF-L19-002","SEF-L21-005","SEF-L21-006","SEF-L22-001","SEF-L22-002","SEF-L22-003","SEF-L34-003","SEF-L22-007","SEF-L27-005","SEF-L30-004","SEF-L37-002","SEF-L31-003","SEF-L33-001","SEF-L41-005","SEF-L42-005","V2-M3-005","V2-M3-006","V2-M3-017","V2-M3-018","V2-M6-001","V2-M6-002","V2-M6-003","V2-M6-004","V2-M6-007","V2-M6-008","V2-M6-009","V2-M6-010","V2-M6-011","V2-M6-012","V2-M6-015","V2-M6-016","V2-M6-017","V2-M6-018","V2-M6-019","V2-M6-020","V2-M6-021","V2-M6-022","V2-M6-031","V2-M6-032","V2-M6-033","V2-M6-034","V2-M6-035","V2-M6-036","SEF-PN26-M1-020","SEF-PN26-M1-031"]);
const m4cSpades=new Set(["SEF-V45-050","SEF-V45-051","SEF-V45-052","SEF-V45-053","SEF-V45-054","SEF-Q400-D-085","SEF-Q400-D-088","SEF-Q400-D-089","SEF-Q400-D-090","SEF-Q400-D-091","SEF-Q685-D-098","SEF-Q685-D-099","SEF-Q685-D-100","SEF-Q685-D-102","SEF-Q685-D-103","SEF-Q685-D-139"]);
const m4cHearts=new Set(["SEF-V45-055","SEF-C2-009","SEF-C2-010","SEF-PN26-M1-036","SEF-Q400-D-087","SEF-Q400-D-092","SEF-Q685-D-101","SEF-Q685-D-104","SEF-Q685-D-105"]);
assert.equal(m4cRemoved.size,102);assert.equal(m4cSpades.size+m4cHearts.size,25);
const m4dGroups=new Map([["Rubensohl.",20],["Rubensohl QPJB.",9],["Vous jouez Rubensohl.",4],["Rubensohl convenu. Les enchères adverses non indiquées sont des Passes.",4],["Vous jouez le Landy selon l’accord QPJB.",4],["Michaëls précisés. Quelle préférence simple ?",8],["Réponse selon le traitement Multi-Landy QPJB.",3],["Vous avez contré l’ouverture adverse de 2♥ faible. Votre partenaire répond 2SA mini-cue-bid et les adversaires passent.",3]]);
for(const [t,count] of m4dGroups){
 assert.equal(before.filter(q=>q.displayContext===t&&!explicit.has(q.id)&&!approvedGroups.has(q.displayContext)&&!m4cRemoved.has(q.id)&&!m4cSpades.has(q.id)&&!m4cHearts.has(q.id)).length,count,'M4-D group '+t);
}
const m4dExpected=q=>explicit.has(q.id)||approvedGroups.has(q.displayContext)||m4cRemoved.has(q.id)||m4cSpades.has(q.id)||m4cHearts.has(q.id)||m4dGroups.has(q.displayContext);
const m4eGroups=[["Tous non vulnérables. Vous jouez le mini-cue-bid du cours.","Tous non vulnérables.",12],["Tous non vulnérables. Réponses à 1SA d'intervention selon le cours.","Tous non vulnérables.",10],["Rappel : Michaels précisés, avec bicolore au moins 5-5. Vulnérabilité favorable.","Vulnérabilité favorable.",8],["Vulnérabilité favorable, Michaels précisés.","Vulnérabilité favorable.",6],["Multi-Landy, situation non vulnérable.","Vous êtes non vulnérable.",5],["Multi-Landy QPJB. Vous êtes non vulnérable.","Vous êtes non vulnérable.",5],["Personne n'est vulnérable. Traitement SEF 2024 retenu.","Tous non vulnérables.",5],["Tous non vulnérables. Intervention naturelle du partenaire.","Tous non vulnérables.",4],["Tous non vulnérables. Accord : 2SA mini-cue-bid 8–11 H, forcing un tour, cue-bid de manche au palier de trois.","Tous non vulnérables.",4],["Michaëls précisés, vulnérabilité favorable.","Vulnérabilité favorable.",4],["Vous jouez Rubensohl. Personne n'est vulnérable.","Tous non vulnérables.",3],["Tous non vulnérables. Relais fitté 2SA selon le cours.","Tous non vulnérables.",3],["Multi-Landy QPJB ; vulnérabilité favorable. Les enchères adverses non indiquées sont des Passes.","Vulnérabilité favorable.",3],["Michaëls précisés. Vulnérabilité favorable.","Vulnérabilité favorable.",2],["Appliquez l’accord QPJB après le contre d’entame du Texas majeur.","",5],["Appliquez l’accord QPJB après le contre d’entame du Stayman.","",3],["Accord QPJB après Contre d'entame du Texas majeur.","",3],["Vous n'avez pas passé et les adversaires sont silencieux. Réponses à SA naturelles dans le traitement QPJB ; 2SA invitant.","",3],["Accord QPJB : le Contre permet de distinguer une majeure quatrième d’une majeure plus longue après l’enchère du n°3.","",3],["Votre partenaire ouvre de 1♥. L'adversaire intervient par 2♥ Michaël précisé (Piques et Trèfles au moins cinquièmes).","",3],["Votre partenaire ouvre de 1♠ ; l'adversaire intervient par 2♠ Michaël précisé (Cœurs et Trèfles).","",3],["Votre partenaire ouvre de 1SA et l'adversaire intervient naturellement à 2♦. Vous jouez Rubensohl.","",2]];
const m4eMap=new Map(m4eGroups.map(([t,v])=>[t,v]));
for(const [t,v,count] of m4eGroups){
 assert.equal(before.filter(q=>!m4dExpected(q)&&q.displayContext===t).length,count,'M4-E group '+t);
}
const m4eExpected=q=>m4dExpected(q)||m4eMap.has(q.displayContext);
const m4fGroups=[["Appliquez le traitement QPJB des mains régulières avec une majeure cinquième.","",4],["Michaëls précisés. Votre camp est non vulnérable. Quelle préférence compétitive privilégiez-vous ?","Vous êtes non vulnérable.",4],["Les adversaires passent sauf indication contraire. Appliquez l’accord QPJB de défense contre le Contre d’entame.","",4],["Accord QPJB sur le Contre d’entame.","",4],["Michaëls précisés. Quelle décision prenez-vous ?","",3],["L'adversaire ouvre de 1SA (15–17 H). Votre partenaire intervient par 2♣ Landy selon l'accord Multi-Landy QPJB ; l'adversaire suivant passe.","1SA adverse : 15–17 H.",3],["Vous êtes Sud, donneur en première position. Vous avez ouvert de 2♥ faible ; Nord répond 2SA, relais fitté interrogatif. Les adversaires passent.","Vous avez ouvert en première position.",3],["Vous êtes Sud, donneur en première position. Vous avez ouvert de 2♠ faible ; Nord répond 2SA, relais fitté interrogatif. Les adversaires passent.","Vous avez ouvert en première position.",3],["Appliquez le traitement fort du bicolore Pique–Trèfle 5–5 retenu dans QPJB.","",3],["Vous êtes donneur. Quelle ouverture choisissez-vous avec ce bicolore cinq Piques/cinq Trèfles selon le SEF 2024 ?","",3],["L'adversaire ouvre de 1SA (15–17 H). Vous jouez le Multi-Landy retenu dans le parcours QPJB. Personne n'est vulnérable.","Tous non vulnérables. 1SA adverse : 15–17 H.",2],["Vulnérabilité favorable. La séquence indique votre position.","Vulnérabilité favorable.",2],["Vous avez ouvert de 2SA (20–21 H). Le partenaire annonce 3♠, Texas Trèfle. Dans le traitement QPJB où la rectification est fittée, quelle redemande décrit votre main ?","",2],["Les adversaires passent sauf indication contraire. Appliquez le traitement QPJB du Texas mineur.","",2],["Multi-Landy QPJB. Non vulnérable contre vulnérable.","Vulnérabilité favorable.",2],["Multi-Landy QPJB. Non vulnérable.","Vous êtes non vulnérable.",2],["Non vulnérable contre vulnérables. Michaël précisés.","Vulnérabilité favorable.",2],["Votre partenaire ouvre de 1♥ ; l'adversaire intervient à 2♥ Michaël précisé (Piques et Trèfles).","",2],["Michaël précisé : les deux majeures.","",1]];
const m4fMap=new Map(m4fGroups.map(([t,v])=>[t,v]));
for(const [t,v,count] of m4fGroups)assert.equal(before.filter(q=>!m4eExpected(q)&&q.displayContext===t).length,count,'M4-F group '+t);
const m4fExpected=q=>m4eExpected(q)||m4fMap.has(q.displayContext);
const m4gMap=new Map(Object.entries({"SEF-N130-1":"","SEF-V4-084-1":"","SEF-V4-088-1":"","SEF-V4-108-1":"","SEF-V417-002":"","SEF-V420-002":"","SEF-V425-004":"","SEF-L07-013":"","SEF-L20-001":"","SEF-Q26-M3-001":"","SEF-Q26-M3-002":"","SEF-Q26-M3-003":"","V1-M1-001":"","V2-M3-001":"","V2-M3-002":"","V2-M3-003":"","V2-M3-004":"","V2-M3-007":"","V2-M3-008":"","V2-M3-011":"","V2-M3-012":"","SEF-Q400-D-027":"","SEF-Q400-D-028":"","SEF-Q400-D-029":"","SEF-Q685-D-019":"","SEF-V44-005":"","SEF-V44-006":"","SEF-V44-065":"","SEF-V49-006":"","SEF-V426-001":"","SEF-V426-002":"","SEF-L01-F-04":"","SEF-L18-004":"","SEF-L23-001":"","SEF-Q26-M1-013":"","SEF-Q26-M2-005":"","SEF-Q26-M2-006":"","SEF-Q26-M2-007":"","V1-M3-001":"","V1-M5-002":"","V2-M1-027":"","V2-M6-006":"","SEF-PN26-M1-006":"","SEF-PN26-M1-010":"","SEF-PN26-M1-028":"","SEF-PN26-M1-029":"","SEF-Q400-B-009":"","SEF-Q400-B-014":"","SEF-Q685-B-056":"","SEF-V3-106-1":"","SEF-V3-106-2":"","V2-M5-017":"","V2-M5-018":"","V2-M5-007":"","V2-M5-008":"","SEF-Q685-C-069":"","SEF-Q685-C-071":"","V2-M6-013":"","V2-M6-014":"","SEF-L42-001":"","SEF-L43-001":"","SEF-L44-003":"","SEF-V4-107-3":"Vulnérabilité favorable.","SEF-Q685-B-154":"Vulnérabilité favorable.","SEF-Q685-B-169":"Vulnérabilité favorable.","SEF-V416-008":"Vous souhaitez faire déclarer l'ouvreur.","SEF-V416-009":"Vous souhaitez faire déclarer l'ouvreur.","SEF-L18-007":"Vous souhaitez faire déclarer l'ouvreur.","SEF-L18-008":"Vous souhaitez explorer le chelem.","SEF-L39-002":"Vous souhaitez faire déclarer l'ouvreur.","SEF-Q26-M2-020":"Vous souhaitez faire déclarer l'ouvreur.","V2-M2-026":"Vous souhaitez faire déclarer l'ouvreur.","SEF-Q685-B-110":"Vous souhaitez faire déclarer l'ouvreur.","SEF-Q685-B-111":"Vous souhaitez faire déclarer l'ouvreur.","SEF-V486-011":"Tous non vulnérables.","SEF-V486-016":"Tous non vulnérables.","SEF-Q400-C-078":"Vous avez ouvert en première position.","SEF-Q400-C-079":"Vous avez ouvert en première position.","SEF-V470-001":"Contre d'appel adverse.","SEF-V470-002":"Contre d'appel adverse.","SEF-V470-003":"Contre d'appel adverse.","SEF-V470-005":"Contre d'appel adverse.","SEF-V470-006":"Contre d'appel adverse.","SEF-L13-008":"Contre d'appel adverse."}));
for(const [id,value] of m4gMap){
 const q=before.find(q=>q.id===id);
 assert(q&&q.displayContext&&!m4fExpected(q),'M4-G unique prior-visible ID '+id);
}
const m4gExpected=q=>m4fExpected(q)||m4gMap.has(q.id);
const m4hIds=new Set(["SEF-N140-1","SEF-V3-103-3","SEF-V3-105-3","SEF-V3-108-1","SEF-V4-085-3","SEF-V4-086-2","SEF-V4-086-1","SEF-V4-087-1","SEF-V4-091-3","SEF-V4-093-1","SEF-V44-013","SEF-V45-001","SEF-V45-002","SEF-V45-007","SEF-V45-008","SEF-V45-016","SEF-V45-019","SEF-V45-058","SEF-V411-007","SEF-V412-005","SEF-V412-016","SEF-V413-002","SEF-V413-006","SEF-V417-007","SEF-V417-008","SEF-V418-003","SEF-V421-003","SEF-V421-005","SEF-V426-003","SEF-V426-004","SEF-C2-012","SEF-V483-009","SEF-V486-009","SEF-V483-012","SEF-V483-013","SEF-V483-014","SEF-V483-015","SEF-Q685-D-108","SEF-Q685-D-109","SEF-Q685-D-135","SEF-Q685-D-137","SEF-Q685-D-138","SEF-Q685-D-140","SEF-Q685-D-141","SEF-Q685-D-142","SEF-Q685-D-143","SEF-Q685-D-144","SEF-Q685-D-145","SEF-Q685-D-146","SEF-Q685-D-147","SEF-Q685-D-148","SEF-Q685-D-149","SEF-Q685-D-150","SEF-Q685-D-151","SEF-Q685-D-152","SEF-Q685-D-154","SEF-Q685-D-155","SEF-Q685-D-156","SEF-Q685-D-159","SEF-Q685-D-161","SEF-Q685-D-162","SEF-Q685-D-163","SEF-Q685-D-164","SEF-Q685-D-165","SEF-Q685-D-167","SEF-Q685-D-168","SEF-Q685-D-170","SEF-Q685-D-171","SEF-Q685-D-172","SEF-Q685-D-173","SEF-Q685-D-174"]);
for(const id of m4hIds){const q=before.find(q=>q.id===id);assert(q&&q.displayContext&&!m4gExpected(q),'M4-H unique prior-visible ID '+id);}
const m4hExpected=q=>m4gExpected(q)||m4hIds.has(q.id);
const m4iIds=new Set(["SEF-V486-026","SEF-V486-027","SEF-V486-029","SEF-V487-003","SEF-V487-004","SEF-V487-005","SEF-L03-005","SEF-L04-003","SEF-L04-004","SEF-L29-004","SEF-L33-003","SEF-L40-002","SEF-Q26-M2-014","SEF-Q26-M6-001","SEF-Q26-M6-009","SEF-Q26-M6-010","V1-M5-003","V2-M3-025","V2-M3-026","V2-M3-028","V2-M3-029","V2-M3-031","V2-M3-032","SEF-Q400-D-001","SEF-Q400-D-002","SEF-Q400-D-004","SEF-Q400-D-005","SEF-Q400-D-009","SEF-Q400-D-010","SEF-Q400-D-011","SEF-Q400-D-012","SEF-Q400-D-013","SEF-Q400-D-014","SEF-Q400-D-017","SEF-Q400-D-018","SEF-Q400-D-022","SEF-Q400-D-023","SEF-Q400-D-024","SEF-Q400-D-031","SEF-Q400-D-032","SEF-Q400-D-071","SEF-Q400-D-072","SEF-Q400-D-073","SEF-Q400-D-079","SEF-Q400-D-080","SEF-Q400-D-081","SEF-Q400-D-082","SEF-Q400-D-083","SEF-Q400-D-084","SEF-Q400-D-086","SEF-Q400-D-097","SEF-Q400-D-098","SEF-Q400-D-100","SEF-Q685-D-005","SEF-Q685-D-006","SEF-Q685-D-029","SEF-Q685-D-031","SEF-Q685-D-122","SEF-Q685-D-134"]);
for(const id of m4iIds){const q=before.find(q=>q.id===id);assert(q&&q.displayContext&&!m4hExpected(q),'M4-I unique prior-visible ID '+id);}
const m4iExpected=q=>m4hExpected(q)||m4iIds.has(q.id);
const m4jMap=new Map(Object.entries({"SEF-V45-018":"","SEF-V49-005":"","SEF-L05-024":"","SEF-Q26-M1-008":"","SEF-Q26-M1-009":"","SEF-Q26-M6-002":"","SEF-Q26-M6-003":"","SEF-Q26-M6-005":"","V1-M5-005":"","V1-M6-001":"","V2-M1-013":"","V2-M1-021":"","V2-M1-022":"","SEF-Q400-A-100":"","SEF-Q400-D-006":"","SEF-Q400-D-015":"","SEF-Q400-D-016":"","SEF-Q400-D-019":"","SEF-Q400-D-020":"","SEF-Q400-D-077":"","SEF-Q685-A-127":"","SEF-Q685-D-007":"","SEF-Q685-D-017":"","SEF-Q685-D-121":"","SEF-Q685-D-153":"","SEF-L06-004":"","SEF-L06-017":"","SEF-L06-021":"","SEF-L07-008":"","SEF-L06-018":"","SEF-L06-026":"","SEF-Q26-M1-014":"","SEF-V474-004":"Atout Pique agréé. 4SA Blackwood.","SEF-V474-005":"Atout Pique agréé. 4SA Blackwood.","SEF-V474-006":"Atout Pique agréé. 4SA Blackwood.","SEF-V474-007":"Atout Pique agréé. 4SA Blackwood.","SEF-V474-008":"Atout Cœur agréé. 4SA Blackwood.","SEF-V474-009":"Atout Cœur agréé. 4SA Blackwood.","SEF-V474-010":"Atout Cœur agréé. 4SA Blackwood.","SEF-Q685-D-129":"Atout Pique agréé. 4SA Blackwood.","SEF-Q685-D-130":"Atout Pique agréé. 4SA Blackwood.","SEF-Q685-D-131":"Atout Pique agréé. 4SA Blackwood.","SEF-Q685-D-132":"Atout Pique agréé. 4SA Blackwood.","V1-M6-006":"Atout Pique agréé. 4SA Blackwood.","SEF-Q685-A-131":"Calcul HLD brut, sans décote des honneurs courts.","SEF-Q685-A-132":"Calcul HLD brut, sans décote des honneurs courts.","SEF-Q685-A-133":"Calcul HLD brut, sans décote des honneurs courts.","SEF-Q685-A-134":"Calcul HLD brut, sans décote des honneurs courts.","SEF-Q685-A-135":"Calcul HLD brut, sans décote des honneurs courts.","SEF-Q685-A-136":"Calcul HLD brut, sans décote des honneurs courts.","SEF-Q685-A-137":"Calcul HLD brut, sans décote des honneurs courts.","SEF-Q685-A-138":"Calcul HLD brut, sans décote des honneurs courts.","SEF-Q685-A-139":"Calcul HLD brut, sans décote des honneurs courts.","V2-M1-045":"Vulnérabilité favorable.","V2-M1-046":"Vulnérabilité favorable."}));
for(const [id,value] of m4jMap){const q=before.find(q=>q.id===id);assert(q&&q.displayContext&&q.displayContext!==value&&!m4iExpected(q),'M4-J unique prior-visible ID '+id);}
const expected=before.filter(q=>m4iExpected(q)||m4jMap.has(q.id));
for(const [t,count] of approvedGroups){
 assert.equal(before.filter(q=>!explicit.has(q.id)&&q.displayContext===t).length,count,'reference group count '+t);
}
assert.equal(expected.length,826);
assert.deepEqual(changes.map(r=>r.id).sort(),Array.from(expected,r=>r.id).sort());
assert.equal(changes.filter(r=>r.after==='').length,659);
assert.equal(after.filter(q=>q.displayContext).length,898);
assert(changes.every(r=>r.before&&r.after===(m4jMap.has(r.id)?m4jMap.get(r.id):m4gMap.has(r.id)?m4gMap.get(r.id):m4cSpades.has(r.id)?'Atout Pique agréé. 4SA Blackwood.':m4cHearts.has(r.id)?'Atout Cœur agréé. 4SA Blackwood.':(m4fMap.get(r.before)??m4eMap.get(r.before)??''))&&JSON.stringify(r.beforeAuction)===JSON.stringify(r.afterAuction)),
 'unexpected auction annotation change: '+JSON.stringify(changes.filter(r=>JSON.stringify(r.beforeAuction)!==JSON.stringify(r.afterAuction)).map(r=>r.id)));
// Consolidated review: preserve all earlier assertions above. The fingerprint
// was calculated independently from the validated M4-J catalogue artifact
// 15561928996, applying the reviewed per-card context and note decisions.
const preFinal=after,final=load(candidate,false,true);
const preById=new Map(preFinal.map(q=>[q.id,q]));
const referenceById=new Map(before.map(q=>[q.id,q]));
const finalDelta=[];
const finalAnnotationDelta=[];
for(const q of final){
 const p=preById.get(q.id),r=referenceById.get(q.id);
 assert(p&&r,q.id);
 const immutable=x=>{const {displayContext,displayAuction,flags,...rest}=x;return rest;};
 assert.equal(JSON.stringify(immutable(q)),JSON.stringify(immutable(r)),q.id+' non-presentation content changed');
 if(q.displayContext!==p.displayContext){assert(p.displayContext,q.id+' newly introduced context');finalDelta.push(q);}
 if(JSON.stringify(q.displayAuction)!==JSON.stringify(p.displayAuction))finalAnnotationDelta.push(q);
}
assert.equal(finalDelta.length,434);
assert.equal(finalDelta.filter(q=>!q.displayContext).length,178);
assert.equal(finalAnnotationDelta.length,33);
assert.equal(final.filter(q=>q.displayContext).length,720);
assert.equal(final.filter(q=>q.displayAuction.some(a=>/\([^)]*\)/.test(a))).length,200);
const finalSnapshot=Array.from(final,q=>[q.id,q.displayContext,q.displayAuction]).sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);
assert.equal(require('node:crypto').createHash('sha256').update(JSON.stringify(finalSnapshot),'utf8').digest('hex'),
 '0e493ba17c7611955c6d37641300e6fe2d2958888d3787eb64303bf4c98e52a8','approved full final presentation snapshot mismatch');
after=final;changes.length=0;
for(const q of before){
 const p=final.find(r=>r.id===q.id);
 if(q.displayContext!==p.displayContext||JSON.stringify(q.displayAuction)!==JSON.stringify(p.displayAuction))changes.push({id:q.id,before:q.displayContext,after:p.displayContext,beforeAuction:q.displayAuction,afterAuction:p.displayAuction});
}
assert.equal(changes.length,1274);
assert.equal(changes.filter(r=>r.before!==r.after).length,1260);
assert.equal(changes.filter(r=>r.before&&!r.after).length,837);
// Preserve the historical snapshot above; independently assert the eight reviewed
// edits and that no other field or card changed in the effective public catalogue.
const courseReviewExpected={
  "SEF-V419-001": {
    "before": "Troisième position, à vulnérabilité favorable. Vous privilégiez une ouverture tactique lorsqu’elle est justifiée par une bonne couleur d’entame.",
    "after": "Vulnérabilité favorable."
  },
  "SEF-V486-007": {
    "before": "Vous estimez votre ouverture insuffisante pour accepter la proposition.",
    "after": ""
  },
  "SEF-L27-004": {
    "before": "Votre partenaire a ouvert de 3SA barrage, avec une mineure septième maîtresse sans que vous sachiez laquelle. Vous n'avez que 4 H, très peu de levées extérieures et souhaitez quitter 3SA pour une partielle mineure. Quelle annonce permet à l'ouvreur de passer s'il possède les Trèfles ou de corriger en Carreau ?",
    "after": "3SA Gambling."
  },
  "V1-M5-006": {
    "before": "Sans perspective de chelem.",
    "after": ""
  },
  "V2-M3-042": {
    "before": "La manche est acquise.",
    "after": ""
  },
  "SEF-Q400-A-099": {
    "before": "Vous estimez votre ouverture insuffisante pour accepter.",
    "after": ""
  },
  "SEF-Q685-A-143": {
    "before": "Vous souhaitez conclure à la manche majeure, sans exploration de chelem.",
    "after": ""
  },
  "SEF-Q685-D-011": {
    "before": "L’ouvreur est minimum ; le bilan exclut le chelem.",
    "after": "L’ouvreur est minimum."
  }
};
const actual=load(candidate);
const historicById=new Map(final.map(q=>[q.id,q]));
const courseDelta=[];
for(const q of actual){
 const prior=historicById.get(q.id);
 assert(prior,q.id);
 const {displayContext:oldContext,flags:oldFlags,...oldRest}=prior;
 const {displayContext:newContext,flags:newFlags,...newRest}=q;
 // Both inventories come from independent VM realms. Compare their complete
 // JSON data in the host realm, not the prototypes of their nested arrays.
 // This preserves the exact non-context field comparison, including auction.
 assert.deepEqual(JSON.parse(JSON.stringify(newRest)),JSON.parse(JSON.stringify(oldRest)),q.id+' unexpected non-context change');
 if(oldContext!==newContext)courseDelta.push({id:q.id,before:oldContext,after:newContext});
}
assert.deepEqual(Object.fromEntries(courseDelta.map(({id,...r})=>[id,r])),courseReviewExpected);
assert.equal(actual.filter(q=>q.displayContext).length,715);
after=actual;changes.length=0;
for(const q of before){
 const p=actual.find(r=>r.id===q.id);
 if(q.displayContext!==p.displayContext||JSON.stringify(q.displayAuction)!==JSON.stringify(p.displayAuction))changes.push({id:q.id,before:q.displayContext,after:p.displayContext,beforeAuction:q.displayAuction,afterAuction:p.displayAuction});
}
const summary={count:after.length,nonemptyBefore:before.filter(q=>q.displayContext).length,nonemptyAfter:after.filter(q=>q.displayContext).length,visibleNotes:after.filter(q=>q.displayAuction.some(a=>/\([^)]*\)/.test(a))).length,flags:Object.fromEntries([...new Set(after.flatMap(q=>q.flags))].map(f=>[f,after.filter(q=>q.flags.includes(f)).length])),changes,warning:'Flags are review candidates, never editorial verdicts.'};
fs.mkdirSync(outDir,{recursive:true});
fs.writeFileSync(path.join(outDir,'catalogue-before.json'),JSON.stringify(before,null,2));
fs.writeFileSync(path.join(outDir,'catalogue-after.json'),JSON.stringify(after,null,2));
fs.writeFileSync(path.join(outDir,'summary.json'),JSON.stringify(summary,null,2));
const fields=['id','concept','theme','difficulty','stage','rawContext','displayContext','displayAuction','answer','flags'];
const csv=v=>'"'+(typeof v==='string'?v:JSON.stringify(v)).replaceAll('"','""')+'"';
fs.writeFileSync(path.join(outDir,'contexts-review.csv'),'\uFEFF'+[fields.join(';'),...after.map(q=>fields.map(k=>csv(q[k])).join(';'))].join('\r\n'));
console.log(JSON.stringify(summary,null,2));
