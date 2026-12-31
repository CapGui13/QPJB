# QPJB classique — audit éditorial des distracteurs textuels (31 décembre 2026)

Base publiée : `6bc2d0cc660e353b38cf8a6736e4cb64157443cb`, main réel de départ
`22aca7d1eb75a1f99a132e8d607718d95aea7e11` (seul site-version.json diffère).
Cet audit poursuit #769 ; aucune modification du mélange, des enchères,
du moteur du Quiz SEF, du stockage, de QPJB2 ou de QPJB Assistant.

## Résultat mesuré

Les 48 QCM de jeu de la carte qui ont quatre choix textuels ont été relus,
dont 18 plans de jeu. 35 fiches ont été modifiées et les 13 autres conservées.
Le score d'une stratégie aveugle « choisir l'option la plus longue » avec
tirage uniforme des ex aequo passe de **30,5 / 48 (63,5 %)** à
**20,5 / 48 (42,7 %)** ; au hasard pur, 12 / 48 (25 %). La réponse correcte est
unique plus longue dans 19 cas au lieu de 30. Cet indicateur mesure le corpus,
pas un comportement observé des élèves ; il n'est pas un objectif à forcer
au prix d'un plan moins précis. Les explications conservent les détails du
maniement, les exceptions et les communications. Aucun remplissage artificiel.

Le travail porte avant tout sur le fond pédagogique : options légales au bon
moment, plans de niveau de détail comparable, faux commentaires rectifiés ;
les questions où le départ est déjà fixé ne reproposent plus de prendre ou
défausser à ce pli. Clés de réponse et indices d'origine inchangés, mêmes
donnes, enchères, entames, sources, niveaux et ordre des exercices. Les
choix déjà enregistrés restent interprétés par leur indice. Les 36 autres
QCM et les exercices ouverts ne changent pas.

## Vérification de quelques décisions sensibles

- JC-BH-024-Q04 : l'ancienne option « petit vers le 9 » pouvait être suivie
  d'une politique optimale. La préciser (« puis tirer l'As s'il gagne ») la
  distingue de l'impasse forçante. Contre Ouest R876 et Est 54, après 2-6-9-4
  puis As-5-D-7, le Roi adverse reste à faire : une levée est inexorablement
  perdue. En revanche D puis V en forçante, en conservant As-10, capture le
  Roi ou fait quatre levées si Ouest laisse passer (les décisions sont adaptées
  aux cartes fournies). Ce témoin distingue les deux plans sans inventer
  de distribution annoncée à l'élève.
- JC-BH-036-Q04 : au départ, le Roi de Sud garde le petit départ vers
  As-Dame-10 ; la Dame jouée d'abord consomme le petit de Sud (ou le Roi).
  Vérification exacte TargetSolver Maniements : 2032/4025 pour 4 levées
  après départ Roi, contre 117/322 après départ Dame.
- JC-BH-009-Q01 : les deux longueurs sont plausibles, mais pour quatre levées
  isolées le 10 de Carreau donne 3001/3220 contre 403/460 à Pique (solveur
  exact). On n'en déduit pas la probabilité complète de gagner 6SA.
- JC-BH-018-Q01 : viser deux levées dans les Carreaux seuls est possible
  depuis plusieurs départs. La contrainte déterminante ici est le blocage :
  si la Dame perd au Roi et Pique est rejoué, la reprise du mort est consommée
  avant de débloquer l'As sec. Le corrigé distingue la couleur isolée de
  la communication dans la donne.
- JC-BH-041-Q02 : conserver également le petit 4 d'atout permet de fournir
  sous l'As tout en gardant Roi-10 ; sous-couper du 4 peut faire perdre
  cette promotion. Pas de nouvelle donnée de main.
- JC-BH-036-Q03 : le raccourci de l'option garde expressément « sauf chicane
  d'Ouest ». La preuve #769 (272 répartitions) et la suite du Valet sixième
  sont inchangées.

## Revue par identifiant

| ID | Décision |
|---|---|
| JC-BH-001-Q01 | Modifié : Élimine une défausse sur une couleur de même longueur ; même niveau de décision : source des levées. |
| JC-BH-004-1-Q01 | Modifié : La prise au mort est le point commun. Les options comparent des plans et non une séquence de quatre plis à un seul coup. |
| JC-BH-004-2-Q01 | Modifié : Même décision de laisser-passer ; une défausse à l’entame et un coup hors tour sont remplacés. |
| JC-BH-005-Q01 | Modifié : Le joueur doit choisir une carte légale sur V♣ et le bon motif ; plus de carte hors couleur. |
| JC-BH-008-Q01 | Modifié : Rend les plans comparables, sans indice donné par le détail. |
| JC-BH-009-Q01 | Modifié : Remplace une As de Trèfle propre à concéder par un plan légal ; distingue deux longueurs plausibles, avantage exact du 10. |
| JC-BH-011-Q01 | Modifié : Libellés alignés sur le premier coup, alternative illégale de coupe remplacée par une erreur technique plausible. |
| JC-BH-015-Q01 | Modifié : Retire « malgré une surcoupe possible », qui indiquait la fausse réponse ; conserve la reprise. |
| JC-BH-018-Q01 | Modifié : L’impasse directe peut aussi garantir deux levées dans la couleur avec communications libres ; ici, c’est la reprise au mort qui fait la différence. Explique le vrai risque, sans modifier la clé. |
| JC-BH-026-Q01 | Modifié : Suppression de deux réponses qui ne pouvaient pas être jouées sur l’entame ; comparaison de plans complets. |
| JC-BH-030-Q01 | Modifié : Compare uniquement les moments du jeu, le rôle de la coupe adverse demeure dans le corrigé. |
| JC-BH-037-Q01 | Modifié : La coupe à Trèfle est impossible à sans-atout. Les choix portent désormais sur des sources de levées. |
| JC-BH-039-Q01 | Modifié : Concision égale, préserve la communication précise. |
| JC-BH-041-Q01 | Modifié : Retire le signal « rendre deux fois la main » dans un énoncé qui l’interdit explicitement. |
| JC-BH-042-Q01 | Modifié : Couper à sans-atout était impossible ; les alternatives deviennent des sources de levées raisonnables. |
| JC-BH-043-Q01 | Modifié : Conserve exactement le plan des deux coupes et les communications, présentation plus homogène. |
| JC-BH-041-Q02 | Modifié : Le Trèfle ne pouvait pas prendre une levée d’atout. L’alternative de sous-coupe du 4 est légale et montre pourquoi garder le petit atout. |
| JC-BH-007-Q01 | Conservé : Quatre combinaisons position/type comparables ; aucune correction nécessaire. |
| JC-BH-007-Q02 | Modifié : Les deux indications précédentes inversaient le placement et le type. |
| JC-BH-007-Q03 | Conservé : Quatre combinaisons position/type comparables. |
| JC-BH-007-Q04 | Conservé : Quatre combinaisons position/type comparables. |
| JC-BH-007-Q05 | Conservé : Quatre combinaisons position/type comparables. |
| JC-BH-014-Q01 | Modifié : Notations parallèles ; la séquence de six plis reste entière et le corrigé précise ♣5. |
| JC-BH-014-Q02 | Modifié : Même début de séquence à comparer, le détail des sept levées reste dans la correction. |
| JC-BH-014-Q03 | Modifié : Supprime un départ de Nord impossible alors que Sud est en main, remplace par deux débuts distincts. |
| JC-BH-014-Q04 | Modifié : Même ordre précis, sans mention superflue du mécanisme dans le choix. |
| JC-BH-022-Q01 | Conservé : Deux gros honneurs puis fourchette, alternatives distinctes ; premier départ vérifié dans #769. |
| JC-BH-022-Q02 | Conservé : Sonde et fourchette selon le 10 manquant ; ne pas simplifier sans preuve supplémentaire. |
| JC-BH-022-Q03 | Modifié : L’ancien énoncé demandait seulement le premier honneur : « As puis Roi » commençait aussi par un honneur correct. La distinction porte maintenant sur l’adaptation au partage. |
| JC-BH-022-Q04 | Conservé : Quatre honneurs/carte proposés au même stade. |
| JC-BH-024-Q01 | Modifié : Le 2 et le Roi étaient dans la même main ; départ légal et formulation homogène. |
| JC-BH-024-Q02 | Conservé : Double passage et alternatives distinctes ; condition exacte vérifiée dans #769. |
| JC-BH-024-Q03 | Modifié : Le coup de sonde peut capturer le Roi sec, il ne manque pas le Roi court comme le suggérait l’ancien indice. |
| JC-BH-024-Q04 | Modifié : Évite la lecture ambiguë du simple départ petit vers le 9, potentiellement optimal si la suite est adaptée. |
| JC-BH-036-Q01 | Conservé : Deuxième tour et alternatives distinctes ; exception 4–0 conservée. |
| JC-BH-036-Q02 | Modifié : La carte recherchée est la Dame, pas le Valet détenu ; les plans sont distincts et concis. |
| JC-BH-036-Q03 | Modifié : Conserve expressément l’exception certifiée du Valet sixième (correction #769). |
| JC-BH-036-Q04 | Modifié : Remplace « faire tomber le Roi de sa propre main », irréaliste, par une sonde au mauvais honneur, légale et sous-optimale. |
| JC-BH-040-Q01 | Conservé : Partage 4–2 explicite, départ vérifié dans #769. |
| JC-BH-040-Q02 | Conservé : Partage 4–2 explicite, départ vérifié dans #769. |
| JC-BH-040-Q03 | Conservé : Préserver le 10, comparaisons de plans et départ certifiés. |
| JC-BH-040-Q04 | Modifié : Même niveau de décision, conserve l’absence de coup de sonde et les deux impasses. |
| JC-BH-006-Q01 | Modifié : Prise de la main commune ; chaque option répond à la continuation et non à la carte d’entame. |
| JC-BH-010-Q01 | Modifié : Toutes les lignes commencent par une carte légale sur Roi de Cœur, puis le retour éventuel. |
| JC-BH-012-Q01 | Conservé : Quatre cartes réellement détenues sur l’entame, règle de 11 ; aucun détail ajouté. |
| JC-BH-032-Q01 | Modifié : L’As de Cœur est déjà joué ; toutes les alternatives portent sur le retour légal, dont le retour Cœur plausiblement tentant. |
| JC-BH-033-Q01 | Modifié : Le partage 3–3 de sept Trèfles manquants était impossible, et l’As de Carreau est dans notre main. Alternatives légales et centrées sur la levée manquante. |
| JC-BH-035-Q01 | Modifié : Compare les décisions de jeu immédiates au même degré de détail. |

## Recette et limites

- Source et découpage synchronisés, intégrité des cartes, contrôle qualité
  historique, 413 vérifications Training smoke et preuve Maniements #769
  verts localement.
- `tests/training-card-editorial-delta.py` compare l'exact fichier de base
  à celui de cette version (argument chemin du fichier base), vérifie
  les champs modifiables, clés, choix et métrique.
- `tests/training-card-editorial-browser.cjs` : ouvrir deux copies exactes
  à /QPJB/ sur deux origines, BASE_URL/CANDIDATE_URL configurables, NODE_PATH,
  CHROMIUM. Les 84 QCM sont parcourus dans le vrai iframe sur deux tailles :
  réponses fausse puis bonne, indices et états de progression comparés,
  ordre de visite et feedback vérifiés. La recette de domaine Chromium/
  WebKit de GitHub est requise avant publication ; pas de test physique.
