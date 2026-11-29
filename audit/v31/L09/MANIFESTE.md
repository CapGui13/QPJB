# Manifeste V31 L09 — livraison fragmentée

- Issue : #619 ; contrat #610.
- Source : /L09.zip, Bibliothèque ChatGPT, file_00000000900081f495a50cfcf78351b7, 44 770 octets.
- SHA-256 du ZIP effectivement récupéré : `2387fc75321dafd4e76621a83b227e9f1e811260b78b4b3036bf85e453aec974`.
- SHA-256 de la base V30 globale, déclaré par le lot et le contrat : `50ef50f3c78e1f2376bac39f82b18e5b212e2f62c67348ce9075acd86a8207bf`.
- Branche : audit/v31-l09 ; cible : audit/v31-coordination.
- Couverture : 188 IDs distincts, dans l'ordre exact de cartes.json.

| Fragment | Positions dans le lot (1-indexées) | Revu | Valide | Corriger | Réserve | Blob Git |
|---|---:|---:|---:|---:|---:|---|
| livraison-01.json | 1–42 | 42 | 30 | 0 | 12 | 0649247c44edb8afa22274bd4b2484610b308533 |
| livraison-02.json | 43–78 | 36 | 27 | 7 | 2 | 2ce5d878848a55764497596a19ccdcd0217c7a5e |
| livraison-03.json | 79–127 | 49 | 38 | 9 | 2 | 82180fc696d83b5318c0c458d0ab473e586f2d8c |
| livraison-04.json | 128–188 | 61 | 58 | 3 | 0 | 0f54e7ee3b7f2076540111b225f7de103e4079c4 |
| Total | 1–188 | 188 | 153 | 19 | 16 | — |

Non revu : 0.

## Recomposition

Depuis ce dossier, exécuter :

```sh
jq -s '{lot: .[0].lot, base_sha256: .[0].base_sha256, results: (map(.results) | add)}' livraison-01.json livraison-02.json livraison-03.json livraison-04.json > livraison.json
```

Le JSON recomposé reprend exactement le schéma fourni. Ne pas traiter les fragments ET le fichier recomposé comme deux livraisons. Ne pas modifier le catalogue global dans cette branche.

## Contrôles effectués

- 188 cartes, 188 IDs uniques ; 13 cartes par main, H et distribution recalculés conformes ; quatre propositions distinctes et réponse présente ; aucun rang d'enchère illégal dans les séquences/propositions.
- Comparaison ligne à ligne par empreinte FNV-1a des tuples ID, distribution, H, réponse, trois distracteurs triés entre cartes.json local et fichiers GitHub relus : aucune divergence.
- Schéma des résultats, champs renseignés, 3 distracteurs individualisés, statuts, base et unicité vérifiés sur les quatre JSON relus depuis GitHub.
- 19 patches displayContext seulement : valeurs avant comparées à la base exacte du lot, toutes conformes ; pas de patch pour les lignes valides ou réservées.
- La correction de contexte doit être effectivement visible après intégration ; pas de modification du moteur dans cette mission. Les simulations finales relèvent du coordinateur.
