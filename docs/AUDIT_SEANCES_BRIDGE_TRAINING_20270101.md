# Séances de donnes complètes — audit et accès Bridge Training

Audit du 1er janvier 2027, source `351508d71fa442d19d7a09ac5872f946a2e87efe`. La rubrique concernée est « Séances disponibles » de QPJB classique, pas le parcours guidé ni le quiz.

- 17 séances, 121 PBN : saison 1 (62), saison 2 (38), simultané élèves novembre 2026 (21).
- 121/121 structures et jeux de 52 cartes distinctes valides ; 121 empreintes SHA-256 rapprochées des PBN exacts lors de l'audit initial.
- 120/121 entames identifiées initialement dans les PBN et/ou commentaires. La seule entame absente, Séance 2-04/B3, a été fixée par l'enseignant à la Dame de carreau en Ouest. Les 13 entames légales y donnent 10 levées à double mort. L'ajout PBN se limite à deux lignes `[Play "W"]` et `DQ *`, sans modifier les octets précédents. Le diagramme emploie le marquage d'entame déjà existant.
- L'analyse DDS (double mort) et la relecture des commentaires ont été consignées dans le manifeste individuel. Le bilan initial distinguait 104 cas cohérents, 11 exercices de défense, 2 objectifs de limitation de chute, 1 alias historique de fichier pour corriger l'affichage du contrat (Séance 2-02/B3, 4♥ Sud), 1 précision de commentaire, 1 résultat de défense conditionnel et 1 donne sans entame, désormais résolue. Ce bilan n'est pas une preuve exhaustive de toutes les lignes de jeu en information partielle.
- Tous les commentaires, notamment SDE, restent strictement inchangés. Tous les PBN autres que l'ajout d'entame autorisé, enchères, donneurs, vulnérabilités, cartes, identifiants, noms et ordre sont préservés.

## Accès jouables

Les 83 liens historiques sont conservés sans modification. Les 38 nouveaux liens réels de la saison 2 ont été générés puis vérifiés, formulaire complet (mains, enchères, entame, vulnérabilité et objectif). L'entame D♦ de 2-04/B3 est également vérifiée sur le lecteur Bridge Training. Les identifiants de lecture sont intégrés exclusivement à partir des URL vérifiées.

Le registre source reste `config.json` (clés canoniques « Séance 2-01/B1 ») ; `scripts/build_catalogue.py` régénère `catalogue.json`. La résolution locale refuse les URL incorrectes, les hôtes non autorisés et les identifiants absents. Aucune correspondance globale par nom de fichier seul. Les boutons existants de liste et diagramme sont conservés ; la langue du lecteur est le français.

## Recette

Recette locale ciblée : structure de la table des liens, alias de fichier, PBN et empreintes. Navigation réelle en Chromium au desktop et petites largeurs mobiles, retour, diagrammes, marquage D♦ en Ouest. Les lectures externes ne sont pas déclenchées automatiquement, et le lecteur Bridge Training ne peut naturellement pas être garanti en mode avion.

Les tests ne substituent pas le double mort à la stratégie humaine. Le workflow GitHub du SHA final et la publication Pages devront être vérifiés avant de considérer le chantier publié.

## Correction du nom physique après publication

La donne Séance 2-02/B3 est renommée de 4SA en 4C à la demande de GC, sans modifier son contenu. Le catalogue ne contient qu’une entrée, au nouveau nom ; le build public publie l’ancienne URI directe comme alias de compatibilité, avec les mêmes octets. Les 121 liens de jeu et les commentaires ne changent pas. Le code runtime et le service worker restent identiques.
