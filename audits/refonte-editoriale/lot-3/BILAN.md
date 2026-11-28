# Bilan éditorial M4 — lot 3

Issues [#577](https://github.com/CapGui13/QPJB/issues/577) et [#581](https://github.com/CapGui13/QPJB/issues/581). Base figée `792e0e31c26b291649e5e45f065bb828a9abd191`.

## Couverture

| Segment | IDs | Nombre |
|---|---|---:|
| Q685-A | 057–170 | 114 |
| Q685-B | 001–170 | 170 |
| Q685-C | 001–170 | 170 |
| Q685-D | 001–146 | 146 |
| Total | Rangs 1201–1800 | 600 |

Le patch contient l'intégralité des IDs et leurs explications exactes avant/après, sous forme d'un objet indexé par ID, valeurs `{old,new}`. Ce format explicite a été choisi en l'absence de noms de propriétés imposés dans le contrat. Les entrées sont dans l'ordre lexical du catalogue figé.

## Résultat éditorial

- 600 justifications lues individuellement ; traitement par familles homogènes lorsque les textes sont analogues, avec valeurs et nuances propres à chaque cas ; 599 textes changés, un texte déjà satisfaisant conservé (D146).
- 543 plus courts, 51 plus longs (précision pédagogique ou meilleure explicitation), 6 de longueur égale dont D146 inchangé.
- 93 407 → 66 715 unités de chaîne JavaScript, réduction de 28,58 %.
- Suppression du vouvoiement mécanique et des distributions numériques répétées lorsqu'elles n'apportent pas d'information au raisonnement. Maintien des seuils H/HL/HLD, longueurs, conditions de position et de vulnérabilité utiles, caractère forcing/non forcing, distinction des enchères codées et naturelles, des alternatives réellement instructives et des réserves de convention.
- Modèle V5 vérifié dans la fiche utilisateur QPJB-seance-1-v5.html, notamment le tableau revisedExplanations ; les justifications avancées restent plus détaillées lorsque le sens conventionnel l'exige.

Exemples :
- A057 : « 3 HL avec cinq Carreaux, sous les 6 HL requis pour répondre. Même une majeure quatrième ne suffit pas : Passe. »
- B031 : « Deux majeures quatrièmes. 2SA est la réponse conventionnelle au Stayman, non une conclusion naturelle. »
- D139 : « Aucun As ni Roi de Pique : zéro clé. Seuls les quatre As et le Roi d’atout comptent comme clés. Réponse 5♣ (0 ou 3). »

## Contrôles réellement exécutés

Sur le catalogue figé téléchargé via son blob GitHub et sur le patch relu depuis la branche après le dernier commit éditorial 95e2b68 :

| Contrôle | Résultat |
|---|---:|
| Catalogue / IDs uniques | 3000 / 3000 |
| Clés JSON brutes / clés après parse | 600 / 600 |
| IDs manquants / hors périmètre | 0 / 0 |
| Anciens textes divergents | 0 |
| Champs non autorisés / nouveaux textes vides | 0 / 0 |
| Changement hors périmètre après application en mémoire | 0 |
| Changement de champs autres que explain | 0 |
| Réponses modifiées | 0 |
| Réponses absentes des choix, avant / après | 0 / 0 |
| Blob quizz.html branche vs base | identique |

Test supplémentaire ciblé sur les premières valeurs HL explicites : aucune incohérence détectée par la comparaison H + longueur, sans prétendre à un audit exhaustif HLD. Contrelecture ciblée des valeurs et conventions, notamment redemande libre/obligatoire et calcul HLD. Aucun test de navigateur ni suite CI complète n'a été exécuté localement : aucun catalogue ni moteur n'est modifié. Pas de certification SEF externe ; les conventions du catalogue sont préservées, non arbitrées. Le 1SA de recours sur majeure est décrit non forcing par la source, à harmoniser globalement si nécessaire. Les contrôles structurels n'établissent pas à eux seuls une validation pédagogique indépendante.

Le coordinateur est seul chargé d'appliquer les patches après harmonisation et contrôle des conflits. Aucune fusion individuelle.
