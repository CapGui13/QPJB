# QPJB V31 — Bilan de contre-expertise L05

Refs #615 et #610. Base figée V30, lot exact L05.zip (Bibliothèque, file_00000000bb5081f49458fb5c153071b2), SHA-256 du ZIP : 5521dd9972cec4f1f18c5207b933da4b2c967cf154cb00fa0021de965fd22f3a.

## Couverture

| Statut | Cartes |
|---|---:|
| valides | 176 |
| à corriger | 2 |
| réserves | 10 |
| non revues | 0 |
| total | 188 |

1 contre, 89 Drury, 98 forcing. 188 IDs distincts, fiches individuelles et 564 distracteurs documentés. Les contrôles locaux ont confirmé 13 cartes par main, H et distribution exacts, absence de doublon de carte dans une couleur, quatre choix distincts avec réponse présente, enchères croissantes et choix au-dessus de la dernière enchère (Passe et contre traités séparément). Les quatre fichiers ont été relus depuis GitHub : 188 résultats uniques, trois distracteurs par carte, observations non vides, patch uniquement pour les deux statuts corriger ; correspondance des IDs/distracteurs contrôlée avec le lot. Les deux valeurs avant ont été comparées à cartes.json.

## Corrections proposées

- SEF-V45-017 : 1♠ reste naturel, forcing un tour dès 8 HL. Ne pas confondre absence d'auto-forcing conventionnel et possibilité d'abandonner avec cette main de 14 HL.
- SEF-V45-020 : priorité du soutien différé à 2♥ sur la description à SA, pas sur le relais déjà effectué. L'As de Trèfle ne renverse pas cette priorité.

Seul explain change. Mains, réponses, choix, IDs et métadonnées conservés. Patches avant/après dans le quatrième fragment ; aucune application au catalogue.

## Réserves à arbitrer

- SEF-V476-005 : contre sur 2♥ faible, appréciation de la manche directe à 4♠ et traitement du mini-cue-bid ; 3♥ concurrent hors choix.
- SEF-V44-067 et SEF-V44-068 : concurrence du 2SA fitté court après Passe avec l'enchère de rencontre à 3♦ ; qualité des Carreaux et éventuelle décote d'un honneur court.
- SEF-V4-101-2 et SEF-Q685-B-168 : zone exacte à 12 HL de la redemande de l'ouvreur sur Drury ; seuil absolu non suffisamment établi par les sources lues.
- SEF-Q400-D-013, SEF-Q685-D-010, SEF-V480-010, SEF-V480-011 : répétition à 2♦ avec cinq Carreaux ou repli à 2♠ après 1♦–1♥–1♠–2♣. Des sources exigent six Carreaux ; ne pas modifier le système QPJB sans arbitrage.
- SEF-Q685-D-014 : RV3♦ est une tenue, contrairement à la justification. 2SA invitant est un concurrent crédible de 2♠ NF avec 11 HL ; décision à arbitrer, pas de patch présumé.

## Pédagogie

Conserver la priorité au fit majeur, le 1M–1SA non forcing, le Drury fitté après Passe et les contrastes concrets de force/longueur. Nombreuses variantes miroir et quasi-jumeaux, signalées par ID dans les observations. Exemples de contrastes utiles : V2-M6-031/032 (quatre/cinq Cœurs), V2-M6-029/030 (invitation/manche), V480-001/002 (zone du soutien), V480-003/004/005 (arrêt/repli/5-5). Plusieurs contextes V486-027 à 030 répètent longuement la séquence ; signal éditorial sans réécriture systématique. Le coordinateur arbitrera l'espacement des quasi-doublons dans le parcours global.

## Références et limites

Références détaillées dans source par carte : article Drury de L'As de Trèfle (FFB, 2024), cours et commentaire SEF 2024 d'Olivier Chailley, synthèse du club de Saint-Cyr, fiches iBridge et ABC du bridge, dont les traitements de la quatrième couleur ne sont pas entièrement concordants. Le SEF 2024 original intégral n'a pas été consulté ; l'article fédéral a été consulté sous forme de texte, le rendu des pages du PDF volumineux n'était pas disponible. Les réserves matérialisent les incertitudes de système/jugement, et ne valent pas visa. Aucun visa sur une carte non lue.

## Recomposition

Lire manifeste.json puis les quatre fragments livraison-01.json à livraison-04.json dans cet ordre. Chaque fragment contient lot, base_sha256 et results. Exemple depuis ce dossier :

```python
import json
from pathlib import Path
m = json.loads(Path("manifeste.json").read_text())
parts = [json.loads(Path(f["fichier"]).read_text()) for f in m["fragments"]]
assert all(p["lot"] == m["lot"] and p["base_sha256"] == m["base_sha256"] for p in parts)
results = [r for p in parts for r in p["results"]]
assert len(results) == len({r["id"] for r in results}) == m["total"] == 188
Path("livraison.json").write_text(json.dumps({"lot": m["lot"], "base_sha256": m["base_sha256"], "results": results}, ensure_ascii=False, indent=2) + "\n")
```

Le coordinateur vérifiera l'égalité de la liste d'IDs avec cartes.json, les valeurs avant et l'intégration des patches, puis relancera les simulations globales. Pas de modification moteur, catalogue global ou main, pas de merge ni de déploiement. Mission de contre-expertise exhaustive, réserves non arbitrées.
