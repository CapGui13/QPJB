# V49 — revue éditoriale des constats V43

Base V48 : b22bbd3f79789ad624cb279e4faa4b987cddb0e2. Tests V48 47097922364 (16/16) et 47097922492 (11/11). Analyse des 16 artefacts de résultats : huit substitutions sur les 520 cours des historiques de référence et huit sur les 520 cours candidats ; ne pas additionner. C5 deux, C13 deux, C49 trois, C55 une. Aucune substitution C12/C30/C48. Recoupement des 165 constats : 51 présents avant/après, 6 présents avant seulement, 2 après seulement, 106 absents des deux ; 53 encore présents en V48. La présence d'un ID n'est pas une preuve de défaut persistant.

## Revue des 130 constats de texte (34 cartes)
Vérification de la main, séquence, choix, réponse, justification et du contexte réellement affiché sur la prévisualisation autonome b22bbd3f7978. Utilisation de QPJBEditorialS1.displayContext suivie de QPJBAuctionNotesV17.displayContext (comme l'interface). Beaucoup d'indices ont déjà été retirés par V38, même si le contexte source reste bavard. Ne pas traiter les 130 constats comme 130 modifications nécessaires.

Dix cartes corrigées, correspondant à 50 constats de texte d'origine : sept justifications et trois clauses visibles. La liste approuvée avec avant/après exacts est approved-text.json. Aucune modification de la main, du score, des enchères, de la réponse, du choix, de la difficulté ni des métadonnées. C1–C3 protégés (SEF-V44-008 reste intact, cinq constats dont quatre protégés).

- SEF-V49-022 : 9 HLD et non 10, sans double comptage de la longueur d'atout (cf. SEF-020-1). Passe inchangé.
- SEF-Q685-C-027 : énoncer force de manche et absence de majeure quatrième plutôt que « Texas impossible ».
- SEF-Q685-C-055 : force et fit suffisent à justifier Passe ; pas d'arrêt hors sujet.
- SEF-Q685-B-070 et B-133 : Roudi demande trois Cœurs à l'ouvreur et sa zone en cas de fit.
- SEF-Q400-D-016 : AR de Carreau n'arrêtent pas Pique.
- SEF-V413-009 : justification de la séquence réelle sans détour par une séquence différente.
- SEF-V412-001 : aucun Roi second dans la main effective ; retirer la clause visible.
- SEF-Q685-A-136/A-137 : aucun honneur court à décoter ; retirer la clause visible, garder le calcul HLD dans la justification.

Les 24 autres cartes : SEF-V44-008 protégée ; les 23 autres ont déjà un contexte affiché neutralisé (ou réduit au cadrage nécessaire, comme SEF-L27-004 : « 3SA Gambling. »). Leur correction brute n'apporterait pas en elle-même de changement visible. Cela ne démontre pas que toute ambiguïté pédagogique est résolue ; vérifier spécialement les séquences dont les notes d'enchères masquées pourraient omettre un accord indispensable. SEF-Q685-A-140, hors groupe texte initial, garde le cadrage d'un refus de manche : ne pas masquer sans revalider la main, la consigne et les choix. Les 16 constats de métadonnées sont un chantier séparé.

## Recette
L'ancien contrat V35/V36 est testé sur sa couche exacte et non réécrit. Le nouveau contrat contrôle, sur les 3008 cartes effectives, les seules différences autorisées, les sept textes et trois contextes, l'invariance de toutes les autres propriétés, la protection des premiers cours et le rejet des signatures diagnostiques obsolètes pour les textes modifiés. Les comparaisons V48 contrôlent le parcours natif ; l'intégration contrôle les navigateurs, la sauvegarde et la difficulté. Les résultats restent à confirmer après ce commit. Aucun QCM supprimé, aucune publication.
