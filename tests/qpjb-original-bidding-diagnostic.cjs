// Frozen independent expectations from the full B&M/BH source audit (730 IDs).
// Audit 31 Dec 2026: four play solutions independently corrected (BH072
// finesse direction; BH083 lead ambiguity; BH090 entries and ruffs; BH105
// retain dummy trump). These explicit fixtures remain independent of live data.
// Expectation fixture for the 92 original bidding exercises; never read the
// live presentation map or grading function as the oracle for these checks.
const reviewedBidding=
{
  "SRC-BH-001-S01-01": {
    "prompt": "Quelle séquence d’enchères proposez-vous ?",
    "acceptedSequences": [
      [
        "1SA",
        "2SA",
        "3SA"
      ]
    ],
    "analysis": "Sud ouvre de 1SA avec 17 H réguliers. Nord propose la manche à 2SA avec 9 H, et Sud, maximum, accepte à 3SA."
  },
  "SRC-BH-004-1-S01-01": {
    "prompt": "Quelle est la première enchère manquante ?",
    "acceptedBids": [
      "2♠"
    ],
    "analysis": "Sud possède six Piques et intervient à 2♠ sur l’ouverture de 1♥ d’Est."
  },
  "SRC-BH-004-1-S01-02": {
    "prompt": "Quelle est la deuxième enchère manquante ?",
    "acceptedBids": [
      "4♠"
    ],
    "analysis": "Nord possède quatre Piques, trois As et un singleton Carreau. Face à l’intervention de Sud à 2♠, le soutien à 4♠ exploite le fit de dix cartes."
  },
  "SRC-BH-004-2-S01-01": {
    "prompt": "Quelle séquence d’enchères proposez-vous ?",
    "acceptedSequences": [
      [
        "1SA",
        "2♣",
        "2♠",
        "3SA"
      ]
    ],
    "analysis": "Sud ouvre de 1SA. Avec quatre Cœurs, Nord utilise le Stayman à 2♣. Sud répond 2♠, montrant quatre Piques seulement. Aucun fit majeur : Nord conclut à 3SA."
  },
  "SRC-BH-005-S01-01": {
    "prompt": "Quelle séquence d’enchères proposez-vous ?",
    "acceptedSequences": [
      [
        "1♥",
        "1♠",
        "2♥",
        "3♥",
        "4♥"
      ]
    ],
    "analysis": "Sud ouvre de 1♥, Nord répond 1♠ et Sud répète ses six Cœurs à 2♥. Avec trois gros honneurs et deux Cœurs, Nord propose la manche à 3♥. Sud revalorise sa main et accepte à 4♥."
  },
  "SRC-BH-016-S01-03": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "4♥",
      "2♦"
    ],
    "ambiguous": true
  },
  "SRC-BH-019-S01-02": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "2♥"
    ]
  },
  "SRC-BH-025-S01-04": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "6SA"
    ],
    "analysis": "Vos 13 H et votre cinquième Carreau donnent 14 HL. Face à 2SA (20–21 H), le camp possède 34–35 HL : concluez au petit chelem à 6SA."
  },
  "SRC-BH-025-S01-06": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "5SA"
    ]
  },
  "SRC-BH-029-S01-04": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "4♦",
      "3♥"
    ],
    "analysis": "Avec cinq Piques et cinq Cœurs face à une ouverture régulière de 2SA, un fit majeur est assuré. 4♦ conventionnel décrit les deux majeures cinquièmes et laisse l’ouvreur choisir et jouer la meilleure manche. Le Texas Pique à 3♥ reste possible : sur 3♠ fitté, concluez à 4♠ ; sur 3SA, le refus du troisième Pique garantit au moins trois Cœurs avec une main régulière classique, concluez à 4♥. Ce chemin est toutefois moins précis et peut faire jouer la main faible."
  },
  "SRC-BH-029-S01-06": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "4SA"
    ]
  },
  "SRC-BH-032-S02-03": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "4♥"
    ]
  },
  "SRC-BH-032-S02-04": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "3SA"
    ]
  },
  "SRC-BH-032-S02-05": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "4♥"
    ]
  },
  "SRC-BH-033-S02-01": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "2SA"
    ],
    "analysis": "Vos 11 H et votre cinquième Trèfle, sans majeure quatrième, justifient une proposition de manche à 2SA sur 1♦. L’ouvreur acceptera avec une main non minimale."
  },
  "SRC-BH-033-S02-04": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "3SA"
    ]
  },
  "SRC-BH-035-S02-01": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "1♥"
    ]
  },
  "SRC-BH-035-S02-02": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "2♣"
    ]
  },
  "SRC-BH-035-S02-03": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "1♥"
    ]
  },
  "SRC-BH-035-S02-04": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "4♥"
    ],
    "analysis": "Avec trois Cœurs et le Roi de Pique face au 2♣ fort, réévaluez la main du partenaire grâce au fit. La manche à 4♥ est plausible; sauter directement permet de l’imposer."
  },
  "SRC-BH-035-S02-05": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "3♠"
    ]
  },
  "SRC-BH-040-S02-06": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "4SA"
    ],
    "analysis": "Le contre initial est Spoutnik. La redemande du partenaire à 4♥ indique un fit fort ; vos 15 HLD permettent d’envisager le chelem. 4SA Blackwood permet de vérifier les clés avant de conclure."
  },
  "SRC-BH-042-S02-03": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "3♥"
    ]
  },
  "SRC-BH-042-S02-04": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "4♠"
    ]
  },
  "SRC-BH-043-S02-03": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "3♠"
    ]
  },
  "SRC-BH-043-S02-04": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "3♥"
    ]
  },
  "SRC-BH-047-S01-01": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "Contre"
    ]
  },
  "SRC-BH-049-S01-01": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "Passe",
      "3♣"
    ],
    "ambiguous": true
  },
  "SRC-BH-050-S01-03": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "4♥"
    ],
    "analysis": "Avec 18 H, quatre Cœurs, cinq Carreaux et un singleton Pique, la main atteint la zone de soutien fort de 20 à 23 HLD après le fit. Soutenez directement à 4♥ : la manche est imposée."
  },
  "SRC-BH-052-S01-02": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "1♠"
    ]
  },
  "SRC-BH-052-S01-03": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "1♦"
    ]
  },
  "SRC-BH-053-S01-06": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "3♣"
    ],
    "analysis": "Après 1♥–1♠–2♣, 3♣ montre le soutien différé à Trèfle sans imposer la manche. L’ouvreur pourra proposer 3SA s’il possède une ouverture non minimale et une tenue à Carreau."
  },
  "SRC-BH-059-S01-03": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "Passe"
    ]
  },
  "SRC-BH-059-S01-04": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "1SA",
      "Contre"
    ],
    "analysis": "Avec 17 H, une main régulière et une tenue à Pique, 1SA décrit bien votre force. Contre d’appel est également possible grâce aux quatre Cœurs et aux deux Piques."
  },
  "SRC-BH-065-S01-05": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "2♣"
    ]
  },
  "SRC-BH-070-S01-03": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "2♣"
    ],
    "analysis": "Vous avez un soutien fort à Carreau, mais 3♦ serait non forcing et deux petits Piques rendent 3SA risqué. Commencez par 2♣, enchère forcing de changement de couleur, afin de pouvoir exprimer ensuite le fort soutien à Carreau. Le Trèfle troisième constitue ici une exception conventionnelle motivée par le soutien fort."
  },
  "SRC-BH-071-S01-04": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "Passe",
      "2♠"
    ],
    "ambiguous": true,
    "analysis": "Vous avez 6 H face à une redemande de 1♠ qui ne promet pas plus qu’une ouverture. Le fit est trouvé et la manche peu probable : Passe permet de jouer au plus bas. Selon les accords, le singleton peut aussi justifier un soutien à 2♠."
  },
  "SRC-BH-078-S01-04": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "Passe",
      "3♠"
    ],
    "ambiguous": true,
    "analysis": "Votre couleur septième V1087542 est de faible qualité et vos honneurs extérieurs augmentent le potentiel défensif. Passe est prudent ; selon la position et la vulnérabilité, 3♠ reste une option."
  },
  "SRC-BH-082-S01-01": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "2SA"
    ]
  },
  "SRC-BH-082-S01-02": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "1SA"
    ]
  },
  "SRC-BH-082-S01-03": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "2♥"
    ]
  },
  "SRC-BH-082-S01-05": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "2♥"
    ]
  },
  "SRC-BH-082-S01-06": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "4SA"
    ]
  },
  "SRC-BH-083-S01-05": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "Passe"
    ]
  },
  "SRC-BH-087-S01-03": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "Passe"
    ],
    "ambiguous": true,
    "analysis": "Malgré trois atouts Trèfle, votre main est plate et peu puissante. 3♣ serait une enchère encourageante ; Passe exprime mieux votre absence d’ambition de manche."
  },
  "SRC-BH-089-S01-01": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "3♠"
    ]
  },
  "SRC-BH-089-S01-02": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "2SA"
    ]
  },
  "SRC-BH-089-S01-05": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "3♥"
    ]
  },
  "SRC-BH-089-S01-06": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "3SA"
    ]
  },
  "SRC-BH-098-S01-04": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "3♣"
    ],
    "analysis": "Dans l’accord des soutiens à saut constructifs, vos cinq Trèfles, vos 9 H et votre singleton Cœur permettent de répondre 3♣."
  },
  "SRC-BH-106-S01-04": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "2♣"
    ]
  },
  "SRC-BH-107-S01-03": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "1♠"
    ]
  },
  "SRC-BH-107-S01-06": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "3♥"
    ]
  },
  "SRC-BH-111-S01-01": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "Passe"
    ],
    "analysis": "Après la redemande à saut à 2SA (18–19 H), vos 6 H très plats apportent peu de communications vers votre main. Le total est au mieux de 25 H : passez."
  },
  "SRC-BH-111-S01-06": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "Passe"
    ],
    "ambiguous": true
  },
  "SRC-BH-122-S01-04": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "4SA"
    ]
  },
  "SRC-BH-126-S01-02": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "2♠"
    ]
  },
  "SRC-BH-126-S01-03": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "3♥"
    ]
  },
  "SRC-BH-126-S01-04": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "4♠"
    ]
  },
  "SRC-BH-126-S01-05": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "Passe"
    ],
    "analysis": "Avec 12 H et un jeu sans courte face au soutien propositionnel de 3♥, l’ouverture est minimale. Déclinez l’invitation par Passe."
  },
  "SRC-BH-127-S01-01": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "1SA"
    ]
  },
  "SRC-BH-127-S01-02": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "2♣"
    ],
    "analysis": "Avec 17 H et cinq Cœurs–quatre Trèfles, annoncez économiquement votre deuxième couleur à 2♣. Ce bicolore non forcing peut englober des mains assez fortes ; le singleton Pique ne valorise pas la couleur du répondant."
  },
  "SRC-BH-127-S01-03": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "3♠"
    ]
  },
  "SRC-BH-127-S01-06": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "3♣"
    ]
  },
  "SRC-BH-128-S01-01": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "2♥"
    ]
  },
  "SRC-BH-128-S01-03": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "2♠",
      "3♠"
    ],
    "ambiguous": true
  },
  "SRC-BH-128-S01-04": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "1SA"
    ]
  },
  "SRC-BH-128-S01-05": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "1♠"
    ]
  },
  "SRC-BH-129-S01-01": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "Passe"
    ]
  },
  "SRC-BH-129-S01-04": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "2♣"
    ]
  },
  "SRC-BH-130-S01-01": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "2♠"
    ]
  },
  "SRC-BH-130-S01-02": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "1SA"
    ]
  },
  "SRC-BH-130-S01-03": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "2SA"
    ]
  },
  "SRC-BH-130-S01-04": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "3♠"
    ]
  },
  "SRC-BH-130-S01-05": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "3♥"
    ]
  },
  "SRC-BH-131-S01-01": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "Passe"
    ]
  },
  "SRC-BH-131-S01-02": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "2♥"
    ]
  },
  "SRC-BH-131-S01-03": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "Contre"
    ]
  },
  "SRC-BH-131-S01-04": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "1♠"
    ]
  },
  "SRC-BH-131-S01-05": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "2SA"
    ]
  },
  "SRC-BH-131-S01-06": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "Passe"
    ],
    "analysis": "Vous avez cinq Piques dans la couleur de l’intervenant et un singleton Cœur dans la couleur de votre partenaire. Préférez Passe : vos Piques ont surtout une valeur défensive et vous n’avez pas les communications idéales pour les exploiter à Sans-Atout."
  },
  "SRC-BH-133-S01-05": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "2♥"
    ]
  },
  "SRC-BH-135-S01-05": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "2SA",
      "1♦"
    ],
    "analysis": "Avec 11 H, un Carreau cinquième, aucune majeure quatrième et des honneurs à protéger, 2SA (11–12 HL) décrit bien la main. 1♦ est également naturel et acceptable."
  },
  "SRC-BH-136-S01-01": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "Passe",
      "1♠"
    ],
    "ambiguous": true,
    "analysis": "Avec 6 H, vous n’êtes plus obligé de répondre après l’intervention. Dans une méthode où une enchère libre au palier de 1 demande 7–8 H, Passe est raisonnable. Si les enchères libres sont autorisées à partir de 6 H, 1♠ est également possible. Ce changement de couleur libre est forcing un tour, sans être auto-forcing."
  },
  "SRC-BH-136-S01-02": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "1SA"
    ]
  },
  "SRC-BH-136-S01-04": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "Contre"
    ]
  },
  "SRC-BH-139-S01-01": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "2♥"
    ]
  },
  "SRC-BH-139-S01-02": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "2SA"
    ]
  },
  "SRC-BH-139-S01-03": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "2♥"
    ]
  },
  "SRC-BH-139-S01-04": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "4♥"
    ],
    "analysis": "Après 1♣–1♥–1SA, les six Cœurs assurent ici un fit d’au moins huit cartes. Comptez 11 H + 2 D pour le singleton Pique, soit au moins 13 HLD, sans compter la longueur à l’atout. La qualité de RDV974, l’As de Carreau et la distribution donnent de bonnes chances de manche : choisissez 4♥."
  },
  "SRC-BH-140-S01-03": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "3♦"
    ],
    "ambiguous": true
  },
  "SRC-BH-140-S01-04": {
    "prompt": "Quelle est votre enchère ?",
    "acceptedBids": [
      "4♠"
    ],
    "ambiguous": true
  }
};

// Standalone function serialized by Playwright into the real training iframe.
async function exerciseOriginalBidding(_,expected){
 await ensureTrainingData('bidding');
 const all=D.bidding.filter(x=>x.exerciseFormat==='original_free');
 const counts={},failures=[],ids=[];
 const canonical=s=>String(s).replace(/[\uFE0E\uFE0F]/g,'').replace(/\s+/g,' ').trim();
 const key=value=>{const el=document.querySelector('[data-bid-key="'+value+'"]');if(!el)throw Error('missing bridge key '+value);el.click()};
 const read=id=>JSON.parse(localStorage.getItem('QPJB_TRAINING_QCM_V1')||'{}')[id];
 const wrongBids=['Passe','1♣','1♦','1♥','1♠','7SA'];
 // Legal but unaudited alternatives for genuinely open original exercises.
 // These are not presumed correct or incorrect.
 const unlistedOpen={'SRC-BH-016-S01-03':'3♥','SRC-BH-049-S01-01':'1♣','SRC-BH-071-S01-04':'3♠','SRC-BH-078-S01-04':'1♠','SRC-BH-087-S01-03':'3♣','SRC-BH-111-S01-06':'3♦','SRC-BH-128-S01-03':'2SA','SRC-BH-136-S01-01':'Contre','SRC-BH-140-S01-03':'Passe','SRC-BH-140-S01-04':'Passe'};
 if(all.length!==92||Object.keys(expected).length!==92)failures.push({id:'inventory',error:'expected exactly 92 original bidding IDs'});
 for(const [i,x] of all.entries()){
  try{
   const oracle=expected[x.id];if(!oracle)throw Error('missing audited expectation');
   cat=x.theme;ptopic='all';status='all';sessionQuizStates.clear();id=x.id;
   if(!rel().some(q=>q.id===x.id))throw Error('missing from theme');
   trainingApplyPage('quiz',false,false);
   const panel=document.querySelector('.bidding-unified'),prompt=panel?.querySelector('.bidding-prompt');
   if(!prompt||canonical(prompt.textContent)!==canonical(oracle.prompt))throw Error('question not displayed');
   if(x.id==='SRC-BH-065-S01-05'&&/cue-bid|zone moyenne|deux majeures quatrièmes/i.test(panel.textContent))throw Error('answer leaked in the prompt');
   if(!panel.querySelector('.bidding-keyboard')||!panel.querySelector('.bidding-auction')||!panel.querySelector('.bidding-auction .ask'))throw Error('missing keyboard or auction question');
   if(!panel.querySelector('.suits')||[...panel.querySelectorAll('.suits')].some(h=>h.querySelectorAll('.suit').length!==4))throw Error('missing four-line hand');
   if(document.querySelector('#bidding-free-analysis')||read(x.id))throw Error('premature solution or result');
   const pair=/SRC-BH-(001|004-1|004-2|005)-S01-0[12]$/.test(x.id);
   const alternatives=oracle.acceptedBids||[];
   // Always exercise the audited full sequences and both missing-bid pair tasks.
   // Prefer alternate accepted bids so automatic grading does not collapse to a single answer.
   const ok=pair||(!oracle.ambiguous&&alternatives.length>1)||i%2===0;
   const manual=!!oracle.ambiguous&&!ok;
   const observed=biddingAccepted(x);
   if(JSON.stringify(observed.bids)!==JSON.stringify(alternatives)||JSON.stringify(observed.sequences)!==JSON.stringify(oracle.acceptedSequences||[])||observed.ambiguous!==!!oracle.ambiguous)throw Error('accepted answers differ from independent audit');
   if(oracle.ambiguous&&(!unlistedOpen[x.id]||alternatives.includes(unlistedOpen[x.id])))throw Error('missing independent unlisted alternative');
   const bids=oracle.acceptedSequences?oracle.acceptedSequences[0]:[ok?alternatives.at(-1):manual?unlistedOpen[x.id]:wrongBids.find(b=>!alternatives.includes(b))];
   for(const bid of bids){if(/^[1-7]/.test(bid)){key(bid[0]);key(bid.slice(1))}else key(bid)}
   document.querySelector('.bidding-validate').click();
   const correction=document.querySelector('#bidding-free-analysis');
   const analysis=correction?.querySelector('.analysis-body');
   if(!analysis||!canonical(analysis.textContent))throw Error('solution not displayed');
   if(oracle.analysis&&canonical(analysis.textContent)!==canonical(oracle.analysis))throw Error('audited explanation not displayed');
   const answers=(oracle.acceptedSequences||[]).map(s=>s.join(' – ')).concat(alternatives);
   const detailLabels=[...correction.querySelectorAll(':scope > p > strong')].map(e=>canonical(e.textContent));
   if(ok){if(detailLabels.length)throw Error('redundant labels on accepted answer');}
   else{
    const expectedLabel=answers.length>1?'Réponses possibles :':'Réponse attendue :';
    const details=[...correction.querySelectorAll(':scope > p')].map(e=>canonical(e.textContent));
    if(!detailLabels.includes('Votre réponse :')||!detailLabels.includes(expectedLabel)||!details.includes(canonical('Votre réponse : '+bids.join(' – ')))||!details.includes(canonical(expectedLabel+' '+answers.join(' / '))))throw Error('incorrect or missing submitted/expected answers');
   }
   if(manual){
    if(read(x.id)||canonical(correction.querySelector('h3')?.textContent)!=='Réponse à comparer')throw Error('unsafe automatic grade of unlisted ambiguous answer');
    const assess=correction.querySelector('button[onclick="biddingAssessFree(false)"]');if(!assess||!correction.querySelector('button[onclick="biddingAssessFree(true)"]'))throw Error('missing explicit self-assessment');assess.click();
   }else{
    const expectedHeading=ok?'✓ Bonne réponse':'✕ Mauvaise réponse',h=correction.querySelector('h3');
    if(canonical(h?.textContent)!==expectedHeading||!h.classList.contains(ok?'feedok':'feedno'))throw Error('wrong automatic grade');
    if(correction.querySelector('[onclick^="biddingAssessFree"]'))throw Error('unnecessary self-assessment');
   }
   const saved=read(x.id),last=saved?.history?.at(-1);
   if(!saved?.done||saved.validated!==ok||saved.attempts!==1||last?.pick!==bids.join(' – ')||last?.ok!==ok||last?.answerMode!==(manual?'free_bid_self':'free_bid'))throw Error('incorrect saved bidding result');
   status=ok?'ok':'failed';if(!filtered().some(q=>q.id===x.id))throw Error('missing from review/validated filter');
   // Every genuinely open exercise must accept its audited bid automatically,
   // yet leave an unlisted answer undecided until explicit self-assessment.
   if(oracle.ambiguous){
    const before=read(x.id);status='all';sessionQuizStates.clear();trainingApplyPage('quiz',false,false);
    const second=ok?unlistedOpen[x.id]:alternatives[0];
    if(/^[1-7]/.test(second)){key(second[0]);key(second.slice(1))}else key(second);
    document.querySelector('.bidding-validate').click();
    const feedback=document.querySelector('#bidding-free-analysis');if(!feedback)throw Error('missing revisit feedback');
    if(ok){
     if(JSON.stringify(read(x.id))!==JSON.stringify(before)||canonical(feedback.querySelector('h3')?.textContent)!=='Réponse à comparer')throw Error('ambiguous revisit mutated progress');
     const btn=feedback.querySelector('button[onclick="biddingAssessFree(false)"]');if(!btn)throw Error('ambiguous revisit missing assess');btn.click();
    }else{
     if(canonical(feedback.querySelector('h3')?.textContent)!=='✓ Bonne réponse'||feedback.querySelector('[onclick^="biddingAssessFree"],:scope > p > strong'))throw Error('accepted revisit not automatically graded');
    }
    const after=read(x.id),last2=after?.history?.at(-1);
    if(after?.attempts!==2||after.validated!==!ok||last2?.pick!==second||last2?.ok!==!ok||last2?.answerMode!==(ok?'free_bid_self':'free_bid')||JSON.stringify(after.history.slice(0,-1))!==JSON.stringify(before.history))throw Error('ambiguous revisit incorrectly saved');
    status=ok?'failed':'ok';if(!filtered().some(q=>q.id===x.id))throw Error('ambiguous revisit missing from filter');
   }
   counts[x.category]=(counts[x.category]||0)+1;ids.push({id:x.id,ok:oracle.ambiguous?!ok:ok});
  }catch(error){failures.push({id:x.id,error:String(error)})}
 }
 return {counts,failures,ids};
}
// Frozen editorial expectations from audited exercise commit ffeabad and reviewed direct explanations; do not read renderer constants as an oracle.
const reviewedText={
  "prompts": {
    "SRC-BH-049-S02-01": "Laissez-vous passer l’entame ? Si oui, combien de fois ?",
    "SRC-BH-051-S02-01": "Quel est votre plan de jeu ?",
    "SRC-BH-061-S02-01": "Quel est votre plan de jeu ?",
    "SRC-BH-072-S02-01": "Quel est votre plan de jeu ?",
    "SRC-BH-090-S02-01": "Quel est votre plan de jeu ?",
    "SRC-BH-122-S01-04": "Quelle est votre enchère ?",
    "SRC-BH-095-S02-01": "Quel est votre plan de jeu ?",
    "SRC-BH-096-S02-01": "Quel est votre plan de jeu ?",
    "SRC-BH-097-S02-01": "Quel est votre plan de jeu ?",
    "SRC-BH-121-S02-01": "Quelle carte fournissez-vous et pourquoi ?",
    "SRC-BH-134-S02-01": "Quel est votre plan de jeu ?",
    "SRC-BH-001-C02-01": "Après une petite carte du mort, quelle carte fournissez-vous en Est ?",
    "SRC-BH-048-S02-01": "Quel est votre plan de jeu ?",
    "SRC-BH-050-S02-01": "Quelle carte jouez-vous à la quatrième levée ?",
    "SRC-BH-064-S02-01": "Quel est votre plan de jeu ?",
    "SRC-BH-079-S01-01": "Quelle est votre entame ?",
    "SRC-BH-079-S01-04": "Quelle est votre entame ?",
    "SRC-BH-079-S01-05": "Quelle est votre entame ?",
    "SRC-BH-079-S01-06": "Quelle est votre entame ?",
    "SRC-BH-080-S01-01": "Quelle est votre entame ?",
    "SRC-BH-080-S01-02": "Quelle est votre entame ?",
    "SRC-BH-080-S01-03": "Quelle est votre entame ?",
    "SRC-BH-080-S01-04": "Quelle est votre entame ?",
    "SRC-BH-080-S01-05": "Quelle est votre entame ?",
    "SRC-BH-080-S01-06": "Quelle est votre entame ?",
    "SRC-BH-083-S02-01": "Quelle ligne de jeu choisissez-vous ?",
    "SRC-BH-085-S02-01": "Quel est votre plan de jeu ?",
    "SRC-BH-091-S01-01": "Quelle est votre entame ?",
    "SRC-BH-091-S01-02": "Quelle est votre entame ?",
    "SRC-BH-091-S01-05": "Quelle est votre entame ?",
    "SRC-BH-091-S01-06": "Quelle est votre entame ?",
    "SRC-BH-098-S02-01": "Comment réalisez-vous quatre levées à Carreau ?",
    "SRC-BH-101-S02-01": "Quel est votre plan de jeu ?",
    "SRC-BH-103-S02-01": "Quelle carte jouez-vous à la deuxième levée ?",
    "SRC-BH-104-S01-01": "Quelle est votre entame ?",
    "SRC-BH-104-S01-02": "Quelle est votre entame ?",
    "SRC-BH-104-S01-03": "Quelle est votre entame ?",
    "SRC-BH-104-S01-04": "Quelle est votre entame ?",
    "SRC-BH-104-S01-06": "Quelle est votre entame ?",
    "SRC-BH-105-S02-01": "Quelle impasse choisissez-vous ?",
    "SRC-BH-112-S02-01": "Quel est votre plan de jeu ?",
    "SRC-BH-113-S02-01": "Quelle carte fournissez-vous et pourquoi ?",
    "SRC-BH-132-S01-02": "Quelle est votre entame ?",
    "SRC-BH-132-S01-03": "Quelle est votre entame ?",
    "SRC-BH-132-S01-04": "Quelle est votre entame ?",
    "SRC-BH-133-S02-01": "Quel est votre plan de jeu ?",
    "SRC-BH-004-2-C02-01": "Quelle carte fournissez-vous en troisième position et pourquoi ?",
    "SRC-BH-138-S02-01": "Quel est votre plan de jeu ?",
    "SRC-BH-139-S01-04": "Vous êtes en Sud. Quelle est votre enchère ?"
  },
  "solutions": {
    "SRC-BH-040-S02-06": "4SA Blackwood. Le soutien à 4♥ montre ici 18–21 HLD. Avec vos 15 HLD, la recherche de chelem est justifiée ; interrogez le partenaire sur ses As selon le système convenu.",
    "SRC-BH-070-S01-03": "2♣. Vos deux petits Piques rendent le saut à 3SA inadapté. Le soutien direct à 3♦ serait non forcing et limité à 11–12 HLD. Le changement de couleur à 2♣ permet de montrer ensuite votre soutien fort à Carreau, sans annoncer une majeure que vous ne possédez pas.",
    "SRC-BH-135-S01-05": "2SA, montrant ici 11–12 HL. La réponse de 1♦ est également acceptable, mais 2SA décrit mieux la main et permet de recevoir l’entame en protégeant le Roi de Pique.",
    "SRC-BH-090-S02-01": "Prenez l’entame de l’As de Cœur. Encaissez l’As de Carreau, puis coupez un Carreau du 2 de Pique en Sud. Remontez en Nord par le Roi de Cœur, coupez un autre Carreau du Valet de Pique, revenez en Nord en jouant le 3 de Pique de Sud vers un gros atout du mort, puis coupez un dernier Carreau de la Dame de Pique. Lorsque ces trois coupes passent, elles s’ajoutent aux quatre atouts de la main Nord, à deux Cœurs et à l’As de Carreau pour dix levées. La hauteur des coupes et les répartitions adverses comptent.",
    "SRC-BH-001-S01-01": "Sud : 1SA (17 H réguliers) ; Nord : 2SA (9 H, invitation) ; Sud : 3SA.",
    "SRC-BH-001-C02-01": "Fournissez la Dame de Pique en troisième position, après une petite carte du mort.",
    "SRC-BH-004-1-S01-01": "2♠ : intervention de Sud sur l’ouverture adverse de 1♥.",
    "SRC-BH-004-1-S01-02": "4♠ : soutien de Nord après l’intervention à 2♠ de Sud.",
    "SRC-BH-025-S01-04": "Votre partenaire montre 20–21 H avec 2SA. Vos 14 HL portent le total à 34–35 HL. Demandez 6SA.",
    "SRC-BH-033-S02-01": "Vos 11 H + 1 L, sans majeure quatrième, justifient une proposition de manche à 2SA sur 1♦ selon l’accord utilisé ici. L’ouvreur acceptera avec une main non minimale.",
    "SRC-BH-035-S02-04": "Après 2♣–2♦–2♥, vos trois Cœurs et le Roi de Pique constituent un fit utile en face de la main forte. Concluez à 4♥ plutôt que de vous arrêter à 2♥.",
    "SRC-BH-050-S01-03": "Sur l’ouverture de 1♦, le fit à Cœur est établi : concluez à 4♥.",
    "SRC-BH-053-S01-06": "Après 1♥–1♠–2♣, dites 3♣ : c’est un soutien différé à Trèfle.",
    "SRC-BH-071-S01-04": "Après 1♦–1♥–1♠, passez : vos 6 H et la force limitée de l’ouvreur rendent la manche peu probable. Vous avez déjà trouvé un fit Pique et pouvez jouer au palier de un.",
    "SRC-BH-072-S02-01": "Coupez le troisième Cœur d’un gros atout du mort. Préservez les deux rentrées en Sud, le Valet et le 10 de Pique, pour jouer deux fois Trèfle vers Roi-Dame du mort. En supposant l’As de Trèfle en Ouest (celui qui joue avant Roi-Dame au mort), ce double maniement permet de réaliser deux levées dans la couleur. Si Ouest met l’As, fournissez petit du mort et conservez Roi-Dame. L’ouverture d’Ouest suggère le placement favorable, sans le garantir. Si l’As est en Est, il peut prendre un des honneurs du mort.",
    "SRC-BH-078-S01-04": "Malgré sept Piques, V1087542 est une couleur trop médiocre pour un barrage constructif, et vos honneurs extérieurs apportent du potentiel défensif. Passez selon ce critère ; la décision de barrage dépend aussi de la position et de la vulnérabilité.",
    "SRC-BH-087-S01-03": "Malgré votre fit Trèfle, la main est plate et peu puissante. Ne faites pas 3♣, qui serait un soutien encourageant dans cette situation compétitive ; passez.",
    "SRC-BH-091-S01-01": "Vos couleurs latérales comportent des honneurs qu’il est risqué d’attaquer. Contre 2♠, choisissez l’entame neutre à l’atout dans 853. Le 3 est une entame possible.",
    "SRC-BH-091-S01-06": "L’ouvreur a cinq Piques et joue finalement à Cœur. Vous détenez AV103 à Pique : limitez les coupes adverses en entamant d’un petit atout. À la première reprise à Pique, jouez As de Cœur puis Cœur si la situation le permet.",
    "SRC-BH-098-S01-04": "Avec cinq Trèfles, 9 H et un singleton Cœur, le soutien à saut à 3♣ est ici constructif (9–11 H). La distribution est adaptée au contrat à l’atout.",
    "SRC-BH-105-S02-01": "Vous disposez de huit levées immédiates ; une coupe de Trèfle au mort donne la neuvième. Pour choisir la dernière impasse, examinez l’entame : si Ouest, qui a ouvert de 1♣, a au moins 12 H, Est ne dispose que de 3 H au plus. L’As de Trèfle serait donc en Ouest. Or une entame As-Roi à Trèfle aurait été naturelle ; l’entame atout suggère que le Roi de Trèfle est en Est. Dans cette hypothèse, il possède déjà tous ses points et Ouest détient la Dame de Pique et le Roi de Carreau. En conservant un atout au mort pour la coupe de Trèfle, privilégiez donc l’impasse au Roi de Carreau : jouez petit de Sud vers la Dame du mort, puis exploitez As-Roi de Pique et la coupe de Trèfle. Ce raisonnement dépend du style d’ouverture et d’entame adverse.",
    "SRC-BH-111-S01-01": "Après la redemande à saut à 2SA (18–19 H), vos 6 H très plats offrent peu de communications vers la main faible. Le total est au mieux de 25 H : arrêtez-vous à 2SA.",
    "SRC-BH-126-S01-03": "Avec quatre Cœurs et 7 H, le Carreau cinquième, le singleton Pique et le neuvième atout valorisent la main : environ 12 HLD. Soutenez à 3♥, proposition non forcing selon l’accord utilisé ici.",
    "SRC-BH-126-S01-05": "Après 1♥–3♥, le soutien à saut est propositionnel dans cet accord (11–12 HLD). Votre ouverture est minimale, avec peu de potentiel supplémentaire : déclinez la proposition.",
    "SRC-BH-132-S01-03": "Contre 4♥, évitez d’entamer un As isolé à Carreau ou à Trèfle et sous le Roi de Pique. Choisissez l’entame neutre à l’atout du 7 de Cœur dans 753.",
    "SRC-BH-136-S01-01": "Avec 6 H et quatre Piques après 1♦–(1♥), passez si une enchère libre à 1♠ exige 7–8 H. Le partenaire pourra reparler. Avec un seuil de 6 H, 1♠ est également possible.",
    "SRC-BH-004-2-C02-01": "Fournissez le Roi de Carreau. En troisième position, jouer le plus gros honneur peut prendre la Dame de Carreau de Sud.",
    "SRC-BH-048-S02-01": "À 6SA, tester l'écrasement du Valet de Trèfle sous A-R-D puis, seulement si nécessaire, tenter l'impasse au Roi de Carreau.",
    "SRC-BH-049-S02-01": "Prenez immédiatement l’entame du 5 de Pique de l’As. Si le départ est en quatrième meilleure, Ouest ne peut pas avoir cinq Piques : les 2, 3 et 4 sont tous visibles. Les Piques adverses, au nombre de huit, sont donc répartis 4–4. Affranchissez les Carreaux en concédant l’As : la défense ne pourra encaisser que trois Piques en plus de cet As. Vos quatre Carreaux affranchis, trois Cœurs, l’As de Pique et l’As de Trèfle font neuf levées.",
    "SRC-BH-050-S02-01": "Jouez un petit Pique vers le Roi du mort, puis rentrez en Sud par l’As. Si Est défausse, vous êtes en main pour faire l’impasse au Valet quatrième d’Ouest avec Dame-10 au mort.",
    "SRC-BH-051-S02-01": "Prenez l’entame de l’As de Cœur et jouez l’As de Trèfle, puis Trèfle à chaque occasion, sans retirer les atouts. Gardez le Roi de Pique du mort pour couper votre dernier Trèfle. En tentant l’impasse au Roi de Cœur, vous risquez un retour atout qui compromet cette coupe.",
    "SRC-BH-061-S02-01": "Est a ouvert et possède probablement le Roi de Carreau. Après les deux Cœurs perdus, retirez les atouts en terminant au mort, puis présentez la Dame de Carreau vers votre As. L’impasse est votre chance de réaliser la levée manquante.",
    "SRC-BH-064-S02-01": "Retirez les atouts en terminant au mort, puis présentez la Dame de Carreau vers l’As de Sud. Est a ouvert et possède probablement le Roi.",
    "SRC-BH-079-S01-01": "Avec RDV8 à Pique, entamez du Roi, tête de séquence. Vous cherchez à affranchir rapidement une ou deux levées dans cette couleur.",
    "SRC-BH-079-S01-04": "Évitez les entames sous l’As de Cœur ou sous les honneurs à Pique et Trèfle. Choisissez les Carreaux, cinq petites cartes : en pair-impair, entamez de la plus petite.",
    "SRC-BH-079-S01-05": "Le singleton Carreau est prioritaire ici : votre main est faible et vous espérez une reprise chez votre partenaire pour obtenir une coupe.",
    "SRC-BH-079-S01-06": "Avec As-Roi de Trèfle, commencez par l’As plutôt que par le singleton Carreau. Vous conservez l’initiative et pourrez décider de la suite à la vue du mort et du signal du partenaire.",
    "SRC-BH-080-S01-01": "Contre 3SA, privilégiez vos cinq Carreaux DV843. Entamez de la quatrième meilleure, le 4.",
    "SRC-BH-080-S01-02": "Entre les deux majeures quatrièmes, choisissez ici D1082 à Cœur plutôt que A842 à Pique : vous préservez l’As comme reprise et entamez de la quatrième meilleure à Cœur.",
    "SRC-BH-080-S01-03": "Avec AV1092 à Pique, choisissez votre longue et entamez du Valet, tête de la séquence intérieure V109. Il promet le 10, dénie la Dame et peut cacher un honneur supérieur.",
    "SRC-BH-080-S01-04": "Contre 1SA, sans couleur cinquième, préférez une entame neutre. Dans 9752 à Cœur, entamez de la deuxième carte en partant du haut.",
    "SRC-BH-080-S01-05": "Contre 1SA, évitez d’attaquer les honneurs à Pique et à Carreau. Choisissez une entame neutre à Cœur : dans 954, entamez du 9, la plus forte de trois petites cartes.",
    "SRC-BH-080-S01-06": "Contre 6SA déclaré au poids, évitez de donner une levée sous As-Dame de Pique. Dans 9742 à Carreau, choisissez le 7, deuxième de quatre petites cartes.",
    "SRC-BH-083-S02-01": "Dans la continuation indiquée par le texte du fascicule (le Roi de Pique adverse est pris de l’As), la Dame de Pique devient maîtresse : vous comptez alors deux Piques, cinq Carreaux et l’As de Cœur, soit huit levées. Le libellé de l’entame et le texte du fascicule divergent ; c’est bien cette continuation avec le Roi capturé qui est utilisée ici. Pour la neuvième, utilisez les enchères : Nord-Sud totalisent 26 H, et Ouest a ouvert de 1♠. Si cette ouverture promet au moins 12 H, Est ne peut détenir que 2 H au plus ; le Roi de Cœur et l’As de Trèfle sont donc en Ouest, tandis que la Dame de Trèfle peut être en Est. Jouez un petit Trèfle de Sud vers le Roi de Nord. Même si Ouest prend de l’As, le Roi est affranchi ; l’impasse au Roi de Cœur échouerait s’il est effectivement en Ouest. Une ouverture légère peut modifier l’inférence, d’où l’importance de connaître le système adverse.",
    "SRC-BH-085-S02-01": "Prenez l’entame de l’As de Trèfle au mort, même si la fourchette Roi-Valet de Sud est tentante. Encaissez les trois gros Carreaux du mort, puis jouez le dernier Trèfle du mort vers le Roi de Sud pour encaisser le Valet de Carreau. Le Roi de Trèfle est la seule rentrée sûre en Sud : si vous l’utilisez trop tôt, vous bloquez votre quatrième Carreau. Vous réaliserez trois Piques, quatre Carreaux et deux Trèfles.",
    "SRC-BH-091-S01-02": "Contre 4♠, le singleton Carreau est préférable à la tête de séquence à Trèfle. Entamez du 7 avant que le déclarant ne retire vos atouts.",
    "SRC-BH-091-S01-05": "La séquence 1♠–2♣–2♠–4♠ suggère une longueur à Trèfle au mort. Votre Roi second est mal placé : prenez les devants en entamant du 5 de Cœur sous Roi-Valet, en espérant un honneur chez votre partenaire.",
    "SRC-BH-098-S02-01": "Vous avez cinq levées majeures (deux Piques et trois Cœurs) : il faut quatre levées de Carreau. Espérez le Roi en Ouest. Jouez un petit Carreau de Sud vers le 10 du mort, puis revenez en Sud pour répéter l’impasse vers la Dame si nécessaire. Conservez le Valet séparément : en partant du Valet, vous risquez de perdre une levée si Ouest couvre et qu’Est possède quatre Carreaux.",
    "SRC-BH-101-S02-01": "Prenez l’entame de Pique de l’As au mort, puis jouez le 10 de Trèfle. Il manque l’As de Trèfle, que la défense peut conserver lors des premiers tours. Votre longue à Trèfle se trouve en Sud : préservez donc Dame-Valet de Pique comme rentrée en main après la prise de l’As de Trèfle. Vous pourrez alors encaisser vos Trèfles affranchis.",
    "SRC-BH-103-S02-01": "Jouez Carreau à la deuxième levée. Reprenez la main si la défense rejoue atout, puis jouez un deuxième Carreau pour ouvrir une coupe en Nord. La coupe du troisième Carreau de la main courte apporte la huitième levée, en plus de quatre atouts, deux Cœurs et l’As de Trèfle.",
    "SRC-BH-104-S01-01": "Contre 3SA, exploitez vos cinq Piques D9532. Le 3 est la quatrième meilleure ; un honneur du partenaire pourrait accélérer l’affranchissement.",
    "SRC-BH-104-S01-02": "Préférez D1084 à Cœur à l’entame sous l’As quatrième à Pique. Le 4 de Cœur est la quatrième meilleure ; l’As de Pique reste une reprise pour encaisser vos Cœurs.",
    "SRC-BH-104-S01-03": "Avec As-Roi de Cœur, commencez par l’As pour observer le mort et le signal du partenaire. Vous pourrez alors poursuivre Cœur ou changer de couleur, notamment Pique.",
    "SRC-BH-104-S01-04": "Contre 1SA et sans couleur cinquième, choisissez une entame neutre. Avec 965 à Cœur, entamez du 9 (la plus forte des trois petites cartes).",
    "SRC-BH-104-S01-06": "Contre 6SA déclaré au poids, n’entamez pas sous As-Dame de Pique au risque de donner le Roi. Le 10 de Carreau, tête de séquence dans 10982, est une entame neutre.",
    "SRC-BH-112-S02-01": "Après trois Carreaux perdus, prenez le retour Cœur de l’As. Il faut affranchir le cinquième Trèfle du mort, en espérant un partage 4–3 du résidu adverse. Jouez la Dame de Trèfle de Sud pour l’As du mort, puis coupez un Trèfle. Revenez au mort par le Roi d’atout, coupez un deuxième Trèfle, revenez par la Dame d’atout et coupez un troisième Trèfle. Si les trois atouts adverses sont répartis 2–1, ils sont alors retirés ; le 9 de Pique du mort vous sert de dernière rentrée pour encaisser le Trèfle affranchi. Préservez une petite carte d’atout en Sud afin d’accéder à ce 9. Adaptez la hauteur des coupes et les retours si les répartitions diffèrent.",
    "SRC-BH-113-S02-01": "Encouragez la continuation à Trèfle : par exemple, fournissez le 10 de Trèfle, une grosse carte dans cet accord d’appel/refus. Après l’As et le Roi de votre partenaire et la levée de Trèfle du mort, vos deux derniers Trèfles pourront devenir maîtres. L’As de Carreau est la reprise qui peut vous permettre de les encaisser. Le 2 de Trèfle indiquerait au contraire un refus et risquerait de détourner votre partenaire de ce plan.",
    "SRC-BH-121-S02-01": "Fournissez le 9 de Carreau pour encourager Ouest à encaisser son Roi. Vos Roi-Valet de Cœur derrière As-Dame-10 du mort peuvent apporter deux levées d’atout. Deux Carreaux et ces deux atouts suffisent à battre le contrat. Sans retour Carreau immédiat, Sud pourrait défausser ses Carreaux sur les Trèfles du mort.",
    "SRC-BH-132-S01-02": "Les Cœurs RDV3 et les Carreaux DV1092 offrent deux séquences. Contre 2♠, le Roi de Cœur affranchit des levées plus rapidement : dès la chute de l’As, deux honneurs deviennent maîtres.",
    "SRC-BH-132-S01-04": "Avec DV103 à l’atout, vos levées d’atout sont déjà bien placées pour se réaliser naturellement. Préférez la Dame de Carreau, tête de séquence dans DV942, pour menacer de raccourcir la main longue adverse plutôt que chercher une coupe à Trèfle.",
    "SRC-BH-133-S02-01": "Laissez passer les deux premiers tours de Pique. Prenez le troisième de l’As en Sud et défaussez l’As de Carreau du mort. Vous libérez ainsi les cinq Carreaux maîtres de Sud tout en restant en main pour les encaisser.",
    "SRC-BH-095-S02-01": "Prenez l’entame du Roi de Pique, encaissez l’As de Trèfle puis jouez le 10 de Trèfle. Si le Roi n’apparaît pas, jouez le Valet au mort. Vous cherchez à affranchir deux levées supplémentaires à Trèfle sans perdre la rentrée de l’As de Pique.",
    "SRC-BH-096-S02-01": "Prenez l’entame du Cœur de l’As et jouez trois tours de Pique si les cinq atouts adverses sont répartis 3–2, en prenant soin de terminer au mort. Jouez petit Trèfle vers Roi-Dame de Sud : il faut faire deux levées dans la couleur, ce qui suppose l’As de Trèfle en Est. Après cette première tentative, rejoignez le mort par le Roi de Carreau pour jouer une seconde fois petit Trèfle vers le mariage. Les deux rentrées au mort (un gros atout et le Roi de Carreau) sont indispensables.",
    "SRC-BH-097-S02-01": "Après la coupe du troisième Trèfle, retirez les atouts. Si les atouts sont répartis 3–1, encaissez le Roi de Cœur puis jouez le 10 vers As-Valet. Si Est couvre de la Dame, prenez de l’As ; sinon laissez courir le 10. Si Ouest prend de la Dame, encaissez les Cœurs maîtres afin de défausser le dernier Carreau du mort, puis coupez la Dame de Carreau de Sud en Nord. Si les atouts sont répartis 2–2, jouez le Roi de Cœur puis petit vers le Valet pour profiter d’une Dame seconde en Est.",
    "SRC-BH-134-S02-01": "Vous disposez de deux Cœurs, quatre Carreaux et l’As de Trèfle, soit sept levées immédiates. Pour obtenir les deux autres, affranchissez les Piques en concédant l’As et le Roi. Le départ du 3 de Cœur en quatrième meilleure, alors que le 2 est dans votre main, indique que Ouest ne peut pas avoir cinq Cœurs. Les huit Cœurs adverses sont donc répartis 4–4. Avec As-Roi de Cœur, vous ne perdrez au plus que deux Cœurs en plus des deux honneurs de Pique ; le contrat reste réalisable. Cette lecture suppose l’accord de quatrième meilleure.",
    "SRC-BH-138-S02-01": "Le Roi de Carreau a gagné la levée. L’As est probablement en Ouest. Revenez en Sud et jouez un petit Carreau vers la Dame, puis répétez la manœuvre vers le Valet si nécessaire, afin de réaliser deux levées supplémentaires dans la couleur.",
    "SRC-BH-139-S01-04": "Après 1♣–1♥–1SA, les six Cœurs assurent ici un fit d’au moins huit cartes. Comptez 11 H + 2 D pour le singleton Pique, soit au moins 13 HLD, sans compter la longueur à l’atout. La qualité de RDV974, l’As de Carreau et la distribution donnent de bonnes chances de manche : choisissez 4♥."
  }
};
module.exports={reviewedBidding,exerciseOriginalBidding,reviewedText};
