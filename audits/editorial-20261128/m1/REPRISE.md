# REPRISE — M1 #578 — S1 V5 et contextes
Base commune : 792e0e31c26b291649e5e45f065bb828a9abd191. Contrat #577. Source de validation ouverte : QPJB-seance-1-v5.html, simulation 5b68f104842a520fff2f07644954aa4640b2327a.

## Livré
- 10 mains, réponses, explications et ordre exacts : SEF-N023-1, SEF-Q685-B-004, SEF-N012-1, SEF-EDITORIAL-S1-V5-04, SEF-PN26-M1-001, SEF-Q400-A-018, SEF-EDITORIAL-S1-V5-07, SEF-Q400-A-010, SEF-EDITORIAL-S1-V5-09, SEF-006-1.
- Trois variantes distinctes, sans écrasement des anciens IDs : Q4, Q7, Q9. Le JSON intégré reste exactement à 3000 QCM ; les variantes sont réservées au parcours (3003 objets en mémoire), et ne rejoignent le vivier adaptatif qu'après avoir été jouées. Les 7 explications communes sont surchargées à l'exécution pour préserver les patches des autres lots.
- Exception ciblée au démarrage du profil neuf ; deux Passes aux positions 1 et 7. Aucune modification des règles de notation, d'éligibilité des 3000 historiques ni des échéances de rappel. Reprise d'une séance commencée ou historique inchangée.
- Politique des contextes : redondances prouvées par concordance des enchères/rôles, texte original conservé. Blackwood, atout convenu, vulnérabilité, accord et position non encodée conservés. Une ambiguïté reste visible.
- Liste des 3000 décisions : context-decisions.json ; 1193 masquées, 1807 conservées dont 916 abrégées à l’affichage. Classification automatique, pas une contre-expertise manuelle individuelle des cas conservés.
- Service worker et liste de fichiers publics adaptés ; tests Node et navigateur ajoutés/actualisés.

## Contrôles effectués
- Reconstruction de la séance source par exécution des modules de sélection et notation à la date de la fiche : 10 QCM et finish=true.
- Exécution du moteur branché via JavaScript isolé sur le catalogue réel : profils 0 erreur / 3 erreurs, sauvegarde puis reprise, séance 2 différente, rappel de SEF-EDITORIAL-S1-V5-07 après erreur, anciennes séances préservées.
- Passage de la politique sur les 3000 contextes, vérification que les Blackwood/RKCB, les atouts agréés et vulnérabilités explicites testés demeurent affichés.
- Recette complète Node et Chromium/WebKit prévue dans le workflow dédié. À constater dans les résultats CI du SHA final ; aucun succès navigateur revendiqué sans exécution.

## CI observée — PR #590
- SHA 03d2c4a8eb8205b6a71cd62ee8153043288196be : recette Node M1 réussie (job 141020287169), intégrité du catalogue réussie (run 46158487859).
- Laboratoire durable : intégration et preuves réussies, puis échec du test statique des assets qui attendait encore v26 et une ancienne liste des ressources (job 141020285832). Test mis en conformité v27 et module éditorial au commit b0d9dc36f1994f47e379b45008fd8f95fb5ab194 ; nouvelle CI à vérifier, pas de succès présumé.
- Recettes navigateur et contrôles généraux non conclus à cette observation. Aucune fusion. Nouvelle passe de revue des familles et réduction d’affichage : voir ci-dessous.

## Intégration M7
Appliquer d'abord les patches des autres lots par ID sur le JSON source ; ne pas écraser la surcharge explicite de la S1. Si la règle de visibilité est affinée, régénérer le manifeste sur les 3000 contextes. Ne pas fusionner cette PR individuellement.

## Reprise — passe 2
- SHA f777ba2 : recette Node, inventaire public, intégrité, quick durable et Training smoke (ciblé) réussis. Chromium et WebKit échouaient car le test lisait le JSON brut, ignorant les trois variantes V5. Correction du test au SHA c4fa103 ; lecture du catalogue effectif sans mutation de progression.
- Laboratoire historique (job 141020766009) : code 2, diagnostic longitudinal de comparaison historique ; aucune assertion JS échouée dans le log. Cause précise non établie.
- Revue des familles restantes : interventions naturelles directes, réveils, contre d'appel, redemandes, réponses naturelles, Texas, Stayman, Rubensohl et séquences complètes ; contrôle des appels et annotations. Les formulations ambiguës restent visibles.
- Bilan final de cette passe sur les 3000 entrées : 1193 entièrement masquées, 916 abrégées, 891 conservées intégralement. Chaque décision et texte affiché abrégé figure dans le manifeste. Aucun texte source modifié.
- Tests effectifs JavaScript : classification des 3000, contrôle des mots/accords protégés dans les contextes abrégés, non-masquage des Blackwood et vulnérabilités explicites. Nouvelle recette Node/navigateur à vérifier sur le SHA final. Reprise V5 non entamée protégée même si start est appelé sans option ou via startConsolidation.

## Reprise — clôture de la revue complémentaire
- SHA ec86d11 : recette M1 Node, Chromium et WebKit entièrement réussie (run 46159007509) ; Training smoke ciblé, inventaire et intégrité du catalogue réussis.
- Comparaison directe de la base figée et du moteur M1 hors V5, catalogue brut de 3000 QCM, modules navigateur réels, horloge déterministe : 20 séances parfaites, 20 mixtes, 20 avec réponses passées. 60/60 sélections et états de progression strictement identiques.
- Artefact historique 15268582194 : seuils de revue « concepts » et « theme-coverage » à S20 ; aucune violation de trajectoire avant/après, transfert commun +1,16 point. Comparaison à l'ancienne référence, à distinguer du test strict M1/base immédiate. Diagnostic à ne pas masquer.
- Dernière passe : correction d'une expression régulière et suppression des reformulations génériques vérifiées (Stayman/Texas, Drury, deuxième tour, réveil, ouverture) ; conservation des accords de Blackwood même lorsque la question générique est retirée.
- Décompte actualisé : 1225 masquées ; 955 abrégées ; 820 intégrales, sur 3000. Contrôles de termes protégés exécutés sur toutes les entrées. Le catalogue source demeure inchangé. Recette CI du nouveau SHA à constater.
- Limite : revue groupée et politique positive, pas d'attestation manuelle individuelle de chaque contexte résiduel ; en cas d'incertitude pédagogique, affichage conservé.

## Reprise après limite de conversation — 28 novembre
- SHA d07a07a6e96b1ad6355556f48100688bb5e1bc59 : recette M1 complète réussie (run 46159294995, jobs Node 141022790227, Chromium 141022789972, WebKit 141022790194). Training smoke, inventaire public et intégrité réussis. Laboratoire durable quick réussi ; historique code 2 et deux tests navigateur généraux en échec sur les deux moteurs (run 46159295172).
- Logs inspectés : `durable-integration-browser.cjs:63` comparait le feedback V5 à la justification ancienne du catalogue brut ; `progression-guidee-offline.cjs:45` attendait encore `quizz-parcours.js?v=26` alors que v27 et le module éditorial v1 sont préchargés. Tests alignés sur le catalogue effectif et le cache réel, assertions conservées, présence du module éditorial hors ligne explicitement vérifiée. Commits 1812f226 et 95007ea1. Aucun changement de production ni du moteur dans cette reprise.
- Workflow M1 élargi aux deux recettes sur site construit, Chromium et WebKit (6ecc900c). Résultat à constater sur le nouveau SHA ; ne pas assimiler le succès du run antérieur à celui des nouveaux tests.
- Le diagnostic historique demeure à distinguer d'une régression sur la base immédiate. La revue individuelle exhaustive des contextes résiduels n'est pas attestée. Ne pas fusionner individuellement.

## Passe complémentaire — revue ciblée et diagnostic reproductible
- Revue de 19 formulations résiduelles et 54 combinaisons exactes contexte/enchères, correspondant à 126 QCM : suppression des répétitions vérifiées, maintien des indications de vulnérabilité, du Rubensohl, du Roudi à trois réponses, du Drury fitté et des passages antérieurs. Neuf contextes supplémentaires masqués. Chaque règle est conditionnée au texte et à la séquence exacts. Vérification du manifeste contre le catalogue brut : 126 correspondances, aucune collision ni divergence.
- Nouveau bilan sur 3000 : **1234 masquées, 956 abrégées, 810 intégrales**. Assertions de non-régression des 126 affichages ajoutées au test dédié. Commits 7d2ed966, 19a1a9f5, e2f1df6a.
- Run 46160915124 : recette Node réussie ; échec de la construction du site dans le conteneur Playwright (Git safe.directory), corrigé par f46cc3b2. Run général 46160915106 : quick et navigateur Chromium entièrement réussis après correction des anciennes attentes ; WebKit encore non confirmé à cette observation.
- Diagnostic historique : l'outil existant compare à d3f606ff, pas à la base immédiate M1. Nouveau test `tests/editorial-m1-historical-baseline.cjs` : exécution du même scénario historique sur la base figée 792e0e31 et sur le candidat ; comparaison des drapeaux et mesures de transfert sans désactiver le diagnostic historique. Commits ca39c923 et ee17648b. Exécution CI à confirmer.
- Limite : revue complémentaire des formulations fréquentes, pas de validation humaine exhaustive des 810 contextes intégraux. Aucune fusion.

## Revue des contextes intégraux et qualification du diagnostic
- Sur cebed51f, recette M1 complète PASS : Node, Chromium, WebKit et diagnostic-base (run 46161120477). Le diagnostic historique est strictement identique sur la base immédiate figée et le candidat (drapeaux concepts/theme-coverage à S20, code 2 dans les deux cas, aucune violation, transfert commun +1,16 point, delta familles interséances −5). Le laboratoire général passe ses deux navigateurs, mais conserve le drapeau historique. Ne pas masquer les drapeaux historiques.
- Revue par formulation des 617 textes distincts correspondant aux 810 contextes encore intégraux : 168 formulations ajustées, 286 QCM, 59 masqués et 227 abrégés. Les autres sont conservés par prudence, notamment si une convention, une vulnérabilité, une position, une hypothèse non encodée ou un objectif de question subsiste. Les textes sources ne changent pas. Les combinaisons modifiées sont conditionnées à la séquence exacte. Vérification exécutée dans V8 : reconstruction du manifeste sur les 3000 QCM, égalité intégrale avec les décisions enregistrées, protections Blackwood/RKCB/vulnérabilité. Assertions ajoutées pour les 286 cas.
- Bilan final de cette passe : {"masquée":1293,"abrégée":1183,"intégrale":524}. Il s'agit d'une revue par groupes des 810 contextes intégraux, pas d'une contre-expertise manuelle individuelle des 3000 questions ou de toutes les variantes abrégées. Recette CI du nouveau SHA à constater ; aucune fusion.
