# Bilan V31 — L16 — Secondes enchères, Stayman et suites de Texas

Mission [#626](https://github.com/CapGui13/QPJB/issues/626), contrat [#610](https://github.com/CapGui13/QPJB/issues/610). Lot exact L16.zip de la Bibliothèque ChatGPT (file_0000000042a0824381916fbc37442863), base V30 figée 50ef50f3c78e1f2376bac39f82b18e5b212e2f62c67348ce9075acd86a8207bf. Catalogue global non modifié.

| Statut | Nombre |
|---|---:|
| Relues | 188 |
| Valides | 146 |
| À corriger | 34 |
| Réserves | 8 |
| Non relues | 0 |

## Corrections et contrôles
- 26 suppressions de contextes visibles redondants ou donnant des indices ; 8 précisions explicites de l'accord QPJB sur les contres d'entame. Aucun changement de main, réponse, propositions, identifiant ni métadonnée. Les patches portent uniquement sur displayContext ; à l'intégration, ne pas réinjecter automatiquement le contexte interne lorsque l'affichage est vidé.
- Contrôles indépendants : les 188 mains ont 13 cartes, les distributions et les points H correspondent, aucune carte répétée à l'intérieur d'une couleur ; enchères et 752 propositions légales au regard des enchères antérieures représentées (ordre des contrats et conditions de Contre/Surcontre). Les passes implicites du format condensé ne sont pas assimilées à des données nouvelles. 564 distracteurs examinés individuellement.
- Réconciliation des 188 IDs uniques dans l'ordre exact du lot, H, distribution, réponse et clés des distracteurs ; contrôles par empreintes FNV-1a des lignes de référence, et des valeurs avant patch ; empreintes Git des fragments dans le manifeste. Aucun résultat incomplet ni non_revu ; réserves sans patch.
- La règle 1M–1SA non forcing est conservée. Ne pas confondre 2SA modérateur après bicolore cher, 2SA essai après fit, 2SA naturel invitant, et réponse artificielle au Stayman.
- Les cartes répétant les quatre réponses au Stayman ou la conclusion à la manche après Texas sont souvent proches. Préserver les paires discriminantes (fit/non-fit, minimum/maximum, cinq/six cartes, contre/sans contre) et éviter leur juxtaposition lorsque la problématique est identique. Aucun changement de programmation des séances.
- Métadonnées à signaler au coordinateur, non modifiées : V49-023 indique 14 HLD dans la difficulté alors que la justification donne 15 ; V44-026/V44-027 et Q400-B-036 décrivent 9 H alors que la main a 8 H et 9 HL. Vérifier la cohérence des libellés de difficulté qui décrivent historiquement l'état du catalogue. Les seuils de manche à la couleur ou à SA restent des critères de jugement, pas des certitudes de gain.

## Réserves à arbitrer (pas de visa)
- SEF-V425-001 : réponse initiale 1♠ avec soutien Cœur de trois cartes et 11 H, concurrente du 2SA fitté direct selon la priorité retenue.
- SEF-V49-022 : 3♥ barrage avec neuvième atout potentiellement défendable selon la tactique ; Passe reste raisonnable.
- SEF-V49-026 : 3♣ envisageable avec fit mineur très long selon la tactique, sans vulnérabilité indiquée.
- SEF-V49-028 : répétition 2♦ avec cinq cartes, non proposée, selon traitement de la séquence.
- SEF-L15-003 et SEF-Q685-A-127 : soutien constructif 3♦ concurrent de 3SA après bicolore cher avec honneur troisième et fit potentiel ; arbitrer la priorité de description.
- SEF-Q685-B-123 et SEF-Q685-B-163 : 13 H, six Trèfles et singleton majeur ; recherche de chelem éventuellement défendable, alors que le traitement de courte vise la meilleure manche. Préciser l'objectif ou l'accord avant correction.

## Références réellement consultées
Sources pédagogiques secondaires, pas une consultation intégrale du manuel officiel SEF :
- [ABC du bridge : bicolores chers](https://abc-du-bridge.scenari-community.org/003-01/co/10-1_2_1.html), sections modérateur, répétition, soutiens et SA.
- [iBridge fiche 774](https://www.ibridge.fr/public/fichedetails/774), bicolore cher.
- [Cours de bridge, chapitre 4](https://stph.scenari-community.org/bridge/A2-1/co/A2-1-4-Red-Suite-Rep1CP.html), §4-2, secondes enchères.
- [Alençon Bridge, Stayman](https://alenconbridge.club.ffbridge.fr/en-savoir-plus/stayman-112041), quatre réponses et suites.
- [iBridge fiche 626](https://www.ibridge.fr/public/fichedetails/626), Stayman contré. Distinguer accord QPJB et autres variantes.
- [Bridge Club du Haut Poitou, changements SEF 2024](https://scjc-bridge.fr/sef-2024), sur 1SA, courtes après Texas mineur en recherche de manche.
- [Chailley, 2SA–3♣–3SA](https://www.bridge-chailley.fr/wp-content/uploads/2013/10/S-2SA-3T-3SA.pdf), page 1, super Texas 4♣ vers ♥ et 4♦ vers ♠ ; les conclusions directes peuvent choisir le répondant comme déclarant, d'où conservation de l'objectif explicite.
- [iBridge fiche 674](https://www.ibridge.fr/public/fichedetails/674), rectification fittée sur 2SA.
Les sources ne remplacent pas les accords QPJB. Lorsqu'aucune source spécifique n'a été consultée, le résultat l'indique. La préférence de certains cours pour ne pas faire Stayman avec 4333 relève du jugement de la première réponse ; elle n'invalide pas automatiquement une seconde enchère dans une séquence déjà donnée. Réserves et cas de jugement restent visibles.

## Recomposition
Depuis le dossier audit/v31/L16, exécuter :

```python
import json
from pathlib import Path
m = json.loads(Path("manifeste.json").read_text())
results = []
for f in m["fragments"]:
    d = json.loads(Path(f["file"]).read_text())
    assert d["lot"] == m["lot"]
    assert d["base_sha256"] == m["base_sha256"]
    assert len(d["results"]) == f["count"]
    results.extend(d["results"])
assert len(results) == len({r["id"] for r in results}) == 188
assert not any(r["statut"] == "non_revu" for r in results)
Path("livraison.json").write_text(json.dumps({
    "lot": m["lot"], "base_sha256": m["base_sha256"],
    "results": results
}, ensure_ascii=False, indent=2) + "\n")
```

Le coordinateur doit vérifier l'intégration effective des contextes, arbitrer les huit réserves et contrôler la couverture globale. Aucune fusion, aucun déploiement, aucune modification du moteur.

MISSION DÉFINITIVEMENT TERMINÉE : OUI
