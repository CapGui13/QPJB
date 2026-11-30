# QPJB V35 — L16 : secondes enchères / Stayman / Texas

Mission [#660](https://github.com/CapGui13/QPJB/issues/660), contrat [#644](https://github.com/CapGui13/QPJB/issues/644). Branche `audit/v35-l16` issue de `audit/v35-editorial`.

## Source et périmètre

Archive exacte `QPJB-candidat-pedagogique-v33.zip`, Bibliothèque ChatGPT, file_id `file_00000000041c824380d1c57e0c8c6845`. Catalogue effectif `cards-v33.json` : 3 008 cartes, SHA-256 `8a7a4fd3dd6888c6cec71523c36708756a40f926cb8ff456bf052fca8c0ac3fe`, contrôlé sur les octets extraits. Tri prescrit (theme, meta.concept, id), tranche Python [2820:3008], 188 IDs distincts. SHA-256 de la liste des IDs (LF, sans LF final) : `7dc45e0c4668ad1708109ca4835e01e480139c17288d7706ffa3b8aa96d02c53`. Empreinte indépendante des lignes `id|explain` (UTF-8, LF sans LF final) : `243b4954a6de03957b91dfc453f51bddb566e9be0287db80e0b5b10339e8b280`. Ces deux dernières empreintes sont identiques dans le manifeste final et dans l'archive source.

## Bilan éditorial

| Statut | Nombre |
|---|---:|
| Reformuler | 184 |
| Conserver | 3 |
| Réserve | 1 |
| Total relu | 188 |

Tous les motifs sont individualisés. 4 594 mots avant, 4 114 après (comptage par séparation d'espaces, indicatif). Pas de plafond mécanique : les explications des conventions complexes gardent leurs distinctions. 58 IDs distincts du lot sont présents dans le parcours parfait V33, graine 47 (59 occurrences) ; tous ont été traités.

- Secondes enchères : préférences faibles, soutiens, calcul HLD, bicolore cher et caractère forcing/non forcing.
- Stayman : réponses, invitations, conclusions, chassé-croisé et transferts après réponse double majeure.
- Texas : différence entre rectification sur 1SA et sur 2SA ; suites faibles, invitantes, de manche ; courtes après Texas mineur.
- Sur Stayman/Texas contrés, accords QPJB distingués ; méthode iBridge nommée conservée. 1M–1SA non forcing inchangé.
- Historique V31 : sept IDs du lot figurent dans `reserves-source.json`, aucun dans `arbitrages-v33.json`. Les arbitrages/contextes V33 restent inchangés, notamment l'objectif de recherche de la meilleure manche sans ambition de chelem pour SEF-Q685-B-123 et SEF-Q685-B-163.

## Réserve de fond à transmettre au coordinateur

**SEF-V49-041** : après 1♣–1♥–2♥, 11 H et 4–3–3–3. Le sens de 2SA et de 3♥ direct comme essais de manche du répondant nécessite un arbitrage sur cette séquence précise. Ne pas transposer mécaniquement les essais de l'ouvreur. Point analogue à SEF-V411-009 (réserve ouverte dans V33). Justification conservée exactement, aucun changement de règle ni de réponse.

## Contrôles effectués

- Les 188 mains contiennent 13 cartes, distributions et points H recalculés conformes ; quatre choix distincts, réponse attendue présente.
- Manifeste consolidé : 188 IDs uniques dans l'ordre prescrit, SHA-256 des IDs et des avant exacts conformes à l'archive, aucune ligne manquante. Contrôle de statut/égalité avant-après, présence du motif et de la réserve : zéro anomalie.
- Relecture du fichier consolidé depuis GitHub : contenu identique au contenu envoyé.
- Seul le manifeste de modifications éditoriales et ce bilan sont livrés. Aucun champ de carte ni fichier du moteur n'est directement modifié. Pas de modification de main, H, distribution, séquence, réponse, choix, contexte, métadonnées ni progression.
- Aucune nouvelle validation de convention, pas de consultation exhaustive indépendante du SEF 2024, pas de simulation moteur : mission exclusivement éditoriale ; ces contrôles relèvent de l'intégration coordonnée.
- Aucune fusion, aucun déploiement.

**Livraison :** `audit/v35/L16/livraison.json` (188 entrées, format du contrat). Le coordinateur applique les 184 reformulations uniquement après vérification des avant et traite la réserve séparément.
