# V51 — verdict de recette

Commit testé : 6e1f9a6b001c8b9a8b222951577dd42299afece6.
Recettes : 47101784814 (18/18), 47101784088 (8/8), 47101784219 (11/11), 47101784031 (16/16). Total : 53/53. La porte difficulté V51 a rendu PASS ; Chromium et WebKit sont verts. Les huit trajectoires V51 ont chacune 65 cours, 13 révisions et 78 reprises, soit 520 cours, 104 révisions et 624 reprises.

HTML autonome : artefact v51-preview 15717321218, QPJB_V51_TEST_6e1f9a6b001c.html, 9 965 380 octets, SHA256 982f5bceaa1793c6e5b2c433b6c6a233bfb69cf9818c1d28e246083e4cb88681. Empreinte vérifiée sur le fichier extrait et identique dans les huit résultats V51. Options V50 activées dans ce fichier uniquement. Aucun déploiement.

## Gains mesurés
À historique V49 identique, la recette V50 compte 22 substitutions sur 18 cours et 172 cours réordonnés (520 cours de référence). La pénalité des couples audités proches passe de 42 à 0 ; celle des situations miroir proches de 532 à 270. Les nouvelles trajectoires V51 donnent 19 substitutions sur 13 cours et 164 cours réordonnés à leur propre historique, soit 31,5 % des cours. Pénalités pondérées (avant/après le seul nouvel espacement, à composition identique) :

| Indicateur | Avant | Après |
|---|---:|---:|
| Réponses identiques consécutives | 11 | 11 |
| Triplets de thème | 167 | 146 |
| Enchères identiques proches | 580 | 370 |
| Concepts proches | 1739 | 1458 |
| Motifs proches | 70 | 48 |
| Situations miroir proches | 544 | 267 |
| Couples audités proches | 42 | 1 |

Ces indices pondérés ne sont pas des nombres de défauts corrigés. Les 733 constats sont rapprochés dans l'artefact v51-reconciliation 15716941230 ; la présence des ancres de pertinence/rappels passe de 53 à 48, sans inférer une résolution pédagogique de leur seule absence.

## Révisions : réserve pédagogique
Sur les 150 erreurs/aides exploitables (13 dernières observations censurées), les réexpositions à la même décision sous cinq cours sont 53 (V44), 47 (V49), 40 (V51). Réussites autonomes sous cinq cours : 42, 30, 31 ; réexposition avant fin des cours : 110, 106, 102 ; réussite autonome avant fin : 99, 93, 88. Les trajectoires ne sont pas un essai à historique identique : ces chiffres signalent une fragilité, pas une causalité.

Le pilote V52 (branche v52/suivi-revisions, commit 995fb83ffbabebe92cb7af50353c15440a6fd56b, recette 47103599117) traite cette réserve sans modifier le candidat V51 validé. V51 peut être testée manuellement hors ligne ; ne pas la présenter comme une résolution exhaustive des constats ni la publier avant arbitrage du pilote et essai réel.
