# QPJB V31 — L14 Sans-Atout : bilan de contre-expertise

Mission #624, contrat #610. Source : L14.zip de la Bibliothèque ChatGPT, identifiant exact file_000000007fb481f4a7b304a98129035e, SHA-256 dfb732232d6dc446fb0a29565baa0fc3fc5668a36291b84a87f86f92a4f0a093. Base V30 déclarée : 50ef50f3c78e1f2376bac39f82b18e5b212e2f62c67348ce9075acd86a8207bf. Aucune substitution par main.

## Couverture

| Statut | Nombre |
|---|---:|
| Valide | 176 |
| Corriger | 2 |
| Réserve | 10 |
| Non revu | 0 |
| Total relu | 188 |

Les mains, enchères et choix ont été examinés par ID, par familles de séquences, avec recalcul 13 cartes, H, HL avant fit, distribution, contrôle des trois distracteurs et observations. Les HLD ne peuvent être chiffrés sans une distribution partenaire entièrement connue : les cas de fit ont été appréciés sur les atouts promis et détenus. Tous les H et distributions correspondent au lot. Les trois fragments relus depuis GitHub couvrent exactement les 188 IDs uniques ; réponses d'origine, distracteurs, H, HL et distributions concordent avec cartes.json via le contrôle d'empreinte FNV-1a 6de97758. Aucun champ d'observation requis vide ; aucun patch sur une réserve. Les cartes.md et livraison.json d'origine ont les mêmes IDs dans le même ordre. Le manifeste décrit la recomposition.

## Patches proposés

- SEF-L06-027 : masquer le contexte visible superflu (position, Walsh hors sujet, précision sur les cartes inconnues) ; la séquence 1SA–Passe reste affichée. La réponse Passe et la justification ne changent pas.
- SEF-V412-016 : réduire le contexte visible à la variante Stayman classique sans intervention ; ne pas annoncer à l'élève les H et les majeures déjà visibles dans sa main. La réponse Passe ne change pas.

Champs patchés : displayContext uniquement. Lors de l'intégration, vérifier que le moteur conserve effectivement ces valeurs affichées et ne réinjecte pas le contexte interne ; aucun changement moteur ici. Les deux patches sont des corrections éditoriales d'information visible, pas des corrections de système.

## Réserves à arbitrer (sans patch)

- V2-M2-042 : 4♣ prudent après Gambling, mais 3SA en pari de table (dix levées potentielles, aucun arrêt cœur) ou exploration de la manche mineure méritent discussion.
- SEF-Q685-D-175 et SEF-Q685-D-170 : huit cartes dans la mineure Gambling ; la formulation historique V29 du traitement QPJB admet au moins sept, tandis qu'une référence iBridge consultée indique exactement sept. Confirmer l'accord de système, sans invalider d'office la réponse.
- SEF-C-001, SEF-032-1, SEF-Q400-B-008, SEF-Q685-B-087, SEF-Q400-B-019 : mains limites à 8 H, possibilité de dévaluation vers Passe. Le seuil scolaire de 8 HL reste défendable ; la correction antérieure B-012 montre pourquoi préserver le jugement et examiner ces cinq cas.
- SEF-Q400-B-046 et SEF-Q400-B-095 : 14 H + 2 L, longue mineure solide et singleton. Le Texas est cohérent ; cependant le traitement ultérieur des courtes de manche ne doit pas être pris pour une interdiction d'explorer un chelem. L'objectif de manche seule n'est pas affiché. Arbitrer la portée de l'explication.

## Familles et prérequis

Les 41 seuils 1SA, 24 seuils 2SA, 22 Texas majeurs et 19 rectifications de Texas mineurs comportent de nombreuses variantes de même problématique. Espacer les quasi-doublons plutôt que supprimer des IDs ; conserver les contrastes Passe/invitation/manche, 2/3 cartes après Texas, complément trèfle vs force globale, rectification carreau quel que soit le soutien, ainsi que les quatre réponses au Stayman. Les paires V2-M2-035/036 (même main, enchères différentes) et V2-M2-007/008 (différence d'une carte pour 3♥ vs 3SA) sont des contrastes intentionnels. Corrections V29 des cartes D-032, D-034, B-012 et C-004 préservées. Aucun changement de métadonnée ; certains prérequis de répétition interne et paliers de séance sont à conserver sous contrôle du coordinateur et de ses simulations. Aucune séquence 1M–1SA dans ce lot ; la règle non forcing n'a donc pas été modifiée.

## Références réellement consultées et limites

- iBridge, « Réponse au barrage de 3 SA gambling » : https://dev.ibridge-club.fr/public/fichedetails/186 (4♣ passe-ou-corrige, 4♦ interrogative de courte, 4SA précision de mineure).
- « Jouez au bridge SEF », reproduction en ligne d'une édition ancienne, ouvertures de barrage et réponses à 1SA/2SA : https://fr.scribd.com/document/1074523267/Jouez-Au-Bridge-Sef (barèmes, Stayman, Texas, 5-5 majeur limité à la manche). Cette référence ne constitue pas un visa de l'édition 2024.
- Module pédagogique « La convention Stayman » : https://stph.scenari-community.org/bridge/002-X/co/013-004.html (seuil et jugement de main, Stayman sur 2SA).
- iBridge, « Le chassé croisé » : https://www.ibridge.fr/public/fichedetails/793.
- Bridge Club du Haut Poitou, « SEF 2024 » : https://scjc-bridge.fr/sef-2024 (courtes après Texas mineur, traitement de manche).
- Bridge Club du Haut Poitou, « Les nouveautés du SEF 2024 et 2018 » : https://scjc-bridge.fr/les-nouveautes-du-sef-2018 (modulation du Texas trèfle).
- Contrat QPJB et traitements indiqués dans le lot : 1SA 15–17 H, 2SA 20–21 H, Stayman classique, rectification Texas carreau sans modulation.

Le texte intégral de l'édition officielle SEF 2024 n'a pas été consulté ; les références pédagogiques accessibles et le contrat sont distingués. Les observations relatives aux familles portent sur ce lot, et ne constituent pas une simulation du parcours global. Les réserves demeurent sans visa. Les contrôles de couverture sont indépendants du jugement pédagogique ; les simulations V31 et l'application des patches relèvent du coordinateur.

## Livraison

Trois fragments JSON numérotés et manifeste ; recomposer selon manifeste.json en concaténant results. Aucune modification du catalogue ni du moteur. Aucune fusion, aucune publication. PR brouillon vers audit/v31-coordination uniquement.

MISSION DÉFINITIVEMENT TERMINÉE : OUI (188 ID relus, réserves explicites ; ne signifie pas validation sans réserve ni intégration).
