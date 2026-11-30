# V35 L05 — bilan éditorial

- Mission : #649 ; contrat #644 (`audit/v35/CONTRAT.md`).
- Base exacte : `QPJB-candidat-pedagogique-v33.zip`, `cards-v33.json`, 3 008 cartes ; SHA-256 `8a7a4fd3dd6888c6cec71523c36708756a40f926cb8ff456bf052fca8c0ac3fe` vérifié.
- Tri `(theme, meta.concept, id)`, tranche Python `[752:940]` ; SHA-256 des IDs UTF-8 séparés par LF sans LF final : `b97114b6e885e928fbc37f6abf1e0cb0fdc031c72066ab06d962122ae37c84db` vérifié.
- 188 cartes relues individuellement, y compris les cartes du parcours parfait : 176 reformulations, 12 conservations motivées, 0 nouvelles réserves techniques.
- Livraison : `livraison.json` (188 entrées avec avant exact, après, statut, motif individualisé et champ réserve).

## Périmètre et points sensibles

Les comptes par concept exact sont ceux du catalogue :
- `chelem.splinter.variante` : 2
- `contre.deux_faible` : 1
- `drury.choix` : 31
- `drury.init` : 14
- `drury.reponse` : 25
- `drury.suite` : 19
- `forcing.base` : 11
- `forcing.checkback` : 12
- `forcing.quatrieme` : 46
- `forcing.quatrieme.suite` : 18
- `forcing.troisieme` : 9

- Drury après Passe : seuil 11 HLD, absence de faux Drury, 2SA avec quatre atouts et courte, réponses faibles / attente / chelem, distinction trois/quatre atouts selon l’accord.
- Quatrième couleur : distinction économique/chère, relais artificiels, priorités du soutien troisième, tenue adverse et longue réelle, exceptions au forcing de manche.
- 1M–1SA non forcing : règle respectée ; aucune modification d’accord.
- Arbitrages V33 lus : `SEF-V44-067` et `SEF-V44-068` maintenus. Le 2SA fitté après Passe, avec quatre atouts et courte, est documenté ; la qualité de la couleur annexe reste une question de jugement. Aucune nouvelle validation de convention ; le Splinter dans la mineure d’ouverture est conservé comme traitement étudié. Aucun dossier V33 ouvert ou conditionnel dans la tranche.

## Contrôles

- 188 IDs uniques dans l’ordre exact ; empreintes source et tranche conformes.
- Vérification mécanique des 188 mains : 13 cartes, H, distribution, quatre choix distincts, réponse présente.
- Comparaison des 188 `avant` avec `explain` exact V33 ; statuts et différences cohérents ; chaque motif non vide. Simulation d’application : seul `explain` est modifié, tous les autres champs identiques.
- Contrôle éditorial contextualisé (main, séquence, réponse attendue). Pas de nouvelle validation exhaustive du manuel SEF ; les règles et nuances V33 sont conservées. Aucune simulation moteur, aucun changement de code ou de progression.
- Aucune fusion ni mise en production.
