# Enchères : explications des choix après accord d'un fit majeur

Base `97750b7576ace144ff8eb71125edbe61859bbe81`.

## Le document d'origine et le rendu élève ne sont pas la même chose

Le corpus brut garde l'historique de l'import. La projection de décembre
`entrainement/training-bidding-presentation.js` corrige ou masque certaines
données avant notation, et peut préciser les notes affichées. Voir
[qpjb-bidding-unification.md](qpjb-bidding-unification.md). Avant toute décision,
contrôler le rendu réellement actif et non seulement D.bidding.

Les Texas sur 2SA de B19 sont déjà cohérents dans cette projection :
EN-2sa-001 attend 4♠ et la rectification est décrite comme fittée ;
EN-2sa-003 est compatible avec les huit atouts déjà connus, 4 H + 2 D.
Le L de la couleur devenue atout n'est pas ajouté en QPJB. EN-BH-025-01
accepte aussi 3♦ et décrit le choix pratique de 4♥. EN-redemande-021
attend 3♠ pour 18 HLD, non 4♠ du document historique. Les 2 510 propositions
sélectionnables des 638 QCM ont été contrôlées :
aucune enchère naturelle inférieure ou égale à la dernière enchère.

Autre faux positif à ne pas ressusciter : les exemples historiques de
mains du partenaire EN-intervention-010 (12 cartes et ♦4 dupliqué),
EN-redemande-012 (♠8, ♠2, ♦9, ♦4 dupliqués), EN-BH-117-01 (♦3),
EN-BH-119-04 (♣8) ne sont pas affichés tels quels. L'original BH117
du 24 mai 2024 et BH119 du 7 juin 2024, page 1, lus directement dans
l'archive privée du propriétaire, confirment les deux dernières coquilles.
La présentation active les neutralise déjà, et l'exemple actif BH119
comporte bien 13 cartes sans doublon avec Sud. Le faux commentaire brut
sur l'arrêt Pique à EN-intervention-010 est également masqué. Aucun PDF ni
donnée historique n'est modifié ou republié.

## Améliorations de la projection active

Sept exercices, onze commentaires d'options visibles, relus après une
séquence fittée. Il est trompeur de décrire systématiquement une enchère
dans une autre couleur comme une volonté de changer d'atout : une recherche
de renseignement, de manche ou de chelem est possible selon les accords.
Rejeter surtout une exploration sans force suffisante et rester cohérent
avec le système précisé dans l'énoncé.

| ID | Choix | Justification |
|---|---|---|
| EN-redemande-004 | 3♠, 4♠ | Refuser l'invitation à Cœur avec ouverture minimale. |
| EN-redemande-011 | 3♣, 3♠ | Méthode annoncée : invitation directe à 3♥ avec son fit de Cœur. |
| EN-BH-085-01 | 3♠ | 1SA minimum, refuser l'invitation après Stayman. |
| EN-BH-090-01 | 3♣, 3♦ | Pas de force pour un essai de manche après le soutien simple à Pique. |
| EN-BH-090-05 | 4♣, 4♦ | Ouverture minimale, pas de recherche de chelem sur soutien limite. |
| EN-BH-094-03 | 4♦ | 4♦ ne dépasse pas 4♠ ; si splinter de l'ouvreur, AD5 n'est pas une courte. |
| EN-BH-027-05 | 4♣ | Répondant trop faible pour accepter l'invitation, a fortiori pour explorer un chelem. |

Vérification des corrigés BH90 et BH94 (17/11 et 15/12/2023),
dans la même archive privée. L'enchère du splinter de l'ouvreur dépend
des accords ; la rédaction est donc explicitement conditionnelle
et n'introduit pas un nouvel accord à apprendre. Référence pédagogique :
[article « Les soutiens majeurs donnés par l'ouvreur »](https://wasquehalbridge.com/wp-content/uploads/2022/02/Les-Soutiens-Majeurs-donnes-par-lOuvreur-AdT25-Septemre-2015.pdf) d'As de Trèfle
n°25 (septembre 2015), qui distingue le soutien fort et la convention
splinter de l'ouvreur. Aucune modification des enchères attendues ni
des listes de choix, jamais de nouvelle clé.

Les valeurs brutes, les mains, séquences, ID, niveaux, critères et
progression (premier essai) restent identiques. Les commentaires de la
projection sont utilisés tant pendant un choix incorrect qu'après
une réponse correcte. Recettes : `training-fit-distractors.cjs`,
`training-fit-distractors-browser.cjs` en A/B sur deux archives publiques
locales et la suite `training-bidding-unified.cjs`. Le nouveau garde
est inclus dans le smoke existant.

### Contrôles réalisés

- Garde statique : 730 projections, exactement 7 ID et 11 notes
  changées, données historiques octet pour octet identiques.
- 42 écrans A/B Chromium (7 exercices × 3 largeurs 320/375/1366 ×
  2 versions), 66 réponses incorrectes puis 42 bonnes réponses.
  La note corrigée est identique avant et après résolution dans le
  candidat. Choix/grade, réponses historiques, premier essai échoué
  conservé et progression identiques en A/B. Zéro débordement/erreur JS.
  Le cas BH085-01 conserve sa question forcing/non forcing.
- Tests split, historiques, révisions et smoke 414 verts. La recette
  unifiée Chromium (730 enchères 1280/390, 92 originaux libres, navigation
  mobile, offline, anciennes validations et 235 cartes) est verte sur
  le même produit ; un scénario BH094-03 a été ajouté à la recette
  unifiée pour l'exécuter également sous WebKit lors du verdict distant.
- Deux archives publiques 266 fichiers : seuls la projection, le
  service worker (empreintes du runtime) et site-version changent.
  V55 compilée/décompressée sans écart, catalogue 121 donnes et DUP
  inchangés. Aucun test physique iPhone.
