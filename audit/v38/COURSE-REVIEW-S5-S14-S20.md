# V38 — Relecture de composition, lot S5 / S14 / S20

Candidat de référence B : 2779947b2c35271baabc87d7534f29d130f37d1a. Les quatre profils synthétiques (good85/47, good85/11, good90/11, fragile/11) ont été rejoués dans le moteur jusqu'à 20 cours et 4 révisions, avant et après le correctif. Les ID observés aux S5/S14/S20 de B concordent avec les quatre rapports précédemment archivés. Le replay JavaScript utilise les modules publics nécessaires jusqu'à S20, sans les modules durables dont le départage n'est actif qu'à partir de S21. Pas une recette navigateur ni une validation longue.

- S5 : 47 redemandes admissibles, cinq sélectionnées chez les bons ; remplacement maximal d'un rappel hors objectif récemment prouvé dans trois familles et deux séances, sans fragilité ni rappel dû. Nouveau cas distinct, éligible. Ne pas forcer une augmentation si aucun remplacement sûr.
- S14 : quatre Texas forts natifs éligibles. Deux alternatives fortes D3/stage 0 explicitement autorisées uniquement pour un échange local après composition, sans modifier le pool général. Conserver au moins un faible de chaque mineure, échanger seulement un doublon faible si le fort correspondant manque. Aucune levée de prérequis, aucun quota supplémentaire.
- S20 : trois exemples positifs éligibles mais hors pool avant correction. V2-M3-002 (17 H/19 HL, bicolore cher positif) est ajouté au groupe objectif et distingué des refus. Deux groupes de décisions dans le budget natif. Aucun prérequis modifié.

## Résultats du contrôle court
```json
[
  {
    "profile": "good85",
    "seed": 47,
    "firstDiff": 5,
    "S5": [
      5,
      6
    ],
    "S14": [
      [
        "SEF-Q685-B-062",
        "3♣",
        3
      ],
      [
        "SEF-Q685-B-060",
        "2♠",
        3
      ],
      [
        "SEF-PN26-M1-012",
        "2♠",
        13
      ],
      [
        "SEF-Q26-M2-006",
        "3♣",
        13
      ]
    ],
    "S14CountBefore": 4,
    "contrast": true,
    "S20": [
      [
        "V1-M1-001",
        "2♣"
      ],
      [
        "V2-M3-002",
        "2♠"
      ]
    ],
    "reverse": true,
    "lostConcepts": [],
    "gainedConcepts": [],
    "obs": [
      {
        "session": 5,
        "v38CourseReview": true,
        "oldId": "SEF-V44-011",
        "id": "SEF-044-1"
      },
      {
        "session": 14,
        "v38CourseReview": true,
        "oldId": "SEF-PN26-M1-011",
        "id": "SEF-Q26-M2-006"
      },
      {
        "session": 14,
        "v38CourseReview": true,
        "oldId": "SEF-Q26-M2-005",
        "id": "SEF-PN26-M1-012"
      }
    ],
    "violations": [
      [],
      []
    ]
  },
  {
    "profile": "good85",
    "seed": 11,
    "firstDiff": 14,
    "S5": [
      5,
      5
    ],
    "S14": [
      [
        "SEF-Q685-B-060",
        "2♠",
        3
      ],
      [
        "SEF-Q685-B-062",
        "3♣",
        3
      ],
      [
        "SEF-PN26-M1-012",
        "2♠",
        13
      ],
      [
        "SEF-Q26-M2-006",
        "3♣",
        13
      ]
    ],
    "S14CountBefore": 4,
    "contrast": true,
    "S20": [
      [
        "V1-M1-001",
        "2♣"
      ],
      [
        "V2-M3-002",
        "2♠"
      ]
    ],
    "reverse": true,
    "lostConcepts": [],
    "gainedConcepts": [],
    "obs": [
      {
        "session": 14,
        "v38CourseReview": true,
        "oldId": "SEF-PN26-M1-011",
        "id": "SEF-Q26-M2-006"
      },
      {
        "session": 14,
        "v38CourseReview": true,
        "oldId": "SEF-Q26-M2-005",
        "id": "SEF-PN26-M1-012"
      }
    ],
    "violations": [
      [],
      []
    ]
  },
  {
    "profile": "good90",
    "seed": 11,
    "firstDiff": 14,
    "S5": [
      5,
      5
    ],
    "S14": [
      [
        "SEF-Q685-B-062",
        "3♣",
        3
      ],
      [
        "SEF-Q685-B-060",
        "2♠",
        3
      ],
      [
        "SEF-Q26-M2-006",
        "3♣",
        13
      ],
      [
        "SEF-PN26-M1-012",
        "2♠",
        13
      ]
    ],
    "S14CountBefore": 4,
    "contrast": true,
    "S20": [
      [
        "V1-M1-001",
        "2♣"
      ],
      [
        "V2-M3-002",
        "2♠"
      ]
    ],
    "reverse": true,
    "lostConcepts": [],
    "gainedConcepts": [],
    "obs": [
      {
        "session": 14,
        "v38CourseReview": true,
        "oldId": "SEF-PN26-M1-011",
        "id": "SEF-Q26-M2-006"
      },
      {
        "session": 14,
        "v38CourseReview": true,
        "oldId": "SEF-Q26-M2-005",
        "id": "SEF-PN26-M1-012"
      }
    ],
    "violations": [
      [],
      []
    ]
  },
  {
    "profile": "fragile",
    "seed": 11,
    "firstDiff": 14,
    "S5": [
      4,
      4
    ],
    "S14": [
      [
        "SEF-Q26-M2-005",
        "2♠",
        4
      ],
      [
        "SEF-Q685-B-062",
        "3♣",
        3
      ],
      [
        "SEF-Q400-B-095",
        "2♠",
        14
      ],
      [
        "SEF-Q26-M2-006",
        "3♣",
        13
      ]
    ],
    "S14CountBefore": 4,
    "contrast": true,
    "S20": [
      [
        "V1-M1-001",
        "2♣"
      ],
      [
        "V2-M3-002",
        "2♠"
      ]
    ],
    "reverse": true,
    "lostConcepts": [],
    "gainedConcepts": [],
    "obs": [
      {
        "session": 14,
        "v38CourseReview": true,
        "oldId": "SEF-PN26-M1-011",
        "id": "SEF-Q26-M2-006"
      }
    ],
    "violations": [
      [],
      []
    ]
  }
]
```

Les 4 parcours ont 10 questions distinctes par cours/révision et aucune question non éligible. Les concepts présentés jusqu'à S20 dans B sont conservés. S14 et S20 validés sur ces quatre traces ; S5 amélioration partielle seulement. Pas de publication, PR brouillon. Vérifications encore requises : S21–65, recettes guidées complètes, tests natifs et durable. Ne pas assimiler ce contrôle à une preuve d'apprentissage réel.
