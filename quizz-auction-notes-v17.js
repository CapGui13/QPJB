(function(root,factory){root.QPJBAuctionNotesV17=factory();})(globalThis,function(){
'use strict';
// Only decision-relevant information not recoverable from the displayed standard auction.
// Raw data is never erased. External opponents' methods, incomplete starting state,
// and explicitly nonstandard agreements are distinguished from standard definitions.
function visibleNote(call,auction,index,context=''){
 const m=String(call).match(/^\s*([^:]+)\s*:\s*(.*?)\s*\(([^()]*)\)\s*$/);if(!m)return '';
 const [,role,bid,note]=m;const opponent=/adversaire|est|ouest/i.test(role);
 if(/accord QPJB/i.test(note))return note;
 // Opponents' actual methods are external information, not something the pupil
 // can always deduce from a bare call. Preserve a specified nonstandard meaning.
 if(opponent&&/conventionnel|fort indéterminé|unicolore fort|gambling|artificiel|bicolore/i.test(note))return note;
 if(opponent&&/^(?:1SA|2SA)$/.test(bid)&&/\d{2}\s*[–-]\s*\d{2}/.test(note)&&!new RegExp(bid==='1SA'?'15[–-]17':'20[–-]21').test(note.replace(/\s/g,'')))return note;
 // A partner's control type or explicitly verified controls are not inferable
 // merely from the denomination. Keep concrete facts when the context lacks them.
 if(/partenaire/i.test(role)&&/contrôle/i.test(note)&&/par (?:l[’']As|le Roi|singleton)|(?:As|Roi) dans sa couleur/i.test(note)&&!context.toLowerCase().includes(note.toLowerCase()))return note;
 if(/contrôles extérieurs vérifiés/i.test(note)&&!/contrôles extérieurs (?:ont été |sont )?vérifiés/i.test(context))return 'Contrôles extérieurs vérifiés'+(/atout (Pique|Cœur|Carreau|Trèfle)/i.test(note)?' ; '+note.match(/atout (Pique|Cœur|Carreau|Trèfle)/i)[0]+' agréé':'');

 // A known agreed trump is not always recoverable in truncated Blackwood auctions.
 const trump=note.match(/atout (Pique|Cœur|Carreau|Trèfle)/i);
 if(trump&&/blackwood/i.test(note)){
  const suit={'pique':'♠','cœur':'♥','carreau':'♦','trèfle':'♣'}[trump[1].toLowerCase()];
  const before=auction.slice(0,index).filter(a=>/^(Vous|Partenaire)\s*:/.test(a));
  const established=['Vous','Partenaire'].every(r=>before.some(a=>new RegExp('^'+r+'\\s*:\\s*[1-7]'+suit).test(a)));
  if(!established&&!/atout\s+(?:de\s+)?(?:pique|cœur|carreau|trèfle)/i.test(context))return 'Atout '+trump[1]+' agréé';
  return '';
 }
 // Direction can be necessary if the initial seat is not reconstructible from the abbreviated auction.
 const pos=note.match(/(?:[34]e position|en (?:première|troisième) position|à gauche|à droite|d'entrée)/i);
 if(pos&&!auction.slice(0,index).some(a=>/Passe/.test(a))&&!/position|à gauche|à droite|d’entrée|d'entrée/i.test(context))return pos[0];
 // The adversary does not necessarily play our system. Preserve explicit nonstandard meanings
 // and disambiguation of an opponent's double or artificial intervention.
 if(opponent&&/landy|michaël|bicolore|gambling|artificiel|d['’]entame|entame|d['’]appel|naturel|faible|barrage/i.test(note)){
  const before=auction.slice(0,index).filter(a=>!/\bPasse\b/.test(a));
  if(/landy|michaël|bicolore|gambling|artificiel|entame|d['’]appel/i.test(note))return note;
  if(/^[2-7][♣♦♥♠]|^(Contre|Surcontre)$/.test(bid)&& (before.some(a=>/1SA|2SA/.test(a))||/^[2][♣♦]/.test(bid)))return note;
 }
 return '';
}
// Contexts may include decision-relevant information (vulnerability, omitted auction,
// earlier passes, an opponent's methods, intent). Only remove known redundant reminders.
function displayContext(q,original){
 let t=String(original??q.displayContext??'').trim();if(!t)return '';
 // V19: reconcile the report and application rather than using report-only exceptions.
 const reportOnlyRedundancies=new Set(['SEF-Q400-A-026','SEF-PN26-M1-005','SEF-PN26-M1-021','SEF-PN26-M1-032','SEF-Q400-A-041','SEF-Q400-A-039','SEF-Q26-M1-012','SEF-N045-1','SEF-PN26-M1-022','SEF-PN26-M1-023','SEF-Q400-A-062','SEF-V3-002-1','SEF-V3-004-1','SEF-V44-014','SEF-V486-008','SEF-Q26-M2-021']);
 if(reportOnlyRedundancies.has(q.id))return '';
 if(q.id==='SEF-V486-007')return 'Vous estimez votre ouverture insuffisante pour accepter la proposition.';
 // V19: individual audit of game tries; keep the intent only if the choice depends on it.
 const noTryReminder=new Set(['SEF-V4-009-1','SEF-V4-010-1','SEF-V4-011-1','SEF-V4-012-1','SEF-V4-021-1','SEF-V4-022-3','SEF-V4-023-3','SEF-V4-024-2','SEF-V44-050','SEF-V44-051','SEF-V44-053','SEF-V44-054','SEF-V416-005','SEF-V418-006','SEF-V421-011','SEF-V423-002','SEF-V423-003','V2-M3-033','V2-M3-034','SEF-Q400-A-091','SEF-Q400-A-092','SEF-Q400-A-095','SEF-Q400-A-089']);
 if(noTryReminder.has(q.id))return '';
 const concise={
 'SEF-V44-052':'Vous souhaitez vérifier les compléments à Trèfle avant de décider de la manche.',
 'SEF-V423-001':'Vous souhaitez vérifier les compléments à Cœur avant de décider de la manche.',
 'V2-M3-037':'Vous souhaitez vérifier les compléments dans votre deuxième couleur.',
 'V2-M3-038':'Vous souhaitez consulter le partenaire sur la valeur globale de son soutien.',
 'SEF-Q400-A-090':'Vous n’avez pas passé d’entrée ; les adversaires passent. Vous souhaitez vérifier les compléments dans votre deuxième couleur.',
 'SEF-Q400-A-083':'Vulnérabilité favorable. Vous souhaitez gêner une éventuelle reprise adverse sans inviter à la manche.',
 'SEF-V4-017-2':'Vulnérabilité favorable. Vous souhaitez gêner les adversaires sans inviter à la manche.',
 'V2-M3-036':'Vulnérabilité favorable. Vous souhaitez gêner les adversaires sans inviter à la manche.',
 'V2-M3-039':'Vous souhaitez laisser le choix de la manche au partenaire malgré le fit majeur établi.',
 'SEF-L29-002':'Quelle redemande exprime une proposition naturelle de manche à Sans-Atout, plutôt qu’un soutien artificiel à Pique ?',
 'V1-M3-005':'Est intervient à 1SA naturel (15–17 H). Vous n’avez pas passé, tous non vulnérables. Accord : Landyk faible (deux majeures au moins 5–4), 2♥ naturel, Contre punitif.'
 };
 if(Object.hasOwn(concise,q.id))return concise[q.id];

 // V18: remove repeated rules and visible hand, preserving decision-relevant facts.
 if(/^Vous avez ouvert 1[♥♠] et votre partenaire vous a soutenu à 2[♥♠] \(soutien simple : environ 6–10 HLD\)\. Avec \d+ H et une main [\d-]+, quelle est votre redemande \?$/i.test(t))return '';
 t=t.replace(/\s*2SA fitté = exactement trois atouts et 11–12 HLD\.\s*$/i,'').trim();
 if(q.id==='SEF-C2-009')return 'Atout Cœur agréé ; Blackwood cinq clés, réponses 30–41.';
 if(['SEF-V416-006','SEF-Q400-A-094','SEF-V421-012','SEF-Q400-A-093','SEF-V3-021-2','SEF-V3-023-2','SEF-L07-002'].includes(q.id))return '';

 const calls=q.auction.map(a=>String(a).replace(/\s*\([^)]*\)\s*$/,'').trim());
 const compact=calls.filter(a=>!a.endsWith(': Passe'));
 const standardNT=compact.length>=2&&/^(Vous|Partenaire) : [12]SA$/.test(compact[0])&&/^(Vous|Partenaire) : [23][♣♦♥]$/.test(compact[1])&&compact[0].split(':')[0]!==compact[1].split(':')[0]&&!compact.some(a=>/^Adversaire/.test(a));
 if(standardNT){
   if(/^Stayman SEF à quatre réponses\.$/i.test(t))return '';
   if(/^Votre partenaire fait un Texas (?:Pique|Cœur) sur votre ouverture de [12]SA\. Les adversaires passent\.$/i.test(t))return '';
   if(/^Vous avez ouvert de [12]SA(?: \([^)]*\))?\. Votre partenaire fait un Stayman à quatre réponses[ ;,]+les adversaires passent\.$/i.test(t))return '';
   if(/^Vous ouvrez de [12]SA(?: \([^)]*\))?\. (?:Votre partenaire fait un Stayman à quatre réponses|Le partenaire répond [23]♣ Stayman à quatre réponses)\.(?: Les adversaires passent\.)?$/i.test(t))return '';
   if(q.id==='SEF-Q26-M2-008')return 'Le partenaire possède les valeurs nécessaires pour imposer la manche.';
 }
 const roudi=compact.length>=3&&/^(Vous|Partenaire) : 1[♣♦]$/.test(compact[0])&&/^(Vous|Partenaire) : 1[♥♠]$/.test(compact[1])&&/^(Vous|Partenaire) : 1SA$/.test(compact[2])&&!compact.some(a=>/^Adversaire/.test(a));
 if(roudi&&/^(?:Redemande de 1SA : 12[–-]14 H\. Roudi à trois réponses\.|Roudi à trois réponses utilisé au QPJB\.)$/i.test(t))return '';
 if(q.id==='V2-M1-027')return 'Vous n’avez pas passé d’entrée. Les adversaires passent.';
 if(q.id==='V1-M5-001'||q.id==='SEF-V44-063')return '';
 if(roudi&&/^Après 1[♣♦]–1[♥♠]–1SA, (?:le partenaire répond 2[♥♠] à votre Roudi|votre Roudi reçoit la réponse 2♦)\. Quelle?/.test(t))return '';
 if(/^Réponse selon le Multi-Landy QPJB\.$/i.test(t))return '';
 if(/^Rubensohl : quelle conclusion \?$/i.test(t))return '';
 if(q.id==='SEF-V45-025')return 'Vous êtes non vulnérable.';
 if(q.id==='SEF-Q400-D-047'||q.id==='SEF-Q400-D-041'||q.id==='SEF-Q400-D-045'||q.id==='SEF-Q400-D-044')return 'Vous êtes non vulnérable.';
 if(q.id==='SEF-Q685-D-040')return 'Vulnérabilité favorable.';
 if(q.id==='SEF-Q685-D-041')return 'Tous non vulnérables.';

 if(q.id==='SEF-Q685-B-169'||q.id==='SEF-Q685-B-154')return t.replace(/Quelle suite au Drury \?/i,'Quelle redemande choisissez-vous ?');
 if(q.id==='SEF-V4-101-2')return 'Ouverture tactique en troisième position, à vulnérabilité favorable.';
 // A standard major opening followed by 1SA is non forcing, as explicitly agreed
 // for this SEF quiz. Do not remind the learner of that rule in the question.
 if(compact.length>=2&&/^(Vous|Partenaire) : 1[♥♠]$/.test(compact[0])&&/^(Vous|Partenaire) : 1SA$/.test(compact[1])&&!compact.some(a=>/^Adversaire/.test(a))){
   t=t.replace(/\s*\(?Dans le SEF de ce Quiz, 1SA est non forcing\.\)?/gi,'').replace(/\s*\(En SEF, la réponse de 1SA est non forcing\.\)/gi,'').trim();
   if(/^Vous avez ouvert et votre partenaire a répondu au palier de 1\.$/i.test(t))return '';
 }
 return t;
}
function displayAuction(q){return q.auction.map((a,i)=>{const m=String(a).match(/^(.*?)\s*\(([^()]*)\)\s*$/);if(!m)return a;const n=visibleNote(a,q.auction,i,q.displayContext||'');return m[1].trim()+(n?' ('+n+')':'');});}
return {visibleNote,displayAuction,displayContext};

});