# V31 L15 — Bilan de contre-expertise
Mission [#625](https://github.com/CapGui13/QPJB/issues/625) ; contrat [#610](https://github.com/CapGui13/QPJB/issues/610). Lot Sans-Atout / secondes enchères.

## Couverture
Source exacte : L15.zip, Bibliothèque ChatGPT, file_000000001f248210b81575ce7b5dc038. SHA-256 ZIP : 0cf5dafc66d930c1eb6246db5306220290f9ee1d6c7bc12271ae1f1ba04f87ba. SHA-256 cartes.json : 5bb61fb25f00c4b19bc7d195383828adf4e002854a2f02f64268b9326e19bfb5. Base V30 figée : 50ef50f3c78e1f2376bac39f82b18e5b212e2f62c67348ce9075acd86a8207bf. Aucun recours au catalogue main.

| Fragment | Relues | Valides | À corriger | Réserves | Non revues |
|---|---:|---:|---:|---:|---:|
| livraison-01.json | 69 | 58 | 0 | 11 | 0 |
| livraison-02.json | 23 | 20 | 0 | 3 | 0 |
| livraison-03.json | 39 | 39 | 0 | 0 | 0 |
| livraison-04.json | 57 | 53 | 1 | 3 | 0 |
| Total | 188 | 170 | 1 | 17 | 0 |

Contrôles structurels sur la source : 13 cartes par main, H et distribution conformes, pas de rang dupliqué dans une couleur. Sur les quatre fichiers relus depuis GitHub : 188 IDs uniques ; concordance ordre et liste des distracteurs avec la source (empreintes FNV-1a 32 bits sur chaînes de contrôle Unicode : 2c9ac2b3 et 4e2ccddf) ; 564 distracteurs ; tous les champs d'observation renseignés ; un seul patch, sur une carte au statut corriger. Une réserve ne constitue pas un visa. Les contrôles ne prouvent pas à eux seuls la justesse bridge.

## Correction certaine
- SEF-V418-008 : 1♥–1♠–2♥, réponse 3♥ inchangée. Le doubleton de Cœur est le doubleton d'atout : aucun point D pour lui. 11 H, non 12 HLD. Patch limité à explain, texte avant identique à la base. Aucun changement de main, réponse ou propositions.
- Référence : [Bridge Club Charbonnières, évaluation à l'atout](https://bridgeclubcharbonnieres.fr/Bridge_initiation_decouverte_atout.php).

## Réserves à arbitrer
- 11 cartes de rectification du Texas Trèfle sur 2SA : SEF-L41-004, SEF-Q26-M2-012, SEF-Q26-M2-013, V2-M2-015, V2-M2-016, SEF-PN26-M1-029, SEF-Q400-B-052, SEF-Q400-B-099, SEF-Q685-B-162, SEF-Q685-B-124, SEF-Q685-B-125. Le principe de rectification fittée est documenté ; préciser la qualité/longueur du complément exigé dans le traitement QPJB (Roi troisième, quatrième, doubleton, etc.) et distinguer l'acceptation d'un Texas majeur du traitement mineur.
- SEF-L23-002 et SEF-Q26-M3-007 : Splinter dans un développement de seconde enchère, vérifier le code des sauts et leur zone. Ne pas modifier sans accord.
- SEF-V417-007 et SEF-V413-002 : arbitrer le seuil d'invitation à 3m sur bicolore économique avec 8 H. Le Passe est plausible mais 3m peut être défendable ; comparer V417-009, V2-M3-030, V416-004 en tenant compte du neuvième atout, des honneurs utiles et du jugement de table.
- SEF-V410-013 (S23-Q09) : 2SA avec V76 de Carreau, quatrième couleur 2♦ forcing concurrente absente ; vérifier exigence d'arrêt et ne pas altérer une séance sans arbitrage.
- SEF-V411-009 : après 1♦–1♠–2♠, essai 2SA possible ; 3♠ direct peut être propositionnel selon traitement. Ne pas transposer mécaniquement le 3M barrage de l'ouvreur après 1M–2M.

## Système, pédagogie et limites
1M–1SA non forcing conservé. Pas de modification des principes contractuels. Les variations de force et de longueur (notamment cinq/six cartes après refus de fit sur Texas, quatre/cinq cartes sur redemande à SA) sont pédagogiquement utiles ; les variantes très proches doivent être espacées, non supprimées sur la seule similarité. La rectification fittée sur 2SA est distinguée de celle sur 1SA. Pour les soutiens mineurs, le décompte HLD brut n'est pas une obligation de monter de palier ; les méthodes d'évaluation ne sont pas toutes identiques quant aux points L dans la couleur d'atout. Le coordinateur doit harmoniser la convention de décompte, sans double-compter les courtes d'atout. Les sources web consultées sont précisées par ligne ; certaines étaient des extraits indexés ou des supports pédagogiques, et non le texte intégral du SEF 2024. Les références non consultées pour une séquence précise sont déclarées comme telles. Aucune prétention à une vérification officielle exhaustive du SEF.

## Recomposition
Depuis ce dossier, dans l'ordre numérique :
```sh
jq -s '{lot: .[0].lot, base_sha256: .[0].base_sha256, results: (map(.results) | add)}' livraison-01.json livraison-02.json livraison-03.json livraison-04.json > livraison.json
```
Le manifeste donne les SHA des blobs GitHub, les effectifs par fragment et les IDs en réserve. Le fichier recomposé est conforme à la structure du modèle livré dans le ZIP. Ne pas appliquer les réserves comme patches. Le coordinateur vérifiera les patches et les simulations globales.

Périmètre : uniquement les fichiers d'audit L15 sur audit/v31-l15 ; aucune modification du moteur/catalogue, aucune fusion, aucun déploiement.
