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

 // Revue 2 : seules les reformulations vérifiables des enchères sont masquées.
 const soleAdversary=parsed.length===1&&opp(parsed[0]);
 if(soleAdversary&&/^1[♣♦♥♠]$/.test(parsed[0].bid)){
  m=c.match(new RegExp("^votre adversaire de droite ouvre de ("+bidPattern+")\\. vous êtes en (?:deuxième position|intervention directe(?:, en deuxième position)?)\\. (?:quelle est votre enchère selon le sef|quelle enchère choisissez-vous(?: selon le sef 2024)?)\\s*\\?$"));
  if(m&&parsed[0].bid===m[1])return true;
  m=c.match(new RegExp("^l'adversaire de droite ouvre de ("+bidPattern+")\\. (?:vous êtes en intervention immédiate\\. quelle enchère choisissez-vous avec cette main|quelle décision prenez-vous en intervention directe avec cette main)\\s*\\?$"));
  if(m&&parsed[0].bid===m[1])return true;
  if(c==="l'adversaire de droite vient d'ouvrir. c'est à toi d'intervenir : que dis-tu ?")return true;
 }
 const reopening=parsed.length===3&&opp(parsed[0])&&own(parsed[1],'partenaire','passe')&&opp(parsed[2])&&parsed[2].bid==='passe';
 if(reopening){
  m=c.match(new RegExp("^(?:l'adversaire de gauche ouvre de ("+bidPattern+")(?:\\.|, puis| ;) (?:votre partenaire et (?:le n°3|l'adversaire de droite) passent)\\.|ouest ouvre de ("+bidPattern+")(?:,| ;) nord et est passent\\.|l'adversaire ouvre de ("+bidPattern+")(?: ; votre partenaire et le répondant adverse passent| et les deux joueurs suivants passent)\\.) (?:vous êtes en (?:réveil|position de réveil)\\. )?(?:quelle est votre enchère(?: de réveil)?(?: selon le sef(?: 2024)?)?|quelle enchère de réveil (?:choisissez-vous|décrit le mieux votre main)|quelle enchère choisissez-vous)\\s*\\?$"));
  if(m&&parsed[0].bid===(m[1]||m[2]||m[3]))return true;
  m=c.match(new RegExp("^après ("+bidPattern+") adverse et deux passe, (?:vous êtes en réveil\\. quelle est votre enchère|quelle est votre première enchère de réveil)\\s*\\?$"));
  if(m&&parsed[0].bid===m[1])return true;
  if(c==="l'adversaire a ouvert, puis les deux joueurs suivants ont passé. tu es en réveil : que choisis-tu ?")return true;
 }
 if(parsed.length===3&&opp(parsed[0])&&own(parsed[1],'partenaire','contre')&&opp(parsed[2])){
  // Sur une ouverture naturelle de 1 à la couleur, le contre immédiat
  // du partenaire est d'appel. Sur 1SA, deux faible ou séquence spéciale,
  // conserver l'accord sauf si l'annotation le fournit déjà.
  const takeout=/d'appel/.test(parsed[1].raw)||(/^1[♣♦♥♠]$/.test(parsed[0].bid)&&!/\(/.test(parsed[1].raw));
  if(takeout){
   if(parsed[2].bid==='passe'&&c==="le partenaire a contré d'appel, et l'adversaire suivant a passé. tu dois choisir une enchère.")return true;
   m=c.match(new RegExp("^l'adversaire ouvre de ("+bidPattern+")( faible)?, votre partenaire contre d'appel et le n°3 passe\\. quelle réponse choisissez-vous\\s*\\?$"));
   if(m&&parsed[0].bid===m[1]&&(!m[2]||/faible/.test(parsed[0].raw))&&parsed[2].bid==='passe')return true;
   m=c.match(new RegExp("^l'adversaire ouvre de ("+bidPattern+"), votre partenaire contre d'appel et le n°3 soutient à ("+bidPattern+")\\. quelle enchère choisissez-vous(?: selon le sef 2024)?\\s*\\?$"));
   if(m&&parsed[0].bid===m[1]&&parsed[2].bid===m[2]&&m[1].slice(1)===m[2].slice(1))return true;
   m=c.match(new RegExp("^après ("+bidPattern+")( faible)?[–-]contre[–-]passe, (?:quelle réponse décrit le mieux votre main|quelle réponse choisissez-vous avec cette main)\\s*\\?$"));
   if(m&&parsed[0].bid===m[1]&&(!m[2]||/faible/.test(parsed[0].raw))&&parsed[2].bid==='passe')return true;
  }
 }
 if(noIntervention&&actual.length===3&&own(actual[0],'partenaire')&&own(actual[1],'vous')&&own(actual[2],'partenaire')){
  if(/^au deuxième tour du répondant, quelle enchère (?:décrit le mieux la main|convient le mieux)\s*\?$/.test(c))return true;
  if(c==="ton partenaire a ouvert de 1sa, tu as utilisé le stayman. quelle est maintenant ton enchère ?"&&actual[0].bid==='1sa'&&actual[1].bid==='2♣'&&/^(?:2[♦♥♠]|2sa)$/.test(actual[2].bid))return true;
  m=c.match(new RegExp("^votre partenaire a ouvert de 1sa \\(15[–-]17 h\\)\\. vous avez fait un texas à ("+bidPattern+") pour les (piques|cœurs), rectifié par l'ouvreur à ("+bidPattern+")\\. quelle est votre deuxième enchère\\s*\\?$"));
  if(m&&actual[0].bid==='1sa'&&actual[1].bid===m[1]&&actual[2].bid===m[3]&&((m[2]==='piques'&&m[1]==='2♥'&&m[3]==='2♠')||(m[2]==='cœurs'&&m[1]==='2♦'&&m[3]==='2♥')))return true;
  m=c.match(new RegExp("^votre partenaire ouvre de ("+bidPattern+") et, après votre réponse de ("+bidPattern+"), vous soutient à ("+bidPattern+")\\. quelle est votre conclusion\\s*\\?$"));
  if(m&&actual[0].bid===m[1]&&actual[1].bid===m[2]&&actual[2].bid===m[3]&&m[2].slice(1)===m[3].slice(1))return true;
  m=c.match(new RegExp("^après ("+bidPattern+")[–-]("+bidPattern+")[–-]("+bidPattern+"), (?:votre partenaire a confirmé le fit\\. comment poursuivez-vous|réévaluez votre main en tenant compte du fit annoncé\\. quelle est votre enchère|le fit majeur est confirmé\\. quelle enchère choisissez-vous)\\s*\\?$"));
  if(m&&actual[0].bid===m[1]&&actual[1].bid===m[2]&&actual[2].bid===m[3]&&m[2].slice(1)===m[3].slice(1))return true;
  m=c.match(new RegExp("^votre partenaire soutient votre réponse de ("+bidPattern+") à ("+bidPattern+") après son ouverture de ("+bidPattern+")\\. quelle enchère choisissez-vous\\s*\\?$"));
  if(m&&actual[0].bid===m[3]&&actual[1].bid===m[1]&&actual[2].bid===m[2]&&m[1].slice(1)===m[2].slice(1))return true;
  m=c.match(new RegExp("^après ("+bidPattern+")[–-]("+bidPattern+")[–-]("+bidPattern+"), votre partenaire répète sa couleur d'ouverture\\. quelle est votre deuxième enchère\\s*\\?$"));
  if(m&&actual[0].bid===m[1]&&actual[1].bid===m[2]&&actual[2].bid===m[3]&&m[1].slice(1)===m[3].slice(1))return true;
 }
 if(noIntervention&&actual.length===2&&own(actual[0],'vous')&&own(actual[1],'partenaire')){
  m=c.match(new RegExp("^vous avez ouvert de ("+bidPattern+") \\((20[–-]21|15[–-]17) h\\)\\. votre partenaire (?:fait un stayman à quatre réponses ; les adversaires passent|a fait ("+bidPattern+") stayman)\\. quelle est votre (?:redemande|réponse selon le stayman sef à quatre réponses)\\s*\\?$"));
  // La quatrième réponse 2SA/3SA relève du référentiel ; conserver le
  // contexte si le choix entre trois et quatre réponses n'est pas établi.
  if(m&&actual[0].bid===m[1]&&/stayman/.test(actual[1].raw)&&/quatre réponses/.test(actual[1].raw)&&(!m[3]||actual[1].bid===m[3])&&/^[12]sa$/.test(m[1]))return true;
  m=c.match(new RegExp("^après votre ouverture de ("+bidPattern+") et le texas trèfle du partenaire, quelle (?:est votre redemande|redemande choisissez-vous) selon le traitement qpjb\\s*\\?$"));
  if(m&&actual[0].bid===m[1]&&/texas (?:pour les )?trèfles?/.test(actual[1].raw))return true;
  m=c.match(new RegExp("^vous avez ouvert de ("+bidPattern+") conventionnel ; les adversaires passent et votre partenaire répond ("+bidPattern+")\\. quelle redemande décrit votre main selon le sef 2024\\s*\\?$"));
  if(m&&actual[0].bid===m[1]&&actual[1].bid===m[2]&&/barrage/.test(actual[0].raw)&&/\(/.test(actual[1].raw))return true;
 }
 if(parsed.length===4&&own(parsed[0],'vous')&&opp(parsed[1])&&own(parsed[2],'partenaire')&&opp(parsed[3])){
  m=c.match(new RegExp("^vous ouvrez de ("+bidPattern+")\\. l'adversaire de gauche passe, votre partenaire répond ("+bidPattern+") et l'adversaire de droite intervient à ("+bidPattern+")\\. quelle est votre redemande selon le sef\\s*\\?$"));
  if(m&&parsed[0].bid===m[1]&&parsed[1].bid==='passe'&&parsed[2].bid===m[2]&&parsed[3].bid===m[3])return true;
  m=c.match(new RegExp("^vous ouvrez de ("+bidPattern+") \\(15[–-]17 h\\)\\. l'adversaire intervient naturellement à ("+bidPattern+") ; votre partenaire répond ("+bidPattern+") \\(texas impossible, stayman forcing de manche\\) et l'adversaire suivant passe\\. quelle est votre redemande\\s*\\?$"));
  if(m&&parsed[0].bid===m[1]&&parsed[1].bid===m[2]&&/naturel/.test(parsed[1].raw)&&parsed[2].bid===m[3]&&/texas impossible/.test(parsed[2].raw)&&/stayman forcing de manche/.test(parsed[2].raw)&&parsed[3].bid==='passe')return true;
 }
 if(parsed.length===3&&opp(parsed[0])&&own(parsed[1],'partenaire')&&opp(parsed[2])&&parsed[2].bid==='passe'){
  if(c==="après l'ouverture adverse, votre partenaire intervient naturellement à 1sa (16–18 hl), puis le troisième joueur passe. quelle réponse choisissez-vous dans le traitement sef du catalogue ?"&&parsed[1].bid==='1sa'&&/16[–-]18 hl/.test(parsed[1].raw)&&/naturel/.test(parsed[1].raw))return true;
 }
 if(actual.length===2&&own(actual[0],'partenaire')&&opp(actual[1])){
  m=c.match(new RegExp("^(?:votre partenaire ouvre de ("+bidPattern+") ; l'adversaire(?: de droite)? intervient naturellement à ("+bidPattern+")|le partenaire ouvre de ("+bidPattern+") et l'adversaire de droite intervient à ("+bidPattern+"))\\. quelle est votre réponse(?: selon le sef 2024)?\\s*\\?$"));
  if(m&&actual[0].bid===(m[1]||m[3])&&actual[1].bid===(m[2]||m[4])&&(!m[1]||/naturel/.test(actual[1].raw)))return true;
 }
 if(q.theme==='ouv'&&parsed.length===1&&soleAdversary&&parsed[0].bid==='passe'&&c==="l'adversaire de droite a passé ; vous êtes en deuxième position. quelle est votre décision ?")return true;
 if(q.theme==='ouv'&&parsed.length===3&&parsed.every(x=>x.bid==='passe')&&c==="trois passe vous précèdent. vous êtes en quatrième position. quelle est votre décision ?")return true;
 if(q.theme==='chelem'&&noIntervention&&actual.length===2&&own(actual[0],'vous','1sa')&&own(actual[1],'partenaire','4sa')&&/quantitatif/.test(actual[1].raw)&&c==="les adversaires passent. quelle est votre enchère avec la main affichée ?")return true;

 // Dernière revue : correspondance explicite entre les trois annonces
 // affichées et la reformulation narrative, sans déduire d'accord manquant.
 if(noIntervention&&actual.length===3&&own(actual[0],'partenaire')&&own(actual[1],'vous')&&own(actual[2],'partenaire')){
  m=c.match(new RegExp("^après ("+bidPattern+")[–-]("+bidPattern+")[–-]("+bidPattern+") dans le silence adverse, quelle (?:enchère (?:choisissez-vous(?: pour décrire au mieux votre main)?|décrit le mieux votre main)|est votre deuxième enchère)\\s*\\?$"));
  if(m&&actual[0].bid===m[1]&&actual[1].bid===m[2]&&actual[2].bid===m[3])return true;
  m=c.match(/^après ton stayman sur ([12]sa), le partenaire a répondu\. que décides-tu\s*\?$/);
  if(m&&actual[0].bid===m[1]&&actual[1].bid===(m[1]==='1sa'?'2♣':'3♣')&&actual[2].bid.startsWith(m[1]==='1sa'?'2':'3'))return true;
  m=c.match(/^ton partenaire a ouvert de ([12]sa) et a rectifié ton texas\. quelle est ton enchère suivante\s*\?$/);
  if(m&&actual[0].bid===m[1]&&[['2♦','2♥'],['2♥','2♠'],['3♦','3♥'],['3♥','3♠']].some(([a,b])=>actual[1].bid===a&&actual[2].bid===b&&a.startsWith(m[1]==='1sa'?'2':'3')))return true;
 }
 if(parsed.length===3&&opp(parsed[0])&&own(parsed[1],'partenaire','passe')&&opp(parsed[2])){
  m=c.match(new RegExp("^ouest ouvre de ("+bidPattern+")(?:,| ;) (?:nord|votre partenaire) passe et est soutient à ("+bidPattern+")\\. vous êtes sud, quatrième joueur\\. quelle est votre intervention selon le sef 2024\\s*\\?$"));
  if(m&&parsed[0].bid===m[1]&&parsed[2].bid===m[2]&&m[1].slice(1)===m[2].slice(1))return true;
  m=c.match(new RegExp("^après l'ouverture adverse de ("+bidPattern+") faible et deux passe, quelle est votre enchère de réveil\\s*\\?$"));
  if(m&&parsed[0].bid===m[1]&&/faible/.test(parsed[0].raw)&&parsed[2].bid==='passe')return true;
 }
 if(parsed.length===4&&own(parsed[0],'vous','passe')&&opp(parsed[1])&&parsed[1].bid==='passe'&&own(parsed[2],'partenaire')&&/3e position/.test(parsed[2].raw)&&opp(parsed[3])&&parsed[3].bid==='passe'){
  m=c.match(new RegExp("^après votre passe (?:initial|d'entrée), le partenaire ouvre (?:de )?("+bidPattern+") en troisième position\\. (?:vous devez choisir votre première réponse\\.|quelle réponse convient avec cette main\\s*\\?|quelle enchère décrit le potentiel de votre main\\s*\\?)$"));
  if(m&&parsed[2].bid===m[1])return true;
 }
 if(noIntervention&&actual.length===2&&own(actual[0],'vous')&&own(actual[1],'partenaire')){
  m=c.match(new RegExp("^après votre ouverture de ("+bidPattern+") et le texas carreau du partenaire, quelle est votre redemande\\s*\\?$"));
  if(m&&actual[0].bid===m[1]&&/texas (?:pour les )?carreaux?/.test(actual[1].raw))return true;
 }
 if(parsed.length===4&&own(parsed[0],'vous')&&opp(parsed[1])&&own(parsed[2],'partenaire')&&opp(parsed[3])&&parsed[3].bid==='passe'&&c==="quelle réponse ? les enchères adverses non indiquées sont des passes.")return true;
 return false;
}
// Revue complémentaire : uniquement les combinaisons contexte/enchères vérifiées.
const reviewedContexts=Object.freeze({
  "[\"Votre partenaire ouvre de 1SA (15–17 H). Est intervient naturellement à 2♠. Vous jouez Rubensohl. Quelle est votre réponse ? Personne n'est vulnérable.\",[\"Partenaire : 1SA (15–17 H)\",\"Adversaire : 2♠ (naturel)\"]]": "Vous jouez Rubensohl. Personne n'est vulnérable.",
  "[\"Votre partenaire ouvre de 1SA (15–17 H). Est intervient naturellement à 2♠. Vous jouez la variante Rubensohl du cours. Quelle est votre réponse ?\",[\"Partenaire : 1SA (15–17 H)\",\"Adversaire : 2♠ (naturel)\"]]": "Vous jouez la variante Rubensohl du cours.",
  "[\"Votre partenaire ouvre de 1SA (15–17 H). Est intervient naturellement à 2♠. Vous jouez Rubensohl. Quelle est votre réponse ?\",[\"Partenaire : 1SA (15–17 H)\",\"Adversaire : 2♠ (naturel)\"]]": "Vous jouez Rubensohl.",
  "[\"Votre partenaire a passé d'entrée. Vous avez ouvert en majeure en troisième position, sans intervention, et il répond 2♣ Drury fitté. Quelle est votre redemande ?\",[\"Partenaire : Passe (premier tour)\",\"Adversaire : Passe\",\"Vous : 1♥ (3e position)\",\"Adversaire : Passe\",\"Partenaire : 2♣ (Drury fitté Cœur)\",\"Adversaire : Passe\"]]": "Drury fitté.",
  "[\"Votre partenaire a passé d'entrée. Vous avez ouvert en majeure en troisième position, sans intervention, et il répond 2♣ Drury fitté. Quelle est votre redemande ?\",[\"Partenaire : Passe (premier tour)\",\"Adversaire : Passe\",\"Vous : 1♠ (3e position)\",\"Adversaire : Passe\",\"Partenaire : 2♣ (Drury fitté Pique)\",\"Adversaire : Passe\"]]": "Drury fitté.",
  "[\"Après votre ouverture en mineure et votre redemande de 1SA (12–14 H), le partenaire utilise 2♣ Roudi à trois réponses. Quelle est votre enchère ?\",[\"Vous : 1♦\",\"Adversaire : Passe\",\"Partenaire : 1♥\",\"Adversaire : Passe\",\"Vous : 1SA\",\"Adversaire : Passe\",\"Partenaire : 2♣ (Roudi à trois réponses)\",\"Adversaire : Passe\"]]": "Redemande de 1SA : 12–14 H. Roudi à trois réponses.",
  "[\"Après votre ouverture en mineure et votre redemande de 1SA (12–14 H), le partenaire utilise 2♣ Roudi à trois réponses. Quelle est votre enchère ?\",[\"Vous : 1♦\",\"Adversaire : Passe\",\"Partenaire : 1♠\",\"Adversaire : Passe\",\"Vous : 1SA\",\"Adversaire : Passe\",\"Partenaire : 2♣ (Roudi trois réponses)\",\"Adversaire : Passe\"]]": "Redemande de 1SA : 12–14 H. Roudi à trois réponses.",
  "[\"Votre partenaire ouvre de 1♥ ; l'adversaire de droite contre d'appel. Quelle est votre réponse selon le SEF 2024 ?\",[\"Partenaire : 1♥\",\"Adversaire : Contre (d’appel)\"]]": "",
  "[\"Après l'ouverture adverse, votre partenaire contre d'appel et le troisième joueur passe. Tous non vulnérables. Quelle réponse choisissez-vous ?\",[\"Adversaire : 1♣\",\"Partenaire : Contre\",\"Adversaire : Passe\"]]": "Tous non vulnérables.",
  "[\"Après l'ouverture adverse, votre partenaire contre d'appel et le troisième joueur passe. Tous non vulnérables. Quelle réponse choisissez-vous ?\",[\"Adversaire : 1♦\",\"Partenaire : Contre\",\"Adversaire : Passe\"]]": "Tous non vulnérables.",
  "[\"Après l'ouverture adverse, votre partenaire contre d'appel et le troisième joueur passe. Tous non vulnérables. Quelle réponse choisissez-vous ?\",[\"Adversaire : 1♠\",\"Partenaire : Contre\",\"Adversaire : Passe\"]]": "Tous non vulnérables.",
  "[\"Après l'ouverture adverse, votre partenaire contre d'appel et le troisième joueur passe. Tous non vulnérables. Quelle réponse choisissez-vous ?\",[\"Adversaire : 1♥\",\"Partenaire : Contre\",\"Adversaire : Passe\"]]": "Tous non vulnérables.",
  "[\"Après l'ouverture adverse, votre partenaire contre d'appel et le troisième joueur passe. Tous non vulnérables. Quelle réponse choisissez-vous ?\",[\"Adversaire : 2♥ (faible)\",\"Partenaire : Contre (d'appel)\",\"Adversaire : Passe\"]]": "Tous non vulnérables.",
  "[\"Après l'ouverture adverse, votre partenaire contre d'appel et le troisième joueur passe. Tous non vulnérables. Quelle réponse choisissez-vous ?\",[\"Adversaire : 2♠ (faible)\",\"Partenaire : Contre (d'appel)\",\"Adversaire : Passe\"]]": "Tous non vulnérables.",
  "[\"Après l'ouverture adverse suivie de deux Passe, vous êtes en quatrième position, non vulnérable contre vulnérables. Quelle enchère choisissez-vous ?\",[\"Adversaire : 1♣\",\"Partenaire : Passe\",\"Adversaire : Passe\"]]": "Non vulnérable contre vulnérables.",
  "[\"Après l'ouverture adverse suivie de deux Passe, vous êtes en quatrième position, non vulnérable contre vulnérables. Quelle enchère choisissez-vous ?\",[\"Adversaire : 1♠\",\"Partenaire : Passe\",\"Adversaire : Passe\"]]": "Non vulnérable contre vulnérables.",
  "[\"Tous non vulnérables. L’adversaire de droite ouvre ; vous êtes en intervention immédiate. Quelle enchère choisissez-vous ?\",[\"Adversaire : 2♥ (faible)\"]]": "Tous non vulnérables.",
  "[\"Tous non vulnérables. L’adversaire de droite ouvre ; vous êtes en intervention immédiate. Quelle enchère choisissez-vous ?\",[\"Adversaire : 2♠ (faible)\"]]": "Tous non vulnérables.",
  "[\"Tous non vulnérables. Votre partenaire est intervenu naturellement, le troisième joueur a passé ; vous êtes le répondant à l’intervention. Quelle enchère choisissez-vous ?\",[\"Adversaire : 1♥\",\"Partenaire : 1♠ (intervention)\",\"Adversaire : Passe\"]]": "Tous non vulnérables. Intervention naturelle du partenaire.",
  "[\"Tous non vulnérables. Votre partenaire est intervenu naturellement, le troisième joueur a passé ; vous êtes le répondant à l’intervention. Quelle enchère choisissez-vous ?\",[\"Adversaire : 1♣\",\"Partenaire : 1♦ (intervention)\",\"Adversaire : Passe\"]]": "Tous non vulnérables. Intervention naturelle du partenaire.",
  "[\"Tous non vulnérables. Votre partenaire intervient naturellement à 1SA (16–18 HL), suivi de Passe. Selon les réponses à 1SA d'intervention enseignées dans le cours, quelle enchère choisissez-vous ?\",[\"Adversaire : 1♥ (ouverture à gauche)\",\"Partenaire : 1SA (intervention naturelle, 16–18 HL)\",\"Adversaire : Passe (à droite)\"]]": "Tous non vulnérables. Réponses à 1SA d'intervention selon le cours.",
  "[\"Tous non vulnérables. Votre partenaire intervient naturellement à 1SA (16–18 HL), suivi de Passe. Selon les réponses à 1SA d'intervention enseignées dans le cours, quelle enchère choisissez-vous ?\",[\"Adversaire : 1♦ (ouverture à gauche)\",\"Partenaire : 1SA (intervention naturelle, 16–18 HL)\",\"Adversaire : Passe (à droite)\"]]": "Tous non vulnérables. Réponses à 1SA d'intervention selon le cours.",
  "[\"Tous non vulnérables. Votre partenaire intervient naturellement à 1SA (16–18 HL), suivi de Passe. Selon les réponses à 1SA d'intervention enseignées dans le cours, quelle enchère choisissez-vous ?\",[\"Adversaire : 1♣ (ouverture à gauche)\",\"Partenaire : 1SA (intervention naturelle, 16–18 HL)\",\"Adversaire : Passe (à droite)\"]]": "Tous non vulnérables. Réponses à 1SA d'intervention selon le cours.",
  "[\"Tous non vulnérables. Votre partenaire ouvre et l’adversaire de droite intervient naturellement. Quelle est votre réponse ?\",[\"Partenaire : 1♥\",\"Adversaire : 2♦\"]]": "Tous non vulnérables. Intervention naturelle.",
  "[\"Tous non vulnérables. Votre partenaire ouvre et l’adversaire de droite intervient naturellement. Quelle est votre réponse ?\",[\"Partenaire : 1♠\",\"Adversaire : 2♦\"]]": "Tous non vulnérables. Intervention naturelle.",
  "[\"Tous non vulnérables. Votre partenaire ouvre et l’adversaire de droite intervient naturellement. Quelle est votre réponse ?\",[\"Partenaire : 1♠\",\"Adversaire : 2♥\"]]": "Tous non vulnérables. Intervention naturelle.",
  "[\"Tous non vulnérables. Votre partenaire ouvre et l’adversaire de droite intervient naturellement. Quelle est votre réponse ?\",[\"Partenaire : 1♥\",\"Adversaire : 1♠\"]]": "Tous non vulnérables. Intervention naturelle.",
  "[\"Tous non vulnérables. Votre partenaire ouvre et l’adversaire de droite intervient naturellement. Quelle est votre réponse ?\",[\"Partenaire : 1♦\",\"Adversaire : 1♥\"]]": "Tous non vulnérables. Intervention naturelle.",
  "[\"Tous non vulnérables. Votre partenaire ouvre et l’adversaire de droite intervient naturellement. Quelle est votre réponse ?\",[\"Partenaire : 1♣\",\"Adversaire : 1♥\"]]": "Tous non vulnérables. Intervention naturelle.",
  "[\"Tous non vulnérables. Votre partenaire ouvre et l’adversaire de droite intervient naturellement. Quelle est votre réponse ?\",[\"Partenaire : 1♣\",\"Adversaire : 1♦\"]]": "Tous non vulnérables. Intervention naturelle.",
  "[\"Tous non vulnérables. Votre partenaire ouvre et l’adversaire de droite intervient naturellement. Quelle est votre réponse ?\",[\"Partenaire : 1♣\",\"Adversaire : 1♠\"]]": "Tous non vulnérables. Intervention naturelle.",
  "[\"Tous non vulnérables. Votre partenaire ouvre et l’adversaire de droite intervient naturellement. Quelle est votre réponse ?\",[\"Partenaire : 1♦\",\"Adversaire : 1♠\"]]": "Tous non vulnérables. Intervention naturelle.",
  "[\"Tous non vulnérables. Votre partenaire ouvre et l’adversaire de droite intervient naturellement. Quelle est votre réponse ?\",[\"Partenaire : 1♦\",\"Adversaire : 2♣\"]]": "Tous non vulnérables. Intervention naturelle.",
  "[\"Tous non vulnérables. Votre partenaire ouvre et l’adversaire de droite intervient naturellement. Quelle est votre réponse ?\",[\"Partenaire : 1♣\",\"Adversaire : 2♦\"]]": "Tous non vulnérables. Intervention naturelle.",
  "[\"Tous non vulnérables. Vous êtes l’ouvreur et le quatrième joueur intervient après la réponse de votre partenaire. Quelle est votre redemande ?\",[\"Vous : 1♦\",\"Adversaire : Passe\",\"Partenaire : 1♥\",\"Adversaire : 1♠\"]]": "Tous non vulnérables.",
  "[\"Tous non vulnérables. Vous êtes l’ouvreur et le quatrième joueur intervient après la réponse de votre partenaire. Quelle est votre redemande ?\",[\"Vous : 1♣\",\"Adversaire : Passe\",\"Partenaire : 1♥\",\"Adversaire : 1♠\"]]": "Tous non vulnérables.",
  "[\"Tous non vulnérables. Votre partenaire est intervenu naturellement, le troisième joueur a passé ; vous êtes le répondant à l’intervention. Quelle enchère choisissez-vous ?\",[\"Adversaire : 1♦\",\"Partenaire : 1♠ (intervention)\",\"Adversaire : Passe\"]]": "Tous non vulnérables. Intervention naturelle du partenaire.",
  "[\"Tous non vulnérables. Votre partenaire ouvre et l’adversaire de droite intervient naturellement. Quelle est votre réponse ?\",[\"Partenaire : 1♠\",\"Adversaire : 2♣\"]]": "Tous non vulnérables. Intervention naturelle.",
  "[\"Tous non vulnérables. Vous êtes l’ouvreur et le quatrième joueur intervient après la réponse de votre partenaire. Quelle est votre redemande ?\",[\"Vous : 1♦\",\"Adversaire : Passe\",\"Partenaire : 1♠\",\"Adversaire : 2♣\"]]": "Tous non vulnérables.",
  "[\"Tous non vulnérables. Votre partenaire ouvre et l’adversaire de droite intervient naturellement. Quelle est votre réponse ?\",[\"Partenaire : 1♥\",\"Adversaire : 2♣\"]]": "Tous non vulnérables. Intervention naturelle.",
  "[\"Tous non vulnérables. L'adversaire ouvre, le partenaire contre d'appel et le troisième joueur passe. Vous êtes en réponse au contre. Quelle enchère choisissez-vous ?\",[\"Adversaire : 1♥\",\"Partenaire : Contre\",\"Adversaire : Passe\"]]": "Tous non vulnérables.",
  "[\"Tous non vulnérables. L'adversaire ouvre, le partenaire contre d'appel et le troisième joueur passe. Vous êtes en réponse au contre. Quelle enchère choisissez-vous ?\",[\"Adversaire : 1♠\",\"Partenaire : Contre\",\"Adversaire : Passe\"]]": "Tous non vulnérables.",
  "[\"Tous non vulnérables. L'adversaire ouvre, le partenaire contre d'appel et le troisième joueur passe. Vous êtes en réponse au contre. Quelle enchère choisissez-vous ?\",[\"Adversaire : 1♦\",\"Partenaire : Contre\",\"Adversaire : Passe\"]]": "Tous non vulnérables.",
  "[\"Tous non vulnérables. L'adversaire ouvre, le partenaire contre d'appel et le troisième joueur passe. Vous êtes en réponse au contre. Quelle enchère choisissez-vous ?\",[\"Adversaire : 1♣\",\"Partenaire : Contre\",\"Adversaire : Passe\"]]": "Tous non vulnérables.",
  "[\"Tous non vulnérables. Vous êtes l’ouvreur et le quatrième joueur intervient après la réponse de votre partenaire. Quelle est votre redemande ?\",[\"Vous : 1♣\",\"Adversaire : Passe\",\"Partenaire : 1♦\",\"Adversaire : 1♥\"]]": "Tous non vulnérables.",
  "[\"Après votre ouverture en mineure et votre redemande de 1SA (12–14 H), le partenaire utilise 2♣ Roudi à trois réponses. Quelle est votre enchère ?\",[\"Vous : 1♣\",\"Partenaire : 1♥\",\"Vous : 1SA\",\"Partenaire : 2♣ (Roudi)\"]]": "Redemande de 1SA : 12–14 H. Roudi à trois réponses.",
  "[\"Après votre ouverture en mineure et votre redemande de 1SA (12–14 H), le partenaire utilise 2♣ Roudi à trois réponses. Quelle est votre enchère ?\",[\"Vous : 1♣\",\"Partenaire : 1♠\",\"Vous : 1SA\",\"Partenaire : 2♣ (Roudi)\"]]": "Redemande de 1SA : 12–14 H. Roudi à trois réponses.",
  "[\"Après votre ouverture en mineure et votre redemande de 1SA (12–14 H), le partenaire utilise 2♣ Roudi à trois réponses. Quelle est votre enchère ?\",[\"Vous : 1♦\",\"Partenaire : 1♥\",\"Vous : 1SA\",\"Partenaire : 2♣ (Roudi)\"]]": "Redemande de 1SA : 12–14 H. Roudi à trois réponses.",
  "[\"Votre partenaire a passé d'entrée. Vous avez ouvert en majeure en troisième position, sans intervention, et il répond 2♣ Drury fitté. Quelle est votre redemande ?\",[\"Partenaire : Passe\",\"Adversaire : Passe\",\"Vous : 1♥ (3e position)\",\"Adversaire : Passe\",\"Partenaire : 2♣ (Drury)\"]]": "Drury fitté.",
  "[\"Vous avez soutenu à 3♠ l'ouverture de 1♠ du partenaire. Il annonce 4♣, contrôle Trèfle et recherche de chelem. Les adversaires passent. Quelle est votre enchère avec cette main ?\",[\"Partenaire : 1♠\",\"Adversaire : Passe\",\"Vous : 3♠ (soutien avec quatre atouts)\",\"Adversaire : Passe\",\"Partenaire : 4♣ (contrôle Trèfle, exploration du chelem)\",\"Adversaire : Passe\"]]": "",
  "[\"Votre partenaire ouvre de 1♣ ; l'adversaire de droite contre d'appel. Vous n'avez pas passé d'entrée. Quelle est votre réponse selon le SEF 2024 ?\",[\"Partenaire : 1♣\",\"Adversaire : Contre (d’appel)\"]]": "Vous n'avez pas passé d'entrée.",
  "[\"Votre partenaire ouvre de 1♣ ; l'adversaire de droite contre d'appel. Vous n'avez pas passé d'entrée. Votre camp est non vulnérable, les adversaires vulnérables. Quelle est votre réponse selon le SEF 2024 ?\",[\"Partenaire : 1♣\",\"Adversaire : Contre (d’appel)\"]]": "Vous n'avez pas passé d'entrée. Votre camp est non vulnérable, les adversaires vulnérables.",
  "[\"Votre partenaire ouvre de 1♦ ; l'adversaire de droite contre d'appel. Vous n'avez pas passé d'entrée. Quelle est votre réponse selon le SEF 2024 ?\",[\"Partenaire : 1♦\",\"Adversaire : Contre (d’appel)\"]]": "Vous n'avez pas passé d'entrée.",
  "[\"Votre partenaire ouvre de 1♦ ; l'adversaire de droite contre d'appel. Vous n'avez pas passé d'entrée. Votre camp est vulnérable, les adversaires non vulnérables. Quelle est votre réponse selon le SEF 2024 ?\",[\"Partenaire : 1♦\",\"Adversaire : Contre (d’appel)\"]]": "Vous n'avez pas passé d'entrée. Votre camp est vulnérable, les adversaires non vulnérables.",
  "[\"Après intervention adverse, quelle réponse correspond à cette main ?\",[\"Partenaire : 1♣\",\"Adversaire : 1♥\"]]": "",
  "[\"Après l’ouverture de 1♣ du partenaire et l’intervention adverse de 1♥, quelle réponse convient ?\",[\"Partenaire : 1♣\",\"Adversaire : 1♥\"]]": "",
  "[\"Après une intervention adverse, quelle réponse décrit cette main ?\",[\"Partenaire : 1♦\",\"Adversaire : 1♥\"]]": "",
  "[\"Le partenaire ouvre 1♦ et l'adversaire de droite intervient naturellement à 1♥. Quelle réponse choisissez-vous avec cette main dans le SEF 2024 ?\",[\"Partenaire : 1♦ (ouverture)\",\"Adversaire : 1♥ (intervention naturelle)\"]]": "",
  "[\"Votre partenaire ouvre de 1♠ et l'adversaire de droite intervient naturellement à 2♥. Quelle est votre réponse dans le SEF 2024 ?\",[\"Partenaire : 1♠\",\"Adversaire : 2♥ (naturel)\"]]": "",
  "[\"Votre partenaire ouvre de 1♥ et l'adversaire annonce 2♥ Michaël précisé (Piques et Trèfles). Quelle enchère décrit au mieux votre main ?\",[\"Partenaire : 1♥ (ouverture)\",\"Adversaire : 2♥ (Michaël précisé : cinq Piques et cinq Trèfles au moins)\"]]": "",
  "[\"Votre partenaire ouvre de 1♥ et l’adversaire contre d’appel. Quelle réponse décrit au mieux votre main dans les développements du SEF 2024 ?\",[\"Partenaire : 1♥ (ouverture)\",\"Adversaire : Contre (d'appel)\"]]": "",
  "[\"Votre partenaire ouvre de 1♥ et l’adversaire intervient naturellement à 2♣. Avec cette main, quelle première réponse privilégiez-vous selon le SEF 2024 ?\",[\"Partenaire : 1♥\",\"Adversaire : 2♣ (naturel)\"]]": "",
  "[\"Les adversaires passent. Après le contrôle à Trèfle du partenaire, quelle enchère choisissez-vous ?\",[\"Partenaire : 1♠\",\"Adversaire : Passe\",\"Vous : 3♠ (soutien avec quatre atouts)\",\"Adversaire : Passe\",\"Partenaire : 4♣ (contrôle Trèfle, exploration du chelem)\",\"Adversaire : Passe\"]]": "",
  "[\"Les adversaires passent. Le fit à Cœur est forcing et le partenaire vient de montrer le contrôle Pique à 3♠. Quelle annonce choisissez-vous maintenant ?\",[\"Partenaire : 1♥\",\"Vous : 2♦ (naturel, forcing, sans promesse de cinq Carreaux)\",\"Partenaire : 2♥ (redemande naturelle, sans promesse de six cartes)\",\"Vous : 3♥ (fit forcing, au moins trois Cœurs)\",\"Partenaire : 3♠ (contrôle Pique, intérêt de chelem)\"]]": "",
  "[\"Après 2♠ faible–Contre–Passe, quelle réponse choisissez-vous avec cette main ?\",[\"Adversaire : 2♠ (faible)\",\"Partenaire : Contre\",\"Adversaire : Passe\"]]": "",
  "[\"Après 2♥ faible, vous avez contré d'appel. Le partenaire répond 2SA mini-cue-bid et les adversaires passent. Quelle redemande décrit votre jeu ?\",[\"Adversaire : 2♥ (faible)\",\"Vous : Contre (d'appel)\",\"Adversaire : Passe\",\"Partenaire : 2SA (mini cue-bid)\",\"Adversaire : Passe\"]]": "",
  "[\"L’adversaire soutient son partenaire après le contre d’appel.\",[\"Adversaire : 1♥\",\"Partenaire : Contre\",\"Adversaire : 2♥\"]]": "",
  "[\"Le partenaire a contré d’appel 1♣ ; le troisième joueur vient de soutenir à 2♣.\",[\"Adversaire : 1♣\",\"Partenaire : Contre\",\"Adversaire : 2♣\"]]": "",
  "[\"Après votre Passe initial, le partenaire ouvre 1♥ en quatrième position. Quelle réponse convient à votre main ?\",[\"Adversaire : Passe\",\"Vous : Passe\",\"Adversaire : Passe\",\"Partenaire : 1♥ (4e position)\",\"Adversaire : Passe\"]]": "",
  "[\"Le partenaire ouvre 1♠ en troisième position après votre Passe initial. Quelle réponse convient à votre distribution et à votre force ?\",[\"Vous : Passe\",\"Adversaire : Passe\",\"Partenaire : 1♠ (3e position)\",\"Adversaire : Passe\"]]": "",
  "[\"Vous avez passé d'entrée et le partenaire ouvre 1♥ en troisième position. Quelle réponse faites-vous avec cette main ?\",[\"Vous : Passe\",\"Adversaire : Passe\",\"Partenaire : 1♥ (3e position)\",\"Adversaire : Passe\"]]": "",
  "[\"Vous avez passé d'entrée. Votre partenaire ouvre 1♥ en troisième position, les adversaires passent. Quelle réponse faites-vous ?\",[\"Vous : Passe\",\"Adversaire : Passe\",\"Partenaire : 1♥ (3e position)\",\"Adversaire : Passe\"]]": "",
  "[\"Après 1♦–1♥–1♠, quelle est votre deuxième enchère de répondant avec cette main ?\",[\"Partenaire : 1♦\",\"Vous : 1♥\",\"Partenaire : 1♠\"]]": "",
  "[\"Après la redemande du partenaire à 1♥, quelle est votre deuxième enchère de répondant ?\",[\"Partenaire : 1♣\",\"Vous : 1♦\",\"Partenaire : 1♥\"]]": "",
  "[\"Les adversaires passent. Après votre quatrième couleur forcing et la réponse 2♥ du partenaire, quelle enchère choisissez-vous ?\",[\"Partenaire : 1♦\",\"Vous : 1♥\",\"Partenaire : 1♠\",\"Vous : 2♣ (quatrième couleur forcing)\",\"Partenaire : 2♥ (soutien de trois cartes)\"]]": "",
  "[\"Après 2♣ fort indéterminé, votre relais 2♦ et 3SA du partenaire (bicolore majeur 5–5), quelle enchère choisissez-vous avec cette main ?\",[\"Partenaire : 2♣ (fort indéterminé)\",\"Vous : 2♦ (relais)\",\"Partenaire : 3SA (bicolore majeur 5-5)\"]]": "",
  "[\"Après la redemande forte à 2♠ du partenaire, quelle enchère choisissez-vous selon le SEF 2024 ? Les enchères adverses non indiquées sont des Passes.\",[\"Partenaire : 2♣ (fort indéterminé)\",\"Adversaire : Passe\",\"Vous : 2♦ (relais obligatoire)\",\"Adversaire : Passe\",\"Partenaire : 2♠ (couleur naturelle forte)\",\"Adversaire : Passe\"]]": "",
  "[\"Après le relais à 2♦ et la redemande forte du partenaire à 2♥, quelle enchère choisissez-vous ? Les adversaires passent.\",[\"Partenaire : 2♣ (fort indéterminé)\",\"Adversaire : Passe\",\"Vous : 2♦ (relais obligatoire)\",\"Adversaire : Passe\",\"Partenaire : 2♥ (couleur forte)\",\"Adversaire : Passe\"]]": "",
  "[\"Après votre ouverture de 2♣ fort indéterminé et le relais 2♦ du partenaire, quelle redemande décrit votre jeu selon le SEF 2024 ?\",[\"Vous : 2♣ (fort indéterminé)\",\"Partenaire : 2♦ (relais)\"]]": "",
  "[\"Après votre ouverture de 2♣ fort indéterminé et le relais 2♦ du partenaire, quelle redemande décrit votre main ?\",[\"Vous : 2♣ (fort indéterminé)\",\"Partenaire : 2♦ (relais)\"]]": "",
  "[\"Donneur, choisissez l’ouverture de cette main de jeu.\",[]]": "",
  "[\"Quelle décision avec cette main ? Les enchères adverses non indiquées sont des Passes.\",[\"Partenaire : 2♣ (fort indéterminé)\",\"Vous : 2♦ (relais)\",\"Partenaire : 2♠ (unicolore fort)\"]]": "",
  "[\"Sur 2♣ fort indéterminé, quelle première réponse ? Les enchères adverses non indiquées sont des Passes.\",[\"Partenaire : 2♣ (fort indéterminé)\"]]": "",
  "[\"Vous êtes le répondant. Les enchères adverses non indiquées sont des Passes.\",[\"Partenaire : 2♣ (fort indéterminé)\"]]": "",
  "[\"Votre adversaire ouvre de 1♥. Quelle intervention décrit votre main ?\",[\"Adversaire : 1♥\"]]": "",
  "[\"Après le relais Landy, quelle réponse descriptive ? Les enchères adverses non indiquées sont des Passes.\",[\"Adversaire : 1SA (15-17 H)\",\"Vous : 2♣ (Landy)\",\"Adversaire : Passe\",\"Partenaire : 2♦ (relais)\",\"Adversaire : Passe\"]]": "",
  "[\"Vous êtes l’intervenant. Comment répondre ? Les enchères adverses non indiquées sont des Passes.\",[\"Adversaire : 1SA (15–17 H)\",\"Vous : 2♣ (Landy)\",\"Adversaire : Passe\",\"Partenaire : 2♦ (relais)\",\"Adversaire : Passe\"]]": "",
  "[\"Donneur. Quelle ouverture dans le traitement SEF 2024 ?\",[]]": "",
  "[\"Après 1♦ adverse, intervention naturelle du partenaire à 1♠ et soutien adverse à 2♦, vous êtes le quatrième joueur. Quelle réponse décrit au mieux votre main ?\",[\"Adversaire : 1♦\",\"Partenaire : 1♠ (intervention)\",\"Adversaire : 2♦ (soutien)\"]]": "",
  "[\"L'adversaire de gauche ouvre de 1♦ ; votre partenaire intervient à 1♠ et l'adversaire de droite soutient à 2♦. Vous êtes le quatrième joueur. Quelle réponse choisissez-vous dans le SEF 2024 ?\",[\"Adversaire : 1♦\",\"Partenaire : 1♠ (intervention)\",\"Adversaire : 2♦ (soutien)\"]]": "",
  "[\"L'adversaire ouvre de 1♦ ; votre partenaire intervient à 1♠ ; le répondant adverse soutient à 2♦. Quelle réponse choisissez-vous avec cette main selon le SEF 2024 ?\",[\"Adversaire : 1♦\",\"Partenaire : 1♠ (intervention)\",\"Adversaire : 2♦ (soutien)\"]]": "",
  "[\"L’adversaire ouvre de 2♥ faible. Votre partenaire intervient à 2♠ et le joueur suivant passe. Avec votre main, quelle réponse choisissez-vous ?\",[\"Adversaire : 2♥ (ouverture faible, six Cœurs)\",\"Partenaire : 2♠ (intervention naturelle)\",\"Adversaire : Passe\"]]": "",
  "[\"Le partenaire intervient naturellement à 2♠ sur 2♥ faible, le suivant passe. Quelle réponse convient à votre main ?\",[\"Adversaire : 2♥ (faible)\",\"Partenaire : 2♠ (intervention naturelle)\",\"Adversaire : Passe\"]]": "",
  "[\"Ton partenaire est intervenu sur une ouverture adverse. L’autre adversaire passe : que réponds-tu ?\",[\"Adversaire : 1♠\",\"Partenaire : 2♥ (intervention)\",\"Adversaire : Passe\"]]": "",
  "[\"Vous avez utilisé 2♣ Roudi après 1♣–1♥–1SA ; le partenaire répond 2♦. Quelle suite convient à votre main ?\",[\"Partenaire : 1♣\",\"Vous : 1♥\",\"Partenaire : 1SA\",\"Vous : 2♣ (Roudi)\",\"Partenaire : 2♦ (pas de fit)\"]]": "",
  "[\"Vous ouvrez 1♦, redemandez 1SA après 1♠ et le partenaire vous interroge par 2♣ Roudi. Quelle réponse donnez-vous ?\",[\"Vous : 1♦\",\"Partenaire : 1♠\",\"Vous : 1SA\",\"Partenaire : 2♣ (Roudi)\"]]": "",
  "[\"Votre Texas impossible a reçu la réponse 3SA : l’ouvreur tient les Carreaux et n’a aucune majeure quatrième. Quelle suite choisissez-vous avec votre main ?\",[\"Partenaire : 1SA (15–17 H)\",\"Adversaire : 2♦ (naturel)\",\"Vous : 3♣ (Texas impossible : Stayman forcing de manche)\",\"Adversaire : Passe\",\"Partenaire : 3SA (arrêt Carreau, aucune majeure quatrième)\",\"Adversaire : Passe\"]]": "",
  "[\"Après votre Texas Pique sur 2SA, le partenaire annonce 3SA. Quelle suite choisissez-vous ?\",[\"Partenaire : 2SA (20–21 H)\",\"Vous : 3♥ (Texas Pique)\",\"Partenaire : 3SA (pas trois Piques)\"]]": "",
  "[\"Quelle est votre seconde enchère ? Les enchères adverses non indiquées sont des Passes.\",[\"Vous : 3SA (gambling)\",\"Adversaire : Passe\",\"Partenaire : 4♣ (passe ou corrige)\",\"Adversaire : Passe\"]]": "",
  "[\"Quelle rectification de l'ouvreur ? Les enchères adverses non indiquées sont des Passes.\",[\"Vous : 3SA (gambling)\",\"Adversaire : Passe\",\"Partenaire : 4♣ (passe ou corrige)\",\"Adversaire : Passe\"]]": "",
  "[\"Sud (vous) a ouvert de 1SA, 15–17 H. Nord a fait un Texas pour les Piques à 2♥, rectifié à 2♠, puis a conclu à 3SA avec exactement cinq Piques et les valeurs de manche. C’est à vous de parler avec cette main. Que décidez-vous selon le SEF ?\",[\"Vous : 1SA (15–17 H)\",\"Partenaire : 2♥ (Texas ♠)\",\"Vous : 2♠ (rectification)\",\"Partenaire : 3SA (cinq ♠, main de manche)\"]]": "",
  "[\"Vous êtes Sud, ouvreur de 3SA gambling avec une mineure septième maîtresse. La séquence complète est : Sud 3SA ; Ouest Passe ; Nord 4♣ (passe ou corrige) ; Est Passe. Avec la main affichée, quelle est maintenant votre enchère ?\",[\"Vous : 3SA (gambling)\",\"Adversaire : Passe\",\"Partenaire : 4♣ (passe ou corrige)\",\"Adversaire : Passe\"]]": "",
  "[\"Vous ouvrez de 2SA (20–21 H). Le partenaire fait un Texas Cœur à 3♦, avec les valeurs de manche. Quelle redemande choisissez-vous en SEF 2024 ?\",[\"Vous : 2SA (ouverture régulière, 20–21 H)\",\"Adversaire : Passe\",\"Partenaire : 3♦ (Texas pour les Cœurs, avec de quoi assumer la manche)\",\"Adversaire : Passe\"]]": "",
  "[\"Vous ouvrez de 2SA (20–21 H). Le partenaire répond 3♥, Texas Pique. Quelle redemande choisissez-vous en SEF 2024 ?\",[\"Vous : 2SA (ouverture régulière de 20–21 H)\",\"Adversaire : Passe\",\"Partenaire : 3♥ (Texas pour les Piques)\",\"Adversaire : Passe\"]]": "",
  "[\"Après 1♣–1♦–1♥, vous devez choisir votre deuxième enchère parmi les propositions. Que dites-vous ?\",[\"Partenaire : 1♣\",\"Vous : 1♦\",\"Partenaire : 1♥\"]]": "",
  "[\"L'ouvreur a répondu 2SA à votre troisième couleur forcing. Quel contrat choisissez-vous maintenant ?\",[\"Partenaire : 1♣\",\"Vous : 1♠\",\"Partenaire : 2♣\",\"Vous : 2♦ (troisième couleur forcing)\",\"Partenaire : 2SA (arrêt Cœur, pas trois Piques)\"]]": "",
  "[\"L'ouvreur vient de montrer trois Cœurs après votre troisième couleur forcing. Quel contrat demandez-vous ?\",[\"Partenaire : 1♣\",\"Vous : 1♥\",\"Partenaire : 2♣\",\"Vous : 2♦ (troisième couleur forcing)\",\"Partenaire : 2♥ (trois Cœurs)\"]]": "",
  "[\"Les adversaires passent. Quelle est votre deuxième enchère après le bicolore cher ?\",[\"Partenaire : 1♦\",\"Vous : 1♠\",\"Partenaire : 2♥ (bicolore cher)\"]]": "",
  "[\"Votre partenaire a ouvert de 1♦ puis répété ses Carreaux après votre réponse de 1♥. Que faites-vous ?\",[\"Partenaire : 1♦\",\"Vous : 1♥\",\"Partenaire : 2♦\"]]": "",
  "[\"Vous avez ouvert 1SA (15–17 H), répondu 2♦ au Stayman, et Nord vient de proposer 2SA. Quelle décision ?\",[\"Vous : 1SA\",\"Adversaire : Passe\",\"Partenaire : 2♣ (Stayman)\",\"Adversaire : Passe\",\"Vous : 2♦\",\"Adversaire : Passe\",\"Partenaire : 2SA (invitation)\",\"Adversaire : Passe\"]]": "",
  "[\"Après votre ouverture de 1♥, le partenaire annonce 2SA fitté (trois atouts, 11–12 HLD). Si vous jugez votre ouverture minimale insuffisante pour accepter, quelle redemande exprime ce refus ?\",[\"Vous : 1♥\",\"Partenaire : 2SA (fitté, 3 atouts, 11–12 HLD)\"]]": "Si vous jugez votre ouverture minimale insuffisante pour accepter, quelle redemande exprime ce refus ?",
  "[\"Le partenaire fait une enchère d’essai à 2SA après ton soutien simple. Que réponds-tu ?\",[\"Partenaire : 1♥\",\"Vous : 2♥\",\"Partenaire : 2SA\"]]": "2SA : enchère d’essai de manche.",
  "[\"Le partenaire fait une enchère d’essai à 2SA après ton soutien simple. Que réponds-tu ?\",[\"Partenaire : 1♠\",\"Vous : 2♠\",\"Partenaire : 2SA\"]]": "2SA : enchère d’essai de manche.",
  "[\"Vous avez ouvert de 1♠ et votre partenaire vous a soutenu à 2♠. Si vous souhaitez occuper l'espace sans proposer la manche, quelle enchère exprime ce projet ?\",[\"Vous : 1♠\",\"Partenaire : 2♠\"]]": "Vous souhaitez occuper l’espace sans proposer la manche.",
  "[\"Vous avez ouvert de 1♥ et votre partenaire vous a soutenu à 2♥. Si vous souhaitez occuper l'espace sans proposer la manche, quelle enchère exprime ce projet ?\",[\"Vous : 1♥\",\"Partenaire : 2♥\"]]": "Vous souhaitez occuper l’espace sans proposer la manche.",
  "[\"Vous avez répondu 2♥ à l'ouverture de 1♥. L'ouvreur annonce 3♣, essai de manche à la couleur. Avec votre main, acceptez-vous l'essai ou le refusez-vous ?\",[\"Partenaire : 1♥\",\"Vous : 2♥\",\"Partenaire : 3♣\"]]": "3♣ : essai de manche à la couleur. Acceptez-vous l’essai ?",
  "[\"Le partenaire ouvre de 1♠ et l’adversaire contre d’appel.\",[\"Partenaire : 1♠\",\"Adversaire : Contre\"]]": "Contre d’appel.",
  "[\"Tous non vulnérables. Votre partenaire ouvre et l’adversaire contre d’appel. Quelle est votre réponse dans le traitement étudié ?\",[\"Partenaire : 1♠\",\"Adversaire : Contre\"]]": "Tous non vulnérables. Contre d’appel.",
  "[\"Tous non vulnérables. Votre partenaire ouvre et l’adversaire contre d’appel. Quelle est votre réponse dans le traitement étudié ?\",[\"Partenaire : 1♥\",\"Adversaire : Contre\"]]": "Tous non vulnérables. Contre d’appel.",
  "[\"Tous non vulnérables. Votre partenaire ouvre et l’adversaire contre d’appel. Quelle est votre réponse dans le traitement étudié ?\",[\"Partenaire : 1♣\",\"Adversaire : Contre\"]]": "Tous non vulnérables. Contre d’appel.",
  "[\"Tous non vulnérables. Votre partenaire ouvre et l’adversaire contre d’appel. Quelle est votre réponse dans le traitement étudié ?\",[\"Partenaire : 1♦\",\"Adversaire : Contre\"]]": "Tous non vulnérables. Contre d’appel.",
  "[\"Vous avez ouvert de 1♦. Est intervient à 1♠ ; votre partenaire contre Spoutnik pour rechercher les Cœurs. Ouest passe. Quelle redemande décrit votre force et votre fit ?\",[\"Vous : 1♦\",\"Adversaire : 1♠\",\"Partenaire : Contre (Spoutnik, au moins quatre Cœurs)\",\"Adversaire : Passe\"]]": "Quelle redemande décrit votre force et votre fit ?",
  "[\"Tous non vulnérables. Vous avez ouvert d’un deux faible ; le partenaire utilise le relais fitté 2SA. Selon les développements du relais 2SA enseignés dans le cours, quelle enchère choisissez-vous ?\",[\"Vous : 2♠ (ouverture faible)\",\"Adversaire : Passe\",\"Partenaire : 2SA (relais interrogatif)\",\"Adversaire : Passe\"]]": "Tous non vulnérables. Relais fitté 2SA selon le cours.",
  "[\"Tous non vulnérables. Vous avez ouvert d’un deux faible ; le partenaire utilise le relais fitté 2SA. Selon les développements du relais 2SA enseignés dans le cours, quelle enchère choisissez-vous ?\",[\"Vous : 2♥ (ouverture faible)\",\"Adversaire : Passe\",\"Partenaire : 2SA (relais interrogatif)\",\"Adversaire : Passe\"]]": "Tous non vulnérables. Relais fitté 2SA selon le cours.",
  "[\"Vous êtes en quatrième position après trois Passe, non vulnérable contre vulnérables. Quelle décision prenez-vous ?\",[\"Adversaire : Passe\",\"Partenaire : Passe\",\"Adversaire : Passe\"]]": "Non vulnérable contre vulnérables.",
  "[\"Vous êtes en quatrième position après trois Passe, non vulnérable contre vulnérables. Quelle ouverture ou décision choisissez-vous ?\",[\"Adversaire : Passe\",\"Partenaire : Passe\",\"Adversaire : Passe\"]]": "Non vulnérable contre vulnérables.",
  "[\"Atout Pique fixé ; poursuivez les contrôles dans l’ordre économique. Les enchères adverses non indiquées sont des Passes.\",[\"Partenaire : 1♠\",\"Adversaire : Passe\",\"Vous : 3♠ (soutien avec quatre atouts)\",\"Adversaire : Passe\",\"Partenaire : 4♣ (contrôle Trèfle, exploration du chelem)\",\"Adversaire : Passe\"]]": "Poursuivez les contrôles dans l’ordre économique.",
  "[\"Atout Pique fixé. Le partenaire a annoncé 4♣ ; faut-il poursuivre ? Les enchères adverses non indiquées sont des Passes.\",[\"Partenaire : 1♠\",\"Adversaire : Passe\",\"Vous : 3♠ (soutien avec quatre atouts)\",\"Adversaire : Passe\",\"Partenaire : 4♣ (contrôle Trèfle, exploration du chelem)\",\"Adversaire : Passe\"]]": "Faut-il poursuivre la recherche de chelem ?",
  "[\"Atout Pique fixé. Le partenaire a annoncé son contrôle Trèfle : quelle enchère de contrôle faites-vous ? Les enchères adverses non indiquées sont des Passes.\",[\"Partenaire : 1♠\",\"Adversaire : Passe\",\"Vous : 3♠ (soutien avec quatre atouts)\",\"Adversaire : Passe\",\"Partenaire : 4♣ (contrôle Trèfle, exploration du chelem)\",\"Adversaire : Passe\"]]": "Quelle enchère de contrôle faites-vous ?",
  "[\"Atout Pique fixé. Poursuivez les contrôles de façon économique. Les enchères adverses non indiquées sont des Passes.\",[\"Partenaire : 1♠\",\"Adversaire : Passe\",\"Vous : 3♠ (soutien avec quatre atouts)\",\"Adversaire : Passe\",\"Partenaire : 4♣ (contrôle Trèfle, exploration du chelem)\",\"Adversaire : Passe\"]]": "Poursuivez les contrôles de façon économique.",
  "[\"Atout Pique fixé. Quel contrôle pouvez-vous annoncer ? Les enchères adverses non indiquées sont des Passes.\",[\"Partenaire : 1♠\",\"Adversaire : Passe\",\"Vous : 3♠ (soutien avec quatre atouts)\",\"Adversaire : Passe\",\"Partenaire : 4♣ (contrôle Trèfle, exploration du chelem)\",\"Adversaire : Passe\"]]": "Quel contrôle pouvez-vous annoncer ?",
  "[\"Atout Pique fixé. Quelle annonce de contrôle économique ? Les enchères adverses non indiquées sont des Passes.\",[\"Partenaire : 1♠\",\"Adversaire : Passe\",\"Vous : 3♠ (soutien avec quatre atouts)\",\"Adversaire : Passe\",\"Partenaire : 4♣ (contrôle Trèfle, exploration du chelem)\",\"Adversaire : Passe\"]]": "Quelle annonce de contrôle économique ?",
  "[\"Atout Pique fixé. Quelle suite après le contrôle Trèfle ? Les enchères adverses non indiquées sont des Passes.\",[\"Partenaire : 1♠\",\"Adversaire : Passe\",\"Vous : 3♠ (soutien avec quatre atouts)\",\"Adversaire : Passe\",\"Partenaire : 4♣ (contrôle Trèfle, exploration du chelem)\",\"Adversaire : Passe\"]]": "Quelle suite après le contrôle Trèfle ?",
  "[\"Après votre Passe d’entrée, votre partenaire ouvre de 1♠ en troisième position. Vous annoncez 2SA, conventionnel avec quatre atouts Pique et un singleton. Le partenaire répond 3♣, relais demandant la couleur de cette courte. Selon le SEF 2024, comment décrivez-vous exactement votre singleton ?\",[\"Vous : Passe (premier tour)\",\"Adversaire : Passe\",\"Partenaire : 1♠ (3e position)\",\"Adversaire : Passe\",\"Vous : 2SA (quatre atouts Pique et singleton)\",\"Adversaire : Passe\",\"Partenaire : 3♣ (relais demandant la couleur de la courte)\",\"Adversaire : Passe\"]]": "Comment décrivez-vous exactement votre singleton ?",
  "[\"Après votre Passe d’entrée, votre partenaire ouvre de 1♥ en troisième position. Vous annoncez 2SA, conventionnel avec quatre atouts Cœur et un singleton. Le partenaire répond 3♣, relais demandant la couleur de cette courte. Selon le SEF 2024, comment décrivez-vous exactement votre singleton ?\",[\"Vous : Passe (premier tour)\",\"Adversaire : Passe\",\"Partenaire : 1♥ (3e position)\",\"Adversaire : Passe\",\"Vous : 2SA (quatre atouts Cœur et singleton)\",\"Adversaire : Passe\",\"Partenaire : 3♣ (relais demandant la couleur de la courte)\",\"Adversaire : Passe\"]]": "Comment décrivez-vous exactement votre singleton ?",
  "[\"Vous avez passé au premier tour. Votre partenaire ouvre de 1♠ en troisième position ; vous répondez 2♣ Drury fitté. Il annonce 2♦, enchère d’attente avec au moins un espoir de manche. Dans le SEF 2024, quelle est votre deuxième enchère du répondant pour décrire précisément la longueur de votre fit Pique ?\",[\"Vous : Passe (premier tour)\",\"Adversaire : Passe\",\"Partenaire : 1♠ (3e position)\",\"Adversaire : Passe\",\"Vous : 2♣ (Drury, fit Pique)\",\"Adversaire : Passe\",\"Partenaire : 2♦ (enchère d’attente, espoir de manche)\",\"Adversaire : Passe\"]]": "Quelle enchère décrit précisément la longueur de votre fit Pique ?",
  "[\"Vous avez passé au premier tour. Votre partenaire ouvre de 1♥ en troisième position ; vous répondez 2♣ Drury fitté. Il annonce 2♦, enchère d’attente avec au moins un espoir de manche. Dans le SEF 2024, quelle est votre deuxième enchère du répondant pour décrire précisément la longueur de votre fit Cœur ?\",[\"Vous : Passe (premier tour)\",\"Adversaire : Passe\",\"Partenaire : 1♥ (3e position)\",\"Adversaire : Passe\",\"Vous : 2♣ (Drury, fit Cœur)\",\"Adversaire : Passe\",\"Partenaire : 2♦ (enchère d’attente, espoir de manche)\",\"Adversaire : Passe\"]]": "Quelle enchère décrit précisément la longueur de votre fit Cœur ?",
  "[\"Les adversaires passent. Vous avez les valeurs de manche, sans ambition de chelem. Le partenaire montre exactement trois Piques ; choisissez la manche.\",[\"Partenaire : 1♣\",\"Vous : 1♠\",\"Partenaire : 2♣\",\"Vous : 2♦ (troisième couleur forcing)\",\"Partenaire : 2♠ (trois Piques)\"]]": "Valeurs de manche, sans ambition de chelem.",
  "[\"Les adversaires passent. Votre partenaire ouvre de 2♦ forcing de manche. Dans le barème des deux As, quelle réponse décrit leur relation ?\",[\"Partenaire : 2♦ (forcing de manche)\"]]": "Dans le barème des deux As, quelle réponse décrit leur relation ? Les adversaires passent.",
  "[\"Rappel : réponses conventionnelles aux As après l'ouverture forte forcing de manche.\",[\"Partenaire : 2♦ (forcing de manche)\"]]": "Réponses conventionnelles aux As.",
  "[\"Répondez selon le barème SEF des As. Les enchères adverses non indiquées sont des Passes.\",[\"Partenaire : 2♦ (forcing de manche)\"]]": "Barème SEF des As. Les enchères adverses non indiquées sont des Passes.",
  "[\"En intervention immédiate sur 2♥ faible, tous non vulnérables, quelle enchère décrit le plus précisément votre jeu ?\",[\"Adversaire : 2♥ (faible)\"]]": "Tous non vulnérables.",
  "[\"Sur 1♠ adverse, en intervention immédiate, les deux camps non vulnérables. Quelle action décrit votre main régulière ?\",[\"Adversaire : 1♠\"]]": "Les deux camps non vulnérables. Quelle action décrit votre main régulière ?",
  "[\"Sur 1♥ adverse, en intervention immédiate, tous non vulnérables. Quel est le meilleur départ avec votre unicolore ?\",[\"Adversaire : 1♥\"]]": "Tous non vulnérables. Quel est le meilleur départ avec votre unicolore ?",
  "[\"Vous êtes vulnérable, les adversaires non vulnérables. Sur 1♠ adverse, privilégiez-vous une intervention naturelle ou la prudence ?\",[\"Adversaire : 1♠\"]]": "Vous êtes vulnérable, les adversaires non vulnérables. Intervention naturelle ou prudence ?",
  "[\"Vous êtes vulnérable, les adversaires non vulnérables. Sur 1♠ adverse, quelle intervention naturelle est envisageable compte tenu de la qualité de votre couleur ?\",[\"Adversaire : 1♠\"]]": "Vous êtes vulnérable, les adversaires non vulnérables. Quelle intervention naturelle est envisageable compte tenu de la qualité de votre couleur ?",
  "[\"Intervention directe, vulnérabilité favorable, Michaëls précisés. Les enchères adverses non indiquées sont des Passes.\",[\"Adversaire : 1♣\"]]": "Vulnérabilité favorable, Michaëls précisés.",
  "[\"Intervention directe, vulnérabilité favorable, Michaëls précisés. Les enchères adverses non indiquées sont des Passes.\",[\"Adversaire : 1♦\"]]": "Vulnérabilité favorable, Michaëls précisés.",
  "[\"L'adversaire ouvre de 1♠. Votre partenaire intervient à 3♣ en Michaël précisé, puis l'adversaire de droite passe. Quelle préférence donnez-vous ?\",[\"Adversaire : 1♠\",\"Partenaire : 3♣ (Michaël précisé)\",\"Adversaire : Passe\"]]": "Quelle préférence donnez-vous ?",
  "[\"L’adversaire ouvre de 1♠. Vous êtes deuxième, non vulnérable contre vulnérables. Quelle est votre intervention selon le SEF ?\",[\"Adversaire : 1♠\"]]": "Non vulnérable contre vulnérables.",
  "[\"L’adversaire ouvre de 1♣. Vous êtes deuxième, non vulnérable contre vulnérables. Quelle est votre intervention selon le SEF ?\",[\"Adversaire : 1♣\"]]": "Non vulnérable contre vulnérables.",
  "[\"L'adversaire ouvre de 1♥. Votre partenaire intervient à 3♣ en Michaël précisé, puis l'adversaire de droite passe. Quelle préférence donnez-vous ?\",[\"Adversaire : 1♥\",\"Partenaire : 3♣ (Michaël précisé)\",\"Adversaire : Passe\"]]": "Quelle préférence donnez-vous ?",
  "[\"L'adversaire ouvre de 1♥. Vous êtes deuxième, non vulnérable contre vulnérables. Quelle est votre intervention selon les Michaël précisés ?\",[\"Adversaire : 1♥\"]]": "Non vulnérable contre vulnérables. Michaël précisés.",
  "[\"L'adversaire ouvre de 1♦. Vous jouez les Michaels précisés ; vulnérabilité favorable. Quelle est votre intervention ?\",[\"Adversaire : 1♦\"]]": "Michaels précisés ; vulnérabilité favorable.",
  "[\"Michaëls précisés, intervention directe, vulnérabilité favorable. Les enchères adverses non indiquées sont des Passes.\",[\"Adversaire : 1♥\"]]": "Michaëls précisés, vulnérabilité favorable.",
  "[\"Michaëls précisés, intervention directe, vulnérabilité favorable. Les enchères adverses non indiquées sont des Passes.\",[\"Adversaire : 1♠\"]]": "Michaëls précisés, vulnérabilité favorable.",
  "[\"Votre partenaire intervient à 2♦ Michaël précisé (les deux majeures) sur 1♣ adverse. Le troisième joueur passe. Quelle préférence économique annoncez-vous ?\",[\"Adversaire : 1♣\",\"Partenaire : 2♦ (deux majeures)\",\"Adversaire : Passe\"]]": "Quelle préférence économique annoncez-vous ?",
  "[\"Votre partenaire intervient à 2♦ Michaël précisé (les deux majeures) sur 1♦ adverse. Le troisième joueur passe. Quelle préférence économique annoncez-vous ?\",[\"Adversaire : 1♦\",\"Partenaire : 2♦ (deux majeures)\",\"Adversaire : Passe\"]]": "Quelle préférence économique annoncez-vous ?",
  "[\"Votre partenaire intervient à 2SA sur 1♠ adverse, montrant les deux mineures au moins cinquièmes. Le troisième joueur soutient à 3♠. Vous êtes vulnérable contre non vulnérables. Quelle décision choisissez-vous ?\",[\"Adversaire : 1♠\",\"Partenaire : 2SA (Michaël précisé : ♣ et ♦)\",\"Adversaire : 3♠ (soutien)\"]]": "Vous êtes vulnérable contre non vulnérables.",
  "[\"Vulnérabilité favorable, Michaels précisés. Quelle intervention ? Les enchères adverses non indiquées sont des Passes.\",[\"Adversaire : 1♣\"]]": "Vulnérabilité favorable, Michaels précisés.",
  "[\"Vulnérabilité favorable, Michaels précisés. Quelle intervention ? Les enchères adverses non indiquées sont des Passes.\",[\"Adversaire : 1♦\"]]": "Vulnérabilité favorable, Michaels précisés.",
  "[\"Vulnérabilité favorable, Michaels précisés. Quelle intervention ? Les enchères adverses non indiquées sont des Passes.\",[\"Adversaire : 1♠\"]]": "Vulnérabilité favorable, Michaels précisés.",
  "[\"Vulnérabilité favorable, Michaels précisés. Quelle intervention ? Les enchères adverses non indiquées sont des Passes.\",[\"Adversaire : 1♥\"]]": "Vulnérabilité favorable, Michaels précisés.",
  "[\"Votre partenaire ouvre de 1♣, les adversaires passent. Quelle première réponse choisissez-vous dans le référentiel QPJB sans Walsh ?\",[\"Partenaire : 1♣\"]]": "Référentiel QPJB sans Walsh. Les adversaires passent.",
  "[\"Après l'intervention Multi-Landy du partenaire à 2♠ (Piques et une mineure), l'adversaire passe. Quelle réponse choisissez-vous dans le traitement QPJB ?\",[\"Adversaire : 1SA (15–17 H)\",\"Partenaire : 2♠ (Multi-Landy : Piques et mineure)\",\"Adversaire : Passe\"]]": "Réponse selon le traitement Multi-Landy QPJB.",
  "[\"Directement derrière 1SA adverse (15–17 H), votre camp est non vulnérable contre vulnérable. En Multi-Landy, quelle est votre intervention ?\",[\"Adversaire : 1SA (15–17 H)\"]]": "Non vulnérable contre vulnérable. Multi-Landy.",
  "[\"Directement derrière 1SA adverse (15–17 H), vous jouez le Multi-Landy QPJB. Non vulnérable contre vulnérable, quelle est votre intervention ?\",[\"Adversaire : 1SA (15–17 H)\"]]": "Multi-Landy QPJB. Non vulnérable contre vulnérable.",
  "[\"Directement derrière 1SA adverse (15–17 H), vous jouez le Multi-Landy QPJB. Non vulnérable, quelle est votre intervention ?\",[\"Adversaire : 1SA (15–17 H)\"]]": "Multi-Landy QPJB. Non vulnérable.",
  "[\"Directement sur 1SA, non vulnérable, Multi-Landy QPJB. Les enchères adverses non indiquées sont des Passes.\",[\"Adversaire : 1SA (15-17 H)\"]]": "Non vulnérable, Multi-Landy QPJB.",
  "[\"Directement sur 1SA, personne vulnérable, Multi-Landy QPJB. Les enchères adverses non indiquées sont des Passes.\",[\"Adversaire : 1SA (15–17 H)\"]]": "Personne vulnérable, Multi-Landy QPJB.",
  "[\"L'adversaire ouvre de 1SA (15–17 H). Votre camp est non vulnérable et joue la variante Multi-Landy retenue dans le parcours QPJB. Quelle intervention décrit votre main ?\",[\"Adversaire : 1SA (15-17 H)\"]]": "Camp non vulnérable. Variante Multi-Landy QPJB.",
  "[\"Rappel : Multi-Landy contre 1SA adverse, situation non vulnérable.\",[\"Adversaire : 1SA (15-17 H)\"]]": "Multi-Landy, situation non vulnérable.",
  "[\"Sur l'ouverture adverse de 1SA (15–17 H), vous jouez le Multi-Landy retenu dans le parcours. Quelle intervention décrit votre main ?\",[\"Adversaire : 1SA (15-17 H)\"]]": "Multi-Landy retenu dans le parcours.",
  "[\"Votre partenaire intervient à 2♠ Multi-Landy sur 1SA adverse ; le troisième joueur passe. Quelle réponse choisissez-vous dans le traitement QPJB ?\",[\"Adversaire : 1SA (15–17 H)\",\"Partenaire : 2♠ (Multi-Landy : Piques et mineure)\",\"Adversaire : Passe\"]]": "Réponse selon le traitement Multi-Landy QPJB.",
  "[\"Votre partenaire intervient à 2♣ Landy sur 1SA adverse ; le troisième joueur passe. Quelle est votre réponse dans le Multi-Landy QPJB ?\",[\"Adversaire : 1SA (15-17 H)\",\"Partenaire : 2♣ (Landy)\",\"Adversaire : Passe\"]]": "Réponse selon le Multi-Landy QPJB.",
  "[\"Votre partenaire intervient à 2♥ Multi-Landy sur 1SA adverse ; le troisième joueur passe. Quelle réponse choisissez-vous dans le traitement QPJB ?\",[\"Adversaire : 1SA (15–17 H)\",\"Partenaire : 2♥ (Multi-Landy : cinq Cœurs et une mineure)\",\"Adversaire : Passe\"]]": "Réponse selon le traitement Multi-Landy QPJB.",
  "[\"Après trois Passe, vous êtes en quatrième position, vulnérabilité égale. Quelle décision d'ouverture ?\",[\"Adversaire : Passe\",\"Partenaire : Passe\",\"Adversaire : Passe\"]]": "Vulnérabilité égale.",
  "[\"Après 1♠–1SA non forcing en SEF, quelle redemande décrit le mieux cette main ?\",[\"Vous : 1♠\",\"Partenaire : 1SA\"]]": "1SA non forcing en SEF.",
  "[\"Le quatrième joueur contre la réponse de 1♠. Dans les accords de soutien étudiés au QPJB après intervention du quatrième joueur, quelle est votre redemande ?\",[\"Vous : 1♥\",\"Adversaire : Passe\",\"Partenaire : 1♠\",\"Adversaire : Contre\"]]": "Accords de soutien QPJB après intervention du quatrième joueur.",
  "[\"Vous êtes Sud, ouvreur. Séquence 1♣–1♠ dans le silence adverse. Quelle redemande décrit le mieux votre main (SEF 2024 sans Walsh) ?\",[\"Vous : 1♣\",\"Adversaire : Passe\",\"Partenaire : 1♠\",\"Adversaire : Passe\"]]": "SEF 2024 sans Walsh.",
  "[\"Vous ouvrez de 1♥ ; l'adversaire de gauche passe ; votre partenaire répond 1♠ ; l'adversaire de droite contre d'appel. Quelle est votre redemande dans le traitement du parcours QPJB ?\",[\"Vous : 1♥\",\"Adversaire : Passe\",\"Partenaire : 1♠\",\"Adversaire : Contre\"]]": "Contre d’appel. Traitement du parcours QPJB.",
  "[\"Vous ouvrez de 1♦ ; l'adversaire de gauche passe ; votre partenaire répond 1♥ ; l'adversaire de droite intervient à 1♠. Quelle est votre redemande dans le traitement du parcours QPJB ?\",[\"Vous : 1♦\",\"Adversaire : Passe\",\"Partenaire : 1♥\",\"Adversaire : 1♠\"]]": "Traitement du parcours QPJB.",
  "[\"Après 1♠ adverse, votre partenaire intervient naturellement à 2♥ et le n°3 passe. Quelle conclusion directe choisissez-vous parmi les quatre enchères ?\",[\"Adversaire : 1♠\",\"Partenaire : 2♥ (intervention)\",\"Adversaire : Passe\"]]": "Quelle conclusion directe choisissez-vous ?",
  "[\"Après 1♣ adverse, votre partenaire intervient à 1♥ et le n°3 passe. Quelle conclusion directe privilégiez-vous parmi ces enchères ?\",[\"Adversaire : 1♣\",\"Partenaire : 1♥ (intervention)\",\"Adversaire : Passe\"]]": "Quelle conclusion directe privilégiez-vous ?",
  "[\"Après 1♥ adverse, votre partenaire intervient à 1♠ et le n°3 passe. Quelle conclusion directe privilégiez-vous parmi ces enchères ?\",[\"Adversaire : 1♥\",\"Partenaire : 1♠ (intervention)\",\"Adversaire : Passe\"]]": "Quelle conclusion directe privilégiez-vous ?",
  "[\"L’adversaire ouvre de 1♣, votre partenaire intervient à 1♠, puis l’adversaire suivant passe. Votre camp est vulnérable, les adversaires ne le sont pas. Quelle réponse privilégiez-vous selon le SEF ?\",[\"Adversaire : 1♣\",\"Partenaire : 1♠ (intervention)\",\"Adversaire : Passe\"]]": "Votre camp est vulnérable, les adversaires ne le sont pas.",
  "[\"L’adversaire ouvre de 1♣, votre partenaire intervient à 1♥, puis l’adversaire suivant passe. Votre camp est vulnérable et les adversaires ne le sont pas. Quelle réponse privilégiez-vous selon le SEF ?\",[\"Adversaire : 1♣\",\"Partenaire : 1♥ (intervention)\",\"Adversaire : Passe\"]]": "Votre camp est vulnérable et les adversaires ne le sont pas.",
  "[\"L’adversaire ouvre de 1♥, votre partenaire intervient à 1♠ et le n°3 passe. Votre camp est vulnérable, les adversaires non vulnérables. Quelle réponse privilégiez-vous ?\",[\"Adversaire : 1♥\",\"Partenaire : 1♠ (intervention)\",\"Adversaire : Passe\"]]": "Votre camp est vulnérable, les adversaires non vulnérables.",
  "[\"L’adversaire ouvre de 1♥, votre partenaire intervient à 1♠ et le n°3 soutient à 2♥. Votre camp est non vulnérable, les adversaires vulnérables. Quelle enchère compétitive privilégiez-vous ?\",[\"Adversaire : 1♥\",\"Partenaire : 1♠ (intervention)\",\"Adversaire : 2♥\"]]": "Votre camp est non vulnérable, les adversaires vulnérables.",
  "[\"L’adversaire ouvre de 1♦, votre partenaire intervient à 1♠ et le n°3 passe. Votre camp est vulnérable, les adversaires non vulnérables. Quelle réponse privilégiez-vous ?\",[\"Adversaire : 1♦\",\"Partenaire : 1♠ (intervention)\",\"Adversaire : Passe\"]]": "Votre camp est vulnérable, les adversaires non vulnérables.",
  "[\"L’adversaire ouvre de 1♦, votre partenaire intervient à 1♠ et le n°3 soutient à 2♦. Votre camp est non vulnérable, les adversaires vulnérables. Quelle enchère compétitive choisissez-vous ?\",[\"Adversaire : 1♦\",\"Partenaire : 1♠ (intervention)\",\"Adversaire : 2♦ (soutien)\"]]": "Votre camp est non vulnérable, les adversaires vulnérables.",
  "[\"Après 2♥ faible et deux Passe, vous êtes en réveil, les deux camps non vulnérables. Votre distribution est séduisante, mais quelle action privilégier ?\",[\"Adversaire : 2♥ (faible)\",\"Partenaire : Passe\",\"Adversaire : Passe\"]]": "Les deux camps non vulnérables. Votre distribution est séduisante : quelle action privilégier ?",
  "[\"Après 2♥ faible et deux Passe, vous êtes en réveil. Les deux camps sont non vulnérables. Quelle action exploite le mieux votre distribution ?\",[\"Adversaire : 2♥ (faible)\",\"Partenaire : Passe\",\"Adversaire : Passe\"]]": "Les deux camps sont non vulnérables.",
  "[\"L’adversaire de gauche ouvre de 1♠, puis votre partenaire et le n°3 passent. Votre camp est non vulnérable, les adversaires vulnérables. Quelle enchère de réveil privilégiez-vous ?\",[\"Adversaire : 1♠\",\"Partenaire : Passe\",\"Adversaire : Passe\"]]": "Votre camp est non vulnérable, les adversaires vulnérables.",
  "[\"L'adversaire de gauche ouvre de 1♣, Nord et Est passent. Vous êtes en réveil, les deux camps non vulnérables. Quelle enchère décrit votre jeu ?\",[\"Adversaire : 1♣\",\"Partenaire : Passe\",\"Adversaire : Passe\"]]": "Les deux camps non vulnérables.",
  "[\"L’adversaire de gauche ouvre de 1♥, puis votre partenaire et le n°3 passent. Vous êtes non vulnérables contre vulnérables. Quelle enchère de réveil privilégiez-vous ?\",[\"Adversaire : 1♥\",\"Partenaire : Passe\",\"Adversaire : Passe\"]]": "Vous êtes non vulnérables contre vulnérables.",
  "[\"L’adversaire de gauche ouvre de 1♦, puis votre partenaire et le n°3 passent. Votre camp est non vulnérable, les adversaires vulnérables. Quelle enchère de réveil privilégiez-vous ?\",[\"Adversaire : 1♦\",\"Partenaire : Passe\",\"Adversaire : Passe\"]]": "Votre camp est non vulnérable, les adversaires vulnérables.",
  "[\"L’adversaire de gauche ouvre de 1♦, puis votre partenaire et le n°3 passent. Vous êtes non vulnérables contre vulnérables. Quelle enchère de réveil privilégiez-vous ?\",[\"Adversaire : 1♦\",\"Partenaire : Passe\",\"Adversaire : Passe\"]]": "Vous êtes non vulnérables contre vulnérables.",
  "[\"Ouest ouvre de 1♠, Nord passe et Est soutient à 2♠. Vous êtes Sud, quatrième joueur, tous non vulnérables. Quelle est votre intervention selon le SEF 2024 ?\",[\"Adversaire : 1♠\",\"Partenaire : Passe\",\"Adversaire : 2♠\"]]": "Tous non vulnérables.",
  "[\"Ouest ouvre de 1♠, Nord passe, Est soutient à 2♠. Vous êtes Sud, les deux camps non vulnérables. Quelle est votre intervention selon le SEF 2024 ?\",[\"Adversaire : 1♠ (ouverture)\",\"Partenaire : Passe\",\"Adversaire : 2♠ (soutien simple naturel)\"]]": "Les deux camps non vulnérables.",
  "[\"Ouest ouvre de 2♠ faible, Nord et Est passent. Tous non vulnérables. Parmi les quatre enchères actives, laquelle décrit le mieux votre main en réveil ?\",[\"Adversaire : 2♠ (ouverture faible, à gauche)\",\"Partenaire : Passe\",\"Adversaire : Passe (à droite)\"]]": "Tous non vulnérables. Parmi les quatre enchères actives, laquelle décrit le mieux votre main ?",
  "[\"Ouest ouvre de 2♠ faible, Nord et Est passent. Tous non vulnérables. Quelle est votre enchère de réveil ?\",[\"Adversaire : 2♠ (ouverture faible, à gauche)\",\"Partenaire : Passe\",\"Adversaire : Passe (à droite)\"]]": "Tous non vulnérables.",
  "[\"Réveil SEF 2024 sur 1♣ ; non vulnérable. Les enchères adverses non indiquées sont des Passes.\",[\"Adversaire : 1♣\",\"Partenaire : Passe\",\"Adversaire : Passe\"]]": "Non vulnérable.",
  "[\"Réveil SEF 2024 sur 1♥ ; non vulnérable. Les enchères adverses non indiquées sont des Passes.\",[\"Adversaire : 1♥ (ouverture à gauche)\",\"Partenaire : Passe\",\"Adversaire : Passe (à droite)\"]]": "Non vulnérable.",
  "[\"Sur 2♠ faible suivi de deux Passe, votre camp est non vulnérable. Quelle est votre enchère de réveil ?\",[\"Adversaire : 2♠ (faible)\",\"Partenaire : Passe\",\"Adversaire : Passe\"]]": "Votre camp est non vulnérable.",
  "[\"Sur 2♠ faible suivi de deux Passe, votre camp non vulnérable, que choisissez-vous avec ce jeu régulier ?\",[\"Adversaire : 2♠ (faible)\",\"Partenaire : Passe\",\"Adversaire : Passe\"]]": "Votre camp non vulnérable, jeu régulier.",
  "[\"Vous êtes en réveil sur 2♠ faible, à vulnérabilité favorable. Quelle décision est la plus raisonnable avec votre longue dans la couleur adverse ?\",[\"Adversaire : 2♠ (faible)\",\"Partenaire : Passe\",\"Adversaire : Passe\"]]": "Vulnérabilité favorable. Longue dans la couleur adverse.",
  "[\"Vous êtes en réveil sur 2♥ faible, à vulnérabilité favorable. Quelle décision prenez-vous avec cette main ?\",[\"Adversaire : 2♥ (faible)\",\"Partenaire : Passe\",\"Adversaire : Passe\"]]": "Vulnérabilité favorable.",
  "[\"Les adversaires passent. Dans le Roudi à trois réponses utilisé au QPJB, quelle enchère choisissez-vous ?\",[\"Partenaire : 1♣\",\"Adversaire : Passe\",\"Vous : 1♥\",\"Adversaire : Passe\",\"Partenaire : 1SA (12–14 H)\",\"Adversaire : Passe\"]]": "Roudi à trois réponses utilisé au QPJB.",
  "[\"Les adversaires passent. Dans le Roudi à trois réponses utilisé au QPJB, quelle enchère choisissez-vous ?\",[\"Partenaire : 1♣\",\"Adversaire : Passe\",\"Vous : 1♠\",\"Adversaire : Passe\",\"Partenaire : 1SA (12–14 H)\",\"Adversaire : Passe\"]]": "Roudi à trois réponses utilisé au QPJB.",
  "[\"Les adversaires passent. Dans le Roudi à trois réponses utilisé au QPJB, quelle enchère choisissez-vous ?\",[\"Partenaire : 1♦\",\"Adversaire : Passe\",\"Vous : 1♥\",\"Adversaire : Passe\",\"Partenaire : 1SA (12–14 H)\",\"Adversaire : Passe\"]]": "Roudi à trois réponses utilisé au QPJB.",
  "[\"Les adversaires passent. Dans le Roudi à trois réponses utilisé au QPJB, quelle enchère choisissez-vous ?\",[\"Partenaire : 1♦\",\"Adversaire : Passe\",\"Vous : 1♠\",\"Adversaire : Passe\",\"Partenaire : 1SA (12–14 H)\",\"Adversaire : Passe\"]]": "Roudi à trois réponses utilisé au QPJB.",
  "[\"Les adversaires passent. Dans le Roudi à trois réponses utilisé au QPJB, quelle enchère choisissez-vous ?\",[\"Vous : 1♣\",\"Adversaire : Passe\",\"Partenaire : 1♥\",\"Adversaire : Passe\",\"Vous : 1SA (12–14 H)\",\"Adversaire : Passe\",\"Partenaire : 2♣ (Roudi trois réponses)\",\"Adversaire : Passe\"]]": "Roudi à trois réponses utilisé au QPJB.",
  "[\"Les adversaires passent. Dans le Roudi à trois réponses utilisé au QPJB, quelle enchère choisissez-vous ?\",[\"Vous : 1♦\",\"Adversaire : Passe\",\"Partenaire : 1♠\",\"Adversaire : Passe\",\"Vous : 1SA (12–14 H)\",\"Adversaire : Passe\",\"Partenaire : 2♣ (Roudi trois réponses)\",\"Adversaire : Passe\"]]": "Roudi à trois réponses utilisé au QPJB.",
  "[\"Les adversaires passent. Dans le Roudi à trois réponses utilisé au QPJB, quelle enchère choisissez-vous ?\",[\"Partenaire : 1♣\",\"Adversaire : Passe\",\"Vous : 1♥\",\"Adversaire : Passe\",\"Partenaire : 1SA (12–14 H)\",\"Adversaire : Passe\",\"Vous : 2♣ (Roudi trois réponses)\",\"Adversaire : Passe\",\"Partenaire : 2♦ (sans soutien troisième)\",\"Adversaire : Passe\"]]": "Roudi à trois réponses utilisé au QPJB.",
  "[\"Les adversaires passent. Dans le Roudi à trois réponses utilisé au QPJB, quelle enchère choisissez-vous ?\",[\"Partenaire : 1♣\",\"Adversaire : Passe\",\"Vous : 1♠\",\"Adversaire : Passe\",\"Partenaire : 1SA (12–14 H)\",\"Adversaire : Passe\",\"Vous : 2♣ (Roudi trois réponses)\",\"Adversaire : Passe\",\"Partenaire : 2♦ (sans soutien troisième)\",\"Adversaire : Passe\"]]": "Roudi à trois réponses utilisé au QPJB.",
  "[\"Les adversaires passent. Dans le Roudi à trois réponses utilisé au QPJB, quelle enchère choisissez-vous ?\",[\"Partenaire : 1♣\",\"Adversaire : Passe\",\"Vous : 1♠\",\"Adversaire : Passe\",\"Partenaire : 1SA (12–14 H)\",\"Adversaire : Passe\",\"Vous : 2♣ (Roudi trois réponses)\",\"Adversaire : Passe\",\"Partenaire : 2♠ (soutien troisième, maximum)\",\"Adversaire : Passe\"]]": "Roudi à trois réponses utilisé au QPJB.",
  "[\"Les adversaires passent. Dans le Roudi à trois réponses utilisé au QPJB, quelle enchère choisissez-vous ?\",[\"Partenaire : 1♣\",\"Adversaire : Passe\",\"Vous : 1♠\",\"Adversaire : Passe\",\"Partenaire : 1SA (12–14 H)\",\"Adversaire : Passe\",\"Vous : 2♣ (Roudi trois réponses)\",\"Adversaire : Passe\",\"Partenaire : 2♥ (soutien troisième, minimum)\",\"Adversaire : Passe\"]]": "Roudi à trois réponses utilisé au QPJB.",
  "[\"Rappel : Rubensohl après une intervention naturelle sur l’ouverture de 1SA.\",[\"Partenaire : 1SA\",\"Adversaire : 2♥ (naturel)\"]]": "Rubensohl.",
  "[\"Rappel : Rubensohl après une intervention naturelle sur l’ouverture de 1SA.\",[\"Partenaire : 1SA\",\"Adversaire : 2♦ (naturel)\"]]": "Rubensohl.",
  "[\"Rubensohl : 3♣ Texas impossible sur 2♦. Les enchères adverses non indiquées sont des Passes.\",[\"Vous : 1SA (15-17 H)\",\"Adversaire : 2♦ (naturel)\",\"Partenaire : 3♣ (Texas impossible : Stayman forcing de manche)\",\"Adversaire : Passe\"]]": "Rubensohl.",
  "[\"Rubensohl : 3♦ Texas impossible forcing de manche. Les enchères adverses non indiquées sont des Passes.\",[\"Vous : 1SA (15-17 H)\",\"Adversaire : 2♥ (naturel)\",\"Partenaire : 3♦ (Texas impossible : Stayman forcing de manche)\",\"Adversaire : Passe\"]]": "Rubensohl.",
  "[\"Rubensohl : 3♦ Texas impossible sur 2♥. Les enchères adverses non indiquées sont des Passes.\",[\"Vous : 1SA (15-17 H)\",\"Adversaire : 2♥ (naturel)\",\"Partenaire : 3♦ (Texas impossible : Stayman forcing de manche)\",\"Adversaire : Passe\"]]": "Rubensohl.",
  "[\"Rubensohl : quelle conclusion après rectification du Texas Trèfle ? Les enchères adverses non indiquées sont des Passes.\",[\"Partenaire : 1SA (15–17 H)\",\"Adversaire : 2♥ (naturel)\",\"Vous : 2SA (Texas Trèfle)\",\"Partenaire : 3♣ (rectification)\"]]": "Rubensohl : quelle conclusion ?",
  "[\"Rubensohl après 2♠ naturel et rectification du Texas Carreau. Les enchères adverses non indiquées sont des Passes.\",[\"Partenaire : 1SA (15–17 H)\",\"Adversaire : 2♠ (naturel)\",\"Vous : 3♣ (Texas Carreau)\",\"Adversaire : Passe\",\"Partenaire : 3♦ (rectification)\",\"Adversaire : Passe\"]]": "Rubensohl.",
  "[\"Rubensohl après 2♠ naturel. Les enchères adverses non indiquées sont des Passes.\",[\"Partenaire : 1SA (15–17 H)\",\"Adversaire : 2♠ (naturel)\"]]": "Rubensohl.",
  "[\"Rubensohl après 2♥ naturel. Les enchères adverses non indiquées sont des Passes.\",[\"Partenaire : 1SA (15–17 H)\",\"Adversaire : 2♥ (naturel)\"]]": "Rubensohl.",
  "[\"Rubensohl après 2♦ naturel. Les enchères adverses non indiquées sont des Passes.\",[\"Partenaire : 1SA (15–17 H)\",\"Adversaire : 2♦ (naturel)\"]]": "Rubensohl.",
  "[\"Rubensohl QPJB ; 2♣ adverse montre les deux majeures. Les enchères adverses non indiquées sont des Passes.\",[\"Partenaire : 1SA (15–17 H)\",\"Adversaire : 2♣ (Landy : les deux majeures)\"]]": "Rubensohl QPJB.",
  "[\"Rubensohl QPJB sur 2♠ naturel. Les enchères adverses non indiquées sont des Passes.\",[\"Partenaire : 1SA (15–17 H)\",\"Adversaire : 2♠ (naturel)\"]]": "Rubensohl QPJB.",
  "[\"Votre partenaire ouvre de 1SA (15–17 H), l'adversaire intervient à 2♠ naturel. Quelle est votre réponse dans le Rubensohl QPJB ?\",[\"Partenaire : 1SA (15–17 H)\",\"Adversaire : 2♠ (naturel)\"]]": "Rubensohl QPJB.",
  "[\"Votre partenaire ouvre de 1SA (15–17 H), l'adversaire intervient à 2♣ Landy. Quelle est votre réponse dans le Rubensohl QPJB ?\",[\"Partenaire : 1SA (15–17 H)\",\"Adversaire : 2♣ (Landy : les deux majeures)\"]]": "Rubensohl QPJB.",
  "[\"Votre partenaire ouvre de 1SA (15–17 H), l'adversaire intervient à 2♦ naturel. Dans le Rubensohl QPJB, quelle est votre réponse ?\",[\"Partenaire : 1SA (15–17 H)\",\"Adversaire : 2♦ (naturel)\"]]": "Rubensohl QPJB.",
  "[\"Votre partenaire ouvre de 1SA (15–17 H). L'adversaire de droite contre artificiellement (bicolore mineure–majeure). Personne n'est vulnérable. Quelle est votre réponse dans le traitement SEF 2024 retenu ?\",[\"Partenaire : 1SA (15–17 H)\",\"Adversaire : Contre (bicolore mineure–majeure)\"]]": "Personne n'est vulnérable. Traitement SEF 2024 retenu.",
  "[\"Votre partenaire ouvre de 1SA (15–17 H). L'adversaire de droite intervient par 2♣ Landy (les deux majeures). Personne n'est vulnérable. Quelle est votre réponse dans le traitement SEF 2024 retenu ?\",[\"Partenaire : 1SA (15–17 H)\",\"Adversaire : 2♣ (Landy, les deux majeures)\"]]": "Personne n'est vulnérable. Traitement SEF 2024 retenu.",
  "[\"Votre partenaire ouvre de 1SA (15–17 H). L'adversaire intervient par 2♣ Landy (les deux majeures). Personne n'est vulnérable. Quelle est votre réponse dans le traitement étudié ?\",[\"Partenaire : 1SA (15–17 H)\",\"Adversaire : 2♣ (Landy, les deux majeures)\"]]": "Personne n'est vulnérable. Traitement étudié.",
  "[\"Nord ouvre de 2SA (20–21 H). Vous êtes Sud et avez demandé 3♣ Stayman. Nord répond 3♠ dans le système de réponses SEF 2024. Vous détenez la main affichée. Quelle est votre enchère suivante ?\",[\"Partenaire : 2SA\",\"Vous : 3♣\",\"Partenaire : 3♠\"]]": "Stayman SEF 2024.",
  "[\"Votre partenaire ouvre de 2SA. Après votre Texas à 3♥, il répond 3SA. Quelle suite choisissez-vous, en conservant si possible l'ouvreur comme déclarant ?\",[\"Partenaire : 2SA (ouverture 20–21 H)\",\"Adversaire : Passe\",\"Vous : 3♥ (Texas pour les Piques)\",\"Adversaire : Passe\",\"Partenaire : 3SA (n'a pas trois Piques)\",\"Adversaire : Passe\"]]": "Conservez si possible l'ouvreur comme déclarant.",
  "[\"Votre partenaire répond 4♦ sur 2SA, convention de choix de manche avec les deux majeures cinquièmes. Quelle manche choisissez-vous ?\",[\"Vous : 2SA (20–21 H)\",\"Adversaire : Passe\",\"Partenaire : 4♦ (5–5 majeur, choix de manche)\",\"Adversaire : Passe\"]]": "Quelle manche choisissez-vous ?",
  "[\"Votre partenaire a ouvert 1SA (15–17 H), vous avez demandé 2♣ Stayman et il a répondu 2♠. Quelle est votre deuxième enchère dans le SEF à quatre réponses ?\",[\"Partenaire : 1SA\",\"Vous : 2♣\",\"Partenaire : 2♠\"]]": "Stayman SEF à quatre réponses.",
  "[\"Votre partenaire a ouvert 1SA (15–17 H), vous avez demandé 2♣ Stayman et il a répondu 2♥. Quelle est votre deuxième enchère dans le SEF à quatre réponses ?\",[\"Partenaire : 1SA\",\"Vous : 2♣\",\"Partenaire : 2♥\"]]": "Stayman SEF à quatre réponses.",
  "[\"Vous avez ouvert de 1SA (15–17 H). Votre partenaire a fait 2♣ Stayman. Quelle est votre réponse selon le Stayman SEF à quatre réponses ?\",[\"Vous : 1SA\",\"Partenaire : 2♣\"]]": "Stayman SEF à quatre réponses."
});
function reviewedDisplay(q){const key=JSON.stringify([q.context,q.auction]);return Object.hasOwn(reviewedContexts,key)?reviewedContexts[key]:undefined;}
function contextDecision(q){
 if(reviewedDisplay(q)==='')return 'masquer-sequence-redondante';
 const c=norm(q.context),a=Array.isArray(q.auction)?q.auction.map(norm):[];
 if(!c)return 'vide';
 if(ids.includes(q.id))return 'masquer-s1-v5';
 if(q.theme==='ouv'&&!a.length&&/^(?:passe|1[♣♦♥♠]|1sa|2sa)$/.test(norm(q.answer))){
 if(opening.test(c)||generic.test(c))return 'masquer-ouverture';
 if(c==="vous donnez en première position, tous non vulnérables. quelle est votre ouverture ?"&&/^[12]sa$/.test(norm(q.answer)))return 'masquer-ouverture-sa';}
 if(!a.length&&['barrage','fortes'].includes(q.theme)&&opening.test(c))return 'masquer-ouverture';
 if(!a.length&&['ouv','barrage','fortes'].includes(q.theme)&&/^(?:vous êtes en première position\. (?:avec cette main, )?quelle ouverture convient(?: avec cette main)? selon le sef(?: 2024)?\s*\?|vous êtes donneur\. quelle ouverture \? les enchères adverses non indiquées sont des passes\.)$/.test(c))return 'masquer-ouverture';

 if(a.length&&generic.test(c))return 'masquer-question';
 if(redundantAuction(q,c,a))return 'masquer-sequence-redondante';
 if(a.length&&natural.has(q.theme)&&a.some(s=>/^(?:adversaire|est|ouest)[^:]*:\s*passe$/.test(s))&&a.filter(s=>/^(?:adversaire|est|ouest)[^:]*:/.test(s)).every(s=>/:\s*passe$/.test(s))&&/^les adversaires passent(?: à chaque tour| sauf indication contraire)?\. /.test(c)&&generic.test(c.replace(/^les adversaires passent(?: à chaque tour| sauf indication contraire)?\. /,'')))return 'masquer-passes-explicites';
 return 'conserver';
}

const genericQuestionSentence=/^(?:quelle (?:est (?:votre|ton) (?:enchère|réponse|décision|redemande|ouverture|prochaine enchère|première réponse|deuxième enchère|troisième enchère|suite)|(?:enchère|réponse|ouverture|redemande) (?:choisissez-vous|convient le mieux|décrit le mieux (?:votre|la) main|décrit votre main))(?: avec (?:cette|la) main(?: affichée)?| selon le sef(?: 2024| du catalogue)?| selon le traitement qpjb| dans le traitement sef du catalogue)?|que (?:choisissez-vous|répondez-vous|fais-tu|dis-tu))\s*\?$/i;
function sentenceParts(t){return t.split(/(?<=[.!?])\s+(?=[\p{Lu}(])/u);}
function displayContext(q){
 if(contextDecision(q)!=='conserver')return '';
 const reviewed=reviewedDisplay(q);if(reviewed!==undefined)return reviewed;
 const original=String(q.context||'').trim();
 const a=Array.isArray(q.auction)?q.auction.map(norm):[],p=calls(a);
 let parts=sentenceParts(original).map(x=>x.trim()).filter(Boolean);
 // Only a stand-alone question with no constraint is redundant with
 // "Quelle enchère convient le mieux ?" in the quiz. Keep questions
 // which specify an objective, a convention, or an unusual criterion.
 let shown=parts.filter(x=>!genericQuestionSentence.test(norm(x))&&!/^quelle (?:réponse|enchère|ouverture|redemande)\s*\?$/.test(norm(x))&&
   !/^(?:les enchères affichées précèdent votre tour|sud est à la parole)\.$/.test(norm(x)));
 if(!shown.length)return original; // unknown/ambiguous one-line situations: fail safe
 // Strip repeated position / opening information only if independently
 // visible in the actual auction. Vulnerability, prior-pass information,
 // convention and strategic intent survive.
 if(p.length===1&&p[0]&&/^(?:adversaire|est|ouest)/.test(p[0].role)&&/^1[♣♦♥♠]$/.test(p[0].bid)){
   shown=shown.map(x=>{
    const z=norm(x);
    const m=z.match(new RegExp("^(?:votre |l')?adversaire de droite (?:vient d'ouvrir|ouvre(?: de ("+bidPattern+"))?)\\.$"));
    if(m&&(!m[1]||m[1]===p[0].bid))return '';
    if(/^vous êtes en (?:intervention immédiate|intervention directe|deuxième position)\.$/.test(z))return '';
    return x.replace(/^Vous êtes en (?:intervention immédiate|intervention directe|deuxième position),\s*/i,'').replace(/^L’adversaire de droite ouvre ; vous êtes en intervention immédiate\.$/i,'');
   }).filter(Boolean);
 }
 if(p.length===3&&p.every(Boolean)&&/^(?:adversaire|ouest)/.test(p[0].role)&&p[1].role==='partenaire'&&p[1].bid==='passe'&&/^(?:adversaire|est)/.test(p[2].role)&&p[2].bid==='passe'){
   shown=shown.map(x=>{
    const z=norm(x);
    if(/^vous êtes en (?:quatrième position, en réveil après l'ouverture adverse et deux passe|position de réveil|réveil)\.$/.test(z))return '';
    return x;
   }).filter(Boolean);
 }

 // For mixed contexts retain the non-redundant agreement verbatim, but
 // suppress the opening/rebid clause when its bids and roles are visible.
 if(p.length&&p.every(Boolean)){
  const own=(x,r,b)=>x?.role===r&&(b===undefined||x.bid===b);
  const opp=x=>/^(?:adversaire|est|ouest)/.test(x.role);
  const active=p.filter(x=>x.bid!=='passe');
  const silent=!active.some(opp);
  if(silent&&active.length===1&&own(active[0],'partenaire')){
   shown=shown.map(x=>{
    const z=norm(x);
    let m=z.match(new RegExp("^(?:votre|le) partenaire ouvre de ("+bidPattern+") ; (vous n'avez pas passé et les adversaires passent)\\.$"));
    if(m&&active[0].bid===m[1])return x.slice(x.indexOf(';')+1).trim();
    m=z.match(new RegExp("^(?:votre|le) partenaire ouvre de ("+bidPattern+")\\.$"));
    if(m&&active[0].bid===m[1]&&shown.length>1)return '';
    return x;
   }).filter(Boolean);
  }
  if(silent&&active.length===2&&own(active[0],'vous')&&own(active[1],'partenaire')){
   shown=shown.filter(x=>{
    const z=norm(x);
    const m=z.match(new RegExp("^vous avez ouvert de ("+bidPattern+") et votre partenaire a répondu ("+bidPattern+")\\.$"));
    return !(shown.length>1&&m&&active[0].bid===m[1]&&active[1].bid===m[2]);
   });
  }
  if(p.length===3&&opp(p[0])&&own(p[1],'partenaire','contre')&&/d'appel/.test(p[1].raw)&&opp(p[2])&&p[2].bid==='passe'){
   shown=shown.filter(x=>!(shown.length>1&&/^vous répondez au contre d'appel du partenaire ; le troisième joueur a passé\.$/.test(norm(x))));
  }
 }
 if(!shown.length)return original;
 const joined=shown.join(' ');
 return joined.charAt(0).toUpperCase()+joined.slice(1);
}

return Object.freeze({ids,explanations,variants,prepare,contextDecision,displayContext,isVariant:id=>variants.some(v=>v.id===id)});
});