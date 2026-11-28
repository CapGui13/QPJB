# REPRISE — M7-A (#593)

- Contrat : #592 ; base figée : `99f88cd62854b88309a070425b0051231aca1327` ; blob catalogue : `b7d0d6daad16b3df8482f6243034fd559e8886b5`.
- Branche : `editorial/20261128-m7-a`. Cible : editorial/20261128-integration, PR globale #591.
- Commit manifeste : `94fbbcd96f79a1c211abe961cfcaf4145703b56b`.
- 280/280 QCM lus individuellement (main, H/HL/HLD selon le cas, séquence, contexte, choix, bonne réponse, explication) ; 27 corrections de justification, 253 textes conservés.
- Répartition : sa 82 ; red 59 ; second 46 ; intervenir 6 ; contre 9 ; apres_inter 55 ; stayman 13 ; reponse_inter 10.
- Contrôles V8 exécutés : 3000 IDs catalogue uniques ; 1601 IDs uniques dans les cinq manifestes historiques, tous dans le catalogue ; intersection avec A vide ; les 280 IDs sont exactement la première tranche lexicale du complément de 1399. Recalcul de H, 13 cartes, forme, cartes distinctes par couleur, réponse parmi choix uniques, texte non vide : aucune anomalie structurelle. 27 old exacts issus du blob figé, new non vides et différents ; zéro changement hors périmètre, zéro changement protégé. Relecture distante du JSON après commit réussie.
- Six harmonisations protégées présentes dans le lot et laissées intactes : SEF-L06-007, SEF-L22-004, SEF-L22-005, SEF-L36-002, SEF-N131-1, SEF-N142-1. Aucun ID V5 touché.
- Six groupes de réserves et sources consignés dans review.json : distinction conventions locales/SEF, extension Splinter après Michaël, source secondaire pour réponse sur intervention après deux faible, jugement de contrat, hypothèse 1M–1SA non forcing, distinction sauts de rencontre. Pas de modification de réponse, main, contexte, catalogue global, moteur ou preuve.
- Limites : sources ciblées (pas de vérification page par page du manuel original pour chaque règle), pas de validation externe par un arbitre ou enseignant, aucun test Node/navigateur ni CI fonctionnelle lancé pour ce patch documentaire ; recette M7-F distincte.
- Prochaine action pour M7-F : vérifier le manifeste, union des cinq lots avec les 1601 anciens, vérifier les réserves et appliquer les 27 remplacements par ID sous garde old, sans toucher V5 et sans fusion vers main. Aucun déploiement.

MISSION DÉFINITIVEMENT TERMINÉE : OUI (périmètre M7-A uniquement).
