// Données de référence et chargement différé par espace.
const D={"categories":[{"id":"ouverture","name":"Choisir son ouverture","description":"Décider de l’ouverture initiale ou de Passe, hors dossier des barrages.","count":26,"group":"1 · Ouvertures et premières réponses"},{"id":"1m","name":"Répondre immédiatement à 1♣ / 1♦","description":"Première enchère du répondant après une ouverture mineure, sans intervention adverse.","count":72,"group":"1 · Ouvertures et premières réponses"},{"id":"rep1M","name":"Répondre immédiatement à 1♥ / 1♠","description":"Première enchère du répondant après une ouverture majeure.","count":23,"group":"1 · Ouvertures et premières réponses"},{"id":"1sa","name":"Répondre à une ouverture de 1SA","description":"Première enchère du répondant : Stayman, Texas, invitations, conclusions ou Passe.","count":31,"group":"1 · Ouvertures et premières réponses"},{"id":"suite-1sa","name":"Poursuivre après une ouverture de 1SA","description":"Deuxième enchère ou suite de la séquence après Stayman, Texas ou proposition à Sans-Atout.","count":35,"group":"1 · Ouvertures et premières réponses"},{"id":"2sa","name":"Répondre et poursuivre après 2SA","description":"Première réponse et développements après une ouverture naturelle de 2SA.","count":14,"group":"1 · Ouvertures et premières réponses"},{"id":"bicolore","name":"Mains bicolores · notion transversale","description":"Différentes façons de décrire un bicolore selon le stade de la séquence.","count":6,"group":"2 · Construction des séquences"},{"id":"redemande","name":"Deuxième enchère de l’ouvreur","description":"Redemande de l’ouvreur immédiatement après la première réponse du partenaire.","count":87,"group":"2 · Construction des séquences"},{"id":"suite-repondant","name":"Deuxième enchère du répondant","description":"Décision du répondant après la redemande de l’ouvreur, y compris les fins de séquence.","count":87,"group":"2 · Construction des séquences"},{"id":"suite-ouvreur","name":"Troisième enchère de l’ouvreur","description":"Décision de l’ouvreur après la deuxième enchère du répondant.","count":16,"group":"2 · Construction des séquences"},{"id":"forcing","name":"Forcing ou non forcing · notion transversale","description":"Évaluer la force contraignante d’une enchère, à différents stades de la séquence.","count":15,"group":"2 · Construction des séquences"},{"id":"intervention","name":"Intervenir immédiatement sur une ouverture adverse","description":"Choisir une couleur, 1SA, un contre d’appel, un barrage ou Passe face à l’ouverture adverse.","count":98,"group":"3 · Enchères compétitives"},{"id":"apres-ouverture-intervention","name":"Répondre après intervention adverse","description":"Le partenaire a ouvert et un adversaire intervient : que répondre ?","count":33,"group":"3 · Enchères compétitives"},{"id":"apres-intervention","name":"Répondre à une intervention du partenaire","description":"Première décision du partenaire de l’intervenant, y compris avec une intervention adverse supplémentaire.","count":28,"group":"3 · Enchères compétitives"},{"id":"reponse-contre","name":"Répondre à un contre d’appel","description":"Première réponse au contre d’appel du partenaire et exercices de choix de main.","count":22,"group":"3 · Enchères compétitives"},{"id":"suite-intervenant","name":"Redemande de l’intervenant","description":"L’intervenant doit reparler après une réponse ou proposition de son partenaire.","count":5,"group":"3 · Enchères compétitives"},{"id":"suite-contre","name":"Développements après un contre d’appel","description":"Suite de la séquence après que le contre d’appel a reçu une réponse.","count":8,"group":"3 · Enchères compétitives"},{"id":"reveil","name":"Réveiller les enchères","description":"Décider d’agir en position de réveil après deux Passe.","count":6,"group":"3 · Enchères compétitives"},{"id":"barrage","name":"Ouvrir ou non en barrage","description":"Choisir une ouverture de barrage ou une autre action selon la main et la position.","count":12,"group":"4 · Barrages"},{"id":"rep-barrage","name":"Répondre à une ouverture de barrage","description":"Décider quoi faire lorsque le partenaire a ouvert au palier de barrage.","count":14,"group":"4 · Barrages"}],"bidding":[],"play":[],"workshops":[],"counts":{"bidding":730,"play":235}};
const trainingDataLoads=Object.create(null);
function ensureBiddingPresentation(){
 if(typeof QPJB_BIDDING_PRESENTATION!=='undefined')return Promise.resolve(QPJB_BIDDING_PRESENTATION);
 return new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  script.src='./training-bidding-presentation.js?v=20261222-bidding';
  script.async=true;
  script.onload=()=>typeof QPJB_BIDDING_PRESENTATION!=='undefined'?resolve(QPJB_BIDDING_PRESENTATION):reject(new Error('Présentation des enchères indisponible'));
  script.onerror=()=>reject(new Error('Impossible de charger la présentation des enchères'));
  document.head.appendChild(script);
 });
}
function trainingDataReady(mode){
 const key=mode==='play'?'play':'bidding';
 return D[key].length===D.counts[key];
}
function ensureTrainingData(mode){
 const key=mode==='play'?'play':'bidding';
 if(trainingDataReady(key))return Promise.resolve();
 if(trainingDataLoads[key])return trainingDataLoads[key];
 trainingDataLoads[key]=new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  script.src='./training-data-'+key+'.js?v=20261219-integrated';
  script.async=true;
  script.onload=()=>{
   ensureTrainingOriginals().then(async()=>{
    const items=integrateTrainingOriginals(key,D[key],QPJB_ORIGINALS);
    if(key==='bidding'){
     const projection=await ensureBiddingPresentation();
     if(items.some(x=>!Object.hasOwn(projection,x.id)))throw Error('Présentation incomplète des enchères');
     for(const x of items){
      const p=projection[x.id];
      if(p.choices&&(!Array.isArray(p.choices)||p.choices.length!==x.choices?.length||new Set(p.choices).size!==p.choices.length||!p.acceptedBids?.some(b=>p.choices.includes(b))))throw Error('Propositions de remplacement incohérentes : '+x.id);
     }
     D[key]=items.map(x=>({...x,presentation:projection[x.id]}));
    }else D[key]=items;
    if(trainingDataReady(key))resolve();
    else reject(new Error('Données '+key+' indisponibles'));
   }).catch(reject);
  };
  script.onerror=()=>reject(new Error('Impossible de charger les données '+key));
  document.head.appendChild(script);
 }).catch(error=>{delete trainingDataLoads[key];throw error});
 return trainingDataLoads[key];
}
