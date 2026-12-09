# Refonte graphique 3D — audit, architecture, plan

Branche : `proto-3d`. La version principale (`main`) n'est pas modifiée. Prototype : `/proto3d.html`. Maquettes d'interface : `/maquettes.html`.

## 1. Audit du moteur graphique actuel (2D)

**Ce qui existe** : rendu Canvas 2D procédural (`src/render`), atlas PNG-8 générés par Blender orthographique (`fish`, `props`), interface DOM (`src/ui`).

**Défauts constatés**
- Aucun volume réel : les ombres, reflets, réfraction et caustiques sont des dégradés peints, donc impossibles à rendre cohérents sous une caméra qui bouge.
- Une seule vue frontale : pas de caméra libre, pas d'immersion sous l'eau, pas de profondeur crédible.
- Poissons = sprites à poses fixes : les nageoires ne bougent pas indépendamment, la croissance et la maladie ne se voient que par recoloration.
- Pixel art imposé par le moteur au lieu d'être un choix : il masque la pauvreté du modèle au lieu de la sublimer.
- Interface sans identité : tableaux et boutons génériques, aucune hiérarchie visuelle, aquarium pas assez central.

**Avis sur l'abandon du 2D comme moteur principal** : justifié. Le 2D ne peut pas atteindre le niveau « fond d'écran premium » demandé (caméra libre, lumière volumétrique, fish-follow, nuit, 4K). Le 2D reste utile uniquement comme sortie : le mode pixel est un post-traitement du rendu 3D.

## 2. Garder / remplacer / supprimer

| Élément | Décision |
|---|---|
| `src/sim`, `src/data`, stockage, sauvegarde, temps hybride ×6 | **Garder tel quel** (le prototype les consomme sans les modifier) |
| `src/ui` (logique des panneaux : boutique, eau, missions…) | **Garder la logique, refaire l'habillage** après validation d'une direction |
| `src/render` (canvas 2D) | **Remplacer** par `src/proto` (Three.js) après validation ; garder en repli faible puissance le temps de la migration |
| Atlas `fish.png` / `props.png`, `tools/assets` 2D | **Suspendre** (déjà livrés, plus étendus). Les `.blend` et scripts Blender sont **réutilisés** comme sources 3D |
| Galerie `/?assets` | Garder comme outil de contrôle, ajouter un onglet GLB |
| Poissons / plantes / roches procéduraux de `src/proto` | **Provisoires** : servent de maquette de performance et de placeholder jusqu'aux GLB |

## 3. Technologies recommandées

- **Three.js (WebGL2)** : mûr, très documenté, glTF natif, fonctionne partout (PC, navigateur, PWA). WebGPU : à suivre, pas à adopter maintenant (support inégal, gain faible pour cette scène).
- **Post-traitement maison** (une seule passe finale) : tone mapping ACES, étalonnage, vignette, bloom léger, modes pixel. Plus léger et plus contrôlable qu'EffectComposer.
- **Rendu basse résolution + MSAA seulement en mode naturel** : 4K fixe 30 i/s en rendant à 50–75 % puis en agrandissant avec filtrage ; les modes pixel rendent déjà en basse résolution par construction.
- **glTF/GLB + Draco ou meshopt + KTX2/Basis** pour modèles et textures ; **instancing** pour bancs, herbes et gravier ; **LOD** par distance.
- Pas de bibliothèque payante, aucun service externe : zéro dépense.

## 4. Architecture proposée

```
src/sim        moteur de simulation (inchangé, sans import graphique)
src/data       données espèces, matériaux
src/view3d/    (ex src/proto) rendu uniquement, lit l'état de la simulation
  world.ts     bac, verre, eau, lumières, rayons, particules, ambiance jour/nuit
  shading.ts   patchs de matériaux : caustiques, brouillard dans l'eau, ondulation
  fish3d.ts    fabrique de poissons (GLB + repli procédural), 1 mesh par individu simulé
  scape.ts     sol modelable, roches, bois, plantes, coraux
  post.ts      post-traitement et 4 niveaux de pixel
  cameras.ts   fixe, libre, suivi, immersion, cinéma
  quality.ts   profils graphiques (résolution, ombres, particules, i/s cible)
src/ui         DOM par-dessus le canvas (rétractable, déplaçable)
```

Règle d'or : **la vue lit la simulation, elle ne l'écrit jamais**. Chaque poisson affiché = un `Fish` simulé (id, âge, santé, stress, faim) ; taille, maigreur, couleur, nage et maladie sont dérivées de cet état.

## 5. Niveaux de pixel (comparaison à valider)

| Mode | Taille de pixel (1080p) | Niveaux de couleur | Contour | Intention |
|---|---|---|---|---|
| 1 · 3D naturelle | 1 | continu | aucun | rendu cinéma lisse |
| 2 · Pixel très fin | 2 | 96 | aucun | grain rétro presque invisible |
| 3 · Pixel cinéma | 3 | 40 | léger | recommandé : pixel lisible, lumière préservée |
| 4 · Pixel marqué | 5 | 18 | marqué | rétro assumé |

La taille de pixel suit la hauteur d'écran (4K = même rendu qu'en 1080p). Planche : `shots/comparaison-rendus.jpg`.

## 6. Mode fond d'écran premium (cahier des charges)

Plein écran, caméra frontale / immersion, suivi d'un poisson, mouvements cinéma optionnels, transitions jour/nuit progressives, horloge discrète, interface entièrement masquable (souris au repos), profils de qualité, plafonnement d'images pour la veille 24 h, support double écran et 4K. Prototype : touches `F` (plein écran), `D` (jour/nuit), `C` (caméra), bouton « Masquer ». Implémenté dans le prototype : touche `W` / bouton « Fond d’écran » (plein écran, caméra ciné, interface masquée, souris au repos = curseur caché, mouvement = interface 4 s, lumière jour/nuit suivant l’heure réelle avec transitions douces, horloge discrète), profils de qualité Éco / Standard / Haute / Ultra (touche `Q`, plafond 30 ou 60 i/s), compteur géométries/textures/tas JS (une mesure par minute, `__proto.memLog`). Reste à faire : test double écran réel, 24 h sur un vrai PC.

## 7. Résultats réellement obtenus

- Navigateur du poste de développement (GPU virtualisé, **pas une mesure fiable pour un vrai PC**) : 45 à 64 i/s à 3200×1800 avec 40 poissons simulés, 22 plantes, roches et bois.
- Le moteur, le pipeline, la simulation couplée, les 4 modes pixel, le jour/nuit et les caméras fonctionnent.
- **La qualité artistique n'est pas atteinte.** Poissons, plantes et roches sont procéduraux : couleurs plates et pâles, pas d'écailles ni de textures, plantes en tiges, roches lisses, sol uni. C'est une maquette technique, pas le rendu final. Le niveau « magnifique » exige des modèles auteur (GLB) : voir `docs/CODEX_PROMPT_3D.md`.
- Non mesuré : 4K réelle sur GPU de PC, deux écrans, 24 h de stabilité (fuites mémoire), consommation GPU/CPU, iPhone.

## 8. Plan de migration

1. **Validation artistique** (Lucas) : direction d'interface, mode pixel préféré, niveau de qualité cible.
2. **Lot pilote Codex** : 5 poissons magnifiques + 3 plantes + 2 roches + 1 bois en GLB (voir prompt). Intégration dans `src/view3d`, comparaison avec le procédural.
3. **Interface** : généraliser la direction validée à tous les écrans (boutique, encyclopédie, inventaire, missions, réglages, fiches, éditeur, accueil, chargement, mode fond d'écran).
4. **Bascule** : `main` passe sur le rendu 3D derrière un réglage, le 2D reste en repli une version, puis suppression.
5. **Bibliothèque complète** par lots (eau douce, mer, invertébrés, plantes, coraux, matériel) seulement après validation du lot pilote.
6. **Optimisation** : profils de qualité, tests 4K / 24 h sur de vrais PC.

## 9. Risques techniques

| Risque | Gravité | Parade |
|---|---|---|
| Qualité des modèles insuffisante | haute | lot pilote étroit, critères visuels stricts, rejet possible |
| Coût GPU en 4K sur petits PC | moyenne | profils de qualité, rendu interne réduit, LOD, instancing |
| Fuite mémoire sur 24 h | moyenne | `dispose()` systématique, test de soak, compteur mémoire intégré |
| Poids des téléchargements GLB | moyenne | Draco/meshopt + KTX2, chargement progressif, cache PWA |
| Réfraction / caustiques coûteuses | moyenne | caustiques en shader procédural (déjà fait), pas de lancer de rayons |
| Mobile / iPhone | basse (PC first) | profil bas, ou désactiver la 3D en dessous d'un seuil |
| Cohérence sim ↔ rendu | haute | contrat : la vue ne lit que l'état simulé, tests sur les dérivés visuels |

## 10. Décisions prises par Lucas (9 déc. 2026)

- **Interface** : ambiance de la direction **C · Rivière** (verre fumé chaud, serif italique, coins arrondis) + **tableaux de bord, graphiques et statistiques de B · Atelier** (chiffres à chasse fixe, courbes, jauges, tableaux denses). Maquette hybride : « E · Rivière + Atelier » (`/maquettes.html`). Principe : chaque mesure a sa courbe.
- **Pixel** : **très peu** → mode 2 « Pixel très fin » par défaut ; les autres modes restent en option.

- **Validées le 9 déc. 2026 (« oui à tout »)** : généraliser l'interface E après le lot pilote ; créer un vrai système de missions avec récompenses (valeurs proposées par Claude, ajustables) ; cible 30 i/s en 4K par défaut, 60 i/s en option ; abandon du moteur 2D après la bascule.

## 11. Décisions restant à valider

1. Direction d'interface : A Verre, B Atelier, C Rivière, D Instrument (ou mélange).
2. Niveau de pixel par défaut (recommandation : 3 · cinéma) et le laisser réglable.
3. Lancement du lot pilote de modèles GLB (5 poissons, 3 plantes, 2 roches, 1 bois).
4. Abandon du moteur 2D après la bascule.
5. Cible de performance : 30 i/s en 4K par défaut, 60 i/s en option.

## Validation du pilote GLB (9 déc. 2026)
Lucas valide le néon bleu de Codex (« plus que valide »). Pipeline retenu : GLB 1 unité = 1 cm, +Y haut, +Z avant, 3 LOD, 8 clips, KTX2 + Meshopt, intégré par `src/proto/glbfish.ts` avec repli procédural. Suite : lancer les autres espèces par lots. Restent à traiter à l'intégration : masque de variation (alpha ORM), profilage des 14 appels de dessin par poisson en 4K, rendu avec le mode pixel.
