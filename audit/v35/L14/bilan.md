# V35 L14 — Bilan éditorial : Sans-Atout

## Périmètre et source

Issues #658 et #644, contrat `audit/v35/CONTRAT.md` lu intégralement. Archive exacte `QPJB-candidat-pedagogique-v33.zip` (Bibliothèque ChatGPT, file_id `file_00000000041c824380d1c57e0c8c6845`).
- Catalogue effectif `cards-v33.json` : 3 008 cartes ; SHA-256 `8a7a4fd3dd6888c6cec71523c36708756a40f926cb8ff456bf052fca8c0ac3fe`, vérifié sur les octets extraits.
- Tri Python exact `(theme, meta.concept, id)`, tranche `[2444:2632]` : 188 cartes.
- SHA-256 des IDs UTF-8 séparés par LF sans LF final : `690fe57b130aa8cde660d89b1fce1c8adc4a69600e38568902c16a385f52484d`, vérifié sur le catalogue et les livraisons.
- Consultation de LIS-MOI-V33.md et arbitrages-v33.json.

## Résultat

| Statut | Nombre |
|---|---:|
| reformuler | 184 |
| conserver | 2 |
| reserve | 2 |
| Total | 188 |

Tous les exercices ont été relus individuellement, avec main, force, séquence et réponse attendue. Les justifications privilégient le critère discriminant, les symboles de couleurs, la décision explicite et le rappel conventionnel utile. Les nuances des traitements QPJB (modulation du Texas ♣, rectification du Texas ♦, courtes, Gambling) restent présentes. Pas de modification des règles ou du catalogue directement. La règle 1M–1SA non forcing n’est pas remise en cause.

Répartition : Gambling 12 ; seuil 1SA 41 ; Stayman 1SA 13 ; Texas majeur 1SA 22 et suites 2 ; Texas mineur 18, réponses 19, suites 3 ; bicolores sur 2SA 14 ; seuil 2SA 24 ; Stayman 2SA 11 et réponses 9.

## Réserves conservées

- SEF-Q685-D-170 : huit ♣ maîtres, Passe sur 4♣ passe-ou-corrige. Accord QPJB conditionnel autorisant une mineure maîtresse d’au moins sept cartes ; certaines définitions strictes se limitent à sept.
- SEF-Q685-D-175 : huit ♦ maîtres, ouverture 3SA Gambling. Même réserve d’accord, sans universalisation.
Les textes originaux de ces deux cartes restent strictement inchangés. Aucun nouvel accord n’est validé ici. Les deux textes déjà satisfaisants sont SEF-Q685-D-174 (arrêts et passe-ou-corrige) et SEF-N093-3 (conclusion de manche plutôt qu’invitation).

## Contrôles de livraison

- 188 IDs uniques ; aucune entrée hors tranche ; ordre exact.
- Contrôle SHA-256 des couples ID + tabulation + texte avant, joints par LF sans LF final, comparés à la source extraite, sur les tranches locales 0:48, 48:95, 95:140, 140:188 :
  - `2a2eceeae29e7c4376c23240aba7a785202648238a5f9b3130c448b354113490`
  - `6905c0912782a0b9cca64242b39f9c021a9076ec14bede2b0f8d9ed2cf22efe4`
  - `5102cf1bb15a7dc83b8d4f9b0d110addc099858fb475ae01bce7cb2c6dddffc3`
  - `78d0cd1c04d9126e30bd76c573a7e9d637385ecc5b77738d6d8eb199f7c36bb6`
  Les quatre empreintes correspondent exactement. Les fragments ont ensuite été consolidés, avec deux retouches de prudence exclusivement dans les textes après, puis le fichier complet relu sur GitHub et comparé à l'identique au contenu transmis.
- Chaque entrée possède avant, après, statut, motif individualisé et réserve explicite ou vide. Reformuler implique une différence ; conserver et reserve impliquent une égalité. Aucun champ extérieur à explain n'est proposé à la modification.
- Livraison complète dans `livraison.json` (blob Git `ec2db7b010074ffd7e99c46ca03f1cab5a92e69c`). Les fragments intermédiaires ont été retirés après consolidation.
- Pas de test du moteur ni de simulation : aucune modification du moteur ou de la progression ; intégration et tests globaux à la charge du coordinateur. Pas de nouvelle certification exhaustive du SEF : mission éditoriale, réserves préservées.

Branche `audit/v35-l14` vers `audit/v35-editorial`, PR brouillon uniquement. Aucune fusion ni mise en production.
