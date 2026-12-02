# V38 — état de livraison, 2 décembre 2026

Référence publiée V37 : `9a192ed2c9f9171f8028d18e9feacbc656403d4d`. Candidat testé : `8a116f3cee21a12acbfb2c70cdde640b8ab217ea`.

## Acquis vérifiés

- Inventaire de 3 008 QCM effectifs. M4 : 837 suppressions, 423 simplifications de contextes, 33 cartes avec annotations modifiées. 720 contextes visibles ; aucune modification des mains, réponses, choix ni justifications.
- Recette [inventaire](https://github.com/CapGui13/QPJB/actions/runs/46865317983), [intégrité](https://github.com/CapGui13/QPJB/actions/runs/46865317624), [smoke](https://github.com/CapGui13/QPJB/actions/runs/46865317561), [navigateur](https://github.com/CapGui13/QPJB/actions/runs/46865317789) : réussies.
- [Comparaison V37 / V38](https://github.com/CapGui13/QPJB/actions/runs/46865317558) et [S61](https://github.com/CapGui13/QPJB/actions/runs/46865318082) : 13 profils réussis dans chaque recette.
- S61 : remplacement conditionnel du rappel SEF-C-010 par SEF-V4-104-1, une occurrence good85/47 ; preuve sur deux séances, trois familles. Aucun contraste perdu.
- Prototypes adaptatifs rejetés retirés du moteur. Le mécanisme V37 reste actif. M3 (accélération stable 80–90%) non résolu.

## Mesures V37 → V38

| Profil | Nouvelles familles réussies interséances | Retards objectifs | Erreurs non résolues |
|---|---:|---:|---:|
| same | 398→396 | 4→4 | 0→0 |
| increase | 473→471 | 2→2 | 0→0 |
| decrease | 412→406 | 13→12 | 0→0 |
| fragile | 233→230 | 18→10 | 193→193 |
| alternating | 438→422 | 13→5 | 0→0 |
| reviewerror | 475→471 | 9→2 | 0→0 |
| good80 | 357→352 | 15→9 | 70→77 |
| good85/11 | 382→380 | 11→4 | 42→41 |
| good85/47 | 374→368 | 13→5 | 42→36 |
| good85/103 | 377→374 | 13→4 | 40→40 |
| good90 | 404→392 | 13→4 | 12→10 |
| good85same | 341→332 | 14→14 | 40→43 |
| good85assisted | 377→375 | 11→4 | 0→0 |

Les 13 parcours couvrent tous les concepts objectifs ; aucun des contrastes mesurés dans les fenêtres de récupération n'est perdu. Les simulations à réussite imposée ne démontrent pas un gain d'apprentissage réel. Les pertes de transfert et les erreurs supplémentaires pour good80 et good85same restent des réserves, et ne sont pas annulées par la réussite technique.

## Recettes historiques

- [Comparaison longue V37](https://github.com/CapGui13/QPJB/actions/runs/46865317847) : rouge, la recette garde sa référence V36 (805310d8), les changements éditoriaux V38 font diverger les decks ; assertion sur transfert same. Pas d'assouplissement.
- [Boutons natifs](https://github.com/CapGui13/QPJB/actions/runs/46865317966) : rouge. Au précédent candidat K, Chromium/WebKit standard et clic same/export réussis ; assertion de snapshot decrease S3 [1.5,10] échouée. Pas de modification des snapshots.
- Laboratoire durable précédent [46862933965](https://github.com/CapGui13/QPJB/actions/runs/46862933965) : les comparaisons historiques prennent un catalogue de 1915 IDs contre 3000, ou une référence publiée V36 d7eb4ddf. Archives lues : 15594839680, 15595052393, 15594504640, 15595750138, 15594462405. Exemple faible/47, comparaison V36, 126→73 nouvelles familles réussies au terme des 180 séances, avec zéro inéligible, doublon ou séance courte ; autonomie/47, 915→927. Ce sont des comparaisons historiques, pas une attribution causale à V38.
- Ajout d'une recette durable spécifique `tests/v38-durable-reference.cjs` (commits 7d02c6b5, 335b08e2) : mêmes modèles, garde-fous et seuils historiques, référence V37 exacte, 12 trajectoires (6 profils × 2 seeds), 180 séances. Important : ce laboratoire utilise les 3000 QCM bruts et les options moteur historiques par défaut, pas les 3008 cartes effectives ni le parcours public guidé. Il complète les deux recettes de livraison sans les remplacer. Résultats non encore connus.

## Décision

PR #684 reste brouillon. Pas de fusion/publication sans accord explicite. M2/M5 comportent des réserves, M3 non achevé ; ne pas présenter toutes les recettes comme vertes. Les gains éditoriaux peuvent être examinés indépendamment d'une refonte du moteur adaptatif. Aucun seuil historique n'est abaissé.
