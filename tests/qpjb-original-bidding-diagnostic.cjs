// Frozen independent expectations from the full B&M/BH source audit (730 IDs).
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
    ]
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
    "SRC-BH-049-S02-01": "Quel est votre plan de jeu ? Laissez-vous passer l’entame ? Si oui, combien de fois ?",
    "SRC-BH-051-S02-01": "Comment envisagez-vous de réaliser dix levées sur l’entame du 3 de Cœur ?",
    "SRC-BH-061-S02-01": "Comment envisagez-vous de réaliser dix levées sur l’entame de la Dame de Cœur ?",
    "SRC-BH-072-S02-01": "Ouest joue As, Roi et Dame de Cœur. À vous de prendre les choses en main…",
    "SRC-BH-090-S02-01": "Mission dix levées ! À vous.",
    "SRC-BH-122-S01-04": "Quelle est votre enchère ?",
    "SRC-BH-095-S02-01": "Il vous manque deux levées, comment les trouver ?",
    "SRC-BH-096-S02-01": "Neuf levées sont visibles, comment se procurer la dixième ?",
    "SRC-BH-097-S02-01": "Après avoir coupé le troisième tour de Trèfle, pouvez-vous assurer ce contrat ?",
    "SRC-BH-121-S02-01": "Votre partenaire entame de l’As de Carreau. Quelle carte fournissez-vous ?",
    "SRC-BH-134-S02-01": "Vous possédez sept levées immédiates. Où trouver les deux qui vous manquent ? Y a-t-il un danger qui vous guette ?"
  },
  "solutions": {
    "SRC-BH-040-S02-06": "4SA Blackwood. Le soutien à 4♥ montre ici 18–21 HLD. Avec vos 15 HLD, la recherche de chelem est justifiée ; interrogez le partenaire sur ses As selon le système convenu.",
    "SRC-BH-070-S01-03": "2♣. Vos deux petits Piques rendent le saut à 3SA inadapté. Le soutien direct à 3♦ serait non forcing et limité à 11–12 HLD. Le changement de couleur à 2♣ permet de montrer ensuite votre soutien fort à Carreau, sans annoncer une majeure que vous ne possédez pas.",
    "SRC-BH-135-S01-05": "2SA, montrant ici 11–12 HL. La réponse de 1♦ est également acceptable, mais 2SA décrit mieux la main et permet de recevoir l’entame en protégeant le Roi de Pique.",
    "SRC-BH-090-S02-01": "Vous disposez de sept levées immédiates : quatre Piques, deux Cœurs et l’As de Carreau. Pour atteindre dix levées, cherchez trois coupes de Carreau en Sud. Ne retirez pas prématurément les atouts adverses : vous avez besoin de vos atouts en Sud pour réaliser ces coupes.",
    "SRC-BH-001-S01-01": "Sud : 1SA (17 H réguliers) ; Nord : 2SA (9 H, invitation) ; Sud : 3SA.",
    "SRC-BH-001-C02-01": "Est joue la Dame de Pique en troisième position sur l'entame du 6 de Pique d'Ouest, après une petite carte du mort.",
    "SRC-BH-004-1-S01-01": "2♠ : intervention de Sud sur l’ouverture adverse de 1♥.",
    "SRC-BH-004-1-S01-02": "4♠ : soutien de Nord après l’intervention à 2♠ de Sud.",
    "SRC-BH-025-S01-04": "Votre partenaire montre 20–21 H avec 2SA. Vos 14 HL portent le total à 34–35 HL. Demandez 6SA.",
    "SRC-BH-033-S02-01": "Vos 11 H + 1 L, sans majeure quatrième, justifient une proposition de manche à 2SA sur 1♦ selon l’accord utilisé ici. L’ouvreur acceptera avec une main non minimale.",
    "SRC-BH-035-S02-04": "Après 2♣–2♦–2♥, vos trois Cœurs et le Roi de Pique constituent un fit utile en face de la main forte. Concluez à 4♥ plutôt que de vous arrêter à 2♥.",
    "SRC-BH-050-S01-03": "Sur l’ouverture de 1♦, le fit à Cœur est établi : concluez à 4♥.",
    "SRC-BH-053-S01-06": "Après 1♥–1♠–2♣, dites 3♣ : c’est un soutien différé à Trèfle.",
    "SRC-BH-071-S01-04": "Après 1♦–1♥–1♠, passez : vos 6 H et la force limitée de l’ouvreur rendent la manche peu probable. Vous avez déjà trouvé un fit Pique et pouvez jouer au palier de un.",
    "SRC-BH-072-S02-01": "Préservez les deux rentrées au 10 et au Valet de Pique en coupant haut le troisième Cœur. Vous pourrez alors jouer deux fois Trèfle vers les honneurs du mort. Ouest a ouvert.",
    "SRC-BH-078-S01-04": "Malgré sept Piques, V1087542 est une couleur trop médiocre pour un barrage constructif, et vos honneurs extérieurs apportent du potentiel défensif. Passez selon ce critère ; la décision de barrage dépend aussi de la position et de la vulnérabilité.",
    "SRC-BH-087-S01-03": "Malgré votre fit Trèfle, la main est plate et peu puissante. Ne faites pas 3♣, qui serait un soutien encourageant dans cette situation compétitive ; passez.",
    "SRC-BH-091-S01-01": "Vos couleurs latérales comportent des honneurs qu’il est risqué d’attaquer. Contre 2♠, choisissez l’entame neutre à l’atout dans 853. Le 3 est un petit atout possible.",
    "SRC-BH-091-S01-06": "L’ouvreur a cinq Piques et joue finalement à Cœur. Vous détenez AV103 à Pique : limitez les coupes adverses en entamant d’un petit atout. À la première reprise à Pique, jouez As de Cœur puis Cœur si la situation le permet.",
    "SRC-BH-098-S01-04": "Avec cinq Trèfles, 9 H et un singleton Cœur, le soutien à saut à 3♣ est ici constructif (9–11 H). La distribution est adaptée au contrat à l’atout.",
    "SRC-BH-105-S02-01": "Vous disposez de huit levées immédiates ; une coupe de Trèfle au mort donne la neuvième. Pour choisir la dernière impasse, examinez l’entame : si Ouest, qui a ouvert de 1♣, a au moins 12 H, Est ne dispose que de 3 H au plus. L’As de Trèfle serait donc en Ouest. Or une entame As-Roi à Trèfle aurait été naturelle ; l’entame atout suggère que le Roi de Trèfle est en Est. Dans cette hypothèse, il possède déjà tous ses points et Ouest détient la Dame de Pique et le Roi de Carreau. Après les atouts, privilégiez donc l’impasse au Roi de Carreau : jouez petit de Sud vers la Dame du mort, puis exploitez As-Roi de Pique et la coupe de Trèfle. Ce raisonnement dépend du style d’ouverture et d’entame adverse.",
    "SRC-BH-111-S01-01": "Après la redemande à saut à 2SA (18–19 H), vos 6 H très plats offrent peu de communications vers la main faible. Le total est au mieux de 25 H : arrêtez-vous à 2SA.",
    "SRC-BH-126-S01-03": "Avec quatre Cœurs et 7 H, le Carreau cinquième, le singleton Pique et le neuvième atout valorisent la main : environ 12 HLD. Soutenez à 3♥, proposition non forcing selon l’accord utilisé ici.",
    "SRC-BH-126-S01-05": "Après 1♥–3♥, le soutien à saut est propositionnel dans cet accord (11–12 HLD). Votre ouverture est minimale, avec peu de potentiel supplémentaire : déclinez la proposition.",
    "SRC-BH-132-S01-03": "Contre 4♥, évitez d’entamer un As isolé à Carreau ou à Trèfle et sous le Roi de Pique. Choisissez l’entame neutre à l’atout du 7 de Cœur dans 753.",
    "SRC-BH-136-S01-01": "Avec 6 H et quatre Piques après 1♦–(1♥), passez si une enchère libre à 1♠ exige 7–8 H. Le partenaire pourra reparler. Avec un seuil de 6 H, 1♠ est également possible.",
    "SRC-BH-004-2-C02-01": "Est fournit le Roi de Carreau en troisième position après l'entame du 4 de Carreau d'Ouest, avec ♦RV3 en Est."
  }
};
module.exports={reviewedBidding,exerciseOriginalBidding,reviewedText};
