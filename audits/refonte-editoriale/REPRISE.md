# REPRISE — M7 #584 — intégration finale
Contrat #577. Base figée 792e0e31c26b291649e5e45f065bb828a9abd191. Branche editorial/20261128-integration.
## Intégration
- M1 incorporée par avance rapide de la seule branche d'intégration jusqu'au SHA ba5d93bd545f3abe2cd0a2fa6eb0544383db2beb. Aucune fusion vers main.
- Cinq patches originaux et leurs REPRISE.md conservés dans audits/refonte-editoriale. Normalisation à la lecture des trois schémas (oldExplain/newExplain, enveloppe byId, old/new).
- Catalogue intégré : commit 7ca0e3161156e02c1357909cc6296c90bcee68c9 ; priorité absolue aux sept textes historiques V5, les trois variantes restent isolées dans le module de M1. 2999 changements d'explication, SEF-Q685-D-146 inchangée. Aucun autre champ ni métadonnée modifié.
- Seconde lecture ciblée : 93 QCM signalés par comparaison textuelle des plages H/HL/HLD et 10 par disparition de la locution non forcing (signal indicatif, pas preuve d'erreur). 17 ajustements documentés dans harmonisation-m7.json, dont seuils du soutien, deux faibles, distinction des cue-bids, et conservation explicite de l'hypothèse 1SA non forcing du catalogue. Pas de changement de système ni de réponse. Les dix textes V5 ne sont pas modifiés.
- Catalogue final : blob 357d3a71893d4dda66ea49675fe67c0915106165, 647374 -> 365797 caractères.
## Contrôles réellement effectués
- Lecture et reconstruction indépendante depuis les blobs GitHub : 3000/3000 IDs, 600 par lot, plages exactes, 0 chevauchement, 0 manque, 0 ancienne explication discordante, 0 nouvelle vide.
- Relecture du catalogue final commité et des cinq patches conservés : correspondance stricte des 3000 explications après priorité V5 et 17 retouches ; tous les autres champs identiques.
- Exécution du module éditorial réel en JavaScript : 3003 objets effectifs, 10 explications V5 exactes, 10 réponses et IDs attendus ; classification et affichage des 3000 contextes strictement égaux au manifeste (1293 masqués, 1183 abrégés, 524 intégraux). Données de contexte non modifiées.
- Test reproductible tests/editorial-m7-integration.cjs ajouté. Workflow M1 élargi à M7 (Node, diagnostic historique, Chromium, WebKit, site construit et hors ligne).
- M1 au SHA ba5d93b : workflow éditorial complet, intégrité, inventaire et Training smoke réussis ; laboratoire durable général en échec. M1 a établi précédemment que le diagnostic historique est déjà présent sur la base immédiate (drapeaux concepts/theme-coverage à S20) ; ne pas supprimer ni traiter comme vert. Les résultats M1 ne remplacent pas la recette du SHA M7.
## Recette M7 et correction de compatibilité
- SHA c9b2004 : intégrité du catalogue, inventaire public, smoke training, recette Node V5/contextes/intégration, Chromium et WebKit (y compris site construit et hors ligne) réussis. Workflow éditorial : https://github.com/CapGui13/QPJB/actions/runs/46162568525.
- Deux échecs identifiés : garde historique AUDIT3000 (Changed unlisted exercise), et couverture des retours pédagogiques durables (empreintes signées incluant explain).
- SHA 761566b : vue diagnostique de la seule révision M7 approuvée, 2999 entrées ; empreinte versionnée et contrôlée avant accès à l'ancienne preuve. Le texte canonique affiché reste nouveau, sans modification de main, réponse, choix, contexte ni moteur de sélection. Les variantes V5 inédites ne sont pas assimilées à des QCM historiques. Garde historique : validation de la reconstruction M7, vérification du blob exact, puis comparaison des preuves originales ; aucun contournement global.
- Comparaison V8 réellement exécutée sur les blobs GitHub : 9000 mauvaises réponses proposées, 2065 retours durables ciblés avant et après, zéro différence des diagnostics et remédiations hors nouveau texte canonique. Test permanent tests/editorial-m7-diagnostics.cjs. Tests de rejet des modifications non autorisées (main, réponse, choix, contexte, explication) ajoutés à la recette.
- PR globale brouillon #591 : https://github.com/CapGui13/QPJB/pull/591.
## Restant / garde-fous
- Constater la recette du dernier SHA après correction des diagnostics ; ne pas assimiler les résultats navigateur du SHA précédent à ceux du nouveau SHA.
- Les cinq lots attestent une lecture éditoriale individuelle ; M7 a contrôlé la couverture et procédé à une revue ciblée, mais n'atteste pas une contre-expertise SEF indépendante exhaustive des 3000 corrigés. Les hypothèses SEF explicites du catalogue, notamment 1M-1SA non forcing, sont conservées.
- PR globale brouillon jusqu'à validation des contrôles et clôture de la revue. Ne pas fusionner les PR individuelles, ne pas déployer.


## Reprise après saturation de la conversation — contrôle complémentaire
- SHA e43547059c6865fa5817cdad4f89753b09d8de4e : vérification des résultats terminés sur GitHub Actions : les quatre jobs éditoriaux (recette Node, diagnostic-base, Chromium, WebKit) sont verts (https://github.com/CapGui13/QPJB/actions/runs/46163086838). Le laboratoire durable général : quick et les deux jobs navigateurs verts ; historical-reference en échec (exit 2), sensitivity/longitudinal/semantic ignorés à cause de cette dépendance (https://github.com/CapGui13/QPJB/actions/runs/46163086813). Ne pas assimiler ces tests non exécutés à une réussite.
- Comparaison textuelle des 3000 patches (17 harmonisations déjà incluses), avec six familles de signaux : forcing de manche, forcing un tour, conventions locales, vulnérabilité, position, arrêt. Les signaux se recouvrent, sont imparfaits et ne constituent pas une contre-expertise SEF indépendante.
- Huit compléments éditoriaux appliqués dans le manifeste harmonisation-m7.json (25 retouches au total) : SEF-L22-005, SEF-Q685-A-107, SEF-Q400-D-067, SEF-Q685-D-048, V2-M3-020, V2-M5-001, SEF-L01-E-04, SEF-Q400-C-002. Restauration de nuances présentes dans les explications sources ; aucune nouvelle convention ou réponse. Nouveau blob catalogue afee8d791d77824a36f9552b53a3ba471a122bf4.
- Contrôles effectués en JavaScript sur les blobs : 3000 objets avant et après, exactement huit explications changées, tous les autres champs inchangés, signature précédente vérifiée puis recalculée pour chaque ID concerné ; les preuves historiques restent identiques. Garde du blob catalogue actualisée, sans élargir son périmètre. La CI du nouveau SHA doit être constatée séparément.
- Limites : contre-expertise SEF indépendante exhaustive encore non réalisée ; laboratoire longitudinal historique non résolu. PR brouillon, aucune fusion, aucun déploiement.

## Passe suivante : vérification de la recette et contrôle indépendant ciblé
- La recette éditoriale du SHA aa508f8 est entièrement verte (Node, diagnostic historique, Chromium, WebKit), ainsi que l'intégrité, le smoke et l'inventaire. Les deux navigateurs du laboratoire et son quick sont verts. historical-reference reste en échec, et ses trois dépendants ne sont pas exécutés. Le diagnostic historique comparatif est strictement identique à la base (S20 concepts/theme-coverage).
- Contrôle additionnel réellement exécuté en V8 : 3000 QCM structurellement valides, 2075 valeurs H initiales vérifiées, 14 affirmations de régularité initiales vérifiées ; 276 contrôles de règles sur 276 QCM distincts, zéro drapeau. 43 contextes Blackwood/RKCB/30–41/41–30 identifiés, zéro masqué. Rapport : audits/refonte-editoriale/CONTROLE-INDEPENDANT-M7.md. Test reproductible ajouté sans modifier le contenu fonctionnel.
- Contre-expertise SEF indépendante exhaustive encore non attestée. Échec historique hors périmètre éditorial, conservé sans masquer. PR brouillon, aucune fusion, aucun déploiement.

## Relecture qualitative individuelle — passe 1
- CI du commit 4871e57 : recette éditoriale, intégrité, inventaire et smoke réussis. Laboratoire durable en échec historique. Sources : https://github.com/CapGui13/QPJB/actions/runs/46164299449 et https://github.com/CapGui13/QPJB/actions/runs/46164299262.
- Lecture individuelle des 201 ouvertures, 139 réponses mineures, 157 réponses majeures, 156 chelems et 96 ouvertures fortes : 749 QCM distincts sur 3000, 2251 restant à relire. Manifeste détaillé par ID : audits/refonte-editoriale/REVUE-INDIVIDUELLE-M7-01.json.
- 14 précisions éditoriales appliquées, portant le total M7 à 39. Priorité V5 conservée ; notamment différence entre seuil débutant QPJB 15–17 H et nuance 15–17 HL rapportée pour SEF 2024, retrait de détails génériques inadaptés à la main, distinction cue-bid/Splinter, précision des réponses fortes et des clés. Aucun autre champ modifié ; aucune modification du moteur ni des contextes.
- Contrôles V8 exécutés sur les blobs : 3000 objets conservés, seules 14 explications changées, anciennes signatures vérifiées et recalculées pour les ID concernés ; preuves historiques inchangées. Nouveau blob 32bb5a436c7ca842e469d35e8c7d11b062855cf3, garde exacte actualisée. CI du nouveau commit à constater.
- Les 2251 autres QCM ne sont pas déclarés relus individuellement au titre de cette seconde passe. Aucune fusion ni mise en production.
MISSION DÉFINITIVEMENT TERMINÉE : NON.

### Relecture individuelle M7 — deuxième tranche

- 288 QCM supplémentaires relus : barrages 108, Roudi 91, Drury 89.
- Cumul : 1 037 / 3 000, reste 1 963.
- 9 précisions (Roudi : force précisée en cas de fit ; Drury : distinction courte promise/couleur révélée, soutien après Passe ; barrage : relais et prolongation non forcing). Total harmonisations : 48.
- Preuve : `audits/refonte-editoriale/REVUE-INDIVIDUELLE-M7-02.json`. Contrôle local des 3 000 objets, seules les 9 explications ont changé. CI de cette révision à constater.
- MISSION DÉFINITIVEMENT TERMINÉE : NON. Aucune fusion ni publication.


### Relecture individuelle M7 — troisième tranche
- 145 QCM supplémentaires : Multi-Landy 70 et Michaëls 75. Cumul 1 182 / 3 000, reste 1 818 ; aucune intersection avec les deux premières tranches.
- Six précisions rédactionnelles (minimum d’atouts, vulnérabilité, accord QPJB), total 54 harmonisations. Aucune autre donnée modifiée.
- Manifeste : `audits/refonte-editoriale/REVUE-INDIVIDUELLE-M7-03.json`. Contrôle V8 des 3 000 objets, des 2 999 signatures diagnostiques et conservation des preuves historiques. Nouveau blob 448a0576c7ce2e4146666066276ee09352ef5a81.
- CI éditoriale du SHA 0d3a907 : verte ; CI de cette révision à constater. Échec historique S20 non résolu. Aucune fusion ni publication.
- MISSION DÉFINITIVEMENT TERMINÉE : NON.


### Relecture individuelle M7 — quatrième tranche
- 192 QCM supplémentaires : Rubensohl 92 et réveils 100. Cumul 1 374 / 3 000, reste 1 626 ; aucune intersection avec les tranches précédentes.
- 25 explications précisées ; 79 harmonisations distinctes. Unification des unités H/HL pour les zones de réveil ; 14–17 HL sur deux faible selon le document SEF 2024 du Comité de l’Adour ; maintien des variantes Rubensohl QPJB. Aucune autre donnée modifiée.
- Manifeste : `audits/refonte-editoriale/REVUE-INDIVIDUELLE-M7-04.json` (sources et changements). Contrôle V8 des 3 000 objets, des 2 999 signatures diagnostiques et conservation des preuves historiques. Nouveau blob a69e638a9d8a48e1e188f0e1a06c65c7f03ee08c.
- CI de cette révision à constater. Échec historique S20 non résolu. Aucune fusion ni publication.
- MISSION DÉFINITIVEMENT TERMINÉE : NON.


### Relecture individuelle M7 — cinquième tranche
- 227 QCM supplémentaires : après fit 107 et couleurs forcing 120. Cumul 1 601 / 3 000, reste 1 399 ; aucune intersection avec les tranches précédentes.
- 19 explications précisées ; 98 harmonisations distinctes. Minimum d'atouts garanti, essai dans l'autre majeure, arrêts des couleurs non nommées naturellement et distinction auto-forcing/forcing de manche. Aucune autre donnée modifiée.
- Manifeste : `audits/refonte-editoriale/REVUE-INDIVIDUELLE-M7-05.json` (sources et changements). Contrôle V8 des 3 000 objets, des 2 999 signatures diagnostiques et conservation des preuves historiques. Nouveau blob b7d0d6daad16b3df8482f6243034fd559e8886b5.
- CI éditoriale du SHA f62ae2d verte, laboratoire durable en échec ; CI de cette révision à constater. Échec historique S20 non résolu. Aucune fusion ni publication.
- MISSION DÉFINITIVEMENT TERMINÉE : NON.


### M7-F — intégration des cinq contre-expertises (#598)
- Base 99f88cd62854b88309a070425b0051231aca1327. Les cinq fichiers review.json et REPRISE.md sont conservés sans modification. Vérification V8 indépendante : 1601 anciens + 1399 nouveaux IDs, 3000/3000, aucun manque, doublon ou chevauchement ; correspondance exacte des cinq issues et du complément lexical. Manifeste : m7-parallele/INTEGRATION-F.json ; périmètres exacts : m7-parallele/ASSIGNMENTS-F.json.
- 199 nouvelles justifications (A 27, B 47, C 65, D 27, E 33), 297 harmonisations au total. Les 98 précédentes et les dix textes V5 restent intacts. Toutes les valeurs old correspondent à la base ; seules les explications ciblées sont modifiées. Les 2999 signatures diagnostiques ont été vérifiées et recalculées uniquement pour les 199 IDs, preuves historiques inchangées. Nouveau blob d8bf41c35a9307ffa2525c4671474bacb116a654.
- Les anomalies de fond (dont accord 1M–1SA, variantes locales, V2-M2-042) restent documentées, sans correction silencieuse des métadonnées, réponses ou contextes. La couverture des manifestes est vérifiée, pas une certification universelle SEF.
- Base 99f88cd : CI éditoriale, intégrité, inventaire et smoke réussis ; laboratoire durable quick et deux navigateurs réussis, historical-reference échec, semantic/sensitivity/longitudinal ignorés (run 46167670448). Le journal diagnostic-base (job 141048714083) prouve que les drapeaux concepts et theme-coverage et le code 2 existaient déjà sur 792e0e31 ; aucune violation structurelle des deux trajectoires. Le comparateur quizz-durable-m6-lab.js signale une perte de plus de deux concepts et une baisse du nombre de thèmes. Il s’agit d'une alerte de couverture comparative, pas d’une erreur de syntaxe ni d’un défaut de signature. Cause précise dans le moteur non établie, aucune modification du moteur.
- Test permanent tests/editorial-m7-f-coverage.cjs ajouté à la recette. Pour cette seule PR d'intégration, les trois campagnes indépendantes du laboratoire peuvent s'exécuter même lorsque historical-reference échoue, uniquement si quick réussit ; le statut rouge et toutes les assertions restent intacts. Aucun continue-on-error, aucun changement des seuils. Les résultats des nouvelles campagnes restent à constater.
- MISSION DÉFINITIVEMENT TERMINÉE : NON tant que la recette complète et S20 ne sont pas validés. Aucune fusion vers main ni production.


### M7-F — première recette CI et correction du lanceur sémantique
- SHA 9047a0595552470b3da9a6c5d9d23abeef462188 : recette éditoriale complète (Node et les deux navigateurs), diagnostic comparatif, inventaire, intégrité, smoke réussis. CI : https://github.com/CapGui13/QPJB/actions/runs/46169071860. Le test Node confirme 9000 mauvaises réponses / 2065 remédiations ciblées invariantes, 3000 IDs et 199 nouvelles retouches. Contrôle indépendant V8 : 3000 mains valides, 2094 valeurs H initiales, 17 affirmations de régularité, 276 règles ciblées sans drapeau, 1293 contextes masqués, 1183 abrégés, 524 complets ; aucun des 43 contextes Blackwood/RKCB masqué.
- Laboratoire https://github.com/CapGui13/QPJB/actions/runs/46169071989 : quick vert, historical-reference rouge (code 2), 18/18 longitudinal rouges, sensitivity rouge (code 2), 3/3 semantic rouges (code 1, Changed historical exercise SEF-001-1). Le dernier échec est distinct : semantic-pair n'appelait pas auditOptions(), contrairement à pair et sensitivity-pair. Correction de la seule commande de test pour appliquer exactement le même garde historique strict (blob approuvé, reconstruction, preuves), sans exception d'exercice ni modification du moteur. Nouvelle CI à constater.
- Ajout d'une comparaison déterministe S20 et S180, profil intermédiaire/seed 47, avec la base éditoriale immédiate 99f88cd : sélection, réponses et métriques pédagogiques, reprises et drapeaux. Le test affiche les concepts et thèmes effectivement perdus par rapport à la référence historique, et garde les alertes historiques rouges. Ce contrôle ne prétend pas résoudre les écarts de l'ancien moteur ni attribuer a priori tous les autres échecs à S20.
- MISSION DÉFINITIVEMENT TERMINÉE : NON. PR brouillon, aucun déploiement, aucune fusion main.


### Reprise M7-F — enquête programme actuel et trajectoire publique
- Le programme normalisé versionné (blob 255847c57d2cd9a591f9f1027bebbf426af67521) place explicitement les barrages S21–22, les interventions sur deux faible S23, les réveils S24, le 2SA fitté compétitif et Truscott S25. Les sept concepts absents du scénario historique S20 correspondent à ces objectifs postérieurs (y compris position en S21). Le bicolore cher gagné est précisément l'objectif S20. Le calendrier ancien ne doit pas être imposé au programme actuel uniquement pour verdir la comparaison. Les gardes historiques restent rouges et inchangés.
- Ajout d'une campagne séparée 18 profils/graines jusqu'à S180 sur l'entrée publique réelle : modules de la page, préparation des 3003 objets effectifs et options exactes de coherenceOptions(), séance V5, comparaison avec 99f88cd, éligibilité, reprises, exports et objectifs accessibles S1–65. Le laboratoire historique à deux arguments ne couvre pas ce chemin complet. Aucun changement de programme, de catalogue ni du moteur. Résultats à constater.
- Le laboratoire de 49edae3 a terminé : quick et deux navigateurs verts ; historique, sensibilité, 18 longitudinal et 3 semantic rouges. Aucune fusion main ni production. MISSION DÉFINITIVEMENT TERMINÉE : NON.

- Première campagne publique 1dea07b : 18/18 échecs au contrôle d’export S20, sur la base de comparaison en premier. Le journal de fin ajoute orderReferenceIds après answers alors que le lecteur normalise cet attribut avant answers. La comparaison brute par JSON.stringify du laboratoire historique est sensible à cet ordre. Instrumentation exclusivement dans la nouvelle recette publique : comparaison profonde de l'état complet (tableaux ordonnés et toutes les valeurs), relevé des seules permutations de clés et exécution indépendante des deux révisions avec rapport conservé même en échec. Aucun assouplissement des assertions de données ni modification du moteur ou de la recette historique. Vérification CI à constater.


### Clôture du périmètre M7-F — recette réelle confirmée
- SHA testé ab90ff458b07336732b0d58915d87040e79005fe : [18/18 trajectoires publiques V5 S180 vertes](https://github.com/CapGui13/QPJB/actions/runs/46170045979), 4/4 recette éditoriale verte, intégrité, inventaire et smoke verts. 3240 séances candidates, 32400 questions proposées, 1170 objectifs S1–65 couverts, aucune violation, 72 restaurations identiques ; les 18 trajectoires sont identiques à 99f88cd. S20 : 36 concepts, 12 thèmes ; S65 : 93–94 concepts, 22 thèmes ; S153 et S180 : 99/99 concepts, 22/22 thèmes dans chaque scénario. Les permutations de clés JSON n'ont modifié aucune valeur ; l'égalité profonde de l'état est prouvée.
- Les 28 cas historiques (18 longitudinal, 3 semantic, 6 sensitivity, 1 historical-reference) ont été analysés depuis les artefacts du run 46169331608, sans violation structurelle, mais avec alertes comparatives conservées. Calendrier S20 expliqué pour intermédiaire/47 par les objectifs postérieurs S21–25. Alertes résiduelles S65–180 (preuve, transfert, rappel) isolées dans #604, sans modification du moteur. Rapport détaillé : BILAN-M7-F-FINAL.md.
- MISSION M7-F DÉFINITIVEMENT TERMINÉE : OUI pour le périmètre intégration/recette/investigation ; optimisation adaptative comparative globale NON acquise. PR #591 brouillon ; aucune fusion main ni production. Commit de clôture documentaire seulement, le SHA fonctionnel testé reste ab90ff458b07336732b0d58915d87040e79005fe.


### #604 — expérimentation adaptative finale et intégration V4
- V1/V3 rejetées : rappels au détriment du transfert. V2 rejetée : inactivité. V4 additive validée sur 3959e24359bfcb8194e681e6fffd6c8fd529c66d, [run 46174674183](https://github.com/CapGui13/QPJB/actions/runs/46174674183) : 20/20 jobs, 18/18 paires S1–180, 216 séances complémentaires, 945 réponses tentées, 446 autonomes, 31 transferts autonomes sur familles nouvelles en pratique complémentaire, +111 preuves interséances combinées, -5934 unités cumulées de retard de rappel. Parcours principal (sélections, réponses et métriques) invariant, état identique hors journal distinct, reprise et export/import validés. Mesures synthétiques avec acceptation des exercices facultatifs supposée ; aucun effet causal humain établi.
- PR #605 fusionnée exclusivement vers editorial/20261128-integration (62dc2a6603bbfbf64ba2c1ed579ab740c6c8f913). Les blobs moteur, catalogue, S1 V5, laboratoire historique et test V4 sont identiques au SHA validé. Le site n'appelle pas encore startSupplemental604 : expérimentation disponible dans le moteur, pas de nouveau bouton ni activation automatique. L'ancien comparatif historique demeure rouge et inchangé, et ses écarts ne sont pas déclarés résolus ; la V4 répond au rappel complémentaire sans toucher au parcours principal.
- Recette finale sur PR #591 à constater ; aucun merge main, aucun déploiement. Publication uniquement après visa explicite.
