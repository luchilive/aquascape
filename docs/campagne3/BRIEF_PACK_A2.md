# BRIEF CODEX — Pack A2 — Variétés (lot 9)

Statut : **proposition, production non lancée**. Aucune action avant validation de Lucas.

## Objectif
Variétés d’élevage par **variation de texture ou de morph target** ; nouvelle géométrie seulement pour les formes réellement différentes (queues du combattant, corps du poisson rouge).

## Périmètre (extrait du registre, 29 entrées)

| id | catégorie | nom | taille (cm) | triangles LOD | texture | priorité | dépendances |
|---|---|---|---:|---|---|---|---|
| `variant_guppy_m_cobra` | variant_texture | Guppy mâle — cobra | 5 | — | baseColor 1024² + masque ORM | P2 | E-VARIETE |
| `variant_guppy_m_mosaique` | variant_texture | Guppy mâle — mosaique | 5 | — | baseColor 1024² + masque ORM | P2 | E-VARIETE |
| `variant_guppy_m_tuxedo` | variant_texture | Guppy mâle — tuxedo | 5 | — | baseColor 1024² + masque ORM | P2 | E-VARIETE |
| `variant_guppy_m_albinos` | variant_texture | Guppy mâle — albinos | 5 | — | baseColor 1024² + masque ORM | P2 | E-VARIETE |
| `variant_guppy_m_full_red` | variant_texture | Guppy mâle — full_red | 5 | — | baseColor 1024² + masque ORM | P2 | E-VARIETE |
| `variant_guppy_m_blue_grass` | variant_texture | Guppy mâle — blue_grass | 5 | — | baseColor 1024² + masque ORM | P2 | E-VARIETE |
| `variant_guppy_f_sauvage_gris` | variant_texture | Guppy femelle — sauvage_gris | 5 | — | baseColor 1024² | P3 | E-VARIETE |
| `variant_guppy_f_albinos` | variant_texture | Guppy femelle — albinos | 5 | — | baseColor 1024² | P3 | E-VARIETE |
| `variant_guppy_f_full_red` | variant_texture | Guppy femelle — full_red | 5 | — | baseColor 1024² | P3 | E-VARIETE |
| `variant_betta_tail_halfmoon` | variant_mesh | Combattant — queue halfmoon | 6 | 1800/700/250 | masque de nageoire partagé | P2 | E-VARIETE |
| `variant_betta_tail_plakat` | variant_mesh | Combattant — queue plakat | 6 | 1800/700/250 | masque de nageoire partagé | P2 | E-VARIETE |
| `variant_betta_tail_crowntail` | variant_mesh | Combattant — queue crowntail | 6 | 1800/700/250 | masque de nageoire partagé | P2 | E-VARIETE |
| `variant_betta_dumbo` | variant_mesh | Combattant — « dumbo » (pectorales géantes) | 6 | 600/250/80 | — | P3 | E-VARIETE |
| `variant_betta_koi` | variant_texture | Combattant — koi (motif) | 6 | — | baseColor 1024² | P3 | E-VARIETE |
| `variant_discus_pigeon_blood` | variant_texture | Discus — pigeon_blood | 14 | — | baseColor 2048² (grand poisson) | P2 | E-VARIETE |
| `variant_discus_turquoise` | variant_texture | Discus — turquoise | 14 | — | baseColor 2048² (grand poisson) | P2 | E-VARIETE |
| `variant_discus_red_melon` | variant_texture | Discus — red_melon | 14 | — | baseColor 2048² (grand poisson) | P2 | E-VARIETE |
| `variant_discus_blue_diamond` | variant_texture | Discus — blue_diamond | 14 | — | baseColor 2048² (grand poisson) | P2 | E-VARIETE |
| `goldfish_comet` | fish | Poisson rouge comète | 24 | 8000/3000/1000 | 1024²→2048² | P2 | E-VARIETE |
| `goldfish_fantail` | fish | Poisson rouge fantail (corps court, queue double) | 16 | 8000/3000/1000 | 2048² | P2 | E-VARIETE |
| `goldfish_ranchu` | fish | Poisson rouge ranchu (sans dorsale, dos voûté) | 14 | 8000/3000/1000 | 2048² | P3 | E-VARIETE |
| `variant_goldfish_oranda_wen` | variant_morph | Oranda (capuchon « wen ») sur le fantail | 16 | — | morph target `wen` | P3 | E-VARIETE |
| `variant_goldfish_telescope` | variant_morph | Télescope (yeux saillants) sur le fantail | 16 | — | morph target `eyes_telescope` | P3 | E-VARIETE |
| `variant_neocaridina_yellow` | variant_texture | Neocaridina davidi — yellow | 3 | — | baseColor 512² (+ matériau translucide) | P2 | E-VARIETE |
| `variant_neocaridina_orange` | variant_texture | Neocaridina davidi — orange | 3 | — | baseColor 512² (+ matériau translucide) | P2 | E-VARIETE |
| `variant_neocaridina_blue_dream` | variant_texture | Neocaridina davidi — blue_dream | 3 | — | baseColor 512² (+ matériau translucide) | P2 | E-VARIETE |
| `variant_neocaridina_rili` | variant_texture | Neocaridina davidi — rili | 3 | — | baseColor 512² (+ matériau translucide) | P2 | E-VARIETE |
| `variant_neocaridina_chocolate` | variant_texture | Neocaridina davidi — chocolate | 3 | — | baseColor 512² (+ matériau translucide) | P2 | E-VARIETE |
| `variant_caridina_crystal_red` | variant_texture | Caridina cf. cantonensis — crystal red | 3 | — | baseColor 512² | P3 | E-VARIETE, E-ESPECE |

## Règles propres à ce pack
- Variante de texture = livrer la texture (pas de GLB) avec mêmes UV que le modèle de base.
- Variante de maillage (combattant) : mêmes noms d’os, mêmes clips, mêmes noms de sous-maillages.
- Poisson rouge : comète, fantail, ranchu = nouveaux modèles ; oranda (`wen`) et télescope (`eyes_telescope`) = morph targets sur le fantail.
- Pas de nouvelle espèce : ce sont des souches d’élevage ; ne les présente pas comme taxons.
- Welfare : les formes extrêmes doivent rester anatomiquement plausibles (pas de caricature) ; note dans le manifeste les limites connues (nage, vue).
- **Crystal red** : bloqué tant que la fiche d’espèce n’existe pas (voir `dependsOn: E-ESPECE`).

## Ce que fait Claude Code
Claude Code (Pack 0) fournit : génotype/héritage, application des textures par variété, lecture des morph targets.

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
