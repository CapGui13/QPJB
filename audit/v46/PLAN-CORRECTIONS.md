# V46 — consolidation des audits et ordre des corrections

## Reçu de contrôle
- 16 rapports épinglés, un fichier ajouté par branche, base commune 59eafb8b034897c252d4bfd153146b27b4dc7d30.
- 5200 occurrences : 2160 pertinentes, 2095 répétitions justifiées, 701 anomalies selon les agents, 244 incertaines.
- 733 constats : 390 major, 343 minor, 0 blocking. 209 occurrences anomalie alertées, 492 hors alertes ; 18 protégées (C1–C3).
- Un écart de transcription L03 C10 buttons P10 corrigé par errata.json, rapport original intact. Contrôle indépendant réussi : https://github.com/CapGui13/QPJB/actions/runs/47083036595 .
- 39 groupes carte/catégorie (texte ou métadonnées), 144 groupes cours/catégorie pour les autres constats. Ce regroupement n'implique pas que tous les constats d'un groupe ont la même solution ; conserver les références individuelles. Ne jamais traiter la carte d'ancrage d'un défaut de couverture comme une mauvaise carte intrinsèque.
- Alternatives : 77 occurrences déclarées éligibles, 56 inéligibles, 602 non vérifiées et 116 statuts à préciser selon la normalisation actuelle. Aucune substitution automatique ; ce sont des déclarations à confirmer sur l'historique exact et la version modifiée.
- Résultats qualitatifs et simulations, pas une preuve de maîtrise réelle.

## P1 — Couverture et calendrier (307 + 69 constats)
1. Construire, pour chaque cours et chaque profil, un reçu des groupes objectif/transition : couvert par ID, couvert par décision équivalente à vérifier, non couvert mais candidat éligible, non couvert et bloqué (raisons natives), report explicitement programmé. Ne pas traiter la simple présence du concept comme couverture de tous les choix.
2. Séparer défaut de sélection et impossibilité d'éligibilité : ex. C6 Texas faible Cœur et contraste de C7 ; C21 barrage au palier 3 ; C33 ouvertures fortes irrégulières ; C42 relais/passe-ou-corrige ; C56 bicolore cher et suite ; C57 suites du Stayman et des essais.
3. Corriger d'abord les contradictions de calendrier/prérequis démontrées (ex. introduction Stayman/Texas contré C25–26 avant C27). Ne pas lever globalement les prérequis, ni anticiper une convention sous prétexte d'accélération. Préserver les transitions explicitement enseignées. Quand aucun candidat n'est admissible, prévoir un rattrapage traçable et testé.
4. Garantir autant de sous-objectifs accessibles que possible, sans retirer le rappel d'une faiblesse ni remplacer une notion indispensable. Rejouer les huit historiques de référence et les dix trajectoires supplémentaires ; comparer à historique identique, puis sur parcours complets.

## P2 — Pertinence et suivi (165 + 2 constats)
- Protéger les rappels liés à une erreur, les réponses assistées et les variantes discriminantes ; déprioriser les répétitions élémentaires hors objectifs lorsque plusieurs réussites autonomes espacées et familles distinctes étayent le constat. Jamais de blacklist globale. C4/C5 à traiter explicitement.
- Tester la récupération d'erreurs de révision non résolues, en tenant compte du diagnostic V45 (122/426 décisions réexposées sous cinq cours). Ne pas créer un quota aveugle.
- Critères : couverture des objectifs, diversité des décisions, reprise des fragilités, transfert, conservation du nombre de notions introduites et des contrôles de difficulté.

## P3 — Texte et métadonnées (130 + 16 constats)
- Examiner les 39 groupes carte/catégorie. Exemple V2-M1-027 : énoncé indiquant directement 2SA invitant ; SEF-Q685-B-070 : formulation elliptique du Roudi (trois atouts recherchés chez l'ouvreur). Contrôler carte, convention QPJB, contexte affiché, justification et alias diagnostiques. Ne pas modifier une réponse correcte sur simple suggestion.
- Distinguer une information conventionnelle nécessaire d'un indice de réponse ; conserver les accords QPJB, les mains et les preuves historiques. Ne pas toucher C1–C3 sans décision explicite.
- Mettre à jour les références de texte approuvées uniquement pour les changements relus et justifiés ; ne pas neutraliser les tests.

## P4 — Ordre (44 constats)
- Compléter V42 pour distinguer décisions comparables même si la couleur change. Espacer les comparatives utiles sans les supprimer, ni modifier leur sélection ou l'historique.
- Vérifier les cas des premiers cours ; ne pas modifier C1–C3 automatiquement.

## Livraison et validation
Travailler sur une branche candidate séparée. Les 16 PR restent en brouillon comme preuves, aucune fusion ni publication. Les 244 incertitudes sont à réexaminer, pas à convertir en corrections. Les groupes de constats restent reliés aux sources dans findings.json. Tester chaque passe puis la consolidation globale : contrôles V41–V45, ancien catalogue/éditorial, boutons, navigateurs, sauvegardes, règles de bridge et simulation de tous les profils. Pas de publication avant arbitrage des anomalies et test de l'utilisateur sur quelques cours.
