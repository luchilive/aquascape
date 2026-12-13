# BRIEF CODEX — Pack A1 — Reproduction et croissance (lot 8)

Statut : **proposition, production non lancée**. Aucune action avant validation de Lucas.

## Objectif
Rendre visible ce que la simulation fait déjà : pontes, nids, larves, juvéniles, femelles gravides, crevettes grainées.

## Périmètre (extrait du registre, 33 entrées)

| id | catégorie | nom | taille (cm) | triangles LOD | texture | priorité | dépendances |
|---|---|---|---:|---|---|---|---|
| `egg_clear` | egg | Œuf pélagique / dispersé (translucide) | 0.15 | 80/32/12 | atlas embryon 256² (3 stades) | P1 | E-OEUF |
| `egg_adhesive_leaf` | egg | Grappe d’œufs adhésifs sur feuille | 0.2 | 600/250/80 | atlas embryon partagé | P1 | E-OEUF |
| `egg_clutch_cave_s` | egg | Ponte en grotte / sur support (petite) | 3 | 1200/500/150 | atlas embryon partagé | P1 | E-OEUF, E-GARDE |
| `egg_clutch_cave_m` | egg | Ponte en grotte / sur support (moyenne) | 3 | 1200/500/150 | atlas embryon partagé | P1 | E-OEUF, E-GARDE |
| `egg_clutch_cave_l` | egg | Ponte en grotte / sur support (grande) | 3 | 1200/500/150 | atlas embryon partagé | P1 | E-OEUF, E-GARDE |
| `bubble_nest_s` | nest | Nid de bulles (petit) | 6 | 1500/600/200 | bulles : matériau transmissif sans texture | P1 | E-NID |
| `bubble_nest_m` | nest | Nid de bulles (moyen) | 6 | 1500/600/200 | bulles : matériau transmissif sans texture | P1 | E-NID |
| `bubble_nest_l` | nest | Nid de bulles (grand) | 6 | 1500/600/200 | bulles : matériau transmissif sans texture | P1 | E-NID |
| `berry_eggs` | egg | Œufs de crevette sous l’abdomen (3 stades) | 0.4 | 500/200/60 | atlas 3 couleurs 256² | P1 | E-BERRY |
| `egg_capsules_nerite` | egg | Capsules d’œufs de néritine (décalcomanie) | 0.15 | 40/16/8 | 1 carte 256² | P3 | E-OEUF |
| `larva_yolksac_s` | larva | Larve à sac vitellin (1 mm) | 0.1 | 300/120/40 | 1 texture 256² | P1 | E-LARVE |
| `larva_yolksac_m` | larva | Larve à sac vitellin (3 mm) | 0.3 | 300/120/40 | 1 texture 256² | P1 | E-LARVE |
| `larva_yolksac_l` | larva | Larve à sac vitellin (6 mm) | 0.6 | 300/120/40 | 1 texture 256² | P1 | E-LARVE |
| `fry_characin` | fish_juvenile | Juvénile — famille characin (Tétras (néon, cardinal, nez rouge…)) | 1.5 | 1500/600/200 | 512² partagée, pigmentation par uniforme | P1 | E-JUV |
| `fry_cyprinid` | fish_juvenile | Juvénile — famille cyprinid (Danios, rasboras, barbus, poisson rouge) | 1.5 | 1500/600/200 | 512² partagée, pigmentation par uniforme | P1 | E-JUV |
| `fry_livebearer` | fish_juvenile | Juvénile — famille livebearer (Guppy, molly, platy, xipho) | 1.5 | 1500/600/200 | 512² partagée, pigmentation par uniforme | P1 | E-JUV |
| `fry_cichlid` | fish_juvenile | Juvénile — famille cichlid (Cichlidés (scalaire, discus, apisto…)) | 1.5 | 1500/600/200 | 512² partagée, pigmentation par uniforme | P1 | E-JUV |
| `fry_catfish` | fish_juvenile | Juvénile — famille catfish (Corydoras, ancistrus, loches) | 1.5 | 1500/600/200 | 512² partagée, pigmentation par uniforme | P1 | E-JUV |
| `fry_anabantoid` | fish_juvenile | Juvénile — famille anabantoid (Combattant, gouramis) | 1.5 | 1500/600/200 | 512² partagée, pigmentation par uniforme | P1 | E-JUV |
| `fry_pomacentrid` | fish_juvenile | Juvénile — famille pomacentrid (Poisson-clown, demoiselles) | 1.5 | 1500/600/200 | 512² partagée, pigmentation par uniforme | P1 | E-JUV |
| `fry_goby_blenny` | fish_juvenile | Juvénile — famille goby_blenny (Gobies, blennies, mandarin) | 1.5 | 1500/600/200 | 512² partagée, pigmentation par uniforme | P1 | E-JUV |
| `fry_marine_generic` | fish_juvenile | Juvénile — famille marine_generic (Autres marins (chirurgiens, labres…)) | 1.5 | 1500/600/200 | 512² partagée, pigmentation par uniforme | P1 | E-JUV |
| `retrofit_gravid_guppy-f` | fish_retrofit | Cible morphologique « gravide » sur guppy-f | 0 | — | — | P2 | E-GRAVIDE |
| `retrofit_gravid_molly-f` | fish_retrofit | Cible morphologique « gravide » sur molly-f | 0 | — | — | P2 | E-GRAVIDE |
| `retrofit_gravid_platy-f` | fish_retrofit | Cible morphologique « gravide » sur platy-f | 0 | — | — | P2 | E-GRAVIDE |
| `retrofit_gravid_xipho-f` | fish_retrofit | Cible morphologique « gravide » sur xipho-f | 0 | — | — | P2 | E-GRAVIDE |
| `retrofit_gravid_betta-f` | fish_retrofit | Cible morphologique « gravide » sur betta-f | 0 | — | — | P2 | E-GRAVIDE |
| `retrofit_gravid_gourami_miel-f` | fish_retrofit | Cible morphologique « gravide » sur gourami_miel-f | 0 | — | — | P2 | E-GRAVIDE |
| `retrofit_gravid_ramirezi-f` | fish_retrofit | Cible morphologique « gravide » sur ramirezi-f | 0 | — | — | P2 | E-GRAVIDE |
| `retrofit_gravid_apisto-f` | fish_retrofit | Cible morphologique « gravide » sur apisto-f | 0 | — | — | P2 | E-GRAVIDE |
| `retrofit_gravid_pelvicachromis-f` | fish_retrofit | Cible morphologique « gravide » sur pelvicachromis-f | 0 | — | — | P2 | E-GRAVIDE |
| `retrofit_throat_labidochromis` | fish_retrofit | Gorge dilatée (incubation buccale) — labidochromis | 11 | — | — | P2 | E-GRAVIDE |
| `retrofit_throat_kauderni` | fish_retrofit | Gorge dilatée (incubation buccale) — apogon de Banggai | 8 | — | — | P2 | E-GRAVIDE |

## Règles propres à ce pack
- Les juvéniles sont **par famille** (9 familles), jamais par espèce : silhouette commune, la pigmentation vient du moteur.
- Mêmes 19 os et 8 clips que les adultes ; proportions juvéniles (tête 25–30 % de la longueur).
- Œufs : 3 stades via un atlas partagé 256² ; aucune géométrie par stade.
- Nid de bulles : matériau transmissif, pas de texture.
- Les rétrofits (gravide, gorge dilatée) sont des **morph targets** ajoutés aux modèles existants sans modifier leur géométrie de base ; livrer les fichiers modifiés complets avec nouveau `sha256`, ne rien casser.
- Aucun modèle de juvénile pour invertébrés (développement direct : le modèle adulte à l’échelle est correct).

## Ce que fait Claude Code
Claude Code (Pack 0) fournit : rendu des pontes/œufs, juvéniles, lecture des morph targets. Tant qu’ils ne sont pas livrés, tu livres sans intégration.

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
