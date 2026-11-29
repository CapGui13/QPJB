# Bilan et manifeste — QPJB V31 / L10

Mission [#620](https://github.com/CapGui13/QPJB/issues/620), contrat [#610](https://github.com/CapGui13/QPJB/issues/610). Contre-expertise indépendante du lot V30 effectif, sans changement du catalogue ou du moteur.

## Manifeste
- Lot exact : L10.zip, Bibliothèque ChatGPT, file_00000000ea3882109adb867a9daad9d0, 37 947 octets.
- SHA-256 du ZIP : c70115e82699d8cd00656a83a1a60583b104aa26d941dbaec40f6f1dddf9ba50.
- SHA-256 de la base globale déclarée dans le contrat : 50ef50f3c78e1f2376bac39f82b18e5b212e2f62c67348ce9075acd86a8207bf.
- Entrées : MISSION.md, CONTRAT.md, cartes.json, cartes.md, modèle livraison.json.
- Sorties : audit/v31/L10/livraison.json (JSON complet, aucun fragment), audit/v31/L10/bilan.md (ce manifeste).
- Blob Git du JSON final : 17b3ab3da42f85e5101f9994d788e0e208a17633 ; commit 439b52e9b22ac5956ddf4bcd4b97d670a1027c67.
- Branche audit/v31-l10, base audit/v31-coordination.

## Couverture

| Statut | Nombre |
|---|---:|
| Revu | 188 |
| valide | 172 |
| corriger | 6 |
| reserve | 10 |
| non_revu | 0 |

Répartition des concepts : ouv.mineure 35, ouv.passe 27, ouv.position 23, ouv.sa1 26, ouv.sa2 18, red.base 56, chelem.quantitatif 2, chelem.splinter.variante 1.

Lecture des mains, enchères, options, justifications, contextes internes et visibles, niveaux, familles et positions. Contrôle automatique des 188 mains : 13 cartes, rangs sans doublon par couleur, H et distributions exacts. Quatre options distinctes dont la réponse ; enchères légales au regard du palier et de la couleur. La légalité ne vaut pas validation du système ou d'une décision de jugement. Examen des HL/HLD pertinents et des alternatives à chaque carte. Contrôle des contrastes de famille, sans confondre révision et duplication.

Contrôle du JSON relu sur GitHub : 188 IDs distincts, exactement trois distracteurs par carte ; aucune ligne non revue, aucun patch sur les réserves ou cartes valides. Concordance contrôlée avec les IDs, distracteurs et valeurs avant du lot exact (sérialisation textuelle, longueur 7445 et empreinte polynomiale 31 modulo 2^32 : 2560493968, concordantes ; ce n'est pas une empreinte cryptographique). Les corrections V29/V30 SEF-Q26-M1-004, SEF-Q400-A-023, SEF-V419-001 sont préservées. Aucune modification des mains, réponses, choix ou métadonnées.

## Corrections proposées (6)
| ID | Nature |
|---|---|
| SEF-L01-E-02 | Contexte : retirer indices de main et position répétée ; conserver vulnérabilité. |
| SEF-L01-E-04 | Contexte : retirer force et longueur déjà visibles, conserver vulnérabilité. |
| SEF-L01-E-01 | Contexte : enlever indices et répétition de position, conserver vulnérabilité. |
| SEF-L20-001 | Contexte : retirer rappel explicite de la distribution 4441 et des 16 H ; conserver référence SEF 2024. |
| SEF-V417-002 | Contexte : retirer l'indice « sans autre redemande descriptive » et le rappel de main ; conserver 2♣ naturel auto-forcing. |
| SEF-L22-007 | Justification : variante forte du mini-maxi ; préciser 4SA sans honneur troisième à Trèfle, 4♣ avec honneur troisième. |

Cinq patches contextuels portent sur context et displayContext ; le coordinateur doit s'assurer que la préparation du moteur ne réintroduit pas le texte source supprimé et que le contexte affiché conserve les renseignements nécessaires. Le patch explain est indépendant. Aucune réponse changée.

## Réserves (10, sans patch)

| ID | Motif |
|---|---|
| SEF-L01-E-03 | 13 H, 5 beaux ♥, singleton ♠, Pearson 14 : ouvrir reste défendable mais Passe aussi, selon jugement. |
| SEF-Q400-A-025 | Ouverture légère en 4e : repère des 15 favorable mais non obligatoire. |
| SEF-Q685-A-005 | Ouverture légère en 4e : 15 Pearson, alternative Passe. |
| SEF-Q685-A-006 | Idem, qualité de couleur et jugement. |
| SEF-Q685-A-007 | Idem, 15 Pearson n'impose pas d'ouvrir. |
| SEF-Q685-A-008 | Idem, jugement en 4e. |
| V2-M1-017 | 4e position, alternative Passe raisonnable. |
| V2-M1-015 | 2e position, décision limite ; ne pas transformer une décision de référence en obligation. |
| V2-M1-016 | 3e position, ouverture tactique plausible mais pas obligatoire. |
| SEF-N123-1 | 1M–1SA non forcing : avec six Piques très faibles V76432 et 14 H, Passe constitue une alternative défendable, non proposée. |

Les réserves demandent un arbitrage, éventuellement une précision de l'objectif pédagogique ou un changement de distracteur, sans imposer ici un nouvel accord. Une réserve ne constitue pas un visa. L'ouverture de 1♥ SEF-L01-E-03, initialement envisagée comme correction contextuelle, a été reclassée en réserve lors du contrôle final : ne pas masquer une ambiguïté de jugement par un simple changement de texte.

## Système et pédagogie

Respect de 1M–1SA non forcing ; une répétition de majeure n'est pas imposée par une réponse forcing inexistante. Respect de la meilleure mineure (3–3 → 1♣, 4–4 → 1♦), majeure cinquième, 1SA 15–17 H, 2SA 20–21 H, priorité au fit majeur. Les cas limites de position doivent être distingués des règles d'ouverture standard. Les variantes d'ouverture de même famille conservent une utilité de contraste lorsque la force, la répartition ou la position modifient la décision ; pas de suppression de famille ni réorganisation des séances dans cette mission.

## Sources consultées et limites

- [Cours ouverture à la mineure et évaluation](https://stph.scenari-community.org/bridge/A2-1/co/A2-1-1-Ouvert1TK.html) ; [cours ouverture majeure](https://abc-du-bridge.scenari-community.org/003-02/co/003-02-01.html).
- [Synthèse redemandes et soutiens](https://abc-du-bridge.scenari-community.org/002-03/co/002-03-Synthese.html).
- [Repère Pearson](https://bridgetricks.com/fr/ressources/points-pearson) : jugement, non obligation SEF.
- [Commentaire SEF 2024](https://www.bridge-chailley.fr/le-sef-2024-1/) ; [fiche 1♦–2♣, p. 1](https://www.bridge-chailley.fr/wp-content/uploads/2020/03/S-1K-2T-Q-corr-3.pdf), variante mini-maxi, reprise forte après 3SA ; fiche antérieure à 2024, recoupée avec le commentaire 2024.
- [Splinter après 1♣–1♦, section c](https://abc-du-bridge.scenari-community.org/003-01/co/003-01-03-00.html).
- [Soutien 3SA fitté](https://www.ibridge.fr/public/fichedetails/769).
- [Soutiens et zone de 2SA après 2 sur 1 en majeure](https://dev.ibridge-club.fr/public/fichedetails/540) ; ne pas transposer son ancien traitement de 1♦–2♣.
- [Répétition après 2 sur 1](https://bridgesaintcloud.fr/quesaquoP17E.html).

Le SEF 2024 intégral n'a pas été consulté ; les références pédagogiques et commentaires sont des sources secondaires. Les accords QPJB sont ceux du contrat, non des règles officielles nouvelles. Les sources sont identifiées dans le JSON selon pertinence. Les répétitions entre lots, l'intégration effective des patches, les simulations du moteur et l'arbitrage des réserves relèvent du coordinateur ; non exécutés ici. La livraison est exhaustive pour le lot, pas une certification de la V31 globale.

Aucun merge, aucun déploiement, aucune modification du moteur ou de la production.
