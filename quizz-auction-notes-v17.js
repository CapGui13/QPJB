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
const editorialV31Contexts=Object.freeze({"SEF-V44-053":"Vous souhaitez vérifier les compléments à Carreau avant de décider de la manche.","SEF-L21-005":"2SA fitté : trois Cœurs, 11–15 HLD. Le retour à 3♥ montre un ouvreur minimum.","SEF-L21-006":"2SA fitté : trois Cœurs, 11–15 HLD. Le retour à 3♥ montre un ouvreur minimum.","SEF-L21-007":"Le choix de la manche reste ouvert.","V2-M5-011":"Dans le traitement des rencontres du QPJB, quelle enchère décrit le mieux votre main ?","SEF-V44-045":"Contre d’appel.","SEF-L36-005":"","SEF-V486-023":"","SEF-V486-024":"","SEF-V486-025":"","SEF-L27-002":"","SEF-Q26-M4-006":"Tous non vulnérables.","SEF-V44-011":"Tournoi par paires. Vulnérabilité favorable (non vulnérable contre vulnérables).","SEF-V44-012":"Tournoi par paires. Vulnérabilité favorable (non vulnérable contre vulnérables).","SEF-L10-021":"Tous non vulnérables. Parmi les quatre propositions, laquelle est naturelle et ne promet pas un bicolore ?","SEF-C2-008":"Michaëls précisés. Vulnérabilité favorable.","SEF-V45-049":"Michaëls précisés. Vulnérabilité favorable.","SEF-L13-012":"SEF 2024. Quelle intervention conventionnelle décrit simultanément les deux couleurs longues ?","SEF-V477-010":"Michaëls précisés. Quelle préférence simple ?","SEF-V477-009":"Michaëls précisés. Quelle préférence simple ?","SEF-V477-007":"Michaëls précisés. Quelle préférence simple ?","SEF-V477-003":"Michaëls précisés. Quelle préférence simple ?","SEF-V477-001":"Michaëls précisés. Quelle préférence simple ?","SEF-V477-002":"Michaëls précisés. Quelle préférence simple ?","SEF-V477-005":"Michaëls précisés. Quelle préférence simple ?","SEF-V477-006":"Michaëls précisés. Quelle préférence simple ?","SEF-V477-008":"Michaëls précisés. Le partenaire peut être faible. Quelle préférence simple ?","SEF-V478-002":"Tournoi par paires. Vulnérabilité favorable. Michaëls précisés. Quelle action compétitive privilégiez-vous ?","SEF-V478-003":"Michaëls précisés. Quelle décision prenez-vous ?","SEF-V478-004":"Michaëls précisés. Vulnérabilité favorable. Quelle surenchère est raisonnable ?","SEF-V478-006":"Michaëls précisés. Vulnérable contre non vulnérables. Si vous décidez de poursuivre dans votre meilleur fit, quelle couleur annoncez-vous ?","SEF-V478-007":"Michaëls précisés. Quelle décision prenez-vous ?","SEF-V478-009":"Michaëls précisés. Votre camp est non vulnérable. Quelle préférence compétitive privilégiez-vous ?","SEF-V478-010":"Michaëls précisés. Votre camp est non vulnérable. Quelle préférence compétitive privilégiez-vous ?","SEF-V478-011":"Michaëls précisés. Quelle décision prenez-vous ?","SEF-V478-012":"Michaëls précisés. Votre camp est non vulnérable. Quelle préférence compétitive privilégiez-vous ?","SEF-V478-013":"Michaëls précisés. Votre camp est non vulnérable. Quelle préférence compétitive privilégiez-vous ?","SEF-017-1":"","SEF-018-2":"","SEF-N028-1":"","SEF-Q400-D-047":"Multi-Landy QPJB. Vous êtes non vulnérable.","SEF-Q400-D-041":"Multi-Landy QPJB. Vous êtes non vulnérable.","SEF-Q400-D-045":"Multi-Landy QPJB. Vous êtes non vulnérable.","SEF-Q400-D-044":"Multi-Landy QPJB. Vous êtes non vulnérable.","SEF-V45-025":"Multi-Landy QPJB. Vous êtes non vulnérable.","SEF-Q685-D-040":"Multi-Landy QPJB. Vulnérabilité favorable.","SEF-Q685-D-041":"Multi-Landy QPJB. Tous non vulnérables.","SEF-Q685-D-047":"Votre partenaire intervient en Landy (accord QPJB). Vous cherchez la partielle au moindre palier.","SEF-Q685-D-048":"Votre partenaire intervient en Landy (accord QPJB). Vous cherchez la partielle au moindre palier.","SEF-Q685-D-049":"Vous jouez le Landy selon l’accord QPJB.","SEF-Q685-D-050":"Vous jouez le Landy selon l’accord QPJB.","SEF-Q400-D-050":"Vous jouez le Landy selon l’accord QPJB.","SEF-Q685-D-054":"Vous jouez le Landy selon l’accord QPJB.","SEF-L28-001":"Appliquez le traitement fort du bicolore Pique–Trèfle 5–5 retenu dans QPJB.","SEF-Q400-D-040":"Appliquez le traitement fort du bicolore Pique–Trèfle 5–5 retenu dans QPJB.","SEF-Q685-D-036":"Appliquez le traitement fort du bicolore Pique–Trèfle 5–5 retenu dans QPJB.","SEF-N002-1":"Appliquez le traitement QPJB des mains régulières avec une majeure cinquième.","SEF-N003-1":"Appliquez le traitement QPJB des mains régulières avec une majeure cinquième.","V2-M1-010":"Appliquez le traitement QPJB des mains régulières avec une majeure cinquième.","SEF-L01-E-02":"Les deux camps sont vulnérables.","SEF-L01-E-04":"Vulnérabilité favorable.","SEF-L01-E-01":"Les deux camps sont non vulnérables.","SEF-L20-001":"SEF 2024.","SEF-V417-002":"2♣ est naturel et auto-forcing.","SEF-L13-020":"","SEF-L31-002":"","SEF-L29-003":"Le 2♣ du partenaire est naturel.","SEF-L20-004":"L’ouverture adverse de 2♥ est un deux faible naturel.","SEF-L26-003":"","SEF-L30-002":"","V2-M4-006":"Vulnérabilité favorable.","V2-M2-041":"Ouverture de 3SA gambling : mineure septième maîtresse, sans As ni Roi annexe.","SEF-L06-027":"","SEF-V412-016":"Stayman classique, sans intervention.","SEF-V423-006":"","SEF-L15-001":"","SEF-L15-002":"","SEF-L16-001":"","SEF-L16-002":"","SEF-L16-003":"","SEF-L16-004":"","SEF-L16-005":"","SEF-L34-001":"","SEF-L34-002":"","V2-M3-019":"","V2-M3-020":"","V2-M3-021":"","V2-M3-022":"","V2-M3-023":"","V2-M3-024":"","SEF-L18-006":"","SEF-L37-005":"","SEF-Q26-M2-018":"","SEF-Q26-M2-019":"","SEF-PN26-M1-018":"","SEF-PN26-M1-019":"","SEF-V44-030":"","SEF-V3-023-1":"","SEF-V416-012":"","SEF-V416-013":"","SEF-L25-001":"Appliquez l’accord QPJB après le contre d’entame du Stayman.","SEF-L25-002":"Appliquez l’accord QPJB après le contre d’entame du Stayman.","SEF-L25-003":"Appliquez l’accord QPJB après le contre d’entame du Stayman.","SEF-L25-004":"Appliquez l’accord QPJB après le contre d’entame du Texas majeur.","SEF-L25-005":"Appliquez l’accord QPJB après le contre d’entame du Texas majeur.","SEF-L25-006":"Appliquez l’accord QPJB après le contre d’entame du Texas majeur.","SEF-PN26-M1-017":"Appliquez l’accord QPJB après le contre d’entame du Texas majeur.","SEF-PN26-M1-027":"Appliquez l’accord QPJB après le contre d’entame du Texas majeur.","SEF-L01-D-04":"Rubensohl QPJB.","SEF-Q400-D-060":"Rubensohl QPJB.","SEF-Q685-D-073":"Rubensohl QPJB.","SEF-Q685-B-123":"Vous recherchez la meilleure manche, sans ambition de chelem.","SEF-Q685-B-163":"Vous recherchez la meilleure manche, sans ambition de chelem."});
const editorialV32Contexts=Object.freeze({"SEF-020-1":"","SEF-N031-2":"","SEF-N031-1":"","SEF-L15-003":"","SEF-L22-005":"Accord QPJB : rencontres à saut, cue-bid sauté Splinter.","SEF-L22-006":"Accord QPJB : rencontres à saut, cue-bid sauté Splinter.","V2-M6-043":"Accord QPJB : rencontres à saut, cue-bid sauté Splinter.","SEF-L23-002":"Accord QPJB : doubles sauts du répondant = Splinters sur la seconde couleur de l’ouvreur.","SEF-Q26-M3-007":"Accord QPJB : doubles sauts du répondant = Splinters sur la seconde couleur de l’ouvreur.","SEF-Q685-C-068":"Tous non vulnérables. Sans Contre de soutien codé à trois cartes.","SEF-Q685-C-070":"Tous non vulnérables. Sans Contre de soutien codé à trois cartes.","SEF-Q685-C-094":"Tous non vulnérables. Sans Contre de soutien codé à trois cartes.","SEF-Q685-C-072":"Tous non vulnérables. Sans Contre de soutien codé à trois cartes.","SEF-V471-001":"Sans Contre de soutien codé à trois cartes.","SEF-V471-002":"Sans Contre de soutien codé à trois cartes.","SEF-L28-005":"3♥ naturel forcing, au moins sixième.","SEF-V3-036-2":"Quelle intervention naturelle privilégier ?","SEF-Q26-M5-002":"Non vulnérable contre vulnérables. Quelle intervention naturelle privilégier ?","SEF-V478-001":"Si vous décidez de surenchérir, appliquez le repère des atouts connus.","SEF-V478-005":"Si vous décidez de surenchérir, appliquez le repère des atouts connus.","SEF-Q685-D-175":"Gambling QPJB : mineure maîtresse d’au moins sept cartes. Vulnérabilité favorable.","SEF-Q685-D-170":"Gambling QPJB : mineure maîtresse d’au moins sept cartes."});
const editorialV33Contexts=Object.freeze({"SEF-L08-026":"Quelle réponse naturelle à la couleur privilégiez-vous ?","SEF-L16-007":"Accord de travail : le Spoutnik peut cacher un fit fort.","SEF-L37-001":"Michaël précisé : les deux majeures.","V1-M4-007":"Accord de travail QPJB : bicolores après soutien mineur adverse. Vulnérabilité favorable.","V1-M4-006":"Accord de travail QPJB : bicolores après soutien mineur adverse. Vulnérabilité favorable."});
const editorialV36Contexts={
 "SEF-L22-006": "Accord QPJB : rencontres à saut et cue-bid sauté Splinter. Avec un fit de manche, la courte est prioritaire même si la main permet d’envisager le chelem.",
 "SEF-L01-B-05": "Hypothèse de la séquence : 4♥ agrée les Piques et montre un contrôle Cœur. Les contrôles mineurs sont détenus par la main.",
 "V2-M6-043": "Accord QPJB : rencontres à saut et cue-bid sauté Splinter. Avec un fit de manche, la courte est prioritaire même si la main permet d’envisager le chelem.",
 "V2-M6-044": "Accord QPJB : cue-bid sauté dans la couleur adverse = Splinter.",
 "V1-M4-006": "Accord QPJB : les bicolores précisés s’appliquent après un soutien mineur adverse. Vulnérabilité favorable.",
 "V1-M4-007": "Accord QPJB : les bicolores précisés s’appliquent après un soutien mineur adverse. Vulnérabilité favorable.",
 "SEF-L36-002": "Accord QPJB : sur le Spoutnik généralisé, le cue-bid à saut de l’ouvreur décrit le tricolore fort et la courte dans l’intervention.",
 "SEF-V486-014": "Accord QPJB : le Contre permet de distinguer une majeure quatrième d’une majeure plus longue après l’enchère du n°3.",
 "V2-M4-035": "Accord QPJB : le Contre permet de distinguer une majeure quatrième d’une majeure plus longue après l’enchère du n°3.",
 "V2-M4-036": "Accord QPJB : le Contre permet de distinguer une majeure quatrième d’une majeure plus longue après l’enchère du n°3.",
 "V2-M4-039": "Vous cherchez à annoncer naturellement votre meilleure couleur, sans inventer un fit.",
 "V2-M4-040": "",
 "SEF-V411-009": "Vous souhaitez demander à l’ouvreur de préciser sa force par un relais conventionnel, sans fixer le contrat.",
 "SEF-V44-023": "Vous souhaitez demander à l’ouvreur de préciser sa force par un relais conventionnel, sans fixer le contrat.",
 "SEF-V49-041": "Vous souhaitez demander à l’ouvreur de préciser sa force par un relais conventionnel, sans fixer le contrat."
};
// V38: verified examples from real use; presentation only, no answer or raw data change.
const editorialV38Contexts=Object.freeze({"SEF-Q400-A-027":"","SEF-V44-008":""});
function legacyDisplayContext(q,original){
 if(Object.hasOwn(editorialV38Contexts,q.id))return editorialV38Contexts[q.id];
 if(Object.prototype.hasOwnProperty.call(editorialV36Contexts,q.id))return editorialV36Contexts[q.id];
 if(Object.prototype.hasOwnProperty.call(editorialV33Contexts,q.id))return editorialV33Contexts[q.id];
 if(Object.prototype.hasOwnProperty.call(editorialV32Contexts,q.id))return editorialV32Contexts[q.id];
 if(Object.prototype.hasOwnProperty.call(editorialV31Contexts,q.id))return editorialV31Contexts[q.id];
 if(["V2-M1-013", "SEF-V419-001", "SEF-Q400-A-023", "SEF-Q26-M1-004", "SEF-V3-103-4", "SEF-Q685-C-104", "SEF-Q400-C-075", "SEF-N002-2"].includes(q.id))return q.context;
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
// V38 M4-A: exact previously displayed texts, reviewed against the effective
// auction for all occurrences in the pinned 3008-card inventory.
// No generic deletion of vulnerability, opponent methods, or omitted facts.
// This layer does not alter raw context, the rules, or the correction.
const v38M4Redundant=Object.freeze([
  [
    "Les adversaires passent et vous n’avez pas passé avant cette séquence.",
    57
  ],
  [
    "Vous n'avez pas passé et les adversaires passent.",
    46
  ],
  [
    "Vous n'avez pas passé et les adversaires sont silencieux.",
    20
  ],
  [
    "Le changement de couleur au palier de 2 est auto-forcing (le répondant s’engage aussi à reparler sur une redemande économique non fittée).",
    20
  ],
  [
    "Votre partenaire a ouvert en mineure, vous avez répondu en majeure et il a redemandé 1SA (12–14 H). Les adversaires passent.",
    8
  ],
  [
    "Après votre Roudi, l'ouvreur a répondu 2♥ : trois Cœurs et une ouverture minimum.",
    4
  ],
  [
    "Les adversaires passent. Votre partenaire a décrit un bicolore cher fort, forcing.",
    3
  ],
  [
    "Vous avez ouvert de 1♦ et redemandé 1SA. Votre partenaire annonce 2♣ (Roudi à trois réponses).",
    2
  ],
  [
    "Barème SEF des As. Les enchères adverses non indiquées sont des Passes.",
    9
  ],
  [
    "Réponses conventionnelles aux As.",
    4
  ],
  [
    "Les enchères adverses non indiquées sont des Passes.",
    7
  ],
  [
    "Drury fitté.",
    4
  ],
  [
    "Les adversaires passent. Appliquez le traitement QPJB après Passe initial et ouverture majeure en troisième ou quatrième position.",
    8
  ]
]);
const v38M4Exact=new Set(v38M4Redundant.map(([t])=>t));
// M4-B: individual review of the hand, auction, choices and correction.
// Keep ambiguous preventive raises and explicitly fixed objectives after minor Texas.
const v38M4HintIds=new Set(["SEF-047-1","SEF-N112-2","SEF-N113-1","SEF-V416-004","SEF-V417-009","V2-M3-030","SEF-V44-023","SEF-V49-041","SEF-V411-009","SEF-V44-052","SEF-V44-053","SEF-V423-001","V2-M3-037","V2-M3-038","V2-M3-039","SEF-L14-013","SEF-L01-A-01","SEF-L01-A-02","SEF-L01-A-03","SEF-L01-A-05","SEF-L01-A-06","SEF-L01-B-01","SEF-L01-B-02","SEF-L01-B-03","SEF-L01-B-04","SEF-L01-B-06","V2-M5-029","V2-M5-030","SEF-Q685-D-075","SEF-Q685-D-118","SEF-Q685-D-119"]);
// M4-C: reviewed against the effective M4-B inventory (3008 cards).
// For truncated Blackwood, keep the missing agreed trump and identify 4SA;
// do not disclose the answer scale. Opponent-specific meanings remain visible.
const v38M4C=Object.freeze({
  "SEF-N098-1": "",
  "SEF-N098-2": "",
  "SEF-V44-007": "",
  "SEF-V49-033": "",
  "SEF-V45-005": "",
  "SEF-V45-006": "",
  "SEF-V45-013": "",
  "SEF-V45-014": "",
  "SEF-V45-015": "",
  "SEF-V45-020": "",
  "SEF-V45-021": "",
  "SEF-V45-056": "",
  "SEF-V45-057": "",
  "SEF-V475-001": "",
  "SEF-V475-002": "",
  "SEF-V475-003": "",
  "SEF-V475-004": "",
  "SEF-V475-005": "",
  "SEF-V477-011": "",
  "SEF-V477-012": "",
  "SEF-V477-013": "",
  "SEF-V477-014": "",
  "SEF-V484-005": "",
  "SEF-V484-006": "",
  "SEF-V484-007": "",
  "SEF-V484-008": "",
  "SEF-V484-009": "",
  "SEF-V484-010": "",
  "SEF-V473-009": "",
  "SEF-V473-010": "",
  "SEF-V475-009": "",
  "SEF-V475-010": "",
  "SEF-V479-005": "",
  "SEF-V479-006": "",
  "SEF-V479-010": "",
  "SEF-V479-011": "",
  "SEF-V479-012": "",
  "SEF-V479-013": "",
  "SEF-V479-014": "",
  "SEF-V479-015": "",
  "SEF-V484-001": "",
  "SEF-V484-002": "",
  "SEF-V484-003": "",
  "SEF-V484-004": "",
  "SEF-V484-011": "",
  "SEF-V484-012": "",
  "SEF-V484-013": "",
  "SEF-V484-014": "",
  "SEF-V486-028": "",
  "SEF-V486-030": "",
  "SEF-L01-F-01": "",
  "SEF-L01-F-02": "",
  "SEF-L14-007": "",
  "SEF-L21-003": "",
  "SEF-L18-005": "",
  "SEF-L35-001": "",
  "SEF-L19-001": "",
  "SEF-L19-002": "",
  "SEF-L21-005": "",
  "SEF-L21-006": "",
  "SEF-L22-001": "",
  "SEF-L22-002": "",
  "SEF-L22-003": "",
  "SEF-L34-003": "",
  "SEF-L22-007": "",
  "SEF-L27-005": "",
  "SEF-L30-004": "",
  "SEF-L37-002": "",
  "SEF-L31-003": "",
  "SEF-L33-001": "",
  "SEF-L41-005": "",
  "SEF-L42-005": "",
  "V2-M3-005": "",
  "V2-M3-006": "",
  "V2-M3-017": "",
  "V2-M3-018": "",
  "V2-M6-001": "",
  "V2-M6-002": "",
  "V2-M6-003": "",
  "V2-M6-004": "",
  "V2-M6-007": "",
  "V2-M6-008": "",
  "V2-M6-009": "",
  "V2-M6-010": "",
  "V2-M6-011": "",
  "V2-M6-012": "",
  "V2-M6-015": "",
  "V2-M6-016": "",
  "V2-M6-017": "",
  "V2-M6-018": "",
  "V2-M6-019": "",
  "V2-M6-020": "",
  "V2-M6-021": "",
  "V2-M6-022": "",
  "V2-M6-031": "",
  "V2-M6-032": "",
  "V2-M6-033": "",
  "V2-M6-034": "",
  "V2-M6-035": "",
  "V2-M6-036": "",
  "SEF-PN26-M1-020": "",
  "SEF-PN26-M1-031": "",
  "SEF-V45-050": "Atout Pique agréé. 4SA Blackwood.",
  "SEF-V45-051": "Atout Pique agréé. 4SA Blackwood.",
  "SEF-V45-052": "Atout Pique agréé. 4SA Blackwood.",
  "SEF-V45-053": "Atout Pique agréé. 4SA Blackwood.",
  "SEF-V45-054": "Atout Pique agréé. 4SA Blackwood.",
  "SEF-Q400-D-085": "Atout Pique agréé. 4SA Blackwood.",
  "SEF-Q400-D-088": "Atout Pique agréé. 4SA Blackwood.",
  "SEF-Q400-D-089": "Atout Pique agréé. 4SA Blackwood.",
  "SEF-Q400-D-090": "Atout Pique agréé. 4SA Blackwood.",
  "SEF-Q400-D-091": "Atout Pique agréé. 4SA Blackwood.",
  "SEF-Q685-D-098": "Atout Pique agréé. 4SA Blackwood.",
  "SEF-Q685-D-099": "Atout Pique agréé. 4SA Blackwood.",
  "SEF-Q685-D-100": "Atout Pique agréé. 4SA Blackwood.",
  "SEF-Q685-D-102": "Atout Pique agréé. 4SA Blackwood.",
  "SEF-Q685-D-103": "Atout Pique agréé. 4SA Blackwood.",
  "SEF-Q685-D-139": "Atout Pique agréé. 4SA Blackwood.",
  "SEF-V45-055": "Atout Cœur agréé. 4SA Blackwood.",
  "SEF-C2-009": "Atout Cœur agréé. 4SA Blackwood.",
  "SEF-C2-010": "Atout Cœur agréé. 4SA Blackwood.",
  "SEF-PN26-M1-036": "Atout Cœur agréé. 4SA Blackwood.",
  "SEF-Q400-D-087": "Atout Cœur agréé. 4SA Blackwood.",
  "SEF-Q400-D-092": "Atout Cœur agréé. 4SA Blackwood.",
  "SEF-Q685-D-101": "Atout Cœur agréé. 4SA Blackwood.",
  "SEF-Q685-D-104": "Atout Cœur agréé. 4SA Blackwood.",
  "SEF-Q685-D-105": "Atout Cœur agréé. 4SA Blackwood."
});
// M4-D: local convention reminders are tested, not displayed as cues.
const v38M4DExact=new Set(["Rubensohl.","Rubensohl QPJB.","Vous jouez Rubensohl.","Rubensohl convenu. Les enchères adverses non indiquées sont des Passes.","Vous jouez le Landy selon l’accord QPJB.","Michaëls précisés. Quelle préférence simple ?","Réponse selon le traitement Multi-Landy QPJB.","Vous avez contré l’ouverture adverse de 2♥ faible. Votre partenaire répond 2SA mini-cue-bid et les adversaires passent."]);
// M4-E: preserve vulnerability and opponent methods, remove course reminders.
// Exact display strings checked against M4-D effective auctions.
const v38M4E=new Map([
  [
    "Tous non vulnérables. Vous jouez le mini-cue-bid du cours.",
    "Tous non vulnérables."
  ],
  [
    "Tous non vulnérables. Réponses à 1SA d'intervention selon le cours.",
    "Tous non vulnérables."
  ],
  [
    "Rappel : Michaels précisés, avec bicolore au moins 5-5. Vulnérabilité favorable.",
    "Vulnérabilité favorable."
  ],
  [
    "Vulnérabilité favorable, Michaels précisés.",
    "Vulnérabilité favorable."
  ],
  [
    "Multi-Landy, situation non vulnérable.",
    "Vous êtes non vulnérable."
  ],
  [
    "Multi-Landy QPJB. Vous êtes non vulnérable.",
    "Vous êtes non vulnérable."
  ],
  [
    "Personne n'est vulnérable. Traitement SEF 2024 retenu.",
    "Tous non vulnérables."
  ],
  [
    "Tous non vulnérables. Intervention naturelle du partenaire.",
    "Tous non vulnérables."
  ],
  [
    "Tous non vulnérables. Accord : 2SA mini-cue-bid 8–11 H, forcing un tour, cue-bid de manche au palier de trois.",
    "Tous non vulnérables."
  ],
  [
    "Michaëls précisés, vulnérabilité favorable.",
    "Vulnérabilité favorable."
  ],
  [
    "Vous jouez Rubensohl. Personne n'est vulnérable.",
    "Tous non vulnérables."
  ],
  [
    "Tous non vulnérables. Relais fitté 2SA selon le cours.",
    "Tous non vulnérables."
  ],
  [
    "Multi-Landy QPJB ; vulnérabilité favorable. Les enchères adverses non indiquées sont des Passes.",
    "Vulnérabilité favorable."
  ],
  [
    "Michaëls précisés. Vulnérabilité favorable.",
    "Vulnérabilité favorable."
  ],
  [
    "Appliquez l’accord QPJB après le contre d’entame du Texas majeur.",
    ""
  ],
  [
    "Appliquez l’accord QPJB après le contre d’entame du Stayman.",
    ""
  ],
  [
    "Accord QPJB après Contre d'entame du Texas majeur.",
    ""
  ],
  [
    "Vous n'avez pas passé et les adversaires sont silencieux. Réponses à SA naturelles dans le traitement QPJB ; 2SA invitant.",
    ""
  ],
  [
    "Accord QPJB : le Contre permet de distinguer une majeure quatrième d’une majeure plus longue après l’enchère du n°3.",
    ""
  ],
  [
    "Votre partenaire ouvre de 1♥. L'adversaire intervient par 2♥ Michaël précisé (Piques et Trèfles au moins cinquièmes).",
    ""
  ],
  [
    "Votre partenaire ouvre de 1♠ ; l'adversaire intervient par 2♠ Michaël précisé (Cœurs et Trèfles).",
    ""
  ],
  [
    "Votre partenaire ouvre de 1SA et l'adversaire intervient naturellement à 2♦. Vous jouez Rubensohl.",
    ""
  ]
]);
// M4-F: 51 exact occurrences from validated M4-E inventory.
// Retain the opponent's specified NT range and opening seat if omitted.
const v38M4F=new Map([
  [
    "Appliquez le traitement QPJB des mains régulières avec une majeure cinquième.",
    ""
  ],
  [
    "Michaëls précisés. Votre camp est non vulnérable. Quelle préférence compétitive privilégiez-vous ?",
    "Vous êtes non vulnérable."
  ],
  [
    "Les adversaires passent sauf indication contraire. Appliquez l’accord QPJB de défense contre le Contre d’entame.",
    ""
  ],
  [
    "Accord QPJB sur le Contre d’entame.",
    ""
  ],
  [
    "Michaëls précisés. Quelle décision prenez-vous ?",
    ""
  ],
  [
    "L'adversaire ouvre de 1SA (15–17 H). Votre partenaire intervient par 2♣ Landy selon l'accord Multi-Landy QPJB ; l'adversaire suivant passe.",
    "1SA adverse : 15–17 H."
  ],
  [
    "Vous êtes Sud, donneur en première position. Vous avez ouvert de 2♥ faible ; Nord répond 2SA, relais fitté interrogatif. Les adversaires passent.",
    "Vous avez ouvert en première position."
  ],
  [
    "Vous êtes Sud, donneur en première position. Vous avez ouvert de 2♠ faible ; Nord répond 2SA, relais fitté interrogatif. Les adversaires passent.",
    "Vous avez ouvert en première position."
  ],
  [
    "Appliquez le traitement fort du bicolore Pique–Trèfle 5–5 retenu dans QPJB.",
    ""
  ],
  [
    "Vous êtes donneur. Quelle ouverture choisissez-vous avec ce bicolore cinq Piques/cinq Trèfles selon le SEF 2024 ?",
    ""
  ],
  [
    "L'adversaire ouvre de 1SA (15–17 H). Vous jouez le Multi-Landy retenu dans le parcours QPJB. Personne n'est vulnérable.",
    "Tous non vulnérables. 1SA adverse : 15–17 H."
  ],
  [
    "Vulnérabilité favorable. La séquence indique votre position.",
    "Vulnérabilité favorable."
  ],
  [
    "Vous avez ouvert de 2SA (20–21 H). Le partenaire annonce 3♠, Texas Trèfle. Dans le traitement QPJB où la rectification est fittée, quelle redemande décrit votre main ?",
    ""
  ],
  [
    "Les adversaires passent sauf indication contraire. Appliquez le traitement QPJB du Texas mineur.",
    ""
  ],
  [
    "Multi-Landy QPJB. Non vulnérable contre vulnérable.",
    "Vulnérabilité favorable."
  ],
  [
    "Multi-Landy QPJB. Non vulnérable.",
    "Vous êtes non vulnérable."
  ],
  [
    "Non vulnérable contre vulnérables. Michaël précisés.",
    "Vulnérabilité favorable."
  ],
  [
    "Votre partenaire ouvre de 1♥ ; l'adversaire intervient à 2♥ Michaël précisé (Piques et Trèfles).",
    ""
  ],
  [
    "Michaël précisé : les deux majeures.",
    ""
  ]
]);
// M4-G: individual edits from the validated M4-F catalogue. Preserve
// non-inferable opponents' methods, relevant vulnerability, and an
// explicitly imposed declarer/chelem objective when it disambiguates choices.
const v38M4G=Object.freeze({
  "SEF-N130-1": "",
  "SEF-V4-084-1": "",
  "SEF-V4-088-1": "",
  "SEF-V4-108-1": "",
  "SEF-V417-002": "",
  "SEF-V420-002": "",
  "SEF-V425-004": "",
  "SEF-L07-013": "",
  "SEF-L20-001": "",
  "SEF-Q26-M3-001": "",
  "SEF-Q26-M3-002": "",
  "SEF-Q26-M3-003": "",
  "V1-M1-001": "",
  "V2-M3-001": "",
  "V2-M3-002": "",
  "V2-M3-003": "",
  "V2-M3-004": "",
  "V2-M3-007": "",
  "V2-M3-008": "",
  "V2-M3-011": "",
  "V2-M3-012": "",
  "SEF-Q400-D-027": "",
  "SEF-Q400-D-028": "",
  "SEF-Q400-D-029": "",
  "SEF-Q685-D-019": "",
  "SEF-V44-005": "",
  "SEF-V44-006": "",
  "SEF-V44-065": "",
  "SEF-V49-006": "",
  "SEF-V426-001": "",
  "SEF-V426-002": "",
  "SEF-L01-F-04": "",
  "SEF-L18-004": "",
  "SEF-L23-001": "",
  "SEF-Q26-M1-013": "",
  "SEF-Q26-M2-005": "",
  "SEF-Q26-M2-006": "",
  "SEF-Q26-M2-007": "",
  "V1-M3-001": "",
  "V1-M5-002": "",
  "V2-M1-027": "",
  "V2-M6-006": "",
  "SEF-PN26-M1-006": "",
  "SEF-PN26-M1-010": "",
  "SEF-PN26-M1-028": "",
  "SEF-PN26-M1-029": "",
  "SEF-Q400-B-009": "",
  "SEF-Q400-B-014": "",
  "SEF-Q685-B-056": "",
  "SEF-V3-106-1": "",
  "SEF-V3-106-2": "",
  "V2-M5-017": "",
  "V2-M5-018": "",
  "V2-M5-007": "",
  "V2-M5-008": "",
  "SEF-Q685-C-069": "",
  "SEF-Q685-C-071": "",
  "V2-M6-013": "",
  "V2-M6-014": "",
  "SEF-L42-001": "",
  "SEF-L43-001": "",
  "SEF-L44-003": "",
  "SEF-V4-107-3": "Vulnérabilité favorable.",
  "SEF-Q685-B-154": "Vulnérabilité favorable.",
  "SEF-Q685-B-169": "Vulnérabilité favorable.",
  "SEF-V416-008": "Vous souhaitez faire déclarer l'ouvreur.",
  "SEF-V416-009": "Vous souhaitez faire déclarer l'ouvreur.",
  "SEF-L18-007": "Vous souhaitez faire déclarer l'ouvreur.",
  "SEF-L18-008": "Vous souhaitez explorer le chelem.",
  "SEF-L39-002": "Vous souhaitez faire déclarer l'ouvreur.",
  "SEF-Q26-M2-020": "Vous souhaitez faire déclarer l'ouvreur.",
  "V2-M2-026": "Vous souhaitez faire déclarer l'ouvreur.",
  "SEF-Q685-B-110": "Vous souhaitez faire déclarer l'ouvreur.",
  "SEF-Q685-B-111": "Vous souhaitez faire déclarer l'ouvreur.",
  "SEF-V486-011": "Tous non vulnérables.",
  "SEF-V486-016": "Tous non vulnérables.",
  "SEF-Q400-C-078": "Vous avez ouvert en première position.",
  "SEF-Q400-C-079": "Vous avez ouvert en première position.",
  "SEF-V470-001": "Contre d'appel adverse.",
  "SEF-V470-002": "Contre d'appel adverse.",
  "SEF-V470-003": "Contre d'appel adverse.",
  "SEF-V470-005": "Contre d'appel adverse.",
  "SEF-V470-006": "Contre d'appel adverse.",
  "SEF-L13-008": "Contre d'appel adverse."
});
// M4-H: 71 prior-visible cards reviewed against the effective M4-G
// inventory (auction, choices, H/shape and explanation). Standard system
// and unopposed descriptive sequences require no pre-answer reminder.
const v38M4H=new Set(["SEF-N140-1","SEF-V3-103-3","SEF-V3-105-3","SEF-V3-108-1","SEF-V4-085-3","SEF-V4-086-2","SEF-V4-086-1","SEF-V4-087-1","SEF-V4-091-3","SEF-V4-093-1","SEF-V44-013","SEF-V45-001","SEF-V45-002","SEF-V45-007","SEF-V45-008","SEF-V45-016","SEF-V45-019","SEF-V45-058","SEF-V411-007","SEF-V412-005","SEF-V412-016","SEF-V413-002","SEF-V413-006","SEF-V417-007","SEF-V417-008","SEF-V418-003","SEF-V421-003","SEF-V421-005","SEF-V426-003","SEF-V426-004","SEF-C2-012","SEF-V483-009","SEF-V486-009","SEF-V483-012","SEF-V483-013","SEF-V483-014","SEF-V483-015","SEF-Q685-D-108","SEF-Q685-D-109","SEF-Q685-D-135","SEF-Q685-D-137","SEF-Q685-D-138","SEF-Q685-D-140","SEF-Q685-D-141","SEF-Q685-D-142","SEF-Q685-D-143","SEF-Q685-D-144","SEF-Q685-D-145","SEF-Q685-D-146","SEF-Q685-D-147","SEF-Q685-D-148","SEF-Q685-D-149","SEF-Q685-D-150","SEF-Q685-D-151","SEF-Q685-D-152","SEF-Q685-D-154","SEF-Q685-D-155","SEF-Q685-D-156","SEF-Q685-D-159","SEF-Q685-D-161","SEF-Q685-D-162","SEF-Q685-D-163","SEF-Q685-D-164","SEF-Q685-D-165","SEF-Q685-D-167","SEF-Q685-D-168","SEF-Q685-D-170","SEF-Q685-D-171","SEF-Q685-D-172","SEF-Q685-D-173","SEF-Q685-D-174"]);
// M4-I: unopposed standard sequences reviewed in the effective M4-G
// inventory. No fixed intent, alternative agreement or competitive
// vulnerability is removed. The 4SA card D-086 already displays its trump.
const v38M4I=new Set(["SEF-V486-026","SEF-V486-027","SEF-V486-029","SEF-V487-003","SEF-V487-004","SEF-V487-005","SEF-L03-005","SEF-L04-003","SEF-L04-004","SEF-L29-004","SEF-L33-003","SEF-L40-002","SEF-Q26-M2-014","SEF-Q26-M6-001","SEF-Q26-M6-009","SEF-Q26-M6-010","V1-M5-003","V2-M3-025","V2-M3-026","V2-M3-028","V2-M3-029","V2-M3-031","V2-M3-032","SEF-Q400-D-001","SEF-Q400-D-002","SEF-Q400-D-004","SEF-Q400-D-005","SEF-Q400-D-009","SEF-Q400-D-010","SEF-Q400-D-011","SEF-Q400-D-012","SEF-Q400-D-013","SEF-Q400-D-014","SEF-Q400-D-017","SEF-Q400-D-018","SEF-Q400-D-022","SEF-Q400-D-023","SEF-Q400-D-024","SEF-Q400-D-031","SEF-Q400-D-032","SEF-Q400-D-071","SEF-Q400-D-072","SEF-Q400-D-073","SEF-Q400-D-079","SEF-Q400-D-080","SEF-Q400-D-081","SEF-Q400-D-082","SEF-Q400-D-083","SEF-Q400-D-084","SEF-Q400-D-086","SEF-Q400-D-097","SEF-Q400-D-098","SEF-Q400-D-100","SEF-Q685-D-005","SEF-Q685-D-006","SEF-Q685-D-029","SEF-Q685-D-031","SEF-Q685-D-122","SEF-Q685-D-134"]);
// M4-J: 55 previously unchanged cards verified against the M4-I
// effective catalogue. Retain the agreed trump and Blackwood identity in
// truncated auctions, the explicit HLD valuation assumption, and vulnerability.
const v38M4J=Object.freeze({
  "SEF-V45-018": "",
  "SEF-V49-005": "",
  "SEF-L05-024": "",
  "SEF-Q26-M1-008": "",
  "SEF-Q26-M1-009": "",
  "SEF-Q26-M6-002": "",
  "SEF-Q26-M6-003": "",
  "SEF-Q26-M6-005": "",
  "V1-M5-005": "",
  "V1-M6-001": "",
  "V2-M1-013": "",
  "V2-M1-021": "",
  "V2-M1-022": "",
  "SEF-Q400-A-100": "",
  "SEF-Q400-D-006": "",
  "SEF-Q400-D-015": "",
  "SEF-Q400-D-016": "",
  "SEF-Q400-D-019": "",
  "SEF-Q400-D-020": "",
  "SEF-Q400-D-077": "",
  "SEF-Q685-A-127": "",
  "SEF-Q685-D-007": "",
  "SEF-Q685-D-017": "",
  "SEF-Q685-D-121": "",
  "SEF-Q685-D-153": "",
  "SEF-L06-004": "",
  "SEF-L06-017": "",
  "SEF-L06-021": "",
  "SEF-L07-008": "",
  "SEF-L06-018": "",
  "SEF-L06-026": "",
  "SEF-Q26-M1-014": "",
  "SEF-V474-004": "Atout Pique agréé. 4SA Blackwood.",
  "SEF-V474-005": "Atout Pique agréé. 4SA Blackwood.",
  "SEF-V474-006": "Atout Pique agréé. 4SA Blackwood.",
  "SEF-V474-007": "Atout Pique agréé. 4SA Blackwood.",
  "SEF-V474-008": "Atout Cœur agréé. 4SA Blackwood.",
  "SEF-V474-009": "Atout Cœur agréé. 4SA Blackwood.",
  "SEF-V474-010": "Atout Cœur agréé. 4SA Blackwood.",
  "SEF-Q685-D-129": "Atout Pique agréé. 4SA Blackwood.",
  "SEF-Q685-D-130": "Atout Pique agréé. 4SA Blackwood.",
  "SEF-Q685-D-131": "Atout Pique agréé. 4SA Blackwood.",
  "SEF-Q685-D-132": "Atout Pique agréé. 4SA Blackwood.",
  "V1-M6-006": "Atout Pique agréé. 4SA Blackwood.",
  "SEF-Q685-A-131": "Calcul HLD brut, sans décote des honneurs courts.",
  "SEF-Q685-A-132": "Calcul HLD brut, sans décote des honneurs courts.",
  "SEF-Q685-A-133": "Calcul HLD brut, sans décote des honneurs courts.",
  "SEF-Q685-A-134": "Calcul HLD brut, sans décote des honneurs courts.",
  "SEF-Q685-A-135": "Calcul HLD brut, sans décote des honneurs courts.",
  "SEF-Q685-A-136": "Calcul HLD brut, sans décote des honneurs courts.",
  "SEF-Q685-A-137": "Calcul HLD brut, sans décote des honneurs courts.",
  "SEF-Q685-A-138": "Calcul HLD brut, sans décote des honneurs courts.",
  "SEF-Q685-A-139": "Calcul HLD brut, sans décote des honneurs courts.",
  "V2-M1-045": "Vulnérabilité favorable.",
  "V2-M1-046": "Vulnérabilité favorable."
});
function displayContext(q,original){
 if(Object.hasOwn(v38M4J,q.id))return v38M4J[q.id];
 if(v38M4I.has(q.id))return '';
 if(v38M4H.has(q.id))return '';
 if(Object.hasOwn(v38M4G,q.id))return v38M4G[q.id];
 if(Object.hasOwn(v38M4C,q.id))return v38M4C[q.id];
 if(v38M4HintIds.has(q.id))return '';
 const t=legacyDisplayContext(q,original);
 return v38M4Exact.has(t)||v38M4DExact.has(t)?'':(v38M4F.get(t)??v38M4E.get(t)??t);
}
function displayAuction(q){return q.auction.map((a,i)=>{const m=String(a).match(/^(.*?)\s*\(([^()]*)\)\s*$/);if(!m)return a;const n=q.id==='SEF-L35-001'&&i===0&&m[1].trim()==='Vous : Passe'?'':visibleNote(a,q.auction,i,q.displayContext||'');return m[1].trim()+(n?' ('+n+')':'');});}
return {visibleNote,displayAuction,displayContext};

});