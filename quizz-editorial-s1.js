/* #578 — validated S1 V5, separate guided variants; preserve the 3000 historical questions. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.QPJBEditorialS1=api;})(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
const ids=Object.freeze(['SEF-N023-1','SEF-Q685-B-004','SEF-N012-1','SEF-EDITORIAL-S1-V5-04','SEF-PN26-M1-001','SEF-Q400-A-018','SEF-EDITORIAL-S1-V5-07','SEF-Q400-A-010','SEF-EDITORIAL-S1-V5-09','SEF-006-1']);
const explanations=Object.freeze([
"Avec moins de 12 H, on passe.",
"15 points dans une main régulière. Ouverture de 1 SA (15–17).",
"14 points dans une main régulière, sans majeure cinquième, on ouvre de la meilleure mineure, donc 1♣ (3 cartes à trèfle contre 2 cartes à carreau).",
"16 points dans une main régulière, sans majeure cinquième : 1 SA.",
"13 points, pas de majeure cinquième, on ouvre de la meilleure mineure, donc 1♣ (avec 3 cartes dans chaque mineure, on ouvre de 1♣, conformément au système meilleure mineure).",
"13 points avec une majeure cinquième, on ouvre donc de 1♥.",
"11 points dans une main plate, il manque un point, donc Passe.",
"14 points, les deux mineures quatrièmes, on ouvre de 1♦, même si les trèfles sont beaucoup plus beaux (avec les mineures 4–4, on ouvre de 1♦, conformément au système meilleure mineure).",
"16 points dans une main irrégulière, on ne peut donc pas ouvrir de 1 SA. À défaut de majeure cinquième, on ouvre de la meilleure mineure : 1♣.",
"5 cartes à pique et 14 points, donc de quoi ouvrir : 1♠."
]);
const variants=[
{id:ids[3],source:'SEF-Q685-B-004',hand:[['D','8','4'],['R','7','3'],['A','D','9','5'],['A','V','6']],h:16,shape:[3,3,4,3],answer:'1SA',choices:['1SA','1♥','Passe','1♦'],context:'Vous êtes donneur en première position. Personne n’a encore enchéri. Quelle est votre décision ?'},
{id:ids[6],source:'SEF-N024-1',hand:[['R','V','8','4'],['D','9','7','3'],['A','8','5'],['V','6']],h:11,shape:[4,4,3,2],answer:'Passe',choices:['Passe','1♣','1♦','1SA'],context:'Vous êtes donneur en première position. Personne n’a encore enchéri. Quelle est votre décision ?'},
{id:ids[8],source:'SEF-N012-1',hand:[['R','D','8'],['6'],['A','V','8','4'],['A','D','9','7','3']],h:16,shape:[3,1,4,5],answer:'1♣',choices:['1♣','1♦','1SA','Passe'],context:'Vous êtes donneur en première position. Quelle est votre ouverture ?'}];
function prepare(exercises,prerequis){
 const byId=new Map(exercises.map(q=>[q.id,q]));
 if(exercises.length!==3000||ids.some(id=>!byId.has(id)&&!variants.some(v=>v.id===id))||!prerequis?.byId)throw Error('Catalogue S1 V5 incompatible');
 const extra=variants.map(({source,...v})=>{
 const q=byId.get(source),m=prerequis.byId[source];if(!q||!m||byId.has(v.id))throw Error('Variante incompatible : '+v.id);
 prerequis.byId[v.id]={...m,requires:m.requires.map(r=>({...r}))};
 return {...v,theme:'ouv',auction:[],difficulty:1,caseFamily:'editorial-s1-v5-'+v.id.slice(-2),difficultyReason:'Ouverture naturelle au palier de un.'};});
 return [...exercises,...extra].map(q=>{const i=ids.indexOf(q.id);return i<0?q:{...q,explain:explanations[i]};});
}
const norm=s=>String(s??'').normalize('NFC').replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim().toLowerCase();
const generic=/^quelle (?:est (?:votre|ton) (?:enchère|décision|réponse|ouverture|redemande|prochaine enchère)|enchère (?:choisissez-vous|convient le mieux)|ouverture choisissez-vous)(?: selon le sef(?: 2024| du catalogue)?)?\s*\?$/;
const opening=/^(?:vous êtes donneur(?: en première position)?\.|première position, aucune enchère préalable\.|tu es donneur, en première position\.|donneur(?: en première position)?\.)(?: personne n'a (?:encore enchéri|parlé|encore parlé)\.)? (?:quelle (?:est (?:votre|ton) (?:décision|ouverture)|enchère choisissez-vous|ouverture(?: choisissez-vous| décrit le mieux votre jeu)?)(?: selon le sef(?: 2024)?)?\s*\?)$/;
const natural=new Set(['mineur','majeur','sa','red','second','stayman','apres_fit','fortes','forcing','roudi','drury']);
const bidPattern='[1-7](?:sa|[♣♦♥♠])';
const passPrompt=/^(?:sud est à la parole\. )?les adversaires passent(?: à chaque tour| sauf indication contraire)?\. (?:quelle (?:est votre (?:enchère|prochaine enchère)|enchère choisissez-vous)(?: selon le (?:sef(?: du catalogue| 2024)?|traitement qpjb)| avec la main affichée)?|selon les traitements qpjb indiqués par la séquence, quelle est votre prochaine enchère)\s*\?$/;
const sequencePrompt=new RegExp("^après ("+bidPattern+")\\s*[–-]\\s*("+bidPattern+")\\s*[–-]\\s*("+bidPattern+"),? (?:c'est à vous de reparler\\. quelle est votre enchère selon le sef|sans intervention, quelle est votre deuxième enchère|vous êtes le répondant\\. quelle est votre deuxième enchère)\\s*\\?$");
const partnerOpen=new RegExp("^votre partenaire ouvre de ("+bidPattern+")(?: \\((15[–-]17|20[–-]21) h\\))?(?: et les adversaires passent|,? sans intervention(?: adverse)?|, les adversaires passent)\\. quelle est votre (?:première )?réponse(?: selon le sef(?: 2024)?)?\\s*\\?$");
const openerRebid=new RegExp("^vous avez ouvert de ("+bidPattern+") et votre partenaire (?:a répondu|répond) ("+bidPattern+")\\. quelle est votre redemande(?: selon le sef)?\\s*\\?$");
const intervention=new RegExp("^votre partenaire ouvre de ("+bidPattern+")(?:, puis| et) l'adversaire(?: de droite)? intervient (?:par|à) ("+bidPattern+")\\. quelle est votre réponse(?: selon le sef(?: 2024)?)?\\s*\\?$");
function calls(a){
 return a.map(x=>{const m=x.match(/^([^:]+):\s*([1-7](?:sa|[♣♦♥♠])|passe|surcontre|contre)(?:\s*\(.*\))?$/);return m?{role:m[1].trim(),bid:m[2],raw:x}:null});
}
function redundantAuction(q,c,a){
 if(!a.length)return false;
 const parsed=calls(a);if(parsed.some(x=>!x))return false;
 const opp=x=>/^(?:adversaire|est|ouest)/.test(x.role);
 const actual=parsed.filter(x=>x.bid!=='passe');
 const noIntervention=!actual.some(opp);
 const own=(x,r,b)=>x?.role===r&&(b===undefined||x.bid===b);
 // A generic statement of the already-displayed auction cannot hide a fit,
 // vulnerability, agreement or previous pass: those phrases do not match.
 if(c==='quelle est votre enchère selon le traitement qpjb décrit dans la séquence ?')return true;
 if(passPrompt.test(c)&&noIntervention&&natural.has(q.theme))return true;
 if(c==='quelle enchère choisissez-vous ? les enchères adverses non indiquées sont des passes.'&&noIntervention&&natural.has(q.theme))return true;
 let m=c.match(partnerOpen);
 if(m&&natural.has(q.theme)&&noIntervention&&actual.length===1&&own(actual[0],'partenaire',m[1])&&(!m[2]||(m[1]==='1sa'&&m[2].replace('–','-')==='15-17')||(m[1]==='2sa'&&m[2].replace('–','-')==='20-21')))return true;
 m=c.match(sequencePrompt);
 if(m&&noIntervention&&actual.length===3&&own(actual[0],'partenaire',m[1])&&own(actual[1],'vous',m[2])&&own(actual[2],'partenaire',m[3]))return true;
 m=c.match(openerRebid);
 if(m&&noIntervention&&actual.length===2&&own(actual[0],'vous',m[1])&&own(actual[1],'partenaire',m[2]))return true;
 if(c==='vous avez ouvert et votre partenaire a répondu au palier de 1. quelle est votre redemande ?'&&noIntervention&&actual.length===2&&own(actual[0],'vous')&&own(actual[1],'partenaire')&&actual[1].bid.startsWith('1'))return true;
 m=c.match(intervention);
 if(m&&actual.length===2&&own(actual[0],'partenaire',m[1])&&opp(actual[1])&&actual[1].bid===m[2])return true;
 // Complete competitive auctions, with every non-pass and intervening
 // pass checked against the actual sequence rather than a theme keyword.
 m=c.match(new RegExp("^l'adversaire ouvre de ("+bidPattern+"), votre partenaire intervient à ("+bidPattern+"), puis l'adversaire suivant passe\\. quelle est votre réponse selon le sef\\s*\\?$"));
 if(m&&parsed.length===3&&opp(parsed[0])&&parsed[0].bid===m[1]&&own(parsed[1],'partenaire',m[2])&&opp(parsed[2])&&parsed[2].bid==='passe'&&/intervention/.test(parsed[1].raw))return true;
 m=c.match(new RegExp("^votre adversaire de gauche ouvre de ("+bidPattern+")\\. votre partenaire passe, puis l'autre adversaire passe\\. vous êtes en position de réveil : quelle est votre enchère\\s*\\?$"));
 if(m&&parsed.length===3&&opp(parsed[0])&&parsed[0].bid===m[1]&&own(parsed[1],'partenaire','passe')&&opp(parsed[2])&&parsed[2].bid==='passe')return true;
 if(c==="le partenaire a ouvert, puis l'adversaire de droite est intervenu. quelle réponse choisis-tu ?"&&parsed.length===2&&own(parsed[0],'partenaire')&&opp(parsed[1])&&/^[1-7]/.test(parsed[1].bid))return true;
 if(c==="le partenaire a contré d'appel, et l'adversaire suivant a passé. tu dois choisir une enchère."&&parsed.length===3&&opp(parsed[0])&&own(parsed[1],'partenaire','contre')&&/d'appel/.test(parsed[1].raw)&&opp(parsed[2])&&parsed[2].bid==='passe')return true;
 if(c==="vous êtes l'ouvreur. votre partenaire a utilisé la quatrième couleur forcing. quelle est votre troisième enchère avec cette main ?"&&noIntervention&&actual.length===4&&own(actual[0],'vous')&&own(actual[1],'partenaire')&&own(actual[2],'vous')&&own(actual[3],'partenaire')&&/(?:4e|quatrième) couleur forcing/.test(actual[3].raw))return true;
 if((c==="les adversaires passent. appliquez le traitement qpjb après passe initial et ouverture majeure en troisième ou quatrième position. quelle est votre enchère ?"||c==="vous avez passé d'entrée. votre partenaire ouvre en majeure en troisième position, sans intervention. quelle est votre première réponse selon le sef 2024 ?")&&noIntervention&&parsed.length===4&&own(parsed[0],'vous','passe')&&opp(parsed[1])&&parsed[1].bid==='passe'&&own(parsed[2],'partenaire')&&/^1[♥♠]$/.test(parsed[2].bid)&&/3e position/.test(parsed[2].raw)&&opp(parsed[3])&&parsed[3].bid==='passe')return true;
 m=c.match(new RegExp("^le partenaire ouvre de ("+bidPattern+"), les adversaires passent\\. quelle réponse\\s*\\?$"));
 if(m&&natural.has(q.theme)&&noIntervention&&actual.length===1&&own(actual[0],'partenaire',m[1]))return true;
 return false;
}
function contextDecision(q){
 const c=norm(q.context),a=Array.isArray(q.auction)?q.auction.map(norm):[];
 if(!c)return 'vide';
 if(ids.includes(q.id))return 'masquer-s1-v5';
 if(q.theme==='ouv'&&!a.length&&/^(?:passe|1[♣♦♥♠]|1sa|2sa)$/.test(norm(q.answer))){
 if(opening.test(c)||generic.test(c))return 'masquer-ouverture';
 if(c==="vous donnez en première position, tous non vulnérables. quelle est votre ouverture ?"&&/^[12]sa$/.test(norm(q.answer)))return 'masquer-ouverture-sa';}
 if(!a.length&&['barrage','fortes'].includes(q.theme)&&opening.test(c))return 'masquer-ouverture';
 if(a.length&&generic.test(c))return 'masquer-question';
 if(redundantAuction(q,c,a))return 'masquer-sequence-redondante';
 if(a.length&&natural.has(q.theme)&&a.some(s=>/^(?:adversaire|est|ouest)[^:]*:\s*passe$/.test(s))&&a.filter(s=>/^(?:adversaire|est|ouest)[^:]*:/.test(s)).every(s=>/:\s*passe$/.test(s))&&/^les adversaires passent(?: à chaque tour| sauf indication contraire)?\. /.test(c)&&generic.test(c.replace(/^les adversaires passent(?: à chaque tour| sauf indication contraire)?\. /,'')))return 'masquer-passes-explicites';
 return 'conserver';
}
return Object.freeze({ids,explanations,variants,prepare,contextDecision,isVariant:id=>variants.some(v=>v.id===id)});
});