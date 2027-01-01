# QPJB — maniements libres et cohérence des sièges, 1 janvier 2027

Base exacte : `d113e474771bcb311f681667ff5144f9f2fa533b` (catalogue seul après #772).
Périmètre : entraînement classique, plans libres. Aucun ajout ou retrait
d'exercice, aucune modification des cartes, énoncés, IDs, ordre, choix,
indices de QCM, moteur du parcours ou données de progression.

## 1. Audit et preuves de maniements

Les 14 maniements libres ont été relus. Pour les huit objectifs explicites
ou directement établis par le corrigé, les départs ont été comparés au solveur
exact Maniements, moteur SHA256
`26bf4ce563e871f700f0e56a6d8eba78956af793bf81e9dcc4b5cc45fd39780e`.
Les six autres n'imposent pas de seuil numérique unique ; leurs conseils
conditionnels ont été examinés pour des objectifs réalisables, sans leur
inventer de réponse officielle. Le calcul du départ seul ne certifie pas
une continuation.

Cinq plans sont précisés. `tests/training-open-maniements-proof.py`
certifie séparément les politiques sur 544 allocations (sept teneurs,
huit politiques dont la ligne historique et sa correction), poids exacts,
toutes les cartes adverses légales et communications extérieures libres.
La politique ne connaît que les deux mains alliées et les observations.

| Source | Teneur Nord / Sud | Objectif | Probabilité exacte | Modification |
|---|---|---:|---:|---|
| BH91, exercice 1 | AD102 / R53 | 4 | 1961/3220 = 60,90 % (au lieu de 871/1610 = 54,10 %) | Tirer R et A en préservant D-10; si Est a défaussé sur les deux premiers tours, impasse contre V resté dehors. Sinon encaisser D. |
| BH80 | AV42 / R65 | 3 | 2481/3220 = 77,05 % | Si Dame intercalée par Ouest, mettre le 4, conserver V. |
| BH132, exercice 1 | ARV5 / 1042 | 4 | 13/46 = 28,26 % | Si D tombe tôt, préserver le 10 pour réaliser une levée séparée; couvrir D si intercalée. |
| BH79 | AD63 / V742 | 4 | 78/575 = 13,57 % | Réussite exacte de cette politique : R second en Ouest. |
| BH88 | AR102 / 643 | 4 | 286/4025 = 7,11 % | Double impasse, D/V ensemble en Ouest, résidu 3–3. |
| BH91, exercice 2 | AD102 / R5 | 4 | 2032/4025 = 50,48 % | Déjà correct, conservé. |
| BH132, exercice 2 | ARV109 / 42 | 5 | 1391/3220 = 43,20 % | Déjà correct, conservé. |

BH91-1 : le jeu de trois honneurs avait perdu les cas de Valet cinquième
ou sixième en Ouest, mentionnés dans le corrigé source. Le nouveau plan les
récupère, soit +6,80 points sans modifier l'énoncé. Le calcul suppose une
répartition a priori et toutes les communications nécessaires. Les
conditions et valeurs des autres plans restent distinctes des exemples
de cartes adverses figurant au corrigé.

Sources : page 2 des cinq couples de PDF de l'archive privée du propriétaire
`BridgeHebdo_originaux_2026-10-23.zip`, dont SHA256
`1f24c365ad701b1ed2513df2750b89af7e91b94a8f382e40cbc5e846d395f07d`.
Énoncés contrôlés visuellement, solutions lues localement. Fichiers
identifiés par numéro, SHA256 sujet puis corrigé :

- BH79 : 5072678263d5cf1882f0146ee047efe1c0e868e43f9983989ab477ea092afd21 / 3ef73466d3e1b5548b71a997e82bc8f2d1aa53ef035c536d112f552dfbc9f3ef
- BH80 : e414f55888aa62ad09aff832afb1bbfac43aad15cd5f31b08e82edd59a007e64 / 4feb2ce60ff4dc3584582caba57f5ac2edda423d0c4277538e638e956b3178dd
- BH88 : 4a45e5f17461818541b961ece609c186a64ec5924c84895ff2413dee30e1ddfc / 674d6058759e9cf6e4e896b789b59e70331128bc1af291e111a13e23dbe17380
- BH91 : 1f54533887fd9f0f50a6fb3c5a19fa66a313958531b146584b0f3d22892d9b36 / c2c524cb64abb50809c990141c50ef76883836a51e05822d8a8789167996d387
- BH132 : 9eab7cf573674f8a8647ef7d8f951cd3bda937b8db0efbcf2dd7ba6d785a9dff / ea7ef866315d7384fd11ffc635bc8d8d08210db926ec0e2ce87819890a331e61

Aucun PDF n'est ajouté au dépôt. Le corrigé est une rédaction pédagogique
nouvelle et non une transcription du texte source.

## 2. Contrôle du rendu des plans libres

104 exercices libres de l'ancien corpus : 102 diagrammes, 2 fac-similés
de secours, 196 mains visibles et 38 mains partielles justifiées.
Aucun doublon de carte, aucune main de plus de 13 cartes. 74 enchères
à sièges explicites et exploitables, corrélées au déclarant et à
l'entame ; une seule contradiction dans les sources : JC-013.
La capture de l'énoncé dans le dépôt (`entrainement/assets/JC-013.webp`)
montre Nord premier annonceur à Trèfle mais Ouest entame. Le raisonnement
et le dessin font jouer Sud avec Nord au mort. La séquence et la donne
sont conservées sans invention ; un avertissement visible avant réponse
explique l'incohérence et indique de suivre le diagramme.

`tests/training-open-maniements-audit.cjs` est appelé par le contrôle
d'intégrité et protège cette distinction.

## 3. Recette

36 vues A/B réelles Chromium, six exercices (cinq corrigés, JC-013), trois
largeurs 320/375/1366 px. Mains, énoncés, enchères et entame identiques ;
note JC-013 visible seulement dans le candidat, analyses nouvelles visibles,
réussite/échec auto-évalué et sauvegarde identiques ; aucun débordement,
aucune erreur JS. Recette `tests/training-open-maniements-browser.cjs`
sur deux archives distinctes. Pas de test physique iPhone.
Contrôles mécaniques, split, recette smoke et historique sans régression ;
la validation distante DOMAINS/Chromium/WebKit et FULL du commit exact
reste obligatoire avant fusion et publication.
