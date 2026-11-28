# M6 — Refonte éditoriale du lot 5 — REPRISE

## Statut au 28 novembre 2026

**Mission éditoriale : terminée, 600/600.** Aucune fusion. Livraison à l'instance d'harmonisation.

- Contrat : #577 ; mission : #583.
- Branche : `editorial/20261128-lot-5`.
- Base commune : `792e0e31c26b291649e5e45f065bb828a9abd191`.
- Source : données JSON de `quizz.html` (script `training-data`), blob `84419daf6f05faf51e3e93a14e72b67d1f2a78cd`.
- Tri déterministe des IDs par comparaison JavaScript de chaînes (code units), sans tri linguistique. Rangs inclusifs 2401–3000 : `SEF-V45-015` à `V2-M6-044`.
- Patch : `audits/refonte-editoriale/lot-5.json`, objet indexé par ID, chaque valeur contenant exclusivement `old` (texte d'origine exact) et `new` (texte reformulé). Les clés du patch constituent la liste exhaustive des IDs traités.
- Blob final du patch : `d18377687bf6715261055100f3396c8c94ffe782`.

## Travail éditorial

Réécriture individualisée des 600 explications, par lecture de la justification source et reformulation descriptive. Style inspiré des exemples S1 V5 cités dans le contrat : constats de force, distribution, fit, puis raison de l'enchère. Suppression des apostrophes au lecteur, des répétitions et de distracteurs redondants ; conservation des contrastes indispensables, des seuils, du caractère forcing/non forcing, des conditions de vulnérabilité et des accords particuliers QPJB.

Points de vigilance traités : troisième/quatrième couleur, Rubensohl, Landy et Multi-Landy, Michaëls, Truscott, mini-cue-bid, Roudi, Drury, Texas, Stayman, barrages, contrôles et Blackwood 30–41. Les développements propres aux accords du parcours ne sont pas présentés comme des obligations universelles. Les règles pédagogiques préexistantes ont été conservées ; il ne s'agit pas d'un nouvel audit indépendant du SEF.

## Contrôles réellement exécutés

Contrôles JavaScript sur le contenu GitHub du catalogue figé et le patch relu depuis la branche après le dernier commit éditorial :

| Contrôle | Résultat |
|---|---|
| Catalogue : 3000 QCM, 3000 IDs distincts | OK |
| Patch JSON parsable, 600 IDs distincts | OK |
| Correspondance exacte et ordonnée avec les rangs 2401–3000 | OK |
| Schéma par ID exclusivement old/new | OK |
| 600 champs old strictement égaux aux champs explain source | OK |
| 600 textes new non vides et différents de old | OK |
| Réponse attendue explicitement présente dans chaque nouveau texte (contrôle textuel, insensible à la casse) | OK |
| Application simulée des seuls champs explain sur une copie du catalogue | OK : 600 modifications |
| Comparaison de tous les autres champs des 3000 QCM après simulation | OK : aucune différence |
| Comparaison GitHub de la branche avec la base commune avant ce document | OK : seul le patch ajouté |
| Blob de quizz.html inchangé sur la branche | OK |

Les 600 nouvelles explications sont plus courtes. Longueur cumulée en unités UTF-16 JavaScript : 157 748 avant, 90 505 après, soit environ 42,6 % de réduction.

Aucun test navigateur ni test moteur n'a été exécuté : le patch reste isolé, sans intégration au catalogue. Les contrôles ci-dessus portent sur le patch et sa simulation d'application, pas sur l'exécution de l'interface.

## Reprise / intégration

1. Vérifier la concordance de la base commune avec les quatre autres lots.
2. Harmoniser les cinq patches, vérifier l'absence de doublons et la couverture globale des 3000 IDs.
3. Appliquer uniquement les valeurs `new` au champ `explain`, après comparaison stricte du champ `old` avec la source (gérer séparément les arbitrages S1 V5).
4. Exécuter les tests du catalogue et du parcours sur la branche d'intégration.
5. Conserver cette PR en brouillon ; ne pas fusionner individuellement.

**MISSION DÉFINITIVEMENT TERMINÉE : OUI** (périmètre éditorial M6 seulement ; intégration réservée à la mission suivante).
