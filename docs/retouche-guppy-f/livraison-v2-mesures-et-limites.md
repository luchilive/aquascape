# Guppy femelle - retouche proposée à validation

Seul guppy-f est retouché. Aucun modèle mâle, néon ou autre asset modifié. Pas de patch global du dépôt.

## Référence et proportions retenues

Photographie de JacKit, femelle de la planche : [Poecilia reticulata male female](https://commons.wikimedia.org/wiki/File:Poecilia_reticulata_male_female.JPG), image native 778 × 836 px. Lecture manuelle du contour corporel, nageoires exclues. Repères image : museau (702,521), attache caudale (233,620), dos (507,508), ventre (540,655). La hauteur est projetée perpendiculairement à l’axe museau-attache.

Longueur projetée ≈ 479.3 px ; hauteur corporelle ≈ 150.6 px ; H/L ≈ 0.314. Incertitude de lecture et perspective : ordre de grandeur ±0,02 à ±0,03, pas un intervalle statistique ni une mesure biologique de population.

La largeur corporelle ne peut pas être mesurée sur cette seule vue latérale. E/L = 0,18 est une hypothèse de modélisation, explicitement non présentée comme une mesure de la photo. Elle augmente la largeur d’environ 12,5 % au LOD0/1, en gardant une section ovale verticale proche de l’originale.

Cible H/L = 0,34 : abdomen de femelle adulte plus marqué, proche de la borne haute de la lecture photographique et de la demande de Lucas. La correction principale est la répartition des volumes : maximum à un tiers de longueur, pas une simple mise à l’échelle globale. La tête et les yeux originaux sont conservés.

## Mesures réelles dans Three.js

| Version | LOD | Corps L × H × E (cm) | H/L | E/L | Triangles | Appels |
|---|---:|---|---:|---:|---:|---:|
| avant | 0 | 5.000 × 1.514 × 0.800 | 0.303 | 0.160 | 2536 | 11 |
| avant | 1 | 5.000 × 1.514 × 0.800 | 0.303 | 0.160 | 1026 | 11 |
| avant | 2 | 5.000 × 1.514 × 0.761 | 0.303 | 0.152 | 342 | 11 |
| apres | 0 | 5.000 × 1.700 × 0.900 | 0.340 | 0.180 | 2536 | 11 |
| apres | 1 | 5.000 × 1.700 × 0.900 | 0.340 | 0.180 | 1026 | 11 |
| apres | 2 | 5.000 × 1.700 × 0.869 | 0.340 | 0.174 | 382 | 11 |

Le maximum de hauteur passe de 41,7 % à 33,3 % de la longueur depuis le museau. Deux anneaux supplémentaires ont été ajoutés autour du ventre au LOD2 (+40 triangles) pour limiter son aspect anguleux.

La portion postérieure fine (hauteur de section ≤ 0,50 cm, critère de contrôle géométrique) passe d’environ 0.515 à 0.231 cm au LOD0. L’attache de la caudale est élargie ; son bord extérieur, sa longueur et son envergure restent conservés. Le point d’attache reste à 5 cm du museau : c’est la longue portion effilée qui est réduite. Ce seuil ne constitue pas une définition anatomique du pédoncule.

## Contrat et contrôles

Trois GLB + manifeste : **337173 octets**, sous 400000. GLB seuls : 332636 octets. Triangles : 2536 / 1026 / 382, sous 3000 / 1200 / 400. 19 os, mêmes noms et ordre ; mêmes noms de nœuds, meshes et clips. Huit clips, deux secondes, 24 i/s ; noms, canaux et temps d’animation vérifiés. Écart maximal de rotation au LOD0 : un pas de quantification (≈ 3,05e-5), LOD1/2 identiques.

Payloads KTX2 strictement identiques à la version initiale ; robe, tache gravidique et matière conservées. Anale en éventail et caudale courte conservées, avec adaptation des raccords au corps. Les normales de surface sont recalculées avec la nouvelle géométrie.

0 erreur gltf-validator ; 42 avertissements connus de MIME KTX2 et de nœuds skinnés non racines, comme le pipeline précédent. Validation KTX2 stricte réussie. Chargement réel des six GLB avant/après dans Three.js 187, 13 poses par clip et LOD après retouche, clone indépendant de 19 os vérifié.

## Comparatifs et limites

Planches profil, trois-quarts et face : pose au repos, même caméra orthographique, lumière, échelle et origine pour avant/après et les trois LOD. L’aperçu rassemble les trois vues du LOD0, avant à gauche et après à droite. Ces rendus isolés diffèrent de l’éclairage et du post-traitement du jeu.

L’épaisseur reste une estimation de volume. Le LOD2 reste plus facetté et son épaisseur mesurée est légèrement inférieure à la cible à cause de sa section polygonale. Les écailles, les petites bouches et la translucence MASK gardent les limites du lot validé ; elles n’ont pas été refaites ici. Aucune variation de gestation ou de gameplay n’est ajoutée.

Livraison de remplacement : uniquement les trois GLB et le manifeste dans public/models/guppy-f/. Les sources modifiées restent celles de ce modèle. Arrêt après cette proposition ; validation de Lucas avant toute suite.

---
## Décision artistique (Lucas, 2026-12-10)
Guppy femelle v2 **validé** après examen en bac (`?guppys=10`, captures dans `docs/captures-guppy-bac/`). Aucune retouche demandée.
