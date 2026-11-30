# V37 / M1 — Audit de la difficulté et du rythme

Issue #681. Référence publiée V36 : 805310d854d4c9e283f8bb0e58a4447d42bd746b, archive GitHub Pages 15392724164 (run 46450156833). Base main 6cb4eff20a4e3156aa8c18ca1f4ab24d22509cf4 : seul site-version.json diffère. Aucune modification du moteur, des données ou de l'interface pendant M1.

## Reproduction
Sur les scripts de l'archive publiée, simulation via VM Node 22 et QPJBRevisionsV17.create avec options de production, catalogue effectif de 3008 cartes. Trois historiques vierges, 10/10 autonomes à chaque séance et à la révision S5 ; choix same / increase / decrease à chaque fin de séance normale. Arrêt après S10, avant sa révision. Script de reproduction : tests/v37-difficulty-baseline.cjs. Les chiffres ci-dessous proviennent de la simulation locale du moteur V36, non du navigateur. Les niveaux 1–5 sont les métadonnées existantes, pas une mesure directe de la difficulté humaine.

| Séance | Moyenne normale / + / - | Ouvertures niveau 1–2 normale / + / - | Concepts distincts cumulés normale / + / - |
|---|---|---|---|
| 1 | 1.0 / 1.0 / 1.0 | 10 / 10 / 10 | 5 / 5 / 5 |
| 2 | 1.2 / 1.8 / 1.1 | 2 / 3 / 3 | 9 / 8 / 8 |
| 3 | 2.1 / 2.2 / 1.4 | 0 / 3 / 2 | 10 / 10 / 10 |
| 4 | 1.1 / 1.5 / 1.1 | 3 / 4 / 4 | 12 / 11 / 11 |
| 5 | 2.0 / 1.9 / 1.5 | 0 / 4 / 4 | 14 / 12 / 12 |
| 6 | 2.2 / 2.1 / 1.9 | 0 / 0 / 0 | 16 / 14 / 14 |
| 7 | 2.0 / 2.1 / 1.8 | 0 / 0 / 0 | 19 / 17 / 17 |
| 8 | 2.0 / 1.8 / 1.8 | 0 / 0 / 0 | 21 / 20 / 20 |
| 9 | 2.5 / 2.5 / 2.4 | 0 / 0 / 0 | 24 / 24 / 24 |
| 10 | 2.3 / 2.2 / 1.9 | 0 / 0 / 0 | 28 / 28 / 28 |

S2–S10 : moyenne normale 1.933, + 2.011, - 1.656. Ouvertures élémentaires : 5 / 14 / 13. Le réglage + n'accélère pas la couverture (S5 : 12 vs 14) ; il est même moins exigeant que same en S5/S6/S8/S10. Les séances standard sont éditorialisées : la comparaison n'est donc pas celle d'un seul coefficient toutes choses égales par ailleurs.

## Causes et points d'intervention
- quizz.html, finishSession : les boutons appellent adjustDifficulty puis saveParcours et startParcours. Le bouton n'est pas inerte. Le bilan d'une révision/consolidation n'affiche pas ces trois choix.
- quizz-parcours.js, adjustDifficulty/load : entier cumulé limité à [-2,+2]. same ajoute zéro (ne réinitialise pas le biais). Le plafonnement fait perdre l'amplitude des demandes répétées ; remplacer le choix à une même séance après saturation peut soustraire une contribution qui n'a jamais été effective. Tester la réversibilité et les migrations, ne pas inventer d'historique ancien.
- evaluate/eligiblePool : calendrier réel s=completed, INTRO, minSession et exposition des prérequis, preuves réparties sur séances et familles indépendantes. D4 au plus tôt S9, D5 S19 (ou plus tard selon thème) ; D3 dépend aussi de l'exposition. La préférence ne peut modifier ces filtres.
- select : PROGRAMME65 au temps réel, groupes/objectifs prioritaires, réservoir safe (actuel/précédent/connu), restrictions initiales. Le score -48*distance à la cible ajustée intervient après les filtres ; bonus famille nouvelle +250, autres bonus, quotas, reprises et priorités structurent le tirage. Les notions élémentaires connues restent accessibles ; certains garde-fous anti-redondance n'interviennent qu'à partir de S6 ou S11. Autres sélections à cible locale non ajustée à examiner (groupes de remédiation/maintenance/consolidation). Ne pas appliquer un bonus uniforme aux erreurs.
- editorialEarlyDeck/start et quizz-revisions-v17.js clean/start : trajectoire éditoriale normale préétablie tant que réussites autonomes et réglage neutre ; + ou - sort du chemin fixe. Dans clean, une préférence revenue à 0 peut réactiver le plan sur un historique non identique : vérifier les transitions et les objectifs réellement vus.
- revisionPlan : révision obligatoire tous les cinq parcours jusqu'à S65 ; sélection équivalente, difficulté plafonnée à celle de la source, pas de passage anticipé de notions ; pratique distincte des preuves de cours. Ne pas supprimer ces révisions.
- Persistance : difficultyAdjustment et difficultyFeedback présents dans état/export, load borne à ±2 ; reprise de séance active garde l'ordre. Modifier la sélection future seulement.

## Contrat M2–M5 proposé
1. Séparer préférence de complexité et rythme de découverte (réel ≠ virtuel). Accélération bornée et conditionnée aux preuves observées, ralentissement si fragilité. Ne jamais fabriquer de séance validée, d'exposition, de preuve, ni avancer artificiellement le compteur, les rappels, les dates ou les révisions.
2. Examiner séparément le calendrier indicatif de découverte et les dépendances/protections impératives. Ne lever aucun prérequis ni exigence de preuve ; conserver explicitement les notions indispensables non vues. En cas de manque d'alternatives, expliquer le blocage plutôt que promettre un niveau impossible.
3. Préserver le chemin standard (780 IDs ordonnés et 13 révisions), la remise à zéro, les anciennes sauvegardes, les réponses, les 3008 cartes et leurs explications. #604 hors périmètre.
4. Candidats évalués sur S2/S3/S5/S10/S20/S65 : progression des concepts réellement répondus, couverture, difficulté, répétitions d'ouvertures déjà démontrées, familles, preuves autonomes et transfert ; comparer au standard et au même profil V36. Les moyennes cumulées doivent être nettement différenciées sans sacrifier couverture et prérequis ; ne pas imposer une croissance monotone chaque séance, ni une difficulté arbitraire D4 dès S3. Chiffrer les seuils réalisables à M2 avant les tests de validation.
5. Profils parfait standard, + systématique, - systématique, fragile +, alternant. Reprise/rechargement/export-import et boutons réels Chromium/WebKit. HTML annotables des trois parfaits ; aucun merge/publication avant visa. Les simulations ne prouvent pas un gain humain.

M1 achevée : diagnostic et mesure locale. M2 non commencée. La validation navigateur des changements appartient à M4.
