# Lot pilote 3D — brief de lancement pour Codex

**Dépôt** : luchilive/aquascape, branche `proto-3d` (ne pas toucher `main`). Lis d'abord `PROMPT_GLB.md` (même dossier, = `docs/CODEX_PROMPT_3D.md`) : c'est le cahier des charges technique complet. Ce brief précise **le contenu exact du lot pilote**.

## Références visuelles (dossier `refs/`)
- `scene-reference-3d.png` : le prototype 3D actuel (procédural, volontairement basique) — c'est le **niveau à dépasser**, pas à imiter.
- `comparaison-rendus.jpg` : les 4 niveaux de pixel appliqués par le moteur. Direction retenue : **pixel très fin** (presque invisible), donc textures nettes et non pixélisées.
- `ancien-lot-poissons-2d.png` : l'ancien lot 2D (suspendu), uniquement pour les palettes d'espèces.

## Contenu du lot pilote (strict, rien d'autre)
**Poissons (5)** — ids du code, longueur adulte en cm (1 unité = 1 cm, corps sans nageoires étirées) :
### neon — Néon bleu (Paracheirodon innesi)
- longueur adulte : 3.5 cm
- données de forme du moteur (`Look`) : `{ hgt: 0.2, belly: 0.5, head: 0.5, back: 0.46, tail: std(), dors: { a: 0.45, b: 0.62, h: 0.1 }, anal: { a: 0.6, b: 0.78, h: 0.08 }, cols: { top: '#3d5a78', mid: '#9fb7c8', low: '#e9f0f3', fin: 'rgba(210,225,235,0.55)' }, pat: [{ t: 'hstripe', y: -0.02, w: 0.1, c: '#19e6ff', a: 0.12, b: 0.97 }, { t: 'rear', c: '#e02631', a: 0.5, y: 0.1 }] }`

### angel — Scalaire (Pterophyllum scalare)
- longueur adulte : 12 cm
- données de forme du moteur (`Look`) : `{ hgt: 0.95, belly: 0.5, head: 0.7, back: 0.5, tail: { type: 'fan', len: 0.25, span: 0.5 }, dors: { a: 0.35, b: 0.8, h: 0.75, sail: true }, anal: { a: 0.4, b: 0.85, h: 0.65 }, pelv: { a: 0.35, h: 0.8, long: true }, cols: { top: '#aab4bc', mid: '#d4dadd', low: '#f1f3f2', fin: 'rgba(230,235,240,0.45)', eye: '#c0372c' }, pat: [{ t: 'bars', xs: [0.28, 0.5, 0.72], w: 0.065, c: '#15181e', o: 'full' }] }`

### discus — Discus (Symphysodon aequifasciatus)
- longueur adulte : 17 cm
- données de forme du moteur (`Look`) : `{ hgt: 0.98, belly: 0.5, head: 0.2, back: 0.5, tail: { type: 'round', len: 0.1, span: 0.4 }, dors: { a: 0.2, b: 0.9, h: 0.22 }, anal: { a: 0.35, b: 0.9, h: 0.22 }, cols: { top: '#b6551f', mid: '#d9772b', low: '#eca25a', fin: 'rgba(220,100,40,0.55)', eye: '#d02820' }, pat: [{ t: 'bars', xs: [0.15, 0.32, 0.48, 0.64, 0.8], w: 0.03, c: '#2f9fb8', o: 'soft' }] }`

### clown — Poisson-clown ocellaris (Amphiprion ocellaris)
- longueur adulte : 8 cm
- données de forme du moteur (`Look`) : `{ hgt: 0.44, belly: 0.45, head: 0.25, back: 0.5, tail: { type: 'round', len: 0.2, span: 0.3 }, dors: { a: 0.2, b: 0.8, h: 0.17 }, anal: { a: 0.62, b: 0.85, h: 0.1 }, pelv: { a: 0.4, h: 0.1 }, cols: { top: '#e8651c', mid: '#f27d22', low: '#f7a040', fin: 'rgba(245,120,30,0.8)', eye: '#101010' }, pat: [{ t: 'bars', xs: [0.22, 0.58, 0.95], w: 0.075, c: '#f6f6f2', o: 'edge' }] }`

### guppy — Guppy (Poecilia reticulata)
- longueur adulte : 5 cm
- données de forme du moteur (`Look`) : `{ hgt: 0.22, belly: 0.45, head: 0.4, back: 0.45, tail: { type: 'fan', len: 0.34, span: 0.3 }, dors: { a: 0.5, b: 0.68, h: 0.14 }, cols: { top: '#7a8a6a', mid: '#b9c4a8', low: '#eef0e0', fin: 'rgba(255,140,60,0.7)' }, pat: [{ t: 'spots', n: 4, c: '#2a2a2a', r: 0.035, a: 0.55, b: 0.85 }] }`

> Le combattant (Betta) cité dans le prompt n'existe pas dans le jeu : il est remplacé par le **guppy** (`guppy`, mâle à grande queue, motifs variables).
> Les valeurs `Look` ci-dessus sont les proportions utilisées aujourd'hui par le moteur procédural : respecte-les comme base de silhouette, mais l'anatomie, les écailles, les yeux et les nageoires doivent être modélisés pour de vrai.

**Plantes (3)** : `vallisneria` (herbe, 20 à 80 cm), `rotala` (tige, 12 à 40 cm), `anubias` (épiphyte, 6 à 14 cm). 3 stades chacune : `young`, `mature`, `dense`.
**Roches (2)** : `seiryu`, `dragon`, forme 0, tailles 1 à 3. Partir des `.blend` du lot A (`authoring-models/props/`, archive `aquascape-lot-a-sources.zip`) et les améliorer (relief réel, normal map), pas les refaire de zéro.
**Bois (1)** : `mopani`, forme 0, tailles 1 à 3 (même base).

## Ce que je (Claude Code) intègre ensuite
Chargement GLB dans `src/proto/fish3d.ts` et `scape.ts` avec repli procédural, instanciation par individu simulé, module des couleurs par le masque de variation. Je ne modifie que `src/proto/*` ; toi seulement `public/models/*` et `tools/models/*`.

## Livrables attendus (dans cet ordre)
1. **Tableau d'analyse des modèles Blender existants** (voir §0 du prompt), vérifié sur les fichiers réels.
2. Un **seul poisson d'abord** : le néon bleu, tous LOD, planche de contrôle (4 vues + GIF de nage). **Arrêt et attente de validation** avant les 4 autres.
3. Puis les 4 autres poissons, puis plantes, roches, bois.
4. Rapport chiffré (triangles, poids, validation gltf-validator) et patch `git format-patch` sur `proto-3d`.

## Critères de rejet (je renverrai le lot sans l'intégrer)
Plastique plat, nageoires en carton, œil mort, contour noir, silhouette non reconnaissable à distance, dépassement des budgets de triangles ou de poids, anatomie fausse (nageoire mal placée, queue fausse).
