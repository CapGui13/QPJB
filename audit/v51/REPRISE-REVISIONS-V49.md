# V51 — diagnostic de référence V49 : reprise des révisions et rapprochement des constats

Sources : 8 artefacts v48-relevance-candidate-* du run 47099567491, commit 3900a850a339296b3e01fa7b815b475e93686c4c, seed 11, 65 cours et 13 révisions par profil, 624 reprises contrôlées. Source des constats : findings.json de l'artefact 15707191870 du run 47083036595. Les 8 substitutions V48 sont confirmées. Analyse en lecture seule ; aucun changement moteur dans ce reçu.

## 733 constats : base V49 avant V51
L'ancrage est présent si l'ID se retrouve dans le même cours et le même profil, indépendamment de sa position. Un défaut de couverture est un défaut de composition du cours, pas nécessairement de la carte ancre. Une correction de texte n'exige pas de retirer une carte. Un changement de position ne garantit pas l'espacement des deux cartes comparatives. Ces chiffres ne sont donc pas un compteur de constats corrigés.

| Catégorie | Constats | Ancre présente | Même position | Protégés à l'origine |
|---|---:|---:|---:|---:|
| Couverture | 307 | 138 | 55 | 5 |
| Calendrier/prérequis | 69 | 55 | 13 | 0 |
| Pertinence/rappels | 165 | 53 | 11 | 0 |
| Texte | 130 | 98 | 43 | 4 |
| Métadonnées | 16 | 14 | 9 | 0 |
| Ordre | 44 | 42 | 27 | 9 |
| Suivi des révisions | 2 | 1 | 0 | 0 |

## Réexposition après erreur ou aide en révision

Même méthode stricte que tests/v45-review-followup.cjs : concept, réponse correcte et séquence avec suppression des parenthèses. Seuls les cours ordinaires ultérieurs comptent. Les 13 observations de dernière révision sont censurées. Les réponses autonomes excluent les erreurs et l'aide ; les erreurs répétées peuvent donner des observations qui se recoupent.

| Indicateur | V44 (8 profils seed 11) | V49 (8 profils seed 11) |
|---|---:|---:|
| Observations exploitables | 150 | 150 |
| Même concept sous 5 cours | 82 | 84 |
| Même décision sous 5 cours | 53 | 47 |
| Même décision réussie sans aide sous 5 cours | 42 | 30 |
| Même décision avant la fin | 110 | 106 |
| Même décision réussie sans aide avant la fin | 99 | 93 |
| Variante de même décision réussie avant la fin | 74 | 68 |

Les huit historiques V44 et V49 sont des trajectoires différentes avec la même politique synthétique de réponse par position ; ils ne sont pas un essai à historique identique. Ce recul est un signal de vigilance, pas une preuve causale qu'une correction V47–V49 particulière est fautive. Le profil de contrôle sans erreur en cours mais erreurs en révision recule de 12/12 à 10/12 réexpositions sous cinq cours. Les six profils ayant des erreurs/aides représentent les 150 observations.

| Profil V49 | Observations | Même concept sous 5 | Même décision sous 5 | Réussie sous 5 | Même décision avant fin | Réussie avant fin | Variante réussie avant fin |
|---|---:|---:|---:|---:|---:|---:|---:|
| good85 | 18 | 7 | 3 | 3 | 14 | 14 | 11 |
| medium70 | 36 | 14 | 5 | 3 | 21 | 20 | 19 |
| weak50 | 60 | 38 | 21 | 7 | 40 | 28 | 23 |
| buttons | 12 | 8 | 4 | 3 | 10 | 10 | 5 |
| reviewerror | 12 | 12 | 10 | 10 | 11 | 11 | 4 |
| assisted | 12 | 5 | 4 | 4 | 10 | 10 | 6 |

### Deux constats précis d'origine
- L08-041, good85, après C30 : SEF-V4-100-2, Drury sans fit 1SA, toujours erroné dans la révision V49. C31 contient SEF-V4-106-1 (même concept/réponse mais séquence différente) correctement résolu. Aucune reprise strictement équivalente avant C43, où SEF-V4-100-2 est réussi. Ne pas déclarer la dette résolue dès C31 selon le critère strict.
- L13-019, buttons, après C50 : le scénario d'erreur Splinter de V44 ne se reproduit pas en V49. Les deux Splinters SEF-Q26-M6-010 et SEF-Q400-D-079 de C50 sont réussis. L'erreur de la révision V49 porte sur SEF-V44-066 (Roudi). Cette absence est un changement de trajectoire, pas une preuve de correction du mécanisme de suivi.

## Suite de validation

Appliquer exactement la même mesure aux huit nouvelles trajectoires V51, puis, si nécessaire, diagnostiquer les décisions faibles non retravaillées : alternatives strictes éligibles, exposition, difficulté, calendrier, cartes déjà prévues, rappels protégés, couverture et dettes du cours. Distinguer une occasion déjà donnée mais échouée d'une décision jamais reproposée. Ne pas augmenter mécaniquement le quota des rappels ou compter une réussite assistée comme acquise. Une éventuelle correction ciblée devra être comparée à historique identique puis en trajectoire complète, avec conservation du programme et des prérequis. Aucune publication ou modification de sauvegarde.
