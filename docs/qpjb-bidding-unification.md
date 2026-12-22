# QPJB — revue des enchères Bridge Hebdo / Bridge & Mois

Base : 951b768ca1f7e21846a9cb2b9170c20fdbd17a51. Périmètre exact : 730 exercices présents dans le catalogue (592 BH dont 92 libres originaux ; 138 BM). Aucune modification du jeu de la carte, du dépôt GitHub, du stockage de progression ou de production.

## Méthode et couverture
- 326 PDF originaux de deux archives privées, référencés avec leur nom et empreinte. Les sources 140 BH et 23 BM comprennent sujet et solution.
- Toutes les 730 entrées ont été comparées à leur source et les explications relues individuellement par quatre revues indépendantes, consolidées ici. Le relevé par ID distingue vérification textuelle, concordance automatique des champs et inspection visuelle. Les concordances de l'extraction ont été utilisées pour les champs ordinaires ; les écarts et formats irréguliers ont exigé une lecture des pages/extraits. 83 cas font partie de passes visuelles explicitement classées comme telles (voir statuts) ; ce n'est pas une visualisation exhaustive de 326 PDF.
- Les cartes et enchères du sujet priment sauf coquille démontrée et convention explicitement assumée. Les éventuels écarts du corrigé restent dans le rapport technique, pas dans la leçon. Les ambiguïtés ne sont pas transformées en réponse unique artificielle.
- 707 énoncés neutres, 23 questions spécifiques (reconnaissance de mains, fit, séquence, forcing). 181 explications réécrites, 88 contextes explicites, 37 cas à plusieurs enchères acceptables, 15 listes de choix corrigées, 35 cas signalés ambigus. Toutes les clés d'ID historiques sont conservées.
- 5 exercices de paire : séquences des BH001 (1SA–2SA–3SA), BH004-2 (1SA–2♣–2♠–3SA), BH005 (1♥–1♠–2♥–3♥–4♥), et les deux enchères manquantes BH004-1 (2♠ puis 4♠) exactes.
- Détection des vulnérabilités explicites textuelles ET colorées ; notamment BM9 (1 à 5 personne, 6 EO), BM12 (1–2 EO, 3–4 tous, 5–6 personne), BH103,112,113-06,129-06, et 110/121/138 reconnaissance. Suppression des vulnérabilités inventées de BH078-05,129-03,140-06. Les contextes de convention ne donnent pas la réponse.

## Arbitrages ciblés (sources divergentes)
- EN-1sa-011 et EN-2sa-005 : enchère source naturelle 3♠/3♥, réponse QPJB 3♥/3♠ légitime en chassé-croisé. La convention annoncée est nécessaire ; on ne mélange pas deux systèmes dans une même notation.
- EN-2sa-006 : 4SA imprimé vs 5SA quantitatif correct (16 H face 20–21 H, 36–37 H ; 4SA peut être passé et manquer le petit chelem). Correction de coquille Stayman source et conservation de 5SA.
- EN-suite-repondant-003 : 6♠ imprimé ; 5♥ contrôle et 6♠ au poids recevables, priorité au contrôle.
- EN-BH-077-04 : 6♥ imprimé ; 3♥ forcing puis exploration ou 6♥ au poids recevables.
- EN-BH-090-06 : 6♠ imprimé ; 4SA Blackwood et 6♠ au poids recevables.
- EN-BH-115-06 : 4♥ imprimé sans chassé-croisé, 4♠ avec chassé-croisé explicite ; pas de mélange des systèmes.
- EN-redemande-021 : nouvel écart pédagogique. 4♠ imprimé, mais 15 H + 1 L + 2 D = 18 HLD ; le barème défini par les mêmes sources impose 3♠ (17–19 HLD) plutôt que 4♠ (20–23 HLD). Le choix 3♠ est ajouté; 4♠ devient distracteur. Le résultat déjà enregistré demeure inchangé et n'est pas rétroactivement recalculé.
- EN-redemande-006 et EN-redemande-033 : ouverture mineure imprimée incohérente avec les cartes et la meilleure mineure. Correction du seul appel d'ouverture, réponse attendue conservée. EN-BH-133-01 : sujet 1♦–1♥, solution 1♦–1♠ ; restitution du sujet et réponse 1SA inchangée.
- EN-1m-003, EN-redemande-014, SRC-BH-126-S01-03 et plusieurs autres : différences de cartes sujet/corrigé ; conservation de la main du sujet, explication cohérente, réponse stable.
- EN-BH-078-05 : 4♠ conforme à la loi des levées totales avec 10 atouts. Sans vulnérabilité connue, Passe défendable ; pas de fausse certitude de sacrifice rentable.
- Les sujets BH085,116,119,120 posent aussi une question de forcing ou de zone. Traiter celle-ci dans la réflexion/correction sans ajouter une exigence de notation non prévue auparavant. Les exercices non importés (ex. BH103-06) ne sont pas ajoutés dans cette passe.

## Livraison et intégration
presentation-map.json : projection par ID ; explanation-overrides.json : explications révisées ; quatre rapports source individuels + statuts ; candidate.json/comparison.json pour reproduction et contrôle. Les archives privées originales restent séparées.

Contrôle structurel exécuté : validate_projection.py. Les 730 ID sont présents et uniques ; toutes mains projetées contiennent 13 cartes et aucun doublon de rang par couleur ; sièges cohérents avec les points d'interrogation ; toute alternative acceptée est accessible dans les choix ; aucune référence éditoriale interdite dans les analyses projetées. La recette de l'interface et de la progression appartient au lot d'intégration séparé. Aucun commit ni publication ici.

## Intégration de l'interface, 22 décembre 2026

La projection `entrainement/training-bidding-presentation.js` associe uniquement des données de présentation auditées aux ID immuables. Elle est chargée avec le mode enchères, ajoutée au cache hors ligne et à l'archive publique. Les quatre fichiers de données originaux restent octet pour octet identiques. Les décisions uniques sont présentées avec main sur quatre lignes et tableau ; les 92 fiches libres proposent le clavier bridge. Les classifications et questions de fit, mains et séquences multiples gardent leur sens. Les cas ambigus sont auto-évalués après explication au lieu d'imposer une fausse certitude. La nouvelle notation ne recalcule jamais les anciennes tentatives ; le résultat historique affiché est celui enregistré.

Intégration locale sur la version de fiabilité publiée (c20dd4431dea4b7c01348cf9ee2c5216fcd10614) : patch de l'interface puis delta de diagnostic vérifiés par SHA-256, aucune modification du jeu de la carte, de V55 ni des fichiers bruts. Chromium réel : 730/730 rendus en 1280 et 390 px, les 92 claviers, alternatives et ambiguïtés, cinq tâches de paire, anciens résultats et sauvegardes, hors-ligne. Diagnostics fonctionnels et hors ligne : chacun 139/139 originaux (92 enchères, 47 carte) sur 1649 et 390 px ; sauvegardes, migrations et export/restauration V55 réussis. Vérifications statiques : 413 checks du smoke, catalogue et split du training, intégrité, archive publique 264 fichiers, garde de publication. Les tests de navigateur avec Chromium et WebKit sont à exécuter sur GitHub ; les appareils physiques ne sont pas déclarés testés. Aucun succès distant annoncé avant son résultat.
