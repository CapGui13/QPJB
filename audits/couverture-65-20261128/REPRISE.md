# Reprise — couverture du programme (prototype 1)

Base publiée : 4d4c582c682f90cf74f1c17ac25a4eace849d306. Base de branche : 0af336da9ec624da4c954e23913621a06a78381f (même moteur). Aucune publication.

## Diagnostic
Les cinq notions absentes ne sont pas un problème de volume du catalogue : les groupes prioritaires omettent les cas d'introduction de difficulté 3, ce qui empêche les preuves nécessaires aux cas avancés. Les verrous ne sont pas abaissés.

## Prototype
Ajouts explicites de groupes dans le plan et son embarquement, sans toucher au catalogue, aux prérequis, aux cinq premières séances ni au sélecteur. S20 positif/négatif bicolore cher ; S21 réponses ; S47–48 défense élémentaire sur bicolore adverse ; S50 premières clés ; S51 Splinter indirect ; S52 réponses 5♥/5♠ et première suite ; S53 Dame ; S63 cue-bid éligible. L'objectif original S47 n'est pas encore entièrement satisfait : le contraste des deux cue-bids reste à traiter.

## Résultats locaux (archive publiée, moteur avec groupes ajoutés, graine 47)
| Profil | Bonnes réponses /650 | Distinctes | Concepts |
|---|---:|---:|---:|
| Parfait | 650 | 646 | 98 |
| Moyen | 467 | 582 | 98 |
| Fragile | 266 | 527 | 98 |
| Irrégulier | 556 | 582 | 98 |
| Progressif | 443 | 569 | 98 |
| Lacune Stayman | 550 | 588 | 98 |

Parfait et moyen : 94 → 98, aucun concept ancien perdu ; S1–5 identiques. Les quatre nouveaux concepts : michaels.defense, chelem.splinter.variante, chelem.blackwood.suite, chelem.blackwood.dame_rois. Les simulations sont synthétiques, pas une preuve d'apprentissage.

## Reste à faire
Stayman contré : seul cas difficulté 3 V1-M3-001 explicitement iBridge, ne pas l'introduire comme QPJB. Examiner une introduction QPJB de difficulté 3, par exemple SEF-L25-001/003, en préservant les preuves et la compatibilité des progressions. Revoir la dette de contrastes, en particulier les deux cue-bids S47/63 ; S9 doit conserver le prérequis, S10 introduit l'essai. Vérifier plusieurs graines, relecture individuelle, recette navigateur et cache avant toute publication. L'alerte historique S20 reste distincte et ne doit pas être masquée.

## Prototype 2 — 28/11
Deux cas QPJB existants SEF-L25-001/003, choix élémentaire d'après la tenue Trèfle, reclassés de difficulté 4 à 3 dans le catalogue préparé uniquement ; mains, réponses, textes, métadonnées et prérequis inchangés. Le cas iBridge n'est pas ajouté au parcours. S27 : Passe/2♥. S49 : introduction du cue-bid à difficulté 4 après deux séances de preuves ; S63 : contraste 3♣/3♦ à difficulté 5 après preuves suffisantes. Simulation locale du parcours parfait : 650/650, 646 distincts, 99 concepts, les deux contrastes présents. Les six profils sont à confirmer par CI du candidat 2. Avant publication, vérifier les conséquences de la reclassification sur les preuves historiques et l'invalidation du cache. Aucun changement de seuil, aucune publication. Les alertes longitudinales restent visibles ; la comparaison S20 du nouveau candidat devra être analysée séparément.

## Prototype 3 — arbitrage S20 et rappels
Le prototype 2 a réussi les six simulations à 99 concepts, Chromium et WebKit. Mais le rapport historique 46193150644 présente deux nouvelles alertes (transfer-proof, cross-session-transfer), avec -2 réponses indépendantes et -2 preuves de transfert par rapport à la PR607, sans violation structurelle. Ne pas publier ce candidat.
Trois essais locaux de rappel prioritaire à partir de S26, seuils 14/22/30 séances, rejetés : maximum des intervalles 39 → 28/28/32, mais intervalles >20 de 11 → 23/32/25, >14 de 24 → 43/47/40, concepts vus une seule fois de 15 → 17/15/17. Aucun de ces réglages n'est intégré. Les métriques de rappel sont ajoutées à la recette pour les six profils (mesure des intervalles entre expositions, pas preuve de mémorisation).
Déplacement des deux groupes introductifs de S20 à S21 en consolidation, sans changer le contenu initial de S20. Test local parfait/moyen : 99/99, Stayman contré présent en S27, les deux cue-bids ensemble pour le parfait S63, Blackwood S52 ; barrage toujours présent S21. La priorité S21 doit être revue humainement car elle combine barrage et rappel bicolore. Ajout d'une régression de reprise d'une réponse historique au Stayman contré (difficulté enregistrée 4 et réponse inchangées). Les simulations de tous les profils et le rapport S20 sont à confirmer par CI. Publication non autorisée ; cache à traiter après choix du candidat.

## Prototype 4 — compatibilité cache et contrôle S20
Rapport S20 du prototype 3 (artefact 15282836370), comparé à la publication PR607 (15278984910) : tableau comparison strictement identique, aucune violation et crossResume identique. Les deux alertes nouvelles de P2 ont disparu ; concepts et theme-coverage restent en REVIEW. Pas de modification des seuils. Cache v117, moteur v29, éditorial v3 ; données training-data strictement identiques aux 3000 QCM approuvés. Mise à jour des références dans les tests actifs et empreinte HTML autorisée après vérification de l'identité des données. Rejouer les tests avant tout déploiement. Aucun réglage de rappel expérimental retenu.
