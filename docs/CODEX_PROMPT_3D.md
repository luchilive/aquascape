# Prompt Codex — bibliothèque de modèles 3D temps réel (GLB)

Tu produis des modèles pour AquaScape (dépôt luchilive/aquascape, branche `proto-3d`). **Le pipeline 2D (atlas pixel) est suspendu** : ne génère plus de sprites. Tu livres des modèles glTF 2.0 binaires (`.glb`) lisibles directement par Three.js, plus les sources Blender. Ne modifie ni la simulation ni le code de rendu : décris les besoins d'intégration en fin de rapport.

## 0. Analyse des modèles Blender existants (à compléter par toi)

| Existant | État | Décision |
|---|---|---|
| 37 `.blend` roches/bois (lot A, `authoring-models/props/`) | Générés par script, bien structurés ; conçus pour un rendu orthographique pixel (détails simplifiés, textures procédurales d'atlas) | **Améliorer** : réutiliser les scripts et formes, exporter en GLB, ajouter relief réel (sculpt/displacement baké en normal map), textures PBR. Pas de refonte totale |
| Poissons (`render_fish.py`, 15 espèces, corps procédural) | Silhouettes et palettes correctes, pas de squelette, nageoires fusionnées au corps | **Refaire** : anatomie propre, nageoires séparées et animables, armature, textures peintes |
| Plantes | Aucun modèle 3D (sprites procéduraux seulement) | **Manquant** : à créer |
| Sols, coraux, invertébrés, matériel, bacs | Absents | **Manquants** |

Livre d'abord ce tableau rempli et vérifié par ouverture des fichiers (poly count réel, présence d'UV, d'armature, d'animations) avant toute production.

## 1. Direction artistique

Naturel, détaillé, légèrement stylisé, cinématographique. Anatomie crédible (proportions réelles de l'espèce, ligne latérale, écailles lisibles, yeux avec cornée et reflet, nageoires translucides avec rayons visibles). Interdits : look Minecraft, cubes, gros pixels, contours noirs, effet autocollant, plastique uniforme. Les textures sont **non pixélisées** : le pixel art est un post-traitement du moteur, pas du modèle. Couleurs fidèles à l'espèce, variations individuelles possibles par masques (voir §6).

## 2. Lot pilote (à livrer en premier, aucune production de masse avant validation)

1. Poissons : néon bleu (`Paracheirodon innesi`), scalaire (`Pterophyllum scalare`), discus, poisson-clown (`Amphiprion ocellaris`), combattant (`Betta splendens`).
2. Plantes : vallisnérie, rotala, anubias.
3. Roches : seiryu, dragon. 4. Bois : mopani.

Mieux vaut 5 poissons magnifiques que 50 médiocres.

## 3. Format et nommage

- Un fichier `.glb` par asset et par LOD : `fish_paracheirodon-innesi_lod0.glb`, `_lod1`, `_lod2`.
- Minuscules, tirets, aucun espace. Ids espèces = ids du code (`src/data`). Plantes : `plant_<id>_<stade>_lod0.glb` (stades `young`, `mature`, `dense`). Roches : `rock_<id>_<forme>_<taille>_lod0.glb`.
- Dans le fichier : un nœud racine nommé comme le fichier ; maillages `body`, `fin_dorsal`, `fin_caudal`, `fin_anal`, `fin_pelvic_l/r`, `fin_pectoral_l/r`, `eye_l/r`, `gill_l/r`, `mouth` ; armature `armature`.
- Manifeste `manifest.json` : id, catégorie, longueur adulte en cm, LOD, nombre de triangles, matériaux, animations, source `.blend`, licence.

## 4. Unités, axes, origines

- **1 unité = 1 cm**, taille adulte réelle de l'espèce (néon ≈ 3,5 ; scalaire ≈ 15 de long, 25 de haut avec nageoires).
- glTF standard : **Y vers le haut, +Z vers l'avant du modèle** ; le poisson regarde vers **+Z**, dos vers +Y. Export Blender avec « +Y Up ».
- Origine : poissons = centre de masse, à mi-corps ; plantes, roches, bois = **centre de la base au contact du sol** ; échelle appliquée (1,1,1), rotations appliquées.

## 5. Budgets de complexité

| Catégorie | LOD0 | LOD1 | LOD2 |
|---|---|---|---|
| Petit poisson (< 6 cm) | 3 000 tri | 1 200 | 400 |
| Poisson moyen/grand | 8 000 tri | 3 000 | 1 000 |
| Plante isolée | 6 000 | 2 500 | 800 |
| Roche / bois | 10 000 | 4 000 | 1 200 |
| Corail | 12 000 | 5 000 | 1 500 |

Scène cible : ≤ 1,5 M de triangles visibles au total en 4K. Les touffes d'herbe et carpets sont des **cartes alpha instanciables**, pas de la géométrie dense.

## 6. Textures et matériaux (PBR métal/rugosité)

- Un matériau principal par asset (max. 3). Textures **2048 px** poissons grands/roches, **1024 px** petits poissons/plantes, **512 px** LOD2. Formats sources PNG ; livraison **KTX2** (Basis) en plus, ou WebP si KTX2 impossible.
- Cartes : `baseColor`, `normal`, `ORM` (occlusion/rugosité/métal en un canal packé), `emissive` seulement si nécessaire (néon, bioluminescence).
- Poissons : alpha **masqué** pour nageoires translucides (pas de blend complexe) ; iridescence/reflets par `KHR_materials_iridescence` ou par bandes de couleur peintes ; **masque de variation** dans un canal dédié pour que le moteur module motifs/couleurs par individu (mâle/femelle, stress, maladie).
- Plantes : transmission de lumière simulée par couleur de bord plus claire ; `KHR_materials_*` limités à `emissive_strength`, `iridescence`, `transmission` (ce dernier uniquement sur les verres).
- Aucune texture 8k, aucun matériau à plus de 4 textures.

## 7. Squelette et animation

- Poissons : armature de 8 à 14 os en chaîne (tête → queue), + un os par nageoire principale et un par rayon pour les grandes nageoires (scalaire, combattant). Poids propres, pas de déformation du crâne.
- Animations (clips en boucle, 24 i/s, noms exacts) : `swim_slow`, `swim_fast`, `idle_hover`, `turn_left`, `turn_right`, `eat`, `sick` (nage molle, nageoires pliées), `dead`. Les nageoires animent **indépendamment** (pectorales sculling, caudale, dorsale ondulante).
- Plantes : os de balancement racine → pointe (3 à 5 os par tige) ou shape keys ; clip `sway_gentle` en boucle. Le moteur peut aussi animer par shader : fournis un canal de couleur sommet (R = poids de balancement, 0 à la base, 1 à la pointe).
- Coraux/anémones : `sway`, `open`, `closed`.

## 8. Optimisation et export

- Maillages sans n-gones, normales cohérentes, UV sans chevauchement (hors symétries déclarées), pas d'enveloppes cachées, pas de faces internes.
- Export glTF 2.0 binaire, compression **meshopt** (ou Draco), textures référencées en KTX2, un seul `.glb` par LOD. Poids cible : ≤ 400 Ko par poisson tous LOD confondus.
- Pas de caméras, pas de lumières, pas de courbes, pas de modificateurs non appliqués.

## 9. Validation (obligatoire avant livraison)

1. `gltf-validator` : 0 erreur, 0 avertissement bloquant.
2. Chargement dans Three.js (`GLTFLoader` + `MeshoptDecoder` + `KTX2Loader`), capture d'écran : fond neutre, fond bleu eau, vue de face/profil/3-quarts/dessus, avec lumière type du haut.
3. Planche de contrôle : tous les LOD côte à côte, silhouette réelle de l'espèce en référence, clips d'animation en GIF.
4. Rapport chiffré : triangles par LOD, taille de fichier, mémoire texture.
5. Critère de rejet : toute apparence de plastique plat, nageoire épaisse comme du carton, œil mort, contour noir, ou silhouette qui ne se reconnaît pas à 3 mètres d'écran.

## 10. Conditions d'intégration (côté Claude Code)

- Chargement progressif : LOD0 proche, LOD1/2 par distance ; un asset = un chargement paresseux avec repli procédural.
- Les poissons sont des **instances clonées** du GLB (`SkeletonUtils.clone`), jamais du maillage fusionné ; la couleur individuelle passe par le masque de variation.
- Les ids du manifeste doivent exister dans `src/data` ; ajoute dans le rapport tout id manquant.
- Les fichiers vont dans `public/models/` ; les sources `.blend` et scripts dans `tools/models/`. Ne remplace aucun fichier existant.

## 11. Livraison

Par lot : (1) tableau d'analyse §0 ; (2) GLB + manifeste ; (3) planche de contrôle ; (4) sources `.blend` + scripts ; (5) patch `git format-patch` rebasé sur `proto-3d`, limité à `public/models/*`, `tools/models/*`. Un lot à la fois ; le lot suivant ne démarre qu'après ma validation visuelle.

### Bibliothèque complète (plus tard, après validation du pilote)
Poissons d'eau douce et marins, crevettes, escargots, crabes, invertébrés, plantes, mousses, macroalgues, coraux, anémones, roches, racines, bois, sables, graviers, substrats, filtres, pompes, chauffages, éclairages, écumeurs, tuyauterie, bacs, meubles, décantations, accessoires.
