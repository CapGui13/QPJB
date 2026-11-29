# V31 L13 — Roudi / Rubensohl / SA
Mission #623, contrat #610. Base figée V30 issue du ZIP exact L13.zip, SHA-256 `0745c874a947a2318342536c9224a290a2c9adedd75983b12ae9f92bc3fe6a11`. Aucun accès au catalogue de main pour substituer les données.

## Résultat
| État | Cartes |
| --- | ---: |
| Valides | 175 |
| À corriger | 3 |
| Réserves | 10 |
| Non revues | 0 |
| Total relu | 188 |

81 Roudi, 92 Rubensohl, 15 SA. Chaque fiche porte le contrôle de la réponse, trois distracteurs, une observation de justification, de contexte et de pédagogie, et la référence consultée. Le contrôle automatique des 188 mains (13 cartes, H, distribution, doublons intra-couleur) n'a trouvé aucune anomalie ; la comparaison de chaque section cartes.md aux champs correspondants de cartes.json n'a révélé aucun écart. Les 52 cartes présentes dans le parcours V30 sont identifiées dans la base ; aucune correction antérieure V29/V30 n'était renseignée dans le lot. La relecture des enchères ne suppose pas de mains adverses inventées. Les choix de jugement ne constituent pas des garanties de réussite du contrat.

## Corrections proposées (aucun changement de réponse ou de main)
- SEF-L19-007 : contre sur Landy, distinguer la volonté punitive du contrat 2♣ effectivement contré.
- SEF-L23-003 : surcontre du contre artificiel mineure-majeure, préciser l'intention punitive.
- V2-M2-041 : rétablir visiblement la définition stricte de 3SA gambling déjà incluse dans l'enchère interne. À l'intégration, alimenter le contexte réellement affiché et vérifier que le moteur ne le supprime pas. La réponse Passe et l'explication ne changent pas.

## Réserves à arbitrer
1. Roudi : SEF-Q400-B-061 (cinq Piques médiocres : Passe à 1SA défendable) ; SEF-Q400-B-071 et SEF-V44-064 (après fit minimum, 2SA parfois défendable selon la qualité de la majeure et des honneurs ; priorité majeure standard, pas d'obligation de table).
2. Rubensohl : SEF-L01-C-03 et SEF-Q400-D-054 enseignent le Texas Cœur faible après 1SA–(2♠)–3♦ ; SEF-L01-D-04, SEF-Q400-D-060 et SEF-Q685-D-073 enseignent, dans cette même séquence, une réponse 3♠ avec deux Cœurs sans arrêt Pique. Il faut expliciter le mécanisme garantissant le dégagement à 3♥ avec une main faible, ou harmoniser la grille. Les conclusions 3SA de ces trois dernières cartes sont justifiées sous l'hypothèse annoncée, mais la compatibilité des deux traitements n'est pas établie.
3. SEF-L01-C-04 et SEF-V45-037 : contre d'appel à 8 H pertinent dans ces mains, mais le seuil exact est propre au traitement enseigné et ne peut pas être imputé sans nuance au SEF 2024, qui supprime le seuil antérieur de 6 H dans le passage correspondant.

Les répétitions autour du code Roudi et des transferts faibles sont nombreuses. Espacer les variations strictement analogues et préserver les paires contrastives (V2-M6-001/002, 003/004, 005/006 ; V2-M5-027/028, 033/034, 029/030, 031/032 ; V1-M4-001/002). Aucun ID ni métadonnée modifiés. 1M–1SA non forcing préservé.

## Références réellement consultées
- Bridge Club du Haut Poitou, [Roudi](https://scjc-bridge.fr/le-jeu-du-bridge-comment-jouer/le-roudi-2) : seuil HL, réponses et bicolores ; le codage fixe min/max est celui du lot QPJB (des formulations variantes existent).
- [ABC du bridge : Roudi et inférences](https://abc-du-bridge.scenari-community.org/003-01/co/003-01-04-2-2b-Roudi.html), suites sur 2♦, 2♥, 2♠.
- Bridge Club du Haut Poitou, [Rubensohl](https://scjc-bridge.fr/le-jeu-du-bridge-comment-jouer/quelques-conventions/le-rubensohl), tableaux sur les interventions naturelles ; variante et seuils ne valent pas transcription intégrale du SEF 2024.
- FFB / Université du Bridge, [présentation des modifications SEF 2024](https://as-de-luz.club.ffbridge.fr/documents/sef-2024-changements-383870), chapitre 4 p. 27 : Landy, contre mineure-majeure, contre d'appel. Diapositive correspondante consultée visuellement.
- Comprenez le Bridge, [exercices 4e série](https://www.bridge-chailley.fr/exercices/niveau-2eme-annee/comment-page-1/), échange du 30/04/2018 : zone quantitative.
- Sarzeau Bridge Club, [ouverture 3SA](https://bridgesarzeau.club.ffbridge.fr/actualites-du-club/ouverture-de-3sa-1160414) ; iBridge, [réponse au barrage de 3SA gambling](https://www.ibridge.fr/public/fichedetails/186).
Le livre SEF 2024 intégral n'a pas été consulté ; seules ces références ciblées le sont. Les accords QPJB explicites proviennent du contrat et des cartes ; aucun accord non documenté n'a été ajouté.

## Livraison et contrôle
Les trois fragments numérotés suivent exactement l'ordre de cartes.json. Recomposition décrite dans manifeste.json. Après relecture des fichiers déposés via GitHub : 188 IDs uniques, 188 résultats complets, trois distracteurs chacun, 3 patches avec avant exact, aucun patch sur valide/réserve. Empreinte de contrôle des IDs, H, distribution, réponses et distracteurs : FNV1a 32 `f9800ee4`, identique à la base locale (6765 caractères). Aucune simulation globale ni test de moteur demandé à cette étape : à charge du coordinateur après arbitrage. Branche audit/v31-l13, PR brouillon vers audit/v31-coordination, sans fusion ni publication.

MISSION DÉFINITIVEMENT TERMINÉE : OUI (audit du lot livré ; réserves non arbitrées).
