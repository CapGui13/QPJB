# Audit des 24 QCM d'entame, 1er janvier 2027

Base exacte : `725b480d985e67a684f26fd9497a0fe5d0ac496f`. Sources : les huit PDF sujet/corrigé, page 1, de l'archive privée du propriétaire `BridgeHebdo_originaux_2026-10-23.zip`. Les sujets ont été lus visuellement ; extraction textuelle confrontée aux corrigés. Pas de nouvelle enchère inventée et pas de requête à la FFB. Les 24 mains, les 96 propositions, toutes les réponses et leurs indices sont confirmés : rien n'est modifié dans ces champs. Les PDF ne sont pas publiés.

## Écarts et correction

- BH-021 et BH-023 : les 12 séquences étaient présentées avec « Positions non précisées dans le QCM » alors que les sujets donnent Sud, Ouest, Nord et Est. La table habituelle de QPJB affiche désormais les enchères réellement imprimées, y compris les passes et « Fin ». En particulier, BH-021-Q06 est compétitive : **Est** ouvre de 1♥, **Ouest** soutient à 2♥, Nord-Sud finissent à 5♣, ce qui justifie la défense raccourcissant les coupes. BH-021-Q05 : la séquence réelle 1♣ Nord – 1♦ Sud – 1♥ Nord – 1♠ Sud – 2♠ Nord – 4♠ Sud permet de lire la disposition des couleurs latérales. Ce n'est pas un barrage automatique.
- BH-034-Q05/06 : attribution exacte du Stayman et du Texas à Nord, réponse/rectification par Sud et contrat par la ligne. Le tableau lève l'ambiguïté du résumé « Sud–Nord ». Le Texas indique au moins cinq Piques de Nord, pas un doubleton certain en Sud. Les dix séquences déjà suffisamment précises restent affichées comme avant.
- 22 corrections rédactionnelles, toutes fondées sur ces situations : fausse « courte à Pique » (BH-020-Q05 a cinq cartes), fausse « courte à Cœur » (BH-023-Q02 a quatre cartes), égalité des longueurs rouges (BH-023-Q04), distinction V-10-9 / 9-8-7 et séquence intérieure D-10-9-8, les reprises à Cœur, pair-impair, intérêt de la levée naturelle d'atout plutôt qu'une coupe, principes de défense contre un chelem. Les formules absolues ont été évitées quand elles ne constituent pas une garantie. Les choix ne sont jamais présentés comme une certitude double-mort.

Autres thèmes, navigation, progression, index des réponses, choix, nombre d'exercices et moteur pédagogique intacts. Le jeu des 24 entames est un lot complet et non une extrapolation à des sujets non relus.

## Sources authentifiées

| BH | Sujet SHA256 | Corrigé SHA256 |
|--|--|--|
|20, 08/04/2022|03d56caf86ff8afb3e2dfdbf8d281fbdb52c59339d8114f0837ae765a37706cb|c63b4329df88298a1675acc42f0bc175cce50d5914b4c8092ecbf89dc8147019|
|21, 15/04/2022|ac7aa0e7d31d0ce29165103fbe192e34b46742036ecac6a308af339c629a18c9|118e1275a4a5b1a5af5f3016d8a89a532e0204af7b7532a756520fe4d4afa92f|
|23, 29/04/2022|dc4150ff7b8b807477aa0c54876e6b5483be8c8775532ce215f1365839717227|a8ee0b9976c0c0a49774e20663f06cfdfcd14fb378174bdb97f0d468c63e21e1|
|34, 28/10/2022|94754c7d51831875b4c3d649714ebba30b6c12a323beb84fe5b021975f24e455|b87fe748c7090ae8a8491c3249861247b2067e07f7ee9c2c38ca66771f12a6f7|

Les huit empreintes correspondent au registre de traçabilité H historique. Tests `training-lead-source.cjs` (intégré à integrity), `training-lead-source-browser.cjs` (A/B sur archive publique). Source maître et split synchronisés. Archive de base et candidate : 265 fichiers, seuls la présentation et les données de carte, le manifeste runtime et les métadonnées de version diffèrent ; les fichiers propres au Quiz V55 restent identiques. Les tests distants de publication restent obligatoires.

Recette réalisée : Chromium 320, 375 et 1366 px, 24 questions sur chacun des deux états (144 écrans) ; 14 tables exactes à chaque largeur candidate, aucune superposition ni débordement, zéro erreur JS. Mauvais puis bon choix, indices, état de sauvegarde et réponses strictement identiques en A/B. Le test ne remplace pas WebKit ni la recette FULL. Aucun iPhone physique testé.
