# Lot 1 — Amazonie communautaire (validé par Lucas)

**Dépôt** : luchilive/aquascape, branche `proto-3d`. Contrat technique : celui du **néon bleu validé** (`tools/models/README.md`, `public/models/neon/manifest.json`) — mêmes axes (+Y haut, +Z avant), 1 unité = 1 cm, armature à 19 os, 8 clips (`swim_slow, swim_fast, idle_hover, turn_left, turn_right, eat, sick, dead`, boucles 2 s à 24 i/s), 3 LOD, KTX2 + Meshopt, masque de variation dans l'alpha ORM, un matériau alpha MASK. Réutilise `create_neon.py` / `neon_textures.py` comme base de pipeline.

Le néon a été jugé « plus que valide » : **même niveau d'exigence**. Un poisson à la fois, rendus regardés et critiqués, honnêteté sur les faiblesses. Ne touche que `public/models/*` et `tools/models/*`. Aucune ressource tierce, aucun service payant.

## Poissons (6 espèces, 7 fichiers)
Fichiers : `fish_<genre>-<espèce>_lodN.glb` + `manifest.json` par id du jeu. Longueur adulte en cm (corps sans nageoires étirées) et silhouette du moteur procédural comme base seulement.

### cardinal — Tétra cardinal (Paracheirodon axelrodi)
- longueur adulte : 4.5 cm
- `Look` du moteur : `{ hgt: 0.2, belly: 0.5, head: 0.5, back: 0.46, tail: std(), dors: { a: 0.45, b: 0.62, h: 0.1 }, anal: { a: 0.55, b: 0.78, h: 0.08 }`

### rasbora — Rasbora arlequin (Trigonostigma heteromorpha)
- longueur adulte : 4.5 cm
- `Look` du moteur : `{ hgt: 0.3, belly: 0.5, head: 0.4, back: 0.5, tail: std(), dors: { a: 0.4, b: 0.55, h: 0.12 }, anal: { a: 0.55, b: 0.75, h: 0.08 }`

### cory — Corydoras bronzé (Corydoras aeneus)
- longueur adulte : 7 cm
- `Look` du moteur : `{ hgt: 0.34, belly: 0.4, head: 0.35, back: 0.6, flat: true, barbels: true, tail: std('trunc'), dors: { a: 0.32, b: 0.5, h: 0.2 }, pelv: { a: 0.45, h: 0.13 }`

### guppy — Guppy (mâle et femelle) (Poecilia reticulata)
- longueur adulte : 5 cm
- `Look` du moteur : `{ hgt: 0.22, belly: 0.45, head: 0.4, back: 0.45, tail: { type: 'fan', len: 0.34, span: 0.3 }, dors: { a: 0.5, b: 0.68, h: 0.14 }`

### angel — Scalaire (Pterophyllum scalare)
- longueur adulte : 12 cm
- `Look` du moteur : `{ hgt: 0.95, belly: 0.5, head: 0.7, back: 0.5, tail: { type: 'fan', len: 0.25, span: 0.5 }, dors: { a: 0.35, b: 0.8, h: 0.75, sail: true }, anal: { a: 0.4, b: 0.85, h: 0.65 }, pelv: { a: 0.35, h: 0.8, long: true }`

### ancistrus — Ancistrus (Ancistrus cirrhosus)
- longueur adulte : 12 cm
- `Look` du moteur : `{ hgt: 0.2, belly: 0.3, head: 0.3, back: 0.65, flat: true, barbels: true, tail: std('trunc'), dors: { a: 0.3, b: 0.5, h: 0.22, sail: true }, pelv: { a: 0.4, h: 0.12 }`

Particularités : **guppy** = deux fichiers (`guppy-m` grande caudale à motifs variables, `guppy-f` plus grosse, robe discrète). **cory** et **ancistrus** : poissons de fond, barbillons, plaques osseuses (cory), bouche ventouse et excroissances de la tête (ancistrus mâle), pas de nageoire adipeuse mal placée. **angel** : nageoires dorsale/anale très hautes et fines, filaments pelviens, barres verticales.

## Plantes (5)
Ids du jeu : `vallisneria` (herbe), `crypto` (rosette, *Cryptocoryne wendtii*), `sword` (rosette, épée amazone), `anubias` (épiphyte), `javafern` (épiphyte, fougère de Java). 3 stades chacune : `young`, `mature`, `dense`. Feuilles à double face, translucidité, nervures, légère variation par instance (courbure, hauteur). Hauteurs : voir `PLANTS` dans `src/data/materials.ts` (`startH` → `maxH`).
Budget : ≤ 1 500 triangles par plante `mature` LOD0, 3 LOD, alpha MASK, textures KTX2. Pour les plantes, pas de squelette de poisson : prévoir un petit squelette ou des animations de balancement par os (3 à 5 os) pour le courant.

## Décor (2)
Rocher `seiryu` et racine `mopani`, formes 0, tailles 1 à 3, à partir des `.blend` du lot A (`authoring-models/props/`) : relief réel, normal map, UV complètes, matériaux PBR. (La roche `dragon` du pilote est déjà couverte par l'ancien lot ; confirmer ce qui est réellement livré.)

## Livrables et arrêt
Par poisson : trois LOD, planche 4 vues × 2 fonds, GIF des 8 clips, rapport chiffré (triangles, poids, mémoire GPU, draw calls ; vise **moins de 14 appels de dessin par poisson**, fusionne les meshes statiques quand c'est possible). Rapport global honnête (faiblesses, non-vérifié). **Arrête-toi après le lot 1 et attends la validation** ; ne produis rien d'autre.

## Descriptions visuelles de référence (recherche ChatGPT V2/V3, NON validées)
Ces descriptions sont des indications d'apparence ; elles ne remplacent ni les photos de référence ni l'anatomie réelle. Si elles contredisent la biologie réelle, signale-le plutôt que de les suivre. Tailles : celles du jeu (`species.ts`, `materials.ts`), pas de ce tableau.

- **cardinal** — Cardinalis (Paracheirodon axelrodi) : Rouge ventral presque sur toute longueur, bande bleue
- **rasbora** — Rasbora arlequin (Trigonostigma heteromorpha) : Triangle noir sur flanc cuivré
- **cory** — Corydoras bronze (Corydoras aeneus (syn. historique)) : Reflets bronze, plaques osseuses, barbilles
- **guppy** — Guppy (Poecilia reticulata) : Dimorphisme, grandes caudales des variétés, motifs distincts
- **angel** — Scalaire (Pterophyllum scalare) : Corps comprimé haut, nageoires triangulaires
- **ancistrus** — Ancistrus (Ancistrus spp. (identité à préciser)) : Ventouse, plaques, excroissances mâle
- **vallisneria** — Vallisnérie (Vallisneria spiralis) : Feuilles rubanées, arrière-plan, ombrage
- **anubias** — Anubias nana (Anubias barteri var. nana) : Fixer sur roche ou bois ; feuilles épaisses ovales ; ne pas enterrer rhizome
- **crypto** — Cryptocoryne wendtii (Cryptocoryne wendtii) : Rosette, feuilles gaufrées, fonte possible
- **sword** — Échinodore (Echinodorus grisebachii) : Rosette, nutrition racinaire, grandes feuilles
- **javafern** — Fougère de Java (Microsorum pteropus (nom horticole)) : Rhizome hors sol, feuilles lancéolées
- **seiryu** — Pierre Seiryu : Gris bleuté, angles francs, fissures et veines blanches, relief stratifié.
- **mopani** — Mopani : Nœuds massifs, alternance brun foncé et blond, rainures profondes, bouts usés.
