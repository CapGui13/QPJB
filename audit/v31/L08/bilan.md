# V31 — L08 : bilan et manifeste

Issues #618 et #610. Base V30 déclarée : `50ef50f3c78e1f2376bac39f82b18e5b212e2f62c67348ce9075acd86a8207bf`. Lot exact `/L08.zip`, SHA-256 `fc904a4ab5c4d30a2a71c6dd29b4224adc54aa858b3468af37ec4184c5d0862d`. La base globale n'a pas été recalculée : seule l'archive L08 a été utilisée.

## Couverture

- 188 IDs distincts, exactement les 188 IDs du lot, dans le même ordre.
- 150 valides, 28 à corriger, 10 réservés, 0 non revu.
- 188 mains de 13 cartes, H/distribution concordants ; enchères et 4 propositions légales, réponse incluse. Les décisions compétitives restent sujettes au jugement.
- 28 patches de `displayContext` exclusivement, avant exact vérifié ; aucune modification de réponse, main, métadonnée ou moteur. Rendre le nouveau contexte effectivement visible, sans réintroduire le texte interne/ancien.

## Réserves à arbitrer

- `SEF-Q26-M5-002` : Réponse/explication plausible mais non exclusive ou accord non confirmé : Cinq ♥ AD1096 et quatre ♠ RV84, singleton ♣ : 1♥ naturel privilégié mais contre d’appel défendable avec trois ♦ et les majeures ; réserve d’unicité.
- `V1-M4-007` : Réponse/explication plausible mais non exclusive ou accord non confirmé : Cinquièmes ♥ et ♣ après soutien naturel ♦. 2SA proposé est cohérent avec les deux couleurs libres les moins chères ; source explicite de cette extension après soutien mineur non retrouvée, réserve.
- `V1-M4-006` : Réponse/explication plausible mais non exclusive ou accord non confirmé : Deux majeures cinquièmes après soutien naturel ♦ ; 3♦ proposé cohérent si cue-bid majeur convenu ; source SEF explicite de l’extension après soutien mineur non retrouvée, réserve.
- `SEF-V478-001` : Réponse/explication plausible mais non exclusive ou accord non confirmé : Neuf ♠ et huit ♣ ; 3♠ raisonnable non vulnérable mais Passe aussi défendable avec 3 H et sans courte ; réserve sur unicité de la question.
- `SEF-V478-005` : Réponse/explication plausible mais non exclusive ou accord non confirmé : Dix ♥ et sept ♣, 5 H et aucune courte ; 4♥ raisonnable favorable mais Passe également défendable : réserve sur unicité.
- `SEF-020-3` : Réponse/explication plausible mais non exclusive ou accord non confirmé : 6 H +1L, cinq ♣ sans honneur, D♥ seconde : 1SA possible mais 2♣ soutien de huit atouts et force faible peut se défendre ; réserve sur priorité SA/soutien.
- `SEF-021-2` : Réponse/explication plausible mais non exclusive ou accord non confirmé : 6 H +1L, cinq ♦ V9532, RV♠ et V♥ ; 1SA défendable, mais 2♦ simple avec fit garanti et main minimale peut se discuter ; réserve sur unicité.
- `SEF-N031-1` : Réponse/explication plausible mais non exclusive ou accord non confirmé : 10 H +1L, cinq ♣ faibles, A♥ et D♠ ; 1SA cohérent avec maximum 10 H, mais 11 HL et 12 HLD si fit invitant : 3♣ se discute selon accord ; réserve sur borne du SA et priorité.
- `SEF-N040-2` : Réponse/explication plausible mais non exclusive ou accord non confirmé : 9 H +1L, cinq ♦ DV1042, A♠ V♥ ; 1SA défendable, 3♦ 11 HLD brut possible si soutien mineur prioritaire ; réserve de jugement.
- `SEF-N045-1` : Réponse/explication plausible mais non exclusive ou accord non confirmé : 12 H +1L, cinq ♣ R7652 ; 2♣ décrit la longue, mais 2SA naturel/3SA hors choix peut se discuter avec majeures gardées et 12 H ; réserve d’unicité, conserver la séance initiale sans correction démontrée.

## Références réellement consultées

- https://bridgesaintcloud.fr/quesaquo52.html — tableau Certitude d’un fit majeur ; contrat QPJB (cours, non texte intégral SEF).
- https://scjc-bridge.fr/le-jeu-du-bridge-comment-jouer/les-michael-cue-bids-precises — sections « Les Michaël précisés » et « Les développements » (cours de club, non texte intégral SEF).
- https://scjc-bridge.fr/le-jeu-du-bridge-comment-jouer/les-michael-cue-bids-precises — sections « Les Michaël précisés » et « Les développements » (cours de club, non texte intégral SEF). ; extension après soutien mineur non documentée dans cette référence.
- https://scjc-bridge.fr/les-nouveautes-du-sef-2018 — section Sur une ouverture mineure, après passe initial ; synthèse de club.
- https://stph.scenari-community.org/bridge/A2-1/co/A2-1-2-Rep-1TK.html — Résumé des réponses possibles (cours, non texte intégral SEF) ; contrat QPJB.
- https://stph.scenari-community.org/bridge/A2-1/co/A2-1-2-Rep-1TK.html — Résumé des réponses possibles (cours, non texte intégral SEF) ; contrat QPJB. Priorité jusqu’à 12 HL : accord QPJB.
- https://www.bridge-chailley.fr/le-sef-2024-suite-et-fin/ — commentaire du SEF 2024 p. 69, interventions du n°4 après soutien majeur.

Ces références sont des cours/synthèses et un commentaire du SEF 2024, pas une consultation intégrale du texte officiel. Les zones de jugement et les variantes non confirmées sont réservées. Les comparaisons de familles sont limitées au lot. Respect de 1M–1SA non forcing.

## Manifeste

- `livraison.json` : 188 résultats ; SHA-256 de la version locale indentée : `1a760d7726bfac24fff48c6a9ca9d2232e3ef6ea5b25547ddebe7b3b9a48b095`.
- `bilan.md` : présent document.
- Intégration par le coordinateur uniquement après validation des patches et arbitrage des réserves. Aucune fusion, aucune mise en production.
