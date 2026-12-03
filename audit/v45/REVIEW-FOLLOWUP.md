# V45 — préaudit longitudinal, référence V44

Référence moteur : V44, simulation de huit profils (65 cours + 13 révisions), https://github.com/CapGui13/QPJB/actions/runs/47072153018 ; artefacts v44-result-*. Aucun changement de moteur sur cette branche. L'audit qualitatif V43 reste reporté.

## Observation : les erreurs de révision sont-elles reprises ?
Une observation = une réponse erronée ou assistée en révision, hors dernière révision (pas de cours ultérieur). Une décision équivalente = même concept, même réponse correcte et même séquence d'enchères après normalisation des parenthèses. On examine seulement les cours ordinaires suivants, pas les autres révisions. Une réussite est autonome. Les observations peuvent se recouper si une erreur se répète.

| Profil | Observations | Même concept en 5 cours | Même décision en 5 cours | Réussie en 5 cours | Même décision ultérieure | Réussie ultérieurement | Variante réussie ultérieurement |
|---|---:|---:|---:|---:|---:|---:|---:|
| Parfait | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Presque parfait | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Bon 85 % | 18 | 10 | 5 | 5 | 14 | 13 | 12 |
| Moyen 70 % | 36 | 14 | 6 | 5 | 21 | 20 | 17 |
| Fragile 50 % | 60 | 33 | 20 | 10 | 41 | 32 | 26 |
| Boutons | 12 | 6 | 5 | 5 | 11 | 11 | 7 |
| Erreurs en révision uniquement | 12 | 12 | 12 | 12 | 12 | 12 | 5 |
| Réponses assistées | 12 | 7 | 5 | 5 | 11 | 11 | 7 |
| Total | 150 | 82 | 53 | 42 | 110 | 99 | 74 |

13 observations de dernière révision sont censurées. Comptages établis en inspectant les huit JSON réels du workflow de référence. Ces indicateurs décrivent des occasions de retravailler des décisions et des réussites simulées, pas une mesure de rétention humaine.

## Conclusion
Le moteur enregistre bien les erreurs en révision comme pratique via P.record. La sélection des cours réserve un nombre limité de rappels explicites et ces rappels entrent en concurrence avec les objectifs et d'autres erreurs. Il n'y a pas de disparition générale des erreurs de révision. En revanche, la couverture à cinq cours est faible dans les profils ayant beaucoup d'erreurs. Ne pas imposer un rappel systématique de toutes les erreurs au prix des nouvelles notions.

## Suite
- tests/v45-review-followup.cjs produit un diagnostic par occurrence, y compris les délais et les variantes autonomes.
- .github/workflows/v45-preaudit.yml rejoue cinq profils à deux autres répartitions d'erreurs pour éprouver ce diagnostic et les invariants de V44.
- Les agents V43 peuvent examiner les cas non repris dans leurs lots ; fixer des priorités pédagogiques (importance du concept, répétition, transfert et état de maîtrise) avant de modifier à nouveau le sélecteur. Les missions #691–#706 restent sur leur référence V42 ; l'analyse V44/V45 est complémentaire.
- La validation V45 finale devra être rejouée sur la version réellement consolidée après V43. Aucune publication avant cela.

## Réplication sur dix trajectoires supplémentaires
Exécution : https://github.com/CapGui13/QPJB/actions/runs/47074027162. Les dix jobs de simulation ont réussi, y compris les invariants de V44. Cinq profils avec deux autres positions d'erreurs (47 et 103) ; même moteur, pas dix agents de rédaction.

| Indicateur | 8 trajectoires initiales | 10 supplémentaires | Total |
|---|---:|---:|---:|
| Observations exploitables | 150 | 276 | 426 |
| Même concept dans les 5 cours suivants | 82 | 129 | 211 |
| Même décision dans les 5 cours suivants | 53 | 69 | 122 |
| Même décision réussie sans aide dans les 5 cours suivants | 42 | 45 | 87 |
| Même décision proposée avant la fin des cours | 110 | 171 | 281 |
| Même décision réussie sans aide avant la fin des cours | 99 | 148 | 247 |
| Variante de même décision réussie sans aide avant la fin des cours | 74 | 102 | 176 |

37 observations censurées au total, exclues des dénominateurs. 18 trajectoires de 78 séances, 1404 séances, 14040 réponses simulées. Les trajectoires avec différentes positions d'erreurs ne sont pas un échantillon humain ni une preuve de généralisation statistique. La définition stricte peut manquer certains transferts pédagogiques.

Conclusion : conserver la priorité aux lacunes réelles mais préparer, après l'audit qualitatif, un test ciblé sur la reprise espacée des erreurs non résolues, sans supprimer des objectifs de séance. Ne pas augmenter mécaniquement le nombre de rappels. V45 reste un préaudit ; pas de validation de publication.
