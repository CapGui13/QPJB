# REPRISE — M7 #584 — intégration finale
Contrat #577. Base figée 792e0e31c26b291649e5e45f065bb828a9abd191. Branche editorial/20261128-integration.
## Intégration
- M1 incorporée par avance rapide de la seule branche d'intégration jusqu'au SHA ba5d93bd545f3abe2cd0a2fa6eb0544383db2beb. Aucune fusion vers main.
- Cinq patches originaux et leurs REPRISE.md conservés dans audits/refonte-editoriale. Normalisation à la lecture des trois schémas (oldExplain/newExplain, enveloppe byId, old/new).
- Catalogue intégré : commit 7ca0e3161156e02c1357909cc6296c90bcee68c9 ; priorité absolue aux sept textes historiques V5, les trois variantes restent isolées dans le module de M1. 2999 changements d'explication, SEF-Q685-D-146 inchangée. Aucun autre champ ni métadonnée modifié.
- Seconde lecture ciblée : 93 QCM signalés par comparaison textuelle des plages H/HL/HLD et 10 par disparition de la locution non forcing (signal indicatif, pas preuve d'erreur). 17 ajustements documentés dans harmonisation-m7.json, dont seuils du soutien, deux faibles, distinction des cue-bids, et conservation explicite de l'hypothèse 1SA non forcing du catalogue. Pas de changement de système ni de réponse. Les dix textes V5 ne sont pas modifiés.
- Catalogue final : blob 357d3a71893d4dda66ea49675fe67c0915106165, 647374 -> 365797 caractères.
## Contrôles réellement effectués
- Lecture et reconstruction indépendante depuis les blobs GitHub : 3000/3000 IDs, 600 par lot, plages exactes, 0 chevauchement, 0 manque, 0 ancienne explication discordante, 0 nouvelle vide.
- Relecture du catalogue final commité et des cinq patches conservés : correspondance stricte des 3000 explications après priorité V5 et 17 retouches ; tous les autres champs identiques.
- Exécution du module éditorial réel en JavaScript : 3003 objets effectifs, 10 explications V5 exactes, 10 réponses et IDs attendus ; classification et affichage des 3000 contextes strictement égaux au manifeste (1293 masqués, 1183 abrégés, 524 intégraux). Données de contexte non modifiées.
- Test reproductible tests/editorial-m7-integration.cjs ajouté. Workflow M1 élargi à M7 (Node, diagnostic historique, Chromium, WebKit, site construit et hors ligne).
- M1 au SHA ba5d93b : workflow éditorial complet, intégrité, inventaire et Training smoke réussis ; laboratoire durable général en échec. M1 a établi précédemment que le diagnostic historique est déjà présent sur la base immédiate (drapeaux concepts/theme-coverage à S20) ; ne pas supprimer ni traiter comme vert. Les résultats M1 ne remplacent pas la recette du SHA M7.
## Recette M7 et correction de compatibilité
- SHA c9b2004 : intégrité du catalogue, inventaire public, smoke training, recette Node V5/contextes/intégration, Chromium et WebKit (y compris site construit et hors ligne) réussis. Workflow éditorial : https://github.com/CapGui13/QPJB/actions/runs/46162568525.
- Deux échecs identifiés : garde historique AUDIT3000 (Changed unlisted exercise), et couverture des retours pédagogiques durables (empreintes signées incluant explain).
- SHA 761566b : vue diagnostique de la seule révision M7 approuvée, 2999 entrées ; empreinte versionnée et contrôlée avant accès à l'ancienne preuve. Le texte canonique affiché reste nouveau, sans modification de main, réponse, choix, contexte ni moteur de sélection. Les variantes V5 inédites ne sont pas assimilées à des QCM historiques. Garde historique : validation de la reconstruction M7, vérification du blob exact, puis comparaison des preuves originales ; aucun contournement global.
- Comparaison V8 réellement exécutée sur les blobs GitHub : 9000 mauvaises réponses proposées, 2065 retours durables ciblés avant et après, zéro différence des diagnostics et remédiations hors nouveau texte canonique. Test permanent tests/editorial-m7-diagnostics.cjs. Tests de rejet des modifications non autorisées (main, réponse, choix, contexte, explication) ajoutés à la recette.
- PR globale brouillon #591 : https://github.com/CapGui13/QPJB/pull/591.
## Restant / garde-fous
- Constater la recette du dernier SHA après correction des diagnostics ; ne pas assimiler les résultats navigateur du SHA précédent à ceux du nouveau SHA.
- Les cinq lots attestent une lecture éditoriale individuelle ; M7 a contrôlé la couverture et procédé à une revue ciblée, mais n'atteste pas une contre-expertise SEF indépendante exhaustive des 3000 corrigés. Les hypothèses SEF explicites du catalogue, notamment 1M-1SA non forcing, sont conservées.
- PR globale brouillon jusqu'à validation des contrôles et clôture de la revue. Ne pas fusionner les PR individuelles, ne pas déployer.


## Reprise après saturation de la conversation — contrôle complémentaire
- SHA e43547059c6865fa5817cdad4f89753b09d8de4e : vérification des résultats terminés sur GitHub Actions : les quatre jobs éditoriaux (recette Node, diagnostic-base, Chromium, WebKit) sont verts (https://github.com/CapGui13/QPJB/actions/runs/46163086838). Le laboratoire durable général : quick et les deux jobs navigateurs verts ; historical-reference en échec (exit 2), sensitivity/longitudinal/semantic ignorés à cause de cette dépendance (https://github.com/CapGui13/QPJB/actions/runs/46163086813). Ne pas assimiler ces tests non exécutés à une réussite.
- Comparaison textuelle des 3000 patches (17 harmonisations déjà incluses), avec six familles de signaux : forcing de manche, forcing un tour, conventions locales, vulnérabilité, position, arrêt. Les signaux se recouvrent, sont imparfaits et ne constituent pas une contre-expertise SEF indépendante.
- Huit compléments éditoriaux appliqués dans le manifeste harmonisation-m7.json (25 retouches au total) : SEF-L22-005, SEF-Q685-A-107, SEF-Q400-D-067, SEF-Q685-D-048, V2-M3-020, V2-M5-001, SEF-L01-E-04, SEF-Q400-C-002. Restauration de nuances présentes dans les explications sources ; aucune nouvelle convention ou réponse. Nouveau blob catalogue afee8d791d77824a36f9552b53a3ba471a122bf4.
- Contrôles effectués en JavaScript sur les blobs : 3000 objets avant et après, exactement huit explications changées, tous les autres champs inchangés, signature précédente vérifiée puis recalculée pour chaque ID concerné ; les preuves historiques restent identiques. Garde du blob catalogue actualisée, sans élargir son périmètre. La CI du nouveau SHA doit être constatée séparément.
- Limites : contre-expertise SEF indépendante exhaustive encore non réalisée ; laboratoire longitudinal historique non résolu. PR brouillon, aucune fusion, aucun déploiement.
MISSION DÉFINITIVEMENT TERMINÉE : NON.
