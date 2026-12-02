# V38 M1 — Référence avant optimisation

Source exacte : V37 publiée 9a192ed2c9f9171f8028d18e9feacbc656403d4d. Le retour réel utilisateur est le déclencheur du chantier, pas une simulation supposée identique à sa sauvegarde. Sans cette dernière, on ne prétend pas reconstruire son parcours précis.

Deux corrections d'affichage certaines, sur les captures : SEF-Q400-A-027 (7 H, 4 Piques sur 1♦, réponse 1♠, D1) : contexte redondant sur les Passes ; SEF-V44-008 (13 H, 4 Trèfles sur 1♦, réponse 2♣, D2) : contexte révélant l'absence d'arrêt Pique. Contexte affiché vide ; mains, enchères, réponses, choix, explications et contexte brut conservés. Version de module et cache actualisés ; vérification d'intégrité des 3008 cartes effectives, différences d'affichage limitées aux deux IDs.

Diagnostic V37 confirmé dans difficultéPace et v37Window : +4 de préférence cumulée possible, mais cap +1 à 8–9 succès autonomes, aucune anticipation de calendrier sans 10/10 au dernier cours. Ceci explique un frein général, pas la raison exacte du choix de Q3 dans la sauvegarde inconnue. Le sélecteur conserve aussi des bonus de nouveauté de famille et de rappels de thèmes anciens, qui peuvent concurrencer la continuité d'une leçon. À mesurer avant modification.

## Recettes de référence
- Inventaire des contextes effectivement affichés et annotations de l'enchère, sur les 3008 cartes (JSON et CSV). Signaux lexicaux = réserves à examiner, jamais des suppressions automatiques. Contextes nécessaires conservés jusqu'à décision individuelle.
- 10 trajectoires V37 figées jusqu'à S65, révisions incluses : parfait standard/accéléré/prudent ; 80 %, 85 % (trois placements d'erreurs), 90 %, 85 % sans hausse, 85 % de réussite autonome mais avec aide sur les autres questions. Erreurs tournantes déterministes ; on ne simule pas une psychologie humaine. Réutilisation des contrôles V37, sauvegarde/reprise, éligibilité native, objectifs, transfert.
- Chaque bloc exporte l'objectif, les groupes, le rang exact, l'ID, le concept, le contexte et l'enchère visibles, la justification, la difficulté, les exigences et le dernier passage, les preuves autonomes antérieures sur familles/séances et erreurs antérieures. Le statut « hors sujet » relève de l'examen éditorial M2. Ne pas traiter une simple absence dans les IDs planifiés comme un défaut.
- M1 en cours jusqu'aux rapports réels. M2/M3/M4 : corriger après analyse, sans lever les prérequis, sans altérer les cartes ni les acquis. Aucun changement de production. #604 reste en pause.
