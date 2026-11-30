# V35 — L10 : ouvertures et redemandes

Mission #654, contrat #644.

## Périmètre et provenance

Archive exacte `QPJB-candidat-pedagogique-v33.zip` (Bibliothèque, file_id `file_00000000041c824380d1c57e0c8c6845`).
- SHA-256 de `cards-v33.json` : `8a7a4fd3dd6888c6cec71523c36708756a40f926cb8ff456bf052fca8c0ac3fe`, conforme.
- Tri prescrit (theme, meta.concept, id), tranche [1692:1880], 188 cartes.
- SHA-256 des IDs joints par LF sans LF final : `6a1036ba1d5dcc2ebb6e98ca1373245bd6fb4c1a11903086de95a4543c899e44`, conforme.
- Lecture des arbitrages V33 et de LIS-MOI-V33.md : aucun des IDs du lot dans arbitrages-v33.json.

## Résultats

| Groupe | Cartes | Reformulées | Conservées | Réserves nouvelles |
|---|---:|---:|---:|---:|
| Meilleure mineure | 35 | 35 | 0 | 0 |
| Passe et position | 50 | 50 | 0 | 0 |
| Ouvertures à SA | 44 | 44 | 0 | 0 |
| Redemandes | 59 | 58 | 1 | 0 |
| Total | 188 | 187 | 1 | 0 |

Chaque entrée comporte l'ID, le statut, le texte exact avant, le texte après et un motif individuel. SEF-N124-1 est conservée pour sa concision et ses critères déjà explicites. Révision stylistique uniquement : points H, HL, HLD, seuils, longueurs, positions, vulnérabilité et alternatives défendables sont préservés ; 1M–1SA reste non forcing. Les codes artificiels préexistants sont maintenus, sans prétendre à une certification externe du SEF.

## Contrôles

- 188 entrées, 188 IDs distincts ; ordre et textes avant vérifiés par comparaison d'empreintes FNV-1a 64 bits du flux ID + tabulation + texte avant, joint par LF (UTF-16), calculées séparément sur le ZIP et le JSON relu sur GitHub : `5f7ff29aefb08ba0`. Les quatre fragments intermédiaires concordaient également.
- 187 avant/après différents et 1 identique ; aucun motif vide. Pas de changement de réponse, main, choix, séquence, métadonnées ni moteur.
- Livraison consolidée dans `livraison.json` (les fragments intermédiaires ont été retirés).
- Contrôle éditorial et structurel, sans intégration au catalogue ni simulation du moteur (hors périmètre du lot).

Aucune fusion ni mise en production. Intégration et validation globale réservées au coordinateur.

MISSION DÉFINITIVEMENT TERMINÉE : OUI (lot éditorial).
