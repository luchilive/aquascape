# BRIEF CODEX — Pack F — Contre-expertise et reprise (lot 16)

Statut : **proposition, production non lancée**. Aucune action avant validation de Lucas.

## Objectif
Revue visuelle de tous les modèles livrés avec la grille de `CONTRATS_TECHNIQUES_CAMPAGNE_3.md` §8, puis reprise ciblée.

## Périmètre (extrait du registre, 21 entrées)

| id | catégorie | nom | taille (cm) | triangles LOD | texture | priorité | dépendances |
|---|---|---|---:|---|---|---|---|
| `rework_tex2048_ancistrus` | fish_retrofit | Texture 2048² pour grand poisson — ancistrus | 0 | — | baseColor/normal/ORM 2048² (KTX2) | P1 | E-LOD-TEX |
| `rework_tex2048_angel` | fish_retrofit | Texture 2048² pour grand poisson — angel | 0 | — | baseColor/normal/ORM 2048² (KTX2) | P1 | E-LOD-TEX |
| `rework_tex2048_discus` | fish_retrofit | Texture 2048² pour grand poisson — discus | 0 | — | baseColor/normal/ORM 2048² (KTX2) | P1 | E-LOD-TEX |
| `rework_tex2048_piranha` | fish_retrofit | Texture 2048² pour grand poisson — piranha | 0 | — | baseColor/normal/ORM 2048² (KTX2) | P1 | E-LOD-TEX |
| `rework_tex2048_oscar` | fish_retrofit | Texture 2048² pour grand poisson — oscar | 0 | — | baseColor/normal/ORM 2048² (KTX2) | P1 | E-LOD-TEX |
| `rework_tex2048_xipho-m` | fish_retrofit | Texture 2048² pour grand poisson — xipho-m | 0 | — | baseColor/normal/ORM 2048² (KTX2) | P1 | E-LOD-TEX |
| `rework_tex2048_xipho-f` | fish_retrofit | Texture 2048² pour grand poisson — xipho-f | 0 | — | baseColor/normal/ORM 2048² (KTX2) | P1 | E-LOD-TEX |
| `rework_tex2048_molly-m` | fish_retrofit | Texture 2048² pour grand poisson — molly-m | 0 | — | baseColor/normal/ORM 2048² (KTX2) | P1 | E-LOD-TEX |
| `rework_tex2048_molly-f` | fish_retrofit | Texture 2048² pour grand poisson — molly-f | 0 | — | baseColor/normal/ORM 2048² (KTX2) | P1 | E-LOD-TEX |
| `rework_tex2048_poisson_rouge` | fish_retrofit | Texture 2048² pour grand poisson — poisson_rouge | 0 | — | baseColor/normal/ORM 2048² (KTX2) | P1 | E-LOD-TEX |
| `rework_tex2048_labidochromis` | fish_retrofit | Texture 2048² pour grand poisson — labidochromis | 0 | — | baseColor/normal/ORM 2048² (KTX2) | P1 | E-LOD-TEX |
| `rework_tex2048_pangio` | fish_retrofit | Texture 2048² pour grand poisson — pangio | 0 | — | baseColor/normal/ORM 2048² (KTX2) | P1 | E-LOD-TEX |
| `rework_tex2048_blenny_fasciatus` | fish_retrofit | Texture 2048² pour grand poisson — blenny_fasciatus | 0 | — | baseColor/normal/ORM 2048² (KTX2) | P1 | E-LOD-TEX |
| `rework_tex2048_halichoeres` | fish_retrofit | Texture 2048² pour grand poisson — halichoeres | 0 | — | baseColor/normal/ORM 2048² (KTX2) | P1 | E-LOD-TEX |
| `rework_tex2048_yellowtang` | fish_retrofit | Texture 2048² pour grand poisson — yellowtang | 0 | — | baseColor/normal/ORM 2048² (KTX2) | P1 | E-LOD-TEX |
| `rework_tex2048_bluetang` | fish_retrofit | Texture 2048² pour grand poisson — bluetang | 0 | — | baseColor/normal/ORM 2048² (KTX2) | P1 | E-LOD-TEX |
| `review_fish` | audit | Contre-expertise visuelle — Poissons (55 dossiers) | 0 | — | — | P1 | E-PLANCHE |
| `review_invert` | audit | Contre-expertise visuelle — Invertébrés (12) | 0 | — | — | P1 | E-PLANCHE |
| `review_coral` | audit | Contre-expertise visuelle — Coraux (8 groupes) | 0 | — | — | P1 | E-PLANCHE |
| `review_plant` | audit | Contre-expertise visuelle — Plantes (11 espèces × 3 stades) | 0 | — | — | P1 | E-PLANCHE |
| `review_hardscape` | audit | Contre-expertise visuelle — Roches et bois (10 matières) | 0 | — | — | P1 | E-PLANCHE |

## Règles propres à ce pack
- **Ne modifie aucun modèle pendant la revue.** Produis d’abord le rapport : un verdict par modèle (bloquant / à reprendre / acceptable / très bon), avec captures aux 3 distances.
- Priorité de revue : poissons ≥ 15 cm, crevettes, escargots, coraux, racines, poissons à nageoires opaques.
- Propose, sans l’exécuter, la reprise des textures 2048² pour les 16 grands poissons ; confirme visuellement le besoin.
- Vérifie aussi les écarts de contrat relevés par l’audit (`AUDIT_MODELES_3D_ACTUELS.md` §8).
- Produis des planches de présentation lisibles par Lucas (grille, fond neutre, échelle).

## Ce que fait Claude Code
Claude Code fournit : outil de revue visuelle (planche) si nécessaire.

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
