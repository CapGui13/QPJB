# V37 M2 — Candidat opt-in, non activé

Issue #681 / PR #682. Deux variantes de travail : A (difficultyV37=true), B (difficultyV37=true, difficultyV37Calendar=true). Les options ne sont **pas** transmises par quizz.html ; aucune activation publique. Les 3008 cartes, justifications, réponses et sauvegardes ne sont pas modifiées.

- Les votes existants sont rejoués dans l'ordre des séances, contribution +1 / 0 / -1, bornes ±4. Même conserve la préférence ; le choix inverse la réduit. Pas de nouveau champ de sauvegarde. Sans 8 réponses autonomes sur la dernière séance, aucun effet positif ; entre 8 et 9 le biais positif est limité à 1 ; à 10 le plein biais est disponible. Une révision immédiatement précédente imparfaite suspend aussi le biais positif. Aucune maîtrise, date, séance ou preuve artificielle.
- A : poids de difficulté plus fort, moins de rappels d'ouvertures récentes lorsqu'il existe une preuve et qu'aucune erreur/révision due ne demande la carte, anticipation de groupes du programme parmi les questions nativement éligibles, préférences plus prudentes pour le niveau réduit. Le rappel explicite des erreurs conserve ses protections.
- B : exception au seul calendrier souple, S3–S20, avance maximale de deux séances, carte exacte d'un objectif/transition futur, stage 0, D≤3, hors ouvertures, prérequis prouvés sur des IDs distincts par de vraies réponses autonomes. Toutes les autres raisons d'inéligibilité restent inchangées. Maximum deux cartes hors calendrier natif par séance ; une carte déjà réellement tentée peut rester révisable après changement de préférence. D4/D5 et preuves inter-séances inchangées.
- La trajectoire standard éditoriale reste inchangée ; après une préférence non neutre, ne pas réactiver automatiquement les decks fixes sur une autre trajectoire.

## Mesures locales — moteur de l'archive V36 et candidat B, S1–S10
| Mesure | Standard | Ancien + | A + | B + | B - |
|---|---:|---:|---:|---:|---:|
| Difficulté moyenne S2–S10 | 1.933 | 2.011 | 2.167 | 2.144 | 1.633 |
| Concepts S3 | 10 | 10 | 10 | 12 | 10 |
| Concepts S5 | 14 | 12 | 15 | 17 | 12 |
| Concepts S8 | 21 | 20 | 21 | 25 | 20 |
| Concepts S10 | 28 | 28 | 28 | 28 | 28 |
| Ouvertures élémentaires S2–S10 | 5 | 14 | 9 | 8 | 13 |

B améliore l'avance initiale mais ne maintient pas encore l'écart de couverture à S10. S5 B+ est moins difficile en moyenne que standard : ne pas confondre découverte et difficulté. Les 8 rappels d'ouvertures B+ restent supérieurs aux 5 du standard. B retenu comme candidat à évaluer, pas comme solution finale validée.

Tests locaux jusqu'à S10 + 2 révisions : 120 IDs et ordre du parfait standard identiques à V36 ; cinq profils (same, increase, decrease, fragile avec 4 erreurs/10, alternance) terminés sans erreur de moteur ; 10 IDs distincts par bloc et éligibilité vérifiée pour chaque carte, plafond de 2 cartes anticipées, 11 anticipations pour B+, aucune pour fragile. Contrôles de sauvegarde, UI, S65/S180, objectifs différés et transfert à compléter. Le premier essai local intégral S65 avec vérification d'éligibilité répétée a dépassé le temps disponible, il n'est pas revendiqué comme réussi.

## Gates M3 proposés (à ne pas assouplir pour faire passer B)
- Standard 780 IDs ordonnés et 13 révisions identiques, aucun bloc incomplet, aucune carte inéligible, aucun prérequis sauté ni preuve inventée, aucune régression d'import/reprise.
- Profil parfait + : écart moyen S2–S10 ≥0.20 par rapport au standard, ≥2 concepts supplémentaires à S5 et S8 par rapport au standard, pas de perte de couverture à S20/S65 ; moins d'ouvertures élémentaires que V36 +. Profil prudent : moyenne S2–S10 au moins 0.20 sous standard, couverture non abandonnée. Seuils spécifiques à ces simulations, pas des preuves humaines. Comparer les erreurs, reprises dues, transferts, thèmes et objectifs manqués ; une hausse de moyenne seule est insuffisante.
- Examiner en M3 les objectifs, l'accélération durable et les cas limites de retour à zéro, ancienne sauvegarde, révision avec erreurs, choix alternés, et le comportement à partir de S20. Le calendrier du Programme65 tardif reste inchangé pour B. Une accélération encore insuffisante ou une dégradation doit conduire à corriger ou rejeter le candidat. M4 : vraie UI, messages de blocage/rythme, révision, service worker et publication après visa seulement.

#604 reste hors périmètre. Aucun changement de production.
