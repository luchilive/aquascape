# Assets Aquascape — poissons et lot A (roches / bois)

Le pipeline livre les poissons intégrés et le lot A : 7 roches, 3 bois, 111
sprites. Le lot A s’arrête à sa planche de validation, avant les plantes. Les
modèles sont 100 % originaux : maillages, cavités, veines, strates et branches
sont construits par les scripts ; aucune image, texture ou ressource tierce
n’est utilisée. Les SVG des scripts ne servent qu’aux légendes des planches.

Le lot A a été développé depuis main 17389a6 et livré rebasé sur main a169f9d.
Le moteur du jeu et la simulation ne sont
pas modifiés : les assets sont visibles dans la galerie ; leur branchement dans
le bac est délégué à Claude Code selon les instructions en fin de ce document.

## Régénérer

Prérequis : Node.js 24+, `npm ci`, Blender **4.5.x LTS** avec Eevee. Le rendu de
référence utilise Blender 4.5.9 arm64. Aucun paquet Python supplémentaire, aucune
dépendance runtime et aucun service externe ne sont nécessaires.

```sh
npm ci
# Linux / Blender déjà dans le PATH
npm run assets

# macOS, installation standard
BLENDER=/Applications/Blender.app/Contents/MacOS/Blender npm run assets

# Blender portable : donner le chemin de son exécutable avec BLENDER.
# Windows (PowerShell) :
# $env:BLENDER='C:\Program Files\Blender Foundation\Blender 4.5\blender.exe'
# npm run assets

npm test
npm run build
npm run dev -- --port 5173
# Ouvrir http://localhost:5173/?assets
```

Le script pilote `build-fish.mjs` puis `build-props.mjs`, qui lancent Blender
avec `blender -b -t 4 -P tools/assets/render_fish.py` ou `render_props.py`, puis
réduisent les rendus RGBA ×4 avec Sharp en nearest-neighbour. Le moteur Eevee exige
un contexte graphique utilisable même en mode headless ; sur un serveur Linux,
prévoir un pilote EGL/logiciel ou Xvfb. Les résultats peuvent varier d’un pixel
entre versions de Blender/pilotes : utiliser la même version pour les comparaisons.

```sh
# Aperçu limité : n’écrase jamais l’atlas livré complet.
npm run assets -- --only=neon,angel,clown,bluetang
# Lot A seul / aperçu limité de roches (ne remplace pas l’atlas livré) :
npm run assets -- --category=props
npm run assets -- --category=props --only=dragon,seiryu,mangrove
# Poissons seuls : npm run assets -- --category=fish
# Réassembler les rendus existants sans relancer Blender :
npm run assets -- --pack-only
```

Fichiers livrés : `public/assets/sprites/{fish,props}.{png,json}`. Un atlas par
catégorie. La commande par défaut reconstruit les deux catégories ; le budget
global inclut tous les PNG et JSON et reste strictement inférieur à 2 000 000 octets.
Fichiers intermédiaires ignorés par Git : `.asset-build/fish/` (rendus, manifest,
modèles `.blend` éditables avec animation des nageoires), `.asset-build/qa/`
(`fish-contact.png`, `fish-poses.png`, `props-all.png`, `props-water.png`,
`props-light.png`). `.asset-build/props/` contient les 37 modèles `.blend` et
les 111 rendus du lot A. Les modèles se reconstruisent entièrement
à partir du script ; les fichiers `.blend` ne sont pas requis à l’exécution.

## Modélisation et pixels

- Caméra orthographique de profil ; nez vers +X, face visible vers −Y, Z vertical.
- Corps volumique à sections, nageoires épaisses articulées, yeux et barbillons
  en géométrie. Les bandes, ocelles et motifs sont attribués aux faces du modèle.
- Éclairage commun : grande source en haut à gauche, remplissage froid à droite.
  Un shader cel à trois niveaux conserve une lecture simple des volumes.
- Six poses de nage avec queue et pectorales mobiles ; cadrage identique entre
  poses. La pose morte retourne verticalement le rendu 3D autour de son ancrage.
  Le calque ich ajoute des points blancs déterministes, limités à la silhouette.
- `palette.json` contient 64 couleurs opaques, dont les 48 couleurs initiales
  conservées dans le même ordre. Les 16 ajouts sont des gris, ocres, bruns et
  roses corallines désaturés. L’index PNG 0 est transparent ;
  les indices 1–64 correspondent aux couleurs du fichier dans l’ordre. Le noir
  de contour possède donc sa propre entrée opaque, distincte de la transparence.
- Chaque poisson est quantifié vers un sous-ensemble déclaré de 24 couleurs au
  maximum, sans dithering, avec alpha 0 ou 255. Le contour externe est une
  dilatation à quatre voisins de 1 pixel, dans le cadre prévu.
- Les PNG-8 sont encodés explicitement (zlib, CRC32) pour préserver les indices de
  palette que les encodeurs à palette automatique réordonnent parfois.
- Packing déterministe en étagères, marges transparentes de 1 pixel sur chaque
  côté, dimensions puissance de deux ≤2048. La largeur des cadres est celle du
  brief, contour inclus. Tous les atlas et JSON sont contrôlés ensemble sous 2 Mo.

## Contrat de l’atlas

`assets[id][variant][frame]` contient `x,y,w,h,cx,cy,bodyWidth,paletteIndices`.
Les coordonnées sont en pixels d’art ; `(cx,cy)` désigne le centre du corps à
hauteur d’œil, dans le cadre. `bodyWidth` préserve la longueur physique utilisée
par le rendu existant, distincte de la largeur incluant queue et contour.

Variantes : `default`, `default-dead`, `default-sick`. Le guppy utilise `m`, `f`,
`m-dead`, `f-dead`, `m-sick`, `f-sick`. Les calques suivent exactement les six
poses ; une variante inconnue n’est jamais remplacée silencieusement par une
autre. `getFrame(category,id,variant,frame)` retourne `undefined` si nécessaire.

Le préchargement attend le JSON et son PNG avant d’activer le bouton de départ.
Une panne ou un fichier invalide laisse démarrer avec les dessins procéduraux.
L’animation réutilise la phase existante (six images par tour). Placement et
agrandissement sont entiers dans le canvas basse résolution. Les poissons atlas
gardent un profil horizontal : l’inclinaison continue du rendu procédural n’est
pas appliquée afin de garder des pixels carrés. Le miroir horizontal reste actif.
La teinte varie légèrement par individu en conservant les tons neutres.

Le service worker précache JSON et PNG, et inclut leurs octets dans sa version,
y compris lors d’une modification portant uniquement sur les assets.

## Revue et limites

Les yeux, les rayons de nageoires trop fins, la queue du guppy mâle et les
proportions du discus ont été ajustés après examen des planches. Les formes sont
volontairement stylisées. À 22 pixels, le néon, le cardinal, le rasbora et le guppy
perdent les détails fins des nageoires ; une taille supérieure permettrait plus
de richesse. L’ancistrus reste très sombre. Les nageoires sont opaques pour
respecter l’alpha binaire demandé. L’aspect final reste à valider avant le lot
hardscape ; il ne constitue pas encore une validation artistique de tous les lots.

`atlas.test.ts` contrôle les identifiants des catégories de `SHIPPED_ATLASES`,
le nombre de poses, les deux sexes, les palettes, les PNG-8, les pixels d’alpha,
les marges, le mouvement réel, les calques ich et les pannes de chargement.
Les définitions HARDSCAPE, PLANTS et EQUIPMENT sont déjà reliées à ce contrôle :
ajouter leur catégorie à `SHIPPED_ATLASES` lors de la livraison correspondante.
La catégorie `props` y figure après revue des trois planches indexées. La galerie
existante parcourt cette liste et affiche automatiquement toutes les variantes
du lot A ; aucun changement de son fichier hors périmètre n’est nécessaire.


## Lot A — contrat des tailles et variantes

Les 10 identifiants sont exactement ceux de `HARDSCAPE`. Les roches ont quatre
formes (0–3), les bois trois (0–2). Chaque forme est fournie en `small`, `medium`,
`large` ; les clés sont `small-0`, `medium-0`, `large-0`, etc. Chaque liste contient
une image statique. Les dimensions du cadre sont `w_cm + 6`, `h_cm + 6` : une
marge de 3 pixels permet le contour sans rogner la silhouette. L’échelle de
référence du modèle est d’environ un pixel par centimètre.

| Identifiants | Tailles de gameplay conservées | Petite taille graphique ajoutée |
| --- | --- | --- |
| dragon, limestone, seiryu, lava, liverock, mopani | small, medium, large dans l’ordre du code | aucune |
| slate, dryrock, mangrove, driftwood | index 0 → medium, index 1 → large | 60 % des dimensions de l’index 0, arrondies au cm |

Le calcul est dérivé de `src/data/materials.ts` à chaque génération, sans modifier
ce fichier ni créer un choix de taille dans le jeu. Le pied `(cx,cy)` est le
centre horizontal du cadre, sur la dernière ligne opaque de la silhouette
indexée. Le miroir reste une opération de rendu ; aucune copie miroir n’est
stockée. Le helper `hardscapeVariant` conserve les dimensions des index existants
et sélectionne `seed modulo 4` (roche) ou `seed modulo 3` (bois).

La vue est orthographique avec légère plongée pour révéler les surfaces. Source
chaude en haut à gauche, remplissage froid doux ; shader cel à quatre niveaux.
Les creux sont creusés par booléens 3D, les veines seiryu sont projetées par
raycast sur le maillage, les ardoises sont des plaques épaisses superposées,
les incrustations roses sont des volumes continus et les bois des tubes effilés.
Le cadre reste constant pour une taille, quelle que soit sa forme.

Les PNG passent tous par le même `pixels.mjs` que les poissons : réduction ×4
par nearest-neighbour, seuil alpha, palette indexée stable, contour de 1 pixel,
padding de 1 pixel par côté. Le quantificateur reste limité à 24 couleurs par
cadre, même après extension de la palette. Les poissons gardent leurs couleurs :
seuls les slots inutilisés de la palette et leur déclaration s’allongent.

### Vérification et limites artistiques

Les planches damier, eau profonde (#0a3a52) et eau claire (#1a6f8a) ont été revues.
Les silhouettes trop proches du premier essai ont été corrigées. Les plus petites
pierres dragon et laves perdent une partie des cavités, conséquence de l’échelle
16–20 pixels ; les formes moyennes et grandes les montrent mieux. L’ardoise et
la lave restent sombres, avec leur contour plus discret sur le fond profond.
Les variantes de bois flotté sont volontairement proches : trois branches
horizontales polies, aux courbes différentes. La validation utilisateur précède
le démarrage du lot B.

### Intégration moteur à effectuer par Claude Code

Ce patch ne modifie aucun fichier de gameplay, `props.ts`, `fishsprite.ts` ou
`view.ts`. Le chargement, la galerie et le précache générique fonctionnent avec
`props.png/json`, mais le bac conserve pour l’instant son rendu procédural.

`src/render/atlas-props.ts` fournit :

- `hardscapeVariant(id, sizeIndex, seed)` : clé stable et dimensions existantes ;
- `getHardscapeFrame(id, sizeIndex, seed)` : cadre ou `undefined` pour repli ;
- `drawHardscapeAtlas(ctx, id, sizeIndex, seed, x, y, pixelsPerCm, flip)` : dessin
  au pied, pixels entiers, miroir et conservation de l’alpha du contexte. Retourne
  `false` sans changer le contexte quand aucun atlas n’est disponible.

Dans `TankView.drawItems` (`src/render/view.ts`, bloc roches / bois), conserver
l’ombre, l’overlay d’algues, les hitboxes et la sélection. Importer
`drawHardscapeAtlas`, puis appeler à la place du bloc `drawImage` actuel :

```ts
const drawn = drawHardscapeAtlas(c, it.def, it.size, it.seed, sx, sy, ppc, it.flip);
if (!drawn) {
  // Bloc procédural actuel : hardSprite(...) puis son drawImage inchangé.
}
```

Déplacer le calcul `hardSprite(...)` dans ce repli, pour ne pas générer une
texture procédurale quand le cadre existe. Ne pas étirer un cadre d’atlas via
le rectangle destination actuel : ce redimensionnement fractionnaire annulerait
les pixels carrés et l’ancrage. Le helper applique directement la transformation
du canvas basse résolution et arrondit l’échelle à un entier. Aucun changement
n’est nécessaire dans `fishsprite.ts` ou les données de placement.
