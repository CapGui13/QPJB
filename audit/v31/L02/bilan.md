# V31 L02 — Après intervention / barrages

Issues #612 et #610. Contre-expertise indépendante du lot exact `L02.zip` de la Bibliothèque ChatGPT, ID `file_00000000a0f482109b921dabfa868fa8` ; catalogue V30 figé, SHA-256 `50ef50f3c78e1f2376bac39f82b18e5b212e2f62c67348ce9075acd86a8207bf`. Aucun prélèvement dans main.

## Bilan
- 188 cartes distinctes relues individuellement : 176 valides, 4 à corriger, 8 en réserve, 0 non revues.
- 28 cartes du lot apparaissent dans le parcours parfait V30. Aucune correction antérieure signalée dans les métadonnées du lot.
- Chaque résultat contient une décision, les trois distracteurs individualisés, la justification, le contexte, la pédagogie et la source effectivement utilisée ou « non consultée ».
- Les quatre propositions restent inchangées, aucune bonne réponse ni main modifiée. Les choix de jugement et les variantes ne sont pas déclarés automatiquement erronés.
- Les règles imposées du contrat, dont 1M–1SA non forcing, sont préservées. Les régimes après intervention naturelle, après contre, après 1SA et après bicolore sont distingués.

## Corrections (4 cartes, 5 champs)
| ID | Champs | Motif |
|---|---|---|
| SEF-V485-008 | explain | Ne pas qualifier AV10985 de couleur autonome ; préférer longue exploitable. |
| SEF-L13-009 | explain | Retirer l'exception non établie à quatre atouts très réguliers dans le 2SA fitté après intervention naturelle. |
| SEF-V44-045 | context, displayContext | Supprimer les indices redondants H, distribution et fit ; conserver le caractère d'appel du contre. |
| V2-M5-014 | explain | Justifier Passe en quatrième par la faiblesse de cette main et ses deux Piques, plutôt que par une interdiction générale du barrage en quatrième. |

Pour SEF-V44-045, le coordinateur doit propager le texte visible « Contre d’appel. » dans la source effective du contexte et vérifier son rendu, indépendamment de la reformulation du contexte interne. Le champ dérivé sourceDisplayContext n'est pas patché, conformément au contrat. Les trois autres patches n'affectent que les justifications.

## Réserves (à arbitrer, sans patch ni visa)
| ID | Point à arbitrer |
|---|---|
| SEF-L13-008 | Zone haute du Splinter après contre ; une main particulièrement forte mérite confirmation de l'accord. |
| SEF-L22-006 | Traitement Splinter du saut dans la couleur d'une intervention naturelle, distinct du cas bicolore. |
| SEF-L16-007 | Contre avec fit troisième très fort au-delà de 2SA ; exception à la règle usuelle de déni du fit. |
| SEF-V412-018 | Seuil du changement de couleur à 2♥ avec cinq beaux Cœurs et 10 HL. |
| SEF-Q685-C-143 | Chevauchement apparent du mixed raise en H et de Truscott à 11 HLD. |
| SEF-Q685-C-167 | Même frontière, accentuée par une distribution plate. |
| SEF-L37-001 | Unité de points et seuil du soutien mineur limité après Michaël ; seuil du contre. |
| SEF-V3-095-1 | Vulnérabilité non renseignée, 9 HL au seuil du 2 faible. |

Les cas de mixed raise nécessitent de distinguer les options enseignées dans QPJB et le texte du SEF. La zone 2SA fitté (intervention naturelle) ne doit pas être transposée à Truscott (contre), au cue-bid fitté après 1SA ni au traitement des bicolores.

## Contrôles effectués
- 188/188 mains de 13 cartes, rangs légaux et sans carte dupliquée dans une main ; H et distributions exacts.
- 752/752 propositions enchérissables selon la séquence interne ; quatre choix distincts par carte, bonne réponse présente.
- Les 188 entrées Markdown correspondent en ordre, réponse, choix et justification à cartes.json.
- Après relecture des huit fragments effectivement déposés sur la branche : 188 IDs uniques ; empreintes des IDs et des trois clés distracteurs par carte identiques à celles du lot ; empreintes H/distribution identiques ; cinq valeurs avant de patch identiques à la base ; champs requis renseignés, patches uniquement sur les quatre statuts corriger.
- Contrôles de périmètre : aucun changement catalogue/moteur, aucun merge, aucun déploiement. Pas de simulation du parcours ni de tests navigateur, réservés à l'intégration V31. Les contrôles structurels ne remplacent pas la contre-expertise pédagogique.

## Sources consultées et limites
- [Commentaire SEF 2024, Chailley](https://www.bridge-chailley.fr/le-sef-2024-1/) : notamment p. 13, 16, 21, 23 (Truscott, réponses après intervention, bicolores).
- [Diaporama changements SEF 2024, club FFB AS de Luz](https://as-de-luz.club.ffbridge.fr/documents/sef-2024-changements-383870) : chapitre 3, p. 20–23 ; les options PPT sont distinguées du SEF proprement dit.
- [iBridge : répondant après intervention par 1SA](https://dev.ibridge-club.fr/public/fichedetails/101), [club FFB Sarzeau : réponse de 2SA fittée](https://bridgesarzeau.club.ffbridge.fr/saison-2025-2026/actualites-du-club/quand-la-reponse-de-2sa-est-elle-fittee-1227523).
- [iBridge : 2 majeur faible](https://dev.ibridge-club.fr/public/fichedetails/16), [bridge.com : lexique](https://bridge.com/fr/apprendre/bases-bridge/lexique/), [iBridge : ouverture en quatrième](https://dev.ibridge-club.fr/public/fichedetails/161).
- Le livre officiel SEF intégral n'a pas été consulté ; il s'agit de sources secondaires, dont documents de clubs FFB, et des accords explicites du contrat. Les incertitudes non tranchées restent en réserve.

## Livraison et recomposition
Le manifeste `manifeste.json` identifie les huit fragments dans leur ordre exact, leurs SHA de blobs Git et leurs effectifs. Les fragments sont le format de transport du fichier livraison.json, non huit lots indépendants. Pour reconstituer le JSON et le comparer directement au ZIP exact, depuis le dossier contenant les fragments, avec le chemin du ZIP en argument :

```python
import json, hashlib, zipfile, sys
from pathlib import Path
m = json.loads(Path("manifeste.json").read_text())
z = Path(sys.argv[1])
assert hashlib.sha256(z.read_bytes()).hexdigest() == m["archive"]["sha256"]
with zipfile.ZipFile(z) as f:
    name = next(n for n in f.namelist() if n.rsplit("/", 1)[-1] == "cartes.json")
    raw = f.read(name)
assert hashlib.sha256(raw).hexdigest() == m["archive"]["cartes_json_sha256"]
base = json.loads(raw)
out = {"lot": m["lot"], "base_sha256": m["base_sha256"], "results": []}
for frag in m["fragments"]:
    raw = Path(frag["file"]).read_bytes()
    assert hashlib.sha1(("blob " + str(len(raw)) + "\0").encode() + raw).hexdigest() == frag["git_blob_sha"]
    data = json.loads(raw)
    assert data["lot"] == out["lot"] and data["base_sha256"] == out["base_sha256"]
    assert len(data["results"]) == frag["count"]
    out["results"].extend(data["results"])
assert len(out["results"]) == len(base) == 188
assert len({r["id"] for r in out["results"]}) == 188
for r, c in zip(out["results"], base):
    assert r["id"] == c["id"]
    assert set(r["distracteurs"]) == set(c["choices"]) - {c["answer"]}
    assert r["statut"] != "non_revu"
    assert bool(r["patch"]) == (r["statut"] == "corriger")
    for k, p in r["patch"].items():
        assert k in {"hand","h","shape","auction","context","displayContext","displayAuction","answer","choices","explain"}
        assert p["avant"] == c[k]
Path("livraison.json").write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n")
```

La mission de relecture et livraison est exhaustive ; les huit réserves restent non validées et sont confiées au coordinateur pour arbitrage avant toute intégration.
