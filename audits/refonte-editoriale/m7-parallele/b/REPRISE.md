# M7-B — REPRISE

Contrat [#592](https://github.com/CapGui13/QPJB/issues/592) ; mission [#594](https://github.com/CapGui13/QPJB/issues/594). Base figée `99f88cd62854b88309a070425b0051231aca1327`. Branche `editorial/20261128-m7-b`. Catalogue source : blob `b7d0d6daad16b3df8482f6243034fd559e8886b5`.

## Livraison

- 280/280 QCM lus individuellement en six tranches (42 + 30 + 50 + 50 + 50 + 58) ; 47 corrections d'explications, 233 conservées.
- 26 Stayman, 78 SA, 66 redemandes, 27 deuxièmes enchères, 14 réponses à intervention, 19 interventions, 34 après intervention, 16 Contre.
- `review.json` contient les 280 IDs exacts, les changements old/new/reason, les anomalies, les sources et les contrôles. Commit : `29d42d99851537d1931c49198311920fb4017a5f`.
- Deux IDs du lot figurent dans les 98 harmonisations existantes : SEF-Q400-C-002 et SEF-Q685-A-107. Leur texte a été conservé ; aucun ID S1 V5 concerné.
- Divergence de convention 1M–1SA non forcing (huit questions), trois interventions adverses à 1SA explicitement 15–17 H, une condition de non-Passe initial à préciser dans le contexte : signalées sans modifier les données. Une affirmation de fit erronée (SEF-Q685-A-127) corrigée dans la justification uniquement.

## Contrôles réellement exécutés

- Comparaison exacte de la liste de #594, 280 IDs uniques présents dans la base.
- 1601 IDs uniques dans les cinq manifestes antérieurs, intersection vide.
- 98 harmonisations protégées, aucune correction les concernant ; intersection S1 V5 vide.
- 280 mains : 13 cartes, rangs légaux, pas de doublon par couleur, H recomptés, distributions concordantes, réponse présente dans les choix uniques. Zéro erreur structurelle.
- 47 textes anciens égaux à explain de la base, 47 nouveaux textes non vides et distincts, raisons renseignées ; JSON relu depuis GitHub et contrôlé après commit.
- Sources externes ciblées ; pas de certification intégrale par le texte officiel complet SEF 2024. Aucun test Node/navigateur/CI revendiqué, car aucun code ou catalogue modifié dans B.

## Suite pour F

Intégrer uniquement les changements après vérification de leur champ old et de l'union des manifestes. Préserver les hypothèses explicites, la S1 V5 et les 98 harmonisations. Les anomalies de contexte/système sont à arbitrer séparément. Ne pas fusionner cette branche ; PR brouillon vers editorial/20261128-integration.

MISSION DÉFINITIVEMENT TERMINÉE : OUI (périmètre M7-B uniquement).
