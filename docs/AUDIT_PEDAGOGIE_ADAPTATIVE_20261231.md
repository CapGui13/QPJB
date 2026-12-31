# QPJB classique — audit de la pédagogie adaptative, 31 décembre 2026

**Base vérifiée :** `d0fbe79c48061fa798455586578d8d042f6780b5` (dernier catalogue généré, enfant de la publication `e3a9a524431db4bac2c4fac74303dfcfe2e1e8f5`). Candidat non publié. Aucun changement de QPJB2.

## Ce qui se passe réellement

L'accueil ouvre directement `quizz-parcours-fixe-preview.html`, compilé depuis
`v55-src`. L'ancien moteur adaptatif V37 demeure consultable via les archives,
mais ne décide pas du parcours actuel.

| Surface | Règle actuelle | Conséquence |
|---|---|---|
| Parcours guidé | 65 séances, 13 révisions générales, 10 cartes par bloc ; 780 IDs distincts. Le rattrapage facultatif est ouvert à partir de cinq erreurs (ou en fin de parcours) et reprend les dix plus anciennes cartes par ID. | Retravaille la question précise mais ne teste pas le critère sur une autre main. |
| Quiz libre, séance intelligente progressive | Niveau suivant à partir de huit tentatives du niveau et 75 % de réussites autonomes ; priorité au niveau et aux IDs erronés, aidés, passés, nouveaux, puis validés, avec diversité des familles. | Adapte le niveau et la répétition des IDs, pas la notion associée à l'erreur. |
| Quiz libre, « À retravailler » | Questions précédemment vues, dernière réponse incorrecte ou aidée. | Retest précis, aucun transfert par notion. |
| Entraînement enchères/carte | Thèmes, difficulté, aléatoire : non faits avant vus ; à retravailler : non validés d'abord puis révisions à 30 jours. | Filtre pertinent pour l'auto-entraînement, mais pas de diagnostic fin. |

Les modules historiques de concepts et de remédiation contiennent déjà une
cartographie de notions et des critères de preuves ; ils sont distincts du
sélecteur fixe, qui ne les utilise pas pour le rattrapage. Une erreur isolée ne
prouve pas une lacune (clic, convention de paire, contexte mal lu, etc.). Une
bonne réponse mémorisée à la même question ne prouve pas davantage que le
joueur sait appliquer le principe à une autre main.

## Candidat guidé : un complément, pas une refonte

Conserver intégralement les 78 blocs, leurs mains, séquences, réponses,
explications et les commandes de révision classique. Lorsque des erreurs
existent et qu'une situation analogue est certifiée, ajouter le choix
**Travailler les notions**. Le lot facultatif compte au maximum 10 exercices :
un analogue déjà abordé, de difficulté égale ou moindre, puis la carte
source ; faire varier les notions avant de proposer une nouvelle paire
relative à la même notion. Les places restantes sont complétées par les
erreurs exactes. Sans analogue suffisamment vérifié, garder le bouton
existant uniquement. Aucun nouveau thème du programme n'est injecté à
l'avance et aucune ancienne variante retirée n'est ressuscitée.

La cartographie V1 est figée sur le programme courant : 477 IDs retrouvés
dans le référentiel existant avec réponse et contexte concordants, plus huit
ouvertures relues dans leur édition fixe. La normalisation homogénéise les
symboles majeurs/mineurs et les mentions de couleurs, et retire uniquement
les Passes adverses. Les égalités de contexte et de mains sont encodées
par des identifiants entiers sans collision, non des hachages. Un analogue
a la même notion et le même contexte normalisé mais une famille et une
main (même à permutation des couleurs près) différentes. Les cartes encore
en erreur ne sont pas choisies comme analogues. Aucun nouvel enseignement
ou diagnostic de cause n'est automatiquement attribué.

Couverture prudente : **485/780 (62,2 %) cartes** ont une notion cartographiée
dans **90 notions** ; 226 ont un autre cas admissible au plus tard au bloc
de leur introduction (avant exclusion des erreurs encore en attente), 255
en ont un à la fin du programme. Il ne faut donc pas promettre un analogue
pour toutes les erreurs. Les autres cartes conservent le rattrapage classique.
Élargir la couverture nécessite un travail éditorial sur les nouvelles
questions ou des paires explicitement certifiées, pas une simple recherche
de mots-clés. Ajouter des mains jamais vues nécessiterait de figer les
copies certifiées hors programme et leur compatibilité historique ; le
candidat utilise uniquement des cartes déjà rencontrées dans les blocs
effectivement réalisés.

Exemple réel séance 1 : les cinq premières questions ratées donnent
huit exercices, avec trois paires :
- `SEF-N023-1` (seuil d'ouverture, 6 H) → `SEF-EDITORIAL-S1-V5-07`
  (11 H réguliers) puis retest.
- `SEF-Q400-A-018` (majeure cinquième Cœur) → `SEF-006-1`
  (majeure cinquième Pique) puis retest.
- `SEF-N012-1` (meilleure mineure) → `SEF-PN26-M1-001`
  (égalité mineure 3–3) puis retest.
Les deux erreurs restantes sont retestées sans analogue artificiel.

## Progression, restauration et sécurité

Le stockage, ses clés et les notes de l'ancien parcours restent identiques.
Seuls les **nouveaux** lots choisis explicitement portent
`remedyPolicy:"concept-v1"`. Les historiques sans cette propriété
sont rejoués dans l'ancien ordre. Le nouveau tirage est recalculé
déterministement aussi à l'import et dans la sauvegarde globale ; un marqueur
inconnu ou incohérent est refusé. Les deux validateurs incluent le même
sélecteur figé (source `scripts/qpjb-concept-policy-v1.cjs` ; le test vérifie
l'identité des deux copies). Les versions archivées gardent leurs sélecteurs
d'origine. Une bonne réponse sur l'analogue ne valide jamais la carte
source ; une réponse autonome correcte à la source reste requise. Le
curseur du parcours fixe ne bouge pas. Export et reprise des lots partiels
sont pris en compte.

**Retour arrière :** toute sauvegarde antérieure reste lisible par le
candidat. Une version antérieure au sélecteur V1 ne sait pas valider un
nouveau lot mixte ; en cas de retour arrière après utilisation de cette
option, conserver au minimum le lecteur et validateur de la politique V1
ou fournir une migration explicitement validée. Ne jamais effacer les
nouveaux historiques pour rendre un ancien moteur compatible.

## Mesures et tests

- Cartographie : vérification mécanique de la réponse, du contexte de
  référence, de la difficulté, de l'équivalence de main, des IDs et familles ;
  huit ouvertures relues individuellement. Pas de modification des corrigés.
- 390 historiques simulés (5 profils sur les 78 blocs), 387 révisions
  éligibles dans ces scénarios d'erreurs accumulées, 1 917 paires de même
  notion et contexte certifiés, 1 170 équivalences des anciens historiques
  avec le moteur de base, 774 restaurations des lots ciblés (actifs et
  terminés) dans le moteur et la sauvegarde globale ; trois altérations
  rejetées par les deux validateurs. Les chiffres mesurent le comportement
  du logiciel, pas un effet pédagogique clinique ni un taux de réussite élève.
- Tests existants : navigation, résumé (quatre états), sauvegarde globale,
  anciennes positions et corrections de clés / corrigés sur les programmes
  historiques.
- Recette navigateur par l'accueil QPJB : sélection, réponse libre,
  interruption/rechargement, reprise du lot, fin automatique et retour,
  export global et restauration exacte, absence de débordement ; tests
  Chromium 1280×800 et 375×667, WebKit en émulation de même taille.
- Archive publique générée : 265 fichiers, seuls `index.html`,
  `qpjb-fixed-engine-v55.js`, `qpjb-progress-backup.js`,
  `quizz-parcours-fixe-preview.html`, le service worker dérivé et le fichier
  d'identité de version dérivé changent. **Aucune expression de stockage
  modifiée**, aucune donnée d'exercice, aucun workflow, aucun AGENTS.md.
  Aucun test physique iPhone.

## Prochaine décision (sans modification automatique)

Si le principe est validé, une seconde passe séparée peut étendre la même
remédiation au Quiz libre intelligent (mains vraiment inédites du même
référentiel) et à l'Entraînement. Distinguer « même notion », « même façon
d'appliquer dans une autre main » et « transfert à un contexte différent ».
Le jeu de la carte nécessite sa propre nomenclature pédagogique (entame,
communications, plan, défense, maniement, etc.) : des thèmes généraux ne
sont pas un diagnostic suffisamment fin. Aucune modification de ces surfaces
n'est incluse ici.
