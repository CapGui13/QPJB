'use strict';
// Build a diagnostic preview from a single checked-out revision. No production files are changed.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),cp=require('node:child_process');
const [root='.',out='preview',version='V41']=process.argv.slice(2);
assert(/^V(?:41|42|44|45|47|48|50|51)$/.test(version));
const commit=cp.execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
assert(/^[a-f0-9]{40}$/.test(commit));
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const sources={};
const read=p=>{const s=fs.readFileSync(path.join(root,p),'utf8');sources[p]=hash(s);return s;};
let html=read('quizz.html');
html=html.replace(/<script src="\.\/([^"?]+)[^"]*"\s*><\/script>/g,(_,p)=>'<script>\n'+read(p).replace(/<\/script/gi,'<\\/script')+'\n</script>');
html=html.replace(/<link rel="stylesheet" href="\.\/([^"?]+)[^"]*"\s*>/g,(_,p)=>'<style>\n'+read(p).replace(/<\/style/gi,'<\\/style')+'\n</style>');
assert(sources['quizz-parcours.js']&&sources['quizz-revisions-v17.js'],'required engines not embedded');
assert(!/<script\b[^>]*\bsrc\s*=/i.test(html),'remaining external script');
assert(!/<link\b[^>]*href=["']\.\//i.test(html),'remaining local stylesheet or link');
// Optional online fonts are deliberately removed from the offline preview.
html=html.replace(/<link\b[^>]*href="https:\/\/fonts\.(?:googleapis|gstatic)\.com[^"]*"[^>]*>/gi,'');
// V51 is a candidate-only HTML. The production quizz.html stays unchanged.
if(version==='V51'){
 const marker='return {difficultyV37:true,difficultyV37Calendar:true,editorialS1V5:';
 const activeMarker='return {v50Curriculum:true,v50Spacing:true,difficultyV37:true,difficultyV37Calendar:true,editorialS1V5:';
 if(html.split(marker).length===2)html=html.replace(marker,activeMarker);
 else assert(html.split(activeMarker).length===2,'missing unique V51 UI options');
 sources['@previewOptions']=hash('v50Curriculum:true,v50Spacing:true');
}
const fingerprint=hash(JSON.stringify(sources));
const label='QPJB '+version+' TEST | '+commit.slice(0,12)+' | moteur '+fingerprint.slice(0,12);
assert(/<title>[^<]+<\/title>/.test(html)&&/<body(?:\s[^>]*)?>/i.test(html));
html=html.replace(/<title>[^<]+<\/title>/,'<title>'+label+'</title>');
html=html.replace(/<body(?:\s[^>]*)?>/i,m=>m+'<div id="qpjb-build-identification" style="position:fixed;right:4px;bottom:4px;z-index:9999;font:11px monospace;background:#fff;color:#222;border:1px solid #999;padding:3px;pointer-events:none">'+label+'</div>');
fs.mkdirSync(out,{recursive:true});
const name='QPJB_'+version+'_TEST_'+commit.slice(0,12)+'.html';
fs.writeFileSync(path.join(out,name),html);
fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify({version,commit,fingerprint,htmlSha256:hash(html),file:name,sources},null,2));
console.log(label);
