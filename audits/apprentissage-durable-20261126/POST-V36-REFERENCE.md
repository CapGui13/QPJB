# Post-V36 : deux références distinctes (#679 / #604)

## Observé au commit d5cf95a25819ad2fd51386183c441cc8c94daa49

Le contrôle d'intégrité M7 reconstruit depuis le blob approuvé a réussi, de même que les gardes AUDIT3000 et la reprise inter-version. Le rapport `quick-pair.json` du [run 46444548673](https://github.com/CapGui13/QPJB/actions/runs/46444548673) a été produit intégralement, sans violation structurelle. Son code de sortie 2 correspond à deux alertes comparatives à S20 (profil intermédiaire, graine 47) :

| Mesure | Référence ancienne | Candidat |
|---|---:|---:|
| Concepts abordés | 42 | 36 |
| Thèmes abordés | 14 | 12 |
| Familles | 163 | 160 |
| Rétention synthétique J30 | 0,1797 | 0,1789 |
| Violations | 0 | 0 |

Ces alertes sont documentées dans [#604](https://github.com/CapGui13/QPJB/issues/604), en partie par le séquencement volontaire du Programme 65. Elles ne constituent ni une preuve de régression nouvelle depuis V36, ni une preuve que le parcours actuel est optimal. Les écarts ne sont pas déclarés résolus.

## Décision de recette

- Conserver le comparatif historique d3f606f, toutes ses assertions, tous ses seuils, son code de sortie et son artefact. Aucun échec transformé en succès.
- Exécuter les comparatifs longitudinal (18 profils/graines), sensitivity et semantic indépendamment du résultat historique, dès que les tests rapides passent. Les alertes continuent de faire échouer chaque comparaison concernée.
- Ajouter un comparatif indépendant contre la V36 publiée, commit immuable `d7eb4ddfe3dfeef84d263fb04567bbc26321654e`, mêmes gardes, même simulateur, horizon S153. Il contrôle les nouvelles régressions sur le catalogue brut et le moteur de simulation ; il ne remplace pas la recette navigateur du catalogue effectif (3 008 QCM).
- Ne pas avancer artificiellement les notions, modifier les QCM ou les acquis, relâcher les seuils ou modifier le moteur pour obtenir du vert. Le suivi pédagogique longitudinal demeure dans #604.

Les résultats du nouveau comparatif et des simulations longues restent à confirmer en CI.
