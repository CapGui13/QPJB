# V48 — recoupement des constats résiduels

Sources épinglées : consolidation V46, artefact 15707191870 du run 47083036595 (findings.json) ; les 16 artefacts de parcours du run 47092611598 au commit 7ee9aa962e5e19b1d89148afe59c17a21a3ad48d. Intégration 47092555706 (11/11), comparaisons 47092611598 (16/16). Aucun changement moteur/catalogue/publication dans ce reçu.

## Méthode et résultats

Recouper les 165 constats de catégorie pertinence_rappels avec les 65 cours ordinaires des huit profils seed 11, indépendamment de la position de la question. Identité : ID, cours, profil. Comparer les oldIds des historiques de référence V47 aux ids des trajectoires V48. La présence d'un ID n'est pas la preuve que le diagnostic reste valable ; l'absence ne prouve pas sa résolution. Les trajectoires peuvent diverger en aval des substitutions.

| Présence V47 | Présence V48 | Constats |
|---|---|---:|
| oui | oui | 54 |
| oui | non | 3 |
| non | oui | 2 |
| non | non | 106 |
| total | | 165 |

57 présents en V47, 56 en V48. Trois constats d'origine sortent : L04-005 (C13 nearperfect SEF-Q685-B-094), L13-009 et L13-014 (C49 nearperfect et reviewerror SEF-Q400-D-076). Deux réapparaissent : L14-001 (C53 assisted V2-M1-007), L14-022 (C55 perfect SEF-Q400-A-005). Ne pas les attribuer à un remplacement direct de V48 sans analyse de l'historique.

Les substitutions réelles à historique identique sont 5 sur 520 cours de référence et 5 sur 520 cours candidats ; ne pas additionner ces deux mesures. C13 : SEF-Q685-B-094 → SEF-L41-001 chez assisted et nearperfect. C49 : SEF-Q400-D-076 → SEF-V483-006 chez perfect, nearperfect et reviewerror. C30 : zéro. Aucun remplacement via la règle générique de rappel maîtrisé.

Répartition des 56 constats présents : 27 redondances sans transfert, 16 trivialités après maîtrise, 7 trivialités après maîtrise probable, 4 hors sujet, 2 trivialités. Priorités en volume : C12 et C55 (6 chacun), C30 et C48 (5 chacun), C5/C15/C20/C27/C31/C57 (3 chacun).

Références restantes (56) :
L02-003,L02-004,L02-006,L03-033,L03-037,L03-044,L03-045,L03-046,L03-049,L04-001,L04-002,L04-025,L04-028,L04-031,L05-007,L05-016,L05-035,L05-036,L05-037,L07-030,L07-033,L07-036,L07-041,L08-007,L08-020,L08-021,L08-022,L08-023,L08-024,L08-026,L08-028,L08-031,L09-020,L09-035,L09-041,L12-039,L12-042,L12-046,L12-050,L12-056,L13-011,L14-001,L14-014,L14-016,L14-018,L14-021,L14-022,L14-025,L15-005,L15-021,L15-024,L15-039,L15-077,L16-015,L16-031,L16-034.

## Diagnostic local ciblé du moteur natif

Prévisualisation autonome exacte du run (artefact 15713050736). Instrumentation locale en lecture seule de v48Improve. Rejeu perfect jusqu'à C12 et good85 jusqu'à C5. Le rejeu long jusqu'à C55 n'a pas terminé dans la limite locale ; aucune conclusion de ce rejeu pour C30/C55.

- C5 perfect SEF-N022-1 : rappel_nouvelle_situation, D1, hors groupe courant, zéro succès de l'empreinte affinée, 18 alternatives courantes natives non sélectionnées et de famille non vue. Les deux réussites Passe de C1 ne sont pas la preuve de maîtrise de ce cas plat à 5 H : la distinction d'empreinte est volontaire.
- C5 good85 SEF-N005-3 : rappel_nouvelle_situation, D1, hors groupe courant, zéro succès de l'empreinte affinée, 18 alternatives courantes natives non sélectionnées et de famille non vue. Les ouvertures 1♣ antérieures couvrent notamment l'égalité 3–3 et la meilleure mineure 3 contre 2 ; elles ne sont pas toutes équivalentes à cinq Trèfles contre deux Carreaux. Ne pas convertir automatiquement les quatre succès génériques d'origine en preuves exactes.
- C12 perfect SEF-Q400-A-099 : nouveau_qcm, D2, groupe courant, une réussite exacte dans C10, aucun échec récent. Le texte demande l'enchère de refus après avoir donné la décision de refuser. SEF-V486-007 et SEF-Q685-A-140 ont la même formulation conditionnelle. Substituer l'une de ces cartes à l'autre n'améliore pas le transfert. Les alternatives natives d'acceptation à 4♠ n'établissent pas qu'on puisse retirer le dernier témoin de refus 3♥. Transmettre ces trois cartes à la revue éditoriale P3 : transformer en évaluation véritable uniquement après contrôle de la main, des honneurs utiles, du fit et des choix.
- C30 : le contraste Drury prévu n'a produit aucune substitution ; contrôler les raisons natives de la présence du couple, de la disponibilité de SEF-Q400-B-077 et des groupes protégés avant toute extension.
- C48/C55 : examiner les variantes élémentaires récurrentes et les preuves de décision réellement disponibles ; privilégier un contraste de seuil ou de distribution pertinent sans supprimer une notion prévue.
- C64–65 protégés par le moteur V48 : deux constats C65 restent présents ; traiter spécifiquement les synthèses, sans étendre automatiquement la règle V48.

Conclusion : intégration validée, amélioration de pertinence marginale et bilan pédagogique non clos. Ne pas publier sur le seul statut vert. Les constats absents nécessitent également une revue de la cause, et les nouvelles redondances hors liste nécessitent une mesure indépendante. Aucun seuil assoupli ni QCM retiré à ce stade.
