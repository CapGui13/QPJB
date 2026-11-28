# M7-F — recette finale du parcours public et diagnostic historique

Révisions : catalogue intégré d8bf41c35a9307ffa2525c4671474bacb116a654 ; SHA de recette ab90ff458b07336732b0d58915d87040e79005fe ; référence éditoriale immédiate 99f88cd62854b88309a070425b0051231aca1327 ; référence laboratoire historique d3f606ffe52e6b9183a45d0ec58e6c2a9b3a92e7.
  
## Recette publique actuelle
[Run 46170045979](https://github.com/CapGui13/QPJB/actions/runs/46170045979) : 18/18 jobs public-longitudinal, 4/4 jobs de la recette éditoriale (Node, diagnostic-base, Chromium, WebKit) réussis. Intégrité, inventaire et smoke également verts. Les journaux individuels ont été lus, pas seulement les conclusions CI.

Les six profils (autonome, intermediaire, faible, cible, aide, passe) et les trois graines 11, 47, 103 exécutent chacun S1–180 avec les options exactes du site public et les dix questions V5. Les 18 trajectoires correspondent exactement à la base éditoriale immédiate pour les sélections, réponses, métriques déterministes, objectifs et restauration. 3240 séances candidates, 32400 QCM proposés, autant pour la référence. Zéro violation structurelle, zéro objectif S1–65 sans QCM dans les 1170 séances, zéro concept présenté avant son premier objectif planifié (parmi les concepts ayant un objectif explicite). 72 points de contrôle export/import sur la candidate, 72 sur la base ; égalité profonde de l'état complet, y compris les tableaux et les preuves. Les 204 réordonnancements de clés JSON de lignes du journal sur la candidate n'ont changé aucune valeur.

| Horizon | Concepts (min–max sur 18) | Thèmes |
|---|---:|---:|
| S20 | 36–36 | 12 |
| S65 | 93–94 | 22 |
| S153 | 99–99 | 22 |
| S180 | 99–99 | 22 |

Le laboratoire historique était sensible à l'ordre d'insertion de la clé orderReferenceIds par JSON.stringify ; le parcours réel la restitue avant answers et non après. La nouvelle recette publique compare toutes les valeurs et garde l'ordre des tableaux. Aucun changement de production ou de contrôle historique n'a été effectué pour cette correction du test.

## Comparaison historique (rouge, conservée)
[Run 46169331608](https://github.com/CapGui13/QPJB/actions/runs/46169331608), SHA 49edae3. Les artefacts des 18 longitudinal, 3 semantic, 6 cas sensitivity et historical-reference ont été téléchargés et analysés. Zéro violation structurelle avant/après dans ces 28 cas. Les alertes comparatives sont conservées.

Le programme normalisé introduit les barrages en S21–22, les interventions sur deux faible S23, les réveils S24, le 2SA fitté compétitif et Truscott S25. S20 est consacré au bicolore cher. Dans le scénario intermédiaire/47, les sept concepts absents du parcours historique à S20 sont exactement des objectifs postérieurs, et le bicolore cher gagné est l'objectif de S20. Le déficit net de six concepts (42 contre 36) et de deux thèmes (14 contre 12) ne justifie pas d'avancer artificiellement ces objectifs. Pour les autres profils, la comparaison ancienne peut aussi signaler des écarts de preuve et de transfert ; ne pas assimiler toutes les alertes à la seule différence de calendrier.

| Horizon | Alertes parmi 18 trajectoires historiques |
|---|---|
| S20 | concepts 18 ; theme-coverage 18 ; proof 2 ; transfer-proof 2 ; cross-session-transfer 1 |
| S65 | concepts 10 ; proof 6 ; transfer-proof 5 ; cross-session-transfer 4 ; core-debt 2 |
| S153 | cross-session-transfer 2 ; core-debt 1 ; transfer-proof 1 |
| S180 | core-debt 4 ; transfer-proof 1 ; cross-session-transfer 1 |

Les alertes de rappel fondamental à S180 concernent aide/11, cible/11, faible/11 et faible/47 ; transfert à S180 : faible/103. Ces écarts ne sont pas déclarés résolus. Sensibilité : les six variantes ont concepts/theme-coverage à S20, cinq ont concepts à S65, une a transfer-proof/cross-session-transfer à S65. Sémantique : trois profils ont concepts/theme-coverage à S20, concepts à S65 ; faible/103 a aussi proof, transfer-proof, cross-session-transfer à S65. Les comparaisons restent rouges.

## Décision de périmètre et état
M7-F a intégré les cinq livraisons, vérifié l'union 3000/3000, conservé les 98 harmonisations et les dix textes V5, livré 199 corrections (297 harmonisations au total), exécuté les contrôles historiques et publics et investigué l'échec S20. Le moteur et les calendriers ne sont pas modifiés pour faire passer l'ancienne comparaison. Les écarts adaptatifs résiduels sont isolés dans [#604](https://github.com/CapGui13/QPJB/issues/604), distinctement de la refonte éditoriale. Ils ne constituent pas une régression M7-F dans les 18 trajectoires publiques testées ; ils n'établissent ni une conformité universelle SEF ni la qualité réelle de l'apprentissage humain.

Mission M7-F (intégration, recette et investigation) : terminée. Validation globale de l'optimisation adaptative historique : non acquise ; PR #591 reste brouillon, aucun feu vert de publication, aucune fusion main ni mise en production. Ce rapport et REPRISE constituent une mise à jour documentaire après le SHA testé, sans modification fonctionnelle.
