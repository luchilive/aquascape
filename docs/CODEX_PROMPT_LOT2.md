# Prompt Codex — lot 2 : décor, plantes, sol, récif

Tu continues le pipeline d'assets d'AquaScape (dépôt luchilive/aquascape, base : commit `7202542` de `main`). Le lot poissons est livré et intégré (atlas PNG-8 + `fish.json`, `tools/assets/render_fish.py`, `build.mjs`, `atlas.ts`, `SHIPPED_ATLASES`, galerie `/?assets`). Réutilise exactement la même chaîne : Blender orthographique → pixels indexés sur la palette commune `tools/assets/palette.json` → atlas + JSON, reproductible par `npm run assets`, avec repli procédural si l'atlas est absent. Ne modifie ni la simulation ni le gameplay.

## Style
Pixel art 3D cinématographique : lumière du haut-gauche à travers l'eau, ombre propre dégradée sur 3 à 4 teintes, contour sombre discret, aucune lissure, aucun dégradé continu, alpha binaire. Cohérent avec les poissons déjà livrés (échelle : 1 pixel d'art = environ 1 cm sur le bac). Ambiance de référence : bac amazonien planté, eau légèrement ambrée.

## Catégories à livrer (ids EXACTS du code, `src/data/materials.ts`)
1. **Roches** (`hardscape`) : `dragon`, `limestone`, `seiryu`, `lava`, `slate`, `liverock`, `dryrock`. 3 à 4 variantes de forme par id, 3 tailles (size 1, 2, 3 = petit, moyen, grand), arêtes et strates propres à chaque roche (seiryu = veines blanches, dragon = ocre craquelé, lava = poreuse noire, liverock = calcaire rose-violet encroûté).
2. **Bois et racines** : `mopani` (bicolore), `mangrove` (racines aériennes ramifiées), `driftwood` (bois flotté lisse). 3 variantes chacun, 3 tailles.
3. **Plantes d'eau douce** : `anubias`, `javafern`, `crypto`, `sword`, `vallisneria`, `ludwigia`, `cabomba`, `rotala`, `eleocharis`. Pour chacune : 3 stades de croissance (jeune, mature, dense), 6 images d'ondulation en boucle (courant faible), point d'ancrage au pied. Les tiges (`ludwigia`, `cabomba`, `rotala`) en segments empilables.
4. **Macroalgues marines** : `chaeto`, `caulerpa`, mêmes spécifications.
5. **Sols** (`substrate`) : `quartz`, `gravel`, `aquasoil`, `aragonite`, `coral` : tuiles de texture répétables 32×32, 4 variantes chacune, plus une bande de bord avant avec relief et petits cailloux.
6. **Coraux et invertébrés** (nouveaux, pour le récif ; sans mécanique pour l'instant, rendu seulement) : corail mou (champignon, `zoanthus`), LPS (`euphyllia` avec 6 images polypes qui bougent), SPS branchu (`acropora`), `anemone` (6 images), `gorgonian`. Chaque corail 3 tailles + variante ouverte / rétractée.
7. **Petite faune** (nouveaux) : crevette `neocaridina` rouge et `amano` (marche + nage, 6 images chacune), escargot `nerite` (2 poses), bernard-l'hermite.
8. **Équipements** : filtre externe, chauffage, pompe de brassage, diffuseur CO2, écumeur, osmolateur, distributeur : sprites 1 pose + éventuelle animation de bulles.
9. **Décor de fond** : 3 fonds en 960×540 (amazonien sombre, nature japonaise claire, récif bleu profond) avec 3 plans parallaxe séparés (loin, milieu, proche) pour que le moteur puisse décaler les plans.
10. **Poissons en plus** (si le temps le permet, après le reste) : 10 espèces d'eau douce et 10 de mer, mêmes spécifications que le lot 1.

## Contraintes techniques
- Même format `<category>.json` + `<category>.png`, mêmes champs (x, y, w, h, cx, cy, paletteIndices), padding 1, PNG-8. Une catégorie = un atlas, pour que le chargement reste progressif.
- Palette commune : si tu dois l'étendre (verts, ocres, roses de corail), ajoute des teintes sans toucher aux indices existants, et mets à jour `atlas.test.ts`.
- Poids total de tous les atlas : moins de 2 Mo.
- Chaque catégorie s'ajoute à `SHIPPED_ATLASES` seulement quand elle est livrée et validée visuellement ; fournis aussi la galerie de contrôle (`/?assets`) mise à jour avec planches PNG.
- Licences : modèles 100 % originaux, aucune ressource tierce ; documente les sources dans `tools/assets/README.md`.
- Tests : `npm test` et `npm run build` doivent passer.

## Livraison
Dans cet ordre, un lot à la fois, avec une planche de contrôle à valider avant le suivant : (A) roches + bois, (B) plantes eau douce, (C) sols, (D) coraux + macroalgues, (E) faune, (F) équipements, (G) fonds, (H) poissons en plus. Pour chaque lot : un patch `git format-patch` rebasé sur le dernier `main`, l'archive des sources, les planches PNG, et la liste des fichiers ajoutés. Ne remplace aucun fichier existant en dehors de `src/render/atlas*`, `tools/assets/*`, `public/assets/sprites/*`, `README.md`, `package.json`. Si l'intégration dans le moteur de rendu (`src/render/props.ts`, `fishsprite.ts`) est nécessaire, décris les changements en fin de rapport plutôt que de les écrire : c'est Claude Code qui les intègre.
