'use strict';
// Browser-only presentation. The guided state is supplied read-only;
// all writes are to the separate, versioned recall key.
(function(root){
 const KEY='qpjb-sef-rappels-pilote-01';
 function mount(o){
  const api=root.QPJBOptionalRecallPilot,ex=o.exercises,meta=o.meta;
  if(!api)return null;
  let hash=2166136261;
  for(const ch of JSON.stringify([ex,meta])){hash=Math.imul(hash^ch.charCodeAt(0),16777619)>>>0;}
  const revision='catalogue-'+hash.toString(16);
  let feedback=true,viewSession=null,showChoices=false,error='',hosts=[];
  function read(){
   const raw=localStorage.getItem(KEY);
   return {raw,save:raw===null?api.empty(revision):api.load(raw,revision)};
  }
  function checkGuided(){
   const raw=localStorage.getItem(o.guidedKey);
   if(!raw)throw Error('La progression guidée doit être sauvegardée avant les rappels.');
   const actual=o.api.load(raw),current=o.getState();
   const sig=s=>JSON.stringify([s.completed,s.active,s.journal]);
   if(sig(actual)!==sig(o.api.load(JSON.stringify(current))))throw Error('La progression a changé dans un autre onglet. Recharge cette page.');
   return {raw,current};
  }
  function transact(fn){
   const {raw,current}=checkGuided(),prev=read(),next=prev.save;
   const result=fn(current,next);
   if(result===false||Array.isArray(result)&&!result.length)return false;
   if(localStorage.getItem(KEY)!==prev.raw||localStorage.getItem(o.guidedKey)!==raw)throw Error('Une autre page a changé la sauvegarde. Recharge cette page.');
   localStorage.setItem(KEY,JSON.stringify(next));return true;
  }
  function action(fn){try{error='';fn();}catch(e){error=String(e.message||e);}refresh();}
  const esc=o.escapeHTML;
  function button(host,name,fn){const el=host.querySelector('[data-recall="'+name+'"]');if(el)el.onclick=()=>action(fn);}
  function render(host){
   host.replaceChildren();host.hidden=true;
   const g=o.getState();if(!g||g.active)return;
   let save;
   try{save=read().save;}catch(e){
    host.hidden=false;host.textContent='Rappels facultatifs indisponibles : sauvegarde incompatible ou illisible. Elle reste conservée ; exporte-la avant toute remise à zéro.';
    return;
   }
   const a=save.active,session=g.completed,h=save.history.find(x=>x.session===session);
   if(viewSession!==a?.session){viewSession=a?.session??null;feedback=true;showChoices=false;}
   const shell=(body)=>{host.hidden=false;host.innerHTML='<h3>Rappels espacés (facultatifs)</h3><p>Entraînement hors score, sans changement du parcours ni du niveau.</p>'+body+(error?'<p role="alert">'+esc(error)+'</p>':'');};
   if(a&&a.session!==session){
    shell('<p>Une mini-séance de la séance '+a.session+' est restée inachevée. Tu peux continuer le parcours normalement.</p><button type="button" data-recall="abandon">Abandonner ce rappel</button>');
    button(host,'abandon',()=>{transact((g,s)=>api.abandon(s));});return;
   }
   if(h){if(h.status==='declined')return;
    const correct=h.answers.filter(x=>x.result==='correct').length,autonomous=h.answers.filter(x=>x.result==='correct'&&!x.assisted&&!x.hadFreeError).length;
    shell('<p role="status">Rappels terminés : '+correct+'/'+h.answers.length+' bonnes réponses, dont '+autonomous+' sans propositions.</p>');return;
   }
   if(!a){
    const cards=api.plan(g,save,ex,meta,o.api);if(!cards.length)return;
    shell('<p>'+cards.length+' situations pour revoir des notions déjà abordées.</p><div class="nextrow"><button type="button" class="primary" data-recall="begin">Faire mes rappels</button><button type="button" data-recall="decline">Passer cette fois</button></div>');
    button(host,'begin',()=>{if(transact((g,s)=>api.begin(g,s,ex,meta,o.api))){feedback=false;showChoices=false;viewSession=session;}});
    button(host,'decline',()=>transact((g,s)=>api.decline(g,s)));return;
   }
   const cards=api.resume(g,save,ex);
   if(!cards.length)return;
   const showResult=a.answers.length>0&&(feedback||a.answers.length===cards.length);
   const i=showResult?a.answers.length-1:a.answers.length,q=cards[i],answer=a.answers[i];
   const prompt=o.question(q);
   const title='<p class="meta">Rappel '+(i+1)+' / '+cards.length+'</p>';
   if(showResult){
    shell(title+prompt+'<section class="feedback" aria-live="polite"><strong>'+esc(answer.result==='correct'?'Bonne réponse'+(answer.assisted?' avec propositions':' sans propositions'):answer.result==='skipped'?'Question passée':'Bonne réponse attendue : '+q.answer)+'</strong><p>'+esc(q.answer+' — '+q.explain)+'</p></section><div class="nextrow"><button type="button" data-recall="abandon">Abandonner</button><button class="primary" type="button" data-recall="next">'+(a.answers.length===cards.length?'Terminer les rappels':'Rappel suivant')+'</button></div>');
    button(host,'next',()=>{if(a.answers.length===cards.length)transact((g,s)=>api.finish(g,s));else{feedback=false;showChoices=false;}});
   }else{
    const choices=showChoices?'<div class="answers" role="group" aria-label="Propositions">'+o.sortChoices(q.choices).map(x=>'<button type="button" data-recall-choice="'+esc(x)+'">'+esc(x)+'</button>').join('')+'</div>':'<form data-recall-form autocomplete="off"><label>Ton enchère, sans propositions<input data-recall-input type="text" autocomplete="off" placeholder="Ex. 2C, 1SA, Passe" enterkeyhint="done"></label><button type="submit" class="primary">Valider</button></form><button type="button" data-recall="choices">Voir les propositions</button>';
    shell(title+prompt+choices+'<div class="nextrow"><button type="button" data-recall="abandon">Abandonner</button><button type="button" data-recall="skip">Passer</button></div>');
    const record=(choice,options)=>{if(!transact((g,s)=>api.record(g,s,ex,i,choice,options)))throw Error('Réponse non enregistrée.');feedback=true;showChoices=false;};
    const form=host.querySelector('[data-recall-form]');if(form)form.onsubmit=e=>{e.preventDefault();const raw=form.querySelector('input').value;action(()=>{const choice=o.normalizeBid(raw)||q.choices.find(x=>x.trim().toLowerCase()===raw.trim().toLowerCase());if(!choice)throw Error('Saisis une enchère valide ou affiche les propositions.');record(choice);});};
    button(host,'choices',()=>{showChoices=true;});
    for(const el of host.querySelectorAll('[data-recall-choice]'))el.onclick=()=>action(()=>record(el.dataset.recallChoice,{assisted:true}));
    button(host,'skip',()=>record(null,{skipped:true}));
   }
   button(host,'abandon',()=>{if(root.confirm('Abandonner cette mini-séance facultative ?'))transact((g,s)=>api.abandon(s));});
  }
  function refresh(){hosts=hosts.filter(h=>h.isConnected);for(const h of hosts){try{render(h);}catch(e){h.hidden=false;h.textContent='Rappels indisponibles : '+String(e.message||e);}}o.resize?.();}
  function attach(host){if(host&&!hosts.includes(host))hosts.push(host);refresh();}
  root.addEventListener('storage',e=>{if(e.key===KEY||e.key===o.guidedKey)refresh();});
  return {attach,refresh,revision};
 }
 root.QPJBOptionalRecallUI=Object.freeze({mount,key:KEY});
})(window);
