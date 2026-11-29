# V31 — L12 : bilan de contre-expertise

Issues #622 et #610. Source exclusive : /L12.zip de la Bibliothèque ChatGPT, file_000000000430821081e2c6e0ab770d8e (catalogue V30 figé, non main).
SHA-256 du lot : 4352d36c256059737cc6a42a5f86b83f5fecb1fb2346b7a45f41ec5f32de3cc9.
SHA-256 cartes.json : 85d11963e25182f05d82a32a02a722336079ffa765e6d2432d4e6a6324a0bea0.
SHA-256 catalogue de référence : 50ef50f3c78e1f2376bac39f82b18e5b212e2f62c67348ce9075acd86a8207bf.

## Couverture

188/188 IDs, dans l'ordre du lot ; 174 valide, 2 corriger, 12 reserve, 0 non_revu.
78 réponses aux interventions, 100 cartes de famille réveil (dont 7 interventions après soutien du n°3, qui ne sont pas de véritables réveils), 10 Roudi.
Relecture individualisée de la main, séquence, réponse, trois distracteurs, justification, contexte et intérêt pédagogique. Contrôles de 13 cartes, H, distribution, absence de doublons dans une couleur, légalité des enchères et appartenance de la réponse aux choix : aucune anomalie détectée. Aucune modification de main, réponse, ID ou métadonnée. Le principe QPJB 1M–1SA non forcing est conservé ; ne pas le confondre avec la redemande 1SA de l'ouvreur dans le Roudi.

## Corrections

- SEF-V4-050-2 : explain, retirer l'implication que l'arrêt adverse serait impératif pour 1SA en réveil. Conserver 1♠ et le contexte de vulnérabilité défavorable.
- V2-M4-006 : displayContext, retirer l'indice « Longue dans la couleur adverse. », conserver « Vulnérabilité favorable. ». La main et la séquence permettent de déduire cette information. Vérifier lors de l'intégration que le contexte affiché ne soit pas régénéré à partir du contexte interne.
Les deux patches avant/après sont fournis dans les fragments ; aucune modification des données globales.

## Réserves explicites (12)

- V2-M4-035, V2-M4-036, SEF-V486-014 : traitement de (1♣)–1♦–(1♥), contre avec quatre piques et 1♠ avec cinq, caractère forcing de cette exception. Source spécifique insuffisante ; ne pas appliquer de patch conjectural.
- V2-M4-039, V2-M4-040 : réponse naturelle 3♣ après intervention sur 2♥ faible ; caractère non forcing et seuil de 11H à confirmer.
- SEF-L26-001 : 4♣ décrit le bicolore pique-carreau, mais à 11H et vulnérabilité inconnue 3♠ peut être préféré ; distinguer question conventionnelle et jugement.
- SEF-L35-002, SEF-Q685-C-129, SEF-Q685-C-130, SEF-Q26-M4-003, V2-M4-003, V2-M4-004 : plage exacte de 2SA en réveil sur deux majeur faible ; références secondaires divergentes (13–16HL ou 14–17 environ). Les décisions sont plausibles, la formulation normative demande arbitrage.
Les réserves ne sont pas des visas et ne comportent aucun patch.

## Pédagogie et limites

Contrastes utiles : réponses forcing après passe du n°3 vs non forcing après son enchère, soutien à trois/quatre atouts et vulnérabilité, mixed raise/cue-bid, saut constructif de réveil vs contre de force, réponse naturelle faible vs Roudi. Espacer les transpositions mineures/majeures et les passes évidents (en particulier SEF-V4-067-4 et SEF-V4-068-2), sans réorganiser le moteur ou le parcours dans cette mission. Les 7 cartes après soutien du n°3 sont signalées au coordinateur, sans retoucher leur famille.

Sources secondaires réellement consultées, parfois sous forme d'extraits : Vincent Romiguière, Les nouveautés du SEF 2024 p. 8–9 (https://www.clairebridge.com/doc_pedagogiques/sef_2024_vincent.pdf) ; https://scjc-bridge.fr/sef-2024 ; https://www.bridge-chailley.fr/le-sef-2024-suite-et-fin/ ; https://www.ibridge.fr/public/fichedetails/81 ; https://dev.ibridge-club.fr/public/fichedetails/564 ; https://bridgesaintcloud.fr/quesaquo107.html ; https://xvm-167-89.ghst.net/public/fichedetails/754 ; https://amourdubridge.fr/forums/reply/53089/ ; https://dev.ibridge-club.fr/public/fichedetails/568 ; https://scjc-bridge.fr/le-jeu-du-bridge-comment-jouer/le-roudi-2. Le texte primaire intégral du SEF 2024 n'a pas été consulté ; cette limite motive les réserves conventionnelles. Les sources ne remplacent pas le jugement individualisé. Les simulations du parcours relèvent du coordinateur et ne sont pas exécutées dans cette livraison.

## Recomposition

Lire manifeste.json puis concaténer les tableaux results des quatre fragments dans l'ordre 01, 02, 03, 04 (50 + 50 + 50 + 38). Conserver lot et base_sha256 du premier. Le JSON reconstitué respecte le modèle de livraison du lot. Ne pas committer un doublon du fichier reconstitué en plus des fragments.
Contrôles après relecture des quatre fichiers GitHub : 188 IDs distincts, ordre identique au lot, exactement trois distracteurs renseignés par résultat, 2 patches seulement et aucun résultat incomplet selon ces contrôles structurels. Les SHA Git des fragments sont dans manifeste.json.
Aucune fusion ni publication. Branche dédiée audit/v31-l12, cible audit/v31-coordination.
