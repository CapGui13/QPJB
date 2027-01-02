# QPJB — défilement du corrigé mobile après l'animation

Base vérifiée `0c7d3610ab2df0d3f156c3ada7d6a582edf27a57`, successeur
catalogue/site-version seul de la publication #777 (`f8069018cf45da4449d4625c1eee2597a7478f5a`).

## Diagnostic réel
Le run principal #777, `53283565185`, avait échoué dans WebKit sur
`training-bidding-unified.cjs:466` (position du corrigé après le clic sur
1♥ dans EN-1m-001), bien qu'une relance intégrale ait réussi. La relance
ciblée préalable n'avait pas exécuté le test (archive suffixée par
`run_attempt` absente). Le défaut était donc à reproduire, pas à masquer.

Sur l'archive publique exacte, en Chromium mobile simulé (iPhone SE et
Pixel 7), 14 échecs de positionnement sur 18 ouvertures fraîches, y compris
à vitesse CPU normale et sous ralentissement 4×/8× (mesure de stress,
pas un benchmark de téléphone). Le timer de 290 ms est parti alors que
la transition CSS de grille de 280 ms, déclenchée au frame suivant, était
encore incomplète. Exemple iPhone SE à vitesse normale : hauteur du
bloc de réponse 232,30 px sur 329,14 px, document 797 px pour 649 px
visibles ; défilement bloqué à 148 px au lieu de 245 px, bas de correction
à 663,81 px derrière la barre de navigation située à 582 px. Le navigateur
ne poursuit pas ce défilement automatiquement à la fin de l'animation.

## Correction minimale
Conserver le QCM, l'ouverture progressive, le défilement doux, les boutons
fixés en bas et les délais habituels. Au moment du défilement automatique,
si l'ouverture a été demandée mais que le bloc reste fermé ou que le
contenu est encore rogné (`scrollHeight > clientHeight + 1`), attendre le
rendu effectivement déplié, puis recalculer la géométrie. La vérification
est bornée (1800 ms) ; elle cesse dès une nouvelle interaction, navigation,
fermeture de réponse ou nouveau calcul, avec la même logique d'annulation
préexistante. Aucun changement de geste de l'élève, de focus, de score,
de contenu ni de stockage. Pas de modification des délais/conditions des
anciens tests pour leur faire accepter un résultat incorrect.

## Recette ciblée
La nouvelle vérification exercée depuis `training-bidding-unified.cjs`
suspend **la véritable transition CSS** à 100 ms dans le navigateur,
puis la reprend après 500 ms. Le test échoue sur V777 (Chromium et WebKit) :
un appel de défilement pendant le rognage, 125/329 px. Le candidat réussit
sur les deux moteurs : aucun appel pendant le rognage, un seul après
329/329 px, corrigé entièrement accessible au-dessus du pied. Une pression
sur la question annule le défilement automatisé en attente, aucun saut
ultérieur. Le test exige le même ancrage de navigation et une seule
tentative/historique enregistrée. Les vérifications mobiles précédentes
restent intégralement exécutées. Le WebKit local 26.5 a été exécuté avec
bibliothèques Debian extraites localement (aucune installation système, ni
service payant). Pas d'essai physique sur iPhone/Android.

Deux archives 266 fichiers : seuls `entrainement/training-app.js`,
`service-worker.js` et `site-version.json` diffèrent ; round-trip V55 exact,
DUP 17 séances/121 donnes, données des exercices, choix, progression, SDE
et ressources publiques inchangés. Training smoke 414 et intégrité carte
verts. L'ancien `quizz-integrity.cjs` de l'édition historique échoue sur la
base **et** le candidat au même contexte `SEF-V4-082-1` ; il n'est pas
l'oracle du catalogue vivant (AGENTS.md). Aucun changement de ce test, du
quiz ni du workflow. Les contrôles de recette vivante et les verdicts
requis restent impératifs.

### Mesure A/B complète

La même sonde locale `tests/training-mobile-feedback-scroll-stress.cjs`
(18 ouvertures fraîches, trois essais par appareil simulé et niveau CPU)
passe de 14 échecs à **0/18**, sans dégrader la navigation : à CPU normal
3/6 échecs avant, 0/6 après ; CPU 4× 6/6 avant, 0/6 après ; CPU 8× 5/6 avant,
0/6 après. Sur les 18 résultats du candidat l'appel est unique, et la
hauteur de réponse au moment de l'appel est au plus à 0,5 px de sa hauteur
finale. Ce sont des contrôles de géométrie, pas des mesures de temps de
réponse des appareils physiques.

La recette unifiée intégrale Chromium locale est verte : 730 rendus en
1280 et 390 px, clavier libre, historique, classement, reprise hors ligne,
contrastes PBN/carte, navigation iPhone SE et Pixel 7, transition retardée
et annulation, BH31, 235 exercices carte en 1920 et 320 px.

La recette intégrale WebKit locale a été interrompue au rechargement hors
ligne (`page.reload: WebKit encountered an internal error`, ligne 396),
après les 730 rendus et contrôles précédents. Une sonde indépendante du
rechargement hors ligne, avec préchauffage réussi sur 2 archives isolées,
reproduit **exactement la même erreur sur la base et le candidat** avec
ce WebKit local. Le test ciblé WebKit de transition/cancellation est vert.
La recette intégrale WebKit locale n'est donc pas annoncée verte ; le
WebKit du CI épinglé (déjà réussi sur la base #777), DOMAINS et FULL,
reste une condition stricte de fusion/publication. Aucune assertion
n'a été assouplie pour contourner cette limite locale.

### Précision de la recette PR #778

La première CI (53290306434) a validé Chromium, le contrôle mobile ciblé,
les deux navigations mobiles existantes en WebKit et le défilement différé
jusqu'à 329/329 px. Une assertion de la **nouvelle fixture** mesurait
cependant le pied à `h=481, top=414, bottom=481` avant le traitement par
la page mère de `qpjb-training-view`, puis à `h=649, top=582, bottom=649`
une fois la barre de liste masquée. Les +168 px du pied correspondent
exactement au redimensionnement de l'iframe ; elle était toujours ancrée.
La fixture attend maintenant l'état quiz confirmé de la page mère et
la hauteur effective du workspace (viewport moins padding), puis vérifie
explicitement que la hauteur ET la position du pied demeurent les mêmes.
Les assertions précédentes (non-rognage, unique scroll, annulation,
position du corrigé, sauvegarde) sont conservées. Aucun changement de
code public ou de workflow dans cette précision de recette.
La préparation attend aussi l'activation réelle de l'iframe préchargée
avant de demander le thème : le rendu de la liste de thèmes peut précéder
le message de sélection de la page mère. Cette synchronisation évite un
reset de navigation pendant l'installation de la fixture ; l'entrée de
l'élève et les assertions de résultat ne sont pas modifiées.
Les deux tests ciblés complets avec ces synchronisations passent localement
(Chromium 131 et WebKit 26.5) : les deux essais finissent à h=649, pied
582–649 px, réussite et annulation ; l'ouverture rognée reste à 125/329 px
sans appel et le défilement autorisé se fait à 329/329 px. Une tentative et
une entrée d'historique, aucune erreur JS. Le runtime de l'archive
266 fichiers et les deux empreintes publiques restent exactement ceux
du candidat initial. La CI sur le nouveau SHA reste requise.
