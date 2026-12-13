# BRIEF CODEX — Pack C — Vie du bac (lots 11 et 12)

Statut : **proposition, production non lancée**. Aucune action avant validation de Lucas.

## Objectif
Salissures, algues, débris, nourriture, et microfaune pour la loupe.

## Périmètre (extrait du registre, 35 entrées)

| id | catégorie | nom | taille (cm) | triangles LOD | texture | priorité | dépendances |
|---|---|---|---:|---|---|---|---|
| `micro_daphnia` | microfauna | Daphnie | 0.3 | 1500/600/200 | 512² | P2 | E-LOUPE, E-MICROFAUNE |
| `micro_artemia` | microfauna | Artémia adulte | 1.0 | 1500/600/200 | 512² | P2 | E-LOUPE, E-MICROFAUNE |
| `micro_copepod` | microfauna | Copépode et cyclope | 0.15 | 1500/600/200 | 512² | P2 | E-LOUPE, E-MICROFAUNE |
| `micro_ostracod` | microfauna | Ostracode | 0.1 | 1500/600/200 | 512² | P3 | E-LOUPE, E-MICROFAUNE |
| `micro_planaria` | microfauna | Planaire | 0.8 | 1500/600/200 | 512² | P3 | E-LOUPE, E-MICROFAUNE |
| `micro_hydra` | microfauna | Hydre | 1.0 | 1500/600/200 | 512² | P3 | E-LOUPE, E-MICROFAUNE |
| `micro_gammarus` | microfauna | Gammare / amphipode | 1.2 | 1500/600/200 | 512² | P3 | E-LOUPE, E-MICROFAUNE |
| `micro_physa` | microfauna | Physe | 1.0 | 1500/600/200 | 512² | P3 | E-LOUPE, E-MICROFAUNE |
| `micro_planorbis` | microfauna | Planorbe | 0.8 | 1500/600/200 | 512² | P3 | E-LOUPE, E-MICROFAUNE |
| `micro_sprites_atlas` | microfauna_sprites | Atlas de sprites pour les particules de plancton | 0 | — | 1 atlas 1024² (8 organismes × 3 poses) | P2 | E-MICROFAUNE |
| `food_pellet` | food | Granulé | 1 | 300/120/40 | 256² | P1 | E-NOURRITURE |
| `food_wafer` | food | Pastille de fond | 1 | 300/120/40 | 256² | P1 | E-NOURRITURE |
| `food_flake_cluster` | food | Amas de paillettes | 1 | 300/120/40 | 256² | P1 | E-NOURRITURE |
| `food_frozen_cube` | food | Cube de nourriture congelée (fond progressif) | 1 | 300/120/40 | 256² | P1 | E-NOURRITURE |
| `feces_strand` | organic | Déjection (2 variantes) | 0.5 | 120/50/20 | — | P2 | E-DEBRIS |
| `leaf_catappa` | organic | Feuille / cône morts — catappa | 8 | 400/160/60 | 512² (3 états de décomposition) | P2 | E-DEBRIS |
| `leaf_oak` | organic | Feuille / cône morts — oak | 8 | 400/160/60 | 512² (3 états de décomposition) | P2 | E-DEBRIS |
| `leaf_alder_cone` | organic | Feuille / cône morts — alder_cone | 8 | 400/160/60 | 512² (3 états de décomposition) | P2 | E-DEBRIS |
| `plant_debris_cards` | organic | Débris végétaux (cartes de feuilles en décomposition) | 3 | 200/80/30 | 512² | P2 | E-DEBRIS |
| `exuvia_shrimp` | organic | Mue de crevette | 3 | 800/320/100 | 256² translucide | P2 | E-DEBRIS |
| `shell_empty_conical` | organic | Coquille vide conique | 3 | 600/250/80 | 512² | P3 | E-DEBRIS |
| `shell_empty_round` | organic | Coquille vide ronde | 2 | 600/250/80 | 512² | P3 | E-DEBRIS |
| `skeleton_fish_tetra_like` | organic | Squelette de poisson (tetra_like) | 8 | 1500/600/200 | 512² | P3 | E-CADAVRE |
| `skeleton_fish_cichlid_like` | organic | Squelette de poisson (cichlid_like) | 8 | 1500/600/200 | 512² | P3 | E-CADAVRE |
| `skeleton_fish_elongate` | organic | Squelette de poisson (elongate) | 8 | 1500/600/200 | 512² | P3 | E-CADAVRE |
| `algae_hair_tuft` | algae | Touffe d’algue — hair | 4 | 800/320/100 | 512² (cartes alpha) | P1 | E-ALGUE |
| `algae_bba_tuft` | algae | Touffe d’algue — bba | 4 | 800/320/100 | 512² (cartes alpha) | P1 | E-ALGUE |
| `algae_staghorn_tuft` | algae | Touffe d’algue — staghorn | 4 | 800/320/100 | 512² (cartes alpha) | P1 | E-ALGUE |
| `algae_valonia` | algae | Algue bulle (Valonia) — marin | 3 | 500/200/60 | 512² | P3 | E-ALGUE |
| `grime_biofilm` | texture_overlay | Texture évolutive — grime_biofilm | 0 | — | 1024² tuilable, alpha + normale (KTX2) | P1 | E-GRIME |
| `grime_diatom_brown` | texture_overlay | Texture évolutive — grime_diatom_brown | 0 | — | 1024² tuilable, alpha + normale (KTX2) | P1 | E-GRIME |
| `grime_cyano_sheet` | texture_overlay | Texture évolutive — grime_cyano_sheet | 0 | — | 1024² tuilable, alpha + normale (KTX2) | P1 | E-GRIME |
| `grime_green_spot_glass` | texture_overlay | Texture évolutive — grime_green_spot_glass | 0 | — | 1024² tuilable, alpha + normale (KTX2) | P1 | E-GRIME |
| `grime_limescale` | texture_overlay | Texture évolutive — grime_limescale | 0 | — | 1024² tuilable, alpha + normale (KTX2) | P1 | E-GRIME |
| `grime_mulm_substrate` | texture_overlay | Texture évolutive — grime_mulm_substrate | 0 | — | 1024² tuilable, alpha + normale (KTX2) | P1 | E-GRIME |

## Règles propres à ce pack
- **Priorité** : textures évolutives `grime_*`, touffes d’algues, nourriture.
- Algues : cartes alpha **cutout** (pas de blending), 3 à 6 quads croisés.
- Textures évolutives : tuilables 1024², sans couture visible, alpha = opacité maximale.
- Microfaune : **1 LOD seulement**, 1500 triangles, atlas de sprites 1024² séparé ; rendu normal par sprites.
- Squelettes de poissons : **P3 et optionnels** ; ne pas produire avant accord.
- Mues et coquilles vides : réalistes et fines (translucidité), pas de gore.

## Ce que fait Claude Code
Claude Code fournit : rendu des états d’algues/biofilm/mulm, débris, caméra macro, sprites de population.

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
