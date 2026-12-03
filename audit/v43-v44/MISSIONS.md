# V43 — audit qualitatif autonome, référence V44 (consignes définitives)
Cette version des missions remplace les anciennes consignes basées sur V42. La V44 inclut déjà les améliorations d'espacement et de révision. Ne pas repartir d'un ancien parcours ni d'une branche mobile.

- Référence moteur et simulations : commit `e59eb8c7d2f48b4b1bedb0168ec70ccd0e011e2b`.
- Exécution des huit profils : https://github.com/CapGui13/QPJB/actions/runs/47072153018 ; artefacts `v44-preview` et `v44-result-*`.
- Dossiers préparés : https://github.com/CapGui13/QPJB/actions/runs/47074892196 ; artefact `v45-dossiers-pedagogiques` (16 JSON L01–L16, catalogue effectif, preuves antérieures et HTML).
- Empreinte SHA-256 du HTML de référence : `9e8b210350476fa89b0e5168fbcaa6650b741a461226b6c066668caba9dfbcdc`.
- Base de travail commune : branche `v43/audit-v44`, au commit contenant ce document ; créer une branche distincte `v43/v44-Lxx` pour chaque lot, et une PR brouillon vers `v43/audit-v44`. Ne jamais fusionner soi-même.
- Les numéros ci-dessous sont les **cours ordinaires**, hors révisions intercalées. Les huit profils incluent parfait, presque parfait, 85 %, 70 %, 50 %, boutons de difficulté, erreurs en révision, réponses assistées.

| Lot | Cours inclus | Issue | Occurrences attendues |
|---|---|---|---:|
| L01 | 1–4 | 691 | 320 |
| L02 | 5–8 | 692 | 320 |
| L03 | 9–12 | 693 | 320 |
| L04 | 13–16 | 694 | 320 |
| L05 | 17–20 | 695 | 320 |
| L06 | 21–24 | 696 | 320 |
| L07 | 25–28 | 697 | 320 |
| L08 | 29–32 | 698 | 320 |
| L09 | 33–36 | 699 | 320 |
| L10 | 37–40 | 700 | 320 |
| L11 | 41–44 | 701 | 320 |
| L12 | 45–48 | 702 | 320 |
| L13 | 49–52 | 703 | 320 |
| L14 | 53–56 | 704 | 320 |
| L15 | 57–60 | 705 | 320 |
| L16 | 61–65 | 706 | 400 |

## Méthode de travail obligatoire
1. Télécharger l'artefact `v45-dossiers-pedagogiques` (par exemple `gh run download 47074892196 -R CapGui13/QPJB -n v45-dossiers-pedagogiques -D /tmp/qpjb-dossiers`). Lire le JSON de son lot et vérifier son empreinte/référence et ses huit profils. Les 519 alertes sont des pistes, pas des anomalies avérées.
2. Examiner **toutes** les occurrences du lot, pas seulement celles signalées. Inspecter les mains, réponses, justifications, séquences, difficulté réelle, objectifs et prérequis, ainsi que l'historique antérieur. Si le dossier ne suffit pas, consulter les rapports intégraux V44 et le catalogue/programmation du commit de référence. Distinguer une répétition de thème, de concept et de décision d'enchère. Ne pas déduire une maîtrise d'une seule réussite ou d'une réponse assistée.
3. Classer les occurrences : pertinente ; répétition justifiée ; anomalie (trivialité après maîtrise, redondance sans transfert, proximité de comparatives, difficulté prématurée, notion non enseignée, couverture manquante, hors sujet, contextualisation inutile, incohérence d'enchère/justification) ; incertaine avec raison précise. Les cours 1–3 restent protégés : observations autorisées, aucune réécriture automatique.
4. Déterminer si l'anomalie vient de la sélection, de l'ordre, du niveau, du calendrier/prérequis, des métadonnées ou du texte. Comparer les profils : un rappel pertinent pour un élève fragile peut être superflu pour un élève parfait. Repérer également les erreurs de révision non retravaillées lorsqu'elles concernent les notions du lot ; ne pas en conclure automatiquement qu'un rappel est nécessaire.
5. Pour chaque anomalie, proposer une correction concrète et localisée, avec raison et garde-fou. Une alternative de QCM doit exister réellement, préserver l'objectif, être vérifiée par le moteur d'éligibilité **sur le même historique**, et ne pas introduire prématurément de notion. Si le test n'a pas été possible, étiqueter explicitement la piste « non vérifiée » ; ne jamais inventer un ID, une preuve ou une conclusion. Prioriser les corrections génériques du moteur lorsque plusieurs occurrences ont la même cause.
6. Si les artefacts sont inaccessibles, tenter les rapports V44 via `gh run download 47072153018`. Si cela échoue, régénérer localement avec les scripts du commit de référence (générateur HTML, puis `tests/v44-revision.cjs` sur les huit profils, 65 cours, seed 11, puis générateur de dossiers sur la branche de travail). Les références de build doivent correspondre entre HTML et JSON ; indiquer la provenance. Si aucune voie ne fonctionne, livrer un blocage honnête, pas un audit inventé.

## Livrable unique
Créer `audit/v43-v44/Lxx.json` (UTF-8). Champs obligatoires :
- `baseSha`, `lot`, `courses`, `profiles`, `expectedCount`, `reviewedCount`, `limitations`.
- `coverage` : une ligne par cours/profil, nombre inspecté et identifiants/positions, avec verdict pour chacune (pertinent, repetition_justifiee, anomalie, incertain) et raison concise. Le compte doit permettre de vérifier la totalité des 320 occurrences (400 pour L16).
- `findings` : chaque anomalie avec cours, profil, position, id, concept, severity (blocking/major/minor), kind, evidence (faits concrets), cause, recommendation, alternatives (IDs, conditions, statut de vérification), protected (booléen).
- `patterns` : causes récurrentes et recommandations transversales ; risques de régression ; constats sur les différences de profils. Ne pas répéter des constatations identiques sans relier leurs occurrences.
Ouvrir une seule PR brouillon vers `v43/audit-v44` avec résumé quantifié, limites, principaux constats et issue associée (référence #, ne pas fermer). Ne modifier aucun autre fichier. Aucun changement de moteur, catalogue, justifications, interface, sauvegardes, règles de bridge, publication ou fusion.

## Règles d'autonomie
Travailler jusqu'à livraison exhaustive du lot, sans demander un « go » après chaque étape. Ne pas réduire le lot à quelques exemples. Signaler les blocages réels. Ne pas modifier le travail des autres agents, ni créer de nouvelles missions. Un coordinateur unique consolidera les 16 rapports, décidera des modifications, et rejouera les contrôles V41–V45 sur la version réellement consolidée. Les anciennes alertes de tests historiques restent distinctes du présent audit.
