# V38 — chaînes pédagogiques différées, deuxième passe

Référence moteur intacte : 8ebdde9b981618595b3f863a7c34c93cb0f8e53c.
PR laboratoire #687, base V38, sans publication.

## Cause et correction
Les groupes natifs ne réservent pas les preuves nécessaires aux variantes avancées ; une reprise différée de groupe ne se produit normalement que si son concept entier n'a jamais été vu. Les six candidats par échange post-sélection n'ont pas franchi tous les critères sur deux trajectoires. Le candidat plan travaille un pont éligible dans le budget ordinaire des groupes, sans modifier les seuils. Le candidat plan-balanced répartit en outre les groupes S62 entre contrôles, clés, ouverture forte et redemande forte, au lieu de privilégier cinq groupes forts successifs. Le profil fragile reste hors de l'expérimentation.

Fenêtres travaillées : Drury S33–35, ouvertures fortes S36–38, Multi-Landy S43–45, intervention/défense Michaëls S46–51, Dame S55–60, réinvestissement S62, cue-bids S63. Au plus un pont différé choisi par cours ; aucun déblocage par une réponse donnée dans le même cours.

## Replays préliminaires (ensemble partiel de modules)
65 cours + 13 révisions, 3008 cartes effectives, erreur synthétique déterminée par position. Aucun ID répété dans une séance, aucune carte inéligible, aucun concept perdu dans les replays contrôlés. Les révisions n'introduisent aucun concept hors de leur bloc. Ce n'est pas une validation navigateur ou durable S180.

| Profil / graine | Transferts avant → plan-balanced | Erreurs non résolues avant → plan-balanced | Contrastes gagnés | Contrastes perdus |
|---|---:|---:|---:|---:|
| good85 / 11 | 374 → 376 | 42 → 44 | 12 | 0 |
| good85 / 47 | 357 → 366 | 40 → 40 | 12 | 0 |
| good85 / 103 | 369 → 373 | 35 → 38 | 8 | 0 |
| good90 / 11 | 393 → 399 | 11 → 10 | 10 | 0 |
| fragile / 11 | 232 → 232 | 196 → 196 | 0 | 0 |

Trajectoire fragile strictement identique. Dans les quatre bons profils, S62 présente ouverture forte, redemande, contrôle et clés. Deux profils bons franchissent le critère conservateur, deux échouent à cause des erreurs résiduelles. Les trois graines good85 ne sont pas trois élèves réels.

Candidat plan avant rééquilibrage S62 : transfert 377/368/373/401 ; erreurs 44/40/38/10. Deux trajectoires perdaient le contraste contrôles S62. Rééquilibrage S62 seul (balance62) : transfert 373/356/371/393 ; erreurs 41/39/36/11 ; les quatre bons profils présentent contrôles et clés, mais les critères globaux ne sont pas tous franchis. Ne pas assouplir les assertions pour valider l'essai.

## CI et contrôle d'intégrité
La campagne laboratoire est définie avec cinq paires de replays en parallèle, mode plan-balanced par défaut. L'exécution GitHub n'a pas été confirmée à la date du diagnostic. La tentative directe incluant les modules durables a dépassé le temps d'exécution ; seuls les résultats partiels ci-dessus sont disponibles.

Sur la PR principale #684, le dernier contrôle de contextes échouait à SEF-001-1 car deepStrictEqual comparait des tableaux de deux VM distinctes. Correction de la comparaison des données intégrales dans le contexte hôte, commit 44ae1ad7df9e305689ecacb79622f1eeb0982ed1 ; reproduction minimale Node réussie (données identiques acceptées, main modifiée rejetée). Pas de changement QCM ou moteur. La nouvelle recette complète n'est pas confirmée.

Ancien candidat V38 8ebdde9 : recette guidée 13/13 verte, navigateur standard Chromium/WebKit vert, snapshots boutons decrease S3 rouges, durable V37→V38 9/12 (faible/47, passe/47, cible/47 rouges), ne pas prétendre avoir résolu M3.

## Décision
Conserver plan-balanced en laboratoire ; pas de fusion. Vérifier les résultats natifs complets et les longues trajectoires avant sélection. Ne pas multiplier les ajustements sur les graines pour obtenir artificiellement un résultat vert. Aucun changement de production.
