# V43 — préparation des 16 missions indépendantes

Statut : prêt pour l'audit en lecture seule. Base moteur V42 : `68192f1560bf5692fd2c9826a3c96bc419faaba8`. Les six tests comparatifs sur 65 cours et 13 révisions sont verts : https://github.com/CapGui13/QPJB/actions/runs/47018525958. Utiliser les six artefacts `v42-result-*` de cette exécution. Ne pas utiliser une branche en mouvement comme référence. Les anciens contrôles V37/éditoriaux restent des alertes de publication distinctes ; aucun résultat de ces missions n'autorise une publication.

## Objet
Évaluer la pertinence des exercices au moment où ils sont présentés, pas simplement leur difficulté affichée. Séparer la sélection de l'ordre. Utiliser les rapports de simulation réels (100 %, presque parfait, 85 %, 70 %, 50 %, boutons de difficulté) et l'historique complet antérieur au lot. Ne jamais supposer que le parcours d'un élève parfait est la référence pour tous.

## Répartition
Les numéros sont ceux des cours, hors révisions intercalées.

| Lot | Cours | Livrable |
|---|---|---|
| L01 | 1–4 | audit/v43/L01.json |
| L02 | 5–8 | audit/v43/L02.json |
| L03 | 9–12 | audit/v43/L03.json |
| L04 | 13–16 | audit/v43/L04.json |
| L05 | 17–20 | audit/v43/L05.json |
| L06 | 21–24 | audit/v43/L06.json |
| L07 | 25–28 | audit/v43/L07.json |
| L08 | 29–32 | audit/v43/L08.json |
| L09 | 33–36 | audit/v43/L09.json |
| L10 | 37–40 | audit/v43/L10.json |
| L11 | 41–44 | audit/v43/L11.json |
| L12 | 45–48 | audit/v43/L12.json |
| L13 | 49–52 | audit/v43/L13.json |
| L14 | 53–56 | audit/v43/L14.json |
| L15 | 57–60 | audit/v43/L15.json |
| L16 | 61–65 | audit/v43/L16.json |

## Contrat commun
- Lire le programme des 65 cours, les métadonnées et les prérequis, les questions effectivement présentées et les réponses simulées.
- Consigner les identifiants réels de QCM, le profil, le cours, la position, le concept, le niveau, la décision d'enchère, les preuves antérieures et l'objectif pédagogique.
- Classer chaque anomalie : trivialité après maîtrise, redondance sans valeur de transfert, rappel trop proche, difficulté prématurée, notion non enseignée, couverture manquante, question hors sujet, contextualisation inutile.
- Une répétition nécessaire pour apprendre ou réparer une erreur n'est pas une anomalie. Expliquer le raisonnement. Distinguer une répétition de décision d'une répétition du simple thème.
- Proposer une alternative existante uniquement si son éligibilité à cet historique est confirmée, et si elle préserve l'objectif et les prérequis. Sinon proposer une piste, sans inventer un QCM.
- Protéger les trois premiers cours : les examiner à titre de contrôle, pas de réécriture automatique.
- Ne pas modifier le moteur, le catalogue, les justifications, les sauvegardes ni l'interface. Ne pas publier. Ne pas fusionner.
- Tous les lots doivent avoir une référence de commit identique et indiquer les limitations de leurs analyses. Un seul coordinateur décidera des modifications globales.

## Format de sortie
JSON UTF-8 : objet avec baseSha, lot, courses, profiles, reviewedCount, findings, coverage, limitations.
Chaque finding contient course, profile, position, id, concept, severity (blocking/major/minor), kind, evidence (faits de l'historique), recommendation, alternatives (IDs vérifiés et conditions), protected (booléen).
Le coordinateur consolide les doublons, détecte les conflits entre lots, et prépare des corrections ciblées, puis rejoue les simulations avant et après.

## Conditions d'entrée
1. V42 : tests sur 65 cours, comparaison à historique identique, invariants de conservation.
2. Artefacts de simulation disponibles sur la version validée.
3. Conserver les anciens contrôles V37/éditoriaux comme alertes à résoudre avant publication : ne pas masquer les échecs par une simple actualisation de valeurs figées.
4. Fixer un SHA et créer une branche de travail par lot. Les missions ne sont pas encore lancées.
