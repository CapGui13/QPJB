# QPJB V31 — bilan de contre-expertise L01

Mission #611 — contrat #610. Source : L01.zip de la Bibliothèque, base effective V30 (3 008 cartes), non le catalogue de main. SHA-256 du ZIP individuel : `de58238317e3ac12635625c0a09ceaedd684facb1eb20ffeff9911cee25f1dd3`. Le SHA-256 du catalogue global est celui déclaré par le contrat, pas un recalcul sur ce seul lot.

## Résultat

| Statut | Nombre |
|---|---:|
| Revu | 188 |
| Valide | 179 |
| Corriger | 5 |
| Réserve (pas de visa) | 4 |
| Non revu | 0 |

Relecture individuelle des mains, décisions, trois distracteurs, justifications, informations visibles et pédagogie. Comparaisons des familles et contrastes dans les observations. Contrôles distincts : 188 mains de 13 cartes, H, distributions et absence de doublons de rang par couleur ; 188 séquences et 752 propositions contrôlées quant au rang des enchères et au contre ; 188 IDs distincts, ordre et ensembles de distracteurs concordants avec le lot (empreinte de contrôle FNV-1a 32 bits 0beb7d32) ; dix valeurs avant concordantes (empreinte 974c5568). 564 distracteurs. Pas de séquence directe 1M–1SA dans ce lot ; aucun changement de l'accord NF.

## Corrections proposées (aucun changement de main ou de réponse)

- SEF-V44-053 : rendre visible l'intention d'essai ciblé à Carreau, sans nommer l'enchère.
- SEF-L21-005 et SEF-L21-006 : supprimer le calcul et le diagnostic de force qui donnent la décision ; conserver la définition du 2SA fitté compétitif et le retour minimum.
- SEF-L21-007 : retirer la mention explicite de 3SA ; laisser l'objectif d'une alternative à Sans-Atout.
- V2-M5-011 : expliciter le traitement QPJB des rencontres au saut simple, conformément au contexte de SEF-L36-003, sans imposer cette variante comme SEF général.

Les cinq patches fournissent context et displayContext avant/après. À l'intégration, mettre à jour le contexte source correspondant, conserver le nouvel affichage effectif malgré le masque générique V30 (exception ciblée de données existante si nécessaire), puis contrôler le rendu navigateur des cinq IDs et vérifier que l'ancien texte ne réapparaît pas. Aucun changement de moteur proposé ici ; si le mécanisme de construction ne permet pas cet affichage avec les données seules, soumettre au coordinateur.

## Réserves à arbitrer

- SEF-Q400-A-089 : intention d'essai ciblé à Trèfle dans le contexte interne/famille mais 2SA général retenu ; arbitrer intention pédagogique et règle de choix entre essai général et ciblé.
- SEF-Q685-A-141 : 3♦ défendable pour explorer un chelem après fit ; préciser le traitement de l'ambition de chelem ou accepter la pluralité des choix de jugement.
- SEF-L22-005 : rencontre au saut simple 4♣ ; accord QPJB non explicitement établi pour cette séquence, ne pas généraliser à partir d'une autre séquence.
- V2-M5-001 : avec 4 atouts et 4333, 2SA fitté est défendable selon la référence consultée ; arbitrer avec le soutien à 3♠.

Métadonnées signalées sans modification : SEF-V420-009 (difficultyReason annonce deux majeures quatrièmes ; main 4♥/3♠), SEF-Q400-C-053 (5♠ mentionnés, main 6♠), SEF-Q400-A-089 (famille/intention). Les répétitions ne sont pas supprimées dans ce lot : la proximité réelle entre séances doit être contrôlée lors de la consolidation globale.

## Références et limites

Références secondaires consultées, détaillées dans les observations de chaque carte : iBridge (enchère d'essai et réponses après intervention), O. Chailley (2SA fitté p. 1 ; dictionnaire des changements de couleur ; SEF 2024), Bridge Club du Haut Poitou (SEF 2024 ; fits après intervention, pp. 1–3), V. Romiguière (nouveautés SEF 2024, §3.4 p.4), Sarzeau Bridge Club (exception après 2 faible). Pour le seuil de 7HL après contre, source antérieure et discussion secondaire, pas de confirmation directe par le manuel 2024 intégral. Les sources ne constituent pas une certification FFB ; les traitements spécifiques QPJB et les choix de jugement sont distingués. Les quatre réserves restent ouvertes. Les simulations globales et tests navigateur post-intégration relèvent du coordinateur et ne sont pas déclarés exécutés.

## Recomposition

Quatre fragments JSON ordonnés et un manifeste (IDs et SHA de blob). Depuis le répertoire L01, générer le fichier complet hors dépôt de travail, par exemple :

```sh
jq -s '{lot: .[0].lot, base_sha256: .[0].base_sha256, results: (map(.results) | add)}' livraison-01.json livraison-02.json livraison-03.json livraison-04.json > /tmp/L01-livraison.json
```

Vérifier 188 résultats et l'égalité des IDs avec cartes.json, puis appliquer uniquement les patches des cinq lignes corriger après vérification stricte des valeurs avant. Ne pas appliquer les réserves. Le manifeste ne remplace pas les observations individualisées.

Aucune modification de moteur, catalogue global ou métadonnées. Aucune fusion, aucune publication.
