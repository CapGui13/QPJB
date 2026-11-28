# REPRISE — M2 / lot éditorial 1

## État : terminé pour le périmètre M2
- Contrat : #577 ; mission : #579.
- Branche : `editorial/20261128-lot-1`.
- Base commune figée : `792e0e31c26b291649e5e45f065bb828a9abd191`.
- Catalogue : `quizz.html`, blob `84419daf6f05faf51e3e93a14e72b67d1f2a78cd`.
- Référence éditoriale : QPJB-seance-1-v5.html, tableau `revisedExplanations` (fiche utilisateur de la bibliothèque).
- Périmètre : rangs lexicaux 1–600 inclus, comparaison des code units JS (pas de localeCompare), de SEF-001-1 à SEF-N118-1.
- Livraison : [lot-1.json](../lot-1.json), objet indexé par ID, chaque entrée contenant exactement `oldExplain` et `newExplain`. Les 600 IDs traités sont les clés de ce fichier.
- Dernier commit de patch : `1177c868a416a3d9fccd51c8ea738e1911df7290` ; blob du patch : `ed6ab58d2e0e9afc25e55325d2441f48ccf65212`.

## Travail éditorial
Lecture de chacune des 600 justifications et de sa réponse associée, reformulation individuelle en 12 passes commitées. Style V5 : constat de force/distribution, règle pertinente, conséquence ; suppression des apostrophes systématiques à l'élève, des rappels redondants et des conclusions répétées. Les exemples élémentaires sont courts ; les cas conventionnels conservent les conditions, seuils, forcing, différences de séquence et exceptions utiles. Les accords particuliers explicitement présents dans le catalogue ont été conservés sans les présenter comme universels. Il s'agit d'une refonte éditoriale, pas d'un nouvel audit indépendant du SEF ni d'une modification du système. En particulier, les explications relatives au 1SA sur majeure restent alignées sur le catalogue figé (non forcing en SEF), et non sur une éventuelle convention personnelle. Ne pas modifier mains, contextes, réponses, choix, identifiants ou moteur.

## Contrôles effectivement exécutés
Après relecture du patch commité depuis GitHub et extraction du catalogue JSON source :
- Catalogue source : 3000 QCM, 3000 IDs distincts.
- Patch : 600 clés, ordre identique aux 600 premiers IDs triés ; zéro ID absent, zéro ID hors périmètre.
- Les 600 anciennes explications sont strictement égales aux valeurs source ; les nouvelles sont non vides et différentes des anciennes. Chaque entrée contient uniquement les deux champs documentés.
- Application simulée par ID sur une copie en mémoire des 3000 QCM : 600 champs explain modifiés, zéro différence de tout autre champ (comparaison JSON des objets sans explain), 2400 QCM inchangés.
- Blob de quizz.html sur la branche identique au blob de base ; comparaison GitHub base/branche avant ajout de ce rapport : uniquement le patch JSON, 12 commits.
- 600/600 justifications plus courtes ; 25 923 → 13 952 mots (comptage par séparation d'espaces, -46,2 %), 145 699 → 75 714 caractères JS (-48,0 %).
- Aucun test navigateur/moteur exécuté : le patch est un livrable non intégré, le code d'exécution n'a pas changé. Les vérifications pédagogiques sont des relectures éditoriales et non une preuve automatisée de conformité SEF.

## Reprise / intégration
Rien à reprendre pour la production du lot. PR brouillon [#586](https://github.com/CapGui13/QPJB/pull/586) ouverte sur main ; aucune fusion. L'intégrateur M7 devra comparer les anciennes valeurs à la base commune, contrôler l'absence de recouvrement des cinq lots, résoudre la priorité des corrections S1 validées en M1, appliquer les nouvelles valeurs puis exécuter les tests du moteur et de l'interface. Ce REPRISE.md est isolé dans le sous-dossier lot-1 pour éviter les conflits avec les autres missions.

MISSION DÉFINITIVEMENT TERMINÉE : OUI (périmètre M2, PR brouillon ouverte).
