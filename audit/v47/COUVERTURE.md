# V47 — couverture pédagogique, première passe et diagnostic des prérequis

Référence V46 : 9e9c2b43f9676d8930ef8482869b3d38459aa399. Moteur V44 original e59eb8c7d2f48b4b1bedb0168ec70ccd0e011e2b.
Première passe validée : https://github.com/CapGui13/QPJB/actions/runs/47084955631 (commit aeb78b5dd606c4818796ebd01ecb5f46e641402e) et intégration https://github.com/CapGui13/QPJB/actions/runs/47085114655 (6711eede41eae40f096787c35088391606bfaadb). Les deux exécutions sont vertes.

## Mesure
Un groupe est une liste d'IDs du programme (objectif, transition, réinvestissement, transfert) hors report explicite. La couverture exacte exige un ID du groupe. La couverture décisionnelle compte une correspondance concept/stade/réponse/séquence normalisée : indicateur de transfert potentiel, pas preuve de maîtrise ou d'équivalence pédagogique complète.

| Indicateur | 8 historiques originaux | 8 historiques candidat |
|---|---:|---:|
| Cours comparés à historique identique | 520 | 520 |
| Groupes exacts avant | 1956 | 1952 |
| Groupes exacts après | 2033 | 2046 |
| Groupes décisionnels avant | 1995 | 1990 |
| Groupes décisionnels après | 2074 | 2087 |
| Cours modifiés | 69 | 87 |
| Remplacements | 75 | 92 |

Chaque comparaison préserve les groupes exacts et décisionnels déjà présents, les rappels explicites et le nombre de familles distinctes. Les nouveaux IDs sont admissibles sans dérogation au calendrier. C1–C3 et les révisions inchangés à historique identique. 1248 reprises après la troisième réponse validées sur 16 parcours. Les seuils de difficulté et les contrôles éditoriaux/UI restent verts dans l'intégration.

## Diagnostic indépendant des 285 groupes-cours-profils non couverts et bloqués sur les huit historiques de référence
Les causes peuvent se cumuler. 217 groupes ont au moins un candidat bloqué par difficulty-foundation, 205 par difficulty-independent, 138 par exposure. 616 groupes non représentés disposaient d'au moins un candidat éligible selon la porte native (avant filtres de composition) ; après la première passe, il en reste 537. Ces chiffres ne justifient pas de supprimer les rappels ou de forcer toutes les listes.

24 groupes sont bloqués sur les huit profils (indices de groupes zéro-indexés, premier ID):
- C17 g2 SEF-V3-065-3
- C20 g1 SEF-L15-001
- C21 g4 SEF-V3-099-3
- C22 g1 SEF-V486-001
- C33 g1 SEF-V45-003
- C36 g0 SEF-V475-009
- C38 g3 SEF-V45-016
- C40 g4 SEF-V486-029
- C46 g5 SEF-L38-003
- C47 g1 SEF-V473-009, g2 SEF-V473-010, g3 SEF-L09-029, g4 SEF-L19-001
- C50 g5 SEF-V45-057, g6 SEF-V45-058
- C51 g6 SEF-L13-004, g7 SEF-L20-002
- C52 g7 SEF-V474-001, g8 SEF-L02-E-17, g9 SEF-L02-E-18, g10 SEF-L02-E-19
- C53 g6 SEF-V474-004, g7 SEF-V474-005, g8 SEF-L41-005

La première exposition et la preuve de réussite indépendante ne sont pas interchangeables. Un groupe peut exiger plusieurs cours distincts alors que le programme l'a prévu trop tôt. Ne pas diminuer les seuils pour faire passer les tests.

## Deuxième passe — report dynamique
Le candidat ajoute la récupération au maximum d'un objectif/transition manqué au cours des huit derniers cours complets, après priorité aux objectifs actuels et uniquement si le candidat est désormais admissible. La dette est reconstruite depuis les réponses réelles (hors abandons), sans ajouter de champ persistant. Les groupes explicitement reportés et les cours 1–3 sont exclus ; aucun rattrapage de ce type lors des deux dernières synthèses. Les objectifs déjà représentés, y compris les groupes reportés, les rappels d'erreurs et les premières expositions sont protégés. Le plafond de substitutions reste identique (1 pour fragile/prudent, 2 sinon). Les raisons couverture_v47 et report_v47 sont persistables.

Contrôle séparé à effectuer sur le candidat avec report : run 47085777286, intégration 47085744377. Tant que les résultats ne sont pas confirmés, considérer cette seconde passe comme candidate, non comme validée.

## Limites
Le diagnostic est dérivé de huit profils synthétiques seed 11. La couverture exacte ne mesure pas tous les sous-objectifs à l'intérieur d'un groupe ni toutes les équivalences sémantiques. Les causes structurelles et les anticipations volontaires des anciennes versions doivent être arbitrées par cours ; le report dynamique ne résout pas toutes les contradictions de calendrier. Aucun changement de métadonnée, difficulté catalogue, texte, sauvegarde ou version publique. Aucun QCM supprimé. Les 701 anomalies des agents ne sont pas toutes corrigées par cette passe.

## Devenir réel des 285 groupes bloqués dans les parcours V44
Recherche du premier ID exact du groupe dans les cours ordinaires ultérieurs (ni révision, ni correspondance approximative de concept). 109/285 groupes-cours-profils sont repris avant la fin du parcours, seulement 52/285 dans les huit cours suivants. 176 n'ont aucun ID exact du groupe dans la suite. Cette métrique stricte ne prouve pas l'absence de toute décision équivalente.

Exemples pour huit profils :
- C20 g1 bicolore cher / suite : 8/8 repris en C21 ; C22 g1 suite du barrage : 8/8 en C23. Un report d'un cours fonctionne déjà dans V44.
- C21 g4 barrage au palier trois : 8/8 repris, mais entre C31 et C50, aucun sous huit cours. Préparer explicitement les variantes de barrage élémentaires et l'exposition préalable, sans abaisser les exigences.
- C33 g1 ouverture forte irrégulière : seulement 2/8 repris, au C55. Vérifier les deux premières preuves indépendantes du concept sur des cartes de niveau inférieur et les branches irrégulières réellement enseignées.
- C38 g3, C40 g4, C46 g5, C47 g4 et plusieurs groupes de C50–53 : aucun des huit parcours ne retrouve un ID exact. Nécessitent une revue spécifique du calendrier et des cartes élémentaires admissibles, pas un simple rattrapage forcé.

## Validation définitive de la deuxième passe
Les 16 comparaisons du run 47085777286 et les 11 jobs d'intégration 47085744377 sont verts. Les huit historiques V44 sont reproduits exactement.
- Historiques V44 : 211 cours modifiés, 223 remplacements (75 actuels, 148 reports), 1956→2033 groupes exacts, 1995→2074 groupes décisionnels.
- Trajectoires V47 : 204 cours modifiés, 217 remplacements (120 actuels, 97 reports), 1957→2079 groupes exacts à historique identique, 1993→2118 groupes décisionnels.
- Aucune perte de groupe représenté, aucune suppression de rappel explicite, aucune dérogation d'éligibilité.

## Troisième passe — préparation des prérequis à venir
Le code examine les trois cours suivants, pour les groupes objectif/transition tous bloqués à l'historique actuel. Les causes exposition, fondation et preuve indépendante sont distinguées du seul calendrier. Une carte préparatoire doit appartenir à un concept déjà rencontré, être de niveau <=3, déjà programmée dans le cours actuel ou un cours antérieur, et n'être ni présente dans le deck ni une famille du deck. Aucun remplacement n'est autorisé en cas de fragilité du concept (la remédiation existante reste prioritaire), ni pour les profils fragiles/prudents. Une seule préparation au maximum dans le budget existant, après les objectifs actuels et reportés. Aucun changement de métadonnée ou de règle d'éligibilité. La préparation n'est pas une preuve : la réponse doit effectivement être donnée lors d'un cours normal pour que le moteur natif l'enregistre.
Validation comparative sur le candidat V47 précédemment validé : run 47087039727, intégration 47086936219. Résultats à confirmer.
Le calendrier explicite des groupes avancés n'est pas encore révisé. Les 24 groupes structurellement bloqués ont été examinés par la nature des questions, les métadonnées et les raisons natives du profil parfait. Plusieurs exigent un enseignement élémentaire du même concept programmé au même cours (Splinter, suites du Blackwood) ou un nombre minimal d'expositions du concept antérieur (barrage, contre). Une préparation générique ne saurait garantir un déblocage si le concept n'a pas encore été introduit. Ces cas restent à traiter séparément.

## Résultat de la préparation anticipée
Run 47087039727 : 16/16 jobs verts. Intégration 47086936219 : 11/11 verts. Sur les 520 cours des historiques V47 déjà validés, une seule substitution supplémentaire (profil buttons), sans modification de la couverture exacte ni décisionnelle à historique identique. Sur les huit parcours candidats complets, 281 groupes-cours-profils non représentés bloqués contre 283 dans la deuxième passe. Effet marginal ; ne pas présenter cette préparation comme une résolution des blocages.

## Quatrième passe — calendrier explicite
Candidat moteur 38ad2cdf28b058f9b0f5044a686adb4fdb5722ab.
Les dix groupes suivants sont reportés de leur cours original à un cours où la progression thématique ou l'objectif annoncé autorise une reprise conditionnelle :
- C17 g2 → C18 : réponse à saut au contre, après exposition.
- C20 g1 → C21 : réponse au bicolore cher, déjà reprise en partie dans C21.
- C21 g4 → C22 : ouverture de barrage au palier trois après le deux faible.
- C22 g1 → C23 : suite après réponse au barrage, après première exposition.
- C33 g1 → C36 : ouvertures fortes irrégulières après les premières expositions.
- C38 g3 → C39 : quatrième couleur forcing avancée après les cas élémentaires.
- C47 g1/g2/g3/g4 → C63 : cue-bids après bicolore adverse, conformément à l'objectif C47 annonçant une consolidation ultérieure (S75 = C63 après 12 révisions).

Les indices sont zéro-indexés. Les groupes originaux demeurent dans le programme historique, et le calendrier dérivé est désactivable par v47Calendar:false. Les IDs sont conservés. Une liste de destination existante n'est élargie que lorsqu'elle est entièrement comprise dans le groupe reporté ; les autres groupes restent distincts. Les dates de destination ne garantissent pas l'éligibilité ni la sélection. Les anciennes règles de transition et le retour sur une notion déjà vue peuvent encore sélectionner des cartes reportées plus tôt si elles sont admissibles ; ce n'est pas une interdiction générale sur ces IDs.

Séparément, la première découverte de sa1.stayman.contre / sa1.texas.contre est interdite avant C27 dans le sélecteur des cours, conformément au cours dédié. Les cartes déjà rencontrées restent possibles pour la remédiation. Aucune modification de la porte native evaluate, du catalogue ou de la sauvegarde. Les cours entamés ne sont pas reconstruits. Les quatorze autres groupes du diagnostic structurel (notamment les suites avancées de Blackwood/Splinter) nécessitent encore un arbitrage ; pas de décalage massif vers une synthèse déjà chargée.

Tests 47088227997 (16 comparaisons, référence run 47087039727) et 47088094085 (intégration) : lancés, résultats à vérifier. Les tests comparent la couverture exacte du programme original en plus du nouveau calendrier, consignent les pertes de groupes communs et rappels explicites, vérifient le verrou de première introduction, les nouvelles cartes éligibles, le replay original, C1–C3, les révisions et la reprise de sauvegarde. Une amélioration obtenue uniquement en changeant le dénominateur ne constitue pas un gain.

## Quatrième passe — résultats et décision de non-validation pédagogique
Les 16 jobs comparatifs de 47088227997 et les 11 jobs d'intégration de 47088094085 sont verts. Les tests de calendrier enregistrent certaines pertes sans en faire des assertions bloquantes : le statut vert n'est donc pas une validation pédagogique.

| Indicateur à historique identique | 8 historiques précédents | 8 historiques candidat |
|---|---:|---:|
| Cours modifiés | 56 | 50 |
| Remplacements | 91 | 77 |
| Couverture exacte du programme original | 2079 → 2073 | 2085 → 2079 |
| Couverture exacte du programme recalé | 2102 → 2114 | 2109 → 2120 |
| Groupes non représentés bloqués (programme différent) | 281 → 211 | 277 → 209 |
| Rappels explicites perdus, hors cartes désormais interdites | 7 | 6 |
| Pertes de groupes communs | 1 | 0 |

Aucune introduction prématurée du Stayman/Texas contré sur les huit nouveaux parcours. Mais les 7 pertes de rappels explicites et la perte d'un groupe commun sont des régressions à corriger, même si les tests techniques sont verts. Les chiffres de groupes bloqués ne sont pas directement comparables entre programmes : le report change les groupes du cours. Le score original recule légèrement. La quatrième passe reste candidate, non approuvée ; ne pas la publier ni s'en servir comme base de corrections ultérieures avant arbitrage. Référence de repli : troisième passe 6bf2fd506039bccf96bc62a046e53f89d974a330. Prochaine action : isoler les occurrences supprimées, préserver les rappels admissibles et les groupes communs, puis rendre ces pertes bloquantes dans la recette.

## Quatrième passe corrigée — garde-fou de non-régression
Analyse des artefacts du run 47088227997 : les sept rappels perdus dans les historiques précédents correspondent à :
- C15 SEF-L37-004 (weak50, good85, assisted, medium70) : rectification Texas mineur ;
- C21 V2-M3-020 (weak50, medium70) : réponse au bicolore cher ;
- C36 SEF-Q685-D-031 (good85) : décision après ouverture forte.
Le groupe commun perdu est C22 g5 du profil weak50 (SEF-V3-091-1 évincé par SEF-Q400-C-072).
Le garde-fou compare les deux sélections à historique identique et refuse la nouvelle lorsqu'elle perd un rappel admissible, un groupe exact commun ou sa représentation décisionnelle, si l'ancien deck est compatible avec le verrou de première introduction. En cas de conflit entre ce verrou et les garde-fous, l'événement est signalé par l'observateur ; le test est désormais bloquant. Les observations des sélections rejetées ne sont pas publiées comme décisions retenues.
Moteur 7009af0f242272b2e98dc37e68576c2186d40a97 ; tests renforcés 43ed7ca537ed9711586ad04aa8f12eeac2ea9967. Comparaisons 47089708546, intégration 47089684157.

### Arbitrage des quatorze groupes non déplacés
Dans l'historique parfait du candidat de la deuxième passe (artefact 15709720109), C36 g0 est effectivement repris C37, C40 g4 C56, C46 g5 C52, C51 g7 C65 et C53 g7 C64. Les neuf autres n'ont pas d'ID exact rencontré jusqu'à C65 : C50 g5/g6, C51 g6, C52 g7/g8/g9/g10, C53 g6/g8. Ils ne sont pas considérés comme corrigés. Leurs raisons natives sont difficulté-fondation et difficulté-indépendante. Sans preuves suffisantes, maintenir leur caractère conditionnel et ne pas autoriser artificiellement ces niveaux. Une future passe de pertinence des rappels devra rechercher de vraies occasions espacées de travailler les variantes élémentaires avant les suites avancées. Ne pas déplacer en masse les groupes vers C63–65 déjà consacrés à des synthèses.

## Clôture de la correction du calendrier
Les 16 jobs comparatifs renforcés du run 47089708546 sont réussis (43ed7ca537ed9711586ad04aa8f12eeac2ea9967). Les 11 jobs d'intégration du run 47089684157 sont également réussis (même moteur, 7009af0f242272b2e98dc37e68576c2186d40a97). Les trois premiers cours, les révisions à historique identique, la reprise des sauvegardes, l'éligibilité des nouvelles questions, les boutons et les tests navigateurs sont couverts.

| Indicateur à historique identique | 8 historiques précédents | 8 historiques candidat |
|---|---:|---:|
| Cours modifiés | 48 | 46 |
| Remplacements | 80 | 73 |
| Couverture exacte du programme initial | 2079 → 2074 | 2078 → 2071 |
| Couverture exacte du programme recalé | 2102 → 2113 | 2102 → 2113 |
| Groupes non représentés bloqués (programme différent) | 281 → 211 | 271 → 201 |
| Rappels explicites admissibles perdus | 0 | 0 |
| Groupes communs exacts ou décisionnels perdus | 0 | 0 |

Les sept pertes de rappels et la perte d'un groupe commun sont corrigées sur les historiques testés. Aucun Stayman/Texas contré découvert avant C27 dans les huit nouveaux parcours. Le léger recul de couverture du programme initial reste visible : le calendrier modifie certains groupes, et sa couverture n'est pas interchangeable avec celle du programme recalé. Ne pas interpréter la baisse du nombre de groupes bloqués comme 70 déblocages réels. Les neuf groupes avancés non retrouvés dans le parcours parfait de la deuxième passe restent une limite à traiter par la pratique espacée des bases. Pour des historiques non testés, un conflit entre verrou et garde-fou reste possible (signalé par l'observateur). Aucun changement de métadonnée, aucun QCM supprimé, aucune publication. La correction de non-régression du calendrier est validée sur ces simulations ; le bilan pédagogique final dépend de V48–V51.
