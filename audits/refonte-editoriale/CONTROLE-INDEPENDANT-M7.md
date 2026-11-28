# M7 #584 — contrôle indépendant ciblé, passe de reprise

Révision fonctionnelle vérifiée : aa508f8cf8b1ac1419fdaef8fe650f6d246c061b. Catalogue : afee8d791d77824a36f9552b53a3ba471a122bf4.

## Recette constatée
- Les quatre jobs de la [recette éditoriale](https://github.com/CapGui13/QPJB/actions/runs/46163789021) réussissent : Node, diagnostic-base, Chromium, WebKit. Intégrité, inventaire public, smoke training réussis.
- [Laboratoire durable](https://github.com/CapGui13/QPJB/actions/runs/46163789130) : quick et les deux navigateurs réussis ; historical-reference échec (exit 2) ; semantic, longitudinal et sensitivity non exécutés. Le job [diagnostic-base](https://github.com/CapGui13/QPJB/actions/runs/46163789021/job/141036714556) compare le scénario intermediaire/47/S20 sur la base figée et le candidat : status 2 dans les deux cas, concepts/theme-coverage dans les deux cas, aucune violation, transfert commun +0,0116, delta familles nouvelles -5. Les objets de résultats comparés sont strictement égaux. Le problème est antérieur à M7, non corrigé. Ne pas neutraliser le garde ni assimiler les jobs ignorés à des succès. Hors périmètre éditorial (contrat #577), à traiter dans le chantier moteur/laboratoire séparé.

## Contrôle reproductible exécuté
Script tests/editorial-m7-independent-rules.cjs, exécuté en V8 avec le catalogue GitHub exact et le module éditorial exact. En Node, depuis le dépôt : node tests/editorial-m7-independent-rules.cjs.

```json
{
  "total": 3000,
  "valid": 3000,
  "masked": 1293,
  "shortened": 1183,
  "full": 524,
  "blackwood": 43,
  "blackwoodHidden": 0,
  "explicitH": 2075,
  "explicitRegular": 14,
  "distinctRuleIds": 276,
  "ruleChecks": 276,
  "rules": {
    "ouverture_simple_V5": {
      "checked": 148,
      "flags": []
    },
    "priorite_majeure": {
      "checked": 23,
      "flags": []
    },
    "soutien_simple_3": {
      "checked": 13,
      "flags": []
    },
    "texas_majeur_longueur": {
      "checked": 34,
      "flags": []
    },
    "2SA_saut_sans_4P": {
      "checked": 3,
      "flags": []
    },
    "intervention_naturelle_1": {
      "checked": 29,
      "flags": []
    },
    "Drury_3atouts_11HLD": {
      "checked": 16,
      "flags": []
    },
    "4e_couleur_1P": {
      "checked": 2,
      "flags": []
    },
    "1SA_apres_intervention": {
      "checked": 6,
      "flags": []
    },
    "rectification_texas_simple": {
      "checked": 2,
      "flags": []
    }
  }
}
```

Les règles sont volontairement limitées aux cas non ambigus du référentiel du catalogue ; elles ne certifient pas les autres exercices. Vérification textuelle indépendante : 7 divergences apparentes de longueurs par expression régulière ont été relues ; elles concernent une comparaison, un fit connu, une négation ou la promesse du partenaire et ne sont pas des erreurs de la main. Aucun contexte Blackwood/RKCB/30–41/41–30 explicitement identifié ne disparaît. Les trois bonnes réponses non-Passe non écrites littéralement dans la justification ont été relues (SEF-V4-008-1, SEF-L10-013, SEF-Q685-C-066) : elles sont exprimées par le sens de l'enchère. Aucune modification du contenu public dans ce commit.

## Références externes consultées
- [SEF 2024, suite — Olivier Chailley](https://www.bridge-chailley.fr/le-sef-2024-suite-et-fin/) : priorité à 1♠ avant la redemande à saut à 2SA, quatrième couleur 1♠ dès 8 HL, intervention simple au palier de 1 dès 8 HL.
- [Bridge Club du Haut Poitou — SEF 2024](https://scjc-bridge.fr/sef-2024) : Drury fitté dès 11 HLD, réponse 1SA après intervention sur mineure 8–10 HL.
- [iBridge — réponses à SA](https://dev.ibridge-club.fr/public/fichedetails/177) : la réponse 1SA à une ouverture à la couleur n'est pas forcing dans le SEF ; un accord de paire 1M–1SA forcing est un autre traitement. Le catalogue conserve ses conventions explicites, notamment la priorité V5.
- [SEF 2024 (1), Olivier Chailley](https://www.bridge-chailley.fr/le-sef-2024-1/) : nuance concernant les ouvertures SA et certaines mains 5332 ; ne pas substituer silencieusement ce traitement avancé aux règles de débutants V5 validées.

## Limites
Contrôles structurels sur 3000 QCM, contrôles de règles sur 276 QCM distincts, pas une contre-expertise humaine SEF intégrale indépendante sur 3000. Les cinq lots ont attesté leur lecture individuelle et M7 a contrôlé l'intégration. Aucune modification des mains, réponses, moteur, données ou affichages lors de cette passe. Aucune fusion ni mise en production.
