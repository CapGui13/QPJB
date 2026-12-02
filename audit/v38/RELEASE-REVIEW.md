# V38 — état de livraison, 2 décembre 2026

Référence publiée V37 : `9a192ed2c9f9171f8028d18e9feacbc656403d4d`. Candidat testé : `8a116f3cee21a12acbfb2c70cdde640b8ab217ea`.

## Acquis vérifiés

- Inventaire de 3 008 QCM effectifs. M4 : 837 suppressions, 423 simplifications de contextes, 33 cartes avec annotations modifiées. 720 contextes visibles ; aucune modification des mains, réponses, choix ni justifications.
- Recette [inventaire](https://github.com/CapGui13/QPJB/actions/runs/46865317983), [intégrité](https://github.com/CapGui13/QPJB/actions/runs/46865317624), [smoke](https://github.com/CapGui13/QPJB/actions/runs/46865317561), [navigateur](https://github.com/CapGui13/QPJB/actions/runs/46865317789) : réussies.
- [Comparaison V37 / V38](https://github.com/CapGui13/QPJB/actions/runs/46865317558) et [S61](https://github.com/CapGui13/QPJB/actions/runs/46865318082) : 13 profils réussis dans chaque recette.
- S61 : remplacement conditionnel du rappel SEF-C-010 par SEF-V4-104-1, une occurrence good85/47 ; preuve sur deux séances, trois familles. Aucun contraste perdu.
- Prototypes adaptatifs rejetés retirés du moteur. Le mécanisme V37 reste actif. M3 (accélération stable 80–90%) non résolu.

## Mesures V37 → V38

| Profil | Nouvelles familles réussies interséances | Retards objectifs | Erreurs non résolues |
|---|---:|---:|---:|
| same | 398→396 | 4→4 | 0→0 |
| increase | 473→471 | 2→2 | 0→0 |
| decrease | 412→406 | 13→12 | 0→0 |
| fragile | 233→230 | 18→10 | 193→193 |
| alternating | 438→422 | 13→5 | 0→0 |
| reviewerror | 475→471 | 9→2 | 0→0 |
| good80 | 357→352 | 15→9 | 70→77 |
| good85/11 | 382→380 | 11→4 | 42→41 |
| good85/47 | 374→368 | 13→5 | 42→36 |
| good85/103 | 377→374 | 13→4 | 40→40 |
| good90 | 404→392 | 13→4 | 12→10 |
| good85same | 341→332 | 14→14 | 40→43 |
| good85assisted | 377→375 | 11→4 | 0→0 |

Les 13 parcours couvrent tous les concepts objectifs ; aucun des contrastes mesurés dans les fenêtres de récupération n'est perdu. Les simulations à réussite imposée ne démontrent pas un gain d'apprentissage réel. Les pertes de transfert et les erreurs supplémentaires pour good80 et good85same restent des réserves, et ne sont pas annulées par la réussite technique.

## Recettes historiques

- [Comparaison longue V37](https://github.com/CapGui13/QPJB/actions/runs/46865317847) : rouge, la recette garde sa référence V36 (805310d8), les changements éditoriaux V38 font diverger les decks ; assertion sur transfert same. Pas d'assouplissement.
- [Boutons natifs](https://github.com/CapGui13/QPJB/actions/runs/46865317966) : rouge. Au précédent candidat K, Chromium/WebKit standard et clic same/export réussis ; assertion de snapshot decrease S3 [1.5,10] échouée. Pas de modification des snapshots.
- Laboratoire durable précédent [46862933965](https://github.com/CapGui13/QPJB/actions/runs/46862933965) : les comparaisons historiques prennent un catalogue de 1915 IDs contre 3000, ou une référence publiée V36 d7eb4ddf. Archives lues : 15594839680, 15595052393, 15594504640, 15595750138, 15594462405. Exemple faible/47, comparaison V36, 126→73 nouvelles familles réussies au terme des 180 séances, avec zéro inéligible, doublon ou séance courte ; autonomie/47, 915→927. Ce sont des comparaisons historiques, pas une attribution causale à V38.
- Ajout d'une recette durable spécifique `tests/v38-durable-reference.cjs` (commits 7d02c6b5, 335b08e2) : mêmes modèles, garde-fous et seuils historiques, référence V37 exacte, 12 trajectoires (6 profils × 2 seeds), 180 séances. Important : ce laboratoire utilise les 3000 QCM bruts et les options moteur historiques par défaut, pas les 3008 cartes effectives ni le parcours public guidé. Il complète les deux recettes de livraison sans les remplacer. Résultats non encore connus.

## Décision

PR #684 reste brouillon. Pas de fusion/publication sans accord explicite. M2/M5 comportent des réserves, M3 non achevé ; ne pas présenter toutes les recettes comme vertes. Les gains éditoriaux peuvent être examinés indépendamment d'une refonte du moteur adaptatif. Aucun seuil historique n'est abaissé.


## Sélection du candidat B — 2 décembre 2026

Décision : arrêter l'optimisation itérative sur deux graines du laboratoire synthétique. Le candidat B (mode essential-plus de tests/fragile-v38-recombined.cjs) est intégré sans changement de son comportement testé. Le filtre anti-redondance et le correctif S61 restent actifs ; réservations prioritaires limitées à S3, S4, S7, S8 et S25 ; extensions expérimentales du programme désactivées. Tous les acquis éditoriaux sont conservés.

- [Campagne de recombinaison](https://github.com/CapGui13/QPJB/actions/runs/46908595100) : B = 13/13 parcours guidés et 10/12 trajectoires longues. Les deux substitutions locales ne résolvent pas le problème.
- [Échecs résiduels du candidat B](https://github.com/CapGui13/QPJB/actions/runs/46908595100/job/143557503838) : faible/47 à S180, preuves de transfert interséances 126→94, autonomie -40, dette de notions fondamentales +31 ; [cible/103](https://github.com/CapGui13/QPJB/actions/runs/46908595100/job/143557503914) à S65, dette +53, transfert 90→92. Aucune violation de taille, doublon ou éligibilité constatée dans ces deux cas.
- [Campagne suivante](https://github.com/CapGui13/QPJB/actions/runs/46916462203) : aucune des quatre variantes supplémentaires ne passe les deux cas résiduels. Pas de modification des seuils. Ce modèle est synthétique et ne remplace pas l'observation d'élèves réels ; ces régressions restent documentées, et ne constituent pas une validation complète.
- Les huit workflows de prototypes sont conservés en exécution manuelle uniquement sur la source historique épinglée 67f37b37dc25fe8dccb439d891f2c3d62a25383f, afin de ne pas répéter des centaines de comparaisons à chaque commit. La recette durable automatique compare désormais le moteur final (mode default) avec V37 ; les critères de rejet restent inchangés. Les recettes d'intégrité, de comparaison guidée et de navigateur natif restent actives.
- Les résultats d'interface et de l'analyse qualitative séance par séance restent à examiner sur ce commit intégré. M3 (accélération stable 80–90 %) non résolu. PR #684 brouillon, aucune autorisation de fusion/publication.



## Diagnostic de livraison après clôture du laboratoire de chaînes

Référence candidat exacte 44ae1ad7df9e305689ecacb79622f1eeb0982ed1. La recette contextes [46950261989](https://github.com/CapGui13/QPJB/actions/runs/46950261989), intégrité, smoke, navigateur standard et comparaison guidée V37/V38 sont vertes. Les boutons natifs [46950262467](https://github.com/CapGui13/QPJB/actions/runs/46950262467) échouent sur les deux navigateurs à decrease S3 : 1,5 au lieu de 1,4, dix concepts dans les deux cas. Ce premier écart masque les contrôles suivants. La recette longue [46950262456](https://github.com/CapGui13/QPJB/actions/runs/46950262456) s'arrête sur same native trajectory changed. Les snapshots historiques ne sont pas modifiés.

Durable avec référence V37 exacte [46950262432](https://github.com/CapGui13/QPJB/actions/runs/46950262432) : 9/12, 3000 QCM des deux côtés, zéro violation d'intégrité. Faible/47 à S180 : transfert interséances 126→76, dette +124, dette fondamentale +17, indépendance -56 ; cible/47 : à S153 300→277, à S180 361→339, preuves en retrait ; passe/47 à S65 149→132, preuves en retrait. Ces trois échecs sont propres à ce modèle synthétique brut, non une mesure sur des élèves réels.

Recette diagnostique séparée, sans toucher au moteur : quatre tests navigateurs V37 publiée/V38 sur Chromium et WebKit collectent tous les écarts de snapshots historiques, poursuivent la recette et rejettent quand même tout écart ; les autres assertions restent bloquantes immédiatement. Six comparaisons durables sur les trois profils rouges isolent le seul fichier moteur V38 avec le reste V37 (engine-only), puis le moteur V37 avec le reste V38 (other-only). Les assemblages hybrides ne sont pas des candidats à publication, et les vérifications historiques restent intactes. Aucun seuil modifié. Résultats à confirmer par CI. Pas de fusion/publication.


## Diagnostic terminé et candidat de repli éditorial

[46983889961](https://github.com/CapGui13/QPJB/actions/runs/46983889961) : V37 Chromium/WebKit 15/15 snapshots et tous les contrôles fonctionnels verts. V38 : mêmes six écarts dans les deux navigateurs (decrease S3/S4/S5 : difficulté 1,4→1,5 ; 1,1→1 ; 1,5→1,7 ; increase S3/S4/S5 : difficulté 2,2→2,1 ; 1,6→1,4 ; 1,9→2 et concepts 12→11, 14→13, 17→16). Les contrôles fonctionnels de clic, vote, sauvegarde, reprise, export, révision, protection des profils fragiles et migration ont tous abouti, même avec les écarts de snapshots. Le rejet des snapshots reste actif.

Les trois comparaisons engine-only reproduisent exactement les trois échecs durables ; other-only (quizz.html et quizz-auction-notes-v17.js) donne des métriques identiques à V37 à tous les checkpoints pour les trois profils. Aucun défaut d'intégrité. L'origine de ces régressions est donc isolée au fichier quizz-parcours.js dans le modèle brut testé. Cela ne démontre pas à lui seul que chaque correctif local est nuisible.

Décision : tester un candidat éditorial de repli, moteur strictement identique à V37 (SHA 9a192ed2c9f9171f8028d18e9feacbc656403d4d), tout le reste V38 intact. Les gains éditoriaux sont indépendants des changements expérimentaux du moteur. Ne pas publier ni modifier le moteur suivi par la PR avant les résultats. Campagne temporaire : 13 comparaisons guidées avec référence V37 et V38 actuelle, recette M2-A/M2-B intacte sur référence V37 ; rapport des pertes de contrastes et d'objectifs même en cas de rejet. 12 replays durables V37, 2 recettes navigateur strictes historiques. Si les contrastes V38 sont perdus, ne pas annoncer une validation pédagogique complète ; distinguer explicitement livraison éditoriale et progression adaptative M3. Aucun changement de seuil, catalogue ou sauvegarde. Pas de fusion.


## Repli éditorial : résultat définitif et dernière ablation du programme natif

[46993529188](https://github.com/CapGui13/QPJB/actions/runs/46993529188) : 12/12 comparaisons durables vertes, 2/2 navigateurs verts, 1/13 parcours guidés satisfait le filtre M2 (same). Repli éditorial pur rejeté comme V38 complète. Les trajectoires observées reproduisent V37 et perdent des contrastes en S3/S4/S7/S8/S25 ; good85/47, par exemple, retarde 13 groupes au lieu de 4, bien que son transfert brut soit plus élevé (374 au lieu de 357). Aucun concept objectif définitivement absent à S65 dans les neuf rapports examinés. Les gains éditoriaux restent préservables indépendamment, mais le repli n'est pas une validation complète.

Dernière ablation structurelle : à partir du moteur V37 exact, modifier uniquement les données PROGRAMME65 en S3, S4, S7, S8 et S25, où V38 réserve actuellement des contrastes hors budget natif. Partitionner les groupes S3 selon refus/soutien/invitation, placer 2SA fitté ensuite ; S4 selon Passe/2SA/3SA et minimum/maximum de l'ouvreur ; placer en tête les deux réponses Stayman de S7 et les conclusions avec/sans fit de S8 ; distinguer 2SA fitté et Truscott positif des alternatives S25. Aucun ID supprimé/ajouté, aucun QCM ni métadonnée modifié, aucun changement de quota, aucun verrou contourné. Le groupe de refus reste une décision distincte, pas une répétition artificielle. Les budgets natifs des profils faibles (3 en début de parcours) peuvent empêcher la couverture des quatre contrastes ; cette limite n'est pas masquée ni corrigée pour faire passer le test. Le changement de groupe ne constitue pas un ordre impératif d'affichage : logicalOrder reste natif. Le test vérifie l'identité exacte du moteur en dehors de la constante programme.

Campagne de 18 tests : 13 parcours guidés (comparés à V37 et V38, diagnostic de toutes les pertes et garde M2 intacte), 3 trajectoires durables rouges initiales, 2 navigateurs stricts. Pas d'extension à 12 durables tant que ce filtre ciblé n'est pas franchi. Aucun changement de production. Si ce candidat échoue, arrêter les variantes globales et soumettre le choix de périmètre de livraison ; ne pas relâcher les assertions.
