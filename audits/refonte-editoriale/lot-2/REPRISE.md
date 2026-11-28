# REPRISE — M3, refonte éditoriale lot 2 (#580)

- Contrat : #577 ; branche `editorial/20261128-lot-2` ; base figée `792e0e31c26b291649e5e45f065bb828a9abd191`.
- Périmètre : tri lexical par code units des 3 000 IDs uniques, rangs 601–1200 inclus, de `SEF-N119-2` à `SEF-Q685-A-056`.
- Source : `quizz.html` à la base, blob `84419daf6f05faf51e3e93a14e72b67d1f2a78cd`. Fiche S1 V5 retrouvée dans la bibliothèque ; style descriptif et concis conforme aux exemples du contrat.
- Livrable : `audits/refonte-editoriale/lot-2.json`, JSON `byId` avec `oldExplain` et `newExplain` (champ source `explain`). Tous les IDs traités sont dans ce patch. Aucune application au catalogue.
- Passes éditoriales individuelles : 601–680, 681–760, 761–840, 841–920, 921–1000, 1001–1080, 1081–1140, 1141–1200 ; dernière passe de contrôle : explicitation de deux décisions Passe. Aucun remplacement automatique générique.

## Bilan chiffré

- 600/600 justifications reformulées, 600 IDs distincts, 0 restant.
- 103055 → 65891 caractères (longueur JS), réduction 36.1 %. 578 plus courtes, 1 de même longueur, 21 un peu plus longues pour rendre la règle explicite.
- Répartition par thème du catalogue : red: 47, second: 32, ouv: 84, majeur: 29, sa: 71, multilandy: 13, michaels: 13, drury: 18, stayman: 27, mineur: 37, chelem: 34, rubensohl: 13, reponse_inter: 14, reveil: 9, intervenir: 19, apres_inter: 34, barrage: 16, forcing: 24, apres_fit: 17, roudi: 20, contre: 16, fortes: 13.
- Seuils H/HL/HLD, longueurs, statuts forcing, conventions et circonstances compétitives conservés selon le corrigé figé. Pas d'arbitrage de système : le corpus source garde ses conventions, notamment 1M–1SA non forcing lorsque cette hypothèse est explicitée.

## Contrôles effectivement exécutés

1. Lecture du blob du catalogue, extraction JSON, vérification 3 000 IDs distincts.
2. Recalcul du tri lexical et comparaison exacte des 600 clés dans l'ordre attendu ; aucun hors lot ni manquant.
3. Vérification des champs du patch, égalité exacte des anciennes explications avec la source, nouvelles non vides et différentes. Présence de l'enchère corrigée dans chaque nouveau texte (contrôle indicatif, non preuve de conformité SEF).
4. Application virtuelle dans une copie du catalogue : 600 changements de `explain`, 0 changement de réponse et 0 changement de tout autre champ, sur les 3 000 QCM.
5. Comparaison Git base–branche avant ce bilan : seul `audits/refonte-editoriale/lot-2.json` ajouté, aucune divergence de base. Les tests de parcours et la CI de publication n'ont pas été lancés : aucun moteur ni catalogue modifié. Contrôles JS exécutés sur les données effectivement lues depuis GitHub, non une suite de tests du dépôt.

## Reprise / intégration

Lot 2 terminé, aucun ID à traiter. PR brouillon vers main, sans fusion ; la mission d'harmonisation applique les patches après vérification de leur base et de leur ancien texte. Le format est un choix explicite de livraison, à harmoniser si nécessaire avec les autres lots. Ne pas modifier le moteur ou les réponses à l'intégration.
