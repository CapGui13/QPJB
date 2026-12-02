# V38 — chaînes pédagogiques différées, deuxième passe

Référence moteur intacte : 8ebdde9b981618595b3f863a7c34c93cb0f8e53c.
PR laboratoire #687, base V38, sans publication.

## Cause et correction
Les groupes natifs ne réservent pas les preuves nécessaires aux variantes avancées ; une reprise différée de groupe ne se produit normalement que si son concept entier n'a jamais été vu. Les six candidats par échange post-sélection n'ont pas franchi tous les critères sur deux trajectoires. Le candidat plan travaille un pont éligible dans le budget ordinaire des groupes, sans modifier les seuils. Le candidat plan-balanced répartit en outre les groupes S62 entre contrôles, clés, ouverture forte et redemande forte, au lieu de privilégier cinq groupes forts successifs. Le profil fragile reste hors de l'expérimentation.

Fenêtres travaillées : Drury S33–35, ouvertures fortes S36–38, Multi-Landy S43–45, intervention/défense Michaëls S46–51, Dame S55–60, réinvestissement S62, cue-bids S63. Au plus un pont différé choisi par cours ; aucun déblocage par une réponse donnée dans le même cours.

## Replays préliminaires (ensemble partiel de modules)
65 cours + 13 révisions, 3008 cartes effectives, erreur synthétique déterminée par position. Aucun ID répété dans une séance, aucune carte inéligible, aucun concept perdu dans les replays contrôlés. Les révisions n'introduisent aucun concept hors de leur bloc. Ce n'est pas une validation navigateur ou durable S180.

| Profil / graine | Transferts avant → plan-balanced | Erreurs non résolues avant → plan-balanced | Contrastes gagnés | Contrastes perdus |
|---|---:|---:|---:|---:|
| good85 / 11 | 374 → 376 | 42 → 44 | 12 | 0 |
| good85 / 47 | 357 → 366 | 40 → 40 | 12 | 0 |
| good85 / 103 | 369 → 373 | 35 → 38 | 8 | 0 |
| good90 / 11 | 393 → 399 | 11 → 10 | 10 | 0 |
| fragile / 11 | 232 → 232 | 196 → 196 | 0 | 0 |

Trajectoire fragile strictement identique. Dans les quatre bons profils, S62 présente ouverture forte, redemande, contrôle et clés. Deux profils bons franchissent le critère conservateur, deux échouent à cause des erreurs résiduelles. Les trois graines good85 ne sont pas trois élèves réels.

Candidat plan avant rééquilibrage S62 : transfert 377/368/373/401 ; erreurs 44/40/38/10. Deux trajectoires perdaient le contraste contrôles S62. Rééquilibrage S62 seul (balance62) : transfert 373/356/371/393 ; erreurs 41/39/36/11 ; les quatre bons profils présentent contrôles et clés, mais les critères globaux ne sont pas tous franchis. Ne pas assouplir les assertions pour valider l'essai.

## CI et contrôle d'intégrité
La campagne laboratoire est définie avec cinq paires de replays en parallèle, mode plan-balanced par défaut. L'exécution GitHub n'a pas été confirmée à la date du diagnostic. La tentative directe incluant les modules durables a dépassé le temps d'exécution ; seuls les résultats partiels ci-dessus sont disponibles.

Sur la PR principale #684, le dernier contrôle de contextes échouait à SEF-001-1 car deepStrictEqual comparait des tableaux de deux VM distinctes. Correction de la comparaison des données intégrales dans le contexte hôte, commit 44ae1ad7df9e305689ecacb79622f1eeb0982ed1 ; reproduction minimale Node réussie (données identiques acceptées, main modifiée rejetée). Pas de changement QCM ou moteur. La nouvelle recette complète n'est pas confirmée.

Ancien candidat V38 8ebdde9 : recette guidée 13/13 verte, navigateur standard Chromium/WebKit vert, snapshots boutons decrease S3 rouges, durable V37→V38 9/12 (faible/47, passe/47, cible/47 rouges), ne pas prétendre avoir résolu M3.

## Décision
Conserver plan-balanced en laboratoire ; pas de fusion. Vérifier les résultats natifs complets et les longues trajectoires avant sélection. Ne pas multiplier les ajustements sur les graines pour obtenir artificiellement un résultat vert. Aucun changement de production.

## Passe suivante : confirmation native et validation indépendante

GitHub Actions [46952733571](https://github.com/CapGui13/QPJB/actions/runs/46952733571) confirme avec tous les scripts publics les cinq résultats plan-balanced ci-dessus (3/5 passent les critères, deux good85 échouent). Profil fragile strictement identique. Le correctif du contrôle de contextes sur #684 est désormais validé par [46950261989](https://github.com/CapGui13/QPJB/actions/runs/46950261989), inventaire et dix profils verts. La recette livraison contre V37 et navigateur standard sont vertes ; les recettes durables et difficulté longue ne sont toujours pas toutes vertes.

### Modèles d'erreurs additionnels

La recette historique place les erreurs selon la position dans le deck ; un changement de sélection peut donc changer le QCM raté sans changer l'aptitude. Le nouveau fichier tests/v38-chain-stable-errors.cjs utilise un tirage déterministe par graine, identifiant de QCM et numéro de tentative. Le modèle concept ajoute des lacunes persistantes et un effet borné des expositions antérieures. Ces hypothèses synthétiques ne sont pas calibrées sur des élèves réels et ne remplacent pas la recette historique. La difficulté entre dans la probabilité d'erreur : pour une expérience de reclassement, cela constitue un facteur de confusion supplémentaire.

Résultats plan-balanced, exécution directe avec 11 modules, vérifications de la recette de référence conservées :

| Modèle / profil / graine | Transferts | Erreurs restantes | Contrastes gagnés | Perdus |
|---|---:|---:|---:|---:|
| item / good85 / 11 | 372 → 376 | 41 → 33 | 7 | 0 |
| concept / good85 / 47 | 376 → 380 | 35 → 36 | 7 | 0 |
| item / good85 / 47 | 373 → 372 | 43 → 47 | 8 | 0 |
| concept / good85 / 103 | 385 → 379 | 38 → 46 | 7 | 1 |
| item / good90 / 103 | 409 → 412 | 11 → 8 | 4 | 0 |

2/5 franchissent tous les critères ; les gains de contraste sont réels dans le modèle mais la régression sur concept/103 interdit de conclure à une amélioration générale. Aucun objectif conceptuel perdu. Les 10 scénarios historiques et additionnels sont maintenant dans une seule matrice native ; ne pas relâcher les assertions.

### Variante plan-protected

Le pont différé n'est choisi qu'après le budget ordinaire des objectifs et les reprises natives ; deux places restent libres. S62 conserve son équilibrage avant la sélection. Résultats partiels :

| Modèle / profil / graine | Transferts | Erreurs restantes | Contrastes gagnés | Perdus |
|---|---:|---:|---:|---:|
| positional / good85 / 11 | 374 → 374 | 42 → 44 | 11 | 0 |
| positional / good85 / 47 | 357 → 358 | 40 → 41 | 11 | 0 |
| positional / good85 / 103 | 369 → 372 | 35 → 40 | 8 | 0 |
| item / good85 / 11 | 372 → 374 | 41 → 34 | 9 | 0 |
| concept / good85 / 103 | 385 → 380 | 38 → 38 | 8 | 0 |
| positional / fragile / 11 | 232 → 232 | 196 → 196 | 0 | 0 |

2/6 passent (fragile compris). Cette variante ne remplace pas plan-balanced.

### Hypothèse éditoriale Dame d'atout

V1-M6-006 (D3) demande de montrer la Dame et un Roi annexe. Douze cas directs D4 demandent de répondre à une question à la Dame explicitement annoncée, avec retour négatif au palier de cinq disponible. Le laboratoire queen teste un reclassement homogène en D3, en préservant tous les prérequis, mains, séquences et réponses. Les cas à palier forcé et aux Rois restent D5. Ce n'est pas une modification du catalogue public.

Sur le profil good85/11 positionnel, queen seul améliore transfert 374→377 et erreurs 42→41 ; sur good85/47, 357→355 et 40→40 ; sur good85/103, 369→370 et 35→36. Sur concept/103, 385→385 et 38→36 mais perte du contraste contrôles S62. Sur fragile/11, transfert 232→234 et erreurs 196→197, trajectoire modifiée : rejet en l'état. plan-queen combiné échoue sur les deux scénarios testés. Ne pas choisir la classification en fonction des graines ni intégrer sans une justification éditoriale et validation plus larges.

## Décision de cette passe

Le test de contextes est réellement corrigé et vert sur #684. plan-balanced reste le meilleur candidat parmi les variantes de ponts testées, mais n'est pas prêt à fusionner. Les hypothèses alternatives restent confinées au laboratoire #687. Une future décision pédagogique devra tenir compte des limites de métriques synthétiques et des trajectoires durables, et pas seulement des contrastes retrouvés. Aucun changement de production.


## Passe 3 — ablation des priorités et diagnostic de dette (02/12)

La campagne [46955795379](https://github.com/CapGui13/QPJB/actions/runs/46955795379) est terminée : plan-balanced passe 5/10, échoue 5/10 (tous good85). Les deux modèles indépendants confirment les régressions : concept/103 385→379 transferts et 38→46 erreurs ; item/47 373→372 et 43→47 ; concept/47 376→380 et 35→36. Le candidat ne doit pas être intégré.

Nouvelle ablation : plan-slack place les ponts explicites uniquement après objectifs, reprises, preuves différées, thèmes et anticipation native, avant le remplissage générique. Il conserve l'équilibrage S62. plan-slack-no-balance retire cet équilibrage ; balance62 isole l'équilibrage sans pont ajouté. Au plus un pont éligible par séance et aucun seuil modifié. Les trois variantes sont comparées sur les mêmes dix scénarios, soit 30 paires de parcours. Les rapports reconstruisent la dette par identifiant, distinguent absence de présentation, absence d'erreur et erreur réparée dans l'autre trajectoire ; ils listent les séances divergentes. La comparaison reste descriptive, pas une attribution causale. Les critères conservateurs demeurent strictement inchangés. Résultats à confirmer par CI ; aucune publication.


## Passe 4 — comparaison à historique identique

Campagne [46956580932](https://github.com/CapGui13/QPJB/actions/runs/46956580932) terminée : plan-slack 4/10, plan-slack-no-balance 5/10, balance62 4/10 ; fragile identique dans les trois. Aucune variante globale retenue. Sur les modèles positionnels, les changements déplacent de nombreuses erreurs vers d'autres identifiants ; les modèles item/concept confirment néanmoins des reprises manquées. Pour plan-slack, les trois good85 positionnels divergent dès S33 ; exemple good85/103 : transferts 369→364, dette 35→41 malgré quatre contrastes gagnés et aucun perdu. Dans le modèle item good85/11, dette 41→31 et transferts 372→379. Ne pas sélectionner sur une seule graine.

Nouvelle méthode : sur les fenêtres S32–39, S42–51 et S53–63, rejouer la sélection de chaque candidat à partir du même état natif sérialisé avant sélection. Contrôle placebo natif strictement identique ; aucun résultat hypothétique n'est enregistré. Mesurer les concepts, groupes et identifiants d'erreurs antérieures retirés, contrôler l'éligibilité native et l'intégrité de la séance. Comparer plan-balanced, plan-slack-no-balance, balance62 (S62 uniquement) et same-concept. Ce dernier tente un échange local seulement à concept identique, décision redondante/récemment réussie, groupes couverts et protections natives inchangés. Tester aussi same-concept sur les dix parcours complets avec le filtre conservateur précédent. Les résultats d'historique fixe sont des diagnostics immédiats et non une preuve d'apprentissage durable. Aucun moteur de production modifié.


## Passe 5 — historique fixe confirmé, diagnostic des blocages

Campagne [46973718946](https://github.com/CapGui13/QPJB/actions/runs/46973718946), remplacement du run push annulé : dix trajectoires same-concept inchangées (1/10 acceptée, fragile ; les neuf autres rejetées car aucun contraste gagné, pas de régression). Les dix replays à historique fixe ont produit leurs résumés. Sur 290 états natifs, plan-balanced modifie 134 sélections, perd au moins un concept dans 67 états, au moins un groupe actif dans 84 états et au moins un identifiant de dette dans 3 états. plan-slack-no-balance modifie 89 sélections, perd un concept dans 83 états, aucun groupe actif ni identifiant de dette. balance62 change 8/10 états S62, perd un groupe dans ces 8 états et un concept dans un état. same-concept : zéro échange sur 290 états. Ces comptages sont par état, pas par élève réel, et la perte d'une couverture locale n'est pas nécessairement une perte définitive.

Nouvelle expérience contrast-local : même concept et même difficulté, décision redondante dans le deck ou succès exact autonome récent, pas de sacrifice de groupe ni de rappel dû ; éligibilité et seuils de maîtrise inchangés. Le critère de sélection du donneur est local plutôt que la preuve de trois familles du concept, qui reste intacte pour les déblocages. Aucun ajustement selon les graines. Instrumentation des raisons de blocage : présence au catalogue, dans le pool, éligibilité, famille nouvelle, protections de rappel, concept, redondance, groupe unique, preuve du donneur, difficulté et ordre. Les observations proposées sont séparées des échanges effectivement présents dans le deck final. Comparaison à historique fixe plus replay longitudinal sur dix scénarios. Déclenchement automatique uniquement sur PR afin d'éviter l'annulation push/PR redondante. Aucun changement de production.


## Passe 6 — distinguer la couverture, le pool et les prérequis

Campagne [46974256556](https://github.com/CapGui13/QPJB/actions/runs/46974256556) : historique fixe 10/10 ; contrast-local 1/10 au filtre longitudinal (fragile). Sur 290 états natifs, un seul échange effectif, sans perte de concept, groupe ou dette. Les propositions de plan-balanced sont maintenant dédupliquées et filtrées sur le deck final (105 ponts effectifs ; 134 sélections modifiées). Les autres mesures de couverture confirment la passe précédente.

Les diagnostics contrast-local comptent 52 règles Multi-Landy réponse et 5 Michaëls intervention dont tous les donneurs envisagés relèvent d'autres concepts ; 26 règles fortes.redemande avec protection des reprises ou des groupes uniques ; 32 règles Michaëls défense (12 sans source, 20 sans candidat frais distinct) ; 144 règles Dame/Rois dont 108 sans source. Ce sont des occurrences de règles et de donneurs, non des élèves distincts. L'absence de source ne démontre pas à elle seule une insuffisance du catalogue ni un verrou de prérequis.

Nouvelle expérience coverage-local : le donneur peut relever d'un autre concept uniquement si ce concept reste représenté dans le deck et si le thème et la difficulté sont identiques ; mêmes protections de reprise, d'objectif, de redondance/succès exact et d'ordre. Aucun ajout de place, aucun changement des preuves. Les comparaisons à historique fixe vérifient explicitement l'absence de perte de concept, de groupe et de dette. En parallèle, la totalité des cartes correspondant à chaque règle est examinée en lecture seule : identifiants réellement éligibles hors source et raisons du verrou natif. Aucun élargissement du pool dans cette expérience. Ce diagnostic doit permettre de choisir ensuite entre enrichissement éditorial, meilleure allocation des objectifs ou aucune correction. Pas de publication.
