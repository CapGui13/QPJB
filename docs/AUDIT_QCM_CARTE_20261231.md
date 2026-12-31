# QPJB classique — audit du jeu de la carte, 31 décembre 2026

Base exacte : `427d8fef10ab637e63131365e2ebe0bb59e01c5a`, enfant
de `0c2e0dda561ae10a5ec638370e2d1a11fb099c68` ne modifiant que
site-version.json. Aucun changement de programme du Quiz SEF, de stockage,
de données historiques, de QPJB2 ou de QPJB Assistant.

## 1. Ne pas donner un indice par l'ordre des choix

Sur les 84 QCM de carte de l'entraînement, 48 ont quatre propositions
textuelles (hors cartes/sièges). La bonne réponse se situe dans les
deux premières options dans 46 cas sur 48, soit **95,8 %**, et jamais dans
la quatrième : distribution 22/24/2/0. Cinq thèmes (plan de jeu, défense,
impasses, communications, maniements) sont touchés. Les 36 autres QCM
(choix de carte ou de siège, choix à deux ou trois modalités) restent dans
l'ordre source. Les 104 questions ouvertes et les 47 originaux libres
restent également inchangés.

Le nouveau rendu mélange uniquement les quatre propositions textuelles au
début de la visite, par Fisher-Yates, indépendamment de la bonne réponse.
L'ordre reste stable pendant la réflexion, les corrections, le rendu et
Précédent/Suivant ; il est renouvelé lors d'une nouvelle visite depuis une
liste ou une nouvelle série. Les indices d'origine servent toujours aux
clics, aux indications après erreur, à la validation au premier choix et
au stockage. Aucune migration et aucun ajout de données persistantes. Les
alternatives commentées suivent l'ordre affiché durant cette visite.

30 des 48 bonnes propositions sont également les plus longues à elles
seules. C'est un signal de revue rédactionnelle ultérieure, pas la preuve
que ces textes sont incorrects : ne pas allonger artificiellement les
distracteurs ni raccourcir un bon plan au prix d'une perte pédagogique.

## 2. Vérifier les maniements, pas uniquement les cartes et leurs indices

Les 16 QCM du thème maniements ont été examinés avec le TargetSolver local
exact du projet Maniements V111 : tous les départs conseillés sont parmi
les meilleurs si l'objectif de levées du prompt est retenu (à défaut,
la longueur de la main la plus longue), en conditionnant les cas 4–2 au
partage énoncé. Ce contrôle du départ seul ne certifie pas la suite.

Cinq explications ont été ajustées, sans changement de bonne réponse :

| ID | Teneur (Nord / Sud) | Correction | Probabilité exacte |
|---|---|---|---:|
| JC-BH-024-Q01 | RDV2 / 543 | As placé en Ouest, **quelle que soit la longueur**, ou partage 3–3 ; 3 levées | 1091/1610 |
| JC-BH-024-Q02 | D542 / RV3 | As sec ou second en Est, ou partage 3–3 ; 3 levées | 1443/3220 |
| JC-BH-024-Q03 | A543 / DV2 | Roi placé en Est, **quelle que soit la longueur**, ou partage 3–3 ; 3 levées | 1091/1610 |
| JC-BH-036-Q01 | ARV1086 / 975 | à 9 cartes : adapter après chicane d'Est, impasse(s) vers V-10 ; 6 levées | 333/575 |
| JC-BH-036-Q03 | AD64 / R102 | si Ouest défausse sur l'As, impasse vers R-10 ; sinon jeu en tête ; 4 levées | 883/1610 |

Le dernier cas est une réelle perte de chance du conseil ancien : le jeu
en tête seul gagne 871/1610, le cas supplémentaire (six cartes en Est)
vaut 12/1610, soit +0,745 point. La première proposition a donc été
précisée (« normalement ») ; son indice 0 est identique. Pour les quatre
autres exercices, seules les explications sont modifiées.

Le script indépendant `tests/training-card-maniements-proof.py` reproduit
les politiques décrites en explorant **272 répartitions**, adversaires
libres de jouer toutes les cartes légales. Toute décision du déclarant
dépend exclusivement des deux mains alliées et des observations publiques.
Comparaison exacte des masques de succès et probabilités avec le solveur
Maniements ; aucune dépendance nouvelle en production. Les 638 enchères
et les 188 cartes du corpus brut gardent leurs IDs, mains, clés de
réponse et ordre ; le fichier source et son découpage sont synchronisés.

## 3. Recette

`tests/training-card-choice-order.cjs` ouvre l'accueil puis l'entraînement
carte sur deux versions distinctes, dans le vrai iframe. Pour les 84 QCM,
vérifie l'identité des indices/choix, les corrections et la progression
en choisissant fausse puis bonne réponse, la stabilité au rendu et à
la reprise de questions. Les quatre positions sont accessibles au cours
de 600 nouveaux mélanges indépendants, pour chaque option du témoin.
Serveurs locaux à /QPJB/ : BASE_URL et CANDIDATE_URL configurables, CHROMIUM,
NODE_PATH ; BROWSER=webkit si disponible. Pas de test physique iPhone.

`node scripts/split_training_data.cjs --check` et
`node tests/training-card-integrity.cjs` : verts.
La recette réglementaire de domaine Chromium/WebKit reste exigée sur
le SHA exact du candidat avant fusion ; ne pas publier sans accord GC.
