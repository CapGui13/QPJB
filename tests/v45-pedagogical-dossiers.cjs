'use strict';
// Reproducible read-only dossier generator. The HTML and every simulation
// must come from the same immutable run. Flags are leads, not verdicts.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const [preview,output,...inputs]=process.argv.slice(2);
assert(preview&&output&&inputs.length>0);
const html=fs.readFileSync(preview,'utf8'),sha=crypto.createHash('sha256').update(html).digest('hex');
const manifest=JSON.parse(fs.readFileSync(path.join(path.dirname(preview),'manifest.json'),'utf8'));
assert.equal(sha,manifest.htmlSha256);
const blocks=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
const data=blocks.find(m=>/id="training-data"/.test(m[1])),ui=blocks.find(m=>m[2].includes('function coherenceOptions()'));assert(data&&ui);
const ctx=vm.createContext({console,window:null,structuredClone});ctx.window=ctx;
for(const m of blocks)if(m!==data&&m!==ui)vm.runInContext(m[2],ctx);
const meta=ctx.QPJBPrerequis.byId,R=ctx.QPJBRevisionsV17;
const cards=R.prepare(ctx.QPJBEditorialS1.prepare(JSON.parse(data[2]).exercises,ctx.QPJBPrerequis),meta),byId=new Map(cards.map(q=>[q.id,q]));
const program=JSON.parse(html.match(/const PROGRAMME65=(\[.*\]);/)[1]);assert.equal(program.length,65);
const norm=q=>q.auction.map(a=>a.replace(/\s*\([^)]*\)/g,'').trim()).join('|');
const decision=q=>JSON.stringify([q.concept,q.answer,norm(q)]);
const family=q=>byId.get(q.id).caseFamily||q.id;
const autonomous=q=>!q.wrong&&!q.assisted;
const rows=Array.from({length:65},(_,i)=>({course:i+1,protected:i<3,objective:program[i].o,groups:program[i].g.map(([role,ids,timing])=>({role,ids,timing,concepts:[...new Set(ids.map(id=>meta[id]?.concept).filter(Boolean))]})),profiles:[]}));
const catalogue={},used=new Set();
for(const file of inputs){
 const r=JSON.parse(fs.readFileSync(file,'utf8'));
 assert.equal(r.htmlSha256,sha,'source mismatch '+file);assert.equal(r.limit,65);assert.equal(r.rows.length,78);
 const profile=r.profile+' / '+r.seed;assert(!used.has(profile));used.add(profile);
 let n=0,history=[];
 for(const row of r.rows){
  assert.equal(row.questions.length,10);
  if(!row.review)n++;
  const session={course:n,review:row.review};
  for(const q of row.questions){
   const c=byId.get(q.id);assert(c&&meta[q.id]);assert.equal(q.concept,meta[q.id].concept);assert.equal(q.answer,c.answer);assert.equal(q.difficulty,c.difficulty);assert.equal(JSON.stringify(q.auction),JSON.stringify(c.auction));
   catalogue[q.id]={id:c.id,theme:c.theme,hand:c.hand,h:c.h,shape:c.shape,auction:c.auction,context:c.context,answer:c.answer,choices:c.choices,explain:c.explain,difficulty:c.difficulty,family:family(q),metadata:meta[q.id]};
  }
  if(!row.review){
   const target=rows[n-1],objectiveGroups=target.groups.filter(g=>g.role==='objectif'||g.role==='transition');
   const entries=row.questions.map((q,i)=>{
    const prior=history.filter(x=>x.concept===q.concept),same=prior.filter(x=>decision(x)===decision(q)),success=same.filter(x=>!x.review&&autonomous(x)),weakness=same.filter(x=>!autonomous(x));
    const exactRoles=target.groups.filter(g=>g.ids.includes(q.id)).map(g=>g.role);
    const conceptRoles=target.groups.filter(g=>g.concepts.includes(q.concept)).map(g=>g.role);
    const priorDistinctFamilies=new Set(success.map(family)).size,priorDistinctCourses=new Set(success.map(x=>x.course)).size;
    const stable=success.length>=3&&priorDistinctFamilies>=2&&priorDistinctCourses>=2&&same.slice(-3).length===3&&same.slice(-3).every(autonomous);
    const objective=conceptRoles.some(x=>x==='objectif'||x==='transition');
    const flags=[];
    if(n>=4&&!objective&&q.difficulty<=2&&stable)flags.push('rappel_simple_deja_reussi');
    if(n>=4&&same.some(x=>x.id===q.id)&&stable&&!objective)flags.push('question_identique_deja_reussie');
    if(i>0&&row.questions[i-1].answer===q.answer)flags.push('reponse_identique_consecutive');
    if(i>0&&norm(q)&&norm(q)===norm(row.questions[i-1]))flags.push('sequence_identique_consecutive');
    if(i>0&&row.questions[i-1].concept===q.concept)flags.push('concept_identique_consecutif');
    return {position:i+1,id:q.id,concept:q.concept,decision:decision(q),result:q.wrong?'incorrect':q.assisted?'assiste':'correct',
     exactRoles,conceptRoles,flags,evidence:{conceptOccurrences:prior.length,decisionOccurrences:same.length,autonomousCourseSuccesses:success.length,distinctFamilies:priorDistinctFamilies,distinctCourses:priorDistinctCourses,weakOccurrences:weakness.length,recent:same.slice(-5).map(x=>({course:x.course,review:x.review,id:x.id,result:x.wrong?'incorrect':x.assisted?'assiste':'correct'}))}};
   });
   target.profiles.push({profile,entries,groupCoverage:objectiveGroups.map(g=>({role:g.role,ids:g.ids,concepts:g.concepts,exact:entries.filter(e=>g.ids.includes(e.id)).map(e=>e.id),byConcept:entries.filter(e=>g.concepts.includes(e.concept)).map(e=>e.id)}))});
  }
  history.push(...row.questions.map(q=>({...q,...session})));
 }
 assert.equal(n,65);
}
assert(rows.every(r=>r.profiles.length===inputs.length));
const flags={};let flagged=0;
for(const r of rows)for(const p of r.profiles)for(const e of p.entries){if(e.flags.length)flagged++;for(const f of e.flags)flags[f]=(flags[f]||0)+1;}
const info={commit:manifest.commit,htmlSha256:sha,profiles:[...used],courseCount:65,occurrences:65*10*inputs.length,distinctCards:Object.keys(catalogue).length,flagged,flags,method:'Read-only indicators. Prior evidence excludes the current course; successful ordinary answers are distinct from practice. Matching concepts or IDs is not equivalent to demonstrated mastery. Flags are review leads only; no recommendation or deletion is authorized.'};
fs.mkdirSync(output,{recursive:true});
const write=(name,obj)=>fs.writeFileSync(path.join(output,name),JSON.stringify(obj,null,2));
write('summary.json',info);
for(let i=0;i<16;i++){
 const start=i*4,end=i===15?65:start+4,courseRows=rows.slice(start,end),ids=new Set(courseRows.flatMap(r=>r.profiles.flatMap(p=>p.entries.map(e=>e.id))));
 for(const r of courseRows)for(const p of r.profiles)for(const e of p.entries)for(const h of e.evidence.recent)ids.add(h.id);
 write('L'+String(i+1).padStart(2,'0')+'.json',{info,courseRows,catalogue:Object.fromEntries([...ids].map(id=>[id,catalogue[id]]))});
}
const payload=JSON.stringify({info,rows,catalogue}).replace(/</g,'\\u003c');
const page='<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>QPJB — Audit pédagogique V44</title><style>body{font:15px system-ui;margin:0 auto;max-width:1100px;padding:24px;color:#17233a;background:#f8fafc}h1{font-size:27px}h2{font-size:20px}p{line-height:1.55}.controls{display:flex;gap:12px;flex-wrap:wrap;align-items:center;margin:20px 0}select,input{font:inherit;padding:8px}article{background:white;border:1px solid #d5dce5;border-radius:8px;padding:15px;margin:12px 0}article.flag{border-left:4px solid #b7791f}small,.muted{color:#526075}summary{cursor:pointer;font-weight:600}.hand{font-family:monospace;line-height:1.8}.flags{color:#89550b;font-size:13px}.answer{font-weight:bold;color:#12643f}.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}@media(max-width:650px){.grid{grid-template-columns:1fr}}code{overflow-wrap:anywhere}</style><h1>QPJB — Audit pédagogique des 65 cours</h1><p id="intro"></p><div class="controls"><label>Cours <select id="course"></select></label><label>Profil <select id="profile"></select></label><label><input id="flag" type="checkbox"> Uniquement les alertes</label></div><section id="main"></section><script type="application/json" id="payload">'+payload+'</script><script>(function(){const D=JSON.parse(document.getElementById("payload").textContent),C=document.getElementById("course"),P=document.getElementById("profile"),F=document.getElementById("flag"),M=document.getElementById("main");const E=x=>String(x??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",\'"\':"&quot;"}[c]));const labels={rappel_simple_deja_reussi:"Rappel simple déjà réussi plusieurs fois (hors objectif)",question_identique_deja_reussie:"Question identique déjà réussie",reponse_identique_consecutive:"Même réponse que la précédente",sequence_identique_consecutive:"Même séquence que la précédente",concept_identique_consecutif:"Même concept que la précédente"};document.getElementById("intro").textContent=D.info.occurrences+" occurrences réelles de simulation • "+D.info.profiles.length+" profils • référence "+D.info.commit.slice(0,12)+". Les alertes sont des pistes à examiner, pas des erreurs validées. Les cours 1 à 3 sont protégés.";D.rows.forEach(r=>C.add(new Option("Cours "+r.course+" — "+r.objective,r.course)));D.info.profiles.forEach(p=>P.add(new Option(p,p)));function render(){const r=D.rows[Number(C.value)-1],p=r.profiles.find(p=>p.profile===P.value),entries=p.entries.filter(e=>!F.checked||e.flags.length);M.innerHTML="<h2>Cours "+r.course+(r.protected?" — protégé":"")+"</h2><p>"+E(r.objective)+"</p><details><summary>Objectifs et couverture</summary>"+p.groupCoverage.map(g=>"<p>"+E(g.role)+" — "+E(g.concepts.join(", "))+"<br><small>Correspondance exacte : "+E(g.exact.join(", ")||"aucune")+" ; par concept : "+E(g.byConcept.join(", ")||"aucune")+"</small></p>").join("")+"</details>"+entries.map(e=>{const q=D.catalogue[e.id],a=e.evidence;return "<article class=\\""+(e.flags.length?"flag":"")+"\\"><strong>"+e.position+". "+E(q.id)+"</strong> <small>"+E(e.concept)+" • difficulté "+q.difficulty+" • "+E(e.result)+"</small><p class=\\"flags\\">"+E(e.flags.map(f=>labels[f]).join(" · "))+"</p><div class=\\"grid\\"><div><div class=\\"hand\\">"+q.hand.map((h,i)=>["♠","♥","♦","♣"][i]+" "+E(h.join(" "))).join("<br>")+"</div><p>"+q.h+" H — "+E(q.shape.join("-"))+"</p></div><div><p>"+E(q.auction.join(" / ")||"Ouverture")+"</p><p>"+E(q.context)+"</p><p>Choix : "+E(q.choices.join(" · "))+"</p><p class=\\"answer\\">"+E(q.answer)+"</p><p>"+E(q.explain)+"</p></div></div><details><summary>Historique antérieur et prérequis</summary><p>Décision : "+a.decisionOccurrences+" rencontres ; "+a.autonomousCourseSuccesses+" réussites autonomes en cours, "+a.distinctFamilies+" familles, "+a.distinctCourses+" cours ; "+a.weakOccurrences+" réponses fragiles.</p><p>Correspondance programme : "+E(e.exactRoles.join(", ")||"aucune exacte")+" ; concepts : "+E(e.conceptRoles.join(", ")||"aucune")+"</p><p>"+a.recent.map(h=>E("C"+h.course+(h.review?" (révision)":"")+" "+h.id+" : "+h.result)).join("<br>")+"</p><pre>"+E(JSON.stringify(q.metadata,null,2))+"</pre></details></article>"}).join("")+(entries.length?"":"<p>Aucune alerte automatique sur cette séance. L’analyse pédagogique reste nécessaire.</p>");}C.onchange=P.onchange=F.onchange=render;render();})();</script></html>';
fs.writeFileSync(path.join(output,'QPJB_Audit_V44_65_cours.html'),page);
console.log(JSON.stringify(info,null,2));
