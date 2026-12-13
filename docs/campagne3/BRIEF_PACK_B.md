# BRIEF CODEX — Pack B — Flore (lot 10)

Statut : **proposition, production non lancée**. Aucune action avant validation de Lucas.

## Objectif
17 plantes et un cultivar, avec stades, tapis et flottantes instanciés.

## Périmètre (extrait du registre, 18 entrées)

| id | catégorie | nom | taille (cm) | triangles LOD | texture | priorité | dépendances |
|---|---|---|---:|---|---|---|---|
| `plant_bucephalandra` | plant | Bucephalandra spp. | 12 | 6000/2500/800 | 1024² partagée entre stades et LOD | P1 | E-FLORE |
| `plant_taxiphyllum_barbieri` | plant | Taxiphyllum barbieri | 6 | 2500/1000/300 | 1024² partagée entre stades et LOD | P1 | E-FLORE, E-MOUSSE |
| `plant_vesicularia_montagnei` | plant | Vesicularia montagnei | 6 | 2500/1000/300 | 1024² partagée entre stades et LOD | P1 | E-FLORE, E-MOUSSE |
| `plant_riccia_fluitans` | plant | Riccia fluitans | 3 | 2500/1000/300 | 1024² partagée entre stades et LOD | P2 | E-FLORE, E-FLOTTANTE |
| `plant_monte_carlo` | plant | Micranthemum tweediei ‘Monte Carlo’ | 4 | 2500/1000/300 | 1024² partagée entre stades et LOD | P1 | E-FLORE, E-TAPIS |
| `plant_hemianthus_callitrichoides` | plant | Hemianthus callitrichoides | 4 | 2500/1000/300 | 1024² partagée entre stades et LOD | P1 | E-FLORE, E-TAPIS |
| `plant_glossostigma` | plant | Glossostigma elatinoides | 4 | 2500/1000/300 | 1024² partagée entre stades et LOD | P1 | E-FLORE, E-TAPIS |
| `plant_staurogyne_repens` | plant | Staurogyne repens | 4 | 2500/1000/300 | 1024² partagée entre stades et LOD | P1 | E-FLORE, E-TAPIS |
| `plant_alternanthera_reineckii` | plant | Alternanthera reineckii | 35 | 6000/2500/800 | 1024² partagée entre stades et LOD | P1 | E-FLORE |
| `plant_limnophila_sessiliflora` | plant | Limnophila sessiliflora | 35 | 6000/2500/800 | 1024² partagée entre stades et LOD | P1 | E-FLORE |
| `plant_hygrophila_polysperma` | plant | Hygrophila polysperma | 35 | 6000/2500/800 | 1024² partagée entre stades et LOD | P2 | E-FLORE |
| `plant_nymphaea_lotus` | plant | Nymphaea lotus | 30 | 6000/2500/800 | 1024² partagée entre stades et LOD | P2 | E-FLORE |
| `plant_ceratophyllum_demersum` | plant | Ceratophyllum demersum | 35 | 6000/2500/800 | 1024² partagée entre stades et LOD | P1 | E-FLORE |
| `plant_pistia_stratiotes` | plant | Pistia stratiotes | 3 | 2500/1000/300 | 1024² partagée entre stades et LOD | P2 | E-FLORE, E-FLOTTANTE |
| `plant_salvinia_natans` | plant | Salvinia natans | 3 | 2500/1000/300 | 1024² partagée entre stades et LOD | P2 | E-FLORE, E-FLOTTANTE |
| `plant_limnobium_laevigatum` | plant | Limnobium laevigatum | 3 | 2500/1000/300 | 1024² partagée entre stades et LOD | P2 | E-FLORE, E-FLOTTANTE |
| `plant_lemna_minor` | plant | Lemna minor | 3 | 2500/1000/300 | 1024² partagée entre stades et LOD | P2 | E-FLORE, E-FLOTTANTE |
| `variant_javafern_trident` | plant_variant | Microsorum pteropus ‘Trident’ (cultivar de la fougère de Java) | 25 | 5000/2000/700 | réutilise la texture de `javafern` | P3 | E-FLORE |

## Règles propres à ce pack
- Trois stades `young/mature/dense` ; patch de 6 à 12 feuilles pour tapis et flottantes.
- **Taxiphyllum** et **Vesicularia** : une géométrie, deux jeux de textures.
- Attributs de sommet : R balancement, G jeunes pousses, B hauteur.
- *Pistia stratiotes* : **ne pas produire** tant que Lucas n’a pas tranché (liste de l’Union des EEE) ; idem *Limnobium laevigatum* et *Hygrophila polysperma* tant que le statut n’est pas vérifié (voir `PLAN_CAMPAGNE_3.md` §2).
- Livre en priorité les P1 : Bucephalandra, mousses, Riccia, Monte Carlo, HC, Glossostigma, Staurogyne, Alternanthera, Limnophila.

## Ce que fait Claude Code
Claude Code fournit : entrées `plants.ts`, instanciation des tapis et flottantes, couverture de surface.

## Règles communes (toutes obligatoires)
- Tu travailles **uniquement** dans `public/models/` (livraison) et `tools/models/` (sources). Tu ne touches ni à `src/`, ni à `docs/`.
- Contrats : `docs/CODEX_PROMPT_3D.md`, `docs/PROMPT_CODEX_CAMPAGNE_2.md`, `docs/CONTRAT_INVERTEBRES_CORAUX.md`, **`docs/CONTRATS_TECHNIQUES_CAMPAGNE_3.md`** (prioritaire pour les nouvelles familles).
- Format : GLB + Meshopt + KTX2, 1 unité = 1 cm, +Y haut, +Z avant, un fichier par LOD, `manifest.json` complet avec empreintes `sha256`.
- **Photos de référence** : cherche des références réelles pour chaque élément (photo, schéma scientifique) ; consigne la source (titre, auteur, licence) dans le manifeste (`provenance`). Ne copie aucune texture ni image protégée.
- **Aucun coefficient scientifique inventé.** Si une dimension, une couleur ou un comportement n'est pas sourcé, étiquette-le « paramètre de conception ».
- Les estimations de poids et de triangles du registre sont des **cibles** ; si tu les dépasses, signale-le dans le rapport au lieu de forcer.
- **Qualité avant quantité** : si un élément n'atteint pas la qualité attendue, livre moins et dis-le. Ne déclare rien « terminé » sans preuve : validation glTF, manifeste, planche de présentation (3 distances, vue de face/profil/dessus), rapport des écarts.
- Livraison : une archive par lot + `SHA256SUMS` + `LIVRAISON.md` listant ce qui est fait, ce qui ne l'est pas, les écarts au contrat, les points à vérifier par Claude Code dans le jeu.
- Tu n'inventes pas d'espèces ni d'identifiants : tu utilises exactement les `id` du registre `docs/REGISTRE_ASSETS_CAMPAGNE_3.json`.
- Rien n'est lancé tant que Lucas n'a pas validé le plan (`docs/PLAN_CAMPAGNE_3.md`).

## Ordre de livraison conseillé
1. Un **pilote** de 1 à 3 éléments P1 avec planche, pour validation avant le reste.
2. Le reste des P1 par lots de 5 à 10.
3. Les P2 puis P3 seulement si Lucas valide.
