# QPJB — dossier de validation avant intégration

## Références
- Main vérifiée : 70444e8591b3e3f4bf450e38bd3f0afd63b63293.
- Candidat testé : 774d1003cd670a658d2d632a5d25239667fb5117.
- PR empilées : #736, #737, #738, #739, #740.
- Recette structurelle et pédagogique : https://github.com/CapGui13/QPJB/actions/runs/50933030211
- Recettes navigateur : https://github.com/CapGui13/QPJB/actions/runs/50933030210 et https://github.com/CapGui13/QPJB/actions/runs/50933022439

## Résultats
Structure et performances réussies. 22 comparaisons historiques équivalentes après exclusion des mesures non déterministes ; les alertes historiques ne sont pas résolues. Chromium et WebKit réussis deux fois. Les recettes couvrent navigation, clavier, import/export, migration historique, hors ligne et mise à jour. Le benchmark local précédent mesurait environ 54 % de réduction du délai d'entrée (quatre essais simples, non représentatifs de téléphones physiques).

## Limites et portes de validation
- Examiner visuellement les captures et effectuer les essais iPhone/Android physiques, notamment progression existante, retour, clavier, mise à jour et hors ligne.
- Vérifier les mesures de trafic cumulé si nécessaire ; le benchmark précédent ne mesurait que le dernier document.
- Les 76 branches candidates et les dépendances des audits nécessitent une décision séparée ; aucune suppression autorisée.
- Deux PR intermédiaires portent encore un état unstable. Ne pas ignorer les checks en échec.
- Les cinq PR sont fusionnables au moment de la rédaction, mais vérifier à nouveau les SHA et checks avant intégration.

## Intégration proposée (non autorisée à ce stade)
Préférer une PR d'intégration unique de la branche finale vers main, après accord, plutôt que publier les lots intermédiaires successivement. Préserver les commits historiques référencés par les recettes. Vérifier les checks de cette PR, notamment Training smoke et les comparaisons historiques. Toute fusion vers main peut déclencher la publication : obtenir une autorisation explicite. Après fusion autorisée, contrôler Training smoke, Verified Pages puis catalogue, et vérifier le site publié. En cas de régression, préparer un revert contrôlé ; ne pas réinitialiser les progressions ni réécrire l'historique.

Aucune fusion, publication, suppression de branche ou fermeture de PR effectuée par ce dossier.
