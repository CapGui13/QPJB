# QPJB — cohérence du cache lors d'une publication

## Reproduction du défaut (22 décembre 2026)

Deux archives GitHub Pages réellement publiées, téléchargées via leurs artefacts :

- A : `c20dd4431dea4b7c01348cf9ee2c5216fcd10614`, run 51082206868, SHA-256 du ZIP `92e5e27f46884e914af1187dd337780eb327802f8db593d0b2e1c87ec5ea4fe5`.
- B : `8e1e4696acf35e001921484f6bf9ca46657fee43`, run 51102598327, SHA-256 du ZIP `28e9a66508532e3cef725f795faaffc83ee5e26f67357fa82e3ac2302bf1c584`.

Servies alternativement à la même adresse locale, sans mock du service worker, des données ou de la progression (profil de test isolé). Le serveur utilise un cache HTTP de 600 s, comme les en-têtes Pages observés. La première vérification conservait aussi les véritables délais du contrôle de version. Les séances V55 actives n'étaient pas interrompues, mais après passage à B le cache Chromium contenait toujours les octets A pour `training-app.js` et `training-data-bootstrap.js` ; la projection des enchères B manquait et le worker indiquait pourtant « prêt ». WebKit ne terminait pas correctement la préparation après publication.

## Correctif et limites

- Empreinte déterministe de l'ensemble des ressources d'exécution réellement construites, distincte du SHA de publication. Les modifications de catalogue/révision seules ne rendent pas obsolète le cache d'exécution.
- Nouveau cache isolé par empreinte. Les ressources déjà téléchargées ne sont réutilisées que si leur SHA-256 correspond ; les fichiers modifiés sont récupérés sans réutiliser le cache HTTP. Pas de purge du cache média ni de téléchargement bloquant des modules pédagogiques optionnels à l'installation.
- Le contrôle de version attend que le worker correspondant contrôle la page ; une installation échouée ne valide pas la nouvelle révision. Une réponse de l'ancien worker ne peut pas déclarer prêt le nouveau cache.
- Les fichiers stockés sont vérifiés avant une disponibilité hors connexion. Un fichier corrompu n'est pas exécuté et peut être renouvelé. La politique de préchargement normal/économie de données demeure inchangée.
- Aucune mise à jour des données d'exercices, des moteurs pédagogiques ni des clés de progression. Le manifeste structurel approuve uniquement les quatre différences publiques et l'expression de métadonnée de session ; le V55 compilé reste byte-identique.

## Recettes réelles

`tests/runtime-cache-stamp.py` : déterminisme de l'empreinte, stabilité des mises à jour de métadonnées, changement de ressources.

`tests/runtime-cache-corruption.cjs` : cache altéré, refus de disponibilité et d'exécution, puis réparation.

`tests/runtime-cache-release-cycle.cjs <archive-A> <archive-B> [--legacy-forward] [--fast]` : sert les deux archives à la même URL, vérifie les fichiers exacts du cache, la progression fictive, la mise à jour différée et le retour arrière, sans modifier la production. `--fast` accélère seulement l'horloge du contrôle de version (les archives, navigateurs, caches et requêtes demeurent réels). `--legacy-forward` est utilisé lorsque l'archive A ne contient pas encore le nouveau contrat : le retour arrière vers un ancien worker connu défaillant n'est pas présenté comme sûr.

La première migration est vérifiée depuis la version Pages réellement publiée. Le retour arrière est vérifié entre deux archives corrigées contenant des versions distinctes de la présentation. Chromium et WebKit sont testés ; les appareils physiques restent à valider. La recette du domaine construit également la base attestée et le candidat quand la chaîne de cache change (pas pour chaque correction de texte). Pour les futures recettes, le même script fonctionne avec deux archives effectives.
