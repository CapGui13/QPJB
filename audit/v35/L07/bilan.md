# V35 L07 — Interventions / majeures

Mission #651 ; contrat #644 ; base audit/v35-editorial.

## Périmètre et résultat

- Archive exacte : QPJB-candidat-pedagogique-v33.zip, file_id file_00000000041c824380d1c57e0c8c6845.
- Catalogue : cards-v33.json ; SHA-256 vérifié 8a7a4fd3dd6888c6cec71523c36708756a40f926cb8ff456bf052fca8c0ac3fe.
- Tri prescrit, tranche [1128:1316] ; 188 cartes, SHA-256 des IDs vérifié 259139a36c6f3faeb71ec25deae21e41c5e067068c15b8d02e9f5c691e142f7e.
- 188 relues, 185 reformulées, 2 conservées, 1 réserve sans modification. Aucune entrée d'arbitrages-v33.json ne concerne ces IDs.
- Livraison canonique : livraison.json, 188 entrées ordonnées, chacune avec ID, avant exact, après, statut, motif individualisé et réserve éventuelle. Les fragments de travail ont été consolidés puis retirés de la branche.
- Les 26 réponses de recours à 1SA sur ouverture majeure restent non forcing. Les nuances de vulnérabilité, force, longueur, caractère forcing et auto-forcing, calcul HLD brut et décote éventuelle des honneurs courts ont été prises en compte.

## Réserve

SEF-V470-009 : formulation 16–18 H pour 2SA naturel sur deux faible, alors que les cartes parallèles SEF-Q685-C-073/074/075 indiquent 16–18 HL. La main régulière de 16 H est cohérente avec l'enchère attendue dans les deux formulations ; le texte reste inchangé pour arbitrage ultérieur du barème exact. Aucun changement de convention ou de réponse.

## Contrôles effectués

- Lecture individuelle des mains, séquences, réponses et justifications ; référence V33 et fichier d'arbitrages consultés.
- Relecture des quatre fragments depuis GitHub, couverture de 188 IDs uniques ; statuts et invariants avant/après contrôlés.
- SHA-256 des IDs livrés identique à la référence. SHA-256 UTF-8 des couples ID + tabulation + texte avant, joints par LF sans LF final : 5b7455b5db507a076cff81685f028b2b5860ade4c546c3f8a4da14d8abe53059, identique au calcul local sur le catalogue V33.
- Concordance textuelle des enchères attendues : 186 explicites ; les deux textes conservés SEF-N068-1 et SEF-N080-3 indiquent implicitement Passe par insuffisance de force. Les 26 réponses 1SA concernées portent explicitement « non forcing ».
- Relecture du fichier consolidé depuis GitHub : 188 entrées uniques.
- Aucun champ de carte hors justification n'est proposé à modification ; aucun fichier de production ni moteur touché. Aucun test de parcours ou déploiement exécuté : intégration et recette globale réservées au coordinateur, conformément au contrat. Pas de nouvelle certification externe du SEF.

## Livraison

Branche audit/v35-l07, PR brouillon vers audit/v35-editorial. Aucun merge, aucune mise en production.

MISSION DÉFINITIVEMENT TERMINÉE : OUI
