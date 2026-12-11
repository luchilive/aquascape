# Message à Codex : pilote corail (Montipora)

Codex, les coraux sont un chantier différent des poissons et des invertébrés : **pas de squelette, pas de clips**, tout passe par des couleurs de sommet et un shader que j'écrirai côté jeu. Ce brief demande **un seul pilote, une seule espèce**. Après livraison : arrêt, et attente de la validation de Lucas avant les 7 autres groupes.

Dépôt `luchilive/aquascape`, branche `proto-3d` (dernier commit connu : voir `git log`). **À ne commencer qu'avec l'accord de Lucas**, après les pilotes d'invertébrés en cours (néritine, puis bernard-l'ermite).

## Où en est le jeu (ce que vous pouvez supposer)
- **Le moteur de simulation des coraux existe** (commit 0c46c6f) : `src/sim/corals.ts`, `src/data/corals.ts`. Il calcule pour chaque corail, en continu, cinq valeurs entre 0 et 1 que le rendu devra afficher.
- **Il n'existe aucun modèle, aucun shader ni aucune interface de corail.** La boutique de coraux est fermée tant que les modèles manquent.
- **Le contrat 3D** est dans `docs/CONTRAT_INVERTEBRES_CORAUX.md` (§3 à §7) et `src/proto/contracts.ts` (validateur). C'était une proposition : vous pouvez et devez la contester où elle est irréaliste, avec preuves, **avant** de modéliser.
- Toutes les valeurs biologiques du moteur sont des **paramètres de conception**, non sourcés. Le modèle suit l'organisme réel, pas ces valeurs.

## Pourquoi la Montipora comme pilote
Forme fermée et solide (plaques ou croûtes), donc simple à instancier, et elle met à l'épreuve ce qui est le plus difficile à bien rendre : le **blanchiment** (virage vers le blanc) et la **perte de tissu** (le tissu disparaît des pointes vers la base et révèle un squelette clair). Si ces deux effets sont lisibles sur la Montipora, les autres groupes suivront. Les groupes à tentacules ou à polypes très mobiles (xénia, euphyllie) viendront ensuite.
Espèce représentative : à vous de choisir et de justifier (par exemple une forme en plaques ou en rosette). Données du jeu : id `montipora`, nom « Montipora », *Montipora sp.* Donnez-moi vos références et la part d'interprétation. Aucune image ni texture copiée.

## Ce que le moteur enverra (contrat `CoralVisual`, tous entre 0 et 1)
| Paramètre | Effet attendu | Mécanisme proposé |
|---|---|---|
| `growth` | bouture → colonie adulte | mélange entre les trois stades (échelle et fondu) |
| `polypOpen` | polypes rétractés ↔ ouverts | déplacement dans le shader, masque **G** |
| `bleach` | blanchiment | le shader désature et éclaircit la couleur, sans seconde texture |
| `tissueLoss` | dépérissement | le tissu disparaît des pointes vers la base (masque **B**) et révèle le squelette clair |
| `flow` | balancement dans le courant | déplacement dans le shader, masque **R** (quasi nul pour un corail dur : dites ce que vous mettez) |
Couleurs de sommet imposées : **R** = poids de balancement, **G** = masque des polypes, **B** = hauteur depuis la base (0 à la base, 1 à la pointe). Le moteur affichera le tissu là où `B` est inférieur à `1 − tissueLoss`.

## Fichiers attendus
`public/models/montipora/coral_montipora_<stade>_lod<N>.glb` pour les stades `young`, `mature`, `dense` et les LOD 0, 1, 2 (9 fichiers), plus `manifest.json`.
- Un seul maillage fusionné et un seul matériau par fichier, aucune armature, **aucun morph target** dans le pilote (si vous jugez un morph nécessaire, proposez-le avec son coût de rendu avant de le faire). Compression meshopt, textures KTX2 embarquées, 1 unité = 1 cm, +Y haut, +Z avant.
- **Origine = base de fixation** (le moteur la pose sur la roche).
- Budgets du contrat : stade `young` → bouture (6 000 / 2 500 / 800 triangles, ≤ 500 Ko par fichier), stades `mature` et `dense` → colonie (12 000 / 5 000 / 1 500, ≤ 600 Ko par fichier). Dites si c'est tenable, avec la mesure. Précisez le poids total des 9 fichiers.
- **Instanciation** : le jeu dessinera des dizaines de colonies identiques en instances. Aucun état par vertex à la volée côté CPU.

## Points de bouturage, emprise
- Objets vides `frag_point_01`, `frag_point_02`… (sur les stades `mature` et `dense`) où le moteur détachera une bouture.
- `extras.footprintCm` sur le nœud racine, par stade : `{ "young": …, "mature": …, "dense": … }` (rayon d'emprise au sol en cm).

## Ce que je vous demande en plus du modèle
1. **Un extrait de shader de référence** (code `onBeforeCompile` de Three.js ou GLSL commenté) qui applique `bleach`, `tissueLoss`, `polypOpen` et `flow` à votre modèle, avec la convention exacte des masques. Je l'intégrerai dans `src/proto/shading.ts` ; votre vérification visuelle doit venir de **votre** extrait, pas d'un autre.
2. **Planche de contrôle des états** : le même modèle sain, légèrement blanchi, très blanchi, avec 30 %, 60 % et 100 % de perte de tissu, polypes rétractés et ouverts, avec et sans courant. À l'échelle réelle d'une colonie dans un bac de 150 cm vu de 60 cm.
3. **Le squelette** : dites d'où vient sa couleur et son relief (constante du shader ? canal de la texture ?). Une carte normale ou du relief géométrique doit rester lisible quand le tissu a disparu.
4. **Variation par individu** : canal alpha de la carte ORM réservé à un masque de variation de teinte (comme pour les invertébrés), l'opacité restant dans l'alpha de la couleur de base. Si cela ne convient pas à un corail, proposez autre chose.
5. **Attributs supplémentaires** : si votre technique de polypes exige un attribut en plus de R, G, B (par exemple une direction de rétractation), nommez-le, justifiez-le, et dites s'il passe par un jeu de coordonnées UV additionnel ou un attribut personnalisé.

## À livrer (comme pour la crevette)
Patch limité aux fichiers publics, archive runtime, archive sources séparée (.blend, scripts, textures), rapport de chargement Three.js réel, validation glTF, mesures (triangles par LOD, poids par fichier et total, nombre de matériaux), `contract.json`, `SHA256SUMS`, et une liste claire de ce qui n'est **pas** prouvé, y compris : le rendu dans l'eau du jeu (brouillard, éclairage marin, caustiques), l'aspect des instances multiples, et la lisibilité du blanchiment sous une lampe de couleur froide.

## Ce que je ne demande pas
Pas d'autre groupe de corail, pas d'invertébré, pas de bouturage animé, pas de retouche des modèles existants. Arrêt après ce pilote ; Lucas valide avant toute suite.
