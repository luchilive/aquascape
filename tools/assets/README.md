# Assets Aquascape — checkpoint poissons

Ce premier lot s’arrête aux poissons pour permettre la validation de la planche
avant de produire les roches, plantes, équipements et décors. Aucun sprite de ces
catégories suivantes n’est remplacé à ce stade.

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

Le script lance `blender -b -t 4 -P tools/assets/render_fish.py -- ...`, puis
réduit les rendus RGBA ×4 avec Sharp en nearest-neighbour. Le moteur Eevee exige
un contexte graphique utilisable même en mode headless ; sur un serveur Linux,
prévoir un pilote EGL/logiciel ou Xvfb. Les résultats peuvent varier d’un pixel
entre versions de Blender/pilotes : utiliser la même version pour les comparaisons.

```sh
# Aperçu limité : n’écrase jamais l’atlas livré complet.
npm run assets -- --only=neon,angel,clown,bluetang
# Réassembler les rendus existants sans relancer Blender :
npm run assets -- --pack-only
```

Fichiers livrés : `public/assets/sprites/fish.png` et `fish.json`.
Fichiers intermédiaires ignorés par Git : `.asset-build/fish/` (rendus, manifest,
modèles `.blend` éditables avec animation des nageoires), `.asset-build/qa/`
(`fish-contact.png`, `fish-poses.png`). Les modèles se reconstruisent entièrement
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
- `palette.json` contient 48 couleurs opaques. L’index PNG 0 est transparent ;
  les indices 1–48 correspondent aux couleurs du fichier dans l’ordre. Le noir
  de contour possède donc sa propre entrée opaque, distincte de la transparence.
- Chaque poisson est quantifié vers un sous-ensemble déclaré de 24 couleurs au
  maximum, sans dithering, avec alpha 0 ou 255. Le contour externe est une
  dilatation à quatre voisins de 1 pixel, dans le cadre prévu.
- Les PNG-8 sont encodés explicitement (zlib, CRC32) pour préserver les indices de
  palette que les encodeurs à palette automatique réordonnent parfois.
- Packing déterministe en étagères, marges transparentes de 1 pixel sur chaque
  côté, dimensions puissance de deux ≤2048. La largeur des cadres est celle du
  brief, contour inclus. L’atlas final et tous ses JSON sont contrôlés sous 1,5 Mo.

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
