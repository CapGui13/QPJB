# V37 M3 — Recette longitudinale locale et correction du profil fragile

Référence attestée : V36 805310d (archive Pages 15392724164). Candidat B exact (blobs M2), puis C = B + repli natif lorsque la demande positive est suspendue faute d'au moins 8/10 autonomes. M3 ne modifie ni l'HTML public ni le catalogue. Le repli conserve le biais de complexité V36 borné ; il n'applique ni l'accélération V37, ni les nouveaux bonus, ni l'anticipation. Le profil fragile de B avait une régression (98 concepts réussis contre 99, 94 concepts prouvés en cours contre 95) : ne pas retenir B seul.

## Résultats locaux jusqu'à S65, révision S65 incluse
10 trajectoires B/off, puis 3 supplémentaires (fragile C, révision avec erreur C/off). Les quatre autres profils C n'empruntent jamais le nouveau repli : leur dernier cours a toujours au moins 9 réponses autonomes ; B est donc la mesure locale pertinente pour ces profils, mais le nouveau workflow doit rejouer le commit C exact sur les six profils. Simulations Node 22 sur catalogue effectif, options de production, VM avec export de lecture seule de evaluate/evidence par bloc. Pas de navigateur. Les 780 événements du standard sont exactement identiques à V36. Le profil fragile C est également strictement identique à V36 pour les 780 questions et résultats. Chaque trajectoire a 65 cours et 13 révisions, 12 contrôles chargement/export-import. L'éligibilité a été contrôlée pour chaque carte. Toute exception native est uniquement un motif calendrier sur une carte stage 0 D<=3 hors ouvertures, au plus deux par cours ; aucune pour fragile. Pas de preuve humaine de mémorisation.

| Profil | Concepts réussis cours + révision V36 / candidat S65 | Concepts réussis en cours V36 / candidat S65 | Transferts V36 / candidat | Familles autonomes cours V36 / candidat | Groupes objectif/transition non encore exposés à la fin de leur séance V36 / candidat |
|---|---|---|---|---|---|
| Standard | 99 / 99 | 99 / 99 | 398 / 398 | 620 / 620 | 4 / 4 |
| Accéléré | 99 / 99 | 99 / 99 | 417 / 473 | 627 / 616 | 13 / 2 |
| Prudent | 99 / 99 | 99 / 99 | 406 / 412 | 622 / 625 | 13 / 13 |
| Fragile (4 erreurs/cours) | 99 / 99 | 95 / 95 | 233 / 233 | 379 / 379 | 18 / 18 |
| Alternant | 99 / 99 | 99 / 99 | 391 / 438 | 602 / 601 | 15 / 13 |
| Une erreur à chaque révision | 99 / 99 | 99 / 99 | 416 / 475 | 627 / 618 | 13 / 9 |

Transfert = réponse autonome correcte en cours sur une famille jamais prouvée du même concept, après une réussite du concept lors d'un cours antérieur. Ce n'est pas une mesure de rétention humaine. Tous les profils ont présenté les 99 concepts au cours de leurs 65 séances ; aucun concept d'objectif absent à S65. Groupes retardés = approximation par concept, pas validation éditoriale de chaque décision. Familles distinctes en légère baisse pour certains profils (accéléré -11, alternant -1, erreur révision -9) ; plus de transferts inter-séances, pas de perte de concepts. Récupérations d'erreurs exactes : fragile 40 / 40, alternant 16 / 16. Les erreurs en révision ne sont pas assimilées à des preuves de cours.

Seuils M2 : S2–S10 moyenne standard 1.933, accéléré 2.144 (+0.211), prudent 1.633 (-0.300). Concepts S5 14 vs 17, S8 21 vs 25, S20 37 vs 42, S65 99 vs 99. Ouvertures élémentaires S2–S10 : ancien + 14, candidat + 8 (standard 5). Les seuils de comparaison M2 sont satisfaits localement, pas de monotonie promise séance par séance.

## Reproduction et suite
Nouveau workflow dédié, matrice 6 paires sur S65, rapport agrégé, références figées, contrôle explicite du repli fragile, des objectifs et du transfert. Il doit passer sur le SHA C exact. Tests de navigateur, comportement 8/9 et alternance à saturation, sauvegardes réelles de l'interface et messages de limite : M4. Aucune activation publique avant visa. Les contrôles historiques et #604 restent inchangés.
