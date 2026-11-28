# Rappels espacés — laboratoire indépendant

Base publiée : 4048e406ca6841a6cbc8e5e42e6118f9eb38351d (PR608). Ne pas fusionner ce laboratoire comme une modification de production. Les candidats sont injectés uniquement dans une VM de test, aucun fichier de production n'est modifié.

## Premiers essais locaux, graine 47

Bonus de 90 points pour un candidat de maintenance éligible, nouvelle famille et ID, concept absent du deck courant, pas d'erreur récente, une seule séance de preuve indépendante, ancienneté >=9, S27–65. Les priorités, prérequis, règles d'erreur et ordre éditorial ne sont pas modifiés. Les autres variantes ajoutent une restriction au profil natif de sélection.

| Profil | Concepts | Notions sur une séance (base → once) | Max intervalle | Intervalles >20 | Intervalles >14 |
|---|---:|---:|---:|---:|---:|
| parfait | 99 | 16→9 | 35→36 | 12→11 | 22→24 |
| moyen | 99 | 19→13 | 50→33 | 11→7 | 25→24 |
| fragile | 99 | 22→21 | 38→36 | 8→12 | 16→23 |
| irregulier | 99 | 21→14 | 40→31 | 10→8 | 19→17 |
| progressif | 99 | 21→16 | 44→44 | 14→10 | 29→32 |
| stayman | 99 | 25→20 | 32→29 | 14→10 | 29→24 |

Autres essais sur parfait : bonus tardif S54 (13 concepts vus une seule séance, max 39, 15 intervalles >20), bonus d'âge seul (18, 33, 14), non retenus. Garde non-weak : fragile 22 concepts sur une séance, 10 intervalles >20, moyen 13/7. Garde strong : fragile et moyen identiques à base sur cette graine. Le bonus sans garde présente un compromis réel, pas une amélioration universelle. Aucun candidat activé.

## Recette
6 profils × 3 graines × 4 variantes = 72 parcours et 46 800 réponses simulées, à exécuter sur CI. Journal complet des questions, comparaisons de couverture et contrastes, répétitions, jours et séances, preuves indépendantes et remédiation. Les 26 premières séances doivent être exactement identiques à la base pour chaque paire. Les avertissements ne sont pas masqués : une campagne exécutée n'est pas un visa pédagogique.

## Suite
Analyser les compromis par profil et graine ; chercher une variante conservant les acquis, en particulier la remédiation fragile et les contrastes. Comparaison longitudinale de rétention synthétique à réaliser séparément : ces tirages de réussite ne mesurent pas la mémorisation humaine.

## Reprise de la campagne
Le premier run 46196046434 a échoué avant la production des rapports sur l'assertion S1–26. Les tableaux issus de VM différentes sont convertis en tableaux natifs avant comparaison ; l'assertion reste stricte, maintenant séance par séance avec contexte profil/graine/variante. Correction a13a528. Ajout d'une synthèse qui vérifie les 18 rapports, les 65 séances, les 650 réponses, l'identité des 26 premières séances et les deltas recalculés. Toute matrice incomplète échoue avec rapport partiel conservé. Aucune activation, aucun résultat multi-graine encore confirmé.

## Campagne 1 : résultats confirmés
Run 46196266805, 18 jobs de comparaison réussis, 54 résultats candidats lus dans les logs, 46800 réponses synthétiques. Synthèse : once = 1 perte de couverture (irrégulier/11), 3 pertes de contraste (progressif/89, moyen/89, progressif/47), 14/18 cas avec alertes, Δ notions vues une séance -101, Δ intervalles >20 -21, Δ preuves sur deux séances +111. guarded : 1, 3, 14/18, -91, -25, +96. strong : 0, 1 (moyen/11), 9/18, -54, -7, +60 ; profils fragiles inchangés. Aucun candidat retenu. La phase 1 demeure reproductible en déclenchement manuel.

## Phase 2 — substitution de maintenance protégée
Trois variantes testées uniquement dans VM : freeStrong, freeMiddle, lateStrong (99 concepts déjà exposés). Au plus une substitution par séance ; uniquement dans le classement natif de maintenance hors priorité et hors raison forcée, sans modifier la composition M1/M4. Le candidat doit être une nouvelle famille dans la même rubrique, difficulté et stade, et le coût de score <=48. L'exercice déplacé doit appartenir à un concept non fondamental, hors objectif courant, déjà prouvé dans deux séances, récent (<=8), sans erreur ni rappel dû. Le nouveau concept doit avoir une preuve indépendante sur une seule séance et être ancien (>=9). Tous les filtres natifs, éligibilité et quotas restent applicables. Aucune activation. Les résultats pourront être nuls ; ne pas retenir une variante sur la seule absence de changement. Phase 2 : 72 parcours/46800 réponses à exécuter.

## Campagne 2 : clôture
Run 46196574718 : 18/18 comparaisons et synthèse réussies. 46800 réponses synthétiques ; 54 comparaisons de candidats. freeStrong, freeMiddle, lateStrong : 0 perte de couverture, 0 perte de contraste, 0 alerte, mais aussi 0 modification des métriques dans chacun des 18 cas. Aucun candidat retenu : l'absence de régression ne démontre aucun bénéfice. Total phases 1–2 : 93600 réponses.

## Phase 3 — mini-rappels facultatifs, sans remplacement
Le chemin foundationRecalls existant n'accepte les historiques qu'à partir de S66 ; ne pas le détourner. Expérimentation de lecture seule après S10, jusqu'à S60 : 3 QCM tous les 5 séances, 4 tous les 10, ou 2 tous les 5. Priorité aux concepts rencontrés une seule séance, puis ancienneté >=5 séances ; uniquement notion exposée et preuve indépendante guidée, dernière réponse guidée réussie, pas de fragilité locale, difficulté <= cible locale et niveau déjà réussi, éligibilité native, familles distinctes. Une erreur au mini-rappel reporte ce concept jusqu'à une nouvelle exposition guidée. Les réponses facultatives sont consignées dans un journal expérimental distinct, jamais dans l'état guidé. Vérification de l'état sérialisé avant/après chaque proposition et à chaque séance. 18 trajectoires guidées de référence (11700 réponses) et trois scénarios additionnels chacun. Mesurer bénéfice de couverture répétée, intervalles, rappels en retard et coût réel en questions supplémentaires ; pas de preuve de mémorisation humaine. Aucune modification du moteur, de la sauvegarde, de l'interface ni de production.

## Phase 3 — résultats confirmés
Run 46196919697 : 18/18 jobs réussis. Sur 18 parcours guidés (11700 QCM), light5 : 354 QCM additionnels, -175 notions vues une seule séance, +150 notions réussies indépendamment sur plusieurs séances (mesure expérimentale). short5 : 523, -233, +212. short10 : 354, -186, +161. Les 18 cas bénéficient d'une réduction des notions vues une seule séance, sans toucher à l'état guidé. short10 est choisi pour le compromis charge/couverture : 16–20 QCM supplémentaires (19,67 en moyenne) et 10,33 notions revues en moyenne. Les intervalles >20 ne diminuent pas dans tous les cas, notamment chez les fragiles ; l'ajout d'une deuxième exposition très tardive peut aussi créer un intervalle auparavant non mesurable. Ce ne sont pas des preuves de mémorisation humaine.

## Phase 4 — prototype logiciel isolé
Module JS dans audits/, non chargé par le site ; quatre QCM facultatifs au plus en S10/20/30/40/50/60, deux au minimum si assez d'exercices éligibles. Journal séparé, versionné par révision du catalogue. Planification en lecture seule du vrai journal guidé ; aucun déblocage, aucune écriture du moteur. Reprise d'une mini-séance à son créneau, abandon explicite ou refus possibles, pas de double enregistrement. Changement de révision rejeté, aucune migration ou écriture de stockage effectuée. Recette : 18 trajectoires, comparaison des IDs au plan de phase 3, vérification de l'état guidé et de la reprise à chaque réponse, cas de refus, abandon, double réponse, fin prématurée et révision incompatible. La branche ne doit pas être publiée en l'état. Une éventuelle intégration UI, stockage réel et gestion des interruptions par changement de créneau nécessitent une recette séparée et une décision explicite.

## Phase 4 : validation
Run 46198664712 : 18/18 profils-graines, 89 mini-séances, 354 reprises après réponse, sélection identique au laboratoire. Training smoke 46198664654 réussi.

## Phase 5 : pré-intégration navigateur
Fonctionnalité derrière `?rappels-pilote=1` uniquement. Nouveau stockage indépendant qpjb-sef-rappels-pilote-01, révision calculée sur catalogue préparé et métadonnées ; aucune écriture du parcours guidé. Vérification du snapshot guidé et du stockage avant écriture ; conflit ou révision incompatible bloque le rappel sans écraser les données. Refus, reprise, abandon, réponses libres/propositions, explication, bilan. Export et remise à zéro incluent le stockage facultatif. Cache v118 et ressources ajoutées à la liste publique. Catalogue brut identique ; moteur guidé non modifié. Les tests navigateur restent à exécuter. Ne pas publier ni activer sans décision explicite.

Recette phase 5 ajoutée : deux navigateurs (WebKit mobile, Chromium bureau), fin de S10 réelle, réponses libres et assistées, interruption/reprise hors ligne, refus S20, ancienne révision conservée, export et remise à zéro ; comparaison stricte du stockage guidé. Six profils/graine 47 rejouent le module public. Résultats à confirmer.

## Phase 5 — reprise du 29 novembre
Run navigateur 46199473949 : six oracles réussis, deux navigateurs bloqués avant lancement par l'assertion imposant des rappels en S10 et S20. L'artefact de phase 4 parfait/47 (15284866459) montre exactement cinq créneaux actifs, S20/30/40/50/60, quatre questions chacun : S10 est légitimement vide. Correction du scénario 6a7c349 : horloge journalière identique à l'oracle, absence d'offre S10 testée explicitement, fin réelle S20 et refus S30 ; assertions sur l'identité des IDs, la sauvegarde et l'export conservées. Aucune modification du planificateur ni du moteur. Recette des deux navigateurs à confirmer sur le nouveau commit.

Référence historique 46199473914 : artefact 15285171196 comparé au dernier artefact P4 publié 15282273729. Objets comparison et crossResume strictement identiques, aucune violation avant/après ; à S20 : -6 concepts, -1 famille, -2 preuves, -8 preuves indépendantes, alertes concepts et theme-coverage identiques. Il s'agit du signal historique déjà documenté dans la PR608, non d'une nouvelle régression de ces mini-rappels. Le contrôle demeure rouge ; les tâches semantic, sensitivity et longitudinal dépendantes restent non exécutées. Ne pas convertir cet échec en succès. Aucune publication.
