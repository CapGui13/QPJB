# QPJB V31 — L07 : interventions / majeures

Mission #617, contrat #610. Base figée V30 : 50ef50f3c78e1f2376bac39f82b18e5b212e2f62c67348ce9075acd86a8207bf. Source : ZIP exact L07 de la Bibliothèque, file_0000000062b081f489803a2e4b91b899, SHA-256 b6ce31ef13898c1c31331d8ac457ced47ed76b2a3e2e663ed006057440df93b1. Pas de substitution par main.

## Couverture

| Concept | Relu | Valide | Corriger | Réserve | Non revu |
|---|---:|---:|---:|---:|---:|
| intervenir.base | 22 | 20 | 1 | 1 | 0 |
| intervenir.deux_faible | 23 | 22 | 0 | 1 | 0 |
| fit.2sa | 21 | 21 | 0 | 0 | 0 |
| majeur.base | 77 | 76 | 0 | 1 | 0 |
| majeur.soutien | 45 | 45 | 0 | 0 | 0 |
| Total | 188 | 184 | 1 | 3 | 0 |

Lecture des mains, enchères, propositions, justifications, contextes visibles et internes, familles et corrections antérieures. Recalcul local : 188 mains de 13 cartes, H et distributions conformes, aucun doublon de carte dans une couleur. Les réponses et distracteurs sont légaux dans les séquences ; une enchère légale n'est pas nécessairement appropriée. Les 564 distracteurs ont un commentaire. Les soutiens et 2SA fittés ont été recalculés en HLD bruts, en distinguant décote de jugement lorsque signalée. Les trois corrections antérieures (SEF-Q685-C-004, SEF-Q400-A-039 et SEF-Q400-A-041) sont préservées, notamment 1M–1SA non forcing.

## Correction certaine

- SEF-Q26-M4-006 : la réponse Contre est conservée (18 H, 19 HL). Le contexte visible annonçait que la force dépassait le maximum de l'intervention naturelle simple : indice qui préempte l'exercice. Le patch conserve la vulnérabilité, neutralise le contexte interne et ne modifie ni main ni réponse. Intégrer displayContext effectivement, sans réafficher le contexte interne.

## Réserves (sans patch et sans visa)

- SEF-V44-034 : 1♠ est naturel avec 9 H et six Piques ADV743, tous non vulnérables ; vérifier la concurrence non proposée de 2♠ barrage et la zone exacte appliquée par QPJB avant de conclure à l'unicité.
- SEF-Q685-C-012 : sur 2♥ faible, 14 H et singleton Cœur avec quatre Piques et cinq Carreaux RV1083 ; Contre préserve le fit majeur, mais 3♦ proposé reste un choix de jugement défendable. Ne pas transformer la préférence en obligation sans arbitrage.
- SEF-V49-014 : sur 1♠, 4 H concentrés dans un As et cinq Trèfles (5 HL), singleton Pique, pas de fit. Passe conforme au seuil ordinaire ; vérifier si une exception tactique à 1SA est admise par QPJB pour cette main.

## Pédagogie et système

Les contrastes M4-013/014, M4-015/016, M4-017/018, M4-009/010, M1-035/036, M1-037/038 et les soutiens à 5/6 et 10/11 HLD sont utiles. En revanche les séries de variantes de 2SA fitté troisième (notamment les neuf A-131 à A-139) et de 1SA de recours peuvent devenir redondantes si rapprochées : conserver les différences de force, de qualité, de distribution et de nombre d'atouts, et espacer les exemples équivalents lors de l'intégration. Aucune modification de métadonnée ou du parcours. Les contextes génériques masqués sont interprétés selon la première réponse standard dans le silence adverse ; aucun renseignement nouveau sur les 39 cartes inconnues n'a été supposé. Les cas limites explicitement formulés comme « envisageable » restent des choix de table, pas des prescriptions absolues.

## Références réellement consultées

Sources secondaires : synthèses et fiches accessibles, pas de consultation du volume intégral SEF 2024. Les sources par carte indiquent cette limite. Les règles du contrat QPJB font foi pour 1M–1SA NF et priorité au fit majeur. Références : [synthèse club affilié FFB](https://as-de-luz.club.ffbridge.fr/documents/sef-2024-changements-383870), [Chailley SEF 2024 suite et fin](https://www.bridge-chailley.fr/le-sef-2024-suite-et-fin/) (interventions, p. 66), [Chailley SEF 2024 (1)](https://www.bridge-chailley.fr/le-sef-2024-1/) (soutiens), [dictionnaire C](https://www.bridge-chailley.fr/dictionnaires/termes-de-bridge-a-l/c/), [dictionnaire D](https://www.bridge-chailley.fr/dictionnaires/termes-de-bridge-a-l/dictionnaire-d-l/), [dictionnaire P](https://www.bridge-chailley.fr/dictionnaires/index-m-z/p/), [Sarzeau Bridge Club, 2SA fitté §1](https://bridgesarzeau.club.ffbridge.fr/saison-2025-2026/actualites-du-club/quand-la-reponse-de-2sa-est-elle-fittee-1227523), [ABC du bridge module 3.2](https://abc-du-bridge.scenari-community.org/003-02/co/003-02-02.html).

## Recomposition et contrôles

Lire manifeste.json ; concaténer les résultats des quatre fragments dans l'ordre 01→04 pour former livraison.json au format original. Exemple (depuis ce dossier) :

```python
import json
from pathlib import Path
m = json.loads(Path("manifeste.json").read_text())
parts = [json.loads(Path(f["file"]).read_text()) for f in m["fragments"]]
assert all(p["lot"] == m["lot"] and p["base_sha256"] == m["base_sha256"] for p in parts)
results = [r for p in parts for r in p["results"]]
assert len(results) == len({r["id"] for r in results}) == 188
Path("livraison.json").write_text(json.dumps({"lot":m["lot"],"base_sha256":m["base_sha256"],"results":results},ensure_ascii=False,indent=2)+"\n")
```

Relecture des fragments depuis GitHub : concordance des signatures IDs/distracteurs et IDs/H/distribution/réponse avec le ZIP, aucun champ d'observation vide, 188 IDs uniques et 0 non_revu ; avant du patch comparé à la base. Les contrôles automatisés ne constituent pas le visa pédagogique à eux seuls. Aucun test de moteur ou simulation globale exécuté : il appartient au coordinateur de les relancer après arbitrage des réserves. Aucune fusion, aucun déploiement, aucun changement moteur ou catalogue global.

MISSION DÉFINITIVEMENT TERMINÉE : OUI (livraison de la contre-expertise, réserves explicites à arbitrer par le coordinateur).
