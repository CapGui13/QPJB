# Bilan V31 — lot L11 — Redemandes et réponses aux interventions

Mission #621, contrat #610. Source exclusive des cartes : L11.zip de la Bibliothèque ChatGPT, identifiant file_00000000413882438ad72b7ebf9ac74c, base V30 figée 50ef50f3c78e1f2376bac39f82b18e5b212e2f62c67348ce9075acd86a8207bf. Aucun catalogue main substitué.

## Couverture
| Statut | Nombre |
|---|---:|
| Revu | 188 |
| Valide | 166 |
| Corriger | 7 |
| Réserve | 15 |
| Non revu | 0 |

Les mains, points H et distributions ont fait l'objet d'un contrôle structurel sur les 188 cartes : aucune anomalie détectée. Les observations individualisées examinent les réponses, les trois distracteurs, le contexte, la justification et l'intérêt pédagogique. Relecture des cinq fragments depuis GitHub : 188 IDs uniques, dans l'ordre exact de cartes.json ; 564 distracteurs conformes aux choix de la base ; champs d'observation renseignés ; statut et présence des patchs cohérents. Le contrôle automatique ne remplace pas l'avis de bridge. Aucun changement de main, réponse, choix ou métadonnée proposé. Les corrections V29/V30 repérées sont préservées, notamment SEF-Q685-C-027.

## Sept corrections proposées
- SEF-L13-020 et SEF-L31-002 : neutraliser les contextes qui donnent la majeure disponible et la règle de redemande SEF 2024.
- V2-M3-002 : préciser que le seuil du bicolore cher peut être atténué après un 2 sur 1, sans changer l'enchère correcte.
- SEF-L29-003 : supprimer l'indication de la seconde couleur à annoncer, préserver la précision indispensable du 2♣ naturel.
- SEF-L20-004 : rendre visible le caractère faible et naturel du 2♥ adverse, absent de l'affichage effectif.
- SEF-L26-003 et SEF-L30-002 : neutraliser les énoncés qui annoncent longueur, direction et/ou caractère non forcing de la réponse.

## Quinze réserves à arbitrer
- SEF-V410-008, SEF-V412-003 : vérifier la zone de redemande à 2SA après ouverture majeure, distinction H/HL et traitement SEF 2024. Le manuel FFB plus ancien consulté ne suffit pas à garantir la formulation actuelle.
- SEF-L29-002 : le 3SA naturel après contre est bien documenté ; sur cette main 5431, 2♥ non proposé est défendable. Ne pas confondre test de signification et meilleure enchère.
- SEF-L36-001, SEF-L36-002 : préciser la priorité de réponse au Spoutnik avec deux majeures et les limites exactes du cue-bid à 4♣ sur tricolore court à Trèfle.
- SEF-Q685-C-068, -070, -094, -072 ; SEF-V471-001, -002 : vérifier la concurrence du contre de soutien avec les redemandes Passe, 1SA, répétition d'une longue.
- V2-M3-015, V2-M3-016, SEF-V472-005, SEF-V472-006 : confirmer l'accord propre à QPJB sur contre/surcontre de soutien (exactement trois atouts, seuil de bonne ouverture, priorité sur une enchère naturelle). La réponse est cohérente conditionnellement à l'accord, mais les réserves ne valent pas visa.

## Points pédagogiques
Préserver les paires de contraste V2-M3-013/014 (même main, redemande forcée/libre), V2-M3-017/018 (arrêt adverse et priorité du fit), V2-M4-037/038 (quatre/cinq Piques, Stayman/Texas). Plusieurs séries de bicolores chers/économiques et réponses à 1SA d'intervention sont proches : espacer les révisions plutôt que supprimer sans vérifier les positions du parcours. Les occurrences d'une même carte ne sont pas de nouveaux IDs. Signalement de métadonnée : SEF-V416-003 illustre le saut de force de manche, et non le simple bicolore cher ; aucune modification de métadonnées.

## Sources et limites
Les références effectivement utilisées sont indiquées par carte. Notamment : O. Chailley, Le SEF 2024 (1) et suite et fin, dictionnaire et articles de redemandes ; supports FFB (dont un manuel antérieur à 2024) ; fiches iBridge ; Bridge Saint-Cloud ; discussions spécialisées citées en tant que sources secondaires. Le texte intégral officiel SEF 2024 n'a pas été consulté ; la vérification des conventions litigieuses reste un arbitrage, non un visa. Respect du contrat 1M–1SA non forcing. Aucun test de moteur ou simulation globale : responsabilité du coordinateur. Aucune fusion, aucune publication.

## Recomposition
Lire manifeste.json ; concaténer les tableaux results des cinq fichiers livraison-01.json à livraison-05.json en conservant lot et base_sha256. Exemple depuis ce dossier :
```python
import json
from pathlib import Path
m = json.loads(Path("manifeste.json").read_text())
parts = [json.loads(Path(f["file"]).read_text()) for f in m["fragments"]]
assert all(p["lot"] == m["lot"] and p["base_sha256"] == m["base_sha256"] for p in parts)
assert all(len(p["results"]) == f["count"] for p,f in zip(parts,m["fragments"]))
results = [r for p in parts for r in p["results"]]
assert len(results) == len({r["id"] for r in results}) == 188
Path("livraison.json").write_text(json.dumps({"lot":m["lot"],"base_sha256":m["base_sha256"],"results":results},ensure_ascii=False,indent=2)+"\n")
```
Avant intégration, confronter chaque avant à la base figée, puis contrôler le rendu effectif des changements displayContext : vide = aucun contexte affiché ; non vide = afficher le texte proposé. Ne pas réinjecter un énoncé supprimé à partir du contexte interne. Réserves à arbitrer par le coordinateur avant publication éventuelle.

Mission de relecture et livraison exhaustive : 188/188, aucune carte non revue. Les quinze réserves restent ouvertes.
