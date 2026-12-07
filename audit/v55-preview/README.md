# QPJB V55 — dossier de recette et de publication

Base de production avant intégration : `557d139c53b11d269610486e7ee99304ea6d05f1`.

## Architecture
Le parcours fixe V55 est l'entrée guidée par défaut. Le quiz libre V37 reste inchangé dans son fonctionnement, et l'ancien parcours reste accessible pour consulter ou exporter la progression. La migration est explicite (JSON) et les sauvegardes sont séparées.
Les 14 segments conservent les octets du candidat validé (12 443 538 octets, SHA-256 `2f8d7f1770ee9c48d406479ec85213c33ca1d97e561994ef8bc1c1c5181c605e`). Le chargeur assemble et vérifie le HTML, vérifie le moteur externe identique à l'original et l'exécute sur la même origine. Le service worker précharge les ressources en arrière-plan.
Pour reconstruire l'original de référence : `python audit/v55-preview/rebuild.py /chemin/copie/quizz-parcours-fixe-preview-direct.html`. Ce fichier de référence seul n'est pas la version de production.

## Recette
Recette finale réussie sur les deux variantes : https://github.com/CapGui13/QPJB/actions/runs/47812858182 (commit fonctionnel `828cac24ac481e8bf0971cbb2b1342c0e247212b`).
Contrôles : intégrité, navigation réelle dans l'iframe QPJB, quiz libre, persistance, export/import, migration V37 (position et stricte), conservation des archives, révision ciblée à cinq erreurs, parcours intégral des 78 blocs (780 réponses au moteur), mobile Chromium tactile, préchargement des 14 segments et exercice hors connexion.
Limites : données d'élèves simulées via le vrai quiz V37 ; mobile émulé, pas de test sur iPhone physique ; le parcours intégral est une simulation du moteur, pas une relecture pédagogique supplémentaire. La publication sur Pages doit être confirmée séparément.
Retour arrière : rétablir les fichiers de la base de production via un commit de revert ; ne pas effacer les clés de stockage locales. Les données V55 et V37 restent isolées.
