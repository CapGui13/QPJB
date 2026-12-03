# Arbitrage final du périmètre V39/V40

Source run 47111758476 (13/13, 56 comparaisons historiques et six trajets guidés). Sept cas ciblés, un signal chacun en V51 brute. Le masque 4 (sans modification du calendrier Stayman) retire six signaux sur sept. Le masque 5 (en plus sans choix V39) et le masque 7 ne déclenchent plus aucune alerte et rendent tous les deltas de métriques égaux à zéro. Le booléen de comparaison brute des objets reste faux : ne pas confondre métriques identiques et identité exacte des événements. Désactivation V40 seule : pas d'effet sur ces sept cas.

Arbitrage : les contrastes V39 et V40 sont actifs lorsque la cohérence du parcours est demandée (ou activation explicite de la règle), mais pas par défaut dans les appels historiques. Les sept exceptions de calendrier Stayman appartiennent aux seules cartes préparées par la couche guidée : copie des sept objets et marqueur Symbol non énumérable, non persisté, sans mutation de carte brute ni de la métadonnée partagée. Les dates, seuils et prérequis effectifs guidés restent ceux de V51. L'interface et les sauvegardes ne sont pas modifiées. Cache actualisé v125.

Recette supplémentaire : sept rejouements historiques comparés directement à main épinglé, identité stricte des événements et tous deltas nuls ; contrôle de l'absence de mutation du catalogue brut. Les huit trajectoires guidées sont comparées à la V51 déjà validée (ordre, composition, réponses, comparaisons et reprises). Ne pas affirmer que le changement est validé avant les résultats. Les alertes historiques déjà présentes sur main ne sont pas supprimées ni maquillées.

## Réserve réelle du parcours guidé (toutes options HTML, run 47111758476)

| Profil | Transfert main/V51 | Retards objectifs | Récupérations exactes |
|---|---:|---:|---:|
| neutre | 398/392 | 4/4 | 0/0 |
| accéléré | 473/459 | 2/2 | 0/0 |
| prudent | 412/405 | 13/12 | 0/0 |
| fragile | 233/233 | 18/8 | 40/32 |
| alterné | 438/441 | 13/4 | 16/16 |
| erreurs de révision | 475/468 | 9/2 | 0/0 |

Tous les concepts présentés sur main restent présentés. Chez fragile, quatre concepts avec preuve autonome sur main n'ont pas de preuve autonome V51, quatre autres en gagnent ; 193→192 erreurs exactes non résolues. Les gains sur l'espacement et le calendrier sont confirmés mais le transfert n'est pas uniformément meilleur. Le suivi des révisions demeure une réserve, non corrigée par le pilote V52. Ces simulations ont des politiques de réponse synthétiques et ne représentent pas des élèves réels.

Ne pas relancer une optimisation ouverte pour ces écarts. Conserver les portes historiques et leur résultat sans assouplissement. Après validation du périmètre et essai réel du professeur, arbitrer explicitement les réserves avant publication. Aucune fusion automatique.
