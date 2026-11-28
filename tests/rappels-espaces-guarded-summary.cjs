'use strict';
// A completed matrix is not a pedagogical approval. Reject incomplete evidence.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const profiles=['parfait','moyen','fragile','irregulier','progressif','stayman'],seeds=[47,11,89],variants=['freeStrong','freeMiddle','lateStrong'];
const root=process.argv[2]||'spacing-input';
function walk(p){return fs.readdirSync(p,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(p,e.name)):[path.join(p,e.name)]);}
const files=fs.existsSync(root)?walk(root).filter(p=>/\.json$/.test(p)):[];
const records=new Map();
for(const f of files){const x=JSON.parse(fs.readFileSync(f,'utf8')),b=x.baseline,k=b.profile+'-'+b.seed;
 assert(profiles.includes(b.profile)&&seeds.includes(b.seed)&&!records.has(k),'Unexpected or duplicate report '+k);
 assert.equal(b.events.length,650);assert.equal(b.decks.length,65);assert.equal(x.candidates.length,3);
 assert.deepEqual(x.candidates.map(c=>c.variant),variants);
 for(const c of x.candidates){assert.equal(c.result.events.length,650);assert.equal(c.result.decks.length,65);assert.deepEqual(c.result.decks.slice(0,26),b.decks.slice(0,26));assert.deepEqual(c.missing,b.concepts.filter(id=>!c.result.concepts.includes(id)));for(const k of Object.keys(b.metrics))assert.equal(c.delta[k],c.result.metrics[k]-b.metrics[k]);}
 records.set(k,x);
}
const missing=profiles.flatMap(p=>seeds.map(s=>p+'-'+s)).filter(k=>!records.has(k));
const rows=[...records.values()].flatMap(x=>x.candidates.map(c=>({profile:x.baseline.profile,seed:x.baseline.seed,variant:c.variant,baseCoverage:x.baseline.concepts.length,coverage:c.result.concepts.length,delta:c.delta,warnings:c.warnings})));
const sum=(a,k)=>a.reduce((n,x)=>n+x.delta[k],0);
const summaries=variants.map(variant=>{const a=rows.filter(x=>x.variant===variant),weak=a.filter(x=>x.profile==='fragile');
 return {variant,cases:a.length,coverageLoss:a.filter(x=>x.coverage<x.baseCoverage).length,contrastLoss:a.filter(x=>x.warnings.includes('contrast')).length,casesWithWarnings:a.filter(x=>x.warnings.length).length,onceDelta:sum(a,'once'),over20Delta:sum(a,'over20'),independentTwiceDelta:sum(a,'independentTwice'),worstOnceDelta:a.length?Math.max(...a.map(x=>x.delta.once)):null,worstLongGapDelta:a.length?Math.max(...a.map(x=>x.delta.over20)):null,fragile:weak.map(x=>({seed:x.seed,warnings:x.warnings,delta:x.delta})),warningCounts:Object.fromEntries([...new Set(a.flatMap(x=>x.warnings))].sort().map(w=>[w,a.filter(x=>x.warnings.includes(w)).length]))};});
const out={complete:missing.length===0,missing,profiles:records.size,simulatedAnswers:records.size*2600,summaries,rows,note:'Comparaison de trajectoires synthétiques uniquement, aucune autorisation de production.'};
fs.mkdirSync('spacing-summary',{recursive:true});fs.writeFileSync('spacing-summary/report.json',JSON.stringify(out,null,2)+'\n');
const md=['# Rappels espacés : synthèse','Rapports : '+records.size+'/18 ; réponses simulées : '+out.simulatedAnswers,'Rapports manquants : '+(missing.join(', ')||'aucun'),'','| Variante | Cas | Pertes de couverture | Pertes de contrastes | Cas avec alertes | Δ une séance | Δ intervalles >20 | Δ preuves sur deux séances |','|---|---:|---:|---:|---:|---:|---:|---:|',...summaries.map(s=>'| '+[s.variant,s.cases,s.coverageLoss,s.contrastLoss,s.casesWithWarnings,s.onceDelta,s.over20Delta,s.independentTwiceDelta].join(' | ')+' |'),'','Aucune variante n’est automatiquement validée. Les rapports individuels conservent les alertes et les données de chaque profil.'];
fs.writeFileSync('spacing-summary/report.md',md.join('\n')+'\n');console.log(md.join('\n'));assert.equal(missing.length,0,'Incomplete matrix; partial summary retained');
