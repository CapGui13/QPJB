# Révision automatique V3 : cibler le critère de décision 

Base vérifiée : cf40d549150eaa8ae74152cef4d1b2225ce34733 (QPJB classique).
Candidat local, pas de publication à ce stade. Le parcours et ses 780 cartes,
toutes les bonnes réponses, l'interface, le seuil, la longueur des lots,
l'espacement des analogues et les commandes restent inchangés.

## Constat
La carte des notions V2 regroupe des critères parfois trop larges. Par
exemple, SEF-N119-2 (18 H réguliers, redemande à 2SA) pouvait être précédée de
SEF-V410-004 (13 H, six Carreaux, répétition à 2♦). Les deux mains se
situent dans une même famille de redemandes, mais demandent principalement
des décisions distinctes. Dans le parcours V3 candidat, une autre main
régulière (SEF-Q685-A-100, redemande à 1SA avec 13 H) fait retravailler le
choix de zone avant le retour à l'exercice initial.

## Portée
Relecture sur quatre notions larges : redemandes naturelles, réponse à
l'ouverture mineure, réponse à l'ouverture majeure, et réponse à
2♦ forcing de manche. 35 cartes déjà cartographiées et 8 cartes du
programme jusque-là non cartographiées, 12 sous-critères relus. Les
critères anciens non concernés restent identiques. Une variante à contexte
explicite de cotation et deux variantes locales sont laissées de côté.
Les huit nouvelles cartes ont une main distincte à permutation des couleurs
près, une séquence de contexte normalisé identique et une justification
cohérente avec le sous-critère relu. Aucune carte nouvelle, jamais vue,
retirée du programme, ni correction ajoutée.

Les lots historiques exacts, V1 et V2 sont rejoués par leurs sélecteurs
inchangés. Le marqueur concept-v3 est réservé aux nouveaux lots ciblés ;
les lots sans analogue restent exacts et sans marqueur. Même nombre de
questions, deux items intercalaires/analogue, maximum trois analogues,
progression et rattrapage de l'erreur source inchangés.

## Mesures
- À l'introduction des cartes, sur les quatre notions relues : 109
  possibilités de paires V2, dont 34 relevant du même critère plus fin.
  Une paire de critères différents peut être un contraste utile ; ce n'est
  pas une erreur de corrigé ni une preuve d'inefficacité.
- 20 historiques synthétiques à progression identique entre V2/V3 :
  1005→1016 analogues retenus au total ; sur les notions relues, 29→121
  analogues du même sous-critère et 77→0 paires mêlant les sous-critères.
  67 analogues impliquant une carte nouvellement cartographiée.
  Ce sont des mesures de sélection, pas un taux de réussite des élèves.
- 468 historiques réels simulés par le moteur, 435 états avec retour
  sur erreur, 383 lots V2 historiques relus, 383 nouveaux V3 validés,
  52 replis exacts, 756 paires, 435 états actifs et terminés validés
  par le moteur et l'adaptateur de sauvegarde global. Manipulations
  de marqueur et ordre rejetées, succès de l'analogue puis saut de
  la source ne valide pas l'erreur source.
- Chromium local 1280×800 / 375×667 : A/B du site construit à partir
  de la version publique exacte, retour sur erreur et restauration
  intégrale de la progression, lot de cinq cartes, boutons et absence
  d'indices identiques, fallback de dix cartes, 0 erreur JS remontée.
  Les images décoratives du site n'étaient pas toutes présentes dans le
  serveur local de recette. Pas de test physique iPhone/WebKit local.
- Avant publication : compiler le dépôt complet, vérifier SRI et les
  deux archives V55, actualiser la revue des empreintes, exécuter les
  nouvelles recettes versionnées et les contrôles requis du dépôt
  (Chromium/WebKit, FULL manuel), puis contrôler Pages. Ne pas modifier
  les workflows ni retirer des tests pour contourner les contrôles.

Sources de la carte revue : docs/concept-v3-review.json et
scripts/qpjb-concept-policy-v3.cjs. Les deux copies du sélecteur sont
identiques. Une restauration vers une version antérieure doit conserver
les lecteurs V3, au même titre que les lecteurs V1/V2.
