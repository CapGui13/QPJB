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

## Reprise commune #743, 22 décembre 2026

- Main inchangée : `70444e8591b3e3f4bf450e38bd3f0afd63b63293`. Candidat initial repris : `a8b7a58b5adfc90eb3100746474a408de44c5971`, descendant du merge à deux parents `5a04e0ab7256ebbca4d5174d8c4eee6132306ccd` (V55 + exercices).
- Sur le candidat initial, 8 workflows réussis, 10 ignorés, 2 échoués (cache et recette finale), le workflow consolidé présente un échec structurel et une comparaison historique en cours. Les contrôles ignorés ne sont pas assimilés à des succès.
- Cache : l'ancien test comparait le texte OCR brut aux clarifications de rendu. Le nouvel oracle éditorial indépendant, figé depuis le commit exercices `ffeabad384291d4b51f6fccb4ab5ff6c873c9535`, conserve les comparaisons exactes après normalisation des espaces, vérifie l'absence de solution avant révélation et conserve toutes les assertions de progression et de reprise. Localement, Chromium PC et mobile simulé : 139/139 chacun, export/restauration guidée et rejet d'un import invalide réussis. WebKit reste à rejouer sur CI (binaire local indisponible).
- Quiz : le catalogue brut compte 3000 entrées contre 3008 préparées ; quatre ouvertures admissibles ne sont pas identifiables par l'ancien test. Observation de la carte réellement préparée, vérification indépendante de sa main à l'écran et présence dans le catalogue préparé ; toutes les assertions de notation et persistance sont maintenues. Recette Chromium intégrale sur site construit réussie localement.
- Structure : référence indépendante V55 + seul fichier public modifié du commit exercices épinglé. Les comparaisons exactes de manifestes, expressions de stockage et V55 empaqueté/non empaqueté passent localement ; les protections git diff restent inchangées. Build de 262 fichiers, 39 147 252 octets. Données et code public inchangés durant cette passe.
- CI : annulation des recettes cache PR obsolètes, chemins ciblés couvrant aussi le diagnostic hors ligne et ses dépendances, recette finale déclenchée uniquement pour les sources et tests concernés, vérifications statiques indépendantes du moteur exécutées une seule fois dans la matrice. Le benchmark échoue désormais si Node échoue avant tee. Chaîne de publication inchangée ; rien n'est fusionné ni déployé.

### Source BH-113 (vérification documentaire)

PDF exercice et corrigé du 26 avril 2024 retrouvés dans les originaux, empreintes SHA-256 respectives `3070522dbef205b2c02e69c59f43b36d77d1a9441c3732e4a41ef2be0ff4e3a1` et `89d26a896916f4e11387473e39ad576646c852c501c9a1945223a2221827da70`. Lecture visuelle de la page 2 des deux : le sujet donne Est ♠V103 ♥V1052 ♦A ♣109642 ; le corrigé Est ♠V1063 ♥V82 ♦A ♣109642. L'incohérence est dans les PDF, pas dans la transcription du sujet. Le raisonnement à Trèfle est identique (appel sur l'As, cinq Trèfles et reprise à l'As de Carreau). Garder la main du sujet et la mention de divergence ; ne pas inventer une correction des cartes.

### Inventaire d'archivage (lecture seule)

563 branches, 124 PR ouvertes, 76 candidates historiques (ancêtres de main sans PR ouverte ni préfixe réservé). Parmi elles, 17 ont une référence explicite dans un workflow : les préserver. Les 59 restantes sont à examiner individuellement avant toute décision, non des suppressions autorisées. Voir `qpjb-branch-inventory-20261222.csv` (snapshot des SHA et références) ; 148 fichiers actifs référencent audit/audits, répertoriés dans `qpjb-archive-reference-files-20261222.txt`. Les historiques épinglés par SHA et leurs sources restent indispensables. Aucune branche, archive ni PR supprimée ou fermée.

### Recette manuelle avant accord de publication

Utiliser le site candidat isolé, jamais les sauvegardes réelles non exportées. Sur iPhone Safari et Android Chrome physiques : (1) export d'une progression existante, import dans la version candidate et comparaison ; (2) reprendre séance active, terminer avec correct/incorrect/aidé/passé, contrôler historique et révision ; (3) retour, clavier, paysage, scroll et reprise après fermeture ; (4) précharger, passer en mode avion, répondre puis recharger, vérifier la progression ; (5) restaurer réseau, mise à jour et import/export, vérifier absence d'écrasement. Tester également une progression neuve. Conserver captures, versions OS/navigateur et résultats. Le contrôle automatisé WebKit n'est pas un essai Safari sur téléphone physique.

### Complément de validation locale

- Recette Lot 3 Chromium réussie : séance terminée et successeur actif, rechargement, import invalide et restauration, export historique et protection de la progression active, migration d'un profil neuf, V55 et quiz libre hors ligne.
- Recette cache Chromium : les trois routes historiques/principales s'ouvrent hors ligne ; seule l'exécution WebKit locale est indisponible. Recette interface Lot 4 Chromium : six captures (360, 390 et 1280 px pour chaque route) ; aucune largeur excédentaire, toutes les cibles visibles au moins 40 px. Revue visuelle : les libellés de certains select natifs restent ellipsés sur mobile, à confirmer sur les appareils physiques ; aucune modification d'interface dans cette passe.
- Contrôles CI : 276 assertions de politique, 52 de publication, 19 cas négatifs YAML, garde des 58 tests CLI et des 7 scripts navigateur par moteur ; tous réussis. Catalogue historique intégré (3000 objets) exactement égal à la référence main ; scripts du moteur historique identiques. Les 22 simulations restent nécessaires pour confirmer les sorties.

### Finition de la présentation élève (retours du 22 décembre)

- La provenance documentaire et les empreintes des 139 imports sont conservées dans les données brutes, mais le bloc technique « Sources et références » et les extraits OCR bruts ne sont plus affichés aux élèves. Les explications reformulées et précisions pédagogiques restent accessibles, notamment les variantes conventionnelles et les incertitudes réelles. Aucun ID, catalogue, donnée de progression, main ni réponse de référence modifié.
- Analyse du JC-BH-047-01 : suppression de l’incise « selon le corrigé » par le nettoyage pédagogique existant étendu aux analyses de jeu. BH-132-S01-04 dispose déjà de la présentation structurée sur cette branche.
- Contrat indépendant de la grille des mains : bandeau centré sur toute la largeur du tapis. Le cas JC-BH-129-01 (Ouest) fait l’objet d’une vérification navigateur à 320/360/390/1280 px sans découpe du contrat, avec positions et main du mort conservées. Les contrats longs peuvent revenir à la ligne entre mots.
- Référence structurelle : les deux blobs UI relus sont épinglés explicitement, toutes les autres ressources publiques et expressions de stockage restent comparées intégralement, sans exclusion.
- La comparaison historique du SHA initial s’est terminée : 22 scénarios équivalents, tous en statut 2 de part et d’autre (alertes préexistantes, non résolues par ce chantier). Logs : https://github.com/CapGui13/QPJB/actions/runs/51040327220/job/157586802293.
- Recette intégrée Chromium après la finition : 139 imports et 826 historiques, aux deux largeurs 390/1440, 165 mains vérifiées sans erreur ; test du contrat Ouest aux quatre largeurs réussi. Retest hors ligne Chromium 139/139 PC et mobile, reprise/export/import réussis ; WebKit doit encore être exécuté sur GitHub. Construction publique 262 fichiers, 39 152 214 octets ; comparaison structurelle complète locale réussie.
- Recette historique navigateur étendue : l'ancienne assertion de légende exigeait « premier choix », alors que les listes mixtes affichent une légende commune et des libellés accessibles distincts pour QCM et auto-évaluation. Test aligné sur ces deux garanties. Un défaut préexistant a aussi été constaté lors de la révélation : le bouton disparu ne pouvait plus recevoir le focus. Le focus est transféré à l'analyse révélée, sans déplacement de scroll, et le test vérifie ce comportement. Recette structurelle reprise après ce correctif : 262 fichiers, 39 152 415 octets, manifestes, expressions de stockage et V55 exacts.

### Recette FULL manuelle, contrôles complémentaires

- Sur `23918028252f7f3711162ab8487d38f44d15d8bc`, les comparaisons consolidées passent (structure, 22 scénarios pédagogiques identiques hors mesures temporelles et performance), le cache et le Lot 6 final passent. La recette FULL manuelle `51051228068` a néanmoins détecté des assertions héritées du catalogue historique (1523 QCM au lieu de 3000, 638/188 exercices au lieu de 730/235) et du cache V102, un défaut WebKit sur le splash facultatif absent hors ligne, et les vérifications de l'ancienne interface guidée nécessitaient la route `?legacy=1` et le format de stockage V22. Les anciennes données et leurs oracles restent conservés ; les tests de l'édition intégrée vérifient les volumes actuels et la composition exacte (826 historiques + 139 imports).
- Le worker restitue uniquement, sur échec réseau et cache absent d'un script de splash reconnu, une réponse JS vide non enregistrée, activant le repli existant. Les scripts essentiels échouent toujours explicitement; le vrai splash est récupéré au retour du réseau. Test unitaire de cache, reconnexion et non-pollution réussi. Aucun stockage élève modifié.
- Accessibilité : l'exécution précédente a été annulée pendant l'installation des navigateurs, pas pendant les assertions. L'image Playwright épinglée conserve Chromium et WebKit sans réinstaller les bibliothèques OS ; exécution locale Chromium sur site construit en clair/sombre réussie. Les contrôles WebKit restent à confirmer par CI.
- Revalidation structurelle sur les 262 fichiers après changement du worker : empreinte du seul worker épinglée indépendamment comme les deux blobs UI; manifestes, expressions de stockage et V55 empaqueté/non empaqueté identiques. Les comparaisons historiques et le FULL devront être vérifiés au nouveau SHA avant publication.
- Suite rapide FULL exécutée localement intégralement (413 contrôles training smoke, 3000 QCM sans erreur ni avertissement, intégrité des cartes, lots 06 à 09, 13 recommandations, tests CI et archive publique). Toutes les recettes Chromium restantes exécutées réellement : hors ligne, Lot 06/07, sonde de diagnostic volontaire (erreur et détachement), Quiz et parcours guidé, ancien scénario V1 bureau/mobile. Ce dernier contrôle distingue le focus volontaire sur la saisie clavier au bureau du titre sur écran tactile, et cible explicitement la correction principale parmi les explications. Tous réussis. WebKit, appareils physiques et verdict FULL GitHub du nouveau SHA restent à confirmer.

- GitHub FULL `51053915582` sur `203515b7f66c35539c8988714215dee22657e2ee` : verdict FULL réussi, intégrité, simulations longues, Chromium et WebKit tous réussis. La recette séparée d'accessibilité `51053638470` a échoué avant les tests : Python compilé du runner sans module SSL utilisable dans le conteneur Playwright. Le build Python et l'installation npm sont exécutés sur le runner hébergé ; le conteneur officiel épinglé exécute uniquement le même test des deux navigateurs via le serveur local. Aucun changement du code public, des exercices, des tests ou de la chaîne de publication dans ce correctif CI.
