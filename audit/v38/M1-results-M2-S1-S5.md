# V38 — M1 résultats observés et M2 audit initial S1–S5

Date : 2026-12-01. Source immuable : V37 9a192ed2c9f9171f8028d18e9feacbc656403d4d, workflow 46596344790, branche d'audit au commit 325377312726c01e41c9eb636db5c6baf96148b2. Les 11 jobs ont réussi. Les 11 ZIP ont été effectivement téléchargés et les 10 report.json et summary.json lus. 6500 présentations de cours et 1300 de révision, 65 cours et 13 révisions par profil. Les erreurs sont synthétiques, non une psychologie d'élève. Aucune sauvegarde réelle utilisée. Artifacts d'origine : https://github.com/CapGui13/QPJB/actions/runs/46596344790 (expiration 2026-12-04).

## Référence chiffrée
Mesures sur les 650 questions de cours (révisions exclues). D = moyenne des difficultés, arrondie à deux décimales. Retard = objectiveDelay tel que calculé dans le script, sans le confondre avec un nombre de séances.

| Profil / graine | Correct | D | D1 | Retard | Concepts prouvés | Erreurs récupérées / non résolues |
|---|---:|---:|---:|---:|---:|---:|
| same 11 |650|2,51|50|4|99|0/0|
| increase 11 |650|2,76|39|2|99|0/0|
| decrease 11 |650|2,29|56|13|99|0/0|
| good80 11 |520|2,53|54|15|97|44/70|
| good85 11 |553|2,56|48|11|98|47/42|
| good85 47 |553|2,52|55|13|99|44/42|
| good85 103 |553|2,57|52|13|98|52/40|
| good90 11 |585|2,58|49|13|99|47/12|
| good85same 11 |553|2,37|54|14|99|40/40|
| good85assisted 11 |650|2,55|54|11|98|0/0|

Le profil assisté a 650 bonnes réponses, mais pas 650 preuves autonomes. Les cinq trajectoires bonnes non parfaites qui demandent + (80 et 90 sur une graine chacun, 85 sur trois graines) et le profil assisté restent à effective=1 et lookahead=1 pour les 65 fins de cours. Le parfait + atteint effective=4 dès la quatrième fin de cours (62/65) et lookahead=3 (63/65). Zéro anticipation mesurée pour tous sauf parfait + (12). Aucun missingObjectiveConcepts pour good85-11, mais cette mesure globale ne garantit pas la couverture des décisions distinctes au bon moment. Préserver la protection des prérequis, de la reprise et des preuves indépendantes. Ne pas augmenter arbitrairement les niveaux.

Inventaire : 3008 cartes ; 1557 contextes affichés avant, 1555 après ; 233 annotations d'enchères visibles. Alertes non exclusives : 150 répétitions de main, 219 indices potentiels, 314 énoncés ordinaires de passes, 693 potentiellement indispensables, 233 annotations. Les deux seules différences d'affichage sont SEF-V44-008 et SEF-Q400-A-027. Pas de suppression mécanique.

## M2 — audit éditorial détaillé du premier bloc
Les décisions ci-dessous sont des spécifications de correction, pas des changements de moteur déjà testés. Un concept marqué objectif=false dans le rapport peut être un rappel, une transition, un réinvestissement légitime ou un défaut de métadonnée : ne jamais le qualifier automatiquement de hors sujet.

### S1 — ouvrir ou passer
Les dix chemins sont identiques. Dix questions cohérentes. SEF-N023-1 (6 H), SEF-EDITORIAL-S1-V5-07 (11 H), SEF-Q685-B-004 (15 H 1SA), SEF-EDITORIAL-S1-V15-20H (2SA), SEF-Q400-A-010 (4–4 mineures), SEF-PN26-M1-001 (3–3 mineures), SEF-EDITORIAL-S1-V5-09 (16 H irréguliers), SEF-Q400-A-018 et SEF-006-1 (majeures). Ne pas modifier le parcours éditorial validé. Le groupe de suivi omet ouv.sa2 alors que l'objectif textuel et l'exercice Q5 le couvrent : corriger la métrique, pas la carte.

### S2 — répondre et reconnaître un fit
70/100 présentations classées objectif, 30 autres. Les dix chemins commencent par deux rappels de meilleure mineure. good85-11 Q1 SEF-Q400-A-009 et Q2 SEF-N008-2 ont 3 familles autonomes mais une erreur mineure précédente : contraste utile. Pour good85-47 Q1/Q2, même deux exercices avec 4 familles déjà prouvées et zéro erreur : préférer une seule transition ciblée si elle aide à distinguer ouverture/réponse. good85-47 Q4 SEF-Q400-A-003 (11 H plats, Passe) : deux familles antérieures, zéro erreur, retour à l'ouverture sans nécessité démontrée. Préserver la première réponse naturelle sur mineure, sur majeure et le fit 5–3. Ne pas interdire tous les rappels précoces : leur fonction doit être identifiable.

### S3 — distinguer soutien insuffisant, simple, invitant et 2SA fitté
69/100 dans objectif/transition au sens du rapport. Soutien à saut 3♠ SEF-V44-010 seulement dans same et increase (2/10). Passe avec fit insuffisant (SEF-030-1, SEF-PN26-M1-021) dans 3/10 profils. Le 2SA fitté SEF-PN26-M1-022 apparaît dans 9/10. Beaucoup de soutiens simples (SEF-Q400-A-046, SEF-PN26-M1-032) ne remplacent pas les contrastes manquants. Priorité : distinguer ces décisions même si elles partagent majeur.soutien ; ne pas imposer une réponse de type 2SA si les prérequis manquent, programmer alors une reprise ciblée. good85-11 Q3 SEF-016-1 = erreur reprise, légitime ; Q4 SEF-V49-003 = Passe à 11 H, 3 familles et 2 séances prouvées, aucune erreur sur le concept, rappel non prioritaire. Q10 SEF-V44-008 révèle l'absence d'arrêt Pique : contexte déjà masqué sur branche, corrigé conservé.

### S4 — décision naturelle sur 1SA
35/100 présentations sa1.seuil et 20 ouv.sa2 (transition prévue), 45 autres. Seul same 11 présente à la fois 2SA naturel, Passe minimum et 3SA maximum en réponse à l'invitation (SEF-Q400-B-008, SEF-N091-3, SEF-EDITORIAL-S4-V16-MIN/MAX). Les neuf autres profils ne présentent aucun 2SA naturel sur 1SA et aucun de ces deux cas d'acceptation/refus. Chez good85-11 Q1 SEF-EDITORIAL-S1-V5-09 répare une erreur initiale : à conserver si rappel dû ; Q2 SEF-N002-2, Q3 SEF-V412-015, Q4 SEF-N062-1, Q5 SEF-PN26-M1-005, deux ouvertures de 2SA Q6/Q9 ; seulement Q7/Q8/Q10 sur 1SA, deux Passes et un 3SA. L'ouverture de 2SA est une transition prévue, mais la dupliquer ne doit pas faire disparaître les seuils et la réponse de l'ouvreur. Garantir les cinq situations pédagogiques (Passe, 2SA, 3SA, acceptation, refus) avant le remplissage par rappels. Cas non éligible : documenter le prérequis et réserver son acquisition dès que possible.

### S5 — redemande de l'ouvreur
53/100 red.base ; 47 autres. Profils 85 et 90 : cinq red.base sur dix ; 80 : quatre. Le parfait stable en a neuf (plus un red.bicolore). Préserver les contrastes 1SA régulier, répétition sixième, soutien quatrième simple et à saut de zone 2, en variant les familles. Les rappels liés à la première réponse peuvent être utiles pour relier les deux tours, mais pas au détriment des quatre décisions. Préférer une réactivation d'erreur réellement constatée ou un approfondissement de redemande, ne pas introduire prématurément Texas/Stayman si la couverture de redemande est insuffisante. Reproduction exacte du symptôme utilisateur : good85 seed 47 S5 Q3 SEF-Q400-A-027, 7 H quatre Piques sur 1♦, réponse 1♠, D1, mineur.base, 5 familles autonomes sur 2 séances, dernier passage il y a 2 cours, priorWeakCount=0 ; le rappel n'a pas de fonction suffisamment justifiée dans cette séance et évince une redemande. Remplacer dans ce parcours, ne pas supprimer du catalogue. Contexte déjà masqué sur branche.

### R1 (affichée séance 6, après cinq cours)
Révision distincte du cours d'apprentissage n°6. Rappels anciens légitimes ici. Évaluer couverture du bloc et reprise des erreurs, non le taux de nouveautés. Dans good85-11, SEF-010-1 (erreur), SEF-031-1 (erreur) et red.base SEF-Q400-A-060 font partie de la révision. Stayman SEF-034-1 avait été introduit par anticipation en cours 5 : ne pas confondre première introduction prématurée et révision d'une notion acquise. Si le cours 5 n'introduit plus Stayman, la révision R1 ne doit pas l'introduire.

## Repérage séquentiel S6–S65 (pré-audit, pas validation éditoriale)
Nombre de présentations objectiveConcept=true / 100 pour chaque cours sur les dix chemins. Un faible nombre est un signal, pas un verdict. Les cours 56–65 sont principalement des réinvestissements que ce marqueur ne compte pas. Pour chaque cours, vérifier les sous-décisions réelles et la justification des rappels, puis les révisions. Les mesures servent à prioriser, sans sauter l'ordre.
|Cours|Marqueur objectif/100|Point d'attention à vérifier|
|---|---:|---|
|6|80|Texas, Stayman, redemandes naturelles|
|7|75|Réponses Stayman (4/100), Texas suite, deuxième enchère|
|8|75|Conclusions Stayman, 2SA naturel et second tour|
|9|74|Texas/Stayman sur 2SA et essais après fit|
|10|75|Réponses aux transferts 2SA et invitations|
|11|72|Bicolore économique et suite, 2SA fitté réactivé|
|12|69|Distinguer 2SA fitté et essai, leurs suites|
|13|69|Rectification fittée sur 2SA, transition Texas mineur|
|14|38|Texas mineur : préserver les deux transferts et zones|
|15|76|17 interventions avant S16 : examiner la transition|
|16|67|Interventions naturelles et Passe|
|17|78|Contre d'appel et réponse au contre|
|18|65|Soutien, Passe, SA, couleur après intervention|
|19|66|Réponse naturelle et Spoutnik|
|20|13|Bicolore cher fortement dilué par barrages et compétition|
|21|60|Barrages, position, bicolore cher|
|22|28|Deux faibles, prolongation et contraste de position|
|23|39|Interventions et contre sur deux faible, réveil|
|24|51|Réveil naturel/contre et palier|
|25|47|Truscott et 2SA fitté après intervention|
|26|39|Redemandes libres/forcées après intervention|
|27|46|Contre d'entame sur Stayman/Texas|
|28|46|Suites après Stayman/Texas sur 2SA, introduction Roudi|
|29|46|Déclenchement Roudi, éviter dilution par Drury|
|30|43|Drury après Passe, Roudi réponse anticipée|
|31|46|Trois réponses au Roudi|
|32|32|Réponse/suite Drury, ouvertures fortes anticipées|
|33|28|Ouvertures fortes : 2♣, 2♦, naturelle|
|34|44|Relais et réponses aux As|
|35|29|Redemande forte, transition forcing|
|36|29|Partielle/manche, 2♣/2♦|
|37|46|Troisième couleur forcing vs naturelle|
|38|57|Quatrième couleur forcing et priorités|
|39|58|Réponses aux couleurs forcing|
|40|52|Suites forcing/Roudi/Check-back, Multi-Landy anticipé|
|41|52|Multi-Landy selon distribution|
|42|50|Réponse Multi-Landy et distinction Rubensohl|
|43|59|Rubensohl : naturel et transferts|
|44|48|Rectification et Texas impossible|
|45|53|Michaëls précisé 5–5 et suite Rubensohl|
|46|53|Réponse Michaëls et réveil|
|47|49|Défense sur bicolore adverse et première transition chelem|
|48|34|4SA quantitatif vs manche|
|49|53|Contrôles disponibles et sautés|
|50|46|Splinter et déclenchement Blackwood|
|51|51|Clés 30–41, distinction Dame/Rois|
|52|55|Deux clés, suites et déclenchement|
|53|59|Quantitatif et Dame/Rois|
|54|52|Gambling et exceptions d'ouverture|
|55|30|Réponse Gambling et réinvestissements naturels|
|56|0|Réinvestissement redemandes : ne pas lire comme zéro couverture|
|57|0|Réinvestissement SA naturel/Stayman/Texas|
|58|0|Réinvestissement fit/essais|
|59|0|Réinvestissement compétition naturelle|
|60|0|Réinvestissement barrage/réveil|
|61|0|Réinvestissement Roudi/Drury/forcing|
|62|0|Réinvestissement ouvertures fortes/contrôles/clés|
|63|15|Réinvestissement interventions conventionnelles + nouveaux cue-bids|
|64|0|Transfert transversal|
|65|0|Diagnostic final acquis/fragilités|

## Critères de correction à réutiliser dans M2/M3
- L'objectif textuel doit correspondre aux sous-décisions réellement proposées ; tracer chaque absence et sa cause (prérequis, erreur prioritaire, choix du moteur).
- Lorsqu'un concept contient plusieurs décisions (p.ex. majeur.soutien, sa1.seuil, red.base), protéger leur contraste avant les bonus de diversité ; ne pas confondre couverture de concept et de décision.
- Rappel : expliciter fonction, preuves, antécédents et distance ; pas de plafond arbitraire pour les vrais rappels d'erreurs. Ne pas imposer un nombre fixe de nouveautés à tous les profils.
- À difficulté augmentée et preuves autonomes solides, préférer transfert ou approfondissement sur le même objectif à des exercices élémentaires déjà prouvés. Ne pas lever les prérequis. Une faiblesse locale reste traitée localement.
- Tester spécifiquement le profil good85 seed 47 S5 Q3, S3 absence de soutien invitant, S4 absence de proposition/acceptation/refus. Tester la révision après S5 et la non-régression de la séance 1.
- Rejouer les dix profils, comparer les distributions, maintenir révisions et reprise. Préserver le caractère non forcing de 1M–1SA dans QPJB.

M1 : référence empirique et diagnostic documentés. M2 : audit détaillé S1–S5 + R1, repérage S6–65 seulement ; aucun patch pédagogique ni validation de ces 60 cours à ce stade. M3/M4/M5 restent ouverts. Aucune fusion ni publication.