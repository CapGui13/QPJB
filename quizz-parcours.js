/* #506 — T alone: browser bootstrap, original CommonJS engine unchanged except atomic selection hook. */
if(typeof window!=='undefined'){
(function(){
const baseModule={exports:{}};
(function(module,exports,window){
/* QPJB #423 — sélection uniquement ; aucune mutation ni ordre. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.QPJBCoherenceM4=api;
})(typeof window==='undefined'?null:window,function(){
  'use strict';
  const schema='QPJB_COHERENCE_M4_V1';
  const CORE=new Set(['ouv.passe','ouv.mineure','ouv.majeure','ouv.sa1','mineur.base','majeur.base','majeur.soutien','sa1.seuil','red.base']);
  const natural=new Set(['ouv.majeure','mineur.base','mineur.soutien','majeur.base','majeur.soutien','red.base','red.bicolore','second.base','intervenir.base','apres_inter.base','reponse_inter.base','reveil.base','apres_fit.base','barrage.ouverture','barrage.reponse']);
  const norm=x=>String(x??'').replace(/[\uFE0E\uFE0F]/g,'').trim().replace(/\s+/g,' ');
  const family=q=>String(q?.caseFamily||q?.id||'');
  function features(q,m){
    if(!q||!m?.concept||!Array.isArray(q.auction)||!Array.isArray(q.shape)||q.shape.length!==4||!q.shape.every(Number.isInteger)||!Number.isInteger(q.h))return null;
    const c=m.concept,a=norm(q.answer),shape=q.shape;
    if(!a)return null;
    const sequence=q.auction.map(norm).concat(a).join('|');
    const variants=[{seq:sequence,shape:shape.slice()}];
    // Miroirs structurels seulement. Jamais normaliser une enchère codée.
    if(natural.has(c))for(let mask=1;mask<4;mask++){
      const sh=shape.slice();
      if(mask&1)[sh[0],sh[1]]=[sh[1],sh[0]];
      if(mask&2)[sh[2],sh[3]]=[sh[3],sh[2]];
      variants.push({seq:sequence.replace(/[♥♠♣♦]/g,k=>({'♥':mask&1?'♠':'♥','♠':mask&1?'♥':'♠','♣':mask&2?'♦':'♣','♦':mask&2?'♣':'♦'})[k]),shape:sh});
    }
    variants.sort((x,y)=>x.seq<y.seq?-1:x.seq>y.seq?1:x.shape.join(',').localeCompare(y.shape.join(',')));
    let decision=c+'|'+variants[0].seq,distribution=variants[0].shape.join('-'),force=String(q.h);
    if(c==='ouv.passe'){
      // Ne pas confondre main franchement faible et frontière 11 H.
      force=q.h<=5?'0–5':q.h<=8?'6–8':q.h<=10?'9–10':'11+';
      distribution=shape.slice().sort((x,y)=>y-x).join('-');
    }else if(c==='ouv.mineure'){
      // L'égalité 3–3 / 4–4 et le choix de la plus longue sont des contrastes, pas des miroirs.
      decision=c+'|'+a+'|'+(shape[2]===shape[3]?'egalite-'+shape[2]:'longueur');
    }else if(c==='ouv.sa1'||c==='ouv.sa2'||c==='sa1.seuil'||c==='sa2.seuil'){
      distribution=shape.slice().sort((x,y)=>y-x).join('-');
    }
    return {decision,force,distribution,near:decision+'|'+force+'|'+distribution,criterion:decision+'|'+force};
  }
  const clean=a=>a?.result==='correct'&&!a.assisted&&!a.hadFreeError;
  function rank(ctx={}){
    if(!ctx||!Number.isInteger(ctx.session)||ctx.session<1||!Array.isArray(ctx.candidates)||!ctx.metadataById||ctx.history?.active)return [];
    const {session,metadataById:meta,category}=ctx;
    if(ctx.forcedReason==='rappel_erreur_aide')return [];
    const selected=(ctx.selected||[]).map(x=>x?.exercise||x).filter(Boolean);
    const chosen=selected.map(q=>({q,f:features(q,meta[q.id])})).filter(x=>x.f);
    const lookup=new Map((ctx.exercises||[]).map(q=>[q.id,q]));
    for(const q of ctx.candidates)if(q?.id)lookup.set(q.id,q);
    const recent=[],last=new Map();
    for(const e of ctx.history?.journal||[]){
      if(e.mode!=='parcours'||!Number.isInteger(e.session)||e.session>=session)continue;
      for(const a of e.answers||[]){
        const q=lookup.get(a.id),m=q&&meta[q.id];if(!m)continue;
        last.set(m.concept,Math.max(last.get(m.concept)||0,e.session));
        if(session-e.session<=2&&clean(a)){
          const f=features(q,m);if(f)recent.push({q,f,age:session-e.session});
        }
      }
    }
    // Une entrée ancienne atteste au plus une exposition datée, pas une réussite.
    for(const [id,r] of Object.entries(ctx.history?.entries||{})){
      const m=meta[id],s=r?.assessment?.lastSession;
      if(m&&Number.isInteger(s)&&s>=0&&s+1<session)last.set(m.concept,Math.max(last.get(m.concept)||0,s+1));
    }
    const ids=new Set(),out=[];
    for(const q of ctx.candidates){
      if(!q?.id||ids.has(q.id))continue;ids.add(q.id);
      const m=meta[q.id],f=features(q,m);if(!f)continue;
      let delta=0;const why=[];
      const same=chosen.filter(x=>x.f.decision===f.decision);
      if(same.some(x=>x.f.near===f.near)){delta-=32;why.push('même décision, force et distribution proches dans la séance')}
      else if(same.some(x=>x.f.criterion===f.criterion)){delta-=18;why.push('même décision et zone de force dans la séance')}
      else if(same.length){delta-=5;why.push('même décision mais contraste de force')}
      if(same.length&&same.every(x=>x.f.force!==f.force)){delta+=8;why.push('variation de force pour le même critère')}
      if(category!=='weakness'){
        const r=recent.filter(x=>x.f.near===f.near&&family(x.q)!==family(q));
        if(r.length){delta-=r.some(x=>x.age===1)?12:6;why.push('variante proche réussie sans aide récemment')}
      }
      // Le rappel fondamental ne concerne que la maintenance, jamais une découverte.
      // Bonus interconcept uniquement sur un plan explicite et sans rappel du même concept déjà choisi.
      const objective=ctx.objective;
      const allowed=Array.isArray(objective?.concepts)?objective.concepts:[];
      const gap=last.has(m.concept)?session-last.get(m.concept):0;
      if(category==='maintenance'&&CORE.has(m.concept)&&allowed.includes(m.concept)&&gap>=7&&!chosen.some(x=>meta[x.q.id]?.concept===m.concept)){
        delta+=Math.min(12,gap-5);why.push('rappel fondamental ancien autorisé par le plan');
      }
      // Aucun changement de preuve, de famille, de difficulté ou d'éligibilité.
      out.push({id:q.id,delta:Math.max(-44,Math.min(12,delta)),reason:why.join(' ; ')||'aucun signal de proximité ou dette autorisée'});
    }
    return out;
  }
  return Object.freeze({schema,features,rank});
});

})(baseModule,baseModule.exports,undefined);
const rankModule={exports:{}};
(function(module,exports,require){
'use strict';
// #446: experimental, no production activation. L = within-deck contrasts;
// R = clean recent repetition. Exact native stratum checked by the adapter.
const base=require('./quizz-coherence-m4-diversite.js');
const family=q=>String(q?.caseFamily||q?.id||'');
const clean=a=>a?.result==='correct'&&a.assisted===false&&a.hadFreeError===false;
const protectedConcept=new Set(['ouv.passe','ouv.mineure','majeur.soutien']);
const metaKey=m=>JSON.stringify([m?.concept,m?.stage,m?.minSession,m?.requires]);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function rank(ctx={}){
 const {session,category,metadataById:meta={},baselineId,policy='L'}=ctx;
 if(!Number.isInteger(session)||session<3||session>20||ctx.history?.active||ctx.forcedReason||
 !['discovery','maintenance'].includes(category)||!['L','R','T'].includes(policy))return [];
 const candidates=ctx.candidates||[],lookup=new Map((ctx.exercises||[]).map(q=>[q.id,q]));
 for(const q of candidates)lookup.set(q.id,q);
 const old=lookup.get(baselineId),m=meta[baselineId],f=base.features(old,m);
 if(!f||protectedConcept.has(m.concept)||old.difficulty>3)return [];
 const rest=(ctx.selected||[]).map(x=>x.exercise||x),local=rest.map(q=>base.features(q,meta[q.id])).filter(Boolean);
 const journal=(ctx.history?.journal||[]).filter(e=>e.mode==='parcours'&&e.session>=session-2&&e.session<session);
 if(journal.length!==2||new Set(journal.map(e=>e.session)).size!==2||journal.some(e=>e.answers?.length!==10))return [];
 const history=journal.flatMap(e=>e.answers).map(a=>({a,q:lookup.get(a.id)}));
 if(history.some(x=>!x.q))return [];
 const relevant=history.filter(x=>meta[x.q.id]?.concept===m.concept);
 // Never displace a local consolidation of a failed or assisted concept.
 if(relevant.some(x=>!clean(x.a)))return [];
 const past=relevant.map(x=>base.features(x.q,meta[x.q.id])).filter(Boolean);
 const count=(arr,v)=>arr.filter(x=>x.near===v.near).length;
 // T: evidence-wide guard and same-family substitution. A new ID may still
 // affect future trajectories; the S180 gate is unchanged.
 if(policy==='T'&&!history.every(x=>clean(x.a)))return [];
 const repeated=policy==='L'?count(local,f):policy==='R'?count(past,f):count(local,f)+count(past,f);
 if(!repeated)return [];
 // R only with a real independent success on the same decision. L can
 // contrast a first discovery within a complete deck (no invented mastery).
 if(policy==='R'&&!past.some(x=>x.decision===f.decision))return [];
 const used=new Set(rest.map(family)),out=[];
 for(const q of candidates){
  const v=base.features(q,meta[q.id]);
  if(!v||q.id===old.id||used.has(family(q))||q.theme!==old.theme||q.difficulty!==old.difficulty||
  q.answer!==old.answer||!same(q.auction,old.auction)||metaKey(meta[q.id])!==metaKey(m)||v.decision!==f.decision)continue;
  const localGain=count(local,f)-count(local,v),recentGain=count(past,f)-count(past,v);
  // A real force or shape contrast, not a new hand alone. Do not trade
  // a local repetition against a recent repetition (or vice versa).
  if(policy==='T'&&family(q)!==family(old))continue;
  if(v.near===f.near||localGain<0||recentGain<0||(policy==='L'?localGain:policy==='R'?recentGain:localGain+recentGain)<=0)continue;
  out.push({id:q.id,delta:Math.min(24,8*(localGain+recentGain)),reason:policy==='T'?'contraste au sein de la même famille après deux séances autonomes':policy==='L'?'contraste de force/distribution dans une décision répétée du deck':'contraste de force/distribution après réussite autonome récente',localGain,recentGain});
 }
 return out.sort((a,b)=>b.delta-a.delta||a.id.localeCompare(b.id));
}
module.exports=Object.freeze({schema:'QPJB_M4P_A_V1',rank});

})(rankModule,rankModule.exports,function(name){if(name!=="./quizz-coherence-m4-diversite.js")throw Error(name);return baseModule.exports;});
window.QPJB_M4P_A=rankModule.exports;
})();
/* Reprise 6 D — T seule. Extrait du choix atomique #505, sans autre politique.
 * La logique T est inchangée; aucune activation par ce fichier. */
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./quizz-coherence-m4p-a-rank.js'));
 else root.QPJBReprise6D=factory(root.QPJB_M4P_A);
})(typeof window==='undefined'?globalThis:window,function(T){
'use strict';
const schema='QPJB_COORDINATOR_ATOMIC_V1';
const clean=a=>a?.result==='correct'&&a.assisted===false&&a.hadFreeError===false;
const family=q=>String(q.caseFamily||q.id);
const c=(ctx,q)=>ctx.metadataById[q.id]?.concept;
function choose(ctx){
 const mode='T';
 const {session:s,history:h,selected,slots}=ctx;
 if(!Number.isInteger(s)||s<3||s>65||h?.active||selected.length!==10)return null;
 const rows=(h.journal||[]).filter(r=>r.mode==='parcours'&&r.session<s&&r.answers?.length===10);
 const recent=rows.filter(r=>r.session>=s-2);
 const autonomous=recent.length===2&&new Set(recent.map(r=>r.session)).size===2&&recent.every(r=>r.answers.every(clean));
 const exposed=new Set(rows.flatMap(r=>r.answers.map(a=>a.id)));
 const proposals=[];
 for(const slot of slots){
  const old=selected[slot.index]?.exercise;
  if(!old||old!==slot.baseline||!['nouveau_qcm','rappel_nouvelle_situation'].includes(selected[slot.index].reason))continue;
  const rest=selected.filter((_,i)=>i!==slot.index),used=new Set(rest.map(v=>family(v.exercise)));
  const base=slot.rows.find(x=>x.q===old);if(!base)continue;
  const rows=slot.rows.filter(x=>x.q===old||!used.has(family(x.q))&&!rest.some(v=>v.exercise.id===x.q.id));
  const emit=(x,reason,gain)=>proposals.push({index:slot.index,id:x.q.id,oldId:old.id,concept:c(ctx,x.q),oldConcept:c(ctx,old),cost:base.v-x.v,reason,gain,mode});
  if(mode==='T'&&s<=20&&T){
   const ranked=T.rank({...ctx,category:slot.category,priority:slot.priority,baselineId:old.id,selected:rest,candidates:rows.filter(x=>x.key===base.key&&x.v===base.v).map(x=>x.q),policy:'T'});
   for(const v of ranked){const x=rows.find(x=>x.q.id===v.id&&x.key===base.key&&x.v===base.v);if(x)emit(x,v.reason,v.localGain+v.recentGain)}
   continue;
  }
 }
 return proposals.sort((a,b)=>b.gain-a.gain||a.cost-b.cost||a.index-b.index||a.id.localeCompare(b.id))[0]||null;
}

return Object.freeze({schema,mode:'T',choose});
});


}
/* QPJB — parcours algorithmique V1.10 : preuves de maîtrise séparées des entraînements, sans IA ni API. */
(function(root,factory){
  let prerequis=root?.QPJBPrerequis,sessionPlan=root?.QPJBSessionPlan,durable=root?.QPJBDurableIntegration;
  if(typeof module!=='undefined'&&module.exports){
    try{prerequis=require('./quizz-prerequis.js')}
    catch(err){if(err.code!=='MODULE_NOT_FOUND'||!String(err.message).includes("'./quizz-prerequis.js'"))throw err;}
    sessionPlan=require('./quizz-session-plan.js');
    durable=require('./quizz-durable-integration.js');
  }
  if(!sessionPlan||sessionPlan.schema!=='QPJB_SESSION_PLAN_V1')throw Error('QPJB session plan unavailable');
  if(root?.document&&!sessionPlan.pedagogyReady)throw Error('QPJB pedagogical modules unavailable');
  const api=factory(prerequis,sessionPlan,durable);
  // A network/cache mix must not run this revision with an older quiz page.
  // CommonJS and isolated engine fixtures do not load through a script tag.
  if(root?.document?.currentScript?.src&&/quizz-parcours\.js(?:\?|$)/.test(root.document.currentScript.src)){
    const pageRevision=root.document.querySelector('meta[name="qpjb-catalogue-revision"]')?.content;
    if(!api.audit3000Revision||pageRevision!==api.audit3000Revision){
      const warn=()=>{
        if(!root.document.body)return;
        const message=root.document.createElement('p');message.setAttribute('role','alert');
        message.textContent='Mise à jour QPJB incomplète. Reconnectez-vous et rechargez cette page. Votre progression n’a pas été modifiée.';
        root.document.body.prepend(message);
      };
      if(root.document.body)warn();else root.document.addEventListener('DOMContentLoaded',warn,{once:true});
      throw Error('Incompatible QPJB page, metadata and engine revisions');
    }
  }
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root){
    root.QPJBParcours=api;
    // Le gros fichier quizz.html reste intact : la restauration se greffe
    // uniquement à côté du bouton d'export de la V1.
    if(root.document){
      const setupImport=()=>{
        const exportButton=root.document.getElementById('progress-export');
        if(!exportButton||root.document.getElementById('progress-import'))return;
        const button=root.document.createElement('button');
        button.id='progress-import';button.type='button';
        button.textContent='Importer une sauvegarde (JSON)';
        const input=root.document.createElement('input');
        input.type='file';input.id='progress-import-file';
        input.accept='.json,application/json';input.hidden=true;
        exportButton.insertAdjacentElement('afterend',button);
        button.insertAdjacentElement('afterend',input);
        // Explain the revision before a returning learner sees different
        // mastery indicators. Read-only here; the existing save path persists
        // the complete revised state including its archive.
        try{
          const migrated=api.load(root.localStorage.getItem('qpjb-sef-parcours-01'));
          if(migrated.audit3000Archive){
            const notice=root.document.createElement('p');
            notice.id='progress-audit3000-notice';
            notice.textContent='Mise à jour des QCM : vos séances terminées et anciennes réponses sont conservées dans la sauvegarde. Certaines preuves de maîtrise concernées par les corrections doivent être validées à nouveau.';
            input.insertAdjacentElement('afterend',notice);
          }
        }catch(_){/* storage unavailable: keep the existing import controls */}
        button.addEventListener('click',()=>input.click());
        input.addEventListener('change',async()=>{
          const file=input.files&&input.files[0];
          if(!file)return;
          const status=root.document.getElementById('progress-export-status');
          try{
            if(file.size>5_000_000)throw Error('Fichier trop volumineux (5 Mo maximum).');
            const restored=api.importProgress(await file.text());
            const key='qpjb-sef-parcours-01';
            const oldRaw=root.localStorage.getItem(key);
            const current=api.load(oldRaw);
            const msg='Restaurer '+restored.completed+' séance(s) terminée(s) à la place de '+
              current.completed+' ? Une copie locale de la progression actuelle sera conservée. '+
              'Le Quiz SEF classique ne sera pas modifié.';
            if(!root.confirm(msg)){
              if(status)status.textContent='Import annulé : progression actuelle conservée.';
              return;
            }
            // Pas de remplacement destructeur : enregistrer d'abord l'ancien état.
            if(oldRaw!==null){
              const backup=key+'-avant-import-'+new Date().toISOString().replace(/[:.]/g,'-');
              root.localStorage.setItem(backup,oldRaw);
            }
            root.localStorage.setItem(key,JSON.stringify(restored));
            if(status)status.textContent='Sauvegarde restaurée. Rechargement du parcours…';
            root.location.reload();
          }catch(err){
            if(status)status.textContent='Import refusé : '+String(err.message||err);
          }finally{input.value='';}
        });
      };
      if(root.document.readyState==='loading')
        root.document.addEventListener('DOMContentLoaded',setupImport,{once:true});
      else setupImport();
    }
  }
})(typeof window!=='undefined'?window:null,function factory(prerequis,sessionPlan,durable){
  'use strict';
  const VERSION=1;
  // Métadonnées de sélection purement descriptives : aucun changement des
  // poids, de l'éligibilité, de la notation ou des corrigés.
  const SELECTION_REASONS=[
    'equilibre_ouvertures','nouveau_qcm','rappel_erreur_aide',
    'rappel_nouvelle_situation','rappel_question','complement_catalogue','renforcement_lacune','transfert_contexte',
    'contraste_v39','pertinence_v40','rappel_transfert_v40','couverture_v47','report_v47','preparation_v47','pertinence_v48','contraste_v48'
  ];
  const validSelection=(item,id)=>item&&item.id===id&&
    ['nouveau','revision'].includes(item.kind)&&SELECTION_REASONS.includes(item.reason);
  const ROADMAP=[
    ['ouv',0],['majeur',1],['mineur',1],['sa',3],['red',4],
    ['second',6],['stayman',7],['apres_fit',8],['intervenir',10],
    ['contre',12],['reponse_inter',13],['apres_inter',14],
    ['barrage',17],['reveil',19],['roudi',22],['drury',24],
    ['fortes',26],['forcing',28],['multilandy',32],
    ['rubensohl',34],['michaels',36],['chelem',39]
  ];
  const INTRO=Object.fromEntries(ROADMAP);
  const family=x=>String(x.caseFamily||x.id);
  // La bonne enchère est déjà validée dans le catalogue : on n'infère rien
  // de la main. Une même réponse correcte répétée n'est pas une nouvelle notion.
  const bid=x=>String(x.answer||'').replace(/[\uFE0E\uFE0F\s]/g,'').trim();
  // Empreinte contextuelle tirée exclusivement des QCM déjà validés.
  const opener=x=>{
    const first=Array.isArray(x.auction)?String(x.auction[0]||''):'';
    const m=first.match(/:\s*([1-7](?:SA|[♣♦♥♠])|Passe|Contre|Surcontre)/);
    return m?m[1]:'';
  };
  const context=x=>x.theme+'|'+opener(x);
  const situation=x=>context(x)+'|'+bid(x);

  // Taxonomie volontairement prudente : on ne déduit pas une règle pédagogique
  // d'un commentaire libre. Les 903 cas catégorisés sont déterminés par
  // l'ouverture visible et le type d'enchère attendue (seulement à l'ouverture).
  const MICRO_LABELS={
    'ouv:passe':'Décider de passer',
    'ouv:mineure':'Choisir une ouverture mineure',
    'ouv:majeure':'Choisir une ouverture majeure',
    'ouv:sa':'Choisir une ouverture à Sans-Atout',
    'mineur:1♣':'Répondre à 1♣','mineur:1♦':'Répondre à 1♦',
    'majeur:1♥':'Répondre à 1♥','majeur:1♠':'Répondre à 1♠',
    'sa:1SA':'Répondre à 1SA','sa:2SA':'Répondre à 2SA',
    'red:mineure':'Redemander après une ouverture mineure',
    'red:majeure':'Redemander après une ouverture majeure',
    'second:mineure':'Deuxième enchère après une mineure',
    'second:majeure':'Deuxième enchère après une majeure',
    'intervenir:mineure':'Intervenir sur une ouverture mineure',
    'intervenir:majeure':'Intervenir sur une ouverture majeure',
    'intervenir:barrage':'Intervenir sur un deux faible',
    'contre:mineure':'Enchérir après un contre sur une mineure',
    'contre:majeure':'Enchérir après un contre sur une majeure',
    'contre:barrage':'Enchérir après un contre sur un deux faible',
    'apres_inter:mineure':'Répondre après intervention sur une mineure',
    'apres_inter:majeure':'Répondre après intervention sur une majeure',
    'reveil:mineure':'Réveiller après une ouverture mineure',
    'reveil:majeure':'Réveiller après une ouverture majeure',
    'reveil:barrage':'Réveiller après une ouverture au palier de deux'
  };

  // V1.4 : second niveau de suivi, distinct des micro-contextes V1.3.
  // Liste d'IDs figée après audit des justifications éditoriales. Un ID seul
  // ne suffit pas : rubrique et justification doivent toujours correspondre.
  const AXIS_LABELS={
    fit:'Reconnaissance et recherche du fit',
    force:'Évaluation de la force',
    palier:'Choix du palier'
  };
  const AXIS_AUDIT=[
    // Visa global 24/11 : huit motifs individualisés, 105 associations inchangées.
    ["fit","majeur","Soutien simple sur ouverture majeure",["SEF-026-3","SEF-026-1","SEF-027-2","SEF-027-1","SEF-N049-1","SEF-N049-3","SEF-N050-2","SEF-N050-1","SEF-N054-1","SEF-N055-2","SEF-N055-1"]],
    ["fit","mineur","Soutien mineur : différence entre main régulière et main avec singleton.",["SEF-V412-014","SEF-V412-015"]],
    ["fit","mineur","Choisir le soutien mineur faible à 2♣ avec une courte.",["SEF-020-1"]],
    ["fit","mineur","Soutien mineur simple : intégrer le singleton et le seuil de force.",["SEF-N031-2"]],
    ["fit","roudi","Déclencher le Roudi pour rechercher un fit 5-3",["SEF-V4-073-1","SEF-V4-085-3","SEF-V4-091-3"]],
    ["fit","roudi","Déclencher le Roudi à 2♣ avec cinq Piques et une force invitante.",["SEF-V4-079-3"]],
    ["fit","drury","Employer le Drury après un Passe d’entrée et un fit",["SEF-V4-104-1"]],
    ["fit","drury","Déclencher le Drury après Passe d'entrée avec quatre atouts et une force constructive.",["SEF-V4-098-1"]],
    ["fit","reponse_inter","Reconnaître le fit 5-3 après l’intervention du partenaire.",["SEF-V49-032"]],
    ["force","sa","Calcul élémentaire de la zone de manche face à Sans-Atout",["SEF-031-2","SEF-031-1","SEF-032-1","SEF-033-1","SEF-033-2","SEF-041-2","SEF-041-1","SEF-N088-3","SEF-N088-1","SEF-N089-2","SEF-N089-1","SEF-N090-1","SEF-N091-3","SEF-N091-1","SEF-N092-1","SEF-N092-2","SEF-N093-1","SEF-N093-3","SEF-N097-3","SEF-N097-1","SEF-N098-1","SEF-N098-2","SEF-N099-2","SEF-N099-1","SEF-N100-3","SEF-N100-2"]],
    ["force","apres_fit","Refuser tout espoir de manche avec l’ouverture minimale",["SEF-V4-001-1","SEF-V4-003-3","SEF-V4-013-3","SEF-V4-015-3"]],
    ["force","apres_fit","Apprécier une main non minimale pour proposer la manche",["SEF-V4-002-1","SEF-V4-004-1","SEF-V4-014-1","SEF-V4-016-2"]],
    ["force","apres_fit","Réévaluer la force avec une courte et un fit établi",["SEF-V4-007-1","SEF-V4-007-2","SEF-V4-008-1","SEF-V4-019-1","SEF-V4-020-1","SEF-V4-020-3"]],
    ["force","drury","Reconnaître le seuil exact du Drury : 10 HLD ne suffisent pas",["SEF-V4-097-1","SEF-V4-103-1"]],
    ["palier","second","Choix du contrat partiel après la redemande de l’ouvreur",["SEF-052-3","SEF-052-1","SEF-053-2","SEF-053-3","SEF-054-1","SEF-054-2","SEF-055-3","SEF-055-2","SEF-N134-1","SEF-N134-3","SEF-N135-3","SEF-N136-1","SEF-N137-1","SEF-N138-1","SEF-N138-2","SEF-N141-2","SEF-N142-1","SEF-N142-3","SEF-V44-025"]],
    ["palier","apres_fit","Déterminer le bon niveau après découverte du fit",["SEF-V4-012-1","SEF-V4-024-2"]],
    ["palier","apres_fit","Accepter 2SA essai généralisé avec un soutien majeur maximum.",["SEF-V4-010-1"]],
    ["palier","apres_fit","Évaluer le haut de zone du soutien sur 2SA essai après 1♠–2♠.",["SEF-V4-022-3"]],
    ["palier","apres_fit","Distinguer le barrage d’une proposition de manche",["SEF-V4-006-2","SEF-V4-018-1"]],
    ["palier","apres_fit","Distinguer 3♥ préventif de 2SA essai après un fit majeur.",["SEF-V4-005-2"]],
    ["palier","apres_fit","Reconnaître le barrage à 3♠ après 1♠–2♠, distinct d'un essai.",["SEF-V4-017-2"]],
    ["palier","apres_fit","Après 1♥–2♥–2SA, refuser l'essai généralisé avec un soutien minimum de 6 HLD.",["SEF-V4-009-1"]],
    ["palier","apres_fit","Distinguer soutien minimum et acceptation de manche après 1♥–2♥–2SA.",["SEF-V4-011-1"]],
    ["palier","apres_fit","Refuser un essai généralisé de manche avec un fit Pique minimum de 6 HLD.",["SEF-V4-021-1"]],
    ["palier","apres_fit","Ne pas confondre honneurs épars et soutien suffisant pour accepter la manche après 2SA d'essai.",["SEF-V4-023-3"]],
    ["palier","reveil","Distinguer un réveil à saut ou au palier de deux",["SEF-V4-053-4","SEF-V4-054-2","SEF-V4-070-2","SEF-V4-071-2","SEF-V4-072-3"]],
    ["palier","barrage","Évaluer la longueur et la qualité d’un barrage au palier de 3",["SEF-V3-099-3","SEF-V3-099-1","SEF-V3-100-4","SEF-V44-046","SEF-V44-047"]]
  ];
  const AXIS_BY_ID=Object.create(null);
  for(const [axis,theme,reason,ids] of AXIS_AUDIT){
    for(const id of ids)AXIS_BY_ID[id]={axis,theme,reason};
  }
  function axisKey(x){
    const proof=x&&AXIS_BY_ID[x.id];
    return proof&&x.theme===proof.theme&&x.difficultyReason===proof.reason
      ?proof.axis:null;
  }
  function axisWeaknesses(state,max=1){
    return Object.entries(state.axes||{})
      .filter(([key,r])=>Object.hasOwn(AXIS_LABELS,key)&&r&&r.score<=-2&&r.attempts>=2)
      .sort((a,b)=>a[1].score-b[1].score||
        a[1].lastSession-b[1].lastSession||a[0].localeCompare(b[0]))
      .slice(0,Math.max(0,Math.min(3,max)))
      .map(([key,r])=>({key,label:AXIS_LABELS[key],score:r.score}));
  }
  function auctionBid(x,role){
    const bids=Array.isArray(x.auction)?x.auction:[];
    for(const raw of bids){
      const str=String(raw||'');
      if(!str.startsWith(role))continue;
      const match=str.slice(role.length).match(/^\s*:\s*([1-7](?:SA|[♣♦♥♠]))/);
      if(match)return match[1];
    }
    return '';
  }
  const colorOf=b=>/[♣♦]$/.test(b)?'mineure':/[♥♠]$/.test(b)?'majeure':'';
  function microKey(x){
    const t=x.theme,partner=auctionBid(x,'Partenaire'),
      own=auctionBid(x,'Vous'),other=auctionBid(x,'Adversaire');
    let key=null;
    if(t==='ouv'){
      const answer=bid(x);
      if(answer==='Passe')key='ouv:passe';
      else if(/^1[♣♦]$/.test(answer))key='ouv:mineure';
      else if(/^1[♥♠]$/.test(answer))key='ouv:majeure';
      else if(answer==='1SA'||answer==='2SA')key='ouv:sa';
    }else if(t==='mineur'&&/^1[♣♦]$/.test(partner))key='mineur:'+partner;
    else if(t==='majeur'&&/^1[♥♠]$/.test(partner))key='majeur:'+partner;
    else if(t==='sa'&&/^[12]SA$/.test(partner))key='sa:'+partner;
    else if(t==='red'&&/^1[♣♦♥♠]$/.test(own))key='red:'+colorOf(own);
    else if(t==='second'&&/^1[♣♦♥♠]$/.test(partner))key='second:'+colorOf(partner);
    else if((t==='intervenir'||t==='contre'||t==='reveil')&&/^[12][♣♦♥♠]$/.test(other))
      key=t+':'+(other[0]==='2'?'barrage':colorOf(other));
    else if(t==='apres_inter'&&/^1[♣♦♥♠]$/.test(partner))
      key=t+':'+colorOf(partner);
    return key&&Object.hasOwn(MICRO_LABELS,key)?key:null;
  }
  function weaknesses(state,max=2){
    const records=state.micros||{};
    return Object.entries(records)
      .filter(([k,v])=>Object.hasOwn(MICRO_LABELS,k)&&v&&v.score<=-2&&v.attempts>=2)
      .sort((a,b)=>a[1].score-b[1].score||a[1].lastSession-b[1].lastSession||a[0].localeCompare(b[0]))
      .slice(0,Math.max(0,Math.min(5,max)))
      .map(([key,v])=>({key,label:MICRO_LABELS[key],score:v.score}));
  }
  const int=(x,fallback=0)=>Number.isInteger(x)&&x>=0?x:fallback;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  // Les entrées suivent la DERNIÈRE pratique, le champ assessment suit la
  // DERNIÈRE preuve d'une séance ordinaire (et rien d'autre).
  // Pour les anciennes sauvegardes, laisser la lecture historique inchangée :
  // elles ne permettent pas de reconstituer rétroactivement le mode d'origine.
  function assessmentOf(entry){
    if(!entry||typeof entry!=='object')return null;
    if(Object.hasOwn(entry,'assessment'))return entry.assessment;
    if(!['correct','wrong','skipped'].includes(entry.result))return null;
    return {result:entry.result,assisted:!!entry.assisted,
      lastSession:int(entry.lastSession)};
  }
  // Catalogue revision computed from the pinned audit manifests: material
  // changes or changes of concept/theme/family/difficulty/micro/axis.
  // The key list and both aggregate buckets are independently checked in CI.
  const AUDIT3000_REVISION='audit3000-guided-v1';
  const AUDIT3000_RISK=Object.freeze({"SEF-020-1":["mineur","mineur:1♣","fit"],"SEF-N002-1":["ouv","ouv:majeure"],"SEF-N020-1":["ouv","ouv:sa"],"SEF-N031-2":["mineur","mineur:1♣","fit"],"SEF-N041-2":["mineur","mineur:1♦"],"SEF-N049-3":["majeur","majeur:1♥","fit"],"SEF-N050-1":["majeur","majeur:1♥","fit"],"SEF-N054-1":["majeur","majeur:1♠","fit"],"SEF-N055-1":["majeur","majeur:1♠","fit"],"SEF-N067-1":["majeur","majeur:1♥"],"SEF-N091-1":["sa","sa:1SA","force"],"SEF-V3-051-1":["intervenir","intervenir:majeure"],"SEF-V3-052-2":["intervenir","intervenir:majeure"],"SEF-V3-053-1":["intervenir","intervenir:mineure"],"SEF-V3-053-3":["intervenir","intervenir:mineure"],"SEF-V3-054-2":["intervenir","intervenir:mineure"],"SEF-V3-054-1":["intervenir","intervenir:mineure"],"SEF-V3-055-1":["intervenir","intervenir:majeure"],"SEF-V3-055-2":["intervenir","intervenir:majeure"],"SEF-V3-056-4":["intervenir","intervenir:majeure"],"SEF-V3-056-1":["intervenir","intervenir:majeure"],"SEF-V3-086-2":["apres_inter","apres_inter:majeure"],"SEF-V3-107-2":["barrage"],"SEF-V4-050-2":["reveil","reveil:mineure"],"SEF-V4-053-4":["reveil","reveil:majeure","palier"],"SEF-V4-055-3":["reveil","reveil:majeure"],"SEF-V4-056-2":["reveil","reveil:majeure"],"SEF-V4-057-2":["reveil","reveil:mineure"],"SEF-V4-057-4":["reveil","reveil:mineure"],"SEF-V4-058-3":["reveil","reveil:mineure"],"SEF-V4-059-2":["reveil","reveil:majeure"],"SEF-V4-059-1":["reveil","reveil:majeure"],"SEF-V4-060-4":["reveil","reveil:majeure"],"SEF-V4-069-1":["reveil","reveil:mineure"],"SEF-V4-070-2":["reveil","reveil:mineure","palier"],"SEF-V4-071-2":["reveil","reveil:mineure","palier"],"SEF-V4-072-3":["reveil","reveil:mineure","palier"],"SEF-V44-001":["ouv","ouv:mineure"],"SEF-V44-017":["red","red:mineure"],"SEF-V44-018":["red","red:mineure"],"SEF-V44-022":["second","second:mineure"],"SEF-V44-026":["stayman"],"SEF-V44-027":["stayman"],"SEF-V44-031":["stayman"],"SEF-V44-043":["apres_inter","apres_inter:majeure"],"SEF-V44-044":["apres_inter","apres_inter:majeure"],"SEF-V44-058":["reveil","reveil:majeure"],"SEF-V44-059":["reveil","reveil:mineure"],"SEF-V44-061":["reveil","reveil:majeure"],"SEF-V44-064":["roudi"],"SEF-V45-017":["forcing"],"SEF-V411-006":["red","red:mineure"],"SEF-V412-001":["red","red:majeure"],"SEF-V412-015":["mineur","mineur:1♣","fit"],"SEF-V413-012":["apres_inter","apres_inter:majeure"],"SEF-V416-004":["second","second:majeure"],"SEF-V417-009":["second","second:mineure"],"SEF-V420-009":["apres_inter","apres_inter:mineure"],"SEF-V421-006":["apres_inter","apres_inter:majeure"],"SEF-V422-003":["apres_inter","apres_inter:majeure"],"SEF-V484-011":["drury"],"SEF-V484-012":["drury"],"SEF-V487-003":["fortes"],"SEF-L01-C-04":["rubensohl"],"SEF-L04-028":["reveil","reveil:majeure"],"SEF-L10-021":["reveil","michaels","reveil:majeure"],"SEF-L06-021":["majeur","majeur:1♥"],"SEF-L08-020":["contre","contre:mineure"],"SEF-L10-013":["reponse_inter"],"SEF-L13-002":["roudi"],"SEF-L13-016":["sa","sa:1SA"],"SEF-L13-019":["sa","sa:1SA"],"SEF-L14-002":["multilandy"],"SEF-L14-006":["roudi"],"SEF-L20-005":["barrage"],"SEF-L20-006":["reveil","reveil:majeure"],"SEF-L21-003":["roudi"],"SEF-L21-005":["apres_fit"],"SEF-L21-006":["apres_fit"],"SEF-L21-007":["apres_fit"],"SEF-L22-007":["red","red:mineure"],"SEF-L24-004":["reveil","reveil:majeure"],"SEF-L25-002":["stayman"],"SEF-L25-005":["stayman"],"SEF-L26-001":["reveil","reveil:majeure"],"SEF-L27-004":["barrage"],"SEF-L27-005":["red","red:mineure"],"SEF-L29-003":["red","red:mineure"],"SEF-L30-001":["fortes"],"SEF-L33-005":["ouv","ouv:majeure"],"SEF-L34-004":["reveil","reveil:majeure"],"SEF-L37-004":["sa"],"SEF-L38-001":["sa"],"SEF-L40-001":["sa"],"SEF-L41-001":["sa"],"SEF-L42-003":["sa","sa:1SA"],"SEF-L43-005":["sa"],"SEF-Q26-M2-002":["rubensohl"],"V1-M4-006":["reveil","michaels","reveil:mineure"],"V1-M4-007":["reveil","michaels","reveil:mineure"],"V1-M4-008":["reveil","reveil:majeure"],"V2-M1-003":["ouv","ouv:sa"],"V2-M1-031":["mineur","mineur:1♣"],"V2-M2-007":["sa"],"V2-M2-008":["sa"],"V2-M2-013":["sa"],"V2-M2-040":["stayman"],"V2-M3-030":["second","second:majeure"],"V2-M4-023":["contre","contre:mineure"],"V2-M5-023":["multilandy"],"V2-M6-001":["roudi"],"V2-M6-005":["roudi"],"V2-M6-008":["drury"],"SEF-Q400-A-024":["ouv","ouv:passe"],"SEF-Q400-A-039":["majeur","majeur:1♥"],"SEF-Q400-B-006":["ouv","ouv:sa"],"SEF-Q400-B-036":["stayman"],"SEF-Q400-B-042":["sa","sa:2SA"],"SEF-Q400-B-047":["sa"],"SEF-Q400-B-048":["sa"],"SEF-Q400-B-059":["roudi"],"SEF-Q400-B-071":["roudi"],"SEF-Q400-B-084":["drury"],"SEF-Q400-B-091":["sa"],"SEF-Q400-B-093":["sa"],"SEF-Q400-C-039":["contre","contre:mineure"],"SEF-Q400-C-063":["red","red:mineure"],"SEF-Q400-C-078":["barrage"],"SEF-Q400-C-079":["barrage"],"SEF-Q400-C-089":["apres_inter","apres_inter:majeure"],"SEF-Q400-D-018":["forcing"],"SEF-Q685-A-037":["mineur","mineur:1♦"],"SEF-Q685-A-071":["majeur","majeur:1♥"],"SEF-Q685-A-073":["majeur","majeur:1♥"],"SEF-Q685-A-074":["majeur","majeur:1♠"],"SEF-Q685-A-075":["majeur","majeur:1♠"],"SEF-Q685-A-076":["majeur","majeur:1♠"],"SEF-Q685-A-077":["majeur","majeur:1♠"],"SEF-Q685-A-111":["second","second:mineure"],"SEF-Q685-A-127":["second","second:mineure"],"SEF-Q685-A-130":["second","second:mineure"],"SEF-Q685-B-024":["sa","sa:1SA"],"SEF-Q685-B-052":["stayman"],"SEF-Q685-B-056":["stayman"],"SEF-Q685-B-058":["stayman"],"SEF-Q685-B-063":["sa","sa:1SA"],"SEF-Q685-B-065":["sa"],"SEF-Q685-B-066":["sa"],"SEF-Q685-B-067":["sa"],"SEF-Q685-B-083":["drury"],"SEF-Q685-B-089":["sa"],"SEF-Q685-B-090":["sa"],"SEF-Q685-B-091":["sa"],"SEF-Q685-B-092":["sa"],"SEF-Q685-B-093":["sa"],"SEF-Q685-B-094":["sa"],"SEF-Q685-B-095":["sa"],"SEF-Q685-B-096":["sa"],"SEF-Q685-B-097":["sa"],"SEF-Q685-B-121":["sa"],"SEF-Q685-B-130":["sa"],"SEF-Q685-B-132":["roudi"],"SEF-Q685-B-134":["roudi"],"SEF-Q685-B-143":["roudi"],"SEF-Q685-B-157":["drury"],"SEF-Q685-B-158":["drury"],"SEF-Q685-B-167":["drury"],"SEF-Q685-C-040":["contre","contre:majeure"],"SEF-Q685-C-069":["red","red:mineure"],"SEF-Q685-C-071":["red","red:mineure"],"SEF-Q685-C-114":["reveil","reveil:majeure"],"SEF-Q685-C-115":["reveil","reveil:majeure"],"SEF-Q685-C-136":["apres_inter","apres_inter:majeure"],"SEF-Q685-D-043":["multilandy"],"SEF-Q685-D-061":["rubensohl"],"SEF-Q685-D-062":["rubensohl"],"SEF-Q685-D-063":["rubensohl"],"SEF-Q685-D-064":["rubensohl"],"SEF-Q685-D-065":["rubensohl"],"SEF-Q685-D-066":["rubensohl"],"SEF-Q685-D-067":["rubensohl"],"SEF-Q685-D-068":["rubensohl"],"SEF-Q685-D-081":["michaels"],"SEF-Q685-D-082":["michaels"],"SEF-Q685-D-085":["michaels"]});
  const audit3000Enabled=Object.keys(prerequis?.byId||{}).length>=3000&&
    prerequis.byId['SEF-L10-021']?.concept==='michaels.choix'&&
    prerequis.byId['SEF-V3-086-2']?.concept==='competitif.spoutnik';
  function empty(){return {version:VERSION,completed:0,entries:{},skills:{},micros:{},axes:{},
    ...(audit3000Enabled?{audit3000Revision:AUDIT3000_REVISION}:{}),
    active:null,journal:[],difficultyFeedback:[],difficultyAdjustment:0};}
  // Optional observed first bid only. Old journals remain unchanged after load.
  const firstGuessEvidence=a=>a?.hadFreeError===true&&typeof a.firstGuess==='string'&&/^(?:Passe|Contre|Surcontre|[1-7](?:♣|♦|♥|♠|SA))$/.test(a.firstGuess)&&!(a.result==='correct'&&a.firstGuess===a.choice)?{firstGuess:a.firstGuess}:{};
  // Référence facultative du départage historique, distincte du journal observé.
  // Une référence absente ou corrompue ne change jamais les réponses ni leurs preuves.
  function validOrderReference(ids,reference){
    return Array.isArray(ids)&&Array.isArray(reference)&&ids.length>0&&ids.length<=20&&
      reference.length===ids.length&&new Set(ids).size===ids.length&&
      new Set(reference).size===reference.length&&reference.every(id=>typeof id==='string'&&ids.includes(id));
  }
  function referenceAnswers(event){
    const answers=event.answers||[];
    if(event.mode!=='parcours'||!validOrderReference(answers.map(a=>a.id),event.orderReferenceIds))return answers;
    const byId=new Map(answers.map(a=>[a.id,a]));
    return event.orderReferenceIds.map(id=>byId.get(id));
  }
  // Experimental full ordering: snapshot only themes whose relative order
  // changes. The native skill recurrence is replayed with real answers.
  const skillFields=['level','clean','errors','lastCleanSession','lastLevelChangeSession'];
  function validSkillBase(base,completed){
    if(!base||typeof base!=='object'||Array.isArray(base))return false;
    const keys=Object.keys(base);
    return keys.length>0&&keys.length<=Object.keys(INTRO).length&&keys.every(t=>{
      if(!Object.hasOwn(INTRO,t))return false;
      const v=base[t];
      return v===null||(v&&typeof v==='object'&&!Array.isArray(v)&&
        Object.keys(v).length===skillFields.length&&skillFields.every(k=>Object.hasOwn(v,k))&&
        Number.isInteger(v.level)&&v.level>=1&&v.level<=5&&Number.isInteger(v.clean)&&v.clean>=0&&v.clean<=3&&
        Number.isInteger(v.errors)&&v.errors>=0&&v.errors<=2&&
        ['lastCleanSession','lastLevelChangeSession'].every(k=>v[k]===null||Number.isInteger(v[k])&&v[k]>=0&&v[k]<=completed));
    });
  }
  function sameSkill(a,b){
    return !!a&&!!b&&skillFields.every(k=>a[k]===b[k]);
  }
  function changedOrderThemes(historical,proposed,byId){
    if(!validOrderReference(historical,proposed)||historical.some(id=>!byId.has(id)))return [];
    const themes=[...new Set(historical.map(id=>byId.get(id).theme))];
    return themes.filter(t=>historical.filter(id=>byId.get(id).theme===t).join('|')!==
      proposed.filter(id=>byId.get(id).theme===t).join('|'));
  }
  function loadObserved(raw){
    let old=raw;
    if(typeof raw==='string'){try{old=JSON.parse(raw)}catch(_){old=null}}
    const s=empty();
    if(!old||typeof old!=='object'||old.version!==VERSION)return s;
    s.completed=clamp(int(old.completed),0,100000);
    if(old.entries&&typeof old.entries==='object'&&!Array.isArray(old.entries)){
      for(const [id,r] of Object.entries(old.entries)){
        if(!r||typeof r!=='object'||id.length>100)continue;
        if(!['correct','wrong','skipped'].includes(r.result))continue;
        s.entries[id]={result:r.result,assisted:!!r.assisted,
          lastSession:clamp(int(r.lastSession),0,s.completed),
          due:clamp(int(r.due),0,100010),seen:clamp(int(r.seen,1),1,10000),
          streak:clamp(int(r.streak),0,10000),family:String(r.family||id)};
        if(Object.hasOwn(r,'assessment')){
          const a=r.assessment;
          s.entries[id].assessment=a&&typeof a==='object'&&!Array.isArray(a)&&
            ['correct','wrong','skipped'].includes(a.result)&&
            Number.isInteger(a.lastSession)&&a.lastSession>=0&&a.lastSession<=s.completed
            ?{result:a.result,assisted:!!a.assisted,lastSession:a.lastSession}:null;
        }
      }
    }
    if(old.skills&&typeof old.skills==='object'&&!Array.isArray(old.skills)){
      for(const [id,v] of Object.entries(old.skills)){
        if(!Object.hasOwn(INTRO,id)||!v||typeof v!=='object')continue;
        s.skills[id]={level:clamp(int(v.level,1),1,5),
          clean:clamp(int(v.clean),0,3),errors:clamp(int(v.errors),0,2),
          lastCleanSession:Number.isInteger(v.lastCleanSession)&&v.lastCleanSession>=0
            ?clamp(v.lastCleanSession,0,s.completed):null,
          lastLevelChangeSession:Number.isInteger(v.lastLevelChangeSession)&&v.lastLevelChangeSession>=0
            ?clamp(v.lastLevelChangeSession,0,s.completed):null};
      }
    }
    // Nouvelles données facultatives. Les sauvegardes V1/V1.1/V1.2 ne
    // contiennent pas ce champ : leur progression précédente reste intacte.
    if(old.micros&&typeof old.micros==='object'&&!Array.isArray(old.micros)){
      for(const [key,v] of Object.entries(old.micros)){
        if(!Object.hasOwn(MICRO_LABELS,key)||!v||typeof v!=='object')continue;
        const attempts=clamp(int(v.attempts),0,100000);
        s.micros[key]={
          score:clamp(Number.isInteger(v.score)?v.score:0,-3,3),
          attempts,independent:clamp(int(v.independent),0,attempts),
          lastSession:clamp(int(v.lastSession),0,s.completed),
          lastScoredSession:Number.isInteger(v.lastScoredSession)&&v.lastScoredSession>=0
            ?clamp(v.lastScoredSession,0,s.completed):null,
          sessionBase:clamp(Number.isInteger(v.sessionBase)?v.sessionBase:0,-3,3),
          sessionResult:v.sessionResult==='clean'||v.sessionResult==='weak'?v.sessionResult:null
        };
      }
    }

    // Les sauvegardes antérieures ne contiennent pas d'axes : aucun score
    // n'est déduit rétroactivement des réponses passées.
    if(old.axes&&typeof old.axes==='object'&&!Array.isArray(old.axes)){
      for(const [key,v] of Object.entries(old.axes)){
        if(!Object.hasOwn(AXIS_LABELS,key)||!v||typeof v!=='object')continue;
        const attempts=clamp(int(v.attempts),0,100000);
        s.axes[key]={
          score:clamp(Number.isInteger(v.score)?v.score:0,-3,3),
          attempts,independent:clamp(int(v.independent),0,attempts),
          lastSession:clamp(int(v.lastSession),0,s.completed),
          lastScoredSession:Number.isInteger(v.lastScoredSession)&&v.lastScoredSession>=0
            ?clamp(v.lastScoredSession,0,s.completed):null,
          sessionBase:clamp(Number.isInteger(v.sessionBase)?v.sessionBase:0,-3,3),
          sessionResult:v.sessionResult==='clean'||v.sessionResult==='weak'?v.sessionResult:null
        };
      }
    }
    if(old.active&&typeof old.active==='object'&&Array.isArray(old.active.ids)){
      const ids=old.active.ids.filter(x=>typeof x==='string'&&x.length<=100);
      if(ids.length&&ids.length<=20&&new Set(ids).size===ids.length){
        const answers={};
        if(old.active.answers&&typeof old.active.answers==='object'){
          for(const [k,v] of Object.entries(old.active.answers)){
            const i=Number(k);
            if(!Number.isInteger(i)||i<0||i>=ids.length||!v||!['correct','wrong','skipped'].includes(v.result))continue;
            answers[i]={result:v.result,choice:typeof v.choice==='string'?v.choice:null,
              assisted:!!v.assisted,hadFreeError:!!v.hadFreeError,...firstGuessEvidence(v)};
          }
        }
        s.active={ids,index:clamp(int(old.active.index),0,ids.length-1),
          answers,createdAt:int(old.active.createdAt,s.completed)};
        // Facultatif : les séances commencées avant ce suivi restent lisibles.
        // Aucun motif de sélection n'est réinventé a posteriori.
        if(Array.isArray(old.active.selection)&&old.active.selection.length===ids.length&&
          old.active.selection.every((v,i)=>validSelection(v,ids[i])))
          s.active.selection=old.active.selection.map(v=>({
            id:v.id,kind:v.kind,reason:v.reason
          }));
        if(old.active.mode!=='consolidation'&&validOrderReference(ids,old.active.orderReferenceIds))
          s.active.orderReferenceIds=old.active.orderReferenceIds.slice();
        if(s.active.orderReferenceIds&&validSkillBase(old.active.orderSkillBase,s.completed)&&
          Array.isArray(old.active.orderSkillRecordedIds)){
          const observed=Object.keys(answers).map(i=>ids[Number(i)]),recorded=old.active.orderSkillRecordedIds;
          if(recorded.length===observed.length&&new Set(recorded).size===recorded.length&&recorded.every(id=>observed.includes(id))){
            s.active.orderSkillBase=Object.fromEntries(Object.entries(old.active.orderSkillBase).map(([k,v])=>[k,v===null?null:Object.fromEntries(skillFields.map(field=>[field,v[field]]))]));
            s.active.orderSkillRecordedIds=recorded.slice();
          }
        }
        if(old.active.mode==='consolidation'){
          s.active.mode='consolidation';
          if(Array.isArray(old.active.targets)&&old.active.targets.length===ids.length&&
             old.active.targets.every(target=>focusLabel(target)))
            s.active.targets=old.active.targets.slice();
        }
      }
    }
    if(Number.isInteger(old.lastConsolidatedAt)&&old.lastConsolidatedAt>=0)
      s.lastConsolidatedAt=clamp(old.lastConsolidatedAt,0,s.completed);
    if(old.lastConsolidation&&typeof old.lastConsolidation==='object'){
      const report=old.lastConsolidation,counts=validCounts(report.counts);
      if(counts&&counts.total>=4&&
        Number.isInteger(report.atSession)&&report.atSession>=0&&report.atSession<=s.completed){
        let parts=[];
        if(Array.isArray(report.parts)&&report.parts.length<=2&&
           report.parts.every(x=>x&&focusLabel(x.target)&&validCounts(x.counts))){
          parts=report.parts.map(x=>({target:x.target,counts:validCounts(x.counts)}));
          const sum=parts.reduce((total,x)=>total+x.counts.total,0);
          if(sum!==counts.total||new Set(parts.map(x=>x.target)).size!==parts.length)parts=[];
        }
        s.lastConsolidation={atSession:report.atSession,counts,parts};
      }
    }
    // C4: separate practice log. Never interpreted as ordinary assessment or
    // used to reconstruct native entries, evidence, scores or deadlines.
    if(Array.isArray(old.foundationRecalls)){
      const rows=old.foundationRecalls.slice(-1000).filter(ev=>ev&&
        Number.isInteger(ev.session)&&ev.session>=66&&ev.session<=s.completed+1&&
        Array.isArray(ev.answers)&&ev.answers.length>=4&&ev.answers.length<=6&&
        new Set(ev.answers.map(a=>a?.id)).size===ev.answers.length&&
        ev.answers.every(a=>a&&typeof a.id==='string'&&a.id.length<=100&&
          ['correct','wrong','skipped'].includes(a.result)&&
          (a.choice===null||typeof a.choice==='string')&&
          typeof a.assisted==='boolean'&&typeof a.hadFreeError==='boolean'));
      if(new Set(rows.map(ev=>ev.session)).size===rows.length&&rows.length)
        s.foundationRecalls=rows.map(ev=>({session:ev.session,recordedAt:typeof ev.recordedAt==='string'?ev.recordedAt:null,
          answers:ev.answers.map(a=>({id:a.id,result:a.result,choice:a.choice===null?null:a.choice.slice(0,100),
            assisted:a.assisted,hadFreeError:a.hadFreeError,...firstGuessEvidence(a)}))}));
    }
    // Champs facultatifs : les anciennes sauvegardes restent lisibles sans historique reconstruit.
    if(Array.isArray(old.journal)){
      s.journal=old.journal.slice(-1000).filter(event=>
        event&&['parcours','consolidation'].includes(event.mode)&&
        Number.isInteger(event.session)&&event.session>=1&&event.session<=s.completed+1&&
        Array.isArray(event.answers)&&event.answers.length<=20&&event.answers.length>0&&
        event.answers.every(a=>a&&typeof a.id==='string'&&a.id.length<=100&&
          ['correct','wrong','skipped'].includes(a.result)&&
          (a.choice===null||typeof a.choice==='string'))
      ).map(event=>({
        mode:event.mode,session:event.session,
        recordedAt:typeof event.recordedAt==='string'?event.recordedAt:null,
        ...(event.mode==='parcours'&&validOrderReference(event.answers.map(a=>a.id),event.orderReferenceIds)
          ?{orderReferenceIds:event.orderReferenceIds.slice()}:{}),
        answers:event.answers.map(a=>({
          id:a.id,result:a.result,choice:a.choice===null?null:a.choice.slice(0,100),
          assisted:!!a.assisted,hadFreeError:!!a.hadFreeError,...firstGuessEvidence(a),
          theme:typeof a.theme==='string'?a.theme:null,
          difficulty:Number.isInteger(a.difficulty)?a.difficulty:null,
          family:typeof a.family==='string'?a.family:null,
          micro:typeof a.micro==='string'?a.micro:null,
          axis:typeof a.axis==='string'?a.axis:null,
          ...(SELECTION_REASONS.includes(a.selectionReason)&&
            ['nouveau','revision'].includes(a.selectionKind)
            ?{selectionKind:a.selectionKind,selectionReason:a.selectionReason}:{})
        }))
      }));
    }
    s.difficultyAdjustment=Number.isInteger(old.difficultyAdjustment)?
      clamp(old.difficultyAdjustment,-2,2):0;
    if(Array.isArray(old.difficultyFeedback)){
      s.difficultyFeedback=old.difficultyFeedback.filter(f=>f&&
        Number.isInteger(f.session)&&f.session>=1&&f.session<=s.completed&&
        ['increase','same','decrease'].includes(f.choice)).slice(-100)
        .map(f=>({session:f.session,choice:f.choice,
          recordedAt:typeof f.recordedAt==='string'?f.recordedAt:null}));
    }
    return s;
  }
  // Old observations are never regraded. Move only incompatible evidence
  // out of the live scoring journal, with exact original rows kept in the
  // archive. Old non-reconstructible aggregate buckets are conservatively
  // restarted, not fabricated by replaying an incomplete journal.
  function applyAudit3000Revision(s,raw){
    if(!audit3000Enabled)return s;
    let old=raw;if(typeof raw==='string'){try{old=JSON.parse(raw)}catch(_){old=null}}
    if(!old||old.version!==VERSION)return s;
    if(old.audit3000Revision===AUDIT3000_REVISION){
      const archive=old.audit3000Archive;
      if(archive&&typeof archive==='object'&&!Array.isArray(archive)&&archive.revision===AUDIT3000_REVISION)
        s.audit3000Archive=JSON.parse(JSON.stringify(archive));
      return s;
    }
    const risk=id=>Object.hasOwn(AUDIT3000_RISK,id);
    const touched=new Set(),archive={revision:AUDIT3000_REVISION,completedAtMigration:s.completed,
      entries:{},journal:[],foundationRecalls:[],active:null,aggregates:{skills:{},micros:{},axes:{}}};
    function note(id){if(risk(id))touched.add(id);}
    for(const [id,r] of Object.entries(s.entries))if(risk(id)){
      note(id);archive.entries[id]=r;delete s.entries[id];
    }
    function filterRows(rows,store,order){
      return (rows||[]).flatMap((event,index)=>{
        const removed=event.answers.filter(a=>risk(a.id));
        if(!removed.length)return [event];
        removed.forEach(a=>note(a.id));store.push({index,event});
        const answers=event.answers.filter(a=>!risk(a.id));
        if(!answers.length)return [];
        const copy={...event,answers};
        if(order&&Array.isArray(copy.orderReferenceIds))
          copy.orderReferenceIds=copy.orderReferenceIds.filter(id=>!risk(id));
        return [copy];
      });
    }
    s.journal=filterRows(s.journal,archive.journal,true);
    if(s.foundationRecalls){
      // A foundation recall is an indivisible 4-6-card historical event.
      // Keep its exact record in the archive if any card was revised.
      s.foundationRecalls=s.foundationRecalls.filter((event,index)=>{
        const ids=event.answers.filter(a=>risk(a.id)).map(a=>a.id);
        if(!ids.length)return true;
        ids.forEach(note);archive.foundationRecalls.push({index,event});return false;
      });
    }
    if(s.active){
      const stale=Object.keys(s.active.answers).filter(i=>risk(s.active.ids[Number(i)]));
      if(stale.length){
        archive.active=JSON.parse(JSON.stringify(s.active));
        for(const i of stale){note(s.active.ids[Number(i)]);delete s.active.answers[i];}
        // Keep the deck and unaffected answers. Present the first revised
        // unanswered card again rather than showing an obsolete correction.
        const first=s.active.ids.findIndex((_,i)=>!Object.hasOwn(s.active.answers,i));
        if(first>=0)s.active.index=first;
      }
    }
    // A legacy aggregate can contain earlier attempts even if a recent
    // entry was superseded. The affected question buckets are known from
    // the exact old and new catalogue. Do not touch unrelated buckets.
    const buckets=new Set([...touched].flatMap(id=>AUDIT3000_RISK[id]));
    for(const key of buckets){
      for(const field of ['skills','micros','axes'])if(Object.hasOwn(s[field],key)){
        archive.aggregates[field][key]=s[field][key];delete s[field][key];
      }
    }
    if(s.active&&touched.size&&s.active.orderSkillBase){
      if(!archive.active)archive.active=JSON.parse(JSON.stringify(s.active));
      delete s.active.orderSkillBase;delete s.active.orderSkillRecordedIds;
    }
    if(touched.size)s.audit3000Archive=archive;
    return s;
  }
  function load(raw){return applyAudit3000Revision(loadObserved(raw),raw);}
  function themeFloor(exercises,theme){
    const values=exercises.filter(x=>x.theme===theme).map(x=>x.difficulty);
    return values.length?Math.min(...values):1;
  }
  function levelFor(state,exercises,theme){
    return Math.max(themeFloor(exercises,theme),state.skills[theme]?.level||1);
  }
  function hash(str){let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}

  // Une seule porte d'entrée pédagogique, partagée par parcours et consolidation.
  const FOUNDATIONS=['ouv','majeur','mineur','sa','red','second','stayman'];
  const openingPass=q=>q.theme==='ouv'&&bid(q)==='Passe';
  const simplePass=q=>openingPass(q)&&q.difficulty===1&&Number.isInteger(q.h)&&q.h<12;
  const weakAnswer=a=>a.result!=='correct'||a.assisted||a.hadFreeError;
  function metadata(q){
    const m=prerequis?.schema==='QPJB_PREREQUIS_V1'&&prerequis.byId&&Object.hasOwn(prerequis.byId,q.id)&&prerequis.byId[q.id];
    if(!m||typeof m.concept!=='string'||!m.concept||!Number.isInteger(m.stage)||m.stage<0||m.stage>3||
       !Number.isInteger(m.minSession)||m.minSession<0||!Array.isArray(m.requires)||
       m.requires.some(r=>!r||typeof r.concept!=='string'||!Number.isInteger(r.minExposure)||r.minExposure<1))
      return null;
    // Visa pédagogique 26/11 : ces soutiens simples réguliers à trois
    // atouts introduisent le fit 5-3, au lieu d'exiger un fit déjà vu.
    // Les autres prérequis du catalogue et les situations avancées restent intacts.
    if(['SEF-028-2','SEF-028-1','SEF-N048-3','SEF-N048-1','SEF-N053-2','SEF-N053-1','SEF-C-006'].includes(q.id)&&
      majorThree(q)&&q.difficulty<=2&&m.concept==='majeur.soutien'&&m.minSession===1)
      return {...m,stage:0,requires:m.requires.filter(r=>r.concept!=='majeur.soutien')};
    // V39: align only the explicitly scheduled S7/S8 elementary Stayman
    // cases with their lesson calendar (completed courses, zero-based).
    // Keep stage, actual exposure requirements and difficulty gates intact.
    const v39Calendar={
      'SEF-V3-011-1':6,'SEF-V3-013-4':6,'SEF-V416-007':6,
      'SEF-V3-005-1':7,'SEF-V3-002-1':7,'SEF-V3-006-3':7,'SEF-Q400-B-033':7
    }[q.id];
    if(v39Calendar!==undefined&&q.difficulty<=3&&
       ['sa1.stayman.reponse','sa1.stayman.suite'].includes(m.concept)&&m.minSession>v39Calendar)
      return {...m,minSession:v39Calendar};
    return m;
  }
  function evidence(state,exercises){
    const byId=new Map(exercises.map(q=>[q.id,q]));
    const seen=new Map(),basic=new Map(),proofs=new Map(),lastTheme={},lastFamily={},lastConcept={};
    const weakConcept={},weakContext={},localHistory=new Map();
    const recent=[];
    function add(map,key,value){if(!map.has(key))map.set(key,new Set());map.get(key).add(value)}
    function observe(q,a,s){
      const m=metadata(q);if(!m)return;
      add(seen,m.concept,q.id);
      if(!localHistory.has(m.concept))localHistory.set(m.concept,[]);
      localHistory.get(m.concept).push({family:family(q),difficulty:q.difficulty,session:s,weak:weakAnswer(a),skipped:a.result==='skipped'});
      if(q.difficulty<=3)add(basic,m.concept,family(q));
      if(!weakAnswer(a)){
        if(!proofs.has(m.concept))proofs.set(m.concept,[]);
        proofs.get(m.concept).push({family:family(q),difficulty:q.difficulty,session:s});
      }
      lastTheme[q.theme]=Math.max(lastTheme[q.theme]??-1,s);
      lastConcept[m.concept]=Math.max(lastConcept[m.concept]??-1,s);
    }
    for(const event of state.journal||[]){
      if(event.mode!=='parcours'||event.session>state.completed)continue;
      for(const a of event.answers||[]){
        const q=byId.get(a.id);if(!q)continue;
        observe(q,a,event.session-1);
        if(event.session>state.completed-5)recent.push({q,a,s:event.session-1});
      }
    }
    // Les sauvegardes anciennes sans journal ne prouvent pas de maîtrise fine.
    // Une entrée ordinaire explicitement évaluée constitue une exposition unique,
    // sans extrapoler son nombre de répétitions ni un succès indépendant.
    for(const q of exercises){
      const r=state.entries?.[q.id];if(!r)continue;
      lastFamily[family(q)]=Math.max(lastFamily[family(q)]??-1,r.lastSession);
      lastTheme[q.theme]=Math.max(lastTheme[q.theme]??-1,r.lastSession);
      const m=metadata(q);
      if(m&&r.assessment&&r.assessment.lastSession<state.completed){
        add(seen,m.concept,q.id);
        if(q.difficulty<=3)add(basic,m.concept,family(q));
        lastConcept[m.concept]=Math.max(lastConcept[m.concept]??-1,r.assessment.lastSession);
      }
    }
    for(const {q,a,s} of recent){
      if(!weakAnswer(a))continue;
      const m=metadata(q),w=6-(state.completed-s);
      if(m)weakConcept[m.concept]=(weakConcept[m.concept]||0)+w;
      weakContext[context(q)]=(weakContext[context(q)]||0)+w;
    }
    const byConcept=new Map();
    for(const q of exercises){
      const m=metadata(q);
      if(!m)continue;
      if(!byConcept.has(m.concept))byConcept.set(m.concept,[]);
      byConcept.get(m.concept).push(q);
    }
    const localTargets=new Map(),localFragility=new Map();
    for(const [key,items] of byConcept){
      const floor=Math.min(...items.map(q=>q.difficulty));
      const history=localHistory.get(key)||[];
      const sessions=[...new Set(history.map(r=>r.session))].slice(-6);
      const recentLocal=history.filter(r=>sessions.includes(r.session));
      const clean=recentLocal.filter(r=>!r.weak);
      const weakSessions=new Set(recentLocal.filter(r=>r.weak&&!r.skipped).map(r=>r.session));
      const lastWeak=Math.max(-1,...weakSessions);
      const recovery=clean.filter(r=>r.session>lastWeak);
      const cleanSessions=new Set(recovery.map(r=>r.session));
      const weak=weakSessions.size>=2&&cleanSessions.size<2;
      let target=floor;
      if(recovery.length){
        // Three sessions and two families for promotion; isolated successes
        // or assisted attempts never increase the target.
        for(let level=floor;level<5;level++){
          const atLevel=recovery.filter(r=>r.difficulty>=level);
          if(new Set(atLevel.map(r=>r.session)).size>=3&&new Set(atLevel.map(r=>r.family)).size>=2)
            target=Math.max(target,level+1);
          else if(new Set(atLevel.map(r=>r.session)).size>=2&&new Set(atLevel.map(r=>r.family)).size>=2)
            target=Math.max(target,level);
        }
      }
      if(weak)target=Math.max(floor,target-1);
      localTargets.set(key,target);
      if(weak)localFragility.set(key,{lastWeak,weakSessions:weakSessions.size});
    }
    return {seen,basic,proofs,byConcept,lastTheme,lastFamily,lastConcept,weakConcept,weakContext,recent,localTargets,localFragility,localHistory};
  }
  const V15_CALENDAR={"SEF-N082-2":5,"SEF-V44-016":5,"SEF-039-2":5,"SEF-040-2":5,"SEF-034-1":5,"SEF-036-1":5,"SEF-045-1":5,"SEF-V411-003":5,"SEF-Q685-A-113":5,"SEF-049-1":5,"V2-M1-027":6,"SEF-PN26-M1-016":6,"SEF-V3-017-2":6,"SEF-V44-026":6,"SEF-V44-028":6,"SEF-V44-031":6,"SEF-V49-022":6,"SEF-V3-011-1":6,"SEF-V3-013-4":6,"SEF-V416-007":6,"SEF-V3-015-1":7,"SEF-V3-005-1":7,"SEF-V3-002-1":7,"SEF-V3-006-3":7,"SEF-Q400-B-033":7,"SEF-Q685-B-018":7,"SEF-V3-018-1":7,"SEF-V422-007":7,"SEF-V4-001-1":7,"SEF-V410-001":7,"SEF-N101-3":8,"SEF-N104-1":8,"SEF-Q26-M2-007":8,"SEF-Q400-A-088":8,"SEF-V4-002-1":8,"SEF-V44-052":8,"SEF-V44-023":8,"SEF-V49-024":8,"SEF-V412-001":8,"SEF-V44-014":8,"SEF-L40-001":9,"SEF-L38-001":9,"SEF-L23-006":9,"SEF-Q26-M2-008":9,"SEF-V4-009-1":9,"SEF-V4-010-1":9,"SEF-V486-008":9,"SEF-V486-007":9,"SEF-Q26-M2-021":9,"SEF-V3-004-1":9};
  function v37Window(state){
    const s=state.completed,p=difficultyPace(state);
    if(p.independent!==10||p.effective<=0||s<2||s>=20)return new Set();
    return new Set(PROGRAMME65.slice(s+1,Math.min(20,s+1+Math.min(2,p.lookahead)))
      .flatMap(p=>p.g.filter(g=>g[0]==='objectif'||g[0]==='transition').flatMap(g=>g[1])));
  }
  function v37ProofIds(state){
    const proven=new Map();
    for(const ev of state.journal||[])if(ev.mode==='parcours'&&ev.session<=state.completed)for(const a of ev.answers||[]){
      const c=prerequis.byId[a.id]?.concept;if(!c||weakAnswer(a))continue;
      if(!proven.has(c))proven.set(c,new Set());proven.get(c).add(a.id);
    }
    return proven;
  }
  function v37Calendar(q,state,e,m,options){
    if(options?.difficultyV37Calendar!==true||options.difficultyV37!==true||q.difficulty>3||m.stage!==0||q.theme==='ouv')return false;
    // Revisiting a genuinely attempted early card stays possible after a change of preference.
    if((state.journal||[]).some(ev=>ev.mode==='parcours'&&ev.session<=state.completed&&ev.answers.some(a=>a.id===q.id&&a.result!=='skipped')))return true;
    const s=state.completed;
    if(options.difficultyV37Pause===true||Math.max(Math.min(INTRO[q.theme],V15_CALENDAR[q.id]??Infinity),m.minSession)>s+2||!v37Window(state).has(q.id))return false;
    const proven=v37ProofIds(state);
    return m.requires.every(r=>(proven.get(r.concept)?.size||0)>=r.minExposure);
  }
  function evaluate(q,state,e,options){
    const s=state.completed,m=metadata(q),reasons=[];
    if(!Object.hasOwn(INTRO,q.theme)||!Number.isInteger(q.difficulty)||q.difficulty<1||q.difficulty>5)
      reasons.push('catalogue-invalid');
    if(!m)return {eligible:false,reasons:[...reasons,'prerequisite-metadata-missing']};
    if((s<Math.min(INTRO[q.theme],V15_CALENDAR[q.id]??Infinity)||s<m.minSession)&&!v37Calendar(q,state,e,m,options))reasons.push('calendar');
    if(q.theme==='ouv'&&bid(q)==='2♣'&&s<INTRO.fortes)reasons.push('strong-opening');
    if(s===0&&q.theme!=='ouv')reasons.push('first-openings-only');
    if(s===0&&q.theme==='ouv'&&q.id!=='SEF-EDITORIAL-S1-V15-20H'&&(!['1♣','1♦','1♥','1♠','1SA','Passe'].includes(bid(q))||
      q.difficulty!==1||(openingPass(q)&&!simplePass(q))))reasons.push('first-basic-opening');
    for(const r of m.requires){
      if((e.seen.get(r.concept)?.size||0)<r.minExposure)
        reasons.push('exposure:'+r.concept+':'+r.minExposure);
    }
    const lower=key=>(e.byConcept.get(key)||[]).filter(v=>v.difficulty<q.difficulty);
    if(q.difficulty>=4){
      const threshold=q.difficulty===5?3:2;
      const floor=q.difficulty===5?Math.max(18,(INTRO[q.theme]||0)+5):Math.max(8,(INTRO[q.theme]||0)+3);
      if(s<floor)reasons.push('difficulty-calendar');
      // La notion peut être nouvelle mais avancée : seules les dépendances
      // explicites de M1 peuvent alors fournir les fondamentaux.
      const keys=lower(m.concept).length?[m.concept]:[...new Set(m.requires.map(r=>r.concept))];
      const available=new Set(keys.flatMap(key=>lower(key).map(family)));
      const proof=keys.flatMap(key=>(e.proofs.get(key)||[]).filter(p=>p.difficulty<q.difficulty));
      const families=new Set(proof.map(p=>p.family));
      const sessions=new Set(proof.map(p=>p.session));
      const exposed=keys.some(key=>lower(key).some(v=>e.seen.get(key)?.has(v.id)));
      const ownBasics=(e.byConcept.get(m.concept)||[]).filter(v=>v.difficulty<=3&&metadata(v).stage<=1);
      if(!available.size||!exposed||(ownBasics.length&&!ownBasics.some(v=>e.seen.get(m.concept)?.has(v.id))))
        reasons.push('difficulty-foundation');
      // Plusieurs bonnes réponses d'une même séance ne suffisent pas.
      // Si une seule famille élémentaire existe, des séances indépendantes
      // successives permettent néanmoins de progresser.
      if(!available.size||families.size<Math.min(threshold,available.size)||sessions.size<threshold)
        reasons.push('difficulty-independent');
    }else if(q.difficulty===3&&m.stage>=1&&lower(m.concept).length&&
      !lower(m.concept).some(v=>e.seen.get(m.concept)?.has(v.id)))
      reasons.push('difficulty-foundation');
    return {eligible:reasons.length===0,reasons};
  }
  function eligibility(q,state,exercises,options){return evaluate(q,state,evidence(state,exercises),options)}
  // Lecture seule pour le coordinateur M2/M3 : cibles locales, fragilités
  // et preuves historiques distinctes. Ni statut acquis, ni autorisation
  // d'ignorer eligibility(). Ne persiste aucune donnée supplémentaire.
  function adaptiveDiagnostics(state,exercises){
    const e=evidence(state,exercises);
    return [...e.localTargets].map(([concept,target])=>{
      const proof=e.proofs.get(concept)||[],fragility=e.localFragility.get(concept);
      return {concept,target,adjustedTarget:clamp(target+(state.difficultyAdjustment||0),1,5),
        fragile:!!fragility,lastWeak:fragility?.lastWeak??null,
        weakSessions:fragility?.weakSessions??0,exposedIds:e.seen.get(concept)?.size||0,
        proofFamilies:new Set(proof.map(r=>r.family)).size,
        proofSessions:new Set(proof.map(r=>r.session)).size};
    });
  }
  function eligiblePool(exercises,state,e=evidence(state,exercises),options){
    // Une erreur d'intégration ne doit jamais devenir un accès par défaut.
    if(exercises.some(q=>!metadata(q)))throw Error('QPJB: prérequis manquants ou invalides (catalogue incomplet)');
    // S1 V5 variants are introduced only by the explicit initial deck.
    // Once attempted they participate in ordinary spaced revision; they do not
    // expand the discovery pool for pre-V5 profiles or create extra lessons.
    return exercises.filter(q=>(!/^SEF-EDITORIAL-(?:S1-V5-(?:04|07|09)|S2-V2-(?:04|08))$/.test(q.id)||Object.hasOwn(state.entries||{},q.id))&&(q.id!=='SEF-043-1'||state.completed>=5||Object.hasOwn(state.entries||{},q.id))&&evaluate(q,state,e,options).eligible);
  }
  function passWeakness(state,e){
    if((state.micros?.['ouv:passe']?.score||0)<0)return true;
    return e.recent.some(({q,s})=>openingPass(q)&&state.completed-s<=3&&
      state.entries?.[q.id]&&weakAnswer(state.entries[q.id]));
  }
  const minorMajor4=q=>q.theme==='mineur'&&q.auction?.length===1&&((bid(q)==='1♥'&&q.shape?.[1]===4)||(bid(q)==='1♠'&&q.shape?.[0]===4));
  const minorNotrump=q=>q.theme==='mineur'&&q.auction?.length===1&&bid(q)==='1SA'&&q.shape?.[0]<4&&q.shape?.[1]<4;
  const majorSupport=q=>q.theme==='majeur'&&/^1[♥♠]$/.test(opener(q))&&/^[2-7][♥♠]$/.test(bid(q))&&bid(q)[1]===opener(q)[1];
  const majorThree=q=>majorSupport(q)&&q.auction?.length===1&&bid(q)==='2'+opener(q)[1]&&q.shape?.[opener(q)==='1♠'?0:1]===3;
  const minorSupport=q=>q.theme==='mineur'&&/^1[♣♦]$/.test(opener(q))&&/^[2-7][♣♦]$/.test(bid(q))&&bid(q)[1]===opener(q)[1];
  const openBid=q=>q.theme==='ouv'&&!openingPass(q);
  // Les Passes sont une alternative de base, pas des questions de fin de séance.
  // Bornes en positions (1-indexées), pas une séquence de réponses imposée.
  // Même décision naturelle, transposée dans une autre couleur : éviter
  // les exercices miroirs successifs sans confondre les enchères codées.
  function decisionPattern(q,mode){
    const o=opener(q),a=bid(q);
    if(q.auction?.length===1){
      if(majorSupport(q))return 'fit-majeur|'+a[0];
      if(minorSupport(q))return 'fit-mineur|'+a[0];
      if(q.theme==='mineur'&&/^1[♣♦]$/.test(o)&&/^1[♥♠]$/.test(a))return 'reponse-majeure-sur-mineure';
      if(q.theme==='mineur'&&/^1[♣♦]$/.test(o)&&a==='1SA')return 'reponse-sa-sur-mineure';
      if(q.theme==='majeur'&&/^1[♥♠]$/.test(o)&&a==='1SA')return 'reponse-sa-sur-majeure';
    }
    if(mode==='legacy')return '';
    const concept=metadata(q)?.concept;
    if(!concept||!a)return '';
    const sequence=[...(Array.isArray(q.auction)?q.auction:[]),a]
      .map(v=>String(v).replace(/[\uFE0E\uFE0F]/g,'').trim().replace(/\s+/g,' ')).join('|');
    // Seulement les concepts naturels : ne jamais transformer un Texas,
    // une réponse au Blackwood ou une enchère conventionnelle en son miroir.
    // Les ouvertures mineures restent contrastées (meilleure mineure).
    const natural=/^(ouv\.majeure|mineur\.base|mineur\.soutien|majeur\.soutien|majeur\.base|red\.base|red\.bicolore|second\.base|intervenir\.base|apres_inter\.base|reponse_inter\.base|reveil\.base|apres_fit\.base|barrage\.ouverture|barrage\.reponse)$/.test(concept);
    const variants=[sequence];
    if(natural)for(let mask=1;mask<4;mask++){
      variants.push(sequence.replace(/[♥♠♣♦]/g,c=>({
        '♥':mask&1?'♠':'♥','♠':mask&1?'♥':'♠',
        '♣':mask&2?'♦':'♣','♦':mask&2?'♣':'♦'
      })[c]));
    }
    return concept+'|'+variants.sort()[0];
  }
  function passDeadlines(s,count,length){
    if(!count||s>2||length!==10)return [];
    return (s===0?[2,5,7]:[4,7]).slice(0,count);
  }
  function passOrderOK(deck,s){
    if(s>2||deck.length!==10)return true;
    const positions=deck.flatMap((q,i)=>openingPass(q)?[i+1]:[]);
    if(s===0&&(positions.length!==3||deck.some(q=>openingPass(q)&&!simplePass(q))))return false;
    if(s===1&&(!positions.length||positions.length>2))return false;
    if(s===2&&positions.length>1)return false;
    const deadlines=passDeadlines(s,positions.length,deck.length);
    return positions.every((pos,i)=>pos<=deadlines[i]&&(!i||pos-positions[i-1]>=2));
  }
  // Sélection et ordre indépendants. Les bornes de Passe sont dures ;
  // les autres critères d'alternance restent des coûts souples.
  function learningPairs(deck,state){
    const pairs=[];
    const already=test=>Object.keys(state.entries||{}).some(id=>test(id));
    const concept=q=>metadata(q)?.concept;
    const add=(a,b)=>{if(a.id!==b.id)pairs.push([a.id,b.id]);};
    const before=(first,then,seen)=>{if(!seen)for(const a of deck.filter(first))for(const b of deck.filter(then))add(a,b);};
    before(q=>concept(q)==='chelem.blackwood.declenchement',q=>concept(q)==='chelem.cles',already(id=>prerequis.byId[id]?.concept==='chelem.blackwood.declenchement'));
    const twoKey=q=>concept(q)==='chelem.cles'&&['5♥','5♠'].includes(bid(q));
    before(twoKey,q=>concept(q)==='chelem.blackwood.suite',!deck.some(twoKey));
    const request=q=>concept(q)==='sa.gambling'&&/^Partenaire : 3SA/.test(q.auction?.[0]||'')&&bid(q)==='4♣';
    const correct=q=>concept(q)==='sa.gambling'&&/^Vous : 3SA/.test(q.auction?.[0]||'');
    before(request,correct,already(id=>['SEF-L27-004','SEF-Q26-M2-015','SEF-Q685-D-035','SEF-Q685-D-174','V2-M2-042'].includes(id)));
    // V21: when these cases coexist, explain the convention through its
    // first use before asking for a continuation, even on a clean trajectory.
    if(state.completed===36){
      const trigger=q=>q.id==='SEF-Q400-D-006';
      before(q=>concept(q)==='forcing.base',trigger,false);
      before(trigger,q=>concept(q)==='forcing.troisieme'&&!trigger(q),false);
    }
    if(state.completed===53){
      const opening=q=>concept(q)==='sa.gambling'&&!(q.auction||[]).length;
      before(opening,q=>concept(q)==='sa.gambling'&&!opening(q),false);
    }
    if(state.completed===41){
      before(q=>q.theme==='multilandy',q=>q.id==='SEF-V486-021',false);
    }
    if(state.completed===35){
      before(q=>concept(q)==='fortes.redemande',q=>concept(q)==='fortes.suite',false);
      before(q=>q.theme==='fortes',q=>q.id==='SEF-Q400-D-003',false);
    }
    return pairs;
  }
  function learningOrderOK(deck,state){const pos=new Map(deck.map((q,i)=>[q.id,i]));return learningPairs(deck,state).every(([a,b])=>pos.get(a)<pos.get(b));}
  function logicalOrder(items,state,exerciseOf=x=>x.exercise,options={}){
    if(items.length<2)return items.slice();
    const s=state.completed;
    const prerequisites=learningPairs(items.map(exerciseOf),state);
    const salt=s+'|'+items.map(x=>exerciseOf(x).id).sort().join('|')+'|'+
      (state.journal||[]).slice(-2).map(ev=>referenceAnswers(ev).map(a=>a.result+Number(!!a.assisted)).join('')).join('|');
    const earlyOrder=s===1&&items.length===10&&items.filter(x=>openBid(exerciseOf(x))).length>=2;
    const totalPass=items.filter(x=>openingPass(exerciseOf(x))).length;
    const deadlines=options.targetedPassConsolidation?[]:passDeadlines(s,totalPass,items.length);
    const features=items.map(x=>{
      const q=exerciseOf(x);
      return {q,pattern:decisionPattern(q),concept:metadata(q)?.concept||'',
        answer:bid(q),shape:Array.isArray(q.shape)?q.shape.join(','):'',
        kind:x.kind||x.target||''};
    });
    const mixedKinds=new Set(features.map(x=>x.kind).filter(Boolean)).size>1;
    const priorityCounts=order=>{
      let exact=0,triples=0;
      for(let i=1;i<order.length;i++){
        const a=exerciseOf(order[i]),b=exerciseOf(order[i-1]);
        if(bid(a)===bid(b))exact++;
        if(s>0&&i>1&&a.theme===b.theme&&b.theme===exerciseOf(order[i-2]).theme)triples++;
      }
      return {exact,triples};
    };
    function search(mode='m4'){
    const legacy=mode==='legacy',wide=mode==='wide';
    let beam=[{seq:[],mask:0,cost:0,tie:0}];
    // Les sessions normales ont dix questions ; limite explicite pour API n<=20.
    for(let pos=0;pos<items.length;pos++){
      const next=[];
      for(const node of beam){
        const last=node.seq.length?exerciseOf(items[node.seq.at(-1)]):null,prev=node.seq.length>1?exerciseOf(items[node.seq.at(-2)]):null;
        const usedPass=node.seq.filter(i=>openingPass(exerciseOf(items[i]))).length;
        for(let i=0;i<items.length;i++){
          if(node.mask&(1<<i))continue;
          const q=exerciseOf(items[i]),pass=openingPass(q);
          if(prerequisites.some(([a,b])=>b===q.id&&!node.seq.some(j=>exerciseOf(items[j]).id===a)))continue;
          if(earlyOrder&&pos<2&&!openBid(q))continue;
          // Introduire chaque type de réponse simple avant le premier fit,
          // pas toutes ses variantes : sinon les deux fits miroir sont
          // mécaniquement repoussés en fin de séance.
          if(earlyOrder&&majorSupport(q)&&[minorMajor4,minorNotrump].some(test=>
            items.some(v=>test(exerciseOf(v)))&&!node.seq.some(j=>test(exerciseOf(items[j])))))continue;
          if(deadlines.length){
            if(pass&&last&&openingPass(last))continue;
            const used=usedPass+Number(pass);
            // Un choix n'est admissible que si chaque Passe restant peut
            // encore respecter sa borne et la séparation entre deux Passes.
            const remainingFeasible=deadlines.slice(used).every((deadline,k)=>
              pos+2+Number(pass)+2*k<=deadline);
            if(!remainingFeasible||used<deadlines.filter(d=>d<=pos+1).length)continue;
          }else if(!options.targetedPassConsolidation&&s===0&&totalPass&&items.length>=totalPass*2-1){
            if(pos===2&&!usedPass&&!pass)continue;
            if(pass&&last&&openingPass(last))continue;
            if(totalPass-usedPass-Number(pass)>Math.ceil((items.length-pos-1-Number(pass))/2))continue;
          }
          let c=0;
          const f=features[i],l=features[node.seq.at(-1)],p=features[node.seq.at(-2)],
            pp=features[node.seq.at(-3)];
          if(last){
            if(f.answer===l.answer)c+=legacy?100:wide?30000:300;
            if(legacy){
              const pattern=decisionPattern(q,'legacy');
              if(pattern&&pattern===decisionPattern(last,'legacy'))c+=100;
            }else{
            if(f.pattern&&f.pattern===l.pattern)c+=150;
            // Une deuxième main proche reste utile, mais pas immédiatement
            // ni après un seul exercice lorsque la séance offre une alternative.
            if(p&&f.pattern&&f.pattern===p.pattern)c+=18;
            if(p&&f.concept&&f.concept===l.concept&&f.concept===p.concept)c+=10;
            // Ne pas substituer un rythme ABAB mécanique à un bloc monotone.
            if(s>0&&pp&&q.theme===p.q.theme&&last.theme===pp.q.theme&&q.theme!==last.theme)c+=7;
            // Motifs intacts ; pénalité faible seulement sur les séries de 3.
            if(s>0&&mixedKinds&&p&&f.kind&&f.kind===l.kind&&f.kind===p.kind)c+=3;
            }
            if(s>0&&q.theme===last.theme)c+=3;
            if(s>0&&prev&&q.theme===last.theme&&q.theme===prev.theme)c+=legacy?100:wide?30000:300;
            if(q.h===last.h&&Number.isInteger(q.h))c+=8;
            if(f.shape&&f.shape===l.shape)c+=7;
            if(context(q)===context(last)&&opener(q))c+=5;
            if(s===0&&prev&&openingPass(prev)&&!openingPass(last)&&pass)c+=4;
          }
          next.push({seq:[...node.seq,i],mask:node.mask|(1<<i),cost:node.cost+c,
            tie:hash(salt+'|'+node.seq.join(',')+'|'+q.id)});
        }
      }
      if(!next.length){
        if(deadlines.length)throw Error('QPJB: ordre des Passes impossible');
        return items.slice();
      }
      next.sort((a,b)=>a.cost-b.cost||a.tie-b.tie);
      beam=next.slice(0,wide?192:48);
    }
    return beam[0].seq.map(i=>items[i]);
    }
    let ordered=search();
    let quality=priorityCounts(ordered);
    // Garder les anciennes garanties en priorité. Une recherche de secours
    // n'est utile que si la première solution présente une collision.
    if(quality.exact||quality.triples){
      const previous=search('legacy'),prior=priorityCounts(previous);
      if(quality.exact>prior.exact||quality.triples>prior.triples){
        ordered=previous;quality=prior;
      }
      if(quality.exact||quality.triples){
        const expanded=search('wide'),next=priorityCounts(expanded);
        if(next.exact<=quality.exact&&next.triples<=quality.triples&&
          next.exact+next.triples<quality.exact+quality.triples)ordered=expanded;
      }
    }
    return ordered;
  }
  // #528 — teacher-led curriculum. Generated from the three independently
  // reviewed plans; native eligibility, scoring, evidence and persistence remain.
  const PROGRAMME65=[{"o":"Décider Passe ou ouverture au palier de un selon H/HL, majeure cinquième, meilleure mineure et zones 1SA (15–17) / 2SA (20–21).","g":[["objectif",["SEF-013-1","SEF-N023-1","SEF-Q26-M1-003","SEF-V49-003","SEF-Q26-M1-002","SEF-Q400-A-001","SEF-Q400-A-003","SEF-Q400-A-004","SEF-Q400-A-005","SEF-Q400-A-006","SEF-Q400-A-007","SEF-Q685-A-009","SEF-Q685-A-010","SEF-Q685-A-011","SEF-Q685-A-012","SEF-Q685-A-013"],"initial"],["objectif",["SEF-012-1","SEF-N007-1","SEF-N005-1","SEF-009-1","SEF-Q400-A-009","SEF-Q400-A-010","SEF-Q400-A-011","SEF-Q400-A-012","SEF-Q400-A-013","SEF-Q400-A-014","SEF-Q400-A-015","SEF-Q685-A-014","SEF-Q685-A-015","SEF-Q685-A-016","SEF-Q685-A-017","SEF-Q685-A-018","SEF-Q685-A-019","SEF-Q685-A-020","SEF-Q685-A-021","SEF-Q685-A-022","SEF-Q685-A-023","SEF-Q685-A-024","SEF-Q685-A-025","SEF-Q685-A-026","SEF-Q685-A-027","SEF-Q685-A-028"],"initial"],["objectif",["SEF-006-2","SEF-007-2","SEF-V44-003","SEF-Q400-A-018","SEF-Q400-A-019","SEF-Q400-A-021","SEF-Q400-A-022","SEF-Q685-A-029","SEF-Q685-A-030","SEF-Q685-A-031","SEF-Q685-A-032","SEF-Q685-A-033","SEF-Q685-A-034","SEF-Q685-A-035"],"initial"],["objectif",["SEF-001-1","SEF-002-3","SEF-003-2","SEF-Q400-B-001","SEF-Q400-B-002","SEF-Q400-B-003","SEF-Q400-B-089","SEF-Q685-B-001","SEF-Q685-B-002","SEF-Q685-B-003","SEF-Q685-B-004","SEF-Q685-B-005","SEF-Q685-B-006"],"initial"]],"r":["SEF-013-1","SEF-N023-1","SEF-Q26-M1-003","SEF-012-1","SEF-N007-1","SEF-N005-1","SEF-009-1","SEF-006-2","SEF-007-2","SEF-003-2"]},{"o":"Choisir une première réponse naturelle; reconnaître un fit majeur 5–3 sans le confondre avec une ouverture.","g":[["objectif",["SEF-015-1","SEF-016-3","SEF-020-3","SEF-024-2","SEF-Q400-A-026","SEF-Q400-A-028","SEF-Q400-A-029","SEF-Q400-A-030","SEF-Q400-A-031","SEF-Q400-A-032","SEF-Q400-A-033","SEF-Q400-A-034","SEF-Q685-A-038","SEF-Q685-A-039","SEF-Q685-A-040","SEF-Q685-A-041","SEF-Q685-A-042","SEF-Q685-A-043","SEF-Q685-A-044","SEF-Q685-A-045","SEF-Q685-A-046","SEF-Q685-A-047","SEF-Q685-A-048","SEF-Q685-A-049","SEF-Q685-A-050","SEF-Q685-A-051","SEF-Q685-A-052","SEF-Q685-A-053","SEF-Q685-A-054","SEF-Q685-A-055","SEF-Q685-A-056","SEF-Q685-A-057","SEF-Q685-A-058","SEF-Q685-A-059","SEF-Q685-A-060"],"initial"],["objectif",["SEF-V410-022","SEF-PN26-M1-005","SEF-N048-3","SEF-028-2","SEF-N068-1","SEF-Q400-A-036","SEF-Q400-A-037","SEF-Q400-A-038","SEF-Q685-A-061","SEF-Q685-A-062","SEF-Q685-A-063","SEF-Q685-A-064","SEF-PN26-M1-006"],"initial"],["rappel",["SEF-012-1","SEF-N007-1","SEF-006-2"],"initial"],["reserve",["SEF-Q400-A-035","SEF-Q685-A-036","SEF-Q685-A-037"],"extension_conditionnelle"]],"r":["SEF-012-1","SEF-N007-1","SEF-015-1","SEF-016-3","SEF-020-3","SEF-024-2","SEF-V410-022","SEF-PN26-M1-005","SEF-028-2","SEF-N068-1"]},{"o":"Distinguer fit insuffisant, soutien simple et soutien invitant ; répondre sans fit puis découvrir le 2SA fitté avec trois atouts.","g":[["objectif",["SEF-PN26-M1-021","SEF-N048-3","SEF-030-1","SEF-V49-010","SEF-Q400-A-043","SEF-Q400-A-045","SEF-Q685-A-070","SEF-Q685-A-071","SEF-Q685-A-072","SEF-Q685-A-073","SEF-028-2","SEF-PN26-M1-032"],"initial"],["objectif",["SEF-027-1","SEF-V44-010","SEF-V44-009","SEF-Q400-A-046","SEF-Q400-A-047","SEF-Q400-A-048","SEF-Q400-A-049","SEF-Q400-A-050","SEF-Q685-A-074","SEF-Q685-A-075","SEF-Q685-A-076","SEF-Q685-A-077","SEF-Q685-A-078","SEF-Q685-A-079"],"initial"],["objectif",["SEF-V410-022","SEF-N061-2","SEF-N068-1","SEF-Q400-A-039","SEF-Q400-A-040","SEF-Q400-A-041","SEF-Q685-A-065","SEF-Q685-A-066","SEF-Q685-A-067","SEF-Q685-A-068","SEF-Q685-A-069","SEF-N064-2","SEF-N064-3","SEF-N065-2","SEF-N066-1","SEF-N066-3","SEF-N067-1","SEF-N074-1","SEF-N074-3","SEF-N075-2","SEF-N075-1","SEF-N076-2","SEF-N076-1","SEF-N077-1","SEF-N077-3","SEF-N078-2","SEF-N079-2","SEF-N079-1","SEF-V49-012","SEF-Q26-M1-012","V2-M1-034","V2-M1-035","V2-M1-036"],"initial"],["objectif",["SEF-N045-1","SEF-N045-3","SEF-V44-008","SEF-V49-008","SEF-V419-003","V2-M1-023"],"apres_exposition"],["rappel",["SEF-015-1","SEF-020-3","SEF-Q26-M1-003"],"initial"],["transition",["SEF-PN26-M1-022"],"initial"]],"r":["SEF-PN26-M1-021","SEF-N048-3","SEF-027-1","SEF-V44-010","SEF-V410-022","SEF-N061-2","SEF-N068-1","SEF-015-1","SEF-020-3","SEF-Q26-M1-003"]},{"o":"Sur 1SA sans majeure à rechercher, choisir Passe/2SA/3SA et accepter ou refuser une invitation ; rappeler les ouvertures.","g":[["objectif",["SEF-N088-1","SEF-N091-3","SEF-033-1","SEF-031-2","SEF-032-1","SEF-Q400-B-007","SEF-Q400-B-008","SEF-Q400-B-010","SEF-Q400-B-011","SEF-Q685-B-009","SEF-Q685-B-010","SEF-Q685-B-011","SEF-Q685-B-012","SEF-Q685-B-013","SEF-Q685-B-014","SEF-Q685-B-015","SEF-Q685-B-087","SEF-Q685-B-088","SEF-N090-1","SEF-EDITORIAL-S4-V16-MIN","SEF-EDITORIAL-S4-V16-MAX"],"initial"],["transition",["SEF-004-1","SEF-005-1"],"initial"],["rappel",["SEF-002-1","SEF-001-1","SEF-012-1","SEF-Q26-M1-003","SEF-PN26-M1-005","SEF-020-3","SEF-N068-1"],"initial"]],"r":["SEF-002-1","SEF-004-1","SEF-V44-003","SEF-Q400-B-007","SEF-Q400-B-008","SEF-Q400-B-010","SEF-N091-3","SEF-N090-1","SEF-EDITORIAL-S4-V16-MIN","SEF-EDITORIAL-S4-V16-MAX","SEF-N088-1","SEF-033-1","SEF-012-1","SEF-Q26-M1-003","SEF-PN26-M1-005","SEF-020-3","SEF-N068-1"]},{"o":"Choisir la redemande de l’ouvreur : régularité, sixième, soutien quatrième simple ou à saut (zone 2).","g":[["objectif",["SEF-044-1","SEF-N117-1","SEF-Q400-A-052","SEF-Q685-A-099","SEF-Q685-A-100","SEF-Q685-A-101","SEF-N124-1","SEF-V49-018","SEF-V49-037"],"initial"],["objectif",["SEF-048-1","SEF-050-2","SEF-Q400-A-056","SEF-Q685-A-104","SEF-Q685-A-105","SEF-Q685-A-106","SEF-V49-036"],"initial"],["objectif",["SEF-N106-1","SEF-V49-021","SEF-N107-2","SEF-Q400-A-060","SEF-Q400-A-061","SEF-Q400-A-062","SEF-Q685-A-108","SEF-Q685-A-109","SEF-Q685-A-110","SEF-V49-042"],"initial"],["rappel",["SEF-V410-022","SEF-PN26-M1-005","SEF-N091-3","SEF-033-1","SEF-015-1","SEF-020-3"],"initial"],["transition",["SEF-V411-006"],"initial"]],"r":["SEF-044-1","SEF-048-1","SEF-N107-2","SEF-V49-021","SEF-V410-022","SEF-PN26-M1-005","SEF-N091-3","SEF-033-1","SEF-015-1","SEF-020-3"]},{"o":"Choisir Texas majeur avec une main faible ou de manche, distinguer Stayman et approfondir les redemandes naturelles.","g":[["objectif",["SEF-N082-2"],"initial"],["objectif",["SEF-V44-016"],"initial"],["objectif",["SEF-039-2"],"initial"],["objectif",["SEF-040-2"],"initial"],["objectif",["SEF-034-1"],"initial"],["objectif",["SEF-036-1"],"initial"],["objectif",["SEF-045-1"],"initial"],["objectif",["SEF-V411-003"],"initial"],["objectif",["SEF-Q685-A-113"],"initial"],["objectif",["SEF-049-1"],"initial"]],"r":["SEF-N082-2","SEF-V44-016","SEF-039-2","SEF-040-2","SEF-034-1","SEF-036-1","SEF-045-1","SEF-V411-003","SEF-Q685-A-113","SEF-049-1"]},{"o":"Après Texas : rectification, partielle, invitation et manche. Découvrir les réponses au Stayman.","g":[["objectif",["V2-M1-027"],"initial"],["objectif",["SEF-PN26-M1-016"],"initial"],["objectif",["SEF-V3-017-2"],"initial"],["objectif",["SEF-V44-026"],"initial"],["objectif",["SEF-V44-028"],"initial"],["objectif",["SEF-V44-031"],"initial"],["objectif",["SEF-V49-022"],"initial"],["objectif",["SEF-V3-011-1"],"initial"],["objectif",["SEF-V3-013-4"],"initial"],["objectif",["SEF-V416-007"],"initial"]],"r":["V2-M1-027","SEF-PN26-M1-016","SEF-V3-017-2","SEF-V44-026","SEF-V44-028","SEF-V44-031","SEF-V49-022","SEF-V3-011-1","SEF-V3-013-4","SEF-V416-007"]},{"o":"Conclure après Stayman, découvrir les réponses naturelles à 2SA et les secondes enchères du répondant ; décision minimale après fit.","g":[["objectif",["SEF-V3-015-1"],"initial"],["objectif",["SEF-V3-005-1"],"initial"],["objectif",["SEF-V3-002-1"],"initial"],["objectif",["SEF-V3-006-3"],"initial"],["objectif",["SEF-Q400-B-033"],"initial"],["objectif",["SEF-Q685-B-018"],"initial"],["objectif",["SEF-V3-018-1"],"initial"],["objectif",["SEF-V422-007"],"initial"],["objectif",["SEF-V4-001-1"],"initial"],["objectif",["SEF-V410-001"],"initial"]],"r":["SEF-V3-015-1","SEF-V3-005-1","SEF-V3-002-1","SEF-V3-006-3","SEF-Q400-B-033","SEF-Q685-B-018","SEF-V3-018-1","SEF-V422-007","SEF-V4-001-1","SEF-V410-001"]},{"o":"Transposer Stayman et Texas à 2SA ; après soutien majeur, distinguer conclusion, essai généralisé et essai ciblé.","g":[["objectif",["SEF-N101-3"],"initial"],["objectif",["SEF-N104-1"],"initial"],["objectif",["SEF-Q26-M2-007"],"initial"],["objectif",["SEF-Q400-A-088"],"initial"],["objectif",["SEF-V4-002-1"],"initial"],["objectif",["SEF-V44-052"],"initial"],["objectif",["SEF-V44-023"],"initial"],["objectif",["SEF-V49-024"],"initial"],["objectif",["SEF-V412-001"],"initial"],["objectif",["SEF-V44-014"],"initial"]],"r":["SEF-N101-3","SEF-N104-1","SEF-Q26-M2-007","SEF-Q400-A-088","SEF-V4-002-1","SEF-V44-052","SEF-V44-023","SEF-V49-024","SEF-V412-001","SEF-V44-014"]},{"o":"Répondre au Stayman et au Texas sur 2SA ; accepter ou refuser les invitations après fit, choisir la meilleure manche.","g":[["objectif",["SEF-L40-001"],"initial"],["objectif",["SEF-L38-001"],"initial"],["objectif",["SEF-L23-006"],"initial"],["objectif",["SEF-Q26-M2-008"],"initial"],["objectif",["SEF-V4-009-1"],"initial"],["objectif",["SEF-V4-010-1"],"initial"],["objectif",["SEF-V486-008"],"initial"],["objectif",["SEF-V486-007"],"initial"],["objectif",["SEF-Q26-M2-021"],"initial"],["objectif",["SEF-V3-004-1"],"initial"]],"r":["SEF-L40-001","SEF-L38-001","SEF-L23-006","SEF-Q26-M2-008","SEF-V4-009-1","SEF-V4-010-1","SEF-V486-008","SEF-V486-007","SEF-Q26-M2-021","SEF-V3-004-1"]},{"o":"Reconnaître le bicolore économique (retour au palier de deux) et décider ensuite en tant que répondant. Réinvestir le 2SA fitté direct découvert en S3 (suite en S12).","g":[["objectif",["SEF-042-2","SEF-049-1","SEF-Q400-A-064","SEF-Q400-A-065","SEF-Q685-A-112","SEF-Q685-A-113","SEF-Q685-A-114","SEF-Q685-A-116","SEF-Q685-A-117","SEF-Q685-A-118"],"initial"],["objectif",["SEF-051-1","SEF-N126-1","SEF-Q400-A-067","SEF-Q685-A-120","SEF-Q685-A-121","SEF-Q685-A-122","SEF-Q685-A-124","SEF-Q685-A-125","SEF-Q685-A-126","SEF-V410-001"],"apres_exposition"],["objectif",["SEF-V49-022","SEF-V49-025","SEF-Q400-A-074","SEF-Q685-A-128","SEF-Q685-A-129"],"initial"],["objectif",["SEF-052-3","SEF-054-1","SEF-Q400-A-075","SEF-Q400-A-077","SEF-Q685-A-085","SEF-Q685-A-094","SEF-Q685-A-098","SEF-052-1","SEF-054-2"],"apres_exposition"],["rappel",["SEF-048-1","SEF-044-1","SEF-N106-1","SEF-V410-022","SEF-Q400-A-057","SEF-Q400-A-058","SEF-N132-1","SEF-N133-2"],"initial"],["transition",["SEF-PN26-M1-022"],"initial"]],"r":["SEF-042-2","SEF-049-1","SEF-051-1","SEF-V49-022","SEF-052-3","SEF-054-1","SEF-048-1","SEF-044-1","SEF-N106-1","SEF-V410-022"]},{"o":"Distinguer 2SA essai de l'ouvreur et 2SA fitté direct du répondant; accepter ou refuser l'invitation.","g":[["objectif",["SEF-V4-009-1","SEF-V4-010-1","SEF-V416-006","SEF-V421-012","SEF-V423-003","SEF-Q400-A-093","SEF-Q400-A-095","SEF-Q685-A-159","SEF-Q685-A-160","SEF-Q685-A-163","SEF-Q685-A-164","SEF-Q685-A-165","SEF-Q685-A-166","SEF-Q685-A-167","SEF-Q685-A-168","SEF-Q685-A-169","SEF-Q685-A-170","V2-M3-033","V2-M3-034","SEF-V423-002"],"initial"],["objectif",["SEF-N051-2","SEF-N056-1","SEF-PN26-M1-022","SEF-Q685-A-131","SEF-Q685-A-132","SEF-Q685-A-134","SEF-Q685-A-135","SEF-Q685-A-136","SEF-Q685-A-137","SEF-Q685-A-138","SEF-PN26-M1-023"],"initial"],["objectif",["SEF-V486-007","SEF-V486-008","SEF-Q400-A-099","SEF-Q400-A-100","SEF-Q685-A-140","SEF-Q685-A-141","SEF-Q685-A-142","SEF-Q685-A-143","SEF-Q685-A-144","SEF-Q685-A-145","SEF-Q685-A-146","SEF-Q685-A-147","SEF-Q685-A-148","SEF-Q685-A-149","SEF-Q685-A-150"],"apres_exposition"],["rappel",["V2-M1-039","SEF-V4-002-1","SEF-032-1","SEF-V44-010","SEF-N048-3"],"initial"]],"r":["SEF-V4-009-1","SEF-V4-010-1","SEF-N051-2","SEF-N056-1","SEF-V486-007","SEF-V486-008","V2-M1-039","SEF-V4-002-1","SEF-032-1","SEF-V44-010"]},{"o":"Transposer Stayman/Texas à 2SA en zone de manche; distinguer la rectification fittée sur 2SA de celle de 1SA.","g":[["objectif",["SEF-N101-3","SEF-N102-2","SEF-Q400-B-039","SEF-Q400-B-040","SEF-Q685-B-025","SEF-Q685-B-026","SEF-Q685-B-027"],"initial"],["objectif",["SEF-N104-1","SEF-N105-1","SEF-Q400-B-041","SEF-Q400-B-042","SEF-Q685-B-038","SEF-Q685-B-039","SEF-Q685-B-040"],"initial"],["objectif",["SEF-L40-001","SEF-L41-001","SEF-L43-005","SEF-L38-001","SEF-Q400-B-043","SEF-Q400-B-091","SEF-Q400-B-092","SEF-Q400-B-093","SEF-Q685-B-089","SEF-Q685-B-090","SEF-Q685-B-091","SEF-Q685-B-092","SEF-Q685-B-093","SEF-Q685-B-094","SEF-Q685-B-095","SEF-Q685-B-096","SEF-Q685-B-097"],"apres_exposition"],["objectif",["SEF-Q26-M2-008","SEF-L23-006","SEF-Q26-M2-009","SEF-Q400-B-025","SEF-Q400-B-094","SEF-Q685-B-049","SEF-Q685-B-098","SEF-Q685-B-099","SEF-Q685-B-100","SEF-Q685-B-101","SEF-Q685-B-102","SEF-Q685-B-103","SEF-Q685-B-104","SEF-Q685-B-106"],"apres_exposition"],["rappel",["SEF-041-2","SEF-N097-3","SEF-V3-017-2","SEF-V44-028","SEF-034-1","SEF-039-2","SEF-Q400-B-018"],"initial"]],"r":["SEF-N101-3","SEF-N104-1","SEF-N105-1","SEF-L40-001","SEF-L41-001","SEF-L43-005","SEF-L38-001","SEF-Q26-M2-008","SEF-L23-006","SEF-V3-017-2"]},{"o":"Identifier le Texas mineur sur 1SA : 2♠ Trèfle, 3♣ Carreau. Distinguer une main faible visant la partielle d’une main forte préparant la suite des enchères.","g":[["objectif",["SEF-V482-001","SEF-V482-002","SEF-Q26-M2-005","SEF-PN26-M1-011","SEF-Q400-B-045","SEF-Q400-B-046","SEF-Q400-B-095","SEF-Q400-B-096","SEF-Q685-B-060","SEF-Q685-B-061","SEF-Q685-B-062","SEF-Q685-B-063","SEF-Q685-B-115","SEF-Q685-B-116","SEF-Q685-B-161"],"initial"],["transition",["SEF-L25-008","SEF-L37-004"],"report_S15"],["rappel",["SEF-037-1","SEF-038-1","SEF-034-1","SEF-V3-017-2","SEF-032-1","SEF-N106-1","SEF-048-1"],"initial"]],"r":["SEF-V482-001","SEF-V482-002","SEF-Q26-M2-005","SEF-037-1","SEF-038-1","SEF-034-1","SEF-V3-017-2","SEF-032-1","SEF-N106-1","SEF-048-1"]},{"o":"Réinvestir les enchères naturelles et les conventions déjà introduites; terminer une rectification mineure reportée, sans convention indépendante nouvelle.","g":[["objectif",["SEF-032-1","SEF-N094-3","SEF-039-2","SEF-V3-001-1","SEF-V44-026","SEF-L06-017","SEF-L06-018","SEF-Q26-M1-014","V2-M1-038","V2-M1-044"],"initial"],["objectif",["SEF-044-1","SEF-048-1","SEF-N106-1","SEF-052-3","SEF-054-1","SEF-051-1","SEF-V49-041","SEF-V49-020","SEF-045-1","SEF-N120-1"],"initial"],["objectif",["SEF-PN26-M1-021","SEF-N048-3","SEF-Q26-M1-003","SEF-V44-003"],"initial"],["transition",["SEF-L25-008","SEF-L37-004","SEF-Q400-B-047","SEF-Q400-B-048","SEF-Q400-B-097","SEF-Q685-B-064","SEF-Q685-B-065","SEF-Q685-B-066","SEF-Q685-B-067","SEF-Q685-B-119","SEF-Q685-B-120","SEF-Q685-B-121"],"initial"],["transition",["SEF-V486-007","SEF-V486-008","SEF-L40-001","SEF-Q26-M2-008","V2-M3-039","V2-M3-040"],"initial"]],"r":["SEF-032-1","SEF-N094-3","SEF-039-2","SEF-044-1","SEF-048-1","SEF-N106-1","SEF-052-3","SEF-054-1","SEF-L25-008","SEF-L37-004"]},{"o":"Décider intervenir naturellement ou passer après ouverture adverse; longueur, qualité, force et palier.","g":[["objectif",["SEF-V3-027-2","SEF-V3-031-2","SEF-V3-035-4","SEF-Q400-C-001","SEF-Q400-C-002","SEF-Q400-C-003","SEF-Q400-C-004","SEF-Q685-C-001","SEF-V3-028-1","SEF-V3-036-1","SEF-L27-002","V2-M4-013","V2-M4-015","V2-M4-019"],"initial"],["objectif",["SEF-V3-051-3","SEF-V3-052-1","SEF-Q400-C-005","SEF-Q400-C-006","SEF-Q685-C-003","SEF-Q685-C-004","SEF-V3-055-2","SEF-L27-001","SEF-Q26-M4-005","V2-M4-007","V2-M4-012","V2-M4-016","V2-M4-018"],"initial"],["objectif",["SEF-V3-037-1","SEF-Q400-C-007","SEF-Q400-C-008","SEF-Q400-C-009","SEF-Q685-C-002","SEF-V3-038-4","V2-M4-017"],"apres_exposition"],["rappel",["SEF-006-2","SEF-Q26-M1-003","SEF-N048-3","SEF-044-1","SEF-032-1"],"initial"],["reserve",["SEF-Q400-C-010","SEF-Q685-C-005","SEF-V3-043-3","V2-M4-011"],"extension_conditionnelle"]],"r":["SEF-V3-027-2","SEF-V3-035-4","SEF-V3-051-3","SEF-V3-052-1","SEF-V3-037-1","SEF-006-2","SEF-Q26-M1-003","SEF-N048-3","SEF-044-1","SEF-032-1"]},{"o":"Choisir un contre d'appel plutôt qu'une intervention naturelle, puis répondre au contre au palier approprié.","g":[["objectif",["SEF-V3-047-4","SEF-V3-049-2","SEF-V3-050-1","SEF-Q400-C-026","SEF-Q400-C-027","SEF-Q400-C-028","SEF-Q685-C-028","SEF-Q685-C-029","V2-M4-014"],"initial"],["objectif",["SEF-V3-057-1","SEF-V3-058-3","SEF-Q400-C-030","SEF-Q400-C-031","SEF-Q400-C-032","SEF-Q400-C-034","SEF-Q685-C-030","SEF-Q685-C-031","SEF-Q685-C-032","SEF-Q685-C-079","SEF-Q685-C-080","SEF-Q685-C-160","SEF-V3-057-4","SEF-V3-063-1","V2-M4-021","V2-M4-022"],"initial"],["objectif",["SEF-V3-065-3","SEF-Q400-C-036","SEF-Q400-C-037","SEF-Q400-C-038","SEF-Q685-C-036","SEF-Q685-C-037","SEF-Q685-C-038","SEF-Q685-C-039","SEF-Q685-C-159","SEF-V3-068-4","V2-M4-024","V2-M4-025","V2-M4-026"],"apres_exposition"],["rappel",["SEF-V3-031-2","SEF-V3-035-4","SEF-V3-051-3","SEF-N048-3"],"initial"],["reserve",["SEF-Q400-C-035","SEF-Q685-C-033","SEF-Q685-C-034","SEF-Q685-C-035"],"extension_conditionnelle"],["reserve",["SEF-Q400-C-039","SEF-Q685-C-040","SEF-Q685-C-081","SEF-Q685-C-157","SEF-Q685-C-158","SEF-V3-072-1","V2-M4-027","V2-M4-028"],"extension_conditionnelle"]],"r":["SEF-V3-047-4","SEF-V3-049-2","SEF-V3-057-1","SEF-V3-058-3","SEF-V3-065-3","SEF-V3-031-2","SEF-V3-035-4","SEF-V3-051-3","SEF-N048-3","SEF-V3-050-1"]},{"o":"Répondre à l'intervention naturelle du partenaire : soutien simple, Passe, SA avec arrêt ou nouvelle couleur naturelle.","g":[["objectif",["SEF-V4-025-2","SEF-V4-027-1","SEF-V4-029-1","SEF-Q400-C-014","SEF-Q400-C-015","SEF-Q685-C-013","SEF-Q685-C-014"],"initial"],["objectif",["SEF-V4-028-1","SEF-Q400-C-016","SEF-Q400-C-017","SEF-Q685-C-015"],"initial"],["objectif",["SEF-V413-009","SEF-Q400-C-018","SEF-Q685-C-016","SEF-Q685-C-078","SEF-L30-003"],"apres_exposition"],["rappel",["SEF-V3-057-1","SEF-V3-035-4","SEF-PN26-M1-005","SEF-N048-3","SEF-032-1"],"initial"],["reserve",["SEF-Q400-C-019","SEF-Q685-C-017","SEF-V4-026-4","SEF-V4-034-4"],"extension_conditionnelle"]],"r":["SEF-V4-025-2","SEF-V4-027-1","SEF-V4-028-1","SEF-V413-009","SEF-V4-029-1","SEF-V3-057-1","SEF-V3-035-4","SEF-PN26-M1-005","SEF-N048-3","SEF-032-1"]},{"o":"Après intervention adverse sur notre ouverture, choisir soutien, réponse naturelle ou contre Spoutnik selon séquence.","g":[["objectif",["SEF-V3-074-3","SEF-V44-041","SEF-V413-011","SEF-V3-085-3","SEF-Q400-C-047","SEF-Q400-C-048","SEF-Q400-C-049","SEF-Q400-C-050","SEF-Q400-C-051","SEF-Q400-C-052","SEF-Q400-C-053","SEF-Q400-C-055","SEF-Q400-C-056","SEF-Q685-C-052","SEF-Q685-C-053","SEF-Q685-C-054","SEF-Q685-C-055","SEF-Q685-C-056","SEF-Q685-C-057","SEF-Q685-C-059","SEF-Q685-C-060","SEF-Q685-C-061","SEF-Q685-C-088","SEF-Q685-C-089","SEF-V44-042","SEF-V410-028","SEF-V411-013","SEF-V425-006"],"initial"],["objectif",["SEF-V410-025","SEF-Q400-C-054","SEF-Q685-C-058","SEF-Q685-C-090"],"apres_exposition"],["objectif",["SEF-V410-026","SEF-V417-010","SEF-Q400-C-057","SEF-Q400-C-058","SEF-Q685-C-062","SEF-Q685-C-063","SEF-Q685-C-091","SEF-Q685-C-092","SEF-V412-018"],"apres_exposition"],["rappel",["SEF-V3-047-4","SEF-V3-057-1","SEF-V4-025-2","SEF-V410-022","SEF-N048-3"],"initial"],["reserve",["SEF-Q400-C-059","SEF-Q685-C-064","SEF-Q685-C-065","SEF-V410-027","SEF-V3-086-2"],"extension_conditionnelle"],["reserve",["SEF-Q400-C-060","SEF-Q685-C-066","SEF-Q685-C-067"],"extension_conditionnelle"]],"r":["SEF-V3-074-3","SEF-V44-041","SEF-V413-011","SEF-V410-025","SEF-V410-026","SEF-V3-047-4","SEF-V3-057-1","SEF-V4-025-2","SEF-V410-022","SEF-N048-3"]},{"o":"Distinguer bicolore économique et cher selon le coût de la préférence et la force ; préparer les réponses au bicolore cher en S25.","g":[["objectif",["SEF-V44-020","SEF-V410-007","V1-M1-001","SEF-Q400-A-068","SEF-Q400-A-070","SEF-Q685-A-081","SEF-Q685-A-082","SEF-Q685-A-083","SEF-Q685-A-084","SEF-Q685-A-086","SEF-Q685-A-087","SEF-Q685-A-088","SEF-Q685-A-091","SEF-Q685-A-093","SEF-Q685-A-096","SEF-Q685-A-097"],"initial"],["objectif",["SEF-L15-001","SEF-L15-002","SEF-L15-003","SEF-L16-001","SEF-Q400-A-078","SEF-Q400-A-080","SEF-Q685-A-103","SEF-Q685-A-107","SEF-Q685-A-111","SEF-Q685-A-115","SEF-Q685-A-119","SEF-Q685-A-123","SEF-Q685-A-127","SEF-Q685-A-130","V2-M3-019","V2-M3-020","V2-M3-021","V2-M3-022"],"apres_exposition"],["rappel",["SEF-049-1","SEF-051-1","SEF-052-3","SEF-054-1","SEF-048-1","SEF-V412-006","SEF-V413-002","SEF-V425-001","V2-M3-031","V2-M3-032","SEF-V410-012","SEF-V410-013","SEF-V412-009"],"initial"]],"r":["SEF-V44-020","SEF-V410-007","V1-M1-001","SEF-L15-001","SEF-L15-002","SEF-L16-001","SEF-049-1","SEF-051-1","SEF-052-3","SEF-054-1"]},{"o":"Choisir ouverture naturelle, barrage ou Passe ; consolider le bicolore cher et la réponse.","g":[["objectif",["V2-M3-002"],"initial"],["objectif",["SEF-V413-013","V2-M3-001","V1-M1-001"],"initial"],["objectif",["V2-M3-019","V2-M3-020","V2-M3-021","V2-M3-022"],"initial"],["objectif",["SEF-V3-091-1","SEF-V3-092-3","SEF-V3-101-2","SEF-Q400-C-067","SEF-Q400-C-068","SEF-Q400-C-069","SEF-Q400-C-070","SEF-Q400-C-073","SEF-Q685-C-095","SEF-Q685-C-096","SEF-Q685-C-097","SEF-Q685-C-098","SEF-Q685-C-163","SEF-Q685-C-164","SEF-Q685-C-165","V2-M5-015"],""],["objectif",["SEF-V3-099-3","SEF-V3-100-2","SEF-Q400-C-071","SEF-Q400-C-072","SEF-Q685-C-099","V2-M5-013","V2-M5-016"],""],["objectif",["SEF-V419-001","SEF-V422-002","SEF-Q26-M1-004","SEF-Q400-A-023","SEF-Q400-A-024","SEF-Q400-A-025","SEF-Q685-A-001","SEF-Q685-A-002","SEF-Q685-A-003","SEF-Q685-A-004","SEF-Q685-A-005","SEF-Q685-A-006","SEF-Q685-A-007","SEF-Q685-A-008","SEF-Q685-C-100","SEF-Q685-C-101","V2-M5-014","SEF-Q400-C-073"],""],["reserve",["SEF-V3-095-1","SEF-V3-096-2","SEF-V44-046","SEF-V44-047"],""],["objectif",["SEF-Q400-C-067","SEF-Q400-C-069","SEF-Q685-C-097"],"v21_contraste"]],"r":["SEF-006-2","SEF-007-1","SEF-013-1","SEF-V3-091-1","SEF-V3-092-3","SEF-V3-101-2","SEF-V3-099-3","SEF-V3-100-2","SEF-V419-001","SEF-V422-002"]},{"o":"Consolider le deux faible (ouverture naturelle ou barrage), puis passer ou prolonger ; préparer le réveil par un premier contraste de position.","g":[["objectif",["SEF-V3-103-4","SEF-V3-104-4","SEF-V426-003","SEF-L09-023","SEF-Q400-C-074","SEF-Q400-C-075","SEF-Q400-C-076","SEF-Q400-C-077","SEF-Q685-C-102","SEF-Q685-C-103","SEF-Q685-C-104","SEF-Q685-C-105","SEF-Q685-C-106","SEF-Q685-C-107","SEF-V3-105-3","V2-M5-019","V2-M5-020"],""],["objectif",["SEF-V486-001","SEF-V486-003","SEF-Q400-C-078","SEF-Q400-C-079","SEF-Q685-C-108","SEF-Q685-C-109","SEF-Q685-C-110"],""],["reserve",["SEF-V3-107-1"],""],["objectif",["SEF-Q26-M5-007"],"v21_contraste"],["réinvestissement",["SEF-Q400-C-067","SEF-Q400-C-069","SEF-V3-094-1"],"v21_contraste"],["réinvestissement",["SEF-Q685-C-095","SEF-Q685-C-163","SEF-V3-091-1","SEF-V3-095-1"],"v21_contraste"]],"r":["SEF-V3-091-1","SEF-V3-099-3","SEF-026-3","SEF-V3-074-3","SEF-V3-103-4","SEF-V3-104-4","SEF-V426-003","SEF-L09-023","SEF-V486-001","SEF-V486-003"]},{"o":"Agir sur deux faible : couleur, contre d’appel, SA ou Passe ; réinvestir les réponses constructives et préparer le réveil.","g":[["objectif",["SEF-V470-007","SEF-V470-008","SEF-V470-009","SEF-V470-010","SEF-V470-011","SEF-Q400-C-011","SEF-Q400-C-012","SEF-Q400-C-013","SEF-Q400-C-029","SEF-Q685-C-006","SEF-Q685-C-007","SEF-Q685-C-008","SEF-Q685-C-009","SEF-Q685-C-010","SEF-Q685-C-011","SEF-Q685-C-012","SEF-Q685-C-073","SEF-Q685-C-074","SEF-Q685-C-075","SEF-Q685-C-076","SEF-Q685-C-077","SEF-Q26-M4-006"],""],["objectif",["SEF-V476-001","SEF-V476-002","SEF-Q400-C-040","SEF-Q400-C-041","SEF-Q400-C-042","SEF-Q685-C-041","SEF-Q685-C-042","SEF-Q685-C-043","SEF-Q685-C-044","SEF-Q685-C-082","SEF-Q685-C-083","V2-M4-029","V2-M4-030","V2-M4-031","V2-M4-032"],""],["reserve",["SEF-V476-008","SEF-V476-003","SEF-V476-005","SEF-Q400-C-043","SEF-Q400-C-044","SEF-Q400-C-045","SEF-Q400-C-046","SEF-Q685-C-045","SEF-Q685-C-046","SEF-Q685-C-047","SEF-Q685-C-048","SEF-Q685-C-049","SEF-Q685-C-050","SEF-Q685-C-051","SEF-Q685-C-084","SEF-Q685-C-085","SEF-Q685-C-086","SEF-Q685-C-087"],""],["réinvestissement",["SEF-V426-003","SEF-Q400-C-075","SEF-Q400-C-077","SEF-Q685-C-104"],"v21_contraste"]],"r":["SEF-V3-057-1","SEF-V3-058-3","SEF-V3-027-2","SEF-V470-007","SEF-V470-008","SEF-V470-009","SEF-V470-010","SEF-V470-011","SEF-V476-001","SEF-V476-002"]},{"o":"Reconnaître le réveil et sélectionner une action proportionnée au palier","g":[["objectif",["SEF-V4-048-1","SEF-V4-065-1","SEF-V4-053-3","SEF-Q400-C-033","SEF-Q400-C-080","SEF-Q400-C-081","SEF-Q400-C-082","SEF-Q400-C-083","SEF-Q685-C-111","SEF-Q685-C-112","SEF-Q685-C-113","SEF-Q685-C-114","SEF-Q685-C-115","SEF-Q685-C-116","SEF-Q685-C-117","SEF-Q685-C-118","SEF-Q685-C-119","SEF-Q685-C-120","SEF-Q685-C-121","SEF-L32-003","V2-M4-008","V2-M4-020","SEF-V44-060"],""],["objectif",["V2-M4-001","V2-M4-002","V2-M4-005","SEF-Q400-C-084","SEF-Q400-C-085","SEF-Q685-C-122","SEF-Q685-C-123","SEF-Q685-C-124","SEF-Q685-C-125","SEF-Q685-C-126","SEF-Q685-C-127","SEF-Q685-C-128","SEF-Q685-C-131"],""],["reserve",["SEF-V4-050-2","SEF-L10-018","SEF-Q26-M4-004","V2-M4-004"],""]],"r":["SEF-V470-007","SEF-V470-010","SEF-V3-031-2","SEF-V476-001","SEF-V4-048-1","SEF-V4-065-1","SEF-V4-053-3","V2-M4-001","V2-M4-002","V2-M4-005"]},{"o":"Distinguer 2SA fitté après intervention naturelle et Truscott après Contre","g":[["objectif",["SEF-V3-075-3","SEF-V3-082-1","SEF-Q400-C-086","SEF-Q400-C-087","SEF-Q400-C-088","SEF-Q400-C-089","SEF-Q400-C-090","SEF-Q685-C-132","SEF-Q685-C-133","SEF-Q685-C-134","SEF-Q685-C-135","SEF-Q685-C-136","SEF-Q685-C-137","SEF-Q685-C-138","SEF-Q685-C-139","SEF-Q685-C-140","SEF-Q685-C-141","SEF-Q685-C-142","SEF-V3-075-2","SEF-V425-008","SEF-V473-005","SEF-V473-006","SEF-V473-007","SEF-V473-008","SEF-L06-007","SEF-L13-009","SEF-L22-004","SEF-L26-004","SEF-L26-005","SEF-L33-004","V2-M5-001","V2-M5-003","V2-M5-004","V2-M5-011","V2-M5-012"],""],["objectif",["SEF-V470-005","SEF-V470-006","SEF-V44-045","SEF-Q400-C-091","SEF-Q400-C-092","SEF-Q400-C-093","SEF-Q685-C-143","SEF-Q685-C-144","SEF-Q685-C-145","SEF-Q685-C-146","SEF-Q685-C-166","SEF-Q685-C-167","SEF-Q685-C-168","SEF-V44-043","SEF-V413-012","SEF-V422-003","SEF-V470-004","SEF-V485-003","SEF-V485-008","SEF-L13-007","SEF-L14-015","SEF-L14-016","SEF-L22-003","SEF-L24-002","SEF-L28-007","SEF-L43-001","SEF-L44-003","V2-M5-002"],""],["reserve",["SEF-V3-081-3","SEF-V3-083-1","SEF-L42-001","V2-M5-005","V2-M5-010"],""],["reserve",["SEF-Q400-C-094","SEF-Q400-C-095","SEF-Q400-C-096","SEF-Q685-C-147","SEF-Q685-C-148","SEF-Q685-C-149","SEF-Q685-C-150","SEF-Q685-C-169","SEF-V472-001","SEF-V472-002","SEF-V472-003","SEF-V485-001","SEF-V485-002","SEF-V485-011","SEF-L09-003"],"extension_conditionnelle"]],"r":["SEF-N051-2","SEF-V3-074-3","SEF-V3-078-3","SEF-026-3","SEF-V4-025-2","SEF-V3-075-3","SEF-V3-082-1","SEF-V470-005","SEF-V470-006","SEF-V44-045"]},{"o":"Identifier si la redemande de l'ouvreur est libre ou forcée après intervention","g":[["objectif",["SEF-V471-001","SEF-V471-002","SEF-V471-003","SEF-V471-004","SEF-Q400-C-061","SEF-Q400-C-062","SEF-Q400-C-063","SEF-Q400-C-064","SEF-Q400-C-065","SEF-Q685-C-068","SEF-Q685-C-069","SEF-Q685-C-070","SEF-Q685-C-071","SEF-Q685-C-072","SEF-Q685-C-093","SEF-Q685-C-094","SEF-Q685-C-162","SEF-L32-002","V2-M3-017","V2-M3-018"],""],["objectif",["V2-M3-013","V2-M3-014","SEF-Q400-C-066","SEF-Q685-C-161"],""],["reserve",["SEF-V471-005","SEF-V471-006","SEF-L32-001","V2-M3-015","V2-M3-016","SEF-Q26-M5-010","V1-M1-003","V2-M5-007","V2-M5-008"],""],["reserve",["SEF-Q400-C-020","SEF-Q400-C-021","SEF-Q400-C-022","SEF-Q400-C-024","SEF-Q400-C-025","SEF-Q685-C-018","SEF-Q685-C-019","SEF-Q685-C-020","SEF-Q685-C-021","SEF-Q685-C-022","SEF-Q685-C-026","SEF-Q685-C-027"],"extension_conditionnelle"],["reserve",["SEF-Q400-C-023","SEF-Q685-C-023","SEF-Q685-C-024","SEF-Q685-C-025"],"extension_conditionnelle"],["reserve",["SEF-Q400-C-097","SEF-Q400-C-098","SEF-Q400-C-099","SEF-Q400-C-100","SEF-Q685-C-151","SEF-Q685-C-152","SEF-Q685-C-153","SEF-Q685-C-154","SEF-Q685-C-155","SEF-Q685-C-156","SEF-Q685-C-170","SEF-Q26-M5-003","SEF-Q26-M5-004","V1-M3-005","V1-M3-006","V1-M3-007"],"extension_conditionnelle"],["reserve",["SEF-L29-002","SEF-L29-003"],"consolidation"]],"r":["SEF-044-1","SEF-048-1","SEF-V3-074-3","SEF-V3-027-2","SEF-V471-001","SEF-V471-002","SEF-V471-003","SEF-V471-004","V2-M3-013","V2-M3-014"]},{"o":"Adapter la réponse de l'ouvreur à un contre d'entame sur Stayman ou Texas","g":[["objectif",["SEF-L25-001"],"initial"],["objectif",["SEF-L25-003"],"initial"],["objectif",["SEF-L25-001","SEF-L25-002","SEF-L25-003","SEF-Q400-B-009","SEF-Q685-B-033","SEF-Q685-B-036","SEF-Q685-B-044","SEF-Q685-B-056"],""],["objectif",["SEF-L25-004","SEF-L25-005","SEF-L25-006","SEF-Q400-B-014","SEF-Q685-B-057","SEF-Q685-B-058","SEF-Q685-B-059"],""],["reserve",["SEF-PN26-M1-017","SEF-PN26-M1-027","V2-M2-039","V2-M2-040","SEF-Q685-B-047"],""],["reserve",["SEF-Q400-B-098","SEF-Q685-B-117","SEF-Q685-B-118"],"extension_conditionnelle"]],"r":["SEF-034-1","SEF-V3-011-1","SEF-037-1","SEF-038-1","SEF-L25-001","SEF-L25-002","SEF-L25-003","SEF-L25-004","SEF-L25-005","SEF-L25-006"]},{"o":"Choisir la manche après Stayman ou Texas sur ouverture 2SA","g":[["objectif",["SEF-V3-021-2","SEF-V3-023-2","SEF-V3-024-1","SEF-Q685-B-048","SEF-Q685-B-050","SEF-Q685-B-105","SEF-Q685-B-107","SEF-Q685-B-109","SEF-Q685-B-110","SEF-Q685-B-111"],""],["objectif",["SEF-V3-025-1","SEF-V3-026-1","SEF-Q26-M2-022","SEF-Q400-B-044","SEF-Q685-B-021","SEF-Q685-B-028","SEF-Q685-B-045","SEF-Q685-B-054","SEF-Q685-B-055","SEF-Q685-B-108","SEF-Q685-B-112","SEF-Q685-B-113","SEF-Q685-B-114"],""],["reserve",[],""],["reserve",["SEF-Q400-B-049","SEF-Q400-B-050","SEF-Q400-B-051","SEF-Q685-B-068","SEF-Q685-B-122","SEF-Q685-B-123","SEF-Q685-B-163","SEF-Q685-B-164"],"extension_conditionnelle"],["reserve",["SEF-Q400-B-052","SEF-Q685-B-124","SEF-Q685-B-125","SEF-Q685-B-162"],"extension_conditionnelle"],["reserve",["SEF-Q400-B-053","SEF-Q400-B-054","SEF-Q685-B-069","SEF-Q685-B-126","SEF-Q685-B-127","SEF-Q685-B-128","SEF-Q685-B-129","SEF-Q685-B-130"],"extension_conditionnelle"],["reserve",["SEF-Q400-B-099"],"extension_conditionnelle"],["reserve",["V1-M1-002"],"consolidation_ciblee"]],"r":["SEF-L23-006","SEF-L39-001","SEF-L40-001","SEF-L38-001","SEF-V3-021-2","SEF-V3-023-2","SEF-V3-024-1","SEF-V3-025-1","SEF-V3-026-1","SEF-Q26-M2-022"]},{"o":"Déclencher le Roudi après 1m–1M–1SA si le soutien troisième reste utile","g":[["objectif",["SEF-V4-073-1","SEF-V4-079-3","SEF-Q400-B-055","SEF-Q400-B-056","SEF-Q400-B-057","SEF-Q400-B-058","SEF-Q685-B-070","SEF-Q685-B-071","SEF-Q685-B-074","SEF-Q685-B-131","SEF-Q685-B-132","SEF-Q685-B-133"],""],["objectif",["V2-M6-001","SEF-V4-074-3","SEF-V4-075-2","SEF-V4-080-4","SEF-Q400-B-059","SEF-Q400-B-060","SEF-Q400-B-061","SEF-Q400-B-062","SEF-Q685-B-072","SEF-Q685-B-073","SEF-Q685-B-134","SEF-Q685-B-135","SEF-Q685-B-136"],""],["reserve",[],""]],"r":["SEF-044-1","SEF-052-3","SEF-V49-022","SEF-048-1","SEF-V4-073-1","SEF-V4-079-3","V2-M6-001","SEF-V4-074-3","SEF-V4-075-2","SEF-V4-080-4"]},{"o":"Choisir Drury fitté ou réponse naturelle après un Passe initial","g":[["objectif",["SEF-V4-098-1","SEF-V4-104-1","SEF-Q26-M6-007","SEF-Q400-B-075","SEF-Q400-B-077","SEF-Q400-B-100","SEF-Q685-B-080","SEF-Q685-B-146","SEF-Q685-B-147","SEF-Q685-B-165","SEF-Q685-B-166"],""],["objectif",["SEF-V4-099-2","SEF-V4-100-2","SEF-V4-105-2","V2-M6-008","SEF-Q400-B-076","SEF-Q400-B-078","SEF-Q400-B-079","SEF-Q685-B-081","SEF-Q685-B-082","SEF-Q685-B-148","SEF-Q685-B-149","SEF-Q685-B-150","SEF-Q685-B-151"],""],["reserve",[],""],["reserve",["SEF-Q400-B-080","SEF-Q400-B-081","SEF-Q685-B-152","SEF-Q685-B-153","SEF-Q685-B-167"],"extension_conditionnelle"]],"r":["SEF-V419-001","SEF-V422-002","SEF-L01-E-03","SEF-026-3","SEF-V4-098-1","SEF-V4-104-1","SEF-V4-099-2","SEF-V4-100-2","SEF-V4-105-2","V2-M6-008"]},{"o":"Répondre au Roudi à trois réponses en distinguant longueur et force","g":[["objectif",["SEF-V4-076-3","SEF-V4-077-1","SEF-V4-078-1","SEF-Q400-B-063","SEF-Q400-B-064","SEF-Q400-B-065","SEF-Q685-B-075","SEF-Q685-B-076","SEF-Q685-B-077","SEF-Q685-B-139","SEF-Q685-B-140","SEF-Q685-B-141"],""],["objectif",["SEF-V4-082-1","SEF-V4-083-1","SEF-V4-084-1","SEF-Q400-B-066","SEF-Q400-B-067","SEF-Q400-B-068","SEF-Q685-B-078","SEF-Q685-B-079","SEF-Q685-B-137","SEF-Q685-B-138"],""],["reserve",["SEF-V4-089-1","SEF-V4-090-1","SEF-V4-095-2","SEF-V4-096-1"],""]],"r":["SEF-V4-073-1","SEF-V4-074-3","V2-M6-001","SEF-044-1","SEF-V4-076-3","SEF-V4-077-1","SEF-V4-078-1","SEF-V4-082-1","SEF-V4-083-1","SEF-V4-084-1"]},{"o":"Évaluer l'ouverture après Drury et exploiter la réponse 2♦ d'attente","g":[["objectif",["SEF-V4-101-2","SEF-V4-102-1","SEF-V4-107-3","SEF-V4-108-1","SEF-Q400-B-082","SEF-Q400-B-083","SEF-Q400-B-084","SEF-Q400-B-085","SEF-Q685-B-083","SEF-Q685-B-154","SEF-Q685-B-155","SEF-Q685-B-156","SEF-Q685-B-168","SEF-Q685-B-169"],""],["objectif",["SEF-V484-001","SEF-V484-003","SEF-L01-F-02","SEF-Q400-B-086","SEF-Q400-B-087","SEF-Q685-B-159","SEF-Q685-B-170"],""],["reserve",["V2-M6-011","V2-M6-012","SEF-Q685-B-157","SEF-Q685-B-158"],""],["reserve",["SEF-Q400-B-088","SEF-Q685-B-160"],"extension_conditionnelle"]],"r":["SEF-V4-098-1","SEF-V4-099-2","SEF-V4-104-1","SEF-V4-101-2","SEF-V4-102-1","SEF-V4-107-3","SEF-V4-108-1","SEF-V484-001","SEF-V484-003","SEF-L01-F-02"]},{"o":"Choisir 2♣ fort indéterminé, 2♦ forcing de manche ou ouverture naturelle","g":[["objectif",["SEF-V44-002","V2-M6-013","V2-M6-014","SEF-V45-002","SEF-Q400-D-021","SEF-Q400-D-023","SEF-Q685-D-157","SEF-Q685-D-158"],""],["objectif",["SEF-V45-003","SEF-V45-004","SEF-Q400-D-024","SEF-Q685-D-159","SEF-Q685-D-160"],""],["reserve",["SEF-L03-005"],""]],"r":["SEF-004-1","SEF-001-1","SEF-006-2","SEF-013-1","SEF-V44-002","V2-M6-013","V2-M6-014","SEF-V45-002","SEF-V45-003","SEF-V45-004"]},{"o":"Donner le relais ou la réponse aux As après une ouverture forte","g":[["objectif",["SEF-V45-005","SEF-V45-006","SEF-Q400-D-026","SEF-Q400-D-027","SEF-Q685-D-018","SEF-Q685-D-019"],""],["objectif",["SEF-V45-009","SEF-V45-010","SEF-V45-011","SEF-V45-012","SEF-V475-001","SEF-Q400-D-028","SEF-Q400-D-029","SEF-Q400-D-030","SEF-Q685-D-020","SEF-Q685-D-021","SEF-Q685-D-022","SEF-Q685-D-023","SEF-Q685-D-024"],""],["reserve",["SEF-V475-002","SEF-V475-003","SEF-V475-004","SEF-V475-005","SEF-Q685-D-025","SEF-Q685-D-026","SEF-Q685-D-027","SEF-Q685-D-028"],""],["reserve",["SEF-Q685-B-036","SEF-Q685-B-044"],"consolidation_ciblee"]],"r":["SEF-V44-002","V2-M6-014","SEF-004-1","SEF-V45-005","SEF-V45-006","SEF-V45-009","SEF-V45-010","SEF-V45-011","SEF-V45-012","SEF-V475-001"]},{"o":"Décrire la main de l'ouvreur après le relais fort","g":[["objectif",["SEF-V45-007","V1-M5-003","SEF-Q400-D-031","SEF-Q400-D-032","SEF-Q685-D-161","SEF-Q685-D-162"],""],["objectif",["V2-M6-019","V2-M6-020","SEF-V475-007","SEF-V45-008","SEF-Q685-D-164"],""],["reserve",[],""]],"r":["SEF-V45-005","SEF-V45-009","SEF-V45-003","V2-M6-014","SEF-V45-007","V1-M5-003","V2-M6-019","V2-M6-020","SEF-V475-007","SEF-V45-008"]},{"o":"Après ouverture forte, décider partielle ou manche ; comparer 2♣ fort indéterminé et 2♦ forcing de manche.","g":[["objectif",["SEF-V475-009","SEF-V475-010","SEF-Q400-D-035","SEF-Q685-D-030","SEF-Q685-D-166"],""],["objectif",["SEF-V486-023","SEF-V486-024","SEF-V486-025","SEF-Q400-D-033","SEF-Q400-D-034","SEF-Q685-D-031","SEF-Q685-D-168"],""],["reserve",["SEF-V487-005","SEF-L24-003","SEF-Q685-D-169"],""],["réinvestissement",["SEF-V45-007","V1-M5-003","SEF-Q400-D-032"],"v21_contraste"],["transition",["SEF-Q400-D-003"],"v21_contraste"],["réinvestissement",["SEF-Q400-D-031","SEF-Q685-D-162"],"v21_contraste"]],"r":["SEF-V45-007","V1-M5-003","SEF-V45-009","SEF-V45-005","SEF-L40-001","SEF-V475-009","SEF-V475-010","SEF-V486-023","SEF-V486-024","SEF-V486-025"]},{"o":"Identifier le besoin de troisième couleur forcing et le distinguer d'une enchère naturelle","g":[["objectif",["SEF-Q26-M6-001","SEF-L13-006","SEF-Q400-D-001","SEF-Q400-D-002","SEF-Q400-D-003","SEF-Q685-D-001","SEF-Q685-D-002","SEF-V45-022","SEF-V425-003"],""],["objectif",["SEF-Q400-D-006"],"initial"],["reserve",["SEF-L17-002","SEF-L17-003","SEF-L17-005","SEF-L17-012","SEF-Q685-D-145","SEF-Q685-D-147","SEF-Q685-D-148","SEF-V411-007"],""],["objectif",["SEF-Q400-D-005","SEF-L17-001"],"v21_contraste"]],"r":["SEF-048-1","SEF-052-3","SEF-044-1","SEF-V44-020","SEF-Q26-M6-001","SEF-L13-006","SEF-L17-001","SEF-L17-004","SEF-V45-013","SEF-V45-015"]},{"o":"Utiliser la quatrième couleur forcing puis reconnaître les priorités de l'ouvreur","g":[["objectif",["SEF-Q400-D-006"],"initial"],["objectif",["SEF-V45-013","SEF-V45-015","SEF-Q400-D-006","SEF-Q685-D-144"],""],["objectif",["SEF-Q26-M6-002","SEF-Q400-D-008","SEF-Q400-D-009"],""],["objectif",["SEF-V45-016","SEF-Q400-D-019","SEF-Q685-D-007"],""],["reserve",["SEF-V480-007","SEF-V480-010","SEF-V480-005","SEF-Q685-D-149","SEF-Q685-D-150"],""],["objectif",["SEF-Q400-D-005","SEF-L17-001"],"v21_contraste"],["objectif",["SEF-Q685-D-004","SEF-Q685-D-005","SEF-L17-004","SEF-Q400-D-004","SEF-Q685-D-141"],"v21_contraste"]],"r":["SEF-V45-013","SEF-V45-015","SEF-L13-006","SEF-V44-020","SEF-Q26-M6-001","SEF-Q26-M6-002","SEF-V480-001","SEF-V45-016","SEF-V480-003","SEF-V480-011"]},{"o":"Répondre aux troisième et quatrième couleurs forcing : soutien différé, tenue ou description naturelle.","g":[["objectif",["SEF-L17-001","SEF-L17-004","SEF-Q400-D-005","SEF-Q685-D-005"],""],["objectif",["SEF-V480-001","SEF-Q400-D-011","SEF-Q685-D-008"],""],["objectif",["SEF-V480-003","SEF-V480-011","SEF-Q685-D-010"],""]],"r":["SEF-V45-013","SEF-Q26-M6-002","SEF-V480-001","SEF-V480-003","SEF-L17-009","SEF-Q26-M3-006","SEF-V486-026","SEF-V486-027","SEF-V486-029","SEF-V486-030"]},{"o":"Choisir le contrat après une couleur forcing et exploiter le Roudi ou le Check-back.","g":[["objectif",["SEF-V44-062","SEF-V44-063","SEF-V44-064","SEF-V44-065","SEF-Q400-B-069","SEF-Q400-B-070","SEF-Q400-B-071","SEF-Q400-B-072","SEF-Q400-B-073","SEF-Q400-B-074","SEF-Q685-B-142","SEF-Q685-B-143","SEF-Q685-B-144","SEF-Q685-B-145"],""],["objectif",["SEF-Q26-M6-005","SEF-Q26-M6-006","V1-M5-006","SEF-Q400-D-020"],""],["objectif",["SEF-L17-009","SEF-Q26-M3-006","SEF-Q400-D-015","SEF-Q400-D-016","SEF-Q685-D-011"],""],["objectif",["SEF-V486-026","SEF-V486-027","SEF-Q400-D-018","SEF-Q685-D-152"],""],["objectif",["SEF-V486-029","SEF-V486-030","SEF-Q685-D-014","SEF-Q685-D-153"],""],["reserve",["V2-M6-031","V2-M6-032"],""],["reserve",["SEF-Q26-M3-005","V2-M6-029","V2-M6-030","V1-M5-005","SEF-Q685-D-012"],""]],"r":["SEF-V4-076-3","SEF-V4-083-1","SEF-V4-078-1","SEF-V44-062","SEF-V44-063","SEF-V44-064","SEF-V44-065","SEF-Q26-M6-005","SEF-Q26-M6-006","V1-M5-006"]},{"o":"Sur 1SA adverse, choisir une intervention Multi-Landy d’après les deux longueurs ou l’absence de distribution adaptée.","g":[["objectif",["SEF-V45-023","SEF-V45-024","SEF-Q400-D-041"],""],["objectif",["SEF-V45-025","SEF-V45-026","SEF-C2-001","SEF-Q400-D-043","SEF-Q685-D-043","V2-M5-025","SEF-PN26-M1-013"],""],["objectif",["SEF-C2-002","V2-M5-026","SEF-Q400-D-045","SEF-Q685-D-045","SEF-V45-028"],""],["objectif",["SEF-V45-030","SEF-Q26-M2-004","SEF-Q400-D-047","SEF-Q685-D-037","SEF-Q685-D-039","SEF-C2-003","V2-M5-021","V2-M5-023"],""],["objectif",["V2-M5-022","SEF-Q685-D-040"],""],["rappel",["SEF-V3-027-2"],""],["rappel",["SEF-V3-031-2"],""],["rappel",["SEF-031-2","SEF-031-1"],""],["rappel",["SEF-032-1"],""]],"r":["SEF-V45-023","SEF-V45-025","SEF-C2-002","SEF-V45-026","SEF-V45-030","V2-M5-022","SEF-V3-027-2","SEF-V3-031-2","SEF-031-2","SEF-032-1"]},{"o":"Après le Multi-Landy du partenaire, choisir une préférence faible, un relais ou un passe-ou-corrige explicitement convenu. Transition : distinguer le Multi-Landy adverse du Rubensohl de notre camp.","g":[["objectif",["SEF-V479-001","SEF-Q400-D-048","SEF-Q685-D-047","SEF-V479-007"],""],["objectif",["SEF-V479-002","SEF-Q685-D-048","SEF-Q685-D-056"],""],["objectif",["SEF-V479-003","SEF-Q400-D-049","SEF-Q685-D-049","SEF-Q685-D-050"],""],["objectif",["SEF-L14-001","SEF-Q685-D-051","SEF-Q685-D-052","SEF-Q26-M2-023"],""],["rappel",["SEF-V45-024","SEF-V45-023","SEF-Q685-D-042"],""],["rappel",["SEF-V45-027","SEF-Q400-D-046","SEF-Q685-D-046"],""],["rappel",["SEF-C2-001","SEF-V45-025","SEF-V45-026"],""],["rappel",["SEF-Q26-M2-004","SEF-V45-030","SEF-Q685-D-038"],""],["rappel",["SEF-V4-048-1","SEF-V4-048-2"],""],["rappel",["SEF-037-1","SEF-039-2"],""],["reserve",["SEF-V479-004","SEF-V479-008"],"consolidation"],["transition",["SEF-V486-021"],"v21_contraste"]],"r":["SEF-V479-001","SEF-V479-002","SEF-V479-003","SEF-L14-001","SEF-V45-024","SEF-V45-027","SEF-C2-001","SEF-Q26-M2-004","SEF-V4-048-1","SEF-037-1"]},{"o":"Sur notre 1SA perturbé, distinguer la réponse disponible au palier de deux du premier transfert Rubensohl. Introduire la rectification du transfert.","g":[["objectif",["SEF-V486-017","SEF-Q685-D-057"],""],["objectif",["SEF-V486-018","SEF-V486-019","SEF-Q685-D-058","SEF-Q685-D-059"],""],["objectif",["SEF-L01-C-01","SEF-Q685-D-060"],""],["objectif",["SEF-V486-021","SEF-Q400-D-051","SEF-Q685-D-061"],""],["objectif",["SEF-V479-005","SEF-Q685-D-053","SEF-Q685-D-055"],""],["objectif",["SEF-V479-006","SEF-Q400-D-050","SEF-Q685-D-054","SEF-V479-011"],""],["rappel",["SEF-038-1"],""],["rappel",["SEF-039-2","SEF-037-1"],""],["rappel",["SEF-V3-074-3","SEF-V3-076-3"],""],["rappel",["SEF-V3-078-3","SEF-V3-078-1"],""],["transition",["SEF-V481-013"],"v21_contraste"]],"r":["SEF-V486-017","SEF-V486-018","SEF-L01-C-01","SEF-V486-021","SEF-V479-005","SEF-V479-006","SEF-038-1","SEF-039-2","SEF-V3-074-3","SEF-V3-078-3"]},{"o":"Après une intervention naturelle sur notre 1SA, distinguer transfert rectifiable et Texas impossible, puis décrire majeure ou arrêt.","g":[["rappel",["SEF-C2-004","SEF-V486-021","SEF-V45-032","SEF-Q685-D-062"],""],["rappel",["SEF-C2-006","SEF-Q400-D-056","SEF-Q685-D-063","SEF-Q685-D-064","SEF-Q685-D-066","SEF-V45-033","SEF-V45-039","V2-M5-034"],""],["rappel",["SEF-L01-C-03","SEF-V45-034","SEF-Q400-D-054","SEF-V45-040","V2-M5-028"],""],["rappel",["SEF-V45-031","SEF-Q400-D-053"],""],["objectif",["SEF-V481-013","SEF-Q400-D-059","SEF-Q685-D-069"],""],["objectif",["SEF-V481-001","SEF-Q400-D-057","SEF-Q685-D-070","SEF-V481-002","SEF-V481-009","SEF-V481-016"],""],["objectif",["SEF-V481-003","SEF-Q400-D-058","SEF-Q685-D-071","SEF-V481-004","SEF-V481-010"],""],["objectif",["SEF-V481-007","SEF-Q685-D-072","SEF-V481-005","SEF-V481-015"],""],["rappel",["SEF-034-1"],""],["rappel",["SEF-031-1","SEF-031-2"],""],["reserve",["SEF-Q400-D-055","SEF-Q685-D-068","SEF-V45-035"],"extension_conditionnelle"],["objectif",["SEF-V481-014"],"v21_contraste"]],"r":["SEF-C2-004","SEF-C2-006","SEF-L01-C-03","SEF-V45-031","SEF-V481-013","SEF-V481-001","SEF-V481-003","SEF-V481-007","SEF-034-1","SEF-031-1"]},{"o":"Sur ouverture à la couleur adverse, reconnaître un bicolore Michaels précisé 5–5 et ne pas inventer une seconde longue.","g":[["objectif",["SEF-V45-041","SEF-V45-042","SEF-Q400-D-061","SEF-Q685-D-077"],""],["objectif",["SEF-V45-047","SEF-V45-048","SEF-Q400-D-063","SEF-Q685-D-083","SEF-Q685-D-084"],""],["objectif",["SEF-V45-049","SEF-Q400-D-064","SEF-Q685-D-085","SEF-Q685-D-086","V2-M5-035"],""],["objectif",["SEF-L01-D-04","SEF-Q400-D-060","SEF-Q685-D-073","SEF-Q685-D-075","SEF-Q26-M2-003","V2-M5-030"],""],["objectif",["SEF-Q26-M2-001","SEF-Q685-D-074","SEF-Q685-D-076","V1-M4-002","V2-M5-029","V2-M5-032"],""],["rappel",["SEF-V3-028-4"],""],["rappel",["SEF-V3-031-1"],""],["rappel",["SEF-C2-001","SEF-V45-025","SEF-V45-026"],""],["reserve",["SEF-Q26-M2-002"],"consolidation"],["reserve",["V1-M5-001","V1-M5-002"],"consolidation_ciblee"]],"r":["SEF-V45-041","SEF-V45-047","SEF-V45-048","SEF-V45-042","SEF-V45-049","SEF-L01-D-04","SEF-Q26-M2-001","SEF-V3-028-4","SEF-V3-031-1","SEF-C2-001"]},{"o":"Après Michaels précisé ou en réveil, choisir la préférence économique ou l’intervention adaptée à la position.","g":[["objectif",["SEF-V477-001","SEF-V477-003","SEF-Q400-D-067","SEF-Q685-D-087"],""],["objectif",["SEF-V477-002","SEF-V477-005","SEF-Q400-D-068","SEF-Q685-D-088"],""],["objectif",["SEF-V477-006","SEF-Q685-D-089","SEF-V477-008","SEF-V477-009"],""],["objectif",["SEF-V477-007","SEF-Q685-D-090","SEF-V477-014"],""],["objectif",["SEF-L10-016","SEF-Q685-D-092"],""],["objectif",["SEF-L38-003","SEF-Q685-D-093"],""],["rappel",["SEF-V45-043","SEF-Q400-D-065","SEF-Q685-D-079","V2-M5-036"],""],["rappel",["SEF-V45-044","SEF-Q400-D-066","SEF-Q685-D-080"],""],["rappel",["SEF-V4-048-2","SEF-V4-048-1"],""],["rappel",["SEF-V4-050-2"],""],["reserve",["SEF-L10-021","V1-M4-006","V1-M4-007"],"consolidation"]],"r":["SEF-V477-001","SEF-V477-002","SEF-V477-006","SEF-V477-007","SEF-L10-016","SEF-L38-003","SEF-V45-043","SEF-V45-044","SEF-V4-048-2","SEF-V4-050-2"]},{"o":"Sur notre ouverture et un bicolore adverse connu, choisir d’abord Passe, Contre ou 3SA ; préparer les cue-bids après consolidation, notamment en S75.","g":[["objectif",["V1-M4-003","V1-M4-004","V1-M4-005"],"initial"],["objectif",["SEF-V473-009","SEF-Q400-D-069","SEF-Q685-D-094","SEF-L19-003","SEF-L36-004","SEF-L43-002"],""],["objectif",["SEF-V473-010","SEF-Q400-D-070","SEF-Q685-D-095","SEF-L22-001","SEF-L37-003"],""],["objectif",["SEF-L09-029","SEF-Q685-D-096","SEF-L19-002","SEF-L33-001","V2-M5-038"],""],["objectif",["SEF-L19-001","SEF-Q685-D-097"],""],["rappel",["SEF-V477-003","SEF-V477-001"],""],["rappel",["SEF-V477-005","SEF-V477-002","SEF-Q685-D-091"],""],["rappel",["SEF-V45-045","SEF-Q685-D-081"],""],["objectif",["SEF-V3-074-2","SEF-V3-074-3"],""],["objectif",["SEF-V3-057-1","SEF-Q685-C-030","SEF-Q685-C-079","SEF-Q685-C-160"],""],["objectif",["SEF-V3-058-3","SEF-Q685-C-031","SEF-Q685-C-080"],""]],"r":["SEF-V473-009","SEF-V473-010","SEF-L09-029","SEF-L19-001","SEF-V477-003","SEF-V477-005","SEF-V45-045","SEF-V3-074-2","SEF-V3-057-1","SEF-V3-058-3"]},{"o":"Sans fit agréé, utiliser 4SA comme invitation quantitative au petit chelem et distinguer les seuils de manche.","g":[["objectif",["V1-M4-003","V1-M4-004","V1-M4-005"],"initial"],["objectif",["SEF-V44-013","SEF-Q26-M2-016","SEF-Q400-D-072"],""],["rappel",["SEF-031-2","SEF-031-1"],""],["rappel",["SEF-032-1"],""],["rappel",["SEF-033-1"],""],["rappel",["SEF-041-2"],""],["rappel",["SEF-N097-3","SEF-N098-1"],""],["rappel",["SEF-004-1","SEF-005-1"],""],["reserve",["SEF-Q400-D-071"],"extension_conditionnelle"],["reserve",["SEF-Q400-D-073"],"extension_conditionnelle"],["reserve",["SEF-Q400-D-100"],"extension_conditionnelle"]],"r":["SEF-V44-013","SEF-Q26-M2-016","SEF-031-2","SEF-032-1","SEF-033-1","SEF-041-2","SEF-N097-3","SEF-N098-1","SEF-004-1","SEF-005-1"]},{"o":"Après fit agréé, annoncer le premier contrôle disponible (As, Roi ou courte) et repérer le contrôle sauté.","g":[["objectif",["V2-M5-038"],"initial"],["objectif",["SEF-V483-001","SEF-V483-002","SEF-V483-003","SEF-V483-004","SEF-V483-010","SEF-Q685-D-106"],""],["objectif",["SEF-V483-005","SEF-V483-006","SEF-V483-007","SEF-Q400-D-076"],""],["rappel",["SEF-026-3","SEF-026-1"],""],["rappel",["SEF-027-2"],""],["rappel",["SEF-V4-001-1"],""],["rappel",["SEF-V4-002-1"],""],["rappel",["SEF-V44-052"],""]],"r":["SEF-V483-001","SEF-V483-005","SEF-V483-006","SEF-V483-007","SEF-V483-002","SEF-026-3","SEF-027-2","SEF-V4-001-1","SEF-V4-002-1","SEF-V44-052"]},{"o":"Reconnaître le Splinter et le Blackwood : après le fit et les contrôles, poser la question aux clés.","g":[["objectif",["SEF-Q400-D-093"],"initial"],["objectif",["SEF-V45-050","SEF-V45-054","SEF-Q400-D-085"],"initial"],["objectif",["SEF-V45-051","SEF-V45-055","SEF-PN26-M1-036"],"initial"],["objectif",["SEF-Q26-M6-009","SEF-Q400-D-079","SEF-Q685-D-118"],""],["objectif",["SEF-Q26-M6-010","SEF-V45-056","SEF-Q400-D-080","SEF-Q685-D-119"],""],["objectif",["SEF-V45-057","SEF-Q400-D-081","SEF-Q685-D-120"],""],["objectif",["SEF-V45-058","SEF-Q400-D-082","SEF-Q685-D-121"],""],["rappel",["SEF-V483-003","SEF-V483-001","SEF-V483-002","SEF-V483-004","SEF-V483-010","SEF-Q685-D-108"],""],["rappel",["SEF-V483-008","SEF-V483-009","SEF-V483-014","SEF-Q400-D-077","SEF-Q685-D-112"],""],["rappel",["SEF-V483-011","SEF-V483-005","SEF-V483-006","SEF-V483-007","SEF-V483-012","SEF-V483-013"],""],["rappel",["SEF-026-1","SEF-026-3"],""],["rappel",["SEF-N051-2","SEF-N056-1"],""],["reserve",["SEF-Q400-D-078"],"extension_conditionnelle"],["reserve",["SEF-Q400-D-083"],"extension_conditionnelle"],["reserve",["SEF-Q400-D-084"],"extension_conditionnelle"]],"r":["SEF-Q26-M6-009","SEF-Q26-M6-010","SEF-V45-057","SEF-V45-058","SEF-V483-003","SEF-V483-008","SEF-V483-011","SEF-026-1","SEF-N051-2","SEF-N056-1"]},{"o":"Compter les cinq clés et coder les réponses 0/3 et 1/4 en 30–41 ; ne pas compter la Dame ni les Rois annexes.","g":[["objectif",["V1-M6-002"],"initial"],["objectif",["SEF-V45-050","SEF-V45-054","SEF-Q400-D-085","SEF-Q685-D-098"],""],["objectif",["SEF-V45-051","SEF-V45-055","SEF-PN26-M1-036","SEF-Q400-D-088","SEF-Q400-D-089","SEF-Q685-D-100","SEF-Q685-D-101"],""],["rappel",["SEF-V483-004","SEF-V483-001","SEF-V483-002","SEF-V483-003","SEF-V483-010","SEF-Q685-D-109"],""],["rappel",["SEF-V483-009","SEF-V483-008","SEF-V483-014","SEF-Q685-D-113"],""],["rappel",["SEF-V483-012","SEF-V483-005","SEF-V483-006","SEF-V483-007","SEF-V483-011","SEF-V483-013","SEF-Q685-D-115"],""],["objectif",["SEF-L13-004","SEF-Q685-D-122"],""],["objectif",["SEF-L20-002","SEF-Q685-D-123"],""]],"r":["SEF-V45-050","SEF-V45-051","SEF-V45-055","SEF-PN26-M1-036","SEF-V45-054","SEF-V483-004","SEF-V483-009","SEF-V483-012","SEF-L13-004","SEF-L20-002"]},{"o":"Après contrôles et fit, déclencher le Blackwood, distinguer 5♥/5♠ à deux clés et choisir une suite selon le bilan.","g":[["objectif",["SEF-V45-052","SEF-Q685-D-102"],"initial"],["objectif",["SEF-V45-053","SEF-Q685-D-105"],"initial"],["objectif",["V1-M6-003","V1-M6-004","V1-M6-005"],"initial"],["rappel",["SEF-V45-052","SEF-Q400-D-087","SEF-Q685-D-102"],""],["rappel",["SEF-V45-053","SEF-Q400-D-091","SEF-Q685-D-105"],""],["rappel",["SEF-V45-054","SEF-V45-050","SEF-Q685-D-099","SEF-Q685-D-104"],""],["objectif",["SEF-L01-A-01","SEF-L01-A-05","SEF-Q400-D-093","SEF-Q685-D-124"],""],["objectif",["SEF-V474-001","SEF-Q400-D-094","SEF-Q685-D-125"],""],["objectif",["SEF-L02-E-17","SEF-Q685-D-126"],""],["objectif",["SEF-L02-E-18","SEF-Q685-D-127"],""],["objectif",["SEF-L02-E-19","SEF-Q685-D-128"],""],["rappel",["SEF-V483-010","SEF-V483-001","SEF-V483-002","SEF-V483-003","SEF-V483-004"],""]],"r":["SEF-V45-052","SEF-V45-053","SEF-V45-054","SEF-L01-A-01","SEF-L01-A-05","SEF-V474-001","SEF-L02-E-17","SEF-L02-E-18","SEF-L02-E-19","SEF-V483-010"]},{"o":"Choisir la conclusion quantitative minimum/maximum ou, avec fit, répondre à la question de Dame ou de Roi annexe.","g":[["objectif",["V1-M6-006"],"initial"],["objectif",["SEF-L32-004","SEF-Q400-D-097"],""],["objectif",["SEF-L33-003","SEF-Q685-D-137"],""],["objectif",["SEF-Q26-M6-012","SEF-Q685-D-138"],""],["objectif",["SEF-L40-002","SEF-V44-013","SEF-Q26-M2-016"],""],["objectif",["SEF-L13-018","SEF-Q400-D-099","SEF-Q685-D-140"],""],["objectif",["SEF-V474-004","SEF-Q400-D-095","SEF-Q685-D-129","SEF-Q685-D-131"],""],["objectif",["SEF-V474-005","SEF-Q400-D-096","SEF-Q685-D-130","SEF-Q685-D-132"],""],["objectif",["SEF-L41-005","SEF-Q685-D-133"],""],["objectif",["SEF-V483-013","SEF-V483-005","SEF-V483-006","SEF-V483-007","SEF-V483-011","SEF-V483-012"],""],["objectif",["SEF-V483-014","SEF-V483-008","SEF-V483-009","SEF-Q685-D-116","SEF-Q685-D-117"],""]],"r":["SEF-L32-004","SEF-L33-003","SEF-Q26-M6-012","SEF-L40-002","SEF-L13-018","SEF-V474-004","SEF-V474-005","SEF-L41-005","SEF-V483-013","SEF-V483-014"]},{"o":"Reconnaître l’ouverture 3SA Gambling et son passe-ou-corrige ; revoir séparément les exceptions d’ouverture explicitement décrites.","g":[["objectif",["SEF-Q685-D-032"],"initial"],["objectif",["V2-M1-013"],"initial"],["objectif",["SEF-PN26-M1-025","SEF-Q400-D-036","SEF-Q685-D-032","SEF-Q685-D-175"],""],["objectif",["SEF-L28-001","SEF-Q400-D-040","SEF-Q685-D-172"],""],["objectif",["SEF-Q26-M1-007","V2-M1-014","SEF-Q400-D-039","SEF-Q685-D-171"],""],["objectif",["SEF-V419-001"],""],["rappel",["SEF-V3-091-1"],""],["rappel",["SEF-V3-092-3"],""],["reserve",["SEF-Q400-D-037","SEF-Q685-D-033"],"extension_conditionnelle"],["objectif",["SEF-L27-004","SEF-Q26-M2-014","SEF-Q400-D-038"],"v21_contraste"]],"r":["SEF-PN26-M1-025","SEF-L06-029","SEF-Q26-M2-014","SEF-Q26-M2-015","SEF-L28-001","SEF-Q26-M1-007","V2-M1-014","SEF-V419-001","SEF-V3-091-1","SEF-V3-092-3"]},{"o":"Répondre au 3SA Gambling et revoir les choix naturels d’ouverture.","g":[["objectif",["SEF-L06-029","SEF-Q400-D-038","SEF-Q685-D-034"],""],["objectif",["SEF-Q26-M2-014","SEF-Q685-D-170"],""],["objectif",["SEF-Q26-M2-015","SEF-Q685-D-035","SEF-Q685-D-174","SEF-L27-004"],""],["réinvestissement",["V2-M1-014"],"initial"],["réinvestissement",["SEF-013-1","SEF-Q400-A-001","SEF-Q400-A-002","SEF-Q400-A-003","SEF-Q400-A-004","SEF-Q400-A-005","SEF-Q400-A-006","SEF-Q400-A-007","SEF-Q685-A-009","SEF-Q685-A-010","SEF-Q685-A-011","SEF-Q685-A-012","SEF-Q685-A-013"],""],["réinvestissement",["SEF-006-2","SEF-Q400-A-017","SEF-Q400-A-019","SEF-Q400-A-021","SEF-Q685-A-029","SEF-Q685-A-030","SEF-Q685-A-031","SEF-Q685-A-032","SEF-Q685-A-033"],""],["réinvestissement",["SEF-007-1","SEF-Q400-A-018","SEF-Q400-A-020","SEF-Q400-A-022","SEF-Q685-A-034","SEF-Q685-A-035"],""],["réinvestissement",["SEF-N007-1","SEF-PN26-M1-004","SEF-Q400-A-010","SEF-Q400-A-011","SEF-Q400-A-013","SEF-Q400-A-015","SEF-Q685-A-014","SEF-Q685-A-015","SEF-Q685-A-016","SEF-Q685-A-017","SEF-Q685-A-018","SEF-Q685-A-024","SEF-Q685-A-025","SEF-Q685-A-026","SEF-Q685-A-027","SEF-Q685-A-028"],""],["réinvestissement",["SEF-012-1","SEF-PN26-M1-001","SEF-PN26-M1-002","SEF-PN26-M1-003","SEF-Q400-A-008","SEF-Q400-A-009","SEF-Q400-A-012","SEF-Q400-A-014","SEF-Q400-A-016","SEF-Q685-A-019","SEF-Q685-A-020","SEF-Q685-A-021","SEF-Q685-A-022","SEF-Q685-A-023"],""],["réinvestissement",["SEF-001-1"],""],["réinvestissement",["SEF-004-1","SEF-005-1"],""],["réinvestissement",["SEF-015-1","SEF-Q400-A-026","SEF-Q400-A-028","SEF-Q400-A-030","SEF-Q685-A-038","SEF-Q685-A-039","SEF-Q685-A-040","SEF-Q685-A-041","SEF-Q685-A-042","SEF-Q685-A-048","SEF-Q685-A-049","SEF-Q685-A-050","SEF-Q685-A-051","SEF-Q685-A-052"],""],["réinvestissement",["SEF-016-3","SEF-Q400-A-027","SEF-Q400-A-029","SEF-Q685-A-043","SEF-Q685-A-044","SEF-Q685-A-045","SEF-Q685-A-046","SEF-Q685-A-047"],""],["réinvestissement",["SEF-N068-1","SEF-Q400-A-038"],""]],"r":["SEF-013-1","SEF-006-2","SEF-007-1","SEF-N007-1","SEF-012-1","SEF-001-1","SEF-004-1","SEF-015-1","SEF-016-3","SEF-N068-1"]},{"o":"Choisir la redemande naturelle et différencier le bicolore économique du cher, puis poursuivre sans surenchérir.","g":[["réinvestissement",["SEF-044-1","SEF-Q400-A-051","SEF-Q400-A-052","SEF-Q400-A-053","SEF-Q400-A-054","SEF-Q685-A-099","SEF-Q685-A-100","SEF-Q685-A-101","SEF-Q685-A-102"],""],["réinvestissement",["SEF-048-1","SEF-Q400-A-055"],""],["réinvestissement",["SEF-N107-2","SEF-N109-1","SEF-Q400-A-060","SEF-Q400-A-061","SEF-Q400-A-062","SEF-Q685-A-104","SEF-Q685-A-105","SEF-Q685-A-106","SEF-Q685-A-108","SEF-Q685-A-109","SEF-Q685-A-110"],""],["réinvestissement",["SEF-042-2","SEF-Q400-A-063","SEF-Q685-A-116","SEF-Q685-A-117","SEF-Q685-A-118","SEF-L13-020"],""],["réinvestissement",["SEF-047-1","SEF-Q400-A-064","SEF-Q685-A-112","SEF-Q685-A-113","SEF-Q685-A-114"],""],["réinvestissement",["SEF-V44-020","SEF-Q400-A-068","SEF-Q685-A-081","SEF-Q685-A-082","SEF-Q685-A-083","SEF-Q685-A-084","SEF-Q685-A-091","SEF-Q685-A-092","SEF-Q685-A-093"],""],["réinvestissement",["SEF-V410-006","SEF-Q400-A-069","SEF-Q400-A-070","SEF-Q685-A-086","SEF-Q685-A-087","SEF-Q685-A-088","SEF-Q685-A-089","SEF-Q685-A-095","SEF-Q685-A-096","SEF-Q685-A-097"],""],["réinvestissement",["SEF-V49-022","SEF-Q400-A-072","SEF-Q400-A-073","SEF-Q400-A-074","SEF-Q685-A-098","SEF-Q685-A-128","SEF-Q685-A-129"],""],["réinvestissement",["SEF-052-3","SEF-Q400-A-075","SEF-Q685-A-085","SEF-Q685-A-094"],""],["réinvestissement",["SEF-L15-001","SEF-Q400-A-078","SEF-Q685-A-115","SEF-Q685-A-123"],""],["reserve",["SEF-L23-002","SEF-Q26-M3-007","V2-M6-043","V2-M6-044"],"consolidation_ciblee"]],"r":["SEF-044-1","SEF-048-1","SEF-N107-2","SEF-042-2","SEF-047-1","SEF-V44-020","SEF-V410-006","SEF-V49-022","SEF-052-3","SEF-L15-001"]},{"o":"Choisir entre SA naturel, Texas et Stayman, puis conclure selon la force et le fit effectivement révélé.","g":[["réinvestissement",["SEF-031-2","SEF-031-1","SEF-Q400-B-007","SEF-Q400-B-012"],""],["réinvestissement",["SEF-032-1","SEF-Q400-B-008","SEF-Q685-B-012","SEF-Q685-B-013"],""],["réinvestissement",["SEF-037-1","SEF-039-2","SEF-Q400-B-022","SEF-Q400-B-024"],""],["réinvestissement",["SEF-038-1","SEF-Q400-B-023","SEF-Q685-B-035","SEF-Q685-B-037"],""],["réinvestissement",["SEF-034-1","SEF-Q400-B-019","SEF-Q400-B-020","SEF-Q400-B-021","SEF-Q685-B-024"],""],["réinvestissement",["SEF-V3-017-2","SEF-Q400-B-035","SEF-Q685-B-051"],""],["réinvestissement",["SEF-V3-018-1","SEF-Q685-B-053"],""],["réinvestissement",["SEF-V3-001-1","SEF-Q400-B-030"],""],["réinvestissement",["SEF-V3-002-1","SEF-Q685-B-043"],""],["réinvestissement",["SEF-V3-006-3","SEF-V3-008-2","SEF-Q400-B-033","SEF-Q685-B-042"],""]],"r":["SEF-031-2","SEF-032-1","SEF-037-1","SEF-038-1","SEF-034-1","SEF-V3-017-2","SEF-V3-018-1","SEF-V3-001-1","SEF-V3-002-1","SEF-V3-006-3"]},{"o":"Évaluer le fit majeur et choisir soutien, 2SA fitté ou enchère d’essai selon le rôle et la force.","g":[["réinvestissement",["SEF-026-3","SEF-Q400-A-037","SEF-Q400-A-043","SEF-Q400-A-045","SEF-Q400-A-049","SEF-Q685-A-070","SEF-Q685-A-071","SEF-Q685-A-072","SEF-Q685-A-073","SEF-Q685-A-078","SEF-Q685-A-079"],""],["réinvestissement",["SEF-027-2","SEF-Q400-A-046"],""],["réinvestissement",["SEF-029-2","SEF-Q400-A-042","SEF-Q400-A-044"],""],["réinvestissement",["SEF-N051-2","SEF-N056-1","SEF-Q400-A-096","SEF-Q400-A-097","SEF-Q400-A-098","SEF-Q685-A-131","SEF-Q685-A-132","SEF-Q685-A-133","SEF-Q685-A-135","SEF-Q685-A-137","SEF-Q685-A-138","SEF-Q685-A-139"],""],["réinvestissement",["SEF-V4-002-1","SEF-Q400-A-084","SEF-Q400-A-086","SEF-Q685-A-154","SEF-Q685-A-155","SEF-Q685-A-158","V2-M3-038"],""],["réinvestissement",["SEF-V44-052","SEF-Q400-A-089","SEF-V44-050"],""],["réinvestissement",["SEF-V423-001","SEF-Q400-A-090","V2-M3-037"],""],["réinvestissement",["SEF-V4-009-1","SEF-Q400-A-091","SEF-Q685-A-159","SEF-Q685-A-161","SEF-Q685-A-162"],""],["réinvestissement",["SEF-V4-010-1","SEF-Q400-A-092"],""],["reserve",["SEF-Q400-A-083","V2-M3-036"],"extension_conditionnelle"]],"r":["SEF-026-3","SEF-027-2","SEF-029-2","SEF-N051-2","SEF-N056-1","SEF-V4-002-1","SEF-V44-052","SEF-V423-001","SEF-V4-009-1","SEF-V4-010-1"]},{"o":"En compétition naturelle, distinguer intervention, contre d’appel, passe, réponse au partenaire et soutien.","g":[["réinvestissement",["SEF-V3-027-2","SEF-Q400-C-001","SEF-Q400-C-002"],""],["réinvestissement",["SEF-V3-047-4","SEF-Q400-C-026","SEF-Q400-C-027","SEF-Q400-C-028","SEF-Q685-C-028","SEF-Q685-C-029"],""],["réinvestissement",["SEF-V3-051-3","SEF-Q400-C-005","SEF-Q400-C-006","SEF-Q685-C-003","SEF-Q685-C-004"],""],["réinvestissement",["SEF-V3-057-1","SEF-Q400-C-030","SEF-Q400-C-032","SEF-Q685-C-030","SEF-Q685-C-079","SEF-Q685-C-160"],""],["réinvestissement",["SEF-V3-058-3","SEF-Q400-C-031","SEF-Q685-C-031","SEF-Q685-C-080"],""],["réinvestissement",["SEF-V4-025-2","SEF-Q400-C-014","SEF-Q685-C-078"],""],["réinvestissement",["SEF-V4-027-1","SEF-Q400-C-015","SEF-Q685-C-014"],""],["réinvestissement",["SEF-V3-074-3","SEF-V3-074-2","SEF-Q400-C-047","SEF-Q400-C-048","SEF-Q685-C-052","SEF-Q685-C-061","SEF-Q685-C-088"],""],["réinvestissement",["SEF-V3-078-3","SEF-V3-078-1","SEF-Q400-C-049","SEF-Q400-C-050","SEF-Q685-C-053","SEF-Q685-C-054","SEF-Q685-C-089"],""],["réinvestissement",["SEF-V3-085-3","SEF-Q400-C-051","SEF-Q400-C-052","SEF-Q685-C-055","SEF-Q685-C-056"],""]],"r":["SEF-V3-027-2","SEF-V3-047-4","SEF-V3-051-3","SEF-V3-057-1","SEF-V3-058-3","SEF-V4-025-2","SEF-V4-027-1","SEF-V3-074-3","SEF-V3-078-3","SEF-V3-085-3"]},{"o":"En barrage et réveil, distinguer longueur/force d’ouverture, prolongation tactique, réponse au contre et position.","g":[["réinvestissement",["SEF-V3-091-1","SEF-Q400-C-067","SEF-Q685-C-095","SEF-Q685-C-096"],""],["réinvestissement",["SEF-V3-092-3","SEF-Q400-C-068","SEF-Q685-C-164"],""],["réinvestissement",["SEF-V3-095-1","SEF-Q400-C-069","SEF-Q685-C-163"],""],["réinvestissement",["SEF-V3-103-4","SEF-Q400-C-074","SEF-Q685-C-102"],""],["réinvestissement",["SEF-V3-104-4","SEF-Q400-C-075","SEF-Q685-C-103"],""],["réinvestissement",["SEF-V3-107-1","SEF-Q685-C-104"],""],["réinvestissement",["SEF-V476-001","SEF-Q400-C-040","SEF-Q685-C-041","SEF-Q685-C-042"],""],["réinvestissement",["SEF-V476-002","SEF-Q400-C-041","SEF-Q685-C-082"],""],["réinvestissement",["SEF-V4-048-1","SEF-V4-048-2","SEF-Q400-C-080","SEF-Q685-C-111","SEF-Q685-C-112"],""],["réinvestissement",["SEF-V4-050-2","SEF-Q400-C-033","SEF-Q685-C-113"],""],["reserve",["SEF-Q685-C-129","SEF-Q685-C-130"],"extension_conditionnelle"]],"r":["SEF-V3-091-1","SEF-V3-092-3","SEF-V3-095-1","SEF-V3-103-4","SEF-V3-104-4","SEF-V3-107-1","SEF-V476-001","SEF-V476-002","SEF-V4-048-1","SEF-V4-050-2"]},{"o":"Identifier le Roudi, le Drury et les troisième/quatrième couleurs forcing d’après la séquence réelle.","g":[["réinvestissement",["SEF-V4-074-3","SEF-Q400-B-060","SEF-Q685-B-072"],""],["réinvestissement",["SEF-V4-073-1","SEF-Q400-B-055","SEF-Q400-B-056","SEF-Q400-B-057","SEF-Q400-B-058"],""],["réinvestissement",["SEF-V4-099-2","SEF-Q400-B-076","SEF-Q685-B-081"],""],["réinvestissement",["SEF-V4-098-1","SEF-V4-104-1","SEF-Q400-B-075","SEF-Q400-B-077","SEF-Q400-B-100"],""],["réinvestissement",["SEF-L17-001","SEF-Q400-D-004"],""],["réinvestissement",["SEF-L17-004","SEF-Q685-D-004"],""],["réinvestissement",["SEF-V45-013","SEF-Q400-D-007"],""],["réinvestissement",["SEF-Q26-M6-002","SEF-Q685-D-006"],""],["réinvestissement",["SEF-V480-001","SEF-Q400-D-010"],""],["réinvestissement",["SEF-V480-003","SEF-Q400-D-014","SEF-Q685-D-009"],""],["reserve",["SEF-Q685-D-015","SEF-Q685-D-016","SEF-Q685-D-017","SEF-Q685-D-154","SEF-Q685-D-155"],"extension_conditionnelle"]],"r":["SEF-V4-074-3","SEF-V4-073-1","SEF-V4-099-2","SEF-V4-098-1","SEF-L17-001","SEF-L17-004","SEF-V45-013","SEF-Q26-M6-002","SEF-V480-001","SEF-V480-003"]},{"o":"Réinvestir les ouvertures fortes et la différence entre force globale, contrôles et compte des clés.","g":[["réinvestissement",["SEF-V44-002","SEF-Q400-D-025","SEF-Q685-D-156"],""],["réinvestissement",["SEF-V45-002","SEF-Q400-D-022"],""],["réinvestissement",["SEF-L27-003","SEF-Q685-D-173"],""],["réinvestissement",["SEF-V45-007","SEF-Q685-D-029"],""],["réinvestissement",["SEF-V45-008"],""],["réinvestissement",["SEF-V483-001","SEF-V483-002","SEF-V483-003","SEF-V483-004","SEF-V483-010"],""],["réinvestissement",["SEF-V483-005","SEF-V483-006","SEF-V483-007","SEF-V483-011","SEF-V483-012","SEF-V483-013","SEF-Q685-D-111"],""],["réinvestissement",["SEF-V45-050","SEF-V45-054","SEF-Q400-D-086","SEF-Q685-D-139"],""],["réinvestissement",["SEF-V45-052","SEF-Q400-D-090"],""],["réinvestissement",["SEF-V45-053","SEF-Q400-D-092","SEF-Q685-D-103"],""]],"r":["SEF-V44-002","SEF-V45-002","SEF-L27-003","SEF-V45-007","SEF-V45-008","SEF-V483-001","SEF-V483-005","SEF-V45-050","SEF-V45-052","SEF-V45-053"]},{"o":"Identifier le camp et le contexte avant d’utiliser Multi-Landy, Rubensohl, Michaëls ou Truscott ; comparer les deux cue-bids de manche contre un bicolore adverse.","g":[["objectif",["SEF-V473-009"],"initial"],["objectif",["SEF-V473-010"],"initial"],["objectif",["V2-M5-038","SEF-L19-001","SEF-L19-002"],"initial"],["réinvestissement",["SEF-V45-023","SEF-V45-024","SEF-Q400-D-042","SEF-Q685-D-041"],""],["réinvestissement",["SEF-V45-025","SEF-V45-026","SEF-C2-001","SEF-Q400-D-044","SEF-Q685-D-044"],""],["réinvestissement",["SEF-V45-027"],""],["réinvestissement",["SEF-V45-032","SEF-V486-021","SEF-C2-004","SEF-Q400-D-052"],""],["réinvestissement",["SEF-V45-031","SEF-Q685-D-067"],""],["réinvestissement",["SEF-V45-034","SEF-L01-C-03","SEF-Q685-D-065"],""],["réinvestissement",["SEF-V45-041","SEF-V45-042","SEF-Q400-D-062","SEF-Q685-D-078"],""],["réinvestissement",["SEF-V45-045","SEF-Q685-D-082"],""],["réinvestissement",["SEF-V44-045"],""],["réinvestissement",["SEF-V470-005"],""],["reserve",["SEF-L14-002"],"consolidation"]],"r":["SEF-V45-023","SEF-V45-025","SEF-V45-027","SEF-V45-032","SEF-V45-031","SEF-V45-034","SEF-V45-041","SEF-V45-045","SEF-V44-045","SEF-V470-005"]},{"o":"Transférer le raisonnement entre séquences naturelles, compétitives, relais et quantitatives sans nouveau concept.","g":[["réinvestissement",["SEF-N145-1","SEF-N146-2"],""],["réinvestissement",["SEF-052-3","SEF-Q685-A-085","SEF-Q685-A-090","SEF-Q685-A-094"],""],["réinvestissement",["SEF-V471-001","SEF-Q685-C-068","SEF-Q685-C-070"],""],["réinvestissement",["V1-M1-004","SEF-Q685-C-069","SEF-Q685-C-094"],""],["réinvestissement",["SEF-V3-001-1"],""],["réinvestissement",["SEF-V3-008-2","SEF-V3-006-3","SEF-Q685-B-042"],""],["réinvestissement",["SEF-V486-026"],""],["réinvestissement",["SEF-V486-027","SEF-Q400-D-017","SEF-Q685-D-013"],""],["réinvestissement",["SEF-L32-004","SEF-Q685-D-136"],""],["réinvestissement",["SEF-L33-003","SEF-Q400-D-098"],""]],"r":["SEF-N145-1","SEF-052-3","SEF-V471-001","V1-M1-004","SEF-V3-001-1","SEF-V3-008-2","SEF-V486-026","SEF-V486-027","SEF-L32-004","SEF-L33-003"]},{"o":"Diagnostiquer les décisions fondamentales acquises ou encore fragiles ; réactiver les erreurs sans introduire de notion.","g":[["réinvestissement",["SEF-013-1","SEF-Q685-A-009","SEF-Q685-A-010","SEF-Q685-A-011","SEF-Q685-A-012","SEF-Q685-A-013"],""],["réinvestissement",["SEF-PN26-M1-004","SEF-N008-2","SEF-Q685-A-014","SEF-Q685-A-015","SEF-Q685-A-016","SEF-Q685-A-017","SEF-Q685-A-018","SEF-Q685-A-024","SEF-Q685-A-025","SEF-Q685-A-026","SEF-Q685-A-027","SEF-Q685-A-028"],""],["réinvestissement",["SEF-007-1","SEF-Q685-A-034","SEF-Q685-A-035"],""],["réinvestissement",["SEF-001-1","SEF-Q685-B-001","SEF-Q685-B-002","SEF-Q685-B-003","SEF-Q685-B-004","SEF-Q685-B-005","SEF-Q685-B-006"],""],["réinvestissement",["SEF-026-1","SEF-026-3","SEF-Q685-A-070","SEF-Q685-A-071","SEF-Q685-A-072","SEF-Q685-A-073","SEF-Q685-A-078","SEF-Q685-A-080"],""],["réinvestissement",["SEF-N109-1","SEF-N107-2","SEF-Q685-A-104","SEF-Q685-A-105","SEF-Q685-A-106","SEF-Q685-A-108","SEF-Q685-A-109","SEF-Q685-A-110"],""],["réinvestissement",["SEF-033-1","SEF-Q685-B-010","SEF-Q685-B-011","SEF-Q685-B-014"],""],["réinvestissement",["SEF-V3-048-2","SEF-Q685-C-028","SEF-Q685-C-029"],""],["réinvestissement",["SEF-V3-058-3","SEF-Q685-C-031","SEF-Q685-C-080"],""],["réinvestissement",["SEF-V483-002","SEF-V483-001","SEF-V483-003","SEF-V483-004","SEF-V483-010","SEF-Q400-D-075","SEF-Q685-D-107"],""]],"r":["SEF-013-1","SEF-PN26-M1-004","SEF-007-1","SEF-001-1","SEF-026-1","SEF-N109-1","SEF-033-1","SEF-V3-048-2","SEF-V3-058-3","SEF-V483-002"]}];
  // V23 — classes de raisonnement: audit V22, attribution prudente par séquence et concept.
  const V23_DECISIONS={"SEF-001-1":700,"SEF-001-2":700,"SEF-002-3":700,"SEF-002-1":697,"SEF-003-2":700,"SEF-003-1":700,"SEF-004-1":836,"SEF-005-1":839,"SEF-005-2":839,"SEF-006-2":646,"SEF-006-1":646,"SEF-007-1":646,"SEF-007-2":648,"SEF-008-2":648,"SEF-009-1":748,"SEF-009-2":748,"SEF-010-3":748,"SEF-010-1":748,"SEF-011-2":748,"SEF-012-1":748,"SEF-013-1":886,"SEF-013-2":886,"SEF-014-1":886,"SEF-014-2":886,"SEF-015-1":434,"SEF-015-2":434,"SEF-016-3":434,"SEF-016-1":434,"SEF-017-1":434,"SEF-018-2":434,"SEF-019-2":434,"SEF-019-1":434,"SEF-020-3":533,"SEF-020-1":544,"SEF-021-2":533,"SEF-021-1":533,"SEF-022-3":533,"SEF-022-1":532,"SEF-023-3":533,"SEF-023-1":533,"SEF-024-2":548,"SEF-024-1":548,"SEF-025-3":548,"SEF-025-1":548,"SEF-026-3":278,"SEF-026-1":278,"SEF-027-2":278,"SEF-027-1":278,"SEF-028-2":278,"SEF-028-1":277,"SEF-029-2":322,"SEF-029-1":322,"SEF-030-3":322,"SEF-030-1":322,"SEF-031-2":401,"SEF-031-1":401,"SEF-032-1":367,"SEF-033-1":391,"SEF-033-2":391,"SEF-034-1":370,"SEF-035-2":373,"SEF-036-1":369,"SEF-037-1":374,"SEF-038-1":355,"SEF-039-2":371,"SEF-039-1":374,"SEF-040-2":354,"SEF-041-2":563,"SEF-041-1":563,"SEF-042-2":768,"SEF-043-1":768,"SEF-043-3":769,"SEF-044-1":776,"SEF-044-2":778,"SEF-045-1":790,"SEF-046-1":790,"SEF-047-1":813,"SEF-048-1":654,"SEF-049-1":668,"SEF-049-2":668,"SEF-050-2":666,"SEF-051-1":657,"SEF-052-3":456,"SEF-052-1":456,"SEF-053-2":456,"SEF-053-3":456,"SEF-054-1":480,"SEF-054-2":480,"SEF-055-3":480,"SEF-055-2":480,"SEF-056-1":456,"SEF-N001-1":648,"SEF-N001-3":648,"SEF-N002-2":645,"SEF-N002-1":648,"SEF-N003-1":648,"SEF-N004-3":748,"SEF-N004-1":744,"SEF-N005-1":748,"SEF-N005-3":748,"SEF-N006-1":748,"SEF-N006-2":748,"SEF-N007-1":746,"SEF-N008-2":748,"SEF-N008-1":748,"SEF-N009-1":748,"SEF-N010-1":744,"SEF-N011-1":748,"SEF-N011-2":748,"SEF-N012-2":748,"SEF-N012-1":744,"SEF-N013-2":744,"SEF-N013-3":748,"SEF-N014-1":748,"SEF-N015-2":646,"SEF-N015-3":648,"SEF-N016-1":648,"SEF-N016-2":648,"SEF-N017-2":698,"SEF-N017-1":700,"SEF-N018-2":700,"SEF-N018-3":697,"SEF-N019-2":700,"SEF-N019-1":699,"SEF-N020-1":839,"SEF-N021-2":839,"SEF-N021-1":838,"SEF-N022-2":886,"SEF-N022-1":885,"SEF-N023-2":886,"SEF-N023-1":885,"SEF-N024-1":886,"SEF-N024-2":885,"SEF-N025-1":434,"SEF-N025-2":434,"SEF-N026-1":434,"SEF-N026-2":434,"SEF-N027-2":434,"SEF-N027-1":434,"SEF-N028-1":434,"SEF-N028-2":434,"SEF-N029-2":434,"SEF-N029-1":434,"SEF-N030-1":534,"SEF-N030-2":534,"SEF-N031-2":543,"SEF-N031-1":533,"SEF-N032-1":534,"SEF-N033-1":533,"SEF-N034-1":548,"SEF-N035-2":434,"SEF-N035-1":434,"SEF-N036-2":434,"SEF-N036-1":434,"SEF-N037-1":434,"SEF-N038-1":434,"SEF-N039-2":434,"SEF-N039-1":434,"SEF-N040-1":533,"SEF-N040-2":533,"SEF-N041-1":533,"SEF-N041-2":531,"SEF-N042-1":533,"SEF-N042-2":533,"SEF-N043-1":533,"SEF-N044-2":548,"SEF-N044-1":548,"SEF-N045-1":545,"SEF-N045-3":545,"SEF-N046-1":534,"SEF-N046-3":534,"SEF-N047-1":533,"SEF-N047-2":533,"SEF-N048-3":276,"SEF-N048-1":278,"SEF-N049-1":278,"SEF-N049-3":278,"SEF-N050-2":278,"SEF-N050-1":278,"SEF-N051-2":286,"SEF-N052-1":322,"SEF-N053-2":278,"SEF-N053-1":278,"SEF-N054-1":274,"SEF-N055-2":278,"SEF-N055-1":278,"SEF-N056-1":286,"SEF-N057-1":322,"SEF-N057-2":322,"SEF-N058-2":250,"SEF-N059-2":250,"SEF-N060-1":250,"SEF-N060-2":250,"SEF-N061-2":269,"SEF-N061-3":269,"SEF-N062-1":269,"SEF-N062-3":269,"SEF-N063-2":269,"SEF-N063-1":269,"SEF-N064-2":293,"SEF-N064-3":293,"SEF-N065-2":293,"SEF-N066-1":293,"SEF-N066-3":292,"SEF-N067-1":292,"SEF-N068-1":323,"SEF-N069-1":323,"SEF-N069-2":323,"SEF-N070-3":269,"SEF-N071-2":269,"SEF-N071-1":269,"SEF-N072-2":269,"SEF-N072-1":269,"SEF-N073-3":269,"SEF-N073-1":269,"SEF-N074-1":285,"SEF-N074-3":285,"SEF-N075-2":285,"SEF-N075-1":285,"SEF-N076-2":289,"SEF-N076-1":293,"SEF-N077-1":293,"SEF-N077-3":293,"SEF-N078-2":293,"SEF-N079-2":293,"SEF-N079-1":293,"SEF-N080-3":323,"SEF-N081-3":323,"SEF-N081-1":323,"SEF-N082-2":372,"SEF-N084-1":374,"SEF-N085-1":356,"SEF-N087-2":356,"SEF-N088-3":401,"SEF-N088-1":401,"SEF-N089-2":401,"SEF-N089-1":401,"SEF-N090-1":368,"SEF-N091-3":366,"SEF-N091-1":368,"SEF-N092-1":391,"SEF-N092-2":391,"SEF-N093-1":391,"SEF-N093-3":391,"SEF-N094-3":370,"SEF-N095-1":370,"SEF-N096-1":373,"SEF-N097-3":581,"SEF-N097-1":583,"SEF-N098-1":583,"SEF-N098-2":583,"SEF-N099-2":563,"SEF-N099-1":563,"SEF-N100-3":562,"SEF-N100-2":563,"SEF-N101-3":566,"SEF-N102-2":567,"SEF-N103-2":567,"SEF-N104-1":564,"SEF-N104-2":564,"SEF-N105-1":557,"SEF-N105-2":557,"SEF-N106-1":787,"SEF-N106-2":787,"SEF-N107-2":787,"SEF-N108-1":787,"SEF-N109-1":787,"SEF-N110-1":769,"SEF-N111-1":769,"SEF-N112-2":813,"SEF-N113-1":813,"SEF-N114-1":778,"SEF-N115-1":778,"SEF-N116-1":778,"SEF-N117-1":778,"SEF-N118-1":790,"SEF-N119-2":790,"SEF-N120-1":790,"SEF-N121-1":654,"SEF-N122-1":666,"SEF-N123-2":666,"SEF-N123-1":666,"SEF-N124-1":653,"SEF-N125-1":657,"SEF-N126-1":657,"SEF-N127-2":668,"SEF-N128-2":670,"SEF-N129-2":670,"SEF-N130-1":670,"SEF-N131-1":670,"SEF-N132-1":792,"SEF-N132-2":792,"SEF-N133-2":792,"SEF-N134-1":456,"SEF-N134-3":456,"SEF-N135-3":456,"SEF-N136-1":456,"SEF-N137-1":462,"SEF-N138-1":456,"SEF-N138-2":456,"SEF-N139-2":480,"SEF-N140-1":480,"SEF-N141-2":480,"SEF-N142-1":480,"SEF-N142-3":480,"SEF-N143-2":459,"SEF-N144-1":459,"SEF-N145-1":478,"SEF-N146-2":478,"SEF-N147-2":478,"SEF-N147-3":478,"SEF-N148-2":478,"SEF-V3-001-1":377,"SEF-V3-002-1":380,"SEF-V3-003-1":377,"SEF-V3-004-1":380,"SEF-V3-005-1":388,"SEF-V3-006-3":390,"SEF-V3-007-4":388,"SEF-V3-008-2":390,"SEF-V3-009-1":388,"SEF-V3-010-2":390,"SEF-V3-011-1":736,"SEF-V3-011-3":736,"SEF-V3-012-1":736,"SEF-V3-013-4":729,"SEF-V3-014-2":731,"SEF-V3-014-1":731,"SEF-V3-015-1":730,"SEF-V3-016-1":731,"SEF-V3-016-2":731,"SEF-V3-017-2":382,"SEF-V3-017-1":382,"SEF-V3-018-1":381,"SEF-V3-019-3":361,"SEF-V3-019-1":361,"SEF-V3-020-1":360,"SEF-V3-021-2":575,"SEF-V3-022-1":575,"SEF-V3-023-2":569,"SEF-V3-023-1":569,"SEF-V3-024-1":569,"SEF-V3-025-1":570,"SEF-V3-026-1":558,"SEF-V3-027-2":155,"SEF-V3-028-4":155,"SEF-V3-028-1":155,"SEF-V3-029-1":155,"SEF-V3-029-4":155,"SEF-V3-030-2":155,"SEF-V3-031-2":155,"SEF-V3-031-1":155,"SEF-V3-032-1":155,"SEF-V3-033-1":155,"SEF-V3-034-1":155,"SEF-V3-035-4":61,"SEF-V3-035-1":62,"SEF-V3-036-1":62,"SEF-V3-036-2":62,"SEF-V3-037-1":65,"SEF-V3-038-2":65,"SEF-V3-038-4":65,"SEF-V3-039-1":68,"SEF-V3-040-1":68,"SEF-V3-040-4":68,"SEF-V3-041-3":68,"SEF-V3-041-2":68,"SEF-V3-042-1":68,"SEF-V3-042-3":68,"SEF-V3-043-3":157,"SEF-V3-044-1":157,"SEF-V3-045-2":63,"SEF-V3-046-3":63,"SEF-V3-047-4":162,"SEF-V3-048-2":164,"SEF-V3-048-1":164,"SEF-V3-049-2":71,"SEF-V3-049-3":73,"SEF-V3-050-1":71,"SEF-V3-050-4":73,"SEF-V3-051-3":74,"SEF-V3-051-1":74,"SEF-V3-052-1":74,"SEF-V3-052-2":74,"SEF-V3-053-1":170,"SEF-V3-053-3":170,"SEF-V3-054-2":170,"SEF-V3-054-1":170,"SEF-V3-055-1":74,"SEF-V3-055-2":74,"SEF-V3-056-4":74,"SEF-V3-056-1":74,"SEF-V3-057-1":137,"SEF-V3-057-4":137,"SEF-V3-058-3":137,"SEF-V3-058-1":137,"SEF-V3-059-5":137,"SEF-V3-059-1":137,"SEF-V3-060-2":137,"SEF-V3-060-1":137,"SEF-V3-061-2":35,"SEF-V3-061-3":35,"SEF-V3-062-4":35,"SEF-V3-062-1":35,"SEF-V3-063-1":38,"SEF-V3-063-2":40,"SEF-V3-064-4":40,"SEF-V3-064-2":40,"SEF-V3-065-3":139,"SEF-V3-066-4":139,"SEF-V3-067-4":139,"SEF-V3-068-4":139,"SEF-V3-069-1":40,"SEF-V3-070-2":138,"SEF-V3-071-3":138,"SEF-V3-072-1":36,"SEF-V3-073-1":36,"SEF-V3-074-3":196,"SEF-V3-074-2":196,"SEF-V3-075-2":196,"SEF-V3-075-3":197,"SEF-V3-076-3":222,"SEF-V3-076-2":222,"SEF-V3-077-2":222,"SEF-V3-078-3":222,"SEF-V3-078-1":222,"SEF-V3-079-2":222,"SEF-V3-079-3":222,"SEF-V3-080-1":210,"SEF-V3-080-2":210,"SEF-V3-081-3":197,"SEF-V3-082-1":223,"SEF-V3-083-1":223,"SEF-V3-084-3":223,"SEF-V3-085-3":202,"SEF-V3-086-1":233,"SEF-V3-086-2":232,"SEF-V3-087-3":233,"SEF-V3-087-2":233,"SEF-V3-088-2":233,"SEF-V3-088-1":233,"SEF-V3-089-2":411,"SEF-V3-089-1":411,"SEF-V3-090-2":411,"SEF-V3-091-1":829,"SEF-V3-091-2":829,"SEF-V3-092-3":642,"SEF-V3-093-1":829,"SEF-V3-093-3":829,"SEF-V3-094-1":642,"SEF-V3-095-1":829,"SEF-V3-095-2":829,"SEF-V3-096-2":642,"SEF-V3-096-1":642,"SEF-V3-097-3":829,"SEF-V3-097-4":829,"SEF-V3-098-1":642,"SEF-V3-098-3":642,"SEF-V3-099-3":865,"SEF-V3-099-1":865,"SEF-V3-100-4":865,"SEF-V3-100-2":865,"SEF-V3-101-2":881,"SEF-V3-101-1":881,"SEF-V3-102-2":881,"SEF-V3-102-3":881,"SEF-V3-103-4":556,"SEF-V3-103-3":556,"SEF-V3-104-4":555,"SEF-V3-105-3":555,"SEF-V3-106-1":556,"SEF-V3-106-2":556,"SEF-V3-107-1":555,"SEF-V3-107-2":555,"SEF-V3-108-1":555,"SEF-V4-001-1":678,"SEF-V4-002-1":673,"SEF-V4-003-3":678,"SEF-V4-004-1":673,"SEF-V4-005-2":674,"SEF-V4-006-2":674,"SEF-V4-007-1":677,"SEF-V4-007-2":677,"SEF-V4-008-1":677,"SEF-V4-009-1":279,"SEF-V4-010-1":280,"SEF-V4-011-1":279,"SEF-V4-012-1":280,"SEF-V4-013-3":678,"SEF-V4-014-1":673,"SEF-V4-015-3":678,"SEF-V4-016-2":673,"SEF-V4-017-2":674,"SEF-V4-018-1":674,"SEF-V4-019-1":677,"SEF-V4-020-1":677,"SEF-V4-020-3":677,"SEF-V4-021-1":279,"SEF-V4-022-3":280,"SEF-V4-023-3":279,"SEF-V4-024-2":280,"SEF-V4-025-2":114,"SEF-V4-025-1":114,"SEF-V4-026-4":118,"SEF-V4-026-3":114,"SEF-V4-027-1":120,"SEF-V4-028-1":113,"SEF-V4-029-1":114,"SEF-V4-029-2":114,"SEF-V4-030-1":118,"SEF-V4-031-1":120,"SEF-V4-031-4":120,"SEF-V4-032-2":113,"SEF-V4-033-4":114,"SEF-V4-033-2":114,"SEF-V4-034-4":118,"SEF-V4-034-1":114,"SEF-V4-035-1":120,"SEF-V4-036-1":113,"SEF-V4-037-1":114,"SEF-V4-037-2":114,"SEF-V4-038-4":118,"SEF-V4-038-1":114,"SEF-V4-039-3":120,"SEF-V4-040-1":113,"SEF-V4-041-1":5,"SEF-V4-041-2":5,"SEF-V4-042-1":6,"SEF-V4-042-4":5,"SEF-V4-043-1":8,"SEF-V4-044-1":3,"SEF-V4-045-1":24,"SEF-V4-046-3":26,"SEF-V4-046-1":26,"SEF-V4-047-1":25,"SEF-V4-048-1":145,"SEF-V4-048-2":145,"SEF-V4-049-2":145,"SEF-V4-049-1":145,"SEF-V4-050-2":145,"SEF-V4-050-1":145,"SEF-V4-051-3":145,"SEF-V4-052-1":50,"SEF-V4-052-2":50,"SEF-V4-053-4":55,"SEF-V4-053-3":57,"SEF-V4-054-2":53,"SEF-V4-055-3":54,"SEF-V4-055-1":57,"SEF-V4-056-2":56,"SEF-V4-056-1":57,"SEF-V4-057-2":146,"SEF-V4-057-4":146,"SEF-V4-058-3":146,"SEF-V4-059-2":51,"SEF-V4-059-1":51,"SEF-V4-060-4":51,"SEF-V4-061-2":153,"SEF-V4-062-4":153,"SEF-V4-062-1":153,"SEF-V4-063-1":57,"SEF-V4-064-2":57,"SEF-V4-064-1":57,"SEF-V4-065-1":154,"SEF-V4-065-2":154,"SEF-V4-066-1":154,"SEF-V4-067-4":58,"SEF-V4-067-1":58,"SEF-V4-068-2":58,"SEF-V4-068-3":58,"SEF-V4-069-1":153,"SEF-V4-070-2":148,"SEF-V4-071-2":148,"SEF-V4-072-3":148,"SEF-V4-073-1":462,"SEF-V4-074-3":456,"SEF-V4-075-2":481,"SEF-V4-076-3":783,"SEF-V4-077-1":779,"SEF-V4-078-1":780,"SEF-V4-079-3":462,"SEF-V4-080-4":456,"SEF-V4-080-2":456,"SEF-V4-081-3":481,"SEF-V4-082-1":783,"SEF-V4-083-1":781,"SEF-V4-084-1":779,"SEF-V4-085-3":472,"SEF-V4-086-2":456,"SEF-V4-086-1":456,"SEF-V4-087-1":481,"SEF-V4-088-1":786,"SEF-V4-089-1":784,"SEF-V4-090-1":785,"SEF-V4-091-3":472,"SEF-V4-092-1":456,"SEF-V4-092-2":456,"SEF-V4-093-1":481,"SEF-V4-094-1":786,"SEF-V4-095-2":785,"SEF-V4-096-1":784,"SEF-V4-097-1":890,"SEF-V4-098-1":895,"SEF-V4-099-2":890,"SEF-V4-099-1":889,"SEF-V4-100-2":887,"SEF-V4-100-3":887,"SEF-V4-101-2":633,"SEF-V4-102-1":635,"SEF-V4-103-1":890,"SEF-V4-104-1":895,"SEF-V4-105-2":889,"SEF-V4-105-1":890,"SEF-V4-106-1":887,"SEF-V4-106-2":887,"SEF-V4-107-3":633,"SEF-V4-108-1":635,"SEF-V44-001":748,"SEF-V44-002":856,"SEF-V44-003":647,"SEF-V44-004":648,"SEF-V44-005":541,"SEF-V44-006":541,"SEF-V44-007":546,"SEF-V44-008":545,"SEF-V44-009":306,"SEF-V44-010":306,"SEF-V44-011":319,"SEF-V44-012":319,"SEF-V44-013":397,"SEF-V44-014":561,"SEF-V44-015":372,"SEF-V44-016":355,"SEF-V44-017":787,"SEF-V44-018":787,"SEF-V44-019":664,"SEF-V44-020":799,"SEF-V44-021":438,"SEF-V44-022":483,"SEF-V44-023":482,"SEF-V44-024":499,"SEF-V44-025":499,"SEF-V44-026":376,"SEF-V44-027":357,"SEF-V44-028":379,"SEF-V44-029":359,"SEF-V44-030":381,"SEF-V44-031":358,"SEF-V44-032":161,"SEF-V44-033":158,"SEF-V44-034":62,"SEF-V44-035":155,"SEF-V44-036":42,"SEF-V44-037":42,"SEF-V44-038":42,"SEF-V44-039":42,"SEF-V44-040":41,"SEF-V44-041":402,"SEF-V44-042":404,"SEF-V44-043":240,"SEF-V44-044":240,"SEF-V44-045":249,"SEF-V44-046":872,"SEF-V44-047":872,"SEF-V44-048":555,"SEF-V44-049":555,"SEF-V44-050":673,"SEF-V44-051":673,"SEF-V44-052":676,"SEF-V44-053":676,"SEF-V44-054":673,"SEF-V44-055":117,"SEF-V44-056":117,"SEF-V44-057":4,"SEF-V44-058":56,"SEF-V44-059":152,"SEF-V44-060":147,"SEF-V44-061":56,"SEF-V44-062":469,"SEF-V44-063":477,"SEF-V44-064":464,"SEF-V44-065":463,"SEF-V44-066":473,"SEF-V44-067":891,"SEF-V44-068":891,"SEF-V45-001":856,"SEF-V45-002":855,"SEF-V45-003":856,"SEF-V45-004":856,"SEF-V45-005":588,"SEF-V45-006":589,"SEF-V45-007":860,"SEF-V45-008":859,"SEF-V45-009":585,"SEF-V45-010":585,"SEF-V45-011":610,"SEF-V45-012":609,"SEF-V45-013":505,"SEF-V45-014":505,"SEF-V45-015":501,"SEF-V45-016":441,"SEF-V45-017":535,"SEF-V45-018":537,"SEF-V45-019":260,"SEF-V45-020":770,"SEF-V45-021":772,"SEF-V45-022":436,"SEF-V45-023":88,"SEF-V45-024":85,"SEF-V45-025":86,"SEF-V45-026":86,"SEF-V45-027":80,"SEF-V45-028":80,"SEF-V45-029":84,"SEF-V45-030":97,"SEF-V45-031":324,"SEF-V45-032":325,"SEF-V45-033":331,"SEF-V45-034":331,"SEF-V45-035":327,"SEF-V45-036":330,"SEF-V45-037":337,"SEF-V45-038":339,"SEF-V45-039":344,"SEF-V45-040":343,"SEF-V45-041":160,"SEF-V45-042":159,"SEF-V45-043":64,"SEF-V45-044":64,"SEF-V45-045":69,"SEF-V45-046":69,"SEF-V45-047":67,"SEF-V45-048":67,"SEF-V45-049":59,"SEF-V45-050":623,"SEF-V45-051":627,"SEF-V45-052":619,"SEF-V45-053":618,"SEF-V45-054":625,"SEF-V45-055":627,"SEF-V45-056":321,"SEF-V45-057":320,"SEF-V45-058":318,"SEF-V49-001":648,"SEF-V49-002":748,"SEF-V49-003":884,"SEF-V49-004":534,"SEF-V49-005":434,"SEF-V49-006":534,"SEF-V49-007":434,"SEF-V49-008":545,"SEF-V49-009":533,"SEF-V49-010":278,"SEF-V49-011":269,"SEF-V49-012":292,"SEF-V49-013":250,"SEF-V49-014":323,"SEF-V49-015":368,"SEF-V49-016":401,"SEF-V49-017":356,"SEF-V49-018":778,"SEF-V49-019":670,"SEF-V49-020":790,"SEF-V49-021":787,"SEF-V49-022":484,"SEF-V49-023":483,"SEF-V49-024":483,"SEF-V49-025":484,"SEF-V49-026":513,"SEF-V49-027":472,"SEF-V49-028":536,"SEF-V49-029":74,"SEF-V49-030":137,"SEF-V49-031":43,"SEF-V49-032":114,"SEF-V49-033":541,"SEF-V49-034":541,"SEF-V49-035":546,"SEF-V49-036":816,"SEF-V49-037":814,"SEF-V49-038":499,"SEF-V49-039":513,"SEF-V49-040":459,"SEF-V49-041":482,"SEF-V49-042":787,"SEF-V410-001":800,"SEF-V410-002":800,"SEF-V410-003":792,"SEF-V410-004":792,"SEF-V410-005":670,"SEF-V410-006":789,"SEF-V410-007":789,"SEF-V410-008":656,"SEF-V410-009":815,"SEF-V410-010":437,"SEF-V410-011":438,"SEF-V410-012":435,"SEF-V410-013":439,"SEF-V410-014":437,"SEF-V410-015":435,"SEF-V410-016":515,"SEF-V410-017":515,"SEF-V410-018":251,"SEF-V410-019":252,"SEF-V410-020":254,"SEF-V410-021":511,"SEF-V410-022":250,"SEF-V410-023":288,"SEF-V410-024":288,"SEF-V410-025":402,"SEF-V410-026":410,"SEF-V410-027":424,"SEF-V410-028":403,"SEF-V410-029":403,"SEF-V411-001":689,"SEF-V411-002":684,"SEF-V411-003":808,"SEF-V411-004":808,"SEF-V411-005":808,"SEF-V411-006":803,"SEF-V411-007":503,"SEF-V411-008":511,"SEF-V411-009":482,"SEF-V411-010":483,"SEF-V411-011":451,"SEF-V411-012":404,"SEF-V411-013":406,"SEF-V411-014":119,"SEF-V411-015":7,"SEF-V411-016":684,"SEF-V411-017":684,"SEF-V411-018":671,"SEF-V411-019":484,"SEF-V411-020":483,"SEF-V411-021":484,"SEF-V412-001":665,"SEF-V412-002":822,"SEF-V412-003":669,"SEF-V412-004":691,"SEF-V412-005":257,"SEF-V412-006":258,"SEF-V412-007":502,"SEF-V412-008":502,"SEF-V412-009":452,"SEF-V412-010":440,"SEF-V412-011":253,"SEF-V412-012":457,"SEF-V412-013":255,"SEF-V412-014":547,"SEF-V412-015":547,"SEF-V412-016":401,"SEF-V412-017":402,"SEF-V412-018":409,"SEF-V412-019":407,"SEF-V413-001":522,"SEF-V413-002":264,"SEF-V413-003":502,"SEF-V413-004":451,"SEF-V413-005":453,"SEF-V413-006":513,"SEF-V413-007":687,"SEF-V413-008":689,"SEF-V413-009":112,"SEF-V413-010":416,"SEF-V413-011":417,"SEF-V413-012":236,"SEF-V413-013":826,"SEF-V416-001":748,"SEF-V416-002":817,"SEF-V416-003":789,"SEF-V416-004":263,"SEF-V416-005":284,"SEF-V416-006":283,"SEF-V416-007":735,"SEF-V416-008":386,"SEF-V416-009":387,"SEF-V416-010":378,"SEF-V416-011":378,"SEF-V416-012":570,"SEF-V416-013":558,"SEF-V417-001":684,"SEF-V417-002":684,"SEF-V417-003":687,"SEF-V417-004":691,"SEF-V417-005":825,"SEF-V417-006":259,"SEF-V417-007":264,"SEF-V417-008":303,"SEF-V417-009":527,"SEF-V417-010":408,"SEF-V417-011":407,"SEF-V418-001":258,"SEF-V418-002":453,"SEF-V418-003":494,"SEF-V418-004":164,"SEF-V418-005":402,"SEF-V418-006":283,"SEF-V418-007":117,"SEF-V418-008":256,"SEF-V418-009":525,"SEF-V419-001":632,"SEF-V419-002":813,"SEF-V419-003":545,"SEF-V419-004":519,"SEF-V419-005":450,"SEF-V419-006":497,"SEF-V419-007":213,"SEF-V419-008":136,"SEF-V419-009":135,"SEF-V420-001":691,"SEF-V420-002":684,"SEF-V420-003":828,"SEF-V420-004":691,"SEF-V420-005":819,"SEF-V420-006":522,"SEF-V420-007":512,"SEF-V420-008":512,"SEF-V420-009":416,"SEF-V420-010":406,"SEF-V420-011":196,"SEF-V420-012":41,"SEF-V420-013":141,"SEF-V420-014":141,"SEF-V421-001":671,"SEF-V421-002":667,"SEF-V421-003":271,"SEF-V421-004":270,"SEF-V421-005":273,"SEF-V421-006":236,"SEF-V421-007":249,"SEF-V421-008":210,"SEF-V421-009":33,"SEF-V421-010":23,"SEF-V421-011":284,"SEF-V421-012":283,"SEF-V422-001":632,"SEF-V422-002":641,"SEF-V422-003":245,"SEF-V422-004":2,"SEF-V422-005":135,"SEF-V422-006":224,"SEF-V422-007":538,"SEF-V423-001":675,"SEF-V423-002":282,"SEF-V423-003":281,"SEF-V423-004":407,"SEF-V423-005":200,"SEF-V423-006":539,"SEF-V424-001":813,"SEF-V424-002":688,"SEF-V424-003":692,"SEF-V424-004":821,"SEF-V424-005":407,"SEF-V424-006":200,"SEF-V424-007":433,"SEF-V425-001":262,"SEF-V425-002":512,"SEF-V425-003":500,"SEF-V425-004":684,"SEF-V425-005":688,"SEF-V425-006":405,"SEF-V425-007":403,"SEF-V425-008":228,"SEF-V426-001":434,"SEF-V426-002":534,"SEF-V426-003":551,"SEF-V426-004":556,"SEF-V426-005":37,"SEF-V426-006":549,"SEF-C-001":368,"SEF-C-002":391,"SEF-C-003":374,"SEF-C-004":373,"SEF-C-005":584,"SEF-C-006":278,"SEF-C-007":250,"SEF-C-008":269,"SEF-C-009":73,"SEF-C-010":35,"SEF-C-011":62,"SEF-C-012":563,"SEF-C2-001":86,"SEF-C2-002":80,"SEF-C2-003":97,"SEF-C2-004":340,"SEF-C2-005":342,"SEF-C2-006":331,"SEF-C2-007":159,"SEF-C2-008":59,"SEF-C2-009":620,"SEF-C2-010":620,"SEF-C2-011":895,"SEF-C2-012":462,"SEF-V470-001":248,"SEF-V470-002":235,"SEF-V470-003":234,"SEF-V470-004":237,"SEF-V470-005":239,"SEF-V470-006":249,"SEF-V470-007":195,"SEF-V470-008":190,"SEF-V470-009":187,"SEF-V470-010":186,"SEF-V470-011":188,"SEF-V471-001":764,"SEF-V471-002":759,"SEF-V471-003":760,"SEF-V471-004":762,"SEF-V471-005":761,"SEF-V471-006":750,"SEF-V472-001":428,"SEF-V472-002":431,"SEF-V472-003":429,"SEF-V472-004":433,"SEF-V472-005":763,"SEF-V472-006":652,"SEF-V473-001":105,"SEF-V473-002":106,"SEF-V473-003":108,"SEF-V473-004":107,"SEF-V473-005":212,"SEF-V473-006":213,"SEF-V473-007":214,"SEF-V473-008":215,"SEF-V473-009":217,"SEF-V473-010":218,"SEF-V474-001":877,"SEF-V474-002":877,"SEF-V474-003":877,"SEF-V474-004":628,"SEF-V474-005":629,"SEF-V474-006":630,"SEF-V474-007":631,"SEF-V474-008":630,"SEF-V474-009":631,"SEF-V474-010":629,"SEF-V475-001":587,"SEF-V475-002":587,"SEF-V475-003":607,"SEF-V475-004":607,"SEF-V475-005":608,"SEF-V475-006":862,"SEF-V475-007":863,"SEF-V475-008":605,"SEF-V475-009":599,"SEF-V475-010":596,"SEF-V476-001":173,"SEF-V476-002":178,"SEF-V476-003":174,"SEF-V476-004":174,"SEF-V476-005":179,"SEF-V476-006":175,"SEF-V476-007":177,"SEF-V476-008":176,"SEF-V476-009":174,"SEF-V476-010":175,"SEF-V476-011":177,"SEF-V476-012":194,"SEF-V476-013":192,"SEF-V476-014":193,"SEF-V476-015":191,"SEF-V477-001":132,"SEF-V477-002":129,"SEF-V477-003":133,"SEF-V477-004":130,"SEF-V477-005":20,"SEF-V477-006":22,"SEF-V477-007":21,"SEF-V477-008":22,"SEF-V477-009":29,"SEF-V477-010":29,"SEF-V477-011":32,"SEF-V477-012":31,"SEF-V477-013":32,"SEF-V477-014":31,"SEF-V478-001":14,"SEF-V478-002":16,"SEF-V478-003":17,"SEF-V478-004":19,"SEF-V478-005":15,"SEF-V478-006":16,"SEF-V478-007":17,"SEF-V478-008":17,"SEF-V478-009":127,"SEF-V478-010":127,"SEF-V478-011":128,"SEF-V478-012":131,"SEF-V478-013":131,"SEF-V479-001":77,"SEF-V479-002":77,"SEF-V479-003":79,"SEF-V479-004":78,"SEF-V479-005":94,"SEF-V479-006":94,"SEF-V479-007":77,"SEF-V479-008":77,"SEF-V479-009":78,"SEF-V479-010":91,"SEF-V479-011":89,"SEF-V479-012":90,"SEF-V479-013":91,"SEF-V479-014":83,"SEF-V479-015":82,"SEF-V479-016":75,"SEF-V480-001":659,"SEF-V480-002":661,"SEF-V480-003":660,"SEF-V480-004":658,"SEF-V480-005":662,"SEF-V480-006":770,"SEF-V480-007":770,"SEF-V480-008":774,"SEF-V480-009":772,"SEF-V480-010":771,"SEF-V480-011":773,"SEF-V480-012":775,"SEF-V480-013":770,"SEF-V480-014":772,"SEF-V480-015":775,"SEF-V481-001":704,"SEF-V481-002":704,"SEF-V481-003":705,"SEF-V481-004":705,"SEF-V481-005":703,"SEF-V481-006":703,"SEF-V481-007":708,"SEF-V481-008":708,"SEF-V481-009":708,"SEF-V481-010":709,"SEF-V481-011":709,"SEF-V481-012":710,"SEF-V481-013":701,"SEF-V481-014":706,"SEF-V481-015":707,"SEF-V481-016":702,"SEF-V482-001":353,"SEF-V482-002":393,"SEF-V482-003":365,"SEF-V482-004":396,"SEF-V482-005":363,"SEF-V482-006":362,"SEF-V482-007":364,"SEF-V482-008":394,"SEF-V482-009":394,"SEF-V482-010":395,"SEF-V483-001":315,"SEF-V483-002":313,"SEF-V483-003":314,"SEF-V483-004":316,"SEF-V483-005":309,"SEF-V483-006":310,"SEF-V483-007":311,"SEF-V483-008":308,"SEF-V483-009":308,"SEF-V483-010":317,"SEF-V483-011":312,"SEF-V483-012":312,"SEF-V483-013":311,"SEF-V483-014":308,"SEF-V483-015":312,"SEF-V483-016":308,"SEF-V484-001":897,"SEF-V484-002":898,"SEF-V484-003":897,"SEF-V484-004":898,"SEF-V484-005":892,"SEF-V484-006":894,"SEF-V484-007":893,"SEF-V484-008":892,"SEF-V484-009":894,"SEF-V484-010":893,"SEF-V484-011":637,"SEF-V484-012":637,"SEF-V484-013":639,"SEF-V484-014":639,"SEF-V485-001":428,"SEF-V485-002":431,"SEF-V485-003":425,"SEF-V485-004":425,"SEF-V485-005":425,"SEF-V485-006":425,"SEF-V485-007":427,"SEF-V485-008":430,"SEF-V485-009":426,"SEF-V485-010":432,"SEF-V485-011":429,"SEF-V486-001":830,"SEF-V486-002":831,"SEF-V486-003":835,"SEF-V486-004":833,"SEF-V486-005":834,"SEF-V486-006":832,"SEF-V486-007":680,"SEF-V486-008":683,"SEF-V486-009":681,"SEF-V486-010":682,"SEF-V486-011":98,"SEF-V486-012":111,"SEF-V486-013":101,"SEF-V486-014":124,"SEF-V486-015":100,"SEF-V486-016":103,"SEF-V486-017":348,"SEF-V486-018":349,"SEF-V486-019":341,"SEF-V486-020":339,"SEF-V486-021":340,"SEF-V486-022":343,"SEF-V486-023":604,"SEF-V486-024":601,"SEF-V486-025":602,"SEF-V486-026":448,"SEF-V486-027":445,"SEF-V486-028":447,"SEF-V486-029":261,"SEF-V486-030":446,"SEF-V487-001":102,"SEF-V487-002":99,"SEF-V487-003":603,"SEF-V487-004":591,"SEF-V487-005":606,"SEF-V487-006":444,"SEF-V487-007":442,"SEF-L01-A-01":295,"SEF-L01-A-02":295,"SEF-L01-A-03":298,"SEF-L01-A-04":296,"SEF-L01-A-05":679,"SEF-L01-A-06":804,"SEF-L01-B-01":301,"SEF-L01-B-02":302,"SEF-L01-B-03":696,"SEF-L01-B-04":805,"SEF-L01-B-05":690,"SEF-L01-B-06":806,"SEF-L01-C-01":338,"SEF-L01-C-02":325,"SEF-L01-C-03":331,"SEF-L01-C-04":337,"SEF-L01-D-01":330,"SEF-L01-D-02":331,"SEF-L01-D-03":331,"SEF-L01-D-04":332,"SEF-L01-E-01":641,"SEF-L01-E-02":641,"SEF-L01-E-03":632,"SEF-L01-E-04":632,"SEF-L01-F-01":897,"SEF-L01-F-02":899,"SEF-L01-F-03":634,"SEF-L01-F-04":636,"SEF-L01-F-05":633,"SEF-L01-F-06":638,"SEF-L02-E-03":294,"SEF-L02-E-06":528,"SEF-L02-E-08":297,"SEF-L02-E-09":877,"SEF-L02-E-10":877,"SEF-L02-E-15":686,"SEF-L02-E-16":874,"SEF-L02-E-17":878,"SEF-L02-E-18":876,"SEF-L02-E-19":875,"SEF-L04-028":44,"SEF-L05-014":414,"SEF-L05-024":517,"SEF-L06-007":228,"SEF-L06-029":869,"SEF-L07-002":568,"SEF-L08-002":717,"SEF-L09-029":204,"SEF-L10-015":153,"SEF-L10-018":183,"SEF-L10-021":47,"SEF-L03-005":856,"SEF-L03-021":505,"SEF-L03-024":501,"SEF-L04-029":18,"SEF-L05-022":534,"SEF-L06-004":434,"SEF-L06-017":291,"SEF-L06-021":306,"SEF-L07-008":807,"SEF-L07-015":479,"SEF-L08-027":34,"SEF-L08-020":140,"SEF-L09-023":554,"SEF-L09-028":677,"SEF-L10-005":116,"SEF-L10-013":109,"SEF-L10-030":462,"SEF-L03-028":441,"SEF-L04-003":518,"SEF-L04-004":449,"SEF-L05-013":748,"SEF-L10-016":150,"SEF-L06-018":293,"SEF-L06-026":250,"SEF-L06-027":401,"SEF-L07-013":672,"SEF-L07-028":737,"SEF-L08-021":37,"SEF-L08-023":142,"SEF-L09-003":433,"SEF-L09-015":407,"SEF-L09-018":865,"SEF-L09-019":640,"SEF-L10-020":50,"SEF-L08-026":33,"SEF-L13-001":887,"SEF-L13-002":786,"SEF-L13-003":496,"SEF-L13-004":454,"SEF-L13-005":304,"SEF-L13-006":500,"SEF-L13-007":238,"SEF-L13-008":247,"SEF-L13-009":223,"SEF-L13-010":425,"SEF-L13-011":164,"SEF-L13-012":46,"SEF-L13-013":155,"SEF-L13-014":868,"SEF-L13-015":617,"SEF-L13-016":363,"SEF-L13-017":594,"SEF-L13-018":578,"SEF-L13-019":364,"SEF-L13-020":767,"SEF-L14-001":76,"SEF-L14-002":81,"SEF-L14-003":92,"SEF-L14-004":93,"SEF-L14-006":786,"SEF-L14-007":475,"SEF-L14-013":600,"SEF-L14-015":242,"SEF-L14-016":244,"SEF-L15-001":485,"SEF-L15-002":492,"SEF-L15-003":490,"SEF-L15-004":529,"SEF-L15-005":265,"SEF-L15-008":135,"SEF-L15-009":305,"SEF-L16-001":520,"SEF-L16-002":523,"SEF-L16-003":491,"SEF-L16-004":488,"SEF-L16-005":521,"SEF-L16-006":227,"SEF-L16-007":232,"SEF-L16-008":1,"SEF-L16-009":203,"SEF-L17-001":796,"SEF-L17-002":797,"SEF-L17-003":798,"SEF-L17-004":796,"SEF-L17-005":794,"SEF-L17-006":802,"SEF-L17-007":801,"SEF-L17-008":663,"SEF-L17-009":507,"SEF-L17-010":524,"SEF-L17-011":327,"SEF-L17-012":795,"SEF-L18-001":867,"SEF-L18-002":867,"SEF-L18-003":870,"SEF-L18-004":901,"SEF-L18-005":901,"SEF-L18-006":384,"SEF-L18-007":386,"SEF-L18-008":383,"SEF-L19-001":420,"SEF-L19-002":420,"SEF-L19-003":207,"SEF-L19-004":205,"SEF-L19-005":208,"SEF-L19-006":209,"SEF-L19-007":347,"SEF-L19-008":232,"SEF-L20-001":827,"SEF-L20-002":592,"SEF-L20-003":858,"SEF-L20-004":171,"SEF-L20-005":615,"SEF-L20-006":48,"SEF-L21-001":496,"SEF-L21-002":495,"SEF-L21-003":468,"SEF-L21-004":339,"SEF-L21-005":198,"SEF-L21-006":199,"SEF-L21-007":649,"SEF-L22-001":419,"SEF-L22-002":418,"SEF-L22-003":244,"SEF-L22-004":228,"SEF-L22-005":231,"SEF-L22-006":230,"SEF-L22-007":823,"SEF-L23-001":900,"SEF-L23-002":455,"SEF-L23-003":352,"SEF-L23-004":351,"SEF-L23-005":613,"SEF-L23-006":847,"SEF-L24-001":535,"SEF-L24-002":243,"SEF-L24-003":595,"SEF-L24-004":46,"SEF-L24-005":410,"SEF-L24-006":758,"SEF-L25-001":725,"SEF-L25-002":727,"SEF-L25-003":722,"SEF-L25-004":726,"SEF-L25-005":728,"SEF-L25-006":723,"SEF-L25-007":718,"SEF-L25-008":719,"SEF-L26-001":48,"SEF-L26-002":45,"SEF-L26-003":104,"SEF-L26-004":223,"SEF-L26-005":228,"SEF-L26-006":231,"SEF-L27-001":74,"SEF-L27-002":62,"SEF-L27-003":747,"SEF-L27-004":612,"SEF-L27-005":824,"SEF-L27-006":329,"SEF-L28-001":742,"SEF-L28-002":754,"SEF-L28-003":403,"SEF-L28-004":598,"SEF-L28-005":873,"SEF-L28-006":615,"SEF-L28-007":432,"SEF-L29-001":165,"SEF-L29-002":758,"SEF-L29-003":820,"SEF-L29-004":818,"SEF-L29-005":864,"SEF-L29-006":151,"SEF-L30-001":856,"SEF-L30-002":110,"SEF-L30-003":30,"SEF-L30-004":247,"SEF-L30-005":226,"SEF-L31-001":559,"SEF-L31-002":813,"SEF-L31-003":209,"SEF-L31-004":611,"SEF-L31-005":593,"SEF-L32-001":750,"SEF-L32-002":759,"SEF-L32-003":149,"SEF-L32-004":740,"SEF-L32-005":622,"SEF-L33-001":204,"SEF-L33-002":405,"SEF-L33-003":741,"SEF-L33-004":197,"SEF-L33-005":648,"SEF-L34-001":526,"SEF-L34-002":487,"SEF-L34-003":244,"SEF-L34-004":48,"SEF-L34-005":424,"SEF-L35-001":901,"SEF-L35-002":181,"SEF-L35-003":100,"SEF-L35-004":441,"SEF-L35-005":403,"SEF-L36-001":756,"SEF-L36-002":757,"SEF-L36-003":216,"SEF-L36-004":422,"SEF-L36-005":166,"SEF-L37-001":421,"SEF-L37-002":241,"SEF-L37-003":207,"SEF-L37-004":739,"SEF-L37-005":389,"SEF-L38-001":846,"SEF-L38-002":577,"SEF-L38-003":52,"SEF-L38-004":9,"SEF-L38-005":11,"SEF-L39-001":840,"SEF-L39-002":573,"SEF-L39-003":553,"SEF-L39-004":611,"SEF-L39-005":211,"SEF-L40-001":848,"SEF-L40-002":576,"SEF-L40-003":551,"SEF-L40-004":615,"SEF-L40-005":206,"SEF-L41-001":845,"SEF-L41-002":849,"SEF-L41-003":550,"SEF-L41-004":842,"SEF-L41-005":621,"SEF-L42-001":239,"SEF-L42-002":246,"SEF-L42-003":395,"SEF-L42-004":150,"SEF-L42-005":621,"SEF-L43-001":244,"SEF-L43-002":207,"SEF-L43-003":616,"SEF-L43-004":595,"SEF-L43-005":845,"SEF-L44-001":850,"SEF-L44-002":615,"SEF-L44-003":243,"SEF-L44-004":597,"SEF-L44-005":594,"SEF-L45-001":149,"SEF-Q26-M1-001":883,"SEF-Q26-M1-002":886,"SEF-Q26-M1-003":884,"SEF-Q26-M1-004":882,"SEF-Q26-M1-005":748,"SEF-Q26-M1-006":742,"SEF-Q26-M1-007":644,"SEF-Q26-M1-008":434,"SEF-Q26-M1-009":534,"SEF-Q26-M1-010":543,"SEF-Q26-M1-011":547,"SEF-Q26-M1-012":291,"SEF-Q26-M1-013":269,"SEF-Q26-M1-014":289,"SEF-Q26-M1-015":269,"SEF-Q26-M1-016":250,"SEF-Q26-M2-001":326,"SEF-Q26-M2-002":333,"SEF-Q26-M2-003":328,"SEF-Q26-M2-004":97,"SEF-Q26-M2-005":353,"SEF-Q26-M2-006":902,"SEF-Q26-M2-007":557,"SEF-Q26-M2-008":844,"SEF-Q26-M2-009":841,"SEF-Q26-M2-010":577,"SEF-Q26-M2-011":577,"SEF-Q26-M2-012":843,"SEF-Q26-M2-013":843,"SEF-Q26-M2-014":871,"SEF-Q26-M2-015":612,"SEF-Q26-M2-016":397,"SEF-Q26-M2-017":740,"SEF-Q26-M2-018":385,"SEF-Q26-M2-019":738,"SEF-Q26-M2-020":571,"SEF-Q26-M2-021":716,"SEF-Q26-M2-022":560,"SEF-Q26-M2-023":76,"SEF-Q26-M3-001":807,"SEF-Q26-M3-002":788,"SEF-Q26-M3-003":822,"SEF-Q26-M3-005":507,"SEF-Q26-M3-006":508,"SEF-Q26-M3-007":454,"SEF-Q26-M4-001":11,"SEF-Q26-M4-002":10,"SEF-Q26-M4-003":181,"SEF-Q26-M4-004":182,"SEF-Q26-M4-005":74,"SEF-Q26-M4-006":72,"SEF-Q26-M5-001":66,"SEF-Q26-M5-002":156,"SEF-Q26-M5-003":203,"SEF-Q26-M5-004":414,"SEF-Q26-M5-005":881,"SEF-Q26-M5-006":881,"SEF-Q26-M5-007":552,"SEF-Q26-M5-008":27,"SEF-Q26-M5-009":28,"SEF-Q26-M5-010":752,"SEF-Q26-M6-001":436,"SEF-Q26-M6-002":517,"SEF-Q26-M6-003":508,"SEF-Q26-M6-005":496,"SEF-Q26-M6-006":496,"SEF-Q26-M6-007":895,"SEF-Q26-M6-008":890,"SEF-Q26-M6-009":321,"SEF-Q26-M6-010":321,"SEF-Q26-M6-011":852,"SEF-Q26-M6-012":853,"V1-M1-001":791,"V1-M1-002":489,"V1-M1-003":751,"V1-M1-004":650,"V1-M2-001":614,"V1-M2-002":851,"V1-M3-001":724,"V1-M3-002":122,"V1-M3-003":13,"V1-M3-004":12,"V1-M3-005":413,"V1-M3-006":412,"V1-M3-007":415,"V1-M4-001":333,"V1-M4-002":334,"V1-M4-003":423,"V1-M4-004":221,"V1-M4-005":220,"V1-M4-006":144,"V1-M4-007":143,"V1-M4-008":49,"V1-M5-001":467,"V1-M5-002":474,"V1-M5-003":857,"V1-M5-004":861,"V1-M5-005":443,"V1-M5-006":493,"V1-M6-001":694,"V1-M6-002":540,"V1-M6-003":877,"V1-M6-004":875,"V1-M6-005":879,"V1-M6-006":630,"V2-M1-001":748,"V2-M1-002":839,"V2-M1-003":839,"V2-M1-004":748,"V2-M1-005":748,"V2-M1-006":699,"V2-M1-007":697,"V2-M1-008":748,"V2-M1-009":700,"V2-M1-010":645,"V2-M1-011":748,"V2-M1-012":748,"V2-M1-013":742,"V2-M1-014":644,"V2-M1-015":882,"V2-M1-016":632,"V2-M1-017":632,"V2-M1-018":641,"V2-M1-019":534,"V2-M1-020":533,"V2-M1-021":534,"V2-M1-022":434,"V2-M1-023":545,"V2-M1-024":434,"V2-M1-025":533,"V2-M1-026":541,"V2-M1-027":541,"V2-M1-028":546,"V2-M1-029":533,"V2-M1-030":543,"V2-M1-031":543,"V2-M1-032":434,"V2-M1-033":250,"V2-M1-034":293,"V2-M1-035":285,"V2-M1-036":293,"V2-M1-037":269,"V2-M1-038":290,"V2-M1-039":277,"V2-M1-040":288,"V2-M1-041":288,"V2-M1-042":306,"V2-M1-043":288,"V2-M1-044":290,"V2-M1-045":319,"V2-M1-046":274,"V2-M2-001":583,"V2-M2-002":567,"V2-M2-003":584,"V2-M2-004":564,"V2-M2-005":566,"V2-M2-006":557,"V2-M2-007":845,"V2-M2-008":846,"V2-M2-009":844,"V2-M2-010":847,"V2-M2-011":574,"V2-M2-012":572,"V2-M2-013":851,"V2-M2-015":843,"V2-M2-016":842,"V2-M2-017":373,"V2-M2-018":356,"V2-M2-019":389,"V2-M2-020":389,"V2-M2-021":377,"V2-M2-022":375,"V2-M2-023":569,"V2-M2-024":568,"V2-M2-025":385,"V2-M2-026":387,"V2-M2-027":734,"V2-M2-028":733,"V2-M2-029":401,"V2-M2-030":372,"V2-M2-031":401,"V2-M2-032":353,"V2-M2-033":396,"V2-M2-034":394,"V2-M2-035":718,"V2-M2-036":739,"V2-M2-037":722,"V2-M2-038":725,"V2-M2-039":723,"V2-M2-040":728,"V2-M2-041":614,"V2-M2-042":612,"V2-M3-001":685,"V2-M3-002":688,"V2-M3-003":769,"V2-M3-004":788,"V2-M3-005":689,"V2-M3-006":684,"V2-M3-007":822,"V2-M3-008":828,"V2-M3-011":807,"V2-M3-012":790,"V2-M3-013":755,"V2-M3-014":766,"V2-M3-015":652,"V2-M3-016":651,"V2-M3-017":759,"V2-M3-018":760,"V2-M3-019":485,"V2-M3-020":488,"V2-M3-021":520,"V2-M3-022":526,"V2-M3-023":486,"V2-M3-024":489,"V2-M3-025":272,"V2-M3-026":273,"V2-M3-027":266,"V2-M3-028":265,"V2-M3-029":264,"V2-M3-030":263,"V2-M3-031":438,"V2-M3-032":440,"V2-M3-033":284,"V2-M3-034":283,"V2-M3-035":678,"V2-M3-036":674,"V2-M3-037":675,"V2-M3-038":673,"V2-M3-039":682,"V2-M3-040":683,"V2-M3-041":681,"V2-M3-042":683,"V2-M4-001":184,"V2-M4-002":185,"V2-M4-003":181,"V2-M4-004":185,"V2-M4-005":180,"V2-M4-006":185,"V2-M4-007":167,"V2-M4-008":146,"V2-M4-009":186,"V2-M4-010":190,"V2-M4-011":63,"V2-M4-012":74,"V2-M4-013":155,"V2-M4-014":163,"V2-M4-015":155,"V2-M4-016":74,"V2-M4-017":68,"V2-M4-018":74,"V2-M4-019":60,"V2-M4-020":57,"V2-M4-021":137,"V2-M4-022":136,"V2-M4-023":140,"V2-M4-024":139,"V2-M4-025":139,"V2-M4-026":142,"V2-M4-027":36,"V2-M4-028":41,"V2-M4-029":176,"V2-M4-030":174,"V2-M4-031":177,"V2-M4-032":175,"V2-M4-033":99,"V2-M4-034":102,"V2-M4-035":125,"V2-M4-036":124,"V2-M4-037":11,"V2-M4-038":9,"V2-M4-039":171,"V2-M4-040":172,"V2-M5-001":213,"V2-M5-002":239,"V2-M5-003":223,"V2-M5-004":228,"V2-M5-005":211,"V2-M5-006":201,"V2-M5-007":753,"V2-M5-008":754,"V2-M5-009":226,"V2-M5-010":225,"V2-M5-011":216,"V2-M5-012":214,"V2-M5-013":872,"V2-M5-014":640,"V2-M5-015":829,"V2-M5-016":865,"V2-M5-017":830,"V2-M5-018":833,"V2-M5-019":552,"V2-M5-020":551,"V2-M5-021":97,"V2-M5-022":87,"V2-M5-023":97,"V2-M5-024":84,"V2-M5-025":88,"V2-M5-026":80,"V2-M5-027":339,"V2-M5-028":343,"V2-M5-029":336,"V2-M5-030":335,"V2-M5-031":345,"V2-M5-032":346,"V2-M5-033":341,"V2-M5-034":331,"V2-M5-035":59,"V2-M5-036":64,"V2-M5-037":205,"V2-M5-038":204,"V2-M5-039":17,"V2-M5-040":15,"V2-M6-001":458,"V2-M6-002":472,"V2-M6-003":475,"V2-M6-004":476,"V2-M6-005":464,"V2-M6-006":466,"V2-M6-007":895,"V2-M6-008":887,"V2-M6-009":896,"V2-M6-010":891,"V2-M6-011":635,"V2-M6-012":639,"V2-M6-013":854,"V2-M6-014":856,"V2-M6-015":587,"V2-M6-016":585,"V2-M6-017":607,"V2-M6-018":607,"V2-M6-019":859,"V2-M6-020":861,"V2-M6-021":596,"V2-M6-022":591,"V2-M6-023":793,"V2-M6-024":795,"V2-M6-025":506,"V2-M6-026":507,"V2-M6-027":509,"V2-M6-028":510,"V2-M6-029":446,"V2-M6-030":447,"V2-M6-031":493,"V2-M6-032":496,"V2-M6-033":576,"V2-M6-034":579,"V2-M6-035":578,"V2-M6-036":580,"V2-M6-037":300,"V2-M6-038":299,"V2-M6-039":878,"V2-M6-040":880,"V2-M6-041":622,"V2-M6-042":620,"V2-M6-043":230,"V2-M6-044":229,"SEF-PN26-M1-001":745,"SEF-PN26-M1-002":745,"SEF-PN26-M1-003":748,"SEF-PN26-M1-004":746,"SEF-PN26-M1-005":275,"SEF-PN26-M1-006":250,"SEF-PN26-M1-007":401,"SEF-PN26-M1-008":848,"SEF-PN26-M1-009":845,"SEF-PN26-M1-010":840,"SEF-PN26-M1-011":393,"SEF-PN26-M1-012":903,"SEF-PN26-M1-013":86,"SEF-PN26-M1-014":70,"SEF-PN26-M1-015":895,"SEF-PN26-M1-016":713,"SEF-PN26-M1-017":726,"SEF-PN26-M1-018":715,"SEF-PN26-M1-019":714,"SEF-PN26-M1-020":548,"SEF-PN26-M1-021":322,"SEF-PN26-M1-022":287,"SEF-PN26-M1-023":288,"SEF-PN26-M1-024":562,"SEF-PN26-M1-025":866,"SEF-PN26-M1-026":644,"SEF-PN26-M1-027":728,"SEF-PN26-M1-028":719,"SEF-PN26-M1-029":842,"SEF-PN26-M1-030":851,"SEF-PN26-M1-031":434,"SEF-PN26-M1-032":276,"SEF-PN26-M1-033":735,"SEF-PN26-M1-034":567,"SEF-PN26-M1-035":398,"SEF-PN26-M1-036":626,"SEF-Q400-A-001":886,"SEF-Q400-A-002":886,"SEF-Q400-A-003":884,"SEF-Q400-A-004":886,"SEF-Q400-A-005":883,"SEF-Q400-A-006":886,"SEF-Q400-A-007":886,"SEF-Q400-A-008":748,"SEF-Q400-A-009":748,"SEF-Q400-A-010":746,"SEF-Q400-A-011":748,"SEF-Q400-A-012":744,"SEF-Q400-A-013":748,"SEF-Q400-A-014":748,"SEF-Q400-A-015":748,"SEF-Q400-A-016":748,"SEF-Q400-A-017":648,"SEF-Q400-A-018":646,"SEF-Q400-A-019":646,"SEF-Q400-A-020":648,"SEF-Q400-A-021":648,"SEF-Q400-A-022":648,"SEF-Q400-A-023":882,"SEF-Q400-A-024":641,"SEF-Q400-A-025":632,"SEF-Q400-A-026":434,"SEF-Q400-A-027":434,"SEF-Q400-A-028":434,"SEF-Q400-A-029":434,"SEF-Q400-A-030":434,"SEF-Q400-A-031":534,"SEF-Q400-A-032":533,"SEF-Q400-A-033":530,"SEF-Q400-A-034":548,"SEF-Q400-A-035":544,"SEF-Q400-A-036":250,"SEF-Q400-A-037":275,"SEF-Q400-A-038":323,"SEF-Q400-A-039":268,"SEF-Q400-A-040":269,"SEF-Q400-A-041":267,"SEF-Q400-A-042":322,"SEF-Q400-A-043":276,"SEF-Q400-A-044":322,"SEF-Q400-A-045":278,"SEF-Q400-A-046":274,"SEF-Q400-A-047":306,"SEF-Q400-A-048":306,"SEF-Q400-A-049":278,"SEF-Q400-A-050":306,"SEF-Q400-A-051":776,"SEF-Q400-A-052":778,"SEF-Q400-A-053":778,"SEF-Q400-A-054":778,"SEF-Q400-A-055":654,"SEF-Q400-A-056":666,"SEF-Q400-A-057":792,"SEF-Q400-A-058":792,"SEF-Q400-A-059":787,"SEF-Q400-A-060":787,"SEF-Q400-A-061":787,"SEF-Q400-A-062":655,"SEF-Q400-A-063":769,"SEF-Q400-A-064":812,"SEF-Q400-A-065":668,"SEF-Q400-A-066":657,"SEF-Q400-A-067":657,"SEF-Q400-A-068":799,"SEF-Q400-A-069":789,"SEF-Q400-A-070":789,"SEF-Q400-A-071":791,"SEF-Q400-A-072":484,"SEF-Q400-A-073":484,"SEF-Q400-A-074":484,"SEF-Q400-A-075":456,"SEF-Q400-A-076":480,"SEF-Q400-A-077":456,"SEF-Q400-A-078":485,"SEF-Q400-A-079":520,"SEF-Q400-A-080":490,"SEF-Q400-A-081":678,"SEF-Q400-A-082":678,"SEF-Q400-A-083":674,"SEF-Q400-A-084":673,"SEF-Q400-A-085":673,"SEF-Q400-A-086":673,"SEF-Q400-A-087":677,"SEF-Q400-A-088":677,"SEF-Q400-A-089":673,"SEF-Q400-A-090":675,"SEF-Q400-A-091":279,"SEF-Q400-A-092":280,"SEF-Q400-A-093":280,"SEF-Q400-A-094":283,"SEF-Q400-A-095":284,"SEF-Q400-A-096":288,"SEF-Q400-A-097":288,"SEF-Q400-A-098":288,"SEF-Q400-A-099":680,"SEF-Q400-A-100":683,"SEF-Q400-B-001":700,"SEF-Q400-B-002":700,"SEF-Q400-B-003":699,"SEF-Q400-B-004":839,"SEF-Q400-B-005":839,"SEF-Q400-B-006":839,"SEF-Q400-B-007":399,"SEF-Q400-B-008":367,"SEF-Q400-B-009":725,"SEF-Q400-B-010":391,"SEF-Q400-B-011":391,"SEF-Q400-B-012":400,"SEF-Q400-B-013":583,"SEF-Q400-B-014":728,"SEF-Q400-B-015":562,"SEF-Q400-B-016":563,"SEF-Q400-B-017":563,"SEF-Q400-B-018":582,"SEF-Q400-B-019":370,"SEF-Q400-B-020":373,"SEF-Q400-B-021":373,"SEF-Q400-B-022":372,"SEF-Q400-B-023":356,"SEF-Q400-B-024":374,"SEF-Q400-B-025":847,"SEF-Q400-B-026":736,"SEF-Q400-B-027":731,"SEF-Q400-B-028":731,"SEF-Q400-B-029":735,"SEF-Q400-B-030":377,"SEF-Q400-B-031":380,"SEF-Q400-B-032":388,"SEF-Q400-B-033":378,"SEF-Q400-B-034":732,"SEF-Q400-B-035":382,"SEF-Q400-B-036":357,"SEF-Q400-B-037":379,"SEF-Q400-B-038":360,"SEF-Q400-B-039":566,"SEF-Q400-B-040":567,"SEF-Q400-B-041":564,"SEF-Q400-B-042":557,"SEF-Q400-B-043":848,"SEF-Q400-B-044":560,"SEF-Q400-B-045":393,"SEF-Q400-B-046":902,"SEF-Q400-B-047":739,"SEF-Q400-B-048":739,"SEF-Q400-B-049":365,"SEF-Q400-B-050":394,"SEF-Q400-B-051":364,"SEF-Q400-B-052":842,"SEF-Q400-B-053":577,"SEF-Q400-B-054":851,"SEF-Q400-B-055":462,"SEF-Q400-B-056":462,"SEF-Q400-B-057":472,"SEF-Q400-B-058":472,"SEF-Q400-B-059":458,"SEF-Q400-B-060":456,"SEF-Q400-B-061":456,"SEF-Q400-B-062":481,"SEF-Q400-B-063":783,"SEF-Q400-B-064":779,"SEF-Q400-B-065":782,"SEF-Q400-B-066":786,"SEF-Q400-B-067":785,"SEF-Q400-B-068":784,"SEF-Q400-B-069":469,"SEF-Q400-B-070":471,"SEF-Q400-B-071":464,"SEF-Q400-B-072":463,"SEF-Q400-B-073":465,"SEF-Q400-B-074":470,"SEF-Q400-B-075":895,"SEF-Q400-B-076":888,"SEF-Q400-B-077":895,"SEF-Q400-B-078":887,"SEF-Q400-B-079":887,"SEF-Q400-B-080":891,"SEF-Q400-B-081":896,"SEF-Q400-B-082":633,"SEF-Q400-B-083":635,"SEF-Q400-B-084":637,"SEF-Q400-B-085":639,"SEF-Q400-B-086":897,"SEF-Q400-B-087":898,"SEF-Q400-B-088":894,"SEF-Q400-B-089":700,"SEF-Q400-B-090":839,"SEF-Q400-B-091":845,"SEF-Q400-B-092":845,"SEF-Q400-B-093":846,"SEF-Q400-B-094":844,"SEF-Q400-B-095":903,"SEF-Q400-B-096":353,"SEF-Q400-B-097":719,"SEF-Q400-B-098":718,"SEF-Q400-B-099":843,"SEF-Q400-B-100":895,"SEF-Q400-C-001":155,"SEF-Q400-C-002":155,"SEF-Q400-C-003":155,"SEF-Q400-C-004":62,"SEF-Q400-C-005":74,"SEF-Q400-C-006":74,"SEF-Q400-C-007":65,"SEF-Q400-C-008":68,"SEF-Q400-C-009":68,"SEF-Q400-C-010":157,"SEF-Q400-C-011":195,"SEF-Q400-C-012":186,"SEF-Q400-C-013":187,"SEF-Q400-C-014":114,"SEF-Q400-C-015":120,"SEF-Q400-C-016":113,"SEF-Q400-C-017":113,"SEF-Q400-C-018":112,"SEF-Q400-C-019":118,"SEF-Q400-C-020":9,"SEF-Q400-C-021":11,"SEF-Q400-C-022":11,"SEF-Q400-C-023":122,"SEF-Q400-C-024":13,"SEF-Q400-C-025":12,"SEF-Q400-C-026":162,"SEF-Q400-C-027":73,"SEF-Q400-C-028":71,"SEF-Q400-C-029":190,"SEF-Q400-C-030":137,"SEF-Q400-C-031":137,"SEF-Q400-C-032":137,"SEF-Q400-C-033":145,"SEF-Q400-C-034":40,"SEF-Q400-C-035":42,"SEF-Q400-C-036":139,"SEF-Q400-C-037":139,"SEF-Q400-C-038":40,"SEF-Q400-C-039":138,"SEF-Q400-C-040":173,"SEF-Q400-C-041":178,"SEF-Q400-C-042":176,"SEF-Q400-C-043":174,"SEF-Q400-C-044":174,"SEF-Q400-C-045":175,"SEF-Q400-C-046":177,"SEF-Q400-C-047":196,"SEF-Q400-C-048":222,"SEF-Q400-C-049":222,"SEF-Q400-C-050":210,"SEF-Q400-C-051":202,"SEF-Q400-C-052":233,"SEF-Q400-C-053":402,"SEF-Q400-C-054":402,"SEF-Q400-C-055":417,"SEF-Q400-C-056":404,"SEF-Q400-C-057":408,"SEF-Q400-C-058":410,"SEF-Q400-C-059":424,"SEF-Q400-C-060":410,"SEF-Q400-C-061":764,"SEF-Q400-C-062":759,"SEF-Q400-C-063":760,"SEF-Q400-C-064":762,"SEF-Q400-C-065":761,"SEF-Q400-C-066":750,"SEF-Q400-C-067":829,"SEF-Q400-C-068":642,"SEF-Q400-C-069":829,"SEF-Q400-C-070":881,"SEF-Q400-C-071":865,"SEF-Q400-C-072":872,"SEF-Q400-C-073":640,"SEF-Q400-C-074":556,"SEF-Q400-C-075":555,"SEF-Q400-C-076":551,"SEF-Q400-C-077":554,"SEF-Q400-C-078":830,"SEF-Q400-C-079":835,"SEF-Q400-C-080":145,"SEF-Q400-C-081":154,"SEF-Q400-C-082":57,"SEF-Q400-C-083":153,"SEF-Q400-C-084":185,"SEF-Q400-C-085":184,"SEF-Q400-C-086":197,"SEF-Q400-C-087":223,"SEF-Q400-C-088":223,"SEF-Q400-C-089":223,"SEF-Q400-C-090":223,"SEF-Q400-C-091":239,"SEF-Q400-C-092":249,"SEF-Q400-C-093":249,"SEF-Q400-C-094":428,"SEF-Q400-C-095":429,"SEF-Q400-C-096":431,"SEF-Q400-C-097":203,"SEF-Q400-C-098":203,"SEF-Q400-C-099":414,"SEF-Q400-C-100":415,"SEF-Q400-D-001":436,"SEF-Q400-D-002":514,"SEF-Q400-D-003":498,"SEF-Q400-D-004":796,"SEF-Q400-D-005":796,"SEF-Q400-D-006":504,"SEF-Q400-D-007":505,"SEF-Q400-D-008":517,"SEF-Q400-D-009":441,"SEF-Q400-D-010":659,"SEF-Q400-D-011":770,"SEF-Q400-D-012":660,"SEF-Q400-D-013":773,"SEF-Q400-D-014":772,"SEF-Q400-D-015":507,"SEF-Q400-D-016":508,"SEF-Q400-D-017":445,"SEF-Q400-D-018":448,"SEF-Q400-D-019":441,"SEF-Q400-D-020":496,"SEF-Q400-D-021":856,"SEF-Q400-D-022":855,"SEF-Q400-D-023":837,"SEF-Q400-D-024":856,"SEF-Q400-D-025":856,"SEF-Q400-D-026":590,"SEF-Q400-D-027":589,"SEF-Q400-D-028":585,"SEF-Q400-D-029":585,"SEF-Q400-D-030":610,"SEF-Q400-D-031":860,"SEF-Q400-D-032":857,"SEF-Q400-D-033":586,"SEF-Q400-D-034":604,"SEF-Q400-D-035":599,"SEF-Q400-D-036":866,"SEF-Q400-D-037":749,"SEF-Q400-D-038":869,"SEF-Q400-D-039":644,"SEF-Q400-D-040":742,"SEF-Q400-D-041":85,"SEF-Q400-D-042":88,"SEF-Q400-D-043":88,"SEF-Q400-D-044":86,"SEF-Q400-D-045":80,"SEF-Q400-D-046":80,"SEF-Q400-D-047":96,"SEF-Q400-D-048":77,"SEF-Q400-D-049":79,"SEF-Q400-D-050":94,"SEF-Q400-D-051":325,"SEF-Q400-D-052":325,"SEF-Q400-D-053":324,"SEF-Q400-D-054":331,"SEF-Q400-D-055":327,"SEF-Q400-D-056":331,"SEF-Q400-D-057":704,"SEF-Q400-D-058":705,"SEF-Q400-D-059":701,"SEF-Q400-D-060":332,"SEF-Q400-D-061":160,"SEF-Q400-D-062":159,"SEF-Q400-D-063":67,"SEF-Q400-D-064":59,"SEF-Q400-D-065":64,"SEF-Q400-D-066":64,"SEF-Q400-D-067":134,"SEF-Q400-D-068":129,"SEF-Q400-D-069":219,"SEF-Q400-D-070":219,"SEF-Q400-D-071":398,"SEF-Q400-D-072":397,"SEF-Q400-D-073":392,"SEF-Q400-D-074":317,"SEF-Q400-D-075":317,"SEF-Q400-D-076":312,"SEF-Q400-D-077":308,"SEF-Q400-D-078":307,"SEF-Q400-D-079":321,"SEF-Q400-D-080":321,"SEF-Q400-D-081":320,"SEF-Q400-D-082":318,"SEF-Q400-D-083":695,"SEF-Q400-D-084":693,"SEF-Q400-D-085":623,"SEF-Q400-D-086":627,"SEF-Q400-D-087":620,"SEF-Q400-D-088":627,"SEF-Q400-D-089":626,"SEF-Q400-D-090":620,"SEF-Q400-D-091":620,"SEF-Q400-D-092":620,"SEF-Q400-D-093":295,"SEF-Q400-D-094":877,"SEF-Q400-D-095":628,"SEF-Q400-D-096":629,"SEF-Q400-D-097":740,"SEF-Q400-D-098":741,"SEF-Q400-D-099":578,"SEF-Q400-D-100":579,"SEF-Q685-A-001":641,"SEF-Q685-A-002":641,"SEF-Q685-A-003":641,"SEF-Q685-A-004":641,"SEF-Q685-A-005":632,"SEF-Q685-A-006":632,"SEF-Q685-A-007":632,"SEF-Q685-A-008":632,"SEF-Q685-A-009":886,"SEF-Q685-A-010":886,"SEF-Q685-A-011":886,"SEF-Q685-A-012":883,"SEF-Q685-A-013":883,"SEF-Q685-A-014":748,"SEF-Q685-A-015":748,"SEF-Q685-A-016":748,"SEF-Q685-A-017":748,"SEF-Q685-A-018":746,"SEF-Q685-A-019":748,"SEF-Q685-A-020":744,"SEF-Q685-A-021":748,"SEF-Q685-A-022":748,"SEF-Q685-A-023":748,"SEF-Q685-A-024":748,"SEF-Q685-A-025":748,"SEF-Q685-A-026":744,"SEF-Q685-A-027":748,"SEF-Q685-A-028":748,"SEF-Q685-A-029":648,"SEF-Q685-A-030":648,"SEF-Q685-A-031":648,"SEF-Q685-A-032":648,"SEF-Q685-A-033":643,"SEF-Q685-A-034":648,"SEF-Q685-A-035":648,"SEF-Q685-A-036":543,"SEF-Q685-A-037":542,"SEF-Q685-A-038":434,"SEF-Q685-A-039":434,"SEF-Q685-A-040":434,"SEF-Q685-A-041":434,"SEF-Q685-A-042":434,"SEF-Q685-A-043":434,"SEF-Q685-A-044":434,"SEF-Q685-A-045":434,"SEF-Q685-A-046":434,"SEF-Q685-A-047":434,"SEF-Q685-A-048":434,"SEF-Q685-A-049":434,"SEF-Q685-A-050":434,"SEF-Q685-A-051":434,"SEF-Q685-A-052":434,"SEF-Q685-A-053":533,"SEF-Q685-A-054":531,"SEF-Q685-A-055":533,"SEF-Q685-A-056":533,"SEF-Q685-A-057":548,"SEF-Q685-A-058":548,"SEF-Q685-A-059":548,"SEF-Q685-A-060":548,"SEF-Q685-A-061":250,"SEF-Q685-A-062":250,"SEF-Q685-A-063":250,"SEF-Q685-A-064":250,"SEF-Q685-A-065":269,"SEF-Q685-A-066":269,"SEF-Q685-A-067":269,"SEF-Q685-A-068":269,"SEF-Q685-A-069":269,"SEF-Q685-A-070":278,"SEF-Q685-A-071":278,"SEF-Q685-A-072":277,"SEF-Q685-A-073":278,"SEF-Q685-A-074":306,"SEF-Q685-A-075":306,"SEF-Q685-A-076":306,"SEF-Q685-A-077":306,"SEF-Q685-A-078":278,"SEF-Q685-A-079":278,"SEF-Q685-A-080":278,"SEF-Q685-A-081":799,"SEF-Q685-A-082":799,"SEF-Q685-A-083":799,"SEF-Q685-A-084":799,"SEF-Q685-A-085":456,"SEF-Q685-A-086":789,"SEF-Q685-A-087":789,"SEF-Q685-A-088":789,"SEF-Q685-A-089":789,"SEF-Q685-A-090":456,"SEF-Q685-A-091":791,"SEF-Q685-A-092":791,"SEF-Q685-A-093":791,"SEF-Q685-A-094":456,"SEF-Q685-A-095":789,"SEF-Q685-A-096":789,"SEF-Q685-A-097":789,"SEF-Q685-A-098":480,"SEF-Q685-A-099":778,"SEF-Q685-A-100":777,"SEF-Q685-A-101":778,"SEF-Q685-A-102":777,"SEF-Q685-A-103":486,"SEF-Q685-A-104":666,"SEF-Q685-A-105":666,"SEF-Q685-A-106":666,"SEF-Q685-A-107":486,"SEF-Q685-A-108":787,"SEF-Q685-A-109":787,"SEF-Q685-A-110":787,"SEF-Q685-A-111":486,"SEF-Q685-A-112":813,"SEF-Q685-A-113":811,"SEF-Q685-A-114":812,"SEF-Q685-A-115":516,"SEF-Q685-A-116":769,"SEF-Q685-A-117":769,"SEF-Q685-A-118":769,"SEF-Q685-A-119":516,"SEF-Q685-A-120":670,"SEF-Q685-A-121":670,"SEF-Q685-A-122":670,"SEF-Q685-A-123":516,"SEF-Q685-A-124":657,"SEF-Q685-A-125":657,"SEF-Q685-A-126":657,"SEF-Q685-A-127":490,"SEF-Q685-A-128":484,"SEF-Q685-A-129":484,"SEF-Q685-A-130":490,"SEF-Q685-A-131":288,"SEF-Q685-A-132":286,"SEF-Q685-A-133":288,"SEF-Q685-A-134":288,"SEF-Q685-A-135":286,"SEF-Q685-A-136":287,"SEF-Q685-A-137":288,"SEF-Q685-A-138":288,"SEF-Q685-A-139":288,"SEF-Q685-A-140":680,"SEF-Q685-A-141":683,"SEF-Q685-A-142":683,"SEF-Q685-A-143":683,"SEF-Q685-A-144":683,"SEF-Q685-A-145":683,"SEF-Q685-A-146":683,"SEF-Q685-A-147":683,"SEF-Q685-A-148":683,"SEF-Q685-A-149":683,"SEF-Q685-A-150":683,"SEF-Q685-A-151":678,"SEF-Q685-A-152":673,"SEF-Q685-A-153":673,"SEF-Q685-A-154":673,"SEF-Q685-A-155":673,"SEF-Q685-A-156":673,"SEF-Q685-A-157":673,"SEF-Q685-A-158":673,"SEF-Q685-A-159":279,"SEF-Q685-A-160":279,"SEF-Q685-A-161":279,"SEF-Q685-A-162":279,"SEF-Q685-A-163":280,"SEF-Q685-A-164":280,"SEF-Q685-A-165":280,"SEF-Q685-A-166":280,"SEF-Q685-A-167":284,"SEF-Q685-A-168":284,"SEF-Q685-A-169":284,"SEF-Q685-A-170":284,"SEF-Q685-B-001":700,"SEF-Q685-B-002":700,"SEF-Q685-B-003":700,"SEF-Q685-B-004":698,"SEF-Q685-B-005":700,"SEF-Q685-B-006":700,"SEF-Q685-B-007":839,"SEF-Q685-B-008":839,"SEF-Q685-B-009":401,"SEF-Q685-B-010":391,"SEF-Q685-B-011":391,"SEF-Q685-B-012":367,"SEF-Q685-B-013":367,"SEF-Q685-B-014":391,"SEF-Q685-B-015":401,"SEF-Q685-B-016":583,"SEF-Q685-B-017":563,"SEF-Q685-B-018":562,"SEF-Q685-B-019":583,"SEF-Q685-B-020":563,"SEF-Q685-B-021":560,"SEF-Q685-B-022":373,"SEF-Q685-B-023":373,"SEF-Q685-B-024":369,"SEF-Q685-B-025":567,"SEF-Q685-B-026":567,"SEF-Q685-B-027":565,"SEF-Q685-B-028":572,"SEF-Q685-B-029":736,"SEF-Q685-B-030":731,"SEF-Q685-B-031":735,"SEF-Q685-B-032":372,"SEF-Q685-B-033":725,"SEF-Q685-B-034":374,"SEF-Q685-B-035":356,"SEF-Q685-B-036":725,"SEF-Q685-B-037":354,"SEF-Q685-B-038":564,"SEF-Q685-B-039":564,"SEF-Q685-B-040":557,"SEF-Q685-B-041":388,"SEF-Q685-B-042":390,"SEF-Q685-B-043":380,"SEF-Q685-B-044":722,"SEF-Q685-B-045":559,"SEF-Q685-B-046":380,"SEF-Q685-B-047":726,"SEF-Q685-B-048":575,"SEF-Q685-B-049":844,"SEF-Q685-B-050":569,"SEF-Q685-B-051":382,"SEF-Q685-B-052":379,"SEF-Q685-B-053":381,"SEF-Q685-B-054":570,"SEF-Q685-B-055":570,"SEF-Q685-B-056":727,"SEF-Q685-B-057":726,"SEF-Q685-B-058":728,"SEF-Q685-B-059":723,"SEF-Q685-B-060":353,"SEF-Q685-B-061":393,"SEF-Q685-B-062":393,"SEF-Q685-B-063":393,"SEF-Q685-B-064":719,"SEF-Q685-B-065":739,"SEF-Q685-B-066":739,"SEF-Q685-B-067":739,"SEF-Q685-B-068":363,"SEF-Q685-B-069":577,"SEF-Q685-B-070":461,"SEF-Q685-B-071":462,"SEF-Q685-B-072":456,"SEF-Q685-B-073":481,"SEF-Q685-B-074":472,"SEF-Q685-B-075":783,"SEF-Q685-B-076":779,"SEF-Q685-B-077":782,"SEF-Q685-B-078":785,"SEF-Q685-B-079":784,"SEF-Q685-B-080":895,"SEF-Q685-B-081":888,"SEF-Q685-B-082":887,"SEF-Q685-B-083":637,"SEF-Q685-B-084":838,"SEF-Q685-B-085":839,"SEF-Q685-B-086":839,"SEF-Q685-B-087":368,"SEF-Q685-B-088":391,"SEF-Q685-B-089":848,"SEF-Q685-B-090":845,"SEF-Q685-B-091":845,"SEF-Q685-B-092":845,"SEF-Q685-B-093":845,"SEF-Q685-B-094":845,"SEF-Q685-B-095":845,"SEF-Q685-B-096":846,"SEF-Q685-B-097":846,"SEF-Q685-B-098":847,"SEF-Q685-B-099":847,"SEF-Q685-B-100":844,"SEF-Q685-B-101":844,"SEF-Q685-B-102":840,"SEF-Q685-B-103":840,"SEF-Q685-B-104":841,"SEF-Q685-B-105":569,"SEF-Q685-B-106":841,"SEF-Q685-B-107":568,"SEF-Q685-B-108":574,"SEF-Q685-B-109":568,"SEF-Q685-B-110":573,"SEF-Q685-B-111":571,"SEF-Q685-B-112":558,"SEF-Q685-B-113":558,"SEF-Q685-B-114":560,"SEF-Q685-B-115":393,"SEF-Q685-B-116":393,"SEF-Q685-B-117":718,"SEF-Q685-B-118":718,"SEF-Q685-B-119":719,"SEF-Q685-B-120":719,"SEF-Q685-B-121":739,"SEF-Q685-B-122":396,"SEF-Q685-B-123":363,"SEF-Q685-B-124":843,"SEF-Q685-B-125":843,"SEF-Q685-B-126":577,"SEF-Q685-B-127":577,"SEF-Q685-B-128":851,"SEF-Q685-B-129":851,"SEF-Q685-B-130":851,"SEF-Q685-B-131":462,"SEF-Q685-B-132":460,"SEF-Q685-B-133":472,"SEF-Q685-B-134":458,"SEF-Q685-B-135":456,"SEF-Q685-B-136":481,"SEF-Q685-B-137":783,"SEF-Q685-B-138":779,"SEF-Q685-B-139":786,"SEF-Q685-B-140":784,"SEF-Q685-B-141":785,"SEF-Q685-B-142":469,"SEF-Q685-B-143":464,"SEF-Q685-B-144":463,"SEF-Q685-B-145":473,"SEF-Q685-B-146":895,"SEF-Q685-B-147":895,"SEF-Q685-B-148":890,"SEF-Q685-B-149":890,"SEF-Q685-B-150":887,"SEF-Q685-B-151":887,"SEF-Q685-B-152":891,"SEF-Q685-B-153":891,"SEF-Q685-B-154":633,"SEF-Q685-B-155":635,"SEF-Q685-B-156":635,"SEF-Q685-B-157":637,"SEF-Q685-B-158":637,"SEF-Q685-B-159":897,"SEF-Q685-B-160":892,"SEF-Q685-B-161":353,"SEF-Q685-B-162":842,"SEF-Q685-B-163":362,"SEF-Q685-B-164":395,"SEF-Q685-B-165":895,"SEF-Q685-B-166":895,"SEF-Q685-B-167":891,"SEF-Q685-B-168":635,"SEF-Q685-B-169":633,"SEF-Q685-B-170":897,"SEF-Q685-C-001":155,"SEF-Q685-C-002":65,"SEF-Q685-C-003":169,"SEF-Q685-C-004":168,"SEF-Q685-C-005":63,"SEF-Q685-C-006":195,"SEF-Q685-C-007":186,"SEF-Q685-C-008":188,"SEF-Q685-C-009":189,"SEF-Q685-C-010":189,"SEF-Q685-C-011":190,"SEF-Q685-C-012":190,"SEF-Q685-C-013":5,"SEF-Q685-C-014":120,"SEF-Q685-C-015":3,"SEF-Q685-C-016":126,"SEF-Q685-C-017":118,"SEF-Q685-C-018":9,"SEF-Q685-C-019":9,"SEF-Q685-C-020":11,"SEF-Q685-C-021":11,"SEF-Q685-C-022":10,"SEF-Q685-C-023":123,"SEF-Q685-C-024":123,"SEF-Q685-C-025":121,"SEF-Q685-C-026":13,"SEF-Q685-C-027":12,"SEF-Q685-C-028":162,"SEF-Q685-C-029":73,"SEF-Q685-C-030":137,"SEF-Q685-C-031":137,"SEF-Q685-C-032":40,"SEF-Q685-C-033":42,"SEF-Q685-C-034":42,"SEF-Q685-C-035":42,"SEF-Q685-C-036":139,"SEF-Q685-C-037":139,"SEF-Q685-C-038":39,"SEF-Q685-C-039":43,"SEF-Q685-C-040":36,"SEF-Q685-C-041":173,"SEF-Q685-C-042":173,"SEF-Q685-C-043":178,"SEF-Q685-C-044":176,"SEF-Q685-C-045":174,"SEF-Q685-C-046":174,"SEF-Q685-C-047":174,"SEF-Q685-C-048":175,"SEF-Q685-C-049":175,"SEF-Q685-C-050":177,"SEF-Q685-C-051":177,"SEF-Q685-C-052":222,"SEF-Q685-C-053":222,"SEF-Q685-C-054":210,"SEF-Q685-C-055":202,"SEF-Q685-C-056":233,"SEF-Q685-C-057":402,"SEF-Q685-C-058":402,"SEF-Q685-C-059":403,"SEF-Q685-C-060":417,"SEF-Q685-C-061":404,"SEF-Q685-C-062":410,"SEF-Q685-C-063":410,"SEF-Q685-C-064":424,"SEF-Q685-C-065":424,"SEF-Q685-C-066":410,"SEF-Q685-C-067":410,"SEF-Q685-C-068":764,"SEF-Q685-C-069":762,"SEF-Q685-C-070":764,"SEF-Q685-C-071":810,"SEF-Q685-C-072":759,"SEF-Q685-C-073":187,"SEF-Q685-C-074":187,"SEF-Q685-C-075":187,"SEF-Q685-C-076":195,"SEF-Q685-C-077":190,"SEF-Q685-C-078":115,"SEF-Q685-C-079":137,"SEF-Q685-C-080":137,"SEF-Q685-C-081":138,"SEF-Q685-C-082":178,"SEF-Q685-C-083":176,"SEF-Q685-C-084":174,"SEF-Q685-C-085":174,"SEF-Q685-C-086":174,"SEF-Q685-C-087":192,"SEF-Q685-C-088":196,"SEF-Q685-C-089":222,"SEF-Q685-C-090":402,"SEF-Q685-C-091":410,"SEF-Q685-C-092":410,"SEF-Q685-C-093":761,"SEF-Q685-C-094":765,"SEF-Q685-C-095":829,"SEF-Q685-C-096":829,"SEF-Q685-C-097":881,"SEF-Q685-C-098":881,"SEF-Q685-C-099":865,"SEF-Q685-C-100":640,"SEF-Q685-C-101":640,"SEF-Q685-C-102":556,"SEF-Q685-C-103":555,"SEF-Q685-C-104":555,"SEF-Q685-C-105":551,"SEF-Q685-C-106":551,"SEF-Q685-C-107":553,"SEF-Q685-C-108":830,"SEF-Q685-C-109":831,"SEF-Q685-C-110":835,"SEF-Q685-C-111":145,"SEF-Q685-C-112":145,"SEF-Q685-C-113":50,"SEF-Q685-C-114":56,"SEF-Q685-C-115":56,"SEF-Q685-C-116":154,"SEF-Q685-C-117":57,"SEF-Q685-C-118":153,"SEF-Q685-C-119":57,"SEF-Q685-C-120":146,"SEF-Q685-C-121":51,"SEF-Q685-C-122":185,"SEF-Q685-C-123":185,"SEF-Q685-C-124":184,"SEF-Q685-C-125":184,"SEF-Q685-C-126":183,"SEF-Q685-C-127":182,"SEF-Q685-C-128":180,"SEF-Q685-C-129":181,"SEF-Q685-C-130":181,"SEF-Q685-C-131":185,"SEF-Q685-C-132":197,"SEF-Q685-C-133":197,"SEF-Q685-C-134":223,"SEF-Q685-C-135":223,"SEF-Q685-C-136":223,"SEF-Q685-C-137":223,"SEF-Q685-C-138":223,"SEF-Q685-C-139":212,"SEF-Q685-C-140":223,"SEF-Q685-C-141":212,"SEF-Q685-C-142":197,"SEF-Q685-C-143":239,"SEF-Q685-C-144":249,"SEF-Q685-C-145":249,"SEF-Q685-C-146":249,"SEF-Q685-C-147":428,"SEF-Q685-C-148":428,"SEF-Q685-C-149":429,"SEF-Q685-C-150":429,"SEF-Q685-C-151":203,"SEF-Q685-C-152":203,"SEF-Q685-C-153":203,"SEF-Q685-C-154":203,"SEF-Q685-C-155":415,"SEF-Q685-C-156":412,"SEF-Q685-C-157":41,"SEF-Q685-C-158":41,"SEF-Q685-C-159":142,"SEF-Q685-C-160":137,"SEF-Q685-C-161":750,"SEF-Q685-C-162":809,"SEF-Q685-C-163":829,"SEF-Q685-C-164":642,"SEF-Q685-C-165":642,"SEF-Q685-C-166":239,"SEF-Q685-C-167":239,"SEF-Q685-C-168":433,"SEF-Q685-C-169":428,"SEF-Q685-C-170":414,"SEF-Q685-D-001":436,"SEF-Q685-D-002":500,"SEF-Q685-D-003":505,"SEF-Q685-D-004":796,"SEF-Q685-D-005":796,"SEF-Q685-D-006":517,"SEF-Q685-D-007":441,"SEF-Q685-D-008":659,"SEF-Q685-D-009":660,"SEF-Q685-D-010":773,"SEF-Q685-D-011":507,"SEF-Q685-D-012":507,"SEF-Q685-D-013":445,"SEF-Q685-D-014":261,"SEF-Q685-D-015":496,"SEF-Q685-D-016":496,"SEF-Q685-D-017":493,"SEF-Q685-D-018":590,"SEF-Q685-D-019":589,"SEF-Q685-D-020":585,"SEF-Q685-D-021":585,"SEF-Q685-D-022":610,"SEF-Q685-D-023":609,"SEF-Q685-D-024":587,"SEF-Q685-D-025":587,"SEF-Q685-D-026":607,"SEF-Q685-D-027":607,"SEF-Q685-D-028":608,"SEF-Q685-D-029":860,"SEF-Q685-D-030":599,"SEF-Q685-D-031":604,"SEF-Q685-D-032":866,"SEF-Q685-D-033":749,"SEF-Q685-D-034":869,"SEF-Q685-D-035":612,"SEF-Q685-D-036":742,"SEF-Q685-D-037":97,"SEF-Q685-D-038":95,"SEF-Q685-D-039":97,"SEF-Q685-D-040":85,"SEF-Q685-D-041":85,"SEF-Q685-D-042":88,"SEF-Q685-D-043":88,"SEF-Q685-D-044":88,"SEF-Q685-D-045":80,"SEF-Q685-D-046":80,"SEF-Q685-D-047":77,"SEF-Q685-D-048":77,"SEF-Q685-D-049":79,"SEF-Q685-D-050":79,"SEF-Q685-D-051":76,"SEF-Q685-D-052":76,"SEF-Q685-D-053":94,"SEF-Q685-D-054":94,"SEF-Q685-D-055":94,"SEF-Q685-D-056":77,"SEF-Q685-D-057":348,"SEF-Q685-D-058":350,"SEF-Q685-D-059":341,"SEF-Q685-D-060":338,"SEF-Q685-D-061":325,"SEF-Q685-D-062":340,"SEF-Q685-D-063":331,"SEF-Q685-D-064":331,"SEF-Q685-D-065":331,"SEF-Q685-D-066":344,"SEF-Q685-D-067":324,"SEF-Q685-D-068":327,"SEF-Q685-D-069":701,"SEF-Q685-D-070":704,"SEF-Q685-D-071":705,"SEF-Q685-D-072":708,"SEF-Q685-D-073":332,"SEF-Q685-D-074":326,"SEF-Q685-D-075":335,"SEF-Q685-D-076":336,"SEF-Q685-D-077":160,"SEF-Q685-D-078":159,"SEF-Q685-D-079":64,"SEF-Q685-D-080":64,"SEF-Q685-D-081":69,"SEF-Q685-D-082":69,"SEF-Q685-D-083":67,"SEF-Q685-D-084":67,"SEF-Q685-D-085":59,"SEF-Q685-D-086":59,"SEF-Q685-D-087":132,"SEF-Q685-D-088":129,"SEF-Q685-D-089":22,"SEF-Q685-D-090":21,"SEF-Q685-D-091":20,"SEF-Q685-D-092":150,"SEF-Q685-D-093":52,"SEF-Q685-D-094":219,"SEF-Q685-D-095":219,"SEF-Q685-D-096":204,"SEF-Q685-D-097":420,"SEF-Q685-D-098":623,"SEF-Q685-D-099":627,"SEF-Q685-D-100":624,"SEF-Q685-D-101":627,"SEF-Q685-D-102":619,"SEF-Q685-D-103":620,"SEF-Q685-D-104":627,"SEF-Q685-D-105":618,"SEF-Q685-D-106":315,"SEF-Q685-D-107":317,"SEF-Q685-D-108":317,"SEF-Q685-D-109":317,"SEF-Q685-D-110":312,"SEF-Q685-D-111":312,"SEF-Q685-D-112":308,"SEF-Q685-D-113":308,"SEF-Q685-D-114":312,"SEF-Q685-D-115":312,"SEF-Q685-D-116":308,"SEF-Q685-D-117":308,"SEF-Q685-D-118":321,"SEF-Q685-D-119":321,"SEF-Q685-D-120":320,"SEF-Q685-D-121":318,"SEF-Q685-D-122":454,"SEF-Q685-D-123":592,"SEF-Q685-D-124":295,"SEF-Q685-D-125":877,"SEF-Q685-D-126":878,"SEF-Q685-D-127":876,"SEF-Q685-D-128":875,"SEF-Q685-D-129":628,"SEF-Q685-D-130":629,"SEF-Q685-D-131":630,"SEF-Q685-D-132":631,"SEF-Q685-D-133":621,"SEF-Q685-D-134":397,"SEF-Q685-D-135":576,"SEF-Q685-D-136":740,"SEF-Q685-D-137":741,"SEF-Q685-D-138":853,"SEF-Q685-D-139":627,"SEF-Q685-D-140":578,"SEF-Q685-D-141":514,"SEF-Q685-D-142":498,"SEF-Q685-D-143":500,"SEF-Q685-D-144":501,"SEF-Q685-D-145":797,"SEF-Q685-D-146":798,"SEF-Q685-D-147":794,"SEF-Q685-D-148":795,"SEF-Q685-D-149":771,"SEF-Q685-D-150":662,"SEF-Q685-D-151":770,"SEF-Q685-D-152":448,"SEF-Q685-D-153":446,"SEF-Q685-D-154":496,"SEF-Q685-D-155":493,"SEF-Q685-D-156":854,"SEF-Q685-D-157":855,"SEF-Q685-D-158":837,"SEF-Q685-D-159":856,"SEF-Q685-D-160":856,"SEF-Q685-D-161":860,"SEF-Q685-D-162":857,"SEF-Q685-D-163":859,"SEF-Q685-D-164":861,"SEF-Q685-D-165":863,"SEF-Q685-D-166":596,"SEF-Q685-D-167":601,"SEF-Q685-D-168":602,"SEF-Q685-D-169":595,"SEF-Q685-D-170":871,"SEF-Q685-D-171":644,"SEF-Q685-D-172":742,"SEF-Q685-D-173":747,"SEF-Q685-D-174":612,"SEF-Q685-D-175":866,"SEF-EDITORIAL-S1-V5-04":700,"SEF-EDITORIAL-S1-V5-07":884,"SEF-EDITORIAL-S1-V5-09":743,"SEF-EDITORIAL-S2-V2-04":548,"SEF-EDITORIAL-S2-V2-08":543,"SEF-EDITORIAL-S1-V15-20H":837,"SEF-EDITORIAL-S4-V16-MIN":721,"SEF-EDITORIAL-S4-V16-MAX":720};
  // V37 candidate: explicit preference is distinct from observed mastery.
  // Recompute from the existing journal: no new save fields and no fabricated evidence.
  function difficultyPace(state){
    const votes=new Map();
    for(const f of state.difficultyFeedback||[])if(f.session<=state.completed&&['increase','same','decrease'].includes(f.choice))votes.set(f.session,f.choice);
    let requested=0;
    for(const [,v] of [...votes].sort((a,b)=>a[0]-b[0]))requested=clamp(requested+(v==='increase'?1:v==='decrease'?-1:0),-4,4);
    const last=(state.journal||[]).filter(e=>e.mode==='parcours'&&e.session===state.completed).at(-1);
    const independent=last?.answers?.length===10?last.answers.filter(a=>!weakAnswer(a)).length:0;
    const effective=requested>0?(independent===10?requested:independent>=8?Math.min(1,requested):0):requested;
    return {requested,effective,independent,lookahead:effective>0?Math.min(3,effective):0};
  }
  // V47: explicit curriculum coverage. The exact ID groups are authoritative;
  // matching concept/auction/answer is reported separately, never mistaken for
  // a complete proof of an equivalent teaching decision.
  // V47 calendar correction: distinguish conditional advanced groups from
  // the core of their original course. Preserve every ID and the original
  // schedule for historical comparisons. Destinations are ordinary courses.
  // C47 cue-bids are explicitly scheduled in the competitive synthesis C63.
  const V47_REPORTS=[
    [17,2,18],[20,1,21],[21,4,22],[22,1,23],
    [33,1,36],[38,3,39],
    [47,1,63],[47,2,63],[47,3,63],[47,4,63]
  ];
  const V47_SCHEDULE=PROGRAMME65.map(p=>({...p,g:p.g.map(g=>[g[0],g[1].slice(),g[2]])}));
  for(const [from,index,to] of V47_REPORTS){
    const g=V47_SCHEDULE[from-1].g[index];
    g[2]='report_S'+to;
    const dest=V47_SCHEDULE[to-1].g;
    // Do not duplicate an existing contrast slot if the destination
    // already contains some of its exact cards.
    const overlap=dest.find(h=>['objectif','transition','réinvestissement','transfert'].includes(h[0])&&h[1].length&&h[1].every(id=>g[1].includes(id)));
    if(overlap)overlap[1]=[...new Set([...overlap[1],...g[1]])];
    else dest.push(['objectif',g[1].slice(),'apres_exposition']);
  }
  function v47CalendarEnabled(options){
    return options?.coherenceFullOrder===true&&options.v40Relevance!==false&&options.v47Coverage!==false&&options.v47Calendar!==false;
  }
  // V50 candidate curriculum: correct teaching roles, not native concept keys
  // or prerequisite evidence. All old card IDs remain in the programme.
  const V50_SCHEDULE=V47_SCHEDULE.map(p=>({...p,g:p.g.map(g=>[g[0],g[1].slice(),g[2]])}));
  const searchMajor=['SEF-042-2','SEF-Q400-A-064','SEF-Q685-A-114','SEF-Q685-A-116','SEF-Q685-A-117'];
  const economic=V50_SCHEDULE[10].g[0];
  economic[1]=economic[1].filter(id=>!searchMajor.includes(id));
  V50_SCHEDULE[10].g.push(['transition',searchMajor,'initial']);
  V50_SCHEDULE[13].g[0][1].push('SEF-Q26-M2-006');
  // A 2/1 auto-forcing rebid is not interchangeable with the initial
  // reverse at the two level. Keep the advanced contrast conditional.
  V50_SCHEDULE[19].g.push(['objectif',['SEF-V424-003'],'apres_exposition']);
  V50_SCHEDULE[48].g[0][0]='rappel';
  function v50TeachingRole(q,course){
    if(course===11&&searchMajor.includes(q.id))return 'recherche_majeure_sans_5_4';
    if(course===14&&q.id==='SEF-Q26-M2-006')return 'texas_mineur_fort';
    if(course===20&&q.id==='SEF-V424-003')return 'bicolore_cher_apres_2_sur_1';
    if(course===49&&q.id==='V2-M5-038')return 'rappel_michaels';
    return null;
  }
  const v47Program=options=>v47CalendarEnabled(options)?(options.v50Curriculum===true?V50_SCHEDULE:V47_SCHEDULE):PROGRAMME65;
  // Do not introduce the opposed-SA convention before C27, including via
  // legacy V27 lookahead. Existing attempted cards remain available for
  // remediation; an in-progress course is never reconstructed.
  function v47CalendarAllowed(q,state,options){
    if(!v47CalendarEnabled(options)||state.completed>=26)return true;
    const c=metadata(q)?.concept;
    if(!['sa1.stayman.contre','sa1.texas.contre'].includes(c))return true;
    return Object.hasOwn(state.entries||{},q.id);
  }
  function v47Groups(s,options={}){
    return (v47Program(options)[s]?.g||[]).map((g,i)=>({index:i,role:g[0],ids:g[1],timing:g[2]}))
      .filter(g=>['objectif','transition','réinvestissement','transfert'].includes(g.role)&&!/^report_S/.test(g.timing));
  }
  function v47Decision(q){
    return JSON.stringify([metadata(q)?.concept,metadata(q)?.stage,bid(q),
      (q.auction||[]).map(a=>a.replace(/\s*\([^)]*\)/g,'').trim())]);
  }
  // A missed initial/transition group may become admissible later.
  // Derive the debt from actual past ordinary attempts, not the current
  // answers or a claimed mastery status. No persistent debt schema.
  function v47DeferredGroups(state,exercises,options={}){
    const s=state.completed,byId=new Map(exercises.map(q=>[q.id,q]));
    if(s<4||s>=63)return [];
    const journal=(state.journal||[]).filter(ev=>ev.mode==='parcours'&&ev.session<=s);
    const complete=new Set(journal.filter(ev=>ev.answers?.length===10).map(ev=>ev.session));
    const attempted=new Set(journal.flatMap(ev=>ev.answers.filter(a=>a.result!=='skipped').map(a=>a.id)));
    const keys=new Set([...attempted].map(id=>byId.get(id)).filter(Boolean).map(v47Decision));
    const debts=[];
    for(let i=Math.max(3,s-8);i<s;i++){
      if(!complete.has(i+1))continue; // do not reconstruct missing history
      for(const g of v47Groups(i,options)){
        if(!['objectif','transition'].includes(g.role)||g.timing==='apres_trois_cas')continue;
        const qs=g.ids.map(id=>byId.get(id)).filter(Boolean);
        if(!qs.length||qs.some(q=>attempted.has(q.id)||keys.has(v47Decision(q))))continue;
        debts.push({...g,origin:i+1});
      }
    }
    return debts;
  }
  // Preparation addresses actual native blockers of imminent advanced
  // groups. Never advance an untaught concept or widen a native gate.
  function v47PreparationTargets(state,exercises,deck,options={},ev=null,eligible=null){
    const s=state.completed;if(s<15||s>=62)return [];
    const e=ev||evidence(state,exercises),byId=new Map(exercises.map(q=>[q.id,q]));
    const pool=eligible||eligiblePool(exercises,state,e,options);
    const scheduled=new Set(v47Program(options).slice(0,s+1).flatMap(p=>p.g.filter(g=>!/^report_S/.test(g[2])).flatMap(g=>g[1])));
    const selected=deck.map(q=>typeof q==='string'?byId.get(q):q).filter(Boolean);
    const selectedConcepts=new Set(selected.map(q=>metadata(q).concept));
    const selectedIds=new Set(selected.map(q=>q.id)),selectedFamilies=new Set(selected.map(family));
    const results=[];
    for(let i=s+1;i<Math.min(65,s+4);i++)for(const g of v47Groups(i,options)){
      if(!['objectif','transition'].includes(g.role))continue;
      const targets=g.ids.map(id=>byId.get(id)).filter(Boolean);
      if(!targets.length||targets.some(q=>evaluate(q,state,e,options).eligible))continue;
      for(const target of targets){
        const m=metadata(target),reasons=evaluate(target,state,e,options).reasons;
        // Calendar-only blocks do not justify adding a preparatory exercise.
        const exposures=reasons.filter(r=>r.startsWith('exposure:')).map(r=>r.split(':')[1]);
        const lower=(e.byConcept.get(m.concept)||[]).filter(q=>q.difficulty<target.difficulty);
        const proofKeys=lower.length?[m.concept]:m.requires.map(r=>r.concept);
        const proof=proofKeys.flatMap(c=>(e.proofs.get(c)||[]).filter(r=>r.difficulty<target.difficulty));
        const proofFamilies=new Set(proof.map(r=>r.family));
        const proofSessions=new Set(proof.map(r=>r.session));
        const needsProof=reasons.includes('difficulty-independent')||reasons.includes('difficulty-foundation');
        const keys=new Set([...exposures,...(needsProof?proofKeys:[])]);
        for(const c of keys){
          if(!e.seen.has(c)||selectedConcepts.has(c)||e.weakConcept[c]||e.localFragility.has(c))continue;
          // Exposure needs a new ID. Independent practice needs a different
          // session and preferably a new family, rather than a second
          // question in a course that already exercises the concept.
          const cards=pool.filter(q=>{
            if(metadata(q).concept!==c||q.difficulty>3||!scheduled.has(q.id)||selectedIds.has(q.id)||selectedFamilies.has(family(q)))return false;
            if(!evaluate(q,state,e).eligible)return false;
            if(exposures.includes(c)&&!e.seen.get(c).has(q.id))return true;
            if(!needsProof||!proofKeys.includes(c)||q.difficulty>=target.difficulty)return false;
            if(!proofFamilies.has(family(q)))return true;
            const available=new Set(pool.filter(x=>metadata(x).concept===c&&x.difficulty<target.difficulty&&scheduled.has(x.id)).map(family));
            return proofSessions.size<(target.difficulty===5?3:2)&&available.size<=proofFamilies.size;
          });
          if(cards.length)results.push({course:i+1,index:g.index,concept:c,targetId:target.id,reasons,ids:cards.map(q=>q.id)});
        }
      }
    }
    const unique=new Map();
    for(const r of results){const k=r.concept;if(!unique.has(k))unique.set(k,r);else{const old=unique.get(k);if(old.course===r.course&&old.index===r.index)old.ids=[...new Set([...old.ids,...r.ids])];}}
    return [...unique.values()];
  }
  function v47CoverageReceipt(state,exercises,deck,options={}){
    const s=state.completed,e=evidence(state,exercises),byId=new Map(exercises.map(q=>[q.id,q]));
    const nativePool=new Set(eligiblePool(exercises,state,e,options).map(q=>q.id));
    const calendarPool=new Set(exercises.filter(q=>nativePool.has(q.id)&&v47CalendarAllowed(q,state,options)).map(q=>q.id));
    const selected=new Set(deck.map(q=>typeof q==='string'?q:q.id));
    const keys=new Set([...selected].map(id=>byId.get(id)).filter(Boolean).map(v47Decision));
    return v47Groups(s,options).map(g=>{
      const cards=g.ids.map(id=>byId.get(id)).filter(Boolean);
      const exact=cards.filter(q=>selected.has(q.id)).map(q=>q.id);
      const equivalent=cards.filter(q=>keys.has(v47Decision(q))).map(q=>q.id);
      const eligible=cards.filter(q=>nativePool.has(q.id)).map(q=>q.id);
      const blocked=cards.filter(q=>!nativePool.has(q.id)).map(q=>({id:q.id,reasons:evaluate(q,state,e,options).reasons.length?
        evaluate(q,state,e,options).reasons:['native-pool-exclusion']}));
      return {...g,exact,equivalent,eligible,calendarEligible:eligible.filter(id=>calendarPool.has(id)),calendarBlocked:eligible.filter(id=>!calendarPool.has(id)),blocked,missingIds:g.ids.filter(id=>!byId.has(id))};
    });
  }
  // Calendar changes are tentative at identical history. Preserve explicit
  // remediation and every already represented group common to both curricula.
  // If a safe historical deck exists, reject a regressing calendar proposal.
  // V48: repeated correct answers are evidence for a particular decision,
  // not for an entire concept. Separate obvious opening passes from threshold
  // cases; do not merge convention meanings or different suit sequences.
  function v48RecallKey(q){
    const c=metadata(q)?.concept,base=v47Decision(q);
    if(c==='ouv.passe')return base+'|'+(q.h<=5?'franc':q.h<=8?'faible':q.h<=10?'limite':'frontiere');
    if(c==='ouv.mineure'||c==='ouv.majeure'){
      const sh=q.shape||[];
      return base+'|'+JSON.stringify([q.h<=13?'minimum':q.h<=17?'moyen':'fort',sh[0]>=5,sh[1]>=5,Math.sign((sh[2]||0)-(sh[3]||0)),Math.min(...sh)<=1]);
    }
    if(c==='sa1.seuil')return base+'|'+JSON.stringify([q.h,Math.max(...(q.shape||[]))>=5]);
    return base;
  }
  function v48RecallEvidence(state,exercises){
    const byId=new Map(exercises.map(q=>[q.id,q])),map=new Map(),s=state.completed;
    for(const ev of state.journal||[]){
      if(ev.mode!=='parcours'||ev.session>s)continue;
      for(const a of ev.answers||[]){
        const q=byId.get(a.id);if(!q)continue;
        const k=v48RecallKey(q);
        if(!map.has(k))map.set(k,[]);
        map.get(k).push({id:q.id,session:ev.session,family:family(q),weak:weakAnswer(a)});
      }
    }
    return map;
  }
  function v48RecallStatus(q,state,history){
    const rows=history.get(v48RecallKey(q))||[];
    const clean=rows.slice(rows.findLastIndex(r=>r.weak)+1);
    const sessions=new Set(clean.map(r=>r.session)),families=new Set(clean.map(r=>r.family));
    const age=clean.length?state.completed-clean.at(-1).session+1:999;
    return {successes:clean.length,sessions:sessions.size,families:families.size,age,lastSession:clean.at(-1)?.session??-1,
      stable:clean.length>=3&&sessions.size>=2&&families.size>=2&&age<=4};
  }
  function v48Improve(chosen,exercises,state,options){
    const s=state.completed;
    if(options.v48Relevance===false||!v47CalendarEnabled(options)||s<3||s>=63||chosen.length!==10)return chosen;
    const e=evidence(state,exercises),pace=difficultyPace(state);
    const errorRate=e.recent.length?e.recent.filter(x=>weakAnswer(x.a)).length/e.recent.length:1;
    if(errorRate>=.5||pace.effective<0)return chosen;
    const byId=new Map(exercises.map(q=>[q.id,q])),history=v48RecallEvidence(state,exercises);
    const current=v47Groups(s,options),original=v47Groups(s,{...options,v47Calendar:false});
    const debts=v47DeferredGroups(state,exercises,options);
    const allGroups=[...current,...original,...debts].map(g=>({ids:new Set(g.ids),keys:new Set(g.ids.map(id=>byId.get(id)).filter(Boolean).map(v47Decision))}));
    const currentIds=new Set(current.flatMap(g=>g.ids)),currentKeys=new Set([...currentIds].map(id=>byId.get(id)).filter(Boolean).map(v47Decision));
    const scheduled=new Set(v47Program(options).slice(0,s+1).flatMap(p=>p.g.filter(g=>!/^report_S/.test(g[2])).flatMap(g=>g[1])));
    const safeReasons=new Set(['nouveau_qcm','rappel_nouvelle_situation','rappel_question','complement_catalogue','equilibre_ouvertures','pertinence_v40']);
    const native=eligiblePool(exercises,state,e,options).filter(q=>scheduled.has(q.id)&&v47CalendarAllowed(q,state,options)&&evaluate(q,state,e).eligible&&q.difficulty<=3);
    const status=q=>v48RecallStatus(q,state,history);
    const weakConcept=q=>e.weakConcept[metadata(q).concept]||e.localFragility.has(metadata(q).concept);
    const protectedEntry=q=>state.entries?.[q.id]&&weakAnswer(state.entries[q.id]);
    // Consolidation/review responses are not autonomous mastery evidence.
    // Recent unresolved failures on the same decision nevertheless prevent
    // suppressing its elementary retrieval.
    const recentFailure=new Map();
    for(const q of exercises){
      const r=state.entries?.[q.id];
      if(r&&weakAnswer(r)&&r.lastSession>=s-5){
        const k=v48RecallKey(q);recentFailure.set(k,Math.max(recentFailure.get(k)??-1,r.lastSession));
      }
    }
    const unresolved=q=>(recentFailure.get(v48RecallKey(q))??-1)>=status(q).lastSession-1;
    const covered=(arr,g,exact)=>arr.some(v=>g.ids.has(v.id)||!exact&&g.keys.has(v47Decision(byId.get(v.id))));
    let final=chosen.slice();
    const budget=errorRate>=.2?1:2;
    for(let round=0;round<budget;round++){
      const selected=final.map(v=>byId.get(v.id)),selectedKeys=new Set(selected.map(v48RecallKey));
      const donors=final.map((v,i)=>({v,i,q:byId.get(v.id)})).filter(({v,q})=>{
        if(!safeReasons.has(v.reason)||q.difficulty>2||weakConcept(q)||protectedEntry(q)||!status(q).stable||unresolved(q))return false;
        // Never displace a group-specific task or a possible contrast of
        // thresholds merely because a different decision in its concept succeeded.
        if(currentIds.has(q.id)||currentKeys.has(v47Decision(q)))return false;
        if(!/^(ouv\.|mineur\.base|majeur\.base|majeur\.soutien|sa1\.seuil$|red\.base$)/.test(metadata(q).concept))return false;
        return true;
      }).sort((a,b)=>a.q.difficulty-b.q.difficulty||status(b.q).successes-status(a.q).successes||a.i-b.i);
      const prep=v47PreparationTargets(state,exercises,selected,options,e,native);
      const prepIds=new Set(prep.flatMap(p=>p.ids));
      const candidates=native.filter(q=>!selected.some(v=>v.id===q.id||family(v)===family(q))&&
        !selectedKeys.has(v48RecallKey(q))&&!Object.hasOwn(e.lastFamily,family(q))&&!protectedEntry(q)&&
        !status(q).stable&&(currentIds.has(q.id)||prepIds.has(q.id)));
      const rank=q=>(currentIds.has(q.id)?200:0)+(prepIds.has(q.id)?100:0)+(!e.seen.has(metadata(q).concept)?50:0)+q.difficulty*5;
      candidates.sort((a,b)=>rank(b)-rank(a)||a.id.localeCompare(b.id));
      let changed=false;
      for(const d of donors){
        for(const q of candidates){
          if(q.difficulty<d.q.difficulty)continue;
          const trial=final.map((v,i)=>i===d.i?{id:q.id,kind:Object.hasOwn(state.entries||{},q.id)?'revision':'nouveau',reason:'pertinence_v48'}:v);
          if(allGroups.some(g=>covered(final,g,true)&&!covered(trial,g,true)||covered(final,g,false)&&!covered(trial,g,false)))continue;
          const cards=trial.map(v=>byId.get(v.id));
          const oldCards=final.map(v=>byId.get(v.id));
          if(new Set(cards.map(family)).size<new Set(oldCards.map(family)).size||cards.filter(openingPass).length>oldCards.filter(openingPass).length)continue;
          const ordered=logicalOrder(trial.map(v=>({...v,exercise:byId.get(v.id)})),state).map(v=>v.exercise);
          if(!passOrderOK(ordered,s)||!learningOrderOK(ordered,state))continue;
          if(typeof options.observe==='function')options.observe({session:s+1,v48Relevance:true,oldId:d.q.id,id:q.id,evidence:status(d.q),target:currentIds.has(q.id)?'objectif':'preparation'});
          final=trial;changed=true;break;
        }
        if(changed)break;
      }
      if(!changed)break;
    }
    // C5: keep the opening-pass retrieval, but practise a genuine threshold.
    // Two clean examples support a contrast, not a declaration of mastery.
    if(s===4&&errorRate<.2&&final.filter(v=>v.reason==='pertinence_v48').length<budget){
      const donor=final.find(v=>v.id==='SEF-N022-1'&&safeReasons.has(v.reason));
      const old=donor&&byId.get(donor.id);
      if(old&&!weakConcept(old)&&!protectedEntry(old)){
        const past=[...history.values()].flat().filter(r=>metadata(byId.get(r.id))?.concept==='ouv.passe');
        const recentWeak=exercises.some(q=>metadata(q)?.concept==='ouv.passe'&&state.entries?.[q.id]&&weakAnswer(state.entries[q.id])&&state.entries[q.id].lastSession>=s-5);
        if(past.every(r=>!r.weak)&&new Set(past.map(r=>r.family)).size>=2&&!recentWeak){
          const thresholds=['SEF-Q26-M1-002','SEF-Q26-M1-001','SEF-Q400-A-004','SEF-Q400-A-005','SEF-Q400-A-006'];
          const selected=final.map(v=>byId.get(v.id));
          for(const id of thresholds){
            const q=native.find(v=>v.id===id);
            if(!q||metadata(q).concept!=='ouv.passe'||bid(q)!=='Passe'||q.difficulty!==old.difficulty||q.h<9||Math.max(...q.shape)!==5||selected.some(v=>v.id===q.id||family(v)===family(q))||Object.hasOwn(e.lastFamily,family(q))||protectedEntry(q))continue;
            const trial=final.map(v=>v.id===old.id?{id:q.id,kind:'nouveau',reason:'contraste_v48'}:v);
            if(allGroups.some(g=>covered(final,g,true)&&!covered(trial,g,true)||covered(final,g,false)&&!covered(trial,g,false)))continue;
            const ordered=logicalOrder(trial.map(v=>({...v,exercise:byId.get(v.id)})),state).map(v=>v.exercise);
            if(!passOrderOK(ordered,s)||!learningOrderOK(ordered,state))continue;
            if(typeof options.observe==='function')options.observe({session:s+1,v48Contrast:true,oldId:old.id,id:q.id,reason:'passe_seuil_c5'});
            final=trial;break;
          }
        }
      }
    }
    // Three exact duplicate pairs from the V43 qualitative audit.
    // These are reviewed semantic contrasts, not blanket equivalence classes.
    // C13: same four spades/three hearts, same Stayman answer, strength irrelevant.
    // C30: 6 HLD support after a third-seat major, suit mirror; retain the
    //      10 H near-threshold case and test fourth-seat Drury if available.
    // C49: Ace of hearts without a diamond control, two indistinguishable
    //      reasoning tasks; a king control is a genuinely different mechanism.
    const pairs=[
      {course:13,ids:['SEF-L43-005','SEF-Q685-B-094'],match:q=>metadata(q).concept==='sa2.stayman.reponse'&&['3♦','3♥','3SA'].includes(bid(q)),reason:'stayman_2sa_contraste'},
      {course:30,ids:['SEF-V4-099-2','SEF-V4-105-2'],match:q=>q.id==='SEF-Q400-B-077',reason:'drury_quatrieme_position'},
      {course:49,ids:['SEF-V483-005','SEF-Q400-D-076'],match:q=>q.id==='SEF-V483-006',reason:'controle_roi_vs_as'}
    ];
    const pair=pairs.find(p=>p.course===s+1);
    if(pair&&errorRate<.2&&final.filter(v=>v.reason==='pertinence_v48').length<budget&&pair.ids.every(id=>final.some(v=>v.id===id))){
      const pairCards=pair.ids.map(id=>byId.get(id));
      if(pairCards.every(q=>q&&!weakConcept(q)&&!protectedEntry(q)&&!recentFailure.has(v48RecallKey(q)))){
        const already=final.map(v=>byId.get(v.id));
        const alternatives=native.filter(q=>pair.match(q)&&currentIds.has(q.id)&&!already.some(v=>v.id===q.id||family(v)===family(q))&&
          !Object.hasOwn(e.lastFamily,family(q))&&!protectedEntry(q)&&q.difficulty<=3&&
          (pair.course!==13||!already.some(v=>metadata(v).concept==='sa2.stayman.reponse'&&bid(v)===bid(q)))&&
          (pair.course!==30||!already.some(v=>metadata(v).concept==='drury.init'&&v.auction.some(a=>a.includes('4e position')))));
        alternatives.sort((a,b)=>a.difficulty-b.difficulty||a.id.localeCompare(b.id));
        let done=false;
        for(const id of pair.ids.slice().reverse()){
          const donor=final.find(v=>v.id===id);
          if(!safeReasons.has(donor.reason))continue;
          for(const q of alternatives){
            if(q.difficulty!==byId.get(id).difficulty)continue;
            const trial=final.map(v=>v.id===id?{id:q.id,kind:'nouveau',reason:'contraste_v48'}:v);
            if(allGroups.some(g=>covered(final,g,true)&&!covered(trial,g,true)||covered(final,g,false)&&!covered(trial,g,false)))continue;
            const ordered=logicalOrder(trial.map(v=>({...v,exercise:byId.get(v.id)})),state).map(v=>v.exercise);
            if(!passOrderOK(ordered,s)||!learningOrderOK(ordered,state))continue;
            if(typeof options.observe==='function')options.observe({session:s+1,v48Contrast:true,pair:pair.ids,oldId:id,id:q.id,reason:pair.reason});
            final=trial;done=true;break;
          }
          if(done)break;
        }
      }
    }
    // Audited contrast extension: keep a useful retrieval or a duplicate witness,
    // never infer mastery from a single success or from a related convention.
    const extraContrasts=[{"course":5,"old":"SEF-N005-3","targets":["SEF-N011-2"],"min":3,"delta":0,"tag":"mineure_proche"},{"course":12,"old":"SEF-Q400-A-033","targets":["SEF-V4-009-1","SEF-Q400-A-095"],"min":2,"delta":1,"current":true,"tag":"essai_plutot_que_reponse_mineure"},{"course":30,"old":"SEF-V4-105-2","targets":["SEF-V4-103-1","SEF-Q685-B-149","SEF-Q26-M6-008"],"witness":"SEF-V4-099-2","delta":1,"tag":"drury_seuil_ou_position"},{"course":48,"old":"SEF-Q400-D-072","targets":["SEF-Q400-D-073"],"witness":"SEF-V44-013","delta":0,"tag":"quantitatif_15_contre_16"},{"course":48,"old":"SEF-004-1","targets":["SEF-Q685-B-007","SEF-Q685-B-084","SEF-N021-1","SEF-N021-2","V2-M1-002"],"min":3,"delta":1,"tag":"2sa_mineure_cinquieme"},{"course":48,"old":"SEF-005-1","targets":["SEF-Q685-B-007","SEF-Q685-B-084","SEF-N021-2","SEF-N021-1","V2-M1-002"],"min":3,"delta":1,"tag":"2sa_mineure_cinquieme"},{"course":55,"old":"SEF-007-1","targets":["SEF-V44-003","SEF-Q400-A-020","SEF-L33-005"],"min":3,"delta":0,"tag":"ouverture_majeure_seuil_barrage"},{"course":55,"old":"SEF-Q685-A-009","targets":["SEF-Q685-A-011","SEF-Q26-M1-002","SEF-Q26-M1-001","SEF-Q400-A-004","SEF-Q685-A-013"],"min":3,"delta":0,"tag":"passe_courte_seuil"},{"course":55,"old":"SEF-Q400-A-005","targets":["SEF-Q685-A-011","SEF-Q685-A-013"],"min":3,"delta":0,"tag":"passe_distribution"}];
    if(errorRate<.2&&!final.some(v=>v.reason==='contraste_v48')&&final.filter(v=>v.reason==='pertinence_v48').length<budget){
      const selected=final.map(v=>byId.get(v.id));
      for(const rule of extraContrasts.filter(r=>r.course===s+1)){
        const donor=final.find(v=>v.id===rule.old&&safeReasons.has(v.reason)),old=donor&&byId.get(donor.id);
        if(!old||weakConcept(old)||protectedEntry(old)||recentFailure.has(v48RecallKey(old)))continue;
        const concept=metadata(old).concept;
        const hasRecentWeak=exercises.some(q=>metadata(q)?.concept===concept&&state.entries?.[q.id]&&weakAnswer(state.entries[q.id])&&state.entries[q.id].lastSession>=s-5);
        if(hasRecentWeak)continue;
        if(rule.witness){
          const witness=selected.find(q=>q.id===rule.witness);
          if(!witness||weakConcept(witness)||protectedEntry(witness)||recentFailure.has(v48RecallKey(witness)))continue;
        }else{
          const past=[...history.values()].flat().filter(r=>metadata(byId.get(r.id))?.concept===concept&&bid(byId.get(r.id))===bid(old));
          if(past.some(r=>r.weak)||past.length<rule.min||new Set(past.map(r=>r.family)).size<2||new Set(past.map(r=>r.session)).size<2)continue;
        }
        let done=false;
        for(const id of rule.targets){
          const q=native.find(v=>v.id===id);
          if(!q||q.difficulty<old.difficulty||q.difficulty>old.difficulty+rule.delta||rule.current&&!currentIds.has(q.id)||selected.some(v=>v.id===q.id||family(v)===family(q))||Object.hasOwn(e.lastFamily,family(q))||protectedEntry(q)||weakConcept(q))continue;
          const trial=final.map(v=>v.id===old.id?{id:q.id,kind:'nouveau',reason:'contraste_v48'}:v);
          if(allGroups.some(g=>covered(final,g,true)&&!covered(trial,g,true)||covered(final,g,false)&&!covered(trial,g,false)))continue;
          const trialCards=trial.map(v=>byId.get(v.id));
          if(new Set(trialCards.map(family)).size<new Set(selected.map(family)).size||trialCards.filter(openingPass).length>selected.filter(openingPass).length)continue;
          const ordered=logicalOrder(trial.map(v=>({...v,exercise:byId.get(v.id)})),state).map(v=>v.exercise);
          if(!passOrderOK(ordered,s)||!learningOrderOK(ordered,state))continue;
          if(typeof options.observe==='function')options.observe({session:s+1,v48Contrast:true,oldId:old.id,id:q.id,reason:rule.tag});
          final=trial;done=true;break;
        }
        if(done)break;
      }
    }
    if(final.every((v,i)=>v.id===chosen[i].id))return chosen;
    return logicalOrder(final.map(v=>({...v,exercise:byId.get(v.id)})),state).map(v=>({id:v.id,kind:v.kind,reason:v.reason}));
  }
  // V52 pilot: the actual guided review is a source of practice, not mastery.
  // Keep the entire sequence (including convention notes), context and the
  // V48 decision threshold when recognizing a replacement.
  function v52ReviewKey(q){
    return JSON.stringify([v48RecallKey(q),(q.auction||[]).map(a=>String(a).trim().replace(/\s+/g,' ')),String(q.context||'').trim()]);
  }
  function v52ReviewDebts(state,exercises,reviews=[]){
    const s=state.completed,byId=new Map(exercises.map(q=>[q.id,q])),debts=new Map();
    const ordinary=(state.journal||[]).filter(e=>e.mode==='parcours'&&e.session<=s);
    for(const r of reviews){
      const age=s+1-r.after;
      if(!Number.isInteger(r.after)||r.after<5||r.after%5!==0||age<2||age>5||!Array.isArray(r.answers)||r.answers.length!==10)continue;
      for(const a of r.answers){
        const q=byId.get(a.id);
        if(!q||!weakAnswer(a)||!['correct','wrong','skipped'].includes(a.result))continue;
        const key=v52ReviewKey(q);
        const attempts=ordinary.filter(e=>e.session>r.after).flatMap(e=>(e.answers||[]).filter(x=>byId.has(x.id)&&v52ReviewKey(byId.get(x.id))===key).map(x=>({session:e.session,weak:weakAnswer(x)})));
        if(attempts.some(x=>!x.weak)||attempts.some(x=>x.session===s))continue;
        const prior=debts.get(key);
        if(!prior||prior.after<r.after)debts.set(key,{id:q.id,key,after:r.after,age,attempts:attempts.length,difficulty:q.difficulty});
      }
    }
    return [...debts.values()].sort((a,b)=>b.age-a.age||a.attempts-b.attempts||a.id.localeCompare(b.id));
  }
  function v52ReviewImprove(chosen,exercises,state,options){
    if(options.v52ReviewFollowup!==true||!v47CalendarEnabled(options)||chosen.length!==10||state.completed<6||state.completed>=65)return chosen;
    const debts=v52ReviewDebts(state,exercises,options.v52ReviewHistory||[]);
    if(!debts.length)return chosen;
    const s=state.completed,byId=new Map(exercises.map(q=>[q.id,q])),e=evidence(state,exercises);
    const groups=[...v47Groups(s,options),...v47Groups(s,{...options,v47Calendar:false}),...v47DeferredGroups(state,exercises,options)];
    const allGroups=groups.map(g=>({ids:new Set(g.ids),keys:new Set(g.ids.map(id=>byId.get(id)).filter(Boolean).map(v47Decision))}));
    const original=chosen.map(x=>byId.get(x.id)),selectedKeys=new Set(original.map(v52ReviewKey));
    const native=new Set(eligiblePool(exercises,state,e,options).filter(q=>v47CalendarAllowed(q,state,options)).map(q=>q.id));
    const safeReasons=new Set(['nouveau_qcm','rappel_nouvelle_situation','rappel_question','complement_catalogue','equilibre_ouvertures','pertinence_v40']);
    const history=v48RecallEvidence(state,exercises),weakConcept=q=>e.weakConcept[metadata(q).concept]||e.localFragility.has(metadata(q).concept);
    const recentWeak=q=>exercises.some(v=>v52ReviewKey(v)===v52ReviewKey(q)&&state.entries?.[v.id]&&weakAnswer(state.entries[v.id])&&state.entries[v.id].lastSession>=s-5);
    const debtKeys=new Set(debts.map(d=>d.key));
    const covered=(cards,g,exact)=>cards.some(q=>g.ids.has(q.id)||!exact&&g.keys.has(v47Decision(q)));
    const donors=chosen.map((v,i)=>({v,i,q:original[i]})).filter(({v,q})=>{
      if(!safeReasons.has(v.reason)||weakConcept(q)||debtKeys.has(v52ReviewKey(q))||state.entries?.[q.id]&&weakAnswer(state.entries[q.id])||recentWeak(q))return false;
      const clean=(history.get(v48RecallKey(q))||[]).filter(r=>r.session>s-5&&byId.has(r.id)&&v52ReviewKey(byId.get(r.id))===v52ReviewKey(q));
      if(clean.some(r=>r.weak))return false;
      const twice=new Set(clean.map(r=>r.session)).size>=2&&(new Set(clean.map(r=>r.family)).size>=2||new Set(clean.filter(r=>r.id===q.id).map(r=>r.session)).size>=2);
      const duplicate=clean.length>0&&original.some(v=>v.id!==q.id&&v52ReviewKey(v)===v52ReviewKey(q));
      return twice||duplicate;
    }).sort((a,b)=>a.q.difficulty-b.q.difficulty||a.i-b.i);
    const diagnostics=[];
    for(const debt of debts){
      if(selectedKeys.has(debt.key)){diagnostics.push({id:debt.id,status:'already_present'});continue;}
      // Use the actually failed card. No unsupported generalization from a
      // similar answer or concept, and no new exposure/eligibility exception.
      const q=byId.get(debt.id);
      if(!native.has(q.id)){diagnostics.push({id:q.id,status:'native_or_calendar_block'});continue;}
      if(original.some(v=>family(v)===family(q))){diagnostics.push({id:q.id,status:'family_present'});continue;}
      for(const d of donors){
        if(q.difficulty>d.q.difficulty)continue;
        const trial=chosen.map((v,i)=>i===d.i?{id:q.id,kind:'revision',reason:'rappel_erreur_aide'}:v);
        const cards=trial.map(v=>byId.get(v.id));
        if(allGroups.some(g=>covered(original,g,true)&&!covered(cards,g,true)||covered(original,g,false)&&!covered(cards,g,false)))continue;
        if(new Set(cards.map(family)).size<new Set(original.map(family)).size||cards.filter(openingPass).length>original.filter(openingPass).length)continue;
        const ordered=logicalOrder(trial.map(v=>({...v,exercise:byId.get(v.id)})),state).map(v=>({id:v.id,kind:v.kind,reason:v.reason}));
        const orderCards=ordered.map(v=>byId.get(v.id));
        if(!passOrderOK(orderCards,s)||!learningOrderOK(orderCards,state))continue;
        if(typeof options.observe==='function')options.observe({session:s+1,v52ReviewFollowup:true,id:q.id,oldId:d.q.id,after:debt.after,diagnostics});
        return ordered;
      }
      diagnostics.push({id:q.id,status:donors.length?'no_safe_donor':'no_evidenced_donor'});
    }
    if(typeof options.observe==='function')options.observe({session:s+1,v52ReviewFollowup:true,diagnostics});
    return chosen;
  }
  function select(exercises,state,n=10,options={}){
    const chosen=selectV50(exercises,state,n,options);
    return n===10?v52ReviewImprove(chosen,exercises,state,options):chosen;
  }
  function selectV50(exercises,state,n=10,options={}){
    const run=o=>{const chosen=selectV47(exercises,state,n,o);return n===10?v48Improve(chosen,exercises,state,o):chosen;};
    if(options.v50Curriculum!==true||!v47CalendarEnabled(options)||n!==10||state.completed<10||state.completed>=65)return run(options);
    const oldEvents=[],newEvents=[],oldOptions={...options,v50Curriculum:false,observe:e=>oldEvents.push(e)};
    const nextOptions={...options,observe:e=>newEvents.push(e)};
    const old=run(oldOptions),candidate=run(nextOptions);
    const map=new Map(exercises.map(q=>[q.id,q])),oldIds=new Set(old.map(x=>x.id)),nextIds=new Set(candidate.map(x=>x.id));
    const keySet=deck=>new Set(deck.map(x=>v47Decision(map.get(x.id))));
    const oldKeys=keySet(old),nextKeys=keySet(candidate),s=state.completed;
    const groups=[...v47Groups(s,oldOptions),...v47Groups(s,{...oldOptions,v47Calendar:false}),...v47DeferredGroups(state,exercises,oldOptions)].filter(g=>!(s===48&&g.origin===undefined&&g.ids.length===1&&g.ids[0]==='V2-M5-038'));
    const protectedReasons=new Set(['rappel_erreur_aide','renforcement_lacune','transfert_contexte','rappel_transfert_v40','couverture_v47','report_v47','preparation_v47','contraste_v39','contraste_v48']);
    const lost=old.filter(x=>!nextIds.has(x.id)&&(protectedReasons.has(x.reason)||state.entries?.[x.id]&&weakAnswer(state.entries[x.id])));
    const lostGroups=groups.filter(g=>{
      const keys=g.ids.map(id=>map.get(id)).filter(Boolean).map(v47Decision);
      return g.ids.some(id=>oldIds.has(id))&&!g.ids.some(id=>nextIds.has(id))||keys.some(k=>oldKeys.has(k))&&!keys.some(k=>nextKeys.has(k));
    });
    const invalid=candidate.filter(x=>!oldIds.has(x.id)&&(!eligibility(map.get(x.id),state,exercises).eligible||!v47CalendarAllowed(map.get(x.id),state,options)));
    const unsafe=old.length!==candidate.length||nextIds.size!==candidate.length||lost.length||lostGroups.length||invalid.length||
      new Set(candidate.map(x=>family(map.get(x.id)))).size<new Set(old.map(x=>family(map.get(x.id)))).size;
    const observe=typeof options.observe==='function'?options.observe:()=>{};
    for(const ev of (unsafe?oldEvents:newEvents))observe(ev);
    if(unsafe)observe({session:s+1,v50CurriculumGuard:true,lost:lost.map(x=>x.id),groups:lostGroups.map(g=>({index:g.index,origin:g.origin})),invalid:invalid.map(x=>x.id)});
    return unsafe?old:candidate;
  }
  function selectV47(exercises,state,n=10,options={}){

    if(!v47CalendarEnabled(options)||state.completed<3||state.completed>=65||n!==10)
      return selectCore(exercises,state,n,options);
    const byId=new Map(exercises.map(q=>[q.id,q]));
    const priorEvents=[],candidateEvents=[];
    const prior=selectCore(exercises,state,n,{...options,v47Calendar:false,observe:e=>priorEvents.push(e)});
    const candidate=selectCore(exercises,state,n,{...options,observe:e=>candidateEvents.push(e)});
    const s=state.completed,oldGroups=v47Groups(s,{...options,v47Calendar:false}),newGroups=v47Groups(s,options);
    const groupKey=g=>JSON.stringify([g.role,g.ids.slice().sort(),g.timing]);
    const common=newGroups.filter(g=>oldGroups.some(h=>groupKey(h)===groupKey(g)));
    const priorIds=new Set(prior.map(x=>x.id)),nextIds=new Set(candidate.map(x=>x.id));
    const protectedReasons=new Set(['rappel_erreur_aide','renforcement_lacune','transfert_contexte','rappel_transfert_v40']);
    const protectedLost=prior.filter(x=>protectedReasons.has(x.reason)&&!nextIds.has(x.id)&&v47CalendarAllowed(byId.get(x.id),state,options));
    const groupLost=common.filter(g=>g.ids.some(id=>priorIds.has(id))&&!g.ids.some(id=>nextIds.has(id)));
    const lostDecision=common.filter(g=>{
      const keys=new Set(g.ids.map(id=>byId.get(id)).filter(Boolean).map(v47Decision));
      return prior.some(x=>keys.has(v47Decision(byId.get(x.id))))&&!candidate.some(x=>keys.has(v47Decision(byId.get(x.id))));
    });
    const unsafe=candidate.length!==prior.length||protectedLost.length||groupLost.length||lostDecision.length;
    const canFallback=prior.every(x=>v47CalendarAllowed(byId.get(x.id),state,options));
    const fallback=unsafe&&canFallback;
    const observe=typeof options.observe==='function'?options.observe:()=>{};
    for(const ev of (fallback?priorEvents:candidateEvents))observe(ev);
    if(unsafe)observe({session:s+1,v47CalendarGuard:true,fallback,protectedLost:protectedLost.map(x=>x.id),groupLost:groupLost.map(g=>g.index),lostDecision:lostDecision.map(g=>g.index)});
    return fallback?prior:candidate;
  }
  function selectCore(exercises,state,n=10,options={}){

    const s=state.completed,limit=clamp(int(n,10),1,20),e=evidence(state,exercises);
    // Candidate #396 : départage après S20, à score et strate pédagogique identiques.
    const durableSelection=s>=20&&durable?.schema==='QPJB_DURABLE_INTEGRATION_V1'
      ?durable.prepareSelection({history:state,exercises,metadataById:prerequis.byId,nowMs:Date.now()}):null;
    let pool=eligiblePool(exercises,state,e,options).filter(q=>v47CalendarAllowed(q,state,options));
    const pace=options.difficultyV37===true&&s>0?difficultyPace(state):{effective:0,lookahead:0};
    if(options.difficultyV37Pause===true&&pace.effective>0){pace.effective=0;pace.lookahead=0;}
    const accelerated=pace.effective>0,prudent=pace.effective<0;
    // Only the *program composition* window moves, never eligibility or mastery.
    const upcoming=accelerated?v47Program(options).slice(s+1,Math.min(65,s+1+pace.lookahead)):[];
    const aheadIds=new Set(upcoming.flatMap(p=>p.g.filter(g=>['objectif','transition'].includes(g[0])).flatMap(g=>g[1])));
    const aheadConcepts=new Set(exercises.filter(q=>aheadIds.has(q.id)).map(q=>metadata(q).concept));
    const calendarEarly=options.difficultyV37Calendar===true?new Set(pool.filter(q=>!evaluate(q,state,e).eligible).map(q=>q.id)):new Set();
    const paceProofs=accelerated?v37ProofIds(state):new Map();
    const ahead=q=>aheadConcepts.has(metadata(q).concept)&&!e.seen.has(metadata(q).concept)&&metadata(q).stage<=1&&q.difficulty<=3&&metadata(q).requires.every(r=>(paceProofs.get(r.concept)?.size||0)>=r.minExposure);
    const program=options.programme65!==false&&s<65&&limit===10?v47Program(options)[s]:null;
    const pastProgram=program?v47Program(options).slice(0,s):[];
    const recentTen=(state.journal||[]).filter(ev=>ev.mode==='parcours'&&ev.session>s-10&&ev.session<=s);
    const solidRecent=recentTen.length===10&&recentTen.every(ev=>ev.answers.length===10&&ev.answers.every(a=>!weakAnswer(a))); 
    // One introductory bridge in the preceding lesson, only for a clean trajectory.
    // Selection uses the existing eligible pool, never advances a calendar gate.
    const v23Bridge=solidRecent?({31:['V2-M6-013','SEF-V45-001'],32:['SEF-V45-005'],39:['SEF-V45-024'],40:['SEF-Q400-D-048']}[s]||[]):[];

    // V25: narrowly scoped thematic contrasts for autonomous learners. All cards
    // must still pass eligiblePool; no prerequisite or difficulty rule changes.
    const v25Focus=solidRecent&&program?({
      32:['fortes.ouverture'],33:['fortes.relais'],34:['fortes.redemande'],35:['fortes.suite','fortes.redemande'],
      36:['forcing.base','forcing.troisieme'],37:['forcing.quatrieme','forcing.troisieme'],38:['forcing.troisieme','forcing.quatrieme'],
      46:['michaels.defense'],47:['chelem.quantitatif','sa1.seuil','sa2.seuil'],
      49:['chelem.splinter','chelem.blackwood.declenchement','chelem.controles','chelem.cles'],
      50:['chelem.cles','chelem.splinter.variante'],51:['chelem.cles','chelem.blackwood.suite','chelem.blackwood.declenchement']
    }[s]||[]):[];
    const v25Extra=solidRecent?({
      33:['SEF-Q685-D-161','SEF-Q400-D-032'],
      34:['V1-M5-004','SEF-V45-008','SEF-V475-007','V2-M6-019','V2-M6-020','SEF-Q685-D-163','SEF-Q685-D-164','SEF-Q685-D-165'],
      36:['SEF-L17-005','SEF-Q400-D-007','SEF-V411-007','SEF-Q400-D-009'],
      37:['SEF-Q400-D-012','SEF-Q400-D-013','SEF-Q400-D-014','SEF-Q400-D-010','SEF-Q685-D-010','SEF-Q400-D-011','SEF-V480-003'],
      38:['SEF-L17-005','SEF-Q685-D-147','SEF-V480-002','SEF-V480-005','SEF-V480-008','SEF-V480-010','SEF-V480-015','SEF-Q685-D-149','SEF-Q685-D-150','SEF-L17-002','SEF-L17-003','SEF-L17-012','SEF-Q685-D-145','SEF-Q685-D-146','SEF-Q685-D-148','SEF-Q400-D-012','SEF-Q400-D-013','SEF-Q400-D-014'],
      45:['SEF-V44-013'],
      47:['SEF-Q400-D-073','SEF-Q685-D-135','SEF-L40-002','SEF-Q400-D-071','SEF-PN26-M1-035','SEF-L13-018']
    }[s]||[]):[];
    const v26Focus=solidRecent&&program?({"19": ["red.bicolore", "red.bicolore_cher", "second.bicolore_cher"], "23": ["reveil.base", "reveil.deux_faible"], "26": ["sa1.stayman.contre", "sa1.texas.contre"], "41": ["multilandy.reponse", "multilandy.suite", "rubensohl.init"], "54": ["sa.gambling"], "62": ["rubensohl.init", "rubensohl.naturel", "rubensohl.reponse", "rubensohl.suite", "competitif.truscott"], "21": ["reveil.base"], "22": ["reveil.base"]}[s]||[]):[];
    const v26Ids=pool.filter(q=>v26Focus.includes(metadata(q).concept)).map(q=>q.id);
    const v27Focus=solidRecent&&program?({"13": ["sa1.texas_mineur"], "14": ["sa1.texas_mineur.reponse"], "15": ["sa1.texas_mineur.suite"], "24": ["sa1.stayman.contre", "sa1.texas.contre"], "25": ["sa1.stayman.contre", "sa1.texas.contre"], "26": ["sa1.stayman.contre", "sa1.texas.contre"], "30": ["drury.reponse"], "31": ["drury.reponse", "drury.suite"], "34": ["fortes.redemande"], "35": ["fortes.redemande", "fortes.suite"], "46": ["michaels.defense"], "47": ["michaels.defense"], "48": ["michaels.defense"], "63": ["michaels.reveil"], "64": ["chelem.quantitatif.suite", "michaels.reveil"]}[s]||[]):[];
    const v27Ids=pool.filter(q=>v27Focus.includes(metadata(q).concept)).map(q=>q.id);
    // V28: order introductory proofs before the lesson on continuations; never bypass eligibility.
    const v28Groups=solidRecent?({30:[['SEF-V45-001']],31:[['SEF-V45-005']],32:[['SEF-V45-007']],33:[['SEF-Q400-D-032','V1-M5-003','SEF-Q685-D-162']],34:[['V2-M6-019','SEF-V45-008'],['V1-M5-004','V2-M6-020'],['SEF-V475-007','SEF-Q685-D-165']],42:[['SEF-V45-041']],43:[['SEF-V45-047']],44:[['V1-M4-004']],46:[['V1-M4-005'],['V1-M4-003'],['V2-M5-038']],47:[['V2-M5-038','SEF-L09-029']]}[s]||[]):[];
    const currentIds=new Set([...v28Groups.flat(),...(program?.g.filter(g=>!v47CalendarEnabled(options)||!/^report_S/.test(g[2])).flatMap(g=>g[1])||[]),...v25Extra,...v26Ids,...v27Ids]);
    const priorIds=new Set(pastProgram.flatMap(p=>p.g.filter(g=>!v47CalendarEnabled(options)||!/^report_S/.test(g[2])).flatMap(g=>g[1])));
    const permitted=new Set([...currentIds,...priorIds,...v23Bridge]);
    // The existing first two lessons retain their specific hard constraints.
    // Later lessons may reuse previously scheduled candidates (including
    // deferred groups), but never discover a future group as a filler.
    if(program&&s>=2){
      const planned=pool.filter(q=>permitted.has(q.id)||e.seen.get(metadata(q).concept)?.has(q.id));
      const knownBasic=pool.filter(q=>e.seen.has(metadata(q).concept)&&metadata(q).stage===0&&q.difficulty<=2);
      const safe=[...new Map([...planned,...knownBasic,...(accelerated?pool.filter(q=>ahead(q)||(e.seen.has(metadata(q).concept)&&q.difficulty>=2&&q.difficulty<=3)):[])].map(q=>[q.id,q])).values()];
      if(new Set(safe.map(family)).size>=limit)pool=safe;
      else if(new Set(planned.map(family)).size>=limit)pool=planned;
    }
    if(s===1||s===2&&!program){const early=pool.filter(q=>!minorSupport(q)&&(!majorSupport(q)||majorThree(q)));if(new Set(early.map(family)).size>=limit)pool=early;}
    const previous=state.entries||{};
    const passCap=s===0?3:s===2?1:passWeakness(state,e)?2:1;
    const selected=[],ids=new Set(),families=new Set(),themes={},answers={},contexts={},concepts={};
    const curriculum=options?.coherenceM1?.schema==='QPJB_COHERENCE_M1_V1'?options.coherenceM1:null;
    const maintenancePolicy=options?.coherenceM4?.schema==='QPJB_COORDINATOR_M4_V1'?options.coherenceM4:null;
    const atomic=options?.coherenceAtomic?.schema==='QPJB_COORDINATOR_ATOMIC_V1'?options.coherenceAtomic:null;
    const atomicSlots=[];
    let m1Changed=false,m4Changed=false;
    const reportDecision=typeof options?.observe==='function'?options.observe:()=>{};
    const targetByTheme=Object.fromEntries(ROADMAP.map(([t])=>[t,levelFor(state,exercises,t)]));
    const totalRecent=e.recent.length,weakRecent=e.recent.filter(({a})=>weakAnswer(a)).length;
    const decision=q=>V23_DECISIONS[q.id]||null;
    const lastDecision=new Map(), latestExact=new Map();
    if(program&&s>=5){
      const byId=new Map(exercises.map(q=>[q.id,q]));
      for(const ev of state.journal||[]){
        if(ev.mode!=='parcours'||ev.session>s)continue;
        for(const a of ev.answers||[]){
          const q=byId.get(a.id),k=q&&decision(q);
          if(k)lastDecision.set(k,{session:ev.session-1,weak:weakAnswer(a)});
          if(q)latestExact.set(q.id,{session:ev.session-1,weak:weakAnswer(a)});
        }
      }
    }

    const rate=totalRecent?weakRecent/totalRecent:0;
    const profile=rate>=.5?'weak':rate>=.2?'middle':'strong';

    // V17: one late discovery slot, only among already scheduled and fully eligible concepts.
    // Capture before the easy-only pool filter; never lower a native gate.
    const lateCoverage=program&&s>=55&&s<65?pool.filter(q=>!e.seen.has(metadata(q).concept)):[];
    // Les niveaux avancés éligibles ne deviennent pas obligatoires quand
    // l'élève échoue encore souvent. Préférer les variantes élémentaires.
    // Après la phase de découverte, une variante avancée locale peut être
    // rencontrée si ses propres preuves existent et si elle apporte de la nouveauté.
    if(profile==='weak'){
      const easy=pool.filter(q=>q.difficulty<=3);
      const easyFamilies=new Set(easy.map(family));
      const novelEasy=[...easyFamilies].filter(key=>!Object.hasOwn(e.lastFamily,key)).length;
      // Avant l'introduction de toutes les rubriques, ou tant que le
      // réservoir de variantes élémentaires est ample, ne pas accélérer.
      // Les éligibilités avancées restent fondées sur leurs propres preuves.
      if(easyFamilies.size>=limit&&(s<INTRO.chelem||
        novelEasy>Math.max(2*limit,easyFamilies.size/4)))pool=easy;
    }
    const quotas=profile==='weak'?[2,3,4,1]:profile==='middle'?[4,3,2,1]:[5,3,1,1];
    const buckets={discovery:0,maintenance:0,weakness:0,transfer:0};
    // Le rappel par une autre main est un vrai rappel. Réserver les reprises
    // exactes à une fraction de la séance ; ne pas sacrifier la couverture.
    let repeatedFamilies=0,passChosen=0,hardChosen=0;
    const repeatBudget=profile==='weak'?2:profile==='middle'?1:0;
    const passCount=()=>passChosen;
    const mOf=q=>metadata(q);
    const fresh=q=>!previous[q.id];
    const due=q=>previous[q.id]&&previous[q.id].due<=s&&previous[q.id].lastSession<s;
    const bad=q=>previous[q.id]&&weakAnswer(previous[q.id]);
    const weak=q=>bad(q)&&due(q)||!!e.weakConcept[mOf(q).concept];
    const oldTheme=q=>s-(e.lastTheme[q.theme]??(INTRO[q.theme]-1));
    const oldFamily=q=>s-(e.lastFamily[family(q)]??-999);
    const oldConcept=q=>s-(e.lastConcept[mOf(q).concept]??-999);
    const novelFamily=q=>!Object.hasOwn(e.lastFamily,family(q));
    const dueMaintenanceConcepts=new Set(pool.filter(q=>due(q)&&!bad(q)).map(q=>mOf(q).concept));
    const maintenance=q=>due(q)&&!bad(q)||
      (e.seen.has(mOf(q).concept)&&(oldTheme(q)>=5||oldConcept(q)>=5||
        (oldConcept(q)>=3&&dueMaintenanceConcepts.has(mOf(q).concept))));
    const transfer=q=>fresh(q)&&!!e.weakContext[context(q)]&&!e.weakConcept[mOf(q).concept];
    function classify(q){
      if(weak(q))return 'weakness';
      if(maintenance(q))return 'maintenance';
      if(transfer(q))return 'transfer';
      return fresh(q)?'discovery':'maintenance';
    }
    function score(q,category){
      const m=mOf(q),t=q.theme,age=s-INTRO[t],r=previous[q.id];
      // An old saved theme level is preserved; absence of local journal
      // does not magically confer mastery of an unobserved concept.
      // If the new acceleration is unsafe, preserve the native V36 adaptive
      // selection for this lesson. No new calendar exception or increased weight.
      // This keeps the legacy (bounded) complexity preference, not the new pace.
      const nativeFallback=options.difficultyV37===true&&pace.requested>0&&pace.independent<=7;
      const preference=options.difficultyV37===true&&!nativeFallback?(category==='weakness'||bad(q)&&due(q)?Math.min(0,pace.effective):pace.effective):(state.difficultyAdjustment||0);
      const target=clamp((e.localTargets.get(m.concept)||targetByTheme[t]||1)+preference,1,5);
      let value= -(pace.effective&&category!=='weakness'?110:48)*Math.abs(q.difficulty-target)-32*(themes[t]||0)
        -24*(answers[bid(q)]||0)-22*(contexts[context(q)]||0)-25*(concepts[m.concept]||0)
        +Math.min(70,oldTheme(q)*9)+Math.min(35,oldConcept(q)*3);
      if(program&&s>=2&&currentIds.has(q.id))value+=55;
      if(program&&s>=2&&priorIds.has(q.id)&&!e.seen.has(m.concept))value+=65;
      if(!r)value+=55;
      if(novelFamily(q))value+=250;
      if(oldFamily(q)<=2)value-=170;
      else if(oldFamily(q)<=5)value-=85;
      else if(oldFamily(q)<=8)value-=30;
      if(!Object.hasOwn(e.lastTheme,t))value+=age>=3?150:85;
      if(!e.seen.has(m.concept))value+=m.stage<=1?100:25;
      if(FOUNDATIONS.includes(t)&&oldTheme(q)>=5)value+=100;
      if(age<=2&&m.stage<=1)value+=35;
      if(profile==='weak'&&q.difficulty>=3)value-=q.difficulty>=4?170:35;
      if(category==='weakness'){
        value+=Math.min(75,(e.weakConcept[m.concept]||0)*8); if(e.localFragility.has(m.concept)&&novelFamily(q)&&q.difficulty<=target)value+=45;
        // Chez les élèves fragiles, favoriser un rappel à distance courte sans
        // dépasser le budget de reprises ni rendre les erreurs anciennes inéligibles.
        if(bad(q)&&due(q))value+=180+(profile==='weak'&&r&&s-r.lastSession>=3&&s-r.lastSession<=8?100:0);
      }
      if(category==='maintenance'&&due(q)&&!bad(q))value+=40;
      if(category==='transfer')value+=Math.min(60,(e.weakContext[context(q)]||0)*8);
      if(accelerated&&category!=='weakness'&&!weak(q)&&!due(q)){
        if(ahead(q)&&!concepts[m.concept])value+=160;
        if(q.theme==='ouv'&&q.difficulty<=2&&e.proofs.has(m.concept)&&oldConcept(q)<4)value-=180;
      }
      if(prudent&&category!=='weakness'&&q.difficulty>=3)value-=45*Math.abs(pace.effective);
      return value;
    }
    // S6–20: distinguish a mastered opening rule from a merely unseen hand.
    // Keep lesson objectives, unresolved errors, and genuinely spaced retrieval.
    const openingCore=new Set(['ouv.passe','ouv.mineure','ouv.majeure','ouv.sa1','ouv.sa2']);
    const lessonGoals=new Set(program?.g.filter(g=>['objectif','transition','transfert','réinvestissement'].includes(g[0])&&!/^report_S/.test(g[2])).flatMap(g=>g[1])||[]);
    function consolidatedOpening(q){
      const c=mOf(q).concept,h=e.localHistory.get(c)||[];
      if(!openingCore.has(c)||q.difficulty>2||!h.length||h.at(-1).weak||e.localFragility.has(c)||e.weakConcept[c])return false;
      const lastFailure=h.findLastIndex(r=>r.weak),clean=h.slice(lastFailure+1).filter(r=>!r.weak);
      return new Set(clean.map(r=>r.session)).size>=2&&new Set(clean.map(r=>r.family)).size>=2;
    }
    function choose(list,category,forcedReason,priority=false){
      const moreHard=profile!=='weak'||hardChosen<2||
        !pool.some(v=>v.difficulty<=3&&!ids.has(v.id)&&(!openingPass(v)||passCount()<passCap));
      const baseAvailable=q=>!ids.has(q.id)&&(!openingPass(q)||passCount()<passCap)&&
        (q.difficulty<=3||moreHard)&&(!calendarEarly.has(q.id)||selected.filter(v=>calendarEarly.has(v.exercise.id)).length<2);
      // Quand le réservoir de familles nouvelles se raréfie, ne pas
      // concentrer la séance dans une seule rubrique si un rappel éligible
      // et de famille distincte permet de conserver la diversité.
      const diversify=s>=65&&Object.values(themes).some(n=>n>=5)&&
        pool.some(q=>baseAvailable(q)&&!families.has(family(q))&&(themes[q.theme]||0)<5);
      const v25Mixed=s===38&&v25Focus.length&&selected.filter(v=>v25Focus.includes(mOf(v.exercise).concept)).length>=8&&
        pool.some(q=>baseAvailable(q)&&!families.has(family(q))&&!v25Focus.includes(mOf(q).concept));
      const available=q=>baseAvailable(q)&&(!diversify||(themes[q.theme]||0)<5)&&(!v25Mixed||!v25Focus.includes(mOf(q).concept)||forcedReason==='rappel_erreur_aide');
      const distinct=q=>available(q)&&!families.has(family(q));
      // Relecture élève : limiter les répétitions identiques à S37 et les
      // ouvertures élémentaires à S55 chez les élèves autonomes. Ne jamais
      // supprimer une remédiation explicite ni bloquer le remplissage.
      const weakRepeat=q=>mOf(q).concept==='forcing.base'&&q.h<10&&/^2[♥♠]$/.test(bid(q));
      const elementary=q=>q.theme==='ouv'&&q.difficulty<=2;
      const limited=q=>forcedReason!=='rappel_erreur_aide'&&(
        s===36&&profile!=='weak'&&weakRepeat(q)&&selected.filter(v=>weakRepeat(v.exercise)).length>=2||
        s===54&&profile==='strong'&&elementary(q)&&selected.filter(v=>elementary(v.exercise)).length>=3||
        s>=60&&profile==='strong'&&q.difficulty<=2&&['ouv','majeur','mineur','sa'].includes(q.theme)&&
          selected.filter(v=>v.exercise.difficulty<=2&&['ouv','majeur','mineur','sa'].includes(v.exercise.theme)).length>=2);
      const redundantOpening=q=>program&&s>=5&&s<20&&forcedReason!=='rappel_erreur_aide'&&
        !lessonGoals.has(q.id)&&consolidatedOpening(q)&&!weak(q)&&
        (oldConcept(q)<12||selected.some(v=>consolidatedOpening(v.exercise)&&!lessonGoals.has(v.exercise.id)));
      let candidates=list.filter(available);
      if(candidates.some(redundantOpening)&&pool.some(q=>distinct(q)&&!redundantOpening(q)&&!limited(q)))candidates=candidates.filter(q=>!redundantOpening(q));
      if(candidates.some(limited)&&pool.some(q=>distinct(q)&&!limited(q)))candidates=candidates.filter(q=>!limited(q));
      if(!candidates.length)return false;
      const unique=candidates.filter(distinct);
      if(unique.length)candidates=unique;
      else if(pool.some(distinct))return false;
      let unseen=candidates.filter(novelFamily);
      const explicitRecall=forcedReason==='rappel_erreur_aide';
      // Do not suppress explicit remediation, first discovery or distributed proof.
      const debt=q=>new Set((e.proofs.get(mOf(q).concept)||[]).map(p=>p.session)).size<2;
      const protectedDecision=q=>explicitRecall||weak(q)||(!e.seen.has(mOf(q).concept)&&!concepts[mOf(q).concept])||
        ((debt(q)||new Set((e.proofs.get(mOf(q).concept)||[]).map(p=>p.family)).size<2&&novelFamily(q))&&oldConcept(q)>=3&&!concepts[mOf(q).concept]);
      const redundancy=q=>{
        if(!program||s<10||!solidRecent||protectedDecision(q)||!decision(q))return 0;
        const k=decision(q),past=lastDecision.get(k),exact=latestExact.get(q.id);
        let n=selected.filter(v=>decision(v.exercise)===k).length*440;
        if(past&&!past.weak&&s-past.session<=3)n+=220;
        if(exact&&!exact.weak)n+=160;
        return n;
      };
      if(!explicitRecall&&s>=10&&solidRecent){
        const localRepeat=q=>decision(q)&&selected.some(v=>decision(v.exercise)===decision(q))&&concepts[mOf(q).concept]&&!weak(q);
        const distinctDecision=candidates.filter(q=>!localRepeat(q));
        if(distinctDecision.length)candidates=distinctDecision;
        else if(forcedReason!=='complement_catalogue'&&pool.some(q=>distinct(q)&&!localRepeat(q)&&!limited(q)&&!redundantOpening(q)))return false;
        const min=Math.min(...candidates.map(redundancy));
        if(min===0)candidates=candidates.filter(q=>redundancy(q)===0);
        // V24: never restore an unfiltered repetitive candidate through the old unseen list.
        unseen=candidates.filter(novelFamily);
        if(priority&&!forcedReason&&candidates.every(q=>lessonGoals.has(q.id)&&redundancy(q)>0)){
          const groupConcepts=new Set(candidates.map(q=>mOf(q).concept));
          const contrast=pool.filter(q=>lessonGoals.has(q.id)&&distinct(q)&&!limited(q)&&!redundantOpening(q)&&
            groupConcepts.has(mOf(q).concept)&&redundancy(q)===0&&!localRepeat(q));
          if(contrast.length){candidates=contrast;unseen=candidates.filter(novelFamily);}
        }
      }

      if(unseen.length&&!explicitRecall)candidates=unseen;
      else if(!unseen.length&&!priority&&!explicitRecall&&repeatedFamilies>=repeatBudget&&
        pool.some(q=>distinct(q)&&novelFamily(q)))return false;
      const balanced=candidates.filter(q=>(themes[q.theme]||0)<(s===0?limit:4));
      if(balanced.length)candidates=balanced;
      else if(s>0&&!priority&&pool.some(q=>distinct(q)&&
        (unseen.length?novelFamily(q):true)&&(themes[q.theme]||0)<4))return false;
      // Les trois phases n'interviennent qu'après les filtres existants.
      // Aucun bonus ne peut lever un prérequis, un quota ou un rappel explicite.
      const usePolicy=!explicitRecall&&(s>=20||!priority||(s===1&&forcedReason==='equilibre_ouvertures'));
      const deltas=usePolicy&&typeof sessionPlan.rankPedagogy==='function'?
        new Map(sessionPlan.rankPedagogy({session:s+1,candidates,metadataById:prerequis.byId,
          history:state,selected,category:category||null}).map(r=>[r.id,r.delta])):new Map();
      // #419: only the already filtered native candidates are available to curriculum.
      const m1Context={session:s+1,candidates,metadataById:prerequis.byId,history:state,selected,category:category||null,priority,forcedReason};
      const allowM1=curriculum&&s>=2&&s<65&&!priority&&!forcedReason;
      let rankPool=candidates,m1Deltas=new Map();
      if(allowM1){
        const proposed=curriculum.prefer(m1Context),byId=new Map(candidates.map(q=>[q.id,q]));
        if(Array.isArray(proposed)&&proposed.length&&new Set(proposed.map(q=>q.id)).size===proposed.length&&proposed.every(q=>byId.get(q.id)===q))rankPool=proposed;
        for(const row of curriculum.rank(m1Context)){
          if(byId.has(row.id)&&Number.isFinite(row.delta)&&Math.abs(row.delta)<=100)m1Deltas.set(row.id,row.delta);
        }
      }
      const ranked=rankPool.map(q=>({q,v:score(q,category)+(deltas.get(q.id)||0)+(m1Deltas.get(q.id)||0)-redundancy(q)}));
      ranked.sort((a,b)=>b.v-a.v||hash(a.q.id+'#'+s)-hash(b.q.id+'#'+s)||a.q.id.localeCompare(b.q.id));
      let m1Choice=null,m4Choice=null;
      if(allowM1&&typeof curriculum.compose==='function'&&!m1Changed){
        const flagsById=Object.fromEntries(ranked.map(({q})=>[q.id,{due:!!due(q),bad:!!bad(q),novelFamily:novelFamily(q),firstConcept:!e.seen.has(mOf(q).concept),overdueCore:oldConcept(q)>=5,stage:mOf(q).stage}]));
        const proposed=curriculum.compose({...m1Context,changed:m1Changed,flagsById},ranked);
        const index=proposed?ranked.findIndex(x=>x.q.id===proposed.id):-1;
        if(index>0){m1Choice=proposed;ranked.unshift(...ranked.splice(index,1));m1Changed=true;}
      }
      // Experimental maintenance swaps are constrained to the same native
      // maintenance bucket, with one optional swap, and cannot displace
      // discovery, explicit errors or protected priority selections.
      if(maintenancePolicy&&s>=65&&!m4Changed&&!priority&&!forcedReason&&category==='maintenance'&&ranked.length>1){
        const flagsById=Object.fromEntries(ranked.map(({q})=>[q.id,{due:!!due(q),bad:!!bad(q),novelFamily:novelFamily(q),firstConcept:!e.seen.has(mOf(q).concept),age:oldConcept(q),stage:mOf(q).stage}]));
        const proposed=maintenancePolicy.choose({...m1Context,flagsById,selected,ranked});
        const index=proposed?ranked.findIndex(x=>x.q.id===proposed.id):-1;
        if(index>0){m4Choice=proposed;ranked.unshift(...ranked.splice(index,1));m4Changed=true;}
      }
      // #396: preserve the historical winning pedagogical stratum, not just
      // its numeric score. Cross-concept ties displaced foundational review.
      const stratum=q=>JSON.stringify([q.theme,mOf(q).concept,mOf(q).stage,q.difficulty,
        context(q),bid(q),classify(q),fresh(q),novelFamily(q),oldFamily(q),!!due(q),!!bad(q)]);
      const q=durableSelection&&!explicitRecall&&!priority&&!forcedReason
        ?durable.chooseWithinStratum(ranked,stratum,eligible=>durableSelection.rank({candidates:eligible,selected,category,priority,forcedReason}))
        :ranked[0].q;
      if(m1Choice||m4Choice)reportDecision({session:s+1,actualId:q.id,m1Choice,m4Choice});
      if(atomic&&s>=2&&s<65&&!forcedReason&&['discovery','maintenance'].includes(category)&&
         fresh(q)&&novelFamily(q)&&!due(q)&&!bad(q)){
        const key=v=>JSON.stringify([v.theme,mOf(v).concept,mOf(v).stage,mOf(v).minSession,mOf(v).requires,
         v.difficulty,context(v),bid(v),microKey(v),axisKey(v),classify(v),fresh(v),novelFamily(v),oldFamily(v),!!due(v),!!bad(v)]);
        const rows=ranked.filter(r=>fresh(r.q)&&novelFamily(r.q)&&!due(r.q)&&!bad(r.q)&&
          r.q.theme===q.theme&&r.q.difficulty===q.difficulty).map(r=>({...r,key:key(r.q)}));
        if(rows.length>1&&rows.some(r=>r.q===q))atomicSlots.push({index:selected.length,baseline:q,rows,category,priority});
      }
      const m=mOf(q),cat=category||classify(q);
      ids.add(q.id);families.add(family(q));themes[q.theme]=(themes[q.theme]||0)+1;
      if(!novelFamily(q))repeatedFamilies++;
      if(openingPass(q))passChosen++;
      if(q.difficulty>=4)hardChosen++;
      answers[bid(q)]=(answers[bid(q)]||0)+1;contexts[context(q)]=(contexts[context(q)]||0)+1;
      concepts[m.concept]=(concepts[m.concept]||0)+1;buckets[cat]++;
      const isFresh=fresh(q),isAlternate=isFresh&&cat==='maintenance'&&e.seen.has(m.concept);
      const kind=!isFresh||isAlternate?'revision':'nouveau';
      // La provenance de rappel prime sur le motif de quota/équilibre.
      // Une main inconnue d'une notion jamais exposée reste une découverte.
      const reason=isAlternate?'rappel_nouvelle_situation':!isFresh?
        (due(q)&&bad(q)?'rappel_erreur_aide':'rappel_question'):
        forcedReason||(cat==='weakness'?'renforcement_lacune':
        cat==='transfer'?'transfert_contexte':'nouveau_qcm');
      selected.push({exercise:q,kind,reason});return true;
    }
    function opening(answer,simple=false){
      const options=pool.filter(q=>q.theme==='ouv'&&bid(q)===answer&&(!simple||simplePass(q)));
      return choose(options,'discovery','equilibre_ouvertures',true);
    }
    // Reprise des contraintes #291, mais aucun ordre de réponses imposé.
    if(s===0&&limit>=8){
      const targets=limit===8?['1♣','1♦','1♥','1♠','1SA','1♣','1♦','Passe']:
        limit===9?['1♣','1♦','1♥','1♠','1SA','1♣','1♦','Passe','Passe']:
        ['1♣','1♦','1♥','1♠','1SA','1♣','1♦','Passe','Passe','Passe'];
      for(const answer of targets){
        let candidates=[];
        if(program&&answer==='1♣'){
          const seen=selected.some(v=>bid(v.exercise)===answer);
          candidates=pool.filter(q=>q.theme==='ouv'&&bid(q)===answer&&(seen?q.shape[3]>q.shape[2]:q.shape[3]===3&&q.shape[2]===3));
        }else if(program&&answer==='1♦'){
          const seen=selected.some(v=>bid(v.exercise)===answer);
          candidates=pool.filter(q=>q.theme==='ouv'&&bid(q)===answer&&(seen?q.shape[2]>q.shape[3]:q.shape[2]===4&&q.shape[3]===4));
        }else if(program&&answer==='Passe'&&!selected.some(v=>openingPass(v.exercise)&&v.exercise.h>=10))
          candidates=pool.filter(q=>simplePass(q)&&q.h>=10&&q.shape.every(n=>n>=2&&n<=4));
        if(!candidates.length||!choose(candidates,'discovery','equilibre_ouvertures',true))opening(answer,answer==='Passe');
      }
    }
    if(s===1&&limit>=10){
      if(program){
        for(const [answer,n] of [['1♣',3],['1♦',4]])
          if(!choose(pool.filter(q=>q.theme==='ouv'&&bid(q)===answer&&q.shape[2]===n&&q.shape[3]===n),'discovery','equilibre_ouvertures',true))opening(answer);
      }else{opening('1♣');opening('1♦');}
      const passes=pool.filter(openingPass);
      if(!choose(passes.filter(q=>bad(q)&&due(q)),'weakness','rappel_erreur_aide'))
        choose(passes,'maintenance','equilibre_ouvertures',true);
      for(const lead of ['1♣','1♦']){
        choose(pool.filter(q=>opener(q)===lead&&minorMajor4(q)),'discovery',null,true);
        choose(pool.filter(q=>opener(q)===lead&&minorNotrump(q)),'discovery',null,true);
      }
      for(const lead of ['1♥','1♠'])choose(pool.filter(q=>opener(q)===lead&&majorThree(q)),'discovery',null,true);
      if(selected.length<limit)choose(pool.filter(q=>q.theme==='majeur'&&!majorSupport(q)&&q.difficulty<=2),'discovery',null,true);
    }
    // Garantie de découverte et d'entretien, avant les quotas indicatifs.
    if(s>=2){
      // Une erreur récente mérite une réponse ciblée sans prendre toute la séance.
      if(selected.length<limit&&buckets.weakness<quotas[2]){
        const recallLimit=profile==='weak'?2:1;
        for(let i=0;i<recallLimit&&selected.length<limit&&repeatedFamilies<Math.max(1,repeatBudget);i++)
          if(!choose(pool.filter(q=>due(q)&&bad(q)),'weakness','rappel_erreur_aide'))break;
      }

      // One early introduction after real error recalls, before generic objectives.
      // A new concept may be introduced only once per lesson by this reservation.
      if(accelerated&&s<20&&selected.length<limit-2){
        choose(pool.filter(q=>calendarEarly.has(q.id)&&ahead(q)&&novelFamily(q)&&!concepts[mOf(q).concept]),'discovery',null,true);
      }
      // The late discovery is subordinate to explicit error recalls. It takes at
      // most one of the ten existing slots, with all native quotas still active.
      if(lateCoverage.length&&selected.length<limit-2)
        choose(lateCoverage.filter(q=>!concepts[mOf(q).concept]),'discovery',null,true);

      // V24: give a single introduction of Gambling a spaced contrast, not
      // three nearly identical follow-ups in the next lesson. Native pool only.
      if(program&&s>=59&&s<65&&solidRecent&&selected.length<limit-2){
        const c='sa.gambling',history=e.localHistory.get(c)||[];
        if(history.length&&new Set(history.map(r=>r.session)).size===1&&s-(e.lastConcept[c]??s)>=5){
          const options=pool.filter(q=>mOf(q).concept===c&&novelFamily(q));
          choose(options,'maintenance',null,true);
        }
      }
      // V20: protect distributed practice even when advanced objectives take
      // six slots. Revisit a concept taught in just one previous lesson,
      // using an eligible new family, rather than a second basic opening.
      if(program&&s>=55&&s<65&&profile==='strong'&&solidRecent&&selected.length<limit-2){
        const debts=[];
        for(const [c,history] of e.localHistory){
          const sessions=new Set(history.map(r=>r.session));
          if(sessions.size!==1||s-history.at(-1).session<5||concepts[c])continue;
          const options=pool.filter(q=>mOf(q).concept===c&&novelFamily(q));
          const fallback=pool.filter(q=>mOf(q).concept===c&&oldFamily(q)>=5&&!weak(q));
          if(options.length||fallback.length)debts.push({c,age:s-history.at(-1).session,options:options.length?options:fallback});
        }
        debts.sort((a,b)=>b.age-a.age||a.c.localeCompare(b.c));
        for(const debt of debts)if(choose(debt.options,'maintenance',null,true))break;
      }

      // V22: one distributed-practice slot for a fragile learner, after explicit
      // error recalls and late discovery, before the thematic fill. A second
      // exposure is not proof of mastery. Never widen the eligible pool.
      if(program&&s>=30&&s<65&&profile==='weak'&&selected.length<limit-2){
        const debts=[];
        for(const [c,history] of e.localHistory){
          const last=history.at(-1), age=s-last.session-1;
          if(new Set(history.map(r=>r.session)).size!==1||age<3||concepts[c])continue;
          const target=Math.min(3,e.localTargets.get(c)||1);
          const options=pool.filter(q=>mOf(q).concept===c&&q.difficulty<=3&&novelFamily(q));
          if(options.length)debts.push({c,age,weak:history.every(r=>r.weak),options:options.filter(q=>q.difficulty<=target),fallback:options});
        }
        debts.sort((a,b)=>Number(b.weak)-Number(a.weak)||b.age-a.age||a.c.localeCompare(b.c));
        for(const debt of debts){
          const cat=debt.weak?'weakness':'maintenance';
          if(choose(debt.options,cat,null,true)||choose(debt.fallback,cat,null,true))break;
        }
      }

      // Retry persistent unresolved errors using a different eligible family.
      const sustained=(state.journal||[]).filter(ev=>ev.mode==='parcours'&&ev.session>s-15&&ev.session<=s);
      const persistent=sustained.length===15&&sustained.every(ev=>ev.answers.length===10)&&sustained.reduce((n,ev)=>n+ev.answers.filter(weakAnswer).length,0)>=83;
      if(program&&s>=20&&s<65&&profile==='weak'&&persistent&&selected.length<limit-2){
        const debts=[];
        for(const [c,history] of e.localHistory){
          const last=history.at(-1), age=s-last.session-1;
          if(age<3||concepts[c]||!last.weak||last.skipped)continue;
          const lastClean=history.findLastIndex(a=>!a.weak);
          const failures=history.slice(lastClean+1).filter(a=>a.weak&&!a.skipped);
          if(failures.length<2)continue;
          const options=pool.filter(q=>mOf(q).concept===c&&q.difficulty<=Math.min(3,e.localTargets.get(c)||1));
          const novel=options.filter(novelFamily);
          const cards=novel.length?novel:[];
          if(cards.length)debts.push({c,age,cards,failures:failures.length});
        }
        debts.sort((a,b)=>b.age-a.age||b.failures-a.failures||a.c.localeCompare(b.c));
        for(const debt of debts)if(choose(debt.cards,'weakness',null,true))break;
      }
      // A two-weak double is not taught completely by minimal answers alone.
      // Retry the contrast only after the two introductory exposures required
      // by the catalogue; no same-session unlock and no eligibility bypass.
      if(program&&s>=23&&s<=27&&selected.length<limit-2&&
         ![...(e.seen.get('contre.deux_faible')||[])].some(id=>exercises.some(q=>q.id===id&&bid(q)==='2SA'))){
        choose(pool.filter(q=>mOf(q).concept==='contre.deux_faible'&&bid(q)==='2SA'&&q.difficulty===3),null,null,true);
      }
      // A missed Rubensohl introduction otherwise waits until S65 and leaves
      // its continuation inaccessible (two distinct introduction IDs required).
      // Retry the notion in a different eligible situation, not the same card.
      if(program&&s>=43&&s<=47&&e.seen.get('rubensohl.init')?.size===1&&
         !selected.some(v=>mOf(v.exercise).concept==='rubensohl.init')&&selected.length<limit-2){
        choose(pool.filter(q=>mOf(q).concept==='rubensohl.init'&&fresh(q)&&novelFamily(q)),null,null,true);
      }
      if(v23Bridge.length&&selected.length<limit-2)
        choose(pool.filter(q=>v23Bridge.includes(q.id)&&!e.seen.has(mOf(q).concept)),null,'transition_v23',true);
      if(program){
        // Native choose() still enforces ID/family diversity, opening Passe
        // caps, local difficulty and scoring. Explicit error recall above wins.
        if(s===33&&v25Focus.length&&selected.length<limit-2)choose(pool.filter(q=>v25Extra.includes(q.id)&&!e.seen.has(mOf(q).concept)),null,null,true);
        if(s===36&&solidRecent&&selected.length<limit-2)choose(pool.filter(q=>q.id==='SEF-Q400-D-009'&&!e.seen.has(mOf(q).concept)),null,null,true);
        if(s===45&&solidRecent&&selected.length<limit-2)choose(pool.filter(q=>v25Extra.includes(q.id)&&!e.seen.has(mOf(q).concept)),null,null,true);
        if(s>=55&&s<64&&solidRecent&&selected.length<limit-2){
          const c='chelem.splinter.variante',h=e.localHistory.get(c)||[];
          if(h.length&&s-h.at(-1).session>=4){
            const distinct=pool.filter(q=>mOf(q).concept===c&&novelFamily(q));
            if(distinct.length)choose(distinct,null,null,true);
            else if(new Set(h.map(r=>r.session)).size===1)choose(pool.filter(q=>mOf(q).concept===c&&oldFamily(q)>=4),null,null,true);
          }
        }
        // V26: theme-first reserve, after explicit error recall and existing introductory bridges.
        if(s===64&&solidRecent&&selected.length<limit-2){
          const c='chelem.blackwood.suite',proofs=e.proofs.get(c)||[];
          if(e.seen.has(c)&&new Set(proofs.map(p=>p.session)).size<2){
            const choices=pool.filter(q=>mOf(q).concept===c&&oldConcept(q)>=5&&!ids.has(q.id));
            if(!choose(choices.filter(novelFamily),'maintenance',null,true))choose(choices,'maintenance',null,true);
          }
        }
        for(const group of v28Groups){
          if(selected.length>=limit-4)break;
          if(!selected.some(v=>group.includes(v.exercise.id)))choose(pool.filter(q=>group.includes(q.id)&&!ids.has(q.id)),null,null,true);
        }
        // V27: explicitly select contrasts and prerequisite bridges, still from the native pool.
        if(v27Focus.length){
          const reserved={13:[['SEF-PN26-M1-011'],['SEF-Q400-B-096','SEF-V482-001'],['SEF-Q26-M2-006','SEF-PN26-M1-012']],14:[['SEF-Q400-B-047','SEF-L37-004']],15:[['SEF-Q400-B-049','SEF-V482-003']],24:[['SEF-L25-001'],['SEF-L25-004']],25:[['SEF-L25-003'],['SEF-Q685-B-057']],26:[['SEF-L25-002','SEF-Q685-B-056'],['SEF-L25-006','SEF-Q685-B-059'],['V2-M2-040','SEF-Q685-B-058'],['SEF-Q685-B-036','SEF-Q685-B-033'],['SEF-Q685-B-044','V2-M2-037'],['SEF-PN26-M1-017','SEF-Q685-B-047']],30:[['SEF-V4-102-1','V2-M6-011','SEF-Q685-B-155']],31:[['SEF-V4-107-3','SEF-Q685-B-169'],['SEF-V484-014','SEF-V484-013'],['SEF-V484-002','SEF-Q400-B-087'],['SEF-L01-F-02'],['SEF-Q400-B-086']],34:[['SEF-V45-007','SEF-Q400-D-031'],['V1-M5-004'],['SEF-Q400-D-032']],35:[['SEF-V45-008','V2-M6-019'],['SEF-V475-007','SEF-Q685-D-165']],45:[['V1-M4-004']],46:[['V1-M4-005'],['V1-M4-003']],47:[['V1-M4-004','V1-M4-003','V1-M4-005']],48:[['V2-M5-038','SEF-L09-029'],['V2-M5-037','SEF-L19-004']]}[s]||[];
          for(const group of (s===47&&v28Groups.length?[]:reserved)){
            if(selected.length>=limit-(s===26?3:4))break;
            if(!selected.some(v=>group.includes(v.exercise.id)))choose(pool.filter(q=>group.includes(q.id)&&!ids.has(q.id)),null,null,true);
          }
          if([63,64].includes(s)){
            const c='michaels.reveil',p=e.proofs.get(c)||[];
            if(new Set(p.map(x=>x.session)).size<2&&selected.length<limit-2)choose(pool.filter(q=>mOf(q).concept===c&&novelFamily(q)&&q.id==='SEF-V44-060'),'maintenance',null,true);
          }
          if(s===64){
            const c='chelem.quantitatif.suite',proofs=e.proofs.get(c)||[];
            if(new Set(proofs.map(p=>p.session)).size<2&&selected.length<limit-2)choose(pool.filter(q=>mOf(q).concept===c&&novelFamily(q)), 'maintenance',null,true);
          }
        }
        if(v26Focus.length){
          const precise=q=>v26Focus.includes(mOf(q).concept)&&(![21,22].includes(s)||q.difficulty<=2&&mOf(q).stage===0&&(s===21?bid(q)==='Passe':bid(q)!=='Passe'))&&(s!==54||q.auction.length>0)&&!(s===26&&/iBridge/i.test(q.explain));
          const count=()=>selected.filter(v=>precise(v.exercise)).length;
          const distinct=q=>!ids.has(q.id)&&!families.has(family(q))&&!selected.some(v=>decision(q)&&decision(v.exercise)===decision(q));
          const nonrecent=q=>{const p=lastDecision.get(decision(q));return !p||p.weak||s-p.session>3;};
          const target=[21,22].includes(s)?1:s===45?1:s===54?3:s===62?2:s===26?3:4;
          // After a first lesson on Gambling, explicitly work the responder, not another opening.
          if(s===54){
            for(const answer of ['Passe','4♣']){
              if(selected.length>=limit-4)break;
              const choices=pool.filter(q=>precise(q)&&q.auction[0].startsWith('Partenaire : 3SA')&&bid(q)===answer&&distinct(q));
              if(!choose(choices.filter(novelFamily),null,null,true))choose(choices,null,null,true);
            }
          }
          if(s===62){for(const prefix of ['rubensohl.','competitif.truscott'])if(selected.length<limit-4)choose(pool.filter(q=>precise(q)&&mOf(q).concept.startsWith(prefix)&&distinct(q)&&novelFamily(q)&&nonrecent(q)&&(prefix==='competitif.truscott'?bid(q)==='2SA':mOf(q).concept!=='rubensohl.naturel')),null,null,true);}
          if(s===23){for(const answer of ['Contre','1SA'])if(selected.length<limit-4)choose(pool.filter(q=>precise(q)&&bid(q)===answer&&distinct(q)&&novelFamily(q)&&nonrecent(q)),null,null,true);}
          while(count()<target&&selected.length<limit-4){
            const candidates=pool.filter(q=>precise(q)&&distinct(q)&&novelFamily(q)&&(s===54||nonrecent(q))&&!(s===23&&selected.some(v=>precise(v.exercise)&&bid(v.exercise)===bid(q))));
            if(!choose(candidates,null,null,true))break;
          }
        }
        let activeGroups=program.g.filter(g=>!/^report_S/.test(g[2])&&['objectif','transition','réinvestissement','transfert'].includes(g[0]));
        if(v25Focus.length){
          // Prefer the actual stated lesson aim, not a recently completed introductory group.
          const byId=new Map(exercises.map(q=>[q.id,q]));
          // Keep existing proof groups except repeat of introductory Michaels in quantitative lesson.
          if(s===47)activeGroups=activeGroups.filter(g=>!g[1].every(id=>byId.has(id)&&mOf(byId.get(id)).concept==='michaels.defense'));
          if(s===49)activeGroups=activeGroups.map(g=>g[1].some(id=>byId.has(id)&&mOf(byId.get(id)).concept==='chelem.cles')?[g[0],g[1].filter(id=>['SEF-V45-050','SEF-V45-055','SEF-V45-051'].includes(id)),g[2]]:g);
          if(s===35)activeGroups=activeGroups.filter(g=>!g[1].every(id=>byId.has(id)&&mOf(byId.get(id)).concept==='fortes.redemande'));
 
        }
        // S60: keep the positive/negative opening contrast, then respond or
        // compete over a two-bid. Avoid a second isomorphic opening ahead of
        // the intended wake-up and counter decisions.
        if(s===59&&profile==='strong'&&solidRecent&&activeGroups.length===10){
          const groups=activeGroups.slice();activeGroups.splice(0,10,...[0,1,8,3,4,6,7,9,2,5].map(i=>groups[i]));
        }
        if(s===64&&profile==='strong'){
          // S65: mixed synthesis of already encountered eligible concepts.
          const areas=[['second.bicolore_cher','red.bicolore_cher','forcing.base','forcing.quatrieme.suite'],
            ['roudi.suite','drury.suite','forcing.troisieme.suite'],
            ['sa1.stayman.contre','sa1.texas.contre','sa2.stayman.suite'],
            ['multilandy.choix','multilandy.reponse','rubensohl.naturel','michaels.defense'],
            ['chelem.blackwood.suite','chelem.blackwood.dame_rois','chelem.quantitatif.suite','chelem.splinter.variante']];
          for(const area of areas){if(selected.length>=limit-3)break;
            choose(pool.filter(q=>area.includes(mOf(q).concept)&&e.seen.has(mOf(q).concept)&&!concepts[mOf(q).concept]&&oldConcept(q)>=2&&q.difficulty>=3),null,null,true);
          }
        }
        const focusWindow=s>=5&&s<20;
        const advancedFocus=s>=20&&s<64&&profile==='strong'&&solidRecent;
        const goalLimit=focusWindow?(profile==='weak'?4:profile==='middle'?6:7):(advancedFocus?6:profile==='weak'?3:profile==='middle'?4:5);
        // One explicit bridge to the next lesson; prerequisites still enforced.
        if(s===10){const alternatives=pool.filter(q=>mOf(q).concept==='fit.2sa'&&bid(q)==='2SA'&&fresh(q)&&novelFamily(q)); if(e.seen.has('fit.2sa')){if(!choose(alternatives,null,null,true))choose(pool.filter(q=>q.id==='SEF-PN26-M1-022'),null,null,true);}else choose(pool.filter(q=>q.id==='SEF-PN26-M1-022'),null,null,true);}
        // V39: reserve actual decisions before a generic group fills the deck.
        // The native pool, independent-family checks and error recalls remain in force.
        if(options.v39EarlyReview!==false&&[6,7,10].includes(s)){
          const preferenceIds=['SEF-V412-006','SEF-V413-001','SEF-V418-001','SEF-V420-006'];
          const priorities=s===6?[
            q=>lessonGoals.has(q.id)&&mOf(q).concept==='sa1.stayman.reponse'&&bid(q)==='2♦',
            q=>lessonGoals.has(q.id)&&mOf(q).concept==='sa1.stayman.reponse'&&/^2[♥♠]$/.test(bid(q))
          ]:s===7?[
            q=>lessonGoals.has(q.id)&&mOf(q).concept==='sa1.stayman.suite'&&/^4[♥♠]$/.test(bid(q)),
            q=>lessonGoals.has(q.id)&&mOf(q).concept==='sa1.stayman.suite'&&/^(2SA|3SA)$/.test(bid(q))
          ]:[q=>preferenceIds.includes(q.id)];
          for(const match of priorities){
            if(selected.length>=goalLimit)break;
            if(!selected.some(v=>match(v.exercise)))
              choose(pool.filter(q=>match(q)&&!calendarEarly.has(q.id)&&q.difficulty<=3&&novelFamily(q)),null,null,true);
          }
        }
        // S12: teach opposing decisions, not several copies of a refusal.
        if(s===11){
          const slots=[
            q=>q.id==='SEF-V4-009-1',q=>q.id==='SEF-V4-010-1',
            q=>mOf(q).concept==='fit.2sa'&&bid(q)==='2SA',
            q=>mOf(q).concept==='fit.2sa.suite'&&/^3[♥♠]$/.test(bid(q)),
            q=>mOf(q).concept==='fit.2sa.suite'&&/^4[♥♠]$/.test(bid(q))
          ];
          for(const match of slots){
            if(selected.length>=goalLimit)break;
            if(!selected.some(v=>match(v.exercise)))choose(pool.filter(q=>lessonGoals.has(q.id)&&match(q)&&(!(s===36||s===37)||oldFamily(q)>1)&&(![21,35].includes(s)||!previous[q.id]||previous[q.id].lastSession<s)&&(!v25Focus.length||v25Focus.includes(c(q))||!e.seen.has(c(q)))&&!(v25Focus.length&&s===35&&c(q)==='fortes.redemande'&&bid(q)==='2SA'&&selected.some(v=>c(v.exercise)==='fortes.redemande'))),null,null,true);
          }
        }
        // V25: separate the introductory code from the later key-count practice.
        if(v25Focus.length){
          const slotIds={
            33:[['SEF-V45-006','SEF-Q400-D-027','SEF-Q685-D-019'],['SEF-Q400-D-028'],['SEF-V45-010','SEF-Q400-D-029','SEF-Q685-D-021'],['SEF-V45-011'],['SEF-V45-012'],['SEF-Q685-D-024','SEF-V475-001']],
            34:[['SEF-Q400-D-032','SEF-Q685-D-162','V1-M5-003'],['V1-M5-004']],
            35:[['SEF-Q685-D-031','SEF-Q400-D-034'],['SEF-Q400-D-033'],['SEF-V475-010','SEF-Q685-D-166'],['SEF-V486-025','SEF-Q685-D-168'],['SEF-V45-008','V2-M6-019','SEF-Q685-D-163'],['SEF-V475-007','SEF-Q685-D-165']],
            37:[['SEF-Q26-M6-002','SEF-Q400-D-008'],['SEF-Q400-D-010'],['SEF-Q400-D-012','SEF-V480-003'],['SEF-Q400-D-013','SEF-Q685-D-010']],
            38:[['SEF-L17-002','SEF-Q685-D-145'],['SEF-L17-003','SEF-Q685-D-146'],['SEF-L17-005','SEF-Q685-D-147'],['SEF-V480-002','SEF-V480-008'],['SEF-V480-005','SEF-Q685-D-150','SEF-V480-015'],['SEF-V480-010','SEF-Q685-D-149']],
            47:[['SEF-Q400-D-073'],['SEF-L40-002','SEF-Q685-D-135']],
            49:[['SEF-V45-050'],['SEF-V45-055'],['SEF-Q400-D-079','SEF-Q26-M6-009'],['SEF-Q400-D-080','SEF-Q26-M6-010'],['SEF-Q400-D-093']],
            50:[['SEF-V45-054','SEF-Q400-D-086'],['SEF-PN26-M1-036','SEF-Q400-D-089','SEF-Q685-D-101'],['V1-M6-002']]
          }[s]||[];
          for(const keys of slotIds){if(selected.length>=limit-3)break;
            if(!selected.some(v=>keys.includes(v.exercise.id)))choose(pool.filter(q=>keys.includes(q.id)),null,null,true);
          }
        }
        // V21: targeted contrasts, only for sustained independent success.
        if(advancedFocus){
          const c=q=>mOf(q).concept;
          const is=(concept,answer)=>q=>c(q)===concept&&bid(q)===answer;
          const id=(...keys)=>q=>keys.includes(q.id);
          const slots={
            20:[id('SEF-Q400-C-067'),id('SEF-Q400-C-069'),id('SEF-Q685-C-097')],
            21:[id('SEF-V3-094-1'),id('SEF-Q685-C-095','SEF-V3-091-1'),id('SEF-Q685-C-163','SEF-V3-095-1'),is('barrage.reponse','Passe'),is('barrage.reponse','3♥')],
            22:[is('barrage.reponse','2SA'),q=>c(q)==='barrage.reponse'&&/^4[♥♠]$/.test(bid(q)),q=>c(q)==='barrage.reponse'&&/^3[♦♥]$/.test(bid(q))],
            33:[id('SEF-V45-005','SEF-V45-006','SEF-Q685-D-018'),id('SEF-V45-009','SEF-Q400-D-028'),id('SEF-V45-010'),id('SEF-V45-011'),id('SEF-V45-012')],
            41:[id('SEF-V479-001','SEF-V479-002','SEF-Q400-D-048'),id('SEF-V479-003','SEF-Q400-D-049'),id('SEF-V479-007'),id('SEF-L14-001','SEF-Q26-M2-023'),id('SEF-V486-021')],
            35:[id('SEF-V486-023','SEF-Q400-D-034','SEF-Q685-D-031'),id('SEF-Q400-D-033'),id('SEF-Q400-D-031','SEF-V45-007'),id('SEF-Q685-D-162','V1-M5-003','SEF-Q400-D-032'),id('SEF-Q400-D-003')],
            36:[id('SEF-Q400-D-002'),id('SEF-Q400-D-006'),id('SEF-Q400-D-005'),id('SEF-L17-001')],
            37:[id('SEF-Q685-D-141'),id('SEF-Q26-M6-002','SEF-Q400-D-008'),id('SEF-Q400-D-009'),id('SEF-Q685-D-004','SEF-L17-004'),id('SEF-Q685-D-005','SEF-Q400-D-004')],
            42:[id('SEF-V481-013')],
            43:[is('rubensohl.reponse','3♣'),is('rubensohl.reponse','3♦'),is('rubensohl.reponse','3♠'),is('rubensohl.reponse','3SA'),is('rubensohl.reponse','3♥')],
            53:[id('SEF-Q685-D-032'),id('SEF-L27-004'),id('SEF-Q26-M2-014'),id('SEF-Q400-D-038'),id('V2-M1-013'),id('V2-M1-014')]
          }[s]||[];
          for(const match of slots){
            if(selected.length>=goalLimit)break;
            if(!selected.some(v=>match(v.exercise)))choose(pool.filter(q=>lessonGoals.has(q.id)&&match(q)&&(!(s===36||s===37)||oldFamily(q)>1)&&(![21,35].includes(s)||!previous[q.id]||previous[q.id].lastSession<s)&&(!v25Focus.length||v25Focus.includes(c(q))||!e.seen.has(c(q)))&&!(v25Focus.length&&s===35&&c(q)==='fortes.redemande'&&bid(q)==='2SA'&&selected.some(v=>c(v.exercise)==='fortes.redemande'))),null,null,true);
          }
        }
        let goalCount=selected.filter(v=>activeGroups.some(g=>g[1].includes(v.exercise.id))).length;
        const eligibleFor=g=>pool.filter(q=>g[1].includes(q.id));
        const countGroup=g=>selected.filter(v=>g[1].includes(v.exercise.id)).length;
        // A group never consumes the entire deck just because it has many IDs.
        for(let pass=0;pass<((focusWindow||advancedFocus)?4:2)&&goalCount<goalLimit;pass++){
          for(const g of activeGroups){
            if(selected.length>=limit||goalCount>=goalLimit)break;
            if(countGroup(g)>pass)continue;
            if(g[2]==='apres_trois_cas'&&selected.filter(v=>metadata(v.exercise).concept==='sa1.stayman.reponse').length<3)continue;
            // S25: actual Truscott before negative examples, within native eligibility.
            const group=eligibleFor(g);
            const positiveTruscott=q=>mOf(q).concept==='competitif.truscott'&&bid(q)==='2SA'&&['1♥','1♠'].includes(opener(q));
            if(s===24&&g[1].includes('SEF-V413-012')&&!selected.some(v=>positiveTruscott(v.exercise))&&
                choose(group.filter(positiveTruscott),null,null,true)){goalCount++;continue;}
            // Start the contrast with a confirmed major fit.
            if(s===27&&group.some(q=>mOf(q).concept==='sa2.texas.suite')&&
                !selected.some(v=>mOf(v.exercise).concept==='sa2.texas.suite'&&['4♥','4♠'].includes(bid(v.exercise)))&&
                choose(group.filter(q=>mOf(q).concept==='sa2.texas.suite'&&['4♥','4♠'].includes(bid(q))),null,null,true)){goalCount++;continue;}
            // S28: prefer the opposite conclusion once the same lesson has
            // already provided an example of a confirmed fit.
            if(s===27&&group.some(q=>mOf(q).concept==='sa2.texas.suite')&&
                selected.some(v=>mOf(v.exercise).concept==='sa2.texas.suite'&&bid(v.exercise)!=='Passe')&&
                !selected.some(v=>mOf(v.exercise).concept==='sa2.texas.suite'&&bid(v.exercise)==='Passe')&&
                choose(group.filter(q=>mOf(q).concept==='sa2.texas.suite'&&bid(q)==='Passe'),null,null,true)){goalCount++;continue;}
            const contrastGroup=advancedFocus&&[21,35,36,37,43,53].includes(s)?group.filter(q=>(!(s===36||s===37)||oldFamily(q)>1)&&(![21,35].includes(s)||!previous[q.id]||previous[q.id].lastSession<s)&&!selected.some(v=>mOf(v.exercise).concept===mOf(q).concept&&bid(v.exercise)===bid(q)&&opener(v.exercise)===opener(q))):group;
            const localDistinct=q=>!selected.some(v=>decision(q)&&decision(v.exercise)===decision(q));
            const groupHasNovel=contrastGroup.some(q=>!ids.has(q.id)&&!families.has(family(q))&&localDistinct(q));
            const otherGoal=pool.some(q=>lessonGoals.has(q.id)&&!ids.has(q.id)&&!families.has(family(q))&&localDistinct(q));
            if(s>=10&&solidRecent&&!groupHasNovel&&otherGoal&&contrastGroup.length&&contrastGroup.every(q=>(e.seen.has(mOf(q).concept)||concepts[mOf(q).concept])&&!weak(q)))continue;
            if(s>=10&&solidRecent&&contrastGroup.length&&contrastGroup.every(q=>e.seen.has(mOf(q).concept)&&!weak(q))){
              const recent=q=>{const k=decision(q),p=lastDecision.get(k),ex=latestExact.get(q.id);return !!k&&(selected.some(v=>decision(v.exercise)===k)||p&&!p.weak&&s-p.session<=3||ex&&!ex.weak);};
              const free=q=>!ids.has(q.id)&&!families.has(family(q));
              const ready=contrastGroup.filter(free);
              const other=pool.some(q=>lessonGoals.has(q.id)&&free(q)&&!recent(q));
              const needsProof=q=>!concepts[mOf(q).concept]&&new Set((e.proofs.get(mOf(q).concept)||[]).map(p=>p.session)).size<2&&oldConcept(q)>=3;
              if(ready.length&&ready.every(q=>recent(q)&&!needsProof(q))&&other)continue;
            }
            if(choose(contrastGroup,null,null,true))goalCount++;
          }
        }
        // V24: before unrelated recoveries, try remaining distinct current-theme objectives.
        if(s>=10&&solidRecent&&selected.length<limit-2){
          const recent=q=>{const k=decision(q),p=lastDecision.get(k),ex=latestExact.get(q.id);return !!k&&(selected.some(v=>decision(v.exercise)===k)||p&&!p.weak&&s-p.session<=3||ex&&!ex.weak);};
          let count=selected.filter(v=>lessonGoals.has(v.exercise.id)).length;
          const target=Math.min(goalLimit,lessonGoals.size);
          while(count<target&&selected.length<limit-2){
            const candidates=pool.filter(q=>lessonGoals.has(q.id)&&!recent(q)&&!ids.has(q.id)&&!families.has(family(q))&&!(v25Focus.length&&s===49&&mOf(q).concept==='chelem.cles'&&selected.filter(v=>mOf(v.exercise).concept==='chelem.cles').length>=2));
            if(!choose(candidates,null,null,true))break;
            count++;
          }
        }
        // V25: add a different decision in the lesson theme before unrelated maintenance.
        if(v25Focus.length){
          if(s===47&&selected.length<limit-2&&!selected.some(v=>mOf(v.exercise).concept==='michaels.defense'))choose(pool.filter(q=>mOf(q).concept==='michaels.defense'&&oldConcept(q)>=1&&new Set((e.proofs.get(mOf(q).concept)||[]).map(p=>p.session)).size<2),null,null,true);
          const recent=q=>{const k=decision(q),p=lastDecision.get(k),ex=latestExact.get(q.id);return !!k&&(selected.some(v=>decision(v.exercise)===k)||p&&!p.weak&&s-p.session<=3||ex&&!ex.weak);};
          const inFocus=q=>v25Focus.includes(mOf(q).concept);
          while(selected.filter(v=>inFocus(v.exercise)).length<6&&selected.length<limit-2){
            const candidates=pool.filter(q=>inFocus(q)&&!recent(q)&&novelFamily(q)&&!ids.has(q.id)&&!families.has(family(q))&&!(s===49&&mOf(q).concept==='chelem.cles'&&selected.filter(v=>mOf(v.exercise).concept==='chelem.cles').length>=2));
            if(!choose(candidates,null,null,true))break;
          }
        }
        // Distinguish a direct 5SA quantitative from Blackwood continuations.
        // After the core S53 objectives, retry this simple threshold only if
        // the native catalogue prerequisites allow it. Never add a question.
        if(s>=52&&s<=56&&selected.length<limit-2&&
          ![...(e.seen.get('chelem.quantitatif')||[])].some(id=>exercises.some(q=>q.id===id&&bid(q)==='5SA'))&&
          !selected.some(v=>mOf(v.exercise).concept==='chelem.quantitatif'&&bid(v.exercise)==='5SA')){
          choose(pool.filter(q=>mOf(q).concept==='chelem.quantitatif'&&bid(q)==='5SA'&&q.difficulty===3),null,null,true);
        }
        // At most two explicit previous-lesson recoveries; missing prerequisites
        // remain missing, and no same-session answer can unlock a question.
        const pending=pastProgram.flatMap(p=>p.g.filter(g=>(g[0]==='objectif'||g[0]==='transition')&&(!v47CalendarEnabled(options)||!/^report_S/.test(g[2])))).reverse();
        let recovered=0;
        for(const g of pending){
          if(selected.length>=limit-2||recovered>=2)break;
          if(g[1].some(id=>previous[id]))continue;
          if(choose(eligibleFor(g).filter(q=>!e.seen.has(mOf(q).concept)),null,null,true))recovered++;
        }
        const recallIds=new Set(program.g.filter(g=>g[0]==='rappel').flatMap(g=>g[1]));
        if(selected.length<limit-1){
          // Bridge from an older SA decision to the current forcing sequence:
          // find the right contract from the partner's answer, not the convention's name.
          const bridge=pool.filter(q=>mOf(q).concept==='sa1.stayman.suite'&&e.seen.has(mOf(q).concept)&&!concepts[mOf(q).concept]&&oldConcept(q)>=12&&novelFamily(q));
          if(!(s>=37&&s<=40&&solidRecent&&choose(bridge,'maintenance',null,true)))choose(pool.filter(q=>recallIds.has(q.id)&&e.seen.has(mOf(q).concept)),null,null,true);
        }
      }
      // Réserver au plus une découverte éligible et un rappel fondamental
      // ancien, après le rappel explicite des erreurs.
      if(s>=20&&s<65){
        const core=new Set(['ouv.passe','ouv.mineure','ouv.majeure','ouv.sa1','mineur.base','majeur.base','majeur.soutien','sa1.seuil','red.base']);
        if(selected.length<limit)choose(pool.filter(q=>core.has(mOf(q).concept)&&e.seen.has(mOf(q).concept)&&oldConcept(q)>=8&&!concepts[mOf(q).concept]),'maintenance',null,true);
        if(selected.length<limit)choose(pool.filter(q=>!e.seen.has(mOf(q).concept)&&!concepts[mOf(q).concept]),'discovery',null,true);
      }
      // One in-session delayed retrieval of a concrete neglected notion,
      // after lesson objectives and explicit remediation; never add a card.
      if(program&&s>=27&&s<65&&selected.length<limit){
        const neglected=new Set(['competitif.spoutnik','sa1.texas.contre','sa1.stayman.contre',
          'forcing.checkback','multilandy.reponse','chelem.splinter','chelem.blackwood.dame_rois',
          'roudi.suite','rubensohl.reponse','sa2.texas_mineur.reponse','second.bicolore_cher',
          'forcing.base','fortes.suite','multilandy.choix','rubensohl.naturel','chelem.splinter.variante','roudi.reponse']);
        const ready=pool.filter(q=>{
          const c=mOf(q).concept,history=e.proofs.get(c)||[];
          return neglected.has(c)&&e.seen.has(c)&&!concepts[c]&&oldConcept(q)>=7&&
            novelFamily(q)&&new Set(history.map(p=>p.session)).size<2;
        });
        // Two special families have no unused elementary card after their
        // introduction. Without a second distant success their level-4
        // contrasts stay locked. Revisit only when native eligibility allows.
        const locked=new Set(['sa1.texas.contre','chelem.blackwood.dame_rois','sa1.stayman.contre','roudi.suite','second.bicolore_cher','forcing.base','chelem.splinter.variante']);
        const contrast=pool.filter(q=>{
          const c=mOf(q).concept,known=e.seen.get(c);
          if(!locked.has(c)||!known||concepts[c]||!novelFamily(q)||oldConcept(q)<3)return false;
          const previousAnswers=new Set(exercises.filter(v=>known.has(v.id)).map(bid));
          return !previousAnswers.has(bid(q));
        });
        const secondProof=pool.filter(q=>{
          const c=mOf(q).concept,known=e.seen.get(c),history=e.proofs.get(c)||[];
          return locked.has(c)&&known&&known.has(q.id)&&!concepts[c]&&oldConcept(q)>=7&&
            new Set(history.map(p=>p.session)).size<2&&
            !pool.some(v=>mOf(v).concept===c&&novelFamily(v));
        });
        const legacy=c=>['sa1.texas.contre','chelem.blackwood.dame_rois'].includes(c);
        if(!choose(contrast.filter(q=>legacy(mOf(q).concept)),'maintenance',null,true)&&
           !choose(secondProof.filter(q=>legacy(mOf(q).concept)),'maintenance',null,true)&&
           !choose(ready,'maintenance',null,true)&&s>=40)
          choose(contrast.filter(q=>!legacy(mOf(q).concept)),'maintenance',null,true);
        // Independent basic exposure, without lowering the native gate.
        if(s>=27&&selected.length<limit-2){
          const cands=pool.filter(q=>['sa1.stayman.contre','roudi.suite','second.bicolore_cher','forcing.base','chelem.splinter.variante'].includes(mOf(q).concept)&&
            !concepts[mOf(q).concept]&&oldConcept(q)>=5&&novelFamily(q)&&
            new Set((e.proofs.get(mOf(q).concept)||[]).map(p=>p.session)).size<2&&e.seen.has(mOf(q).concept));
          if(!choose(cands,'maintenance',null,true)){
            choose(secondProof.filter(q=>!legacy(mOf(q).concept)&&!concepts[mOf(q).concept]),'maintenance',null,true);
          }
        }
      }
      const priorities=sessionPlan.priorityThemes({roadmap:ROADMAP,completed:s,lastTheme:e.lastTheme,eligibleThemes:pool.map(q=>q.theme)});
      for(const [t] of priorities){
        if(selected.length>=limit||themes[t])continue;
        const known=Object.hasOwn(e.lastTheme,t);
        const options=pool.filter(q=>q.theme===t&&(known||mOf(q).stage<=1));
        if(known){
          if(!choose(options.filter(q=>e.seen.has(mOf(q).concept)&&novelFamily(q)),'maintenance',null,true))
            if(!choose(options.filter(novelFamily),null,null,true))
              choose(options,null,null,true);
        }else choose(options,'discovery',null,true);
      }

    }
    if(accelerated&&program&&s>=2){
      const budget=Math.min(2,pace.lookahead);
      for(let i=0;i<budget&&selected.length<limit;i++){
        if(!choose(pool.filter(q=>ahead(q)&&!concepts[mOf(q).concept]&&novelFamily(q)),'discovery',null,true))break;
      }
    }
    const order=['discovery','maintenance','weakness','transfer'];
    while(selected.length<limit){
      const cats=order.slice().sort((a,b)=>(quotas[order.indexOf(b)]-buckets[b])-(quotas[order.indexOf(a)]-buckets[a]));
      let ok=false;
      if(s===1)ok=choose(pool.filter(q=>minorMajor4(q)||minorNotrump(q)||majorThree(q)||q.theme==='majeur'&&!majorSupport(q)),'discovery');
      if(!ok)for(const cat of cats){
        if(choose(pool.filter(q=>classify(q)===cat),cat)){ok=true;break;}
      }
      if(!ok)ok=choose(pool,null,'complement_catalogue');
      if(!ok)break;
    }
    let final=selected;
    if(atomic&&selected.length===10&&limit===10){
      const proposed=atomic.choose({session:s+1,history:state,exercises,metadataById:prerequis.byId,selected,slots:atomicSlots});
      if(proposed){
        const slot=atomicSlots.find(x=>x.index===proposed.index&&x.baseline.id===proposed.oldId);
        const row=slot?.rows.find(x=>x.q.id===proposed.id),old=selected[proposed.index]?.exercise;
        if(row&&old===slot.baseline&&row.q!==old&&row.q.theme===old.theme&&
           row.q.difficulty===old.difficulty&&openingPass(row.q)===openingPass(old)){
          const trial=selected.map((v,i)=>i===proposed.index?{...v,exercise:row.q}:v);
          if(new Set(trial.map(v=>v.exercise.id)).size===10&&new Set(trial.map(v=>family(v.exercise))).size===10&&
             passOrderOK(logicalOrder(trial,state).map(v=>v.exercise),s)){
            final=trial;reportDecision({session:s+1,actualId:row.q.id,atomicChoice:proposed});
          }
        }
      }
    }
    // V39 S1–12: repair missing decisions at identical history, after native
    // selection. Never reserve extra slots or widen the eligible pool.
    // Preserve native error recalls, all existing target contrasts, and the
    // last representative of every active objective group.
    if(program&&s>=1&&s<=10&&final.length===limit&&limit===10&&options.v39EarlyReview!==false){
      const c=q=>mOf(q).concept;
      const is=(concept,re)=>q=>c(q)===concept&&re.test(bid(q));
      const firstSA=q=>c(q)==='sa1.seuil'&&q.auction[0]?.startsWith('Partenaire : 1SA')&&q.shape[0]<4&&q.shape[1]<4;
      const goals={
        2:[['fit insuffisant',is('majeur.soutien',/^Passe$/)],['soutien simple',is('majeur.soutien',/^2[♥♠]$/)],['soutien invitant',is('majeur.soutien',/^3[♥♠]$/)],['2SA fitté',is('fit.2sa',/^2SA$/)]],
        3:[['Passe sur 1SA',q=>firstSA(q)&&bid(q)==='Passe'],['invitation 2SA',q=>firstSA(q)&&bid(q)==='2SA'],['manche 3SA',q=>firstSA(q)&&bid(q)==='3SA'],['ouvreur minimum',q=>q.id==='SEF-EDITORIAL-S4-V16-MIN'],['ouvreur maximum',q=>q.id==='SEF-EDITORIAL-S4-V16-MAX']],
        6:[['Stayman sans majeure',is('sa1.stayman.reponse',/^2♦$/)],['Stayman une majeure',is('sa1.stayman.reponse',/^2[♥♠]$/)]],
        7:[['Stayman conclusion fittée',is('sa1.stayman.suite',/^4[♥♠]$/)],['Stayman conclusion sans fit',is('sa1.stayman.suite',/^(2SA|3SA)$/)]],
        10:[['préférence après bicolore économique',q=>['SEF-V412-006','SEF-V413-001','SEF-V418-001','SEF-V420-006'].includes(q.id)]]
      }[s]||[];
      const activeGroups=program.g.filter(g=>['objectif','transition','réinvestissement','transfert'].includes(g[0])&&!/^report_S/.test(g[2]));
      const safeRecent=q=>{
        const h=e.localHistory.get(c(q))||[];
        return q.difficulty<=2&&h.length&&oldConcept(q)<=3&&
          !h.some(r=>r.weak)&&new Set(h.map(r=>r.session)).size>=2&&new Set(h.map(r=>r.family)).size>=3;
      };
      // The exact decision key preserves the role and sequence; S3 support
      // and S4 natural SA are intentionally suit-independent.
      const k=q=>{
        const a=bid(q),co=c(q);
        if(co==='majeur.soutien')return co+'|'+a.replace(/[♥♠]/,'M');
        if(co==='sa1.seuil'&&firstSA(q))return co+'|initial|'+a;
        if(co==='ouv.sa2')return co+'|'+a;
        return co+'|'+q.auction.join('|')+'|'+a;
      };
      const count=(arr,match)=>arr.filter(v=>match(v.exercise)).length;
      const protectedDonor=v=>v.reason==='rappel_erreur_aide'||v.reason==='renforcement_lacune'||v.reason==='transfert_contexte'||weak(v.exercise)||bad(v.exercise)||due(v.exercise);
      const replace=(label,match,extra=false)=>{
        if(!extra&&count(final,match))return;
        const eligible=pool.filter(q=>match(q)&&(lessonGoals.has(q.id)||s===10)&&!final.some(v=>v.exercise.id===q.id)&&!calendarEarly.has(q.id)&&q.difficulty<=3&&novelFamily(q));
        const donors=final.map((v,i)=>({v,i,q:v.exercise})).filter(({v,q})=>{
          if(protectedDonor(v)||calendarEarly.has(q.id)||goals.some(([,m])=>m(q)&&count(final,m)===1))return false;
          const repeated=count(final,x=>k(x)===k(q))>1;
          const outside=!lessonGoals.has(q.id)&&safeRecent(q);
          return repeated||outside;
        }).sort((a,b)=>Number(lessonGoals.has(a.q.id))-Number(lessonGoals.has(b.q.id))||a.q.difficulty-b.q.difficulty||a.i-b.i);
        for(const d of donors){
          for(const q of eligible.slice().sort((a,b)=>score(b,classify(b))-score(a,classify(a))||a.id.localeCompare(b.id))){
            if(openingPass(q)!==openingPass(d.q)||final.some((v,i)=>i!==d.i&&family(v.exercise)===family(q)))continue;
            const trial=final.map((v,i)=>i===d.i?{exercise:q,kind:fresh(q)?'nouveau':'revision',reason:'contraste_v39'}:v);
            if(activeGroups.some(g=>count(final,x=>g[1].includes(x.id))>0&&!count(trial,x=>g[1].includes(x.id))))continue;
            if(new Set(trial.map(v=>v.exercise.id)).size!==limit||new Set(trial.map(v=>family(v.exercise))).size!==limit)continue;
            if(!passOrderOK(logicalOrder(trial,state).map(v=>v.exercise),s))continue;
            final=trial;reportDecision({session:s+1,v39EarlyReview:true,label,oldId:d.q.id,id:q.id});return;
          }
        }
        reportDecision({session:s+1,v39EarlyReview:true,label,deferred:true,eligible:eligible.length,donors:donors.length});
      };
      for(const [label,match] of goals)replace(label,match);
      if(s===4&&count(final,is('red.base',/.*/))<6)replace('redemande supplémentaire',is('red.base',/.*/),true);
      // S2: the two opening contrasts were intentionally scheduled. Do not
      // delete them or the first natural responses merely to increase novelty.
    }
    // V40 pilot: course S4–S12 only. Prioritize a different reasoning task,
    // not just a different hand. Work at the same native eligibility/history.
    // Keep an actual unresolved mistake; a weak concept alone is too broad.
    if(program&&s>=3&&s<=11&&limit===10&&final.length===limit&&options.v40Relevance!==false&&profile!=='weak'&&!prudent){
      const c=q=>mOf(q).concept;
      const key=q=>{
        const co=c(q),a=bid(q),o=opener(q);
        if(co==='sa1.texas'||co==='sa2.texas'){
          const len=Math.max(q.shape[0],q.shape[1]),hl=q.h+Math.max(0,len-4);
          const band=co==='sa1.texas'?(hl<=7?'partielle':hl<=10?'invitation':'manche'):'manche';
          return co+'|'+band;
        }
        if(co==='sa1.stayman.suite'||co==='sa2.stayman.suite'){
          // No major, one major without fit, and two majors are distinct
          // pieces of information even when the final contract is 3SA.
          const reply=(q.auction||[]).filter(t=>/^Partenaire\s*:/.test(t)).at(-1)?.match(/:\s*([23](?:SA|[♣♦♥♠]))/)?.[1]||'';
          const kind=/^[23]♦$/.test(reply)?'aucune':/^[23][♥♠]$/.test(reply)?'une':/^[23]SA$/.test(reply)?'deux':reply;
          return co+'|'+kind+'|'+a.replace(/[♥♠]/,'M');
        }
        if(co==='red.base'&&a==='1SA')return co+'|regulier|1SA';
        if(co==='red.base'&&a==='2SA')return co+'|regulier|2SA';
        if(co==='mineur.soutien'&&minorSupport(q))return co+'|'+a[0];
        if(co==='majeur.base'&&a==='Passe'&&q.h<5)return co+'|Passe-faible';
        if(co==='ouv.passe')return co+'|'+(q.h<=5?'franc':q.h<=8?'faible':q.h<=10?'limite':'frontiere');
        if(co==='ouv.sa1'||co==='ouv.sa2')return co+'|'+a;
        if(co==='sa1.seuil'&&o==='1SA'&&q.auction.length===1){
          // A threshold or length adjustment is a different reasoning task,
          // not merely another hand with the same obvious answer.
          const five=Math.max(q.shape[2],q.shape[3])>=5;
          if(a==='2SA')return co+'|'+a+'|'+(five?'HL':'H');
          if(a==='Passe')return co+'|'+a+'|'+(q.h===7||five&&q.h===6?'frontiere':five?'HL':'franc');
          return co+'|'+a;
        }
        return decision(q)!=null?co+'|'+decision(q):decisionPattern(q,'v40');
      };
      const repairKey=q=>{
        const a=bid(q),o=opener(q);
        if(c(q)==='majeur.base'&&/^1[♥♠]$/.test(o)&&/^2[♣♦♥]$/.test(a)&&a[1]!==o[1])
          return 'majeur.base|2sur1';
        return key(q);
      };
      const history=new Map(),conceptHistory=new Map(),repairHistory=new Map(),byId=new Map(exercises.map(q=>[q.id,q]));
      for(const ev of state.journal||[]){
        if(ev.mode!=='parcours'||ev.session>s)continue;
        for(const a of ev.answers||[]){
          const q=byId.get(a.id);if(!q)continue;
          const row={n:ev.session,weak:weakAnswer(a),q};
          const k=key(q);if(!history.has(k))history.set(k,[]);history.get(k).push(row);
          repairHistory.set(repairKey(q),row);
          const co=c(q);if(!conceptHistory.has(co))conceptHistory.set(co,[]);conceptHistory.get(co).push(row);
        }
      }
      const last=k=>history.get(k)?.at(-1);
      const unresolved=q=>!!last(key(q))?.weak||bad(q);
      const recentSuccess=q=>{const x=last(key(q));return !!x&&!x.weak&&s-x.n<4;};
      const soundConcept=q=>{const h=conceptHistory.get(c(q))||[],i=h.findLastIndex(x=>x.weak),clean=h.slice(i+1);
        return new Set(clean.map(x=>family(x.q))).size>=2&&new Set(clean.map(x=>x.n)).size>=2;};
      const basic=q=>q.difficulty<=2&&/^(ouv\.|mineur\.|majeur\.|sa1\.seuil$)/.test(c(q));
      const trivial=q=>q.difficulty===1&&bid(q)==='Passe'&&q.h<=5;
      const explicit=v=>v.reason==='rappel_erreur_aide'&&bad(v.exercise);
      const repairRelevant=q=>repairHistory.get(repairKey(q))?.weak&&
        !final.some(v=>repairKey(v.exercise)===repairKey(q));
      const goals=program.g.filter(g=>['objectif','transition','réinvestissement','transfert'].includes(g[0])&&!/^report_S/.test(g[2]));
      const goalKeys=new Set(exercises.filter(q=>lessonGoals.has(q.id)).map(key));
      const goal=q=>lessonGoals.has(q.id)||goalKeys.has(key(q))||(s===10&&['SEF-V412-006','SEF-V413-001','SEF-V418-001','SEF-V420-006'].includes(q.id));
      const hasGoal=(arr,g)=>arr.some(v=>g[1].includes(v.exercise.id));
      const countKey=(arr,k)=>arr.filter(v=>key(v.exercise)===k).length;
      const penalty=v=>{
        const q=v.exercise,k=key(q);
        if(explicit(v)||unresolved(q))return 0;
        const duplicate=countKey(final,k)>1;
        const oldBasic=basic(q)&&(recentSuccess(q)||soundConcept(q)||trivial(q));
        // A planned transition to 2SA isn't a reason to repeat an already
        // mastered opening; its role is different from answering 2SA.
        const staleOpening=s>=3&&q.theme==='ouv'&&recentSuccess(q);
        return (duplicate?600:0)+(!goal(q)?220:0)+(oldBasic?160:0)+(staleOpening?320:0)+(trivial(q)&&!goal(q)?100:0);
      };
      for(let round=0;round<6;round++){
        const donors=final.map((v,i)=>({v,i,p:penalty(v)})).filter(x=>x.p>=380).sort((a,b)=>b.p-a.p||a.i-b.i);
        let changed=false;
        for(const {v,i,p} of donors){
          const old=v.exercise;
          const alternatives=pool.filter(q=>(goal(q)||repairRelevant(q))&&!calendarEarly.has(q.id)&&!final.some(x=>x.exercise.id===q.id||family(x.exercise)===family(q))&&
            !countKey(final,key(q))&&fresh(q)&&novelFamily(q)&&(!recentSuccess(q)||repairRelevant(q))&&(!unresolved(q)||repairRelevant(q))&&q.difficulty<=3&&(!trivial(q)||!basic(q)));
          alternatives.sort((a,b)=>(v.reason==='renforcement_lacune'?Number(!!repairRelevant(b))-Number(!!repairRelevant(a)):0)||Number(lessonGoals.has(b.id))-Number(lessonGoals.has(a.id))||Number(e.seen.has(c(a)))-Number(e.seen.has(c(b)))||score(b,classify(b))-score(a,classify(a))||a.id.localeCompare(b.id));
          for(const q of alternatives){
            // Preserve a distinct explicit learning decision except if it is
            // an already successful opening transition or a stale basic recall.
            const trial=final.map((x,j)=>i===j?{exercise:q,kind:repairRelevant(q)?'revision':'nouveau',reason:repairRelevant(q)?'rappel_transfert_v40':'pertinence_v40'}:x);
            if(goals.some(g=>hasGoal(final,g)&&!hasGoal(trial,g)&&!g[1].some(id=>byId.has(id)&&key(byId.get(id))===key(q))&&
              !final.some((x,j)=>j!==i&&g[1].some(id=>byId.has(id)&&key(byId.get(id))===key(x.exercise)))&&
              !(old.theme==='ouv'&&recentSuccess(old)&&g[0]==='transition')))continue;
            if(s===5&&c(old)==='sa1.texas'&&
              final.some(x=>c(x.exercise)==='sa1.texas'&&bid(x.exercise)!==bid(old))&&
              !trial.some(x=>c(x.exercise)==='sa1.texas'&&bid(x.exercise)===bid(old)))continue;
            if(trial.filter(x=>openingPass(x.exercise)).length>passCap||!passOrderOK(logicalOrder(trial,state).map(x=>x.exercise),s))continue;
            final=trial;reportDecision({session:s+1,v40Relevance:true,oldId:old.id,id:q.id,penalty:p});changed=true;break;
          }
          if(changed)break;
        }
        if(!changed)break;
      }
    }
    // V47: recover an uncovered current objective only from the native
    // filtered pool. Compare one swap at identical history, and preserve
    // all existing groups, actual remediation, independent first exposures
    // and difficulty ceilings. No change to eligibility or save schema.
    if(program&&s>=3&&s<65&&limit===10&&final.length===limit&&options.coherenceFullOrder===true&&options.v40Relevance!==false&&options.v47Coverage!==false){
      const groups=v47Groups(s,options),byId=new Map(exercises.map(q=>[q.id,q]));
      const matches=groups.map(g=>new Set(g.ids)),groupKeys=groups.map(g=>new Set(g.ids.map(id=>byId.get(id)).filter(Boolean).map(v47Decision)));
      const exact=(arr,i)=>arr.some(v=>matches[i].has(v.exercise.id));
      const represented=(arr,i)=>arr.some(v=>matches[i].has(v.exercise.id)||groupKeys[i].has(v47Decision(v.exercise)));
      const countDecision=(arr,q)=>arr.filter(v=>v47Decision(v.exercise)===v47Decision(q)).length;
      const cleanHistory=new Map();
      for(const ev of state.journal||[])if(ev.mode==='parcours'&&ev.session<=s)for(const a of ev.answers||[]){
        const q=byId.get(a.id);if(!q)continue;
        const k=v47Decision(q);if(!cleanHistory.has(k))cleanHistory.set(k,[]);
        cleanHistory.get(k).push({session:ev.session,family:family(q),weak:weakAnswer(a)});
      }
      const stable=q=>{
        const h=cleanHistory.get(v47Decision(q))||[];
        const after=h.slice(h.findLastIndex(r=>r.weak)+1);
        return new Set(after.map(r=>r.session)).size>=2&&new Set(after.map(r=>r.family)).size>=2;
      };
      const protectedDonor=v=>{
        const q=v.exercise;
        return ['rappel_erreur_aide','renforcement_lacune','transfert_contexte','rappel_transfert_v40'].includes(v.reason)||
          weak(q)||bad(q)||due(q)||calendarEarly.has(q.id)||ahead(q)||
          !e.seen.has(mOf(q).concept);
      };
      const coveredCount=arr=>groups.filter((_,i)=>exact(arr,i)).length;
      const donorPriority=v=>{
        const q=v.exercise,duplicate=countDecision(final,q)>1,offGoal=!lessonGoals.has(q.id)&&!groups.some((_,i)=>groupKeys[i].has(v47Decision(q)));
        if(protectedDonor(v)||['couverture_v47','report_v47'].includes(v.reason))return -1;
        if(!duplicate&&!(offGoal&&stable(q)&&q.difficulty<=3))return -1;
        // A recent independently successful, elementary off-objective
        // reminder or an actual duplicate is a safer donor than a new task.
        return (duplicate?300:0)+(offGoal?200:0)+(q.difficulty<=2?50:0);
      };
      const budgets=profile==='weak'||prudent?1:2;
      const deferred=options.v47Deferred===false?[]:v47DeferredGroups(state,exercises,options);
      let recovered=false,prepared=false;
      const debtExact=(arr,g)=>arr.some(v=>g.ids.includes(v.exercise.id));
      const debtKeys=new Map(deferred.map(g=>[g,new Set(g.ids.map(id=>byId.get(id)).filter(Boolean).map(v47Decision))]));
      const debtRepresented=(arr,g)=>arr.some(v=>debtKeys.get(g).has(v47Decision(v.exercise)));
      for(let round=0;round<budgets;round++){
        const targets=groups.map((g,i)=>({g,i,cards:pool.filter(q=>matches[i].has(q.id)&&!calendarEarly.has(q.id))}))
          .filter(t=>!represented(final,t.i)&&t.cards.length&&t.g.timing!=='apres_trois_cas')
          .sort((a,b)=>Number(b.g.role==='objectif'||b.g.role==='transition')-Number(a.g.role==='objectif'||a.g.role==='transition')||a.cards.length-b.cards.length||a.i-b.i);
        // Current objectives take precedence. At most one deferred group
        // can use the remaining budget, never at the expense of a represented
        // current group, a protected recall or an independent first exposure.
        if(!recovered&&deferred.length){
          const selectedKeys=new Set(final.map(v=>v47Decision(v.exercise)));
          const past=deferred.filter(g=>!g.ids.some(id=>final.some(v=>v.exercise.id===id)||byId.has(id)&&selectedKeys.has(v47Decision(byId.get(id)))))
            .map(g=>({g,i:-1,cards:pool.filter(q=>g.ids.includes(q.id)&&!calendarEarly.has(q.id)),deferred:true}))
            .filter(t=>t.cards.length)
            .sort((a,b)=>a.g.origin-b.g.origin||a.cards.length-b.cards.length||a.g.index-b.g.index);
          targets.push(...past);
        }
        // Use only a spare substitution after current and deferred objectives.
        if(!prepared&&options.v47Preparation!==false&&profile!=='weak'&&!prudent){
          for(const p of v47PreparationTargets(state,exercises,final.map(v=>v.exercise),options,e,pool)){
            targets.push({g:{index:p.index,role:'preparation'},i:-1,cards:pool.filter(q=>p.ids.includes(q.id)),preparation:p});
          }
        }
        const donors=final.map((v,i)=>({v,i,rank:donorPriority(v)})).filter(d=>d.rank>=0).sort((a,b)=>b.rank-a.rank||a.i-b.i);
        let accepted=false;
        for(const target of targets){
          const candidates=target.cards.filter(q=>!final.some(v=>v.exercise.id===q.id||family(v.exercise)===family(q))&&evaluate(q,state,e).eligible)
            .sort((a,b)=>Number(novelFamily(b))-Number(novelFamily(a))||a.difficulty-b.difficulty||score(b,classify(b))-score(a,classify(a))||a.id.localeCompare(b.id));
          for(const d of donors){
            const old=d.v.exercise;
            for(const q of candidates){
              if(q.difficulty>Math.max(3,old.difficulty)||prudent&&q.difficulty>old.difficulty||profile==='weak'&&q.difficulty>3)continue;
              const trial=final.map((v,i)=>i===d.i?{exercise:q,kind:fresh(q)?'nouveau':'revision',reason:target.preparation?'preparation_v47':target.deferred?'report_v47':'couverture_v47'}:v);
              if(groups.some((_,i)=>exact(final,i)&&!exact(trial,i)||represented(final,i)&&!represented(trial,i)))continue;
              if(deferred.some(g=>debtExact(final,g)&&!debtExact(trial,g)||debtRepresented(final,g)&&!debtRepresented(trial,g)))continue;
              if(!target.deferred&&!target.preparation&&coveredCount(trial)<=coveredCount(final))continue;
              const cards=trial.map(v=>v.exercise);
              if(new Set(cards.map(q=>q.id)).size!==limit||new Set(cards.map(family)).size<new Set(final.map(v=>family(v.exercise))).size)continue;
              if(cards.filter(openingPass).length>passCap||cards.filter(q=>q.difficulty>=4).length>final.filter(v=>v.exercise.difficulty>=4).length)continue;
              const ordered=logicalOrder(trial,state).map(v=>v.exercise);
              if(!passOrderOK(ordered,s)||!learningOrderOK(ordered,state))continue;
              reportDecision({session:s+1,v47Coverage:true,group:target.g.index,role:target.g.role,oldId:old.id,id:q.id,
                before:coveredCount(final),after:coveredCount(trial),deferredFrom:target.deferred?target.g.origin:null,preparation:target.preparation||null});
              if(target.deferred)recovered=true;
              if(target.preparation)prepared=true;
              final=trial;accepted=true;break;
            }
            if(accepted)break;
          }
          if(accepted)break;
        }
        if(!accepted)break;
      }
    }
    return logicalOrder(final,state).map(v=>({id:v.exercise.id,kind:v.kind,reason:v.reason}));
  }

  // V1.7 : séance complémentaire de 4 à 10 cas distincts selon la couverture
  // réelle du catalogue ; ne jamais fabriquer ou répéter un cas pour remplir.
  // Le parcours principal reste strictement composé de dix QCM.
  // Un besoin doit être confirmé par au moins deux essais : pas de rattrapage
  // déclenché par une erreur isolée ou une classification non auditée.
  // #506 — experimental additive retrieval: never removes a guided question.
  // Opt-in only, after S65, and never competes with evidenced remediation.
  const RECALL_CORE=Object.freeze(['ouv.passe','ouv.mineure','ouv.majeure','ouv.sa1','mineur.base','majeur.base','majeur.soutien','sa1.seuil','red.base']);
  function foundationRecallPlan(state,exercises,pool,e,limit){
    const s=state.completed,byId=new Map(exercises.map(q=>[q.id,q])),last=new Map();
    if(s<65||limit<4||(state.foundationRecalls||[]).some(ev=>ev.session===s+1))return null;
    // Real answered events only; skipped cards and merely proposed plans
    // are not retrieval. No inferred history on legacy saves.
    for(const ev of state.journal||[]){
      if(!['parcours','consolidation'].includes(ev.mode)||!Number.isInteger(ev.session))continue;
      const at=ev.mode==='consolidation'?ev.session-1:ev.session;
      if(at<1||at>s)continue;
      for(const a of ev.answers||[]){
        if(!['correct','wrong'].includes(a.result))continue;
        const q=byId.get(a.id),c=q&&metadata(q)?.concept;
        if(RECALL_CORE.includes(c))last.set(c,Math.max(last.get(c)||0,at));
      }
    }
    for(const ev of state.foundationRecalls||[]){
      const at=ev.session-1;if(!Number.isInteger(at)||at<65||at>s)continue;
      for(const a of ev.answers||[]){
        if(!['correct','wrong'].includes(a.result))continue;
        const q=byId.get(a.id),c=q&&metadata(q)?.concept;
        if(RECALL_CORE.includes(c))last.set(c,Math.max(last.get(c)||0,at));
      }
    }
    const items=[],usedFamilies=new Set();
    const overdue=RECALL_CORE.filter(c=>last.has(c)&&s-last.get(c)>=10)
      .sort((a,b)=>last.get(a)-last.get(b)||a.localeCompare(b));
    for(const c of overdue){
      if(items.length>=Math.min(6,limit))break;
      const proof=e.proofs.get(c)||[];
      if(e.localFragility.has(c)||e.weakConcept[c]||new Set(proof.map(p=>p.family)).size<2||new Set(proof.map(p=>p.session)).size<2)continue;
      const eligible=pool.filter(q=>{
        const m=metadata(q),r=state.entries?.[q.id],assessment=assessmentOf(r||{});
        return m.concept===c&&m.stage<=1&&q.difficulty<=3&&r&&!weakAnswer(r)&&
          assessment?.result==='correct'&&!assessment.assisted&&s-r.lastSession>=10&&!usedFamilies.has(family(q));
      });
      eligible.sort((a,b)=>state.entries[a.id].lastSession-state.entries[b.id].lastSession||a.difficulty-b.difficulty||a.id.localeCompare(b.id));
      const q=eligible[0];if(!q)continue;
      usedFamilies.add(family(q));items.push({id:q.id,target:'foundation:recall'});
    }
    if(items.length<4)return null;
    return {available:true,reason:'foundation-recall',focus:[{kind:'foundation',key:'recall',label:'Rappel des fondamentaux',score:0}],items:logicalOrder(items,state,x=>byId.get(x.id))};
  }
  // #604 final experiment: separate voluntary practice, never changes the
  // ordinary selector or native assessment. The existing foundation log and
  // active/record/finish/export paths are reused without new proof semantics.
  function supplemental604Plan(state,exercises){
    const s=state.completed,events=state.foundationRecalls||[];
    if(state.active||s<65||events.some(ev=>s+1-ev.session<5))return [];
    const e=evidence(state,exercises),pool=eligiblePool(exercises,state,e),
      byId=new Map(exercises.map(q=>[q.id,q])),last=new Map(),used=new Set();
    function observe(ev,at){
      if(at<1||at>s)return;
      for(const a of ev.answers||[]){
        if(!['correct','wrong'].includes(a.result))continue;
        const q=byId.get(a.id),c=q&&metadata(q)?.concept;
        if(RECALL_CORE.includes(c))last.set(c,Math.max(last.get(c)||0,at));
      }
    }
    for(const ev of state.journal||[])if(['parcours','consolidation'].includes(ev.mode))
      observe(ev,ev.mode==='consolidation'?ev.session-1:ev.session);
    for(const ev of events)observe(ev,ev.session-1);
    const targets=RECALL_CORE.filter(c=>last.has(c)&&s-last.get(c)>=8&&e.seen.has(c))
      .sort((a,b)=>last.get(a)-last.get(b)||a.localeCompare(b));
    const items=[];
    for(const c of targets){
      if(items.length>=6)break;
      const proofs=e.proofs.get(c)||[],known=new Set(proofs.map(p=>p.family));
      const eligible=pool.filter(q=>{
        const m=metadata(q);
        return m.concept===c&&m.stage<=1&&q.difficulty<=3&&
          q.difficulty<=(e.localTargets.get(c)||1)&&!used.has(family(q));
      });
      // New family where feasible; else a spaced known family. No synthetic
      // proof or advancement even when answered correctly.
      eligible.sort((a,b)=>Number(known.has(family(a)))-Number(known.has(family(b)))||
        (e.lastFamily[family(a)]??-999)-(e.lastFamily[family(b)]??-999)||
        a.difficulty-b.difficulty||a.id.localeCompare(b.id));
      const q=eligible[0];if(!q)continue;
      used.add(family(q));items.push({id:q.id,target:'foundation:recall'});
    }
    return items.length>=4?logicalOrder(items,state,x=>byId.get(x.id)):[];
  }
  function startSupplemental604(state,exercises){
    if(state.active)return [];
    const items=supplemental604Plan(state,exercises);
    if(!items.length)return [];
    const byId=new Map(exercises.map(q=>[q.id,q]));
    state.active={ids:items.map(x=>x.id),index:0,answers:{},createdAt:state.completed,
      mode:'consolidation',targets:items.map(x=>x.target)};
    return items.map(x=>byId.get(x.id));
  }
  function consolidationPlan(state,exercises,n=10,options={}){
    if(state.active)return {available:false,reason:'session-active',focus:[],items:[]};
    if(state.lastConsolidatedAt===state.completed)return {available:false,reason:'already-consolidated',focus:[],items:[]};
    const limit=clamp(int(n,10),1,10),minFamilies=Math.min(4,limit),s=state.completed;
    let hasEvidence=false;
    const e=evidence(state,exercises),pool=eligiblePool(exercises,state,e);
    const targets=[];
    function collect(records,labels,kind,identify){
      for(const [key,r] of Object.entries(records||{})){
        if(!Object.hasOwn(labels,key)||!r||r.score>-2||r.attempts<2)continue;
        hasEvidence=true;
        const candidates=pool.filter(x=>identify(x)===key);
        if(new Set(candidates.map(family)).size<minFamilies)continue;
        targets.push({kind,key,label:labels[key],score:r.score,candidates});
      }
    }
    collect(state.micros,MICRO_LABELS,'micro',microKey);
    collect(state.axes,AXIS_LABELS,'axis',axisKey);
    targets.sort((a,b)=>a.score-b.score||b.candidates.length-a.candidates.length||
      (a.kind+':'+a.key).localeCompare(b.kind+':'+b.key));
    const focus=targets.slice(0,2);
    if(!focus.length){
      if(options.foundationRecall===true&&!hasEvidence){
        const recall=foundationRecallPlan(state,exercises,pool,e,limit);
        if(recall)return recall;
      }
      return {available:false,reason:hasEvidence?'pool-insufficient':'no-evidenced-weakness',focus:[],items:[]};
    }
    const items=[],usedIds=new Set(),usedFamilies=new Set(),counts={},bids={},contexts={};
    function choose(target){
      let options=target.candidates.filter(x=>!usedIds.has(x.id)&&!usedFamilies.has(family(x)));
      // Le plafond des Passes concerne les séances ordinaires ; une séance
      // explicitement ciblée sur cette faiblesse confirmée garde son rôle.
      if(!(target.kind==='micro'&&target.key==='ouv:passe'))
        options=options.filter(x=>!openingPass(x)||(bids['ouv|Passe']||0)<(passWeakness(state,e)?2:1));
      if(!options.length)return false;
      // Même en consolidation, ne pas aligner trois fois la même décision.
      const diverse=options.filter(x=>(bids[x.theme+'|'+bid(x)]||0)<2);
      if(diverse.length)options=diverse;
      const contextual=options.filter(x=>!opener(x)||(contexts[context(x)]||0)<2);
      if(contextual.length)options=contextual;
      function score(x){
        const rec=(state.entries||{})[x.id];
        const recent=rec?s-rec.lastSession:999;
        return (rec?-35:65)+(recent<=2?-80:recent<=5?-20:0)
          -28*Math.abs(x.difficulty-(e.localTargets.get(metadata(x).concept)||levelFor(state,exercises,x.theme)))
          -16*(counts[x.theme]||0)-22*(bids[x.theme+'|'+bid(x)]||0)
          -11*(contexts[context(x)]||0);
      }
      options.sort((a,b)=>score(b)-score(a)||hash(a.id+'#'+s)-hash(b.id+'#'+s));
      const x=options[0];
      usedIds.add(x.id);usedFamilies.add(family(x));
      counts[x.theme]=(counts[x.theme]||0)+1;
      bids[x.theme+'|'+bid(x)]=(bids[x.theme+'|'+bid(x)]||0)+1;
      contexts[context(x)]=(contexts[context(x)]||0)+1;
      items.push({id:x.id,target:target.kind+':'+target.key});
      return true;
    }
    for(let i=0;i<limit;i++){
      const primary=focus[i%focus.length];
      if(choose(primary))continue;
      if(!focus.some(t=>t!==primary&&choose(t)))break;
    }
    const available=items.length>=minFamilies;
    let ordered=[];
    if(available){
      const exerciseOf=x=>pool.find(q=>q.id===x.id);
      // The standard course still obeys its strict opening-Pass deadlines.
      // An explicitly targeted optional remediation is a different exercise:
      // its selected cards may legitimately contain more Passes than can fit
      // the ordinary lesson's quotas. Preserve the existing order whenever
      // feasible; only retry this specific impossibility, without changing
      // any IDs, prerequisites, learning-order pairs or assessment evidence.
      try{ordered=logicalOrder(items,state,exerciseOf);}
      catch(error){
        if(error?.message!=='QPJB: ordre des Passes impossible'||!focus.some(t=>t.kind==='micro'&&t.key==='ouv:passe'))throw error;
        ordered=logicalOrder(items,state,exerciseOf,{targetedPassConsolidation:true});
      }
    }
    return {available,reason:available?null:'pool-insufficient',
      focus:focus.map(t=>({kind:t.kind,key:t.key,label:t.label,score:t.score})),
      items:ordered};
  }

  // Bilan borné : un résultat de séance, pas une déclaration de maîtrise.
  // Les libellés proviennent uniquement de la taxonomie déjà auditée.
  function focusLabel(target){
    if(typeof target!=='string')return null;
    const p=target.indexOf(':');
    if(p<0)return null;
    const kind=target.slice(0,p),key=target.slice(p+1);
    return kind==='foundation'&&key==='recall'?'Rappel des fondamentaux':
      kind==='micro'&&Object.hasOwn(MICRO_LABELS,key)?MICRO_LABELS[key]:
      kind==='axis'&&Object.hasOwn(AXIS_LABELS,key)?AXIS_LABELS[key]:null;
  }
  function validCounts(raw){
    if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
    const fields=['total','independent','helped','wrong','skipped'];
    if(fields.some(key=>!Number.isInteger(raw[key])||raw[key]<0||raw[key]>20))return null;
    if(raw.independent+raw.helped+raw.wrong+raw.skipped!==raw.total)return null;
    return Object.fromEntries(fields.map(key=>[key,raw[key]]));
  }
  function emptyCounts(total=0){return {total,independent:0,helped:0,wrong:0,skipped:0}}
  function addOutcome(counts,answer){
    if(answer.result==='skipped')counts.skipped++;
    else if(answer.result==='wrong')counts.wrong++;
    else if(answer.result==='correct'){
      if(answer.assisted||answer.hadFreeError)counts.helped++;
      else counts.independent++;
    }
    counts.total++;
  }
  function reportFor(active,atSession){
    const counts=emptyCounts(),parts=new Map();
    for(let i=0;i<active.ids.length;i++){
      const a=active.answers[i];addOutcome(counts,a);
      const tag=active.targets?.[i];
      if(!focusLabel(tag))continue;
      if(!parts.has(tag))parts.set(tag,emptyCounts());
      addOutcome(parts.get(tag),a);
    }
    const byTarget=[...parts].map(([target,counts])=>({target,counts}));
    // Legacy V1.7 focused sessions have no per-question target metadata:
    // publish the observed total only rather than guessing labels.
    return {atSession,counts,parts:byTarget.length&&
      byTarget.reduce((n,x)=>n+x.counts.total,0)===counts.total?byTarget:[]};
  }
  function startConsolidation(state,exercises,options={}){
    // La séance interrompue, qu'elle soit normale ou complémentaire, prime.
    if(state.active)return start(state,exercises);
    const plan=consolidationPlan(state,exercises,10,options);
    if(!plan.available)return [];
    const byId=new Map(exercises.map(x=>[x.id,x]));
    state.active={ids:plan.items.map(x=>x.id),index:0,answers:{},
      createdAt:state.completed,mode:'consolidation',
      targets:plan.items.map(x=>x.target)};
    return state.active.ids.map(id=>byId.get(id));
  }
  // #578 — explicit S1 V5 only for a pristine profile with the dedicated variants.
  // Never rewrite a begun/legacy session or change later adaptive selection.
  const editorialS1Ids=Object.freeze(["SEF-N023-1","SEF-Q685-B-004","SEF-N012-1","SEF-EDITORIAL-S1-V5-04","SEF-PN26-M1-001","SEF-Q400-A-018","SEF-EDITORIAL-S1-V5-07","SEF-Q400-A-010","SEF-EDITORIAL-S1-V5-09","SEF-006-1"]);
  const editorialS1Ready=(state,byId,options)=>state.completed===0&&
    Array.isArray(options.editorialS1V5)&&options.editorialS1V5.join('|')===editorialS1Ids.join('|')&&
    editorialS1Ids.every(id=>byId.has(id));
  // Exact approved path only after independent, error-free completion of
  // every preceding approved session. Other students retain native selection.
  const editorialEarlyDecks=[editorialS1Ids,...[["SEF-PN26-M1-002","SEF-PN26-M1-004","SEF-Q400-A-026","SEF-EDITORIAL-S2-V2-04","SEF-022-1","SEF-028-1","SEF-016-1","SEF-EDITORIAL-S2-V2-08","SEF-V410-022","SEF-PN26-M1-005"],["SEF-PN26-M1-021","SEF-PN26-M1-032","SEF-Q400-A-041","SEF-Q400-A-039","SEF-N074-1","SEF-N076-2","SEF-Q26-M1-012","SEF-N045-1","SEF-V44-010","SEF-PN26-M1-022"],["SEF-002-1","SEF-004-1","SEF-Q400-B-007","SEF-Q400-B-008","SEF-Q400-B-010","SEF-N091-3","SEF-N041-2","SEF-V44-005","SEF-V44-007","SEF-V44-003"],["SEF-044-1","SEF-N107-2","SEF-Q685-A-100","SEF-N124-1","SEF-048-1","SEF-Q400-A-062","SEF-043-1","SEF-V411-006","SEF-V49-036","SEF-050-2"]]];
  const editorialEarlyDecksV13=[editorialS1Ids,...[["SEF-PN26-M1-002","SEF-PN26-M1-004","SEF-Q400-A-026","SEF-EDITORIAL-S2-V2-04","SEF-022-1","SEF-028-1","SEF-016-1","SEF-EDITORIAL-S2-V2-08","SEF-V410-022","SEF-PN26-M1-005"],["SEF-PN26-M1-021","SEF-PN26-M1-032","SEF-027-1","SEF-V44-010","SEF-Q400-A-041","SEF-N074-1","SEF-N076-2","SEF-Q400-A-039","SEF-Q26-M1-012","SEF-N045-1"],["SEF-Q400-B-007","SEF-Q400-B-008","SEF-Q400-B-010","SEF-N091-3","SEF-002-1","SEF-004-1","SEF-V44-005","SEF-V44-006","SEF-V44-007","SEF-V44-003"],["SEF-044-1","SEF-N107-2","SEF-Q685-A-100","SEF-N124-1","SEF-048-1","SEF-Q400-A-062","SEF-043-1","SEF-V49-042","SEF-V49-036","SEF-050-2"]]];
  function editorialEarlyDeck(state,byId,options,exercises){
    const s=state.completed,deck=editorialEarlyDecks[s];
    if(s<1||s>4||!deck||!Array.isArray(options.editorialS1V5)||
       options.editorialS1V5.join('|')!==editorialS1Ids.join('|')||
       (state.difficultyFeedback||[]).some(f=>f.choice!=='same')||state.difficultyAdjustment||
       (state.foundationRecalls||[]).length)return null;
    const history=state.journal||[];
    if(history.length!==s||!history.every((event,i)=>event.mode==='parcours'&&event.session===i+1&&
       Array.isArray(event.answers)&&event.answers.length===10&&event.answers.every((a,j)=>
       (event.answers.every((v,k)=>v.id===editorialEarlyDecks[i][k])||event.answers.every((v,k)=>v.id===editorialEarlyDecksV13[i][k]))&&a.result==='correct'&&!a.assisted&&!a.hadFreeError)))return null;
    const e=evidence(state,exercises);
    return deck.every(id=>byId.has(id)&&evaluate(byId.get(id),state,e).eligible)?deck:null;
  }
  // V42 pilot: reorder only a fresh ten-card course, preserving prerequisites,
  // membership and the historical skill recurrence. Never touch saved decks.
  function v42SpacingOrder(deck,state){
    if(deck.length!==10)return deck;
    const features=deck.map(q=>({concept:metadata(q)?.concept||'',pattern:decisionPattern(q),
      auction:(q.auction||[]).length?JSON.stringify(q.auction.map(v=>String(v).replace(/\s+/g,' ').trim())):'',
      answer:bid(q),theme:q.theme}));
    const required=learningPairs(deck,state).map(([a,b])=>[deck.findIndex(q=>q.id===a),deck.findIndex(q=>q.id===b)]);
    const add=(seq,i)=>{
      const f=features[i];let cost=0,answers=0,triples=0,auctionNear=0,conceptNear=0;
      for(let d=1;d<=Math.min(seq.length,3);d++){
        const l=features[seq[seq.length-d]];
        if(f.auction&&f.auction===l.auction){cost+=[0,180,65,20][d];auctionNear+=4-d;}
        if(f.pattern&&f.pattern===l.pattern)cost+=[0,140,50,15][d];
        if(f.concept&&f.concept===l.concept){cost+=[0,45,12,4][d];conceptNear+=4-d;}
        if(f.answer===l.answer){cost+=[0,500,35,8][d];if(d===1)answers++;}
      }
      if(seq.length>=2&&f.theme===features[seq.at(-1)].theme&&f.theme===features[seq.at(-2)].theme){cost+=100;triples++;}
      return {cost,answers,triples,auctionNear,conceptNear};
    };
    const original=deck.reduce((a,_,i)=>{const v=add(a.seq,i);return {seq:[...a.seq,i],cost:a.cost+v.cost,answers:a.answers+v.answers,triples:a.triples+v.triples,auctionNear:a.auctionNear+v.auctionNear,conceptNear:a.conceptNear+v.conceptNear};},{seq:[],cost:0,answers:0,triples:0,auctionNear:0,conceptNear:0});
    let beam=[{seq:[],mask:0,cost:0,answers:0,triples:0,auctionNear:0,conceptNear:0,move:0}];
    for(let pos=0;pos<deck.length;pos++){
      const next=[];
      for(const node of beam)for(let i=0;i<deck.length;i++){
        if((node.mask&(1<<i))||required.some(([a,b])=>b===i&&!(node.mask&(1<<a))))continue;
        const v=add(node.seq,i);
        if(node.answers+v.answers>original.answers||node.triples+v.triples>original.triples||node.auctionNear+v.auctionNear>original.auctionNear||node.conceptNear+v.conceptNear>original.conceptNear)continue;
        next.push({seq:[...node.seq,i],mask:node.mask|(1<<i),cost:node.cost+v.cost,answers:node.answers+v.answers,triples:node.triples+v.triples,auctionNear:node.auctionNear+v.auctionNear,conceptNear:node.conceptNear+v.conceptNear,move:node.move+Math.abs(i-pos)});
      }
      if(!next.length)return deck;
      next.sort((a,b)=>a.cost-b.cost||a.move-b.move||a.seq.join(',').localeCompare(b.seq.join(',')));
      beam=next.slice(0,128);
    }
    const best=beam[0];return best.cost<original.cost?best.seq.map(i=>deck[i]):deck;
  }
  // Apply once, immediately after constructing a new course. Preserve the
  // selected IDs, reasons, observed history and native theme skill recurrence.
  // V50: compare the decision situation without treating different answers
  // as identical. Natural suit mirrors only; no equivalence claim for conventions.
  const v50Pairs=[
    ['SEF-EDITORIAL-S4-V16-MIN','SEF-EDITORIAL-S4-V16-MAX'],
    ['SEF-048-1','SEF-050-2'],['SEF-048-1','SEF-Q400-A-062'],
    ['SEF-Q400-C-007','SEF-Q400-C-008'],['SEF-Q400-C-062','SEF-Q400-C-063'],
    ['SEF-Q685-B-055','SEF-Q685-B-108'],['V1-M5-004','SEF-V475-007'],
    ['SEF-Q400-D-005','SEF-L17-001'],['SEF-Q400-D-011','SEF-V480-011'],
    ['SEF-Q400-D-011','SEF-Q685-D-149'],['SEF-V481-007','SEF-V481-010'],
    ['SEF-Q685-C-036','SEF-Q685-C-160'],['SEF-L27-004','SEF-Q400-D-038'],
    ['SEF-Q685-B-072','SEF-N145-1']
  ].map(p=>p.slice().sort().join('|'));
  const v50Natural=/^(ouv\.majeure|mineur\.base|mineur\.soutien|majeur\.soutien|majeur\.base|red\.base|red\.bicolore|second\.base|intervenir\.base|apres_inter\.base|reponse_inter\.base|reveil\.base|apres_fit\.base|barrage\.ouverture|barrage\.reponse)$/;
  function v50Situation(q){
    const c=metadata(q)?.concept||'',a=q.auction||[];
    if(!a.length)return '';
    const seq=a.map(v=>String(v).replace(/[\uFE0E\uFE0F]/g,'').trim().replace(/\s+/g,' ')).join('|');
    const variants=[seq];
    if(v50Natural.test(c))for(let mask=1;mask<4;mask++)variants.push(seq.replace(/[♥♠♣♦]/g,k=>({
      '♥':mask&1?'♠':'♥','♠':mask&1?'♥':'♠','♣':mask&2?'♦':'♣','♦':mask&2?'♣':'♦'
    })[k]));
    return c+'|'+variants.sort()[0];
  }
  function v50SpacingMetrics(deck){
    const f=deck.map(q=>({q,answer:bid(q),concept:metadata(q)?.concept||'',pattern:decisionPattern(q),situation:v50Situation(q),
      auction:(q.auction||[]).length?JSON.stringify(q.auction.map(v=>String(v).replace(/\s+/g,' ').trim())):''}));
    const m={answers:0,triples:0,auctionNear:0,conceptNear:0,patternNear:0,mirrorNear:0,auditedNear:0};
    for(let i=0;i<f.length;i++){
      const a=f[i];
      if(i>=2&&a.q.theme===f[i-1].q.theme&&a.q.theme===f[i-2].q.theme)m.triples++;
      for(let d=1;d<=Math.min(3,i);d++){
        const b=f[i-d],w=4-d;
        if(d===1&&a.answer===b.answer)m.answers++;
        if(a.auction&&a.auction===b.auction)m.auctionNear+=w;
        if(a.concept&&a.concept===b.concept)m.conceptNear+=w;
        if(a.pattern&&a.pattern===b.pattern)m.patternNear+=w;
        if(a.situation&&a.situation===b.situation)m.mirrorNear+=w;
        if(v50Pairs.includes([a.q.id,b.q.id].sort().join('|')))m.auditedNear+=w;
      }
    }
    return m;
  }
  function v50SpacingOrder(deck,state){
    if(deck.length!==10||state.completed<3||state.completed>=65)return deck;
    const initial=v50SpacingMetrics(deck),keys=Object.keys(initial);
    const score=m=>12*m.auditedNear+5*m.mirrorNear+2*m.auctionNear+m.conceptNear+m.patternNear;
    let best=deck.slice(),bestMetrics=initial;
    // Local permutations are deterministic, cheap and never sacrifice a V42 metric.
    for(let round=0;round<4;round++){
      let improved=best,im=bestMetrics;
      for(let i=0;i<10;i++)for(let j=0;j<10;j++){
        if(i===j)continue;
        for(const swap of [false,true]){
          if(swap&&j<i)continue;
          const trial=best.slice();
          if(swap)[trial[i],trial[j]]=[trial[j],trial[i]];
          else trial.splice(j,0,trial.splice(i,1)[0]);
          const m=v50SpacingMetrics(trial);
          if(keys.some(k=>m[k]>initial[k])||score(m)>=score(im)||!passOrderOK(trial,state.completed)||!learningOrderOK(trial,state))continue;
          improved=trial;im=m;
        }
      }
      if(improved===best)break;
      best=improved;bestMetrics=im;
    }
    return best;
  }
  function spaceFreshCourse(state,exercises,options={},byId=new Map(exercises.map(q=>[q.id,q]))){
    const active=state.active;
    if(!active)return [];
    const ids=active.ids,deck=ids.map(id=>byId.get(id));
    if(options.coherenceFullOrder!==true||options.v42Spacing===false||options.v40Relevance===false||
       state.completed<3||state.completed>=65||active.createdAt!==state.completed||active.index!==0||
       Object.keys(active.answers||{}).length||active.mode==='consolidation'||deck.some(q=>!q)||
       !Array.isArray(active.selection)||active.selection.length!==ids.length)return deck;
    const historical=active.orderReferenceIds||ids;
    const spaced=v42SpacingOrder(deck,state);
    const proposed=(options.v50Spacing===true?v50SpacingOrder(spaced,state):spaced).map(q=>q.id);
    if(!proposed.some((id,i)=>id!==ids[i])||!validOrderReference(historical,proposed)||
       !passOrderOK(proposed.map(id=>byId.get(id)),state.completed)||!learningOrderOK(proposed.map(id=>byId.get(id)),state))return deck;
    const changed=changedOrderThemes(historical,proposed,byId);
    const base=Object.fromEntries(changed.map(t=>[t,state.skills[t]?{...state.skills[t]}:null]));
    if(changed.length&&!validSkillBase(base,state.completed))return deck;
    const choices=new Map(active.selection.map(x=>[x.id,x]));
    if(proposed.some(id=>!choices.has(id)))return deck;
    active.ids=proposed;
    active.selection=proposed.map(id=>choices.get(id));
    delete active.orderReferenceIds;delete active.orderSkillBase;delete active.orderSkillRecordedIds;
    if(proposed.some((id,i)=>id!==historical[i]))active.orderReferenceIds=historical.slice();
    if(changed.length){active.orderSkillBase=base;active.orderSkillRecordedIds=[];}
    return proposed.map(id=>byId.get(id));
  }
  function start(state,exercises,options={}){
    const byId=new Map(exercises.map(x=>[x.id,x]));
    const editorialReady=editorialS1Ready(state,byId,options);
    const earlyDeck=editorialEarlyDeck(state,byId,options,exercises);
    if(state.active){
      if(state.active.ids.every(id=>byId.has(id))){
        const deck=state.active.ids.map(id=>byId.get(id));
        // Une ancienne séance jamais entamée peut être recalculée.
        // Une séance commencée conserve exactement ses réponses et son ordre.
        const untouched=state.active.mode!=='consolidation'&&state.active.index===0&&
          Object.keys(state.active.answers||{}).length===0;
        if(!untouched||passOrderOK(deck,state.completed)||([editorialEarlyDecks[state.completed],editorialEarlyDecksV13[state.completed]].some(ids=>ids&&state.active.ids.join('|')===ids.join('|'))))return deck;
      }
      state.active=null;
    }
    if(editorialReady&&!Object.keys(state.entries||{}).length&&!(state.journal||[]).length){
      state.active={ids:editorialS1Ids.slice(),index:0,answers:{},createdAt:0,
        selection:editorialS1Ids.map(id=>({id,kind:'nouveau',reason:'equilibre_ouvertures'}))};
      return spaceFreshCourse(state,exercises,options,byId);
    }
    if(earlyDeck){
      state.active={ids:earlyDeck.slice(),index:0,answers:{},createdAt:state.completed,
        selection:earlyDeck.map(id=>({id,kind:Object.hasOwn(state.entries||{},id)?'revision':'nouveau',
          reason:Object.hasOwn(state.entries||{},id)?'rappel_question':'nouveau_qcm'}))};
      return spaceFreshCourse(state,exercises,options,byId);
    }
    let chosen=select(exercises,state,10,options);
    if(!chosen.length)return [];
    // Le candidat est désactivé pour tous les appels historiques à deux arguments.
    // Le coordinateur doit fournir explicitement le module et passer la recette intégrée.
    let orderReferenceIds=null,orderSkillBase=null;
    const orderModule=options?.coherenceM2;
    if(orderModule?.schema==='QPJB_COHERENCE_M2_V1'&&typeof orderModule.order==='function'){
      const historical=chosen.map(x=>x.id),historicalDeck=historical.map(id=>byId.get(id));
      try{
        const common={session:state.completed+1,history:state,selected:chosen,metadataById:prerequis.byId};
        const plan=orderModule.order({...common,deck:historical,exercises:historicalDeck,preserveThemeOrder:true});
        let proposed=validOrderReference(historical,plan?.ids)&&
          changedOrderThemes(historical,plan.ids,byId).length===0&&passOrderOK(plan.ids.map(id=>byId.get(id)),state.completed)&&learningOrderOK(plan.ids.map(id=>byId.get(id)),state)
          ?plan.ids:historical;
        // A second pass starts from the already certified constrained M2
        // order. It may improve M3 transitions without changing any ID.
        if(options.coherenceFullOrder===true){
          const second=orderModule.order({...common,deck:proposed,exercises:proposed.map(id=>byId.get(id)),
            preserveThemeOrder:false,transitionGroups:options.transitionGroups});
          if(validOrderReference(proposed,second?.ids)&&passOrderOK(second.ids.map(id=>byId.get(id)),state.completed)&&learningOrderOK(second.ids.map(id=>byId.get(id)),state)){
            const changed=changedOrderThemes(historical,second.ids,byId);
            const base=Object.fromEntries(changed.map(t=>[t,state.skills[t]?{...state.skills[t]}:null]));
            if(!changed.length||validSkillBase(base,state.completed)){
              proposed=second.ids;
              if(changed.length)orderSkillBase=base;
            }
          }
        }
        if(proposed.some((id,i)=>id!==historical[i])){
          const byChoice=new Map(chosen.map(x=>[x.id,x]));
          chosen=proposed.map(id=>byChoice.get(id));
          orderReferenceIds=historical;
        }
      }catch(_){ /* Repli historique : aucun nouvel ordre ni état partiel. */ }
    }
    state.active={ids:chosen.map(x=>x.id),index:0,answers:{},
      createdAt:state.completed,selection:chosen.map(x=>({
        id:x.id,kind:x.kind,reason:x.reason
      }))};
    if(orderReferenceIds)state.active.orderReferenceIds=orderReferenceIds.slice();
    if(orderReferenceIds&&orderSkillBase){
      state.active.orderSkillBase=orderSkillBase;
      state.active.orderSkillRecordedIds=[];
    }
    return spaceFreshCourse(state,exercises,options,byId);
  }
  // Read-only study preview: exact same selector options and inactive state.
  // Caller must explicitly report quiz status; unknown/active contexts fail closed.
  function studySuggestions(state,exercises,options={}){
    const planner=options.coherenceM5;
    if(!state||state.active!==null||options.questionActive!==false||options.quizActive!==false||
       planner?.schema!=='QPJB_COHERENCE_M5_V1')return null;
    const phase=options.phase;
    if(phase!=='before'&&phase!=='after')return null;
    const session=phase==='before'?state.completed+1:state.completed;
    if(session<1)return null;
    const copy=JSON.parse(JSON.stringify(state));
    const deck=phase==='before'?start(copy,exercises,{...options,observe:undefined}):undefined;
    if(phase==='before'&&deck.length!==10)return null;
    const objective=options.coherenceM1?.plan?.({session,history:state,metadataById:prerequis.byId,candidates:deck||[]})||null;
    return planner.studyPlan({session,history:state,metadataById:prerequis.byId,
      selected:deck,objective,phase,questionActive:false,quizActive:false});
  }
  function advanceThemeSkill(prior,x,independent,completed){
    const skill=prior?{...prior}:{level:Math.max(1,x.difficulty===1?1:2),
      clean:0,errors:0,lastCleanSession:null,lastLevelChangeSession:null};
    if(independent){
      skill.errors=0;
      // Une seule preuve par rubrique et par séance : trois exercices
      // réussis à la suite ne doivent pas provoquer une promotion immédiate.
      if(x.difficulty>=skill.level&&skill.lastCleanSession!==completed){
        skill.clean++;
        skill.lastCleanSession=completed;
      }
      if(skill.clean>=3&&skill.lastLevelChangeSession!==completed){
        skill.level=Math.min(5,skill.level+1);
        skill.lastLevelChangeSession=completed;
        skill.clean=0;
      }
    }else{
      skill.clean=0;
      skill.errors++;
      if(skill.errors>=2){
        if(skill.lastLevelChangeSession!==completed){
          skill.level=Math.max(1,skill.level-1);
          skill.lastLevelChangeSession=completed;
        }
        skill.errors=0;
      }
    }
    return skill;
  }
  // Validate the snapshot by replaying the actual recording order first.
  // If anything is missing or corrupted, keep the already observed scores.
  function normalizeThemeOrder(state,active,byId){
    if(active.mode==='consolidation'||!validOrderReference(active.ids,active.orderReferenceIds)||
       !validOrderReference(active.ids,active.orderSkillRecordedIds)||!validSkillBase(active.orderSkillBase,state.completed))return false;
    const affected=changedOrderThemes(active.orderReferenceIds,active.ids,byId);
    if(!affected.length||affected.length!==Object.keys(active.orderSkillBase).length||
       affected.some(t=>!Object.hasOwn(active.orderSkillBase,t)))return false;
    const answers=new Map(active.ids.map((id,i)=>[id,active.answers[i]]));
    const replay=(theme,ids)=>{
      let skill=active.orderSkillBase[theme];
      for(const id of ids){
        const q=byId.get(id),a=answers.get(id);
        if(!q||!a)return null;
        if(q.theme===theme)skill=advanceThemeSkill(skill,q,a.result==='correct'&&!a.assisted&&!a.hadFreeError,state.completed);
      }
      return skill;
    };
    const next={};
    for(const theme of affected){
      const actual=replay(theme,active.orderSkillRecordedIds);
      if(!sameSkill(actual,state.skills[theme]))return false;
      const canonical=replay(theme,active.orderReferenceIds);
      if(!canonical)return false;
      next[theme]=canonical;
    }
    for(const [t,v] of Object.entries(next))state.skills[t]=v;
    return true;
  }
  function isFoundationActive(active){
    return active?.mode==='consolidation'&&active.ids?.length>=4&&active.ids.length<=6&&
      active.targets?.length===active.ids.length&&active.targets.every(t=>t==='foundation:recall');
  }
  function record(state,x,result,position,choice,assisted,hadFreeError,firstGuess){
    const active=state.active;
    if(!active||active.ids[position]!==x.id||Object.hasOwn(active.answers,position))return false;
    if(!['correct','wrong','skipped'].includes(result))return false;
    active.answers[position]={result,choice:typeof choice==='string'?choice:null,
      assisted:!!assisted,hadFreeError:!!hadFreeError,
      ...firstGuessEvidence({result,choice,hadFreeError,firstGuess:firstGuess!==x.answer?firstGuess:null})};
    if(isFoundationActive(active))return true;
    // Une réponse juste après une aide (ou une première mauvaise enchère
    // en saisie libre) n'est pas une preuve de maîtrise autonome.
    const independent=result==='correct'&&!assisted&&!hadFreeError;
    const old=state.entries[x.id]||{},streak=independent?(old.streak||0)+1:0;
    const assessment=active.mode==='consolidation'
      ?assessmentOf(old)
      :{result,assisted:!!assisted||!!hadFreeError,lastSession:state.completed};
    state.entries[x.id]={result,assisted:!!assisted||!!hadFreeError,lastSession:state.completed,
      due:state.completed+(independent?(streak===1?3:streak===2?8:18):1),
      seen:(old.seen||0)+1,streak,family:family(x),assessment};
    // V1.9 : la consolidation fournit un entraînement et des révisions réelles,
    // mais pas de preuve indépendante pour les niveaux et micro-compétences.
    // Sinon, sa numérotation (le même "completed" que la séance normale
    // suivante) pourrait bloquer l'évaluation de cette dernière.
    // Les résultats ciblés sont rapportés par finish() et restent traçables.
    if(active.mode==='consolidation')return true;
    state.skills[x.theme]=advanceThemeSkill(state.skills[x.theme],x,independent,state.completed);
    if(active.orderSkillBase&&Array.isArray(active.orderSkillRecordedIds))active.orderSkillRecordedIds.push(x.id);
    const mk=microKey(x);
    if(mk){
      const m=state.micros?.[mk]||{score:0,attempts:0,independent:0,
        lastSession:0,lastScoredSession:null,sessionBase:0,sessionResult:null};
      m.attempts=clamp(m.attempts+1,0,100000);
      if(independent)m.independent=clamp(m.independent+1,0,m.attempts);
      m.lastSession=state.completed;
      // Une séance entière apporte au maximum une preuve au sous-thème.
      // Une erreur dans la même séance prime sur un succès précédent.
      if(m.lastScoredSession!==state.completed){
        m.sessionBase=m.score;
        m.sessionResult=independent?'clean':'weak';
        m.score=clamp(m.sessionBase+(independent?1:-1),-3,3);
        m.lastScoredSession=state.completed;
      }else if(!independent&&m.sessionResult!=='weak'){
        m.sessionResult='weak';
        m.score=clamp(m.sessionBase-1,-3,3);
      }
      if(!state.micros)state.micros={};
      state.micros[mk]=m;
    }

    const ak=axisKey(x);
    if(ak){
      if(!state.axes)state.axes={};
      const a=state.axes[ak]||{score:0,attempts:0,independent:0,
        lastSession:0,lastScoredSession:null,sessionBase:0,sessionResult:null};
      a.attempts=clamp(a.attempts+1,0,100000);
      if(independent)a.independent=clamp(a.independent+1,0,a.attempts);
      a.lastSession=state.completed;
      // Une seule validation par axe et par séance. Une erreur/assistance
      // prime sur les réussites autonomes de la même séance.
      if(a.lastScoredSession!==state.completed){
        a.sessionBase=a.score;
        a.sessionResult=independent?'clean':'weak';
        a.score=clamp(a.sessionBase+(independent?1:-1),-3,3);
        a.lastScoredSession=state.completed;
      }else if(!independent&&a.sessionResult!=='weak'){
        a.sessionResult='weak';
        a.score=clamp(a.sessionBase-1,-3,3);
      }
      state.axes[ak]=a;
    }
    return true;
  }
  function move(state,index){
    if(state.active)state.active.index=clamp(int(index),0,state.active.ids.length-1);
  }
  function finish(state,exercises){
    if(!state.active)return false;
    if(Object.keys(state.active.answers).length!==state.active.ids.length)return false;
    // Journal prospectif : aucune réponse d'une séance ancienne n'est inventée.
    const active=state.active,byId=new Map((exercises||[]).map(x=>[x.id,x]));
    if(isFoundationActive(active)){
      if((state.foundationRecalls||[]).some(ev=>ev.session===state.completed+1))return false;
      const answers=active.ids.map((id,i)=>({id,...active.answers[i]}));
      (state.foundationRecalls??=[]).push({session:state.completed+1,recordedAt:new Date().toISOString(),answers});
      state.active=null;return true;
    }
    normalizeThemeOrder(state,active,byId);
    const record={
      mode:active.mode==='consolidation'?'consolidation':'parcours',
      session:state.completed+1,recordedAt:new Date().toISOString(),
      answers:active.ids.map((id,i)=>{
        const a=active.answers[i],q=byId.get(id);
        const reason=active.selection?.[i];
        return {id,result:a.result,choice:a.choice,assisted:a.assisted,
          hadFreeError:a.hadFreeError,...firstGuessEvidence(a),theme:q?.theme||null,
          difficulty:q?.difficulty??null,family:q?family(q):state.entries[id]?.family||null,
          micro:q?microKey(q):null,axis:q?axisKey(q):null,
          ...(validSelection(reason,id)?{
            selectionKind:reason.kind,selectionReason:reason.reason
          }:{})};
      })
    };
    if(record.mode==='parcours'&&validOrderReference(active.ids,active.orderReferenceIds))
      record.orderReferenceIds=active.orderReferenceIds.slice();
    if(!Array.isArray(state.journal))state.journal=[];
    state.journal.push(record);
    // Les séances ciblées consolident les preuves mais ne débloquent pas
    // artificiellement de nouvelles rubriques du parcours principal.
    if(state.active.mode==='consolidation'){
      state.lastConsolidation=reportFor(state.active,state.completed);
      state.lastConsolidatedAt=state.completed;
    }else state.completed++;
    state.active=null;return true;
  }
  function adjustDifficulty(state,choice){
    const delta={increase:1,same:0,decrease:-1};
    if(!state||state.active||state.completed<1||!Object.hasOwn(delta,choice))return false;
    if(!Array.isArray(state.difficultyFeedback))state.difficultyFeedback=[];
    const previous=state.difficultyFeedback.find(x=>x.session===state.completed);
    const old=previous?delta[previous.choice]:0;
    state.difficultyAdjustment=clamp((state.difficultyAdjustment||0)-old+delta[choice],-2,2);
    if(previous){previous.choice=choice;previous.recordedAt=new Date().toISOString();}
    else state.difficultyFeedback.push({
      session:state.completed,choice,recordedAt:new Date().toISOString()
    });
    return true;
  }
  // Mesure factuelle, strictement en lecture seule ; aucune cible de proportion
  // inventée et aucune reconstitution de la cause des anciens tirages.
  function selectionDiagnostics(state,last=5){
    const normal=(state.journal||[]).filter(x=>x.mode==='parcours');
    const recent=normal.slice(-clamp(int(last,5),1,100));
    const totals={reasons:{},themes:{},knownReasons:0,unknownReasons:0,questions:0};
    const perSession=recent.map(event=>{
      const reasons={},themes={},answers=event.answers||[];
      let knownReasons=0;
      for(const a of answers){
        themes[a.theme||'inconnue']=(themes[a.theme||'inconnue']||0)+1;
        const reason=SELECTION_REASONS.includes(a.selectionReason)?a.selectionReason:null;
        if(reason){reasons[reason]=(reasons[reason]||0)+1;knownReasons++;}
      }
      const counts=Object.values(themes).sort((a,b)=>b-a);
      const n=answers.length;
      const entry={session:event.session,questions:n,distinctThemes:counts.length,
        themes,reasons,knownReasons,unknownReasons:n-knownReasons,
        largestThemeCount:counts[0]||0,
        largestThemeShare:n?Number(((counts[0]||0)/n).toFixed(3)):0,
        topTwoThemeShare:n?Number(((counts[0]||0)+(counts[1]||0)).toFixed(0)/n):0};
      totals.questions+=n;totals.knownReasons+=knownReasons;totals.unknownReasons+=n-knownReasons;
      for(const [k,v] of Object.entries(themes))totals.themes[k]=(totals.themes[k]||0)+v;
      for(const [k,v] of Object.entries(reasons))totals.reasons[k]=(totals.reasons[k]||0)+v;
      return entry;
    });
    return {lastSessionsRequested:clamp(int(last,5),1,100),
      totalDetailedSessions:normal.length,observedSessions:recent.length,
      ...totals,perSession,
      note:'Les raisons ne sont disponibles que pour les séances créées avec ce suivi. Les séances historiques ne sont pas requalifiées et la répartition n’implique pas à elle seule un défaut pédagogique.'};
  }
  function exportProgress(state,exercises,quizRecords){
    const byId=new Map(exercises.map(q=>[q.id,q]));
    const journal=state.journal||[];
    const archivedJournal=state.audit3000Archive?.journal||[];
    const detailed=new Set([...journal,...archivedJournal.map(x=>x.event)].filter(x=>x.mode==='parcours').map(x=>x.session)).size;
    const questions=Object.entries(state.entries||{}).map(([id,r])=>{
      const q=byId.get(id);
      return {id,theme:q?.theme||null,difficulty:q?.difficulty??null,
        micro:q?microKey(q):null,axis:q?axisKey(q):null,
        family:r.family,lastResult:r.result,lastSession:r.lastSession,
        attemptsRecorded:r.seen,consecutiveIndependentSuccesses:r.streak,
        nextEligibleSession:r.due,assisted:r.assisted,
        assessedResult:r.assessment||null};
    });
    const counts=new Map();
    for(const event of journal)for(const a of event.answers){
      const concept=a.micro||'rubrique:'+(a.theme||'inconnue');
      const key=concept;
      const old=counts.get(key)||{concept:key,attempts:0,correct:0,independent:0};
      old.attempts++;if(a.result==='correct')old.correct++;
      if(a.result==='correct'&&!a.assisted&&!a.hadFreeError)old.independent++;
      counts.set(key,old);
    }
    return {
      format:'QPJB_PROGRESS_EXPORT_1',exportedAt:new Date().toISOString(),
      storageKeys:{parcours:'qpjb-sef-parcours-01',quiz:'qpjb-sef-entrainement-01'},
      limitations:{
        historicalSessionsWithoutDetailedAnswers:Math.max(0,state.completed-detailed),
        note:'Les séances antérieures à la création du journal n’ont pas leurs réponses détaillées reconstituées. Le suivi par question et les anciennes réponses du Quiz sont limités aux données réellement conservées.'+(state.audit3000Archive?' Les observations antérieures à une révision pédagogique sont conservées dans historicalAuditArchive et exclues des preuves actuelles. Les agrégats concernés repartent prudemment sans réévaluation rétroactive.':'')
      },
      summary:{completedSessions:state.completed,recordedDetailedSessions:detailed,
        totalQuestionEntries:questions.length,difficultyAdjustment:state.difficultyAdjustment||0},
      sessions:journal,
      ...(state.audit3000Archive?{historicalAuditArchive:state.audit3000Archive}:{}),
      ...(state.foundationRecalls?.length?{supplementalFoundationPractice:state.foundationRecalls}:{}),
      selectionDiagnostics:selectionDiagnostics(state,5),
      currentSession:state.active||null,
      questions,
      repetitions:{questions:questions.filter(q=>q.attemptsRecorded>1).map(q=>({id:q.id,count:q.attemptsRecorded})),
        concepts:[...counts.values()]},
      mastery:{skills:state.skills,micros:state.micros,axes:state.axes,
        dashboard:dashboard(state,exercises)},
      difficultyFeedback:state.difficultyFeedback||[],
      algorithmState:state,
      quizQuestionHistory:quizRecords||{}
    };
  }
  // Un export est un rapport accompagné de l'état réellement enregistré.
  // Ne jamais réimporter les agrégats du rapport comme s'ils étaient des
  // preuves, ni écrire la clé du Quiz classique en restaurant le parcours.
  function importProgress(raw){
    let backup;
    try{backup=typeof raw==='string'?JSON.parse(raw):raw}
    catch(_){throw Error('Le fichier ne contient pas un JSON valide.')}
    if(!backup||Array.isArray(backup)||backup.format!=='QPJB_PROGRESS_EXPORT_1'||
      backup.storageKeys?.parcours!=='qpjb-sef-parcours-01')
      throw Error('Ce fichier n’est pas un export de progression V1 QPJB.');
    const old=backup.algorithmState;
    if(!old||Array.isArray(old)||old.version!==VERSION||
      !Number.isInteger(old.completed)||old.completed<0||old.completed>100000||
      !old.entries||typeof old.entries!=='object'||Array.isArray(old.entries)||
      !old.skills||typeof old.skills!=='object'||Array.isArray(old.skills)||
      backup.summary?.completedSessions!==old.completed)
      throw Error('État de progression manquant ou incohérent.');
    const restored=loadObserved(old);
    // Un ancien journal incomplet reste incomplet : ni invention ni perte.
    if(Object.keys(restored.entries).length!==Object.keys(old.entries).length||
      (old.active&&!restored.active)||
      restored.journal.length!==(Array.isArray(old.journal)?old.journal.length:0)||
      (restored.foundationRecalls?.length||0)!==(Array.isArray(old.foundationRecalls)?old.foundationRecalls.length:0))
      throw Error('Sauvegarde incohérente : aucune donnée n’a été remplacée.');
    return applyAudit3000Revision(restored,old);
  }
  // Tableau V1.5 : consultation uniquement. Pas de modification du tirage
  // ni de reconstruction spéculative de l'historique.
  const DASH_LABELS={
    upcoming:'À découvrir',available:'Disponible',discovering:'En découverte',
    consolidating:'À consolider',confirmed:'Acquis confirmés',
    unassessed:'Non évalué',working:'En cours',reinforce:'À retravailler',
    repeated:'Réussites répétées'
  };
  function dashboard(state,exercises){
    const entries=state.entries||{};
    const themes=ROADMAP.map(([id,intro])=>{
      const pool=exercises.filter(x=>x.theme===id);
      const seen=pool.filter(x=>Object.hasOwn(entries,x.id));
      const autonomous=x=>entries[x.id].result==='correct'&&!entries[x.id].assisted;
      const independent=seen.filter(autonomous).length;
      const helped=seen.filter(x=>entries[x.id].result==='correct'&&entries[x.id].assisted).length;
      const wrong=seen.filter(x=>entries[x.id].result==='wrong').length;
      const skipped=seen.filter(x=>entries[x.id].result==='skipped').length;
      // Une seule observation par famille, la plus récente. En cas
      // d'égalité, garder la preuve prudente (une erreur prime).
      const families=new Map();
      for(const x of seen){
        const r=assessmentOf(entries[x.id]);if(!r)continue;
        const key=family(x),ok=r.result==='correct'&&!r.assisted,old=families.get(key);
        if(!old||r.lastSession>old.session)families.set(key,{session:r.lastSession,ok});
        else if(r.lastSession===old.session)old.ok=old.ok&&ok;
      }
      const recent=[...families.values()].sort((a,b)=>b.session-a.session);
      // Seules les évaluations ordinaires peuvent valider "Acquis confirmés".
      // Six familles évaluées récentes, avec toutes les égalités de la dernière séance.
      const cutoff=recent[Math.min(5,recent.length-1)]?.session;
      const recentFamily=recent.filter(r=>r.session>=cutoff);
      const doneSessions=new Set(recentFamily.filter(r=>r.ok&&r.session<state.completed).map(r=>r.session));
      const confirmed=recentFamily.length>=3&&recentFamily.every(r=>r.ok)&&doneSessions.size>=3;
      const status=!seen.length?(state.completed>=intro?'available':'upcoming'):
        confirmed?'confirmed':families.size>=3?'consolidating':'discovering';
      return {id,intro,status,total:pool.length,seen:seen.length,independent,helped,wrong,skipped,
        level:seen.length?levelFor(state,exercises,id):null};
    });
    function breakdown(labels,records,kind){
      return Object.entries(labels).map(([id,label])=>{
        const r=(records||{})[id];
        const count=exercises.filter(x=>(kind==='axis'?axisKey(x):microKey(x))===id).length;
        const attempted=!!r&&r.attempts>0;
        const status=!attempted?'unassessed':
          r.score<=-2&&r.attempts>=2?'reinforce':
          r.score===3&&r.independent>=3&&r.lastScoredSession!==null&&
            r.lastScoredSession<state.completed?'repeated':'working';
        return {id,label,status,covered:count,attempts:attempted?r.attempts:0,
          independent:attempted?r.independent:0};
      });
    }
    return {completed:state.completed,active:!!state.active,themes,
      micros:breakdown(MICRO_LABELS,state.micros,'micro'),
      axes:breakdown(AXIS_LABELS,state.axes,'axis'),
      distinct:themes.reduce((a,x)=>a+x.seen,0),
      independent:themes.reduce((a,x)=>a+x.independent,0),
      confirmed:themes.filter(x=>x.status==='confirmed').length,
      practiced:themes.filter(x=>x.seen>0).length,
      total:themes.reduce((a,x)=>a+x.total,0)};
  }
  function summary(state,exercises){
    const available=ROADMAP.filter(pair=>state.completed>=pair[1]);
    const attempted=new Set(Object.keys(state.entries||{}));
    const topicsDone=new Set(exercises.filter(x=>attempted.has(x.id)).map(x=>x.theme));
    return {session:state.completed+1,completed:state.completed,unlocked:available.length,
      practiced:topicsDone.size,seen:attempted.size,active:!!state.active};
  }
  return {eligibility,v52ReviewDebts,v52ReviewKey,v50TeachingRole,v50SpacingMetrics,v50SpacingOrder,v48RecallKey,v48RecallEvidence,v48RecallStatus,v47CoverageReceipt,v47DeferredGroups,v47PreparationTargets,v47CalendarAllowed,adaptiveDiagnostics,difficultyPace,createForTests:fixture=>{if(!fixture||fixture.schema!=='QPJB_PREREQUIS_V1'||Object.keys(fixture.byId||{}).some(id=>/^SEF-/i.test(id)))throw Error('Fixtures only; production IDs forbidden');return factory(fixture,sessionPlan)},VERSION,ROADMAP,INTRO,audit3000Revision:audit3000Enabled?AUDIT3000_REVISION:null,audit3000Risk:()=>Object.keys(AUDIT3000_RISK),MICRO_LABELS,microKey,weaknesses,AXIS_LABELS,AXIS_AUDIT,axisKey,axisWeaknesses,DASH_LABELS,dashboard,focusLabel,consolidationPlan,startConsolidation,startSupplemental604,empty,load,select,start,spaceFreshCourse,studySuggestions,record,move,finish,adjustDifficulty,exportProgress,importProgress,selectionDiagnostics,SELECTION_REASONS,summary,levelFor};
});