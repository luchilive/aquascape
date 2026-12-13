# Contrats techniques — campagne 3 (proposition)

Ce document **complète** les contrats existants (`CODEX_PROMPT_3D.md`, `PROMPT_CODEX_CAMPAGNE_2.md`, `CONTRAT_INVERTEBRES_CORAUX.md`, `src/proto/contracts.ts`). Il ne les remplace pas ; en cas de conflit, ce qui est écrit ici ne s'applique qu'aux **nouvelles familles** de la campagne 3. Les parties marquées « nouveau moteur » n'existent pas encore côté jeu : elles sont livrées par Claude Code (Pack 0) avant la première livraison Codex de la famille concernée.

Statut : **proposition, non validée**. Toutes les valeurs numériques sont des paramètres de conception, sauf mention contraire.

## 1. Conventions communes (inchangées)
- 1 unité = 1 cm ; glTF +Y haut, +Z avant ; racine nommée comme le fichier, rotation identité, échelle 1.
- GLB + Meshopt + textures KTX2 (ETC1S pour couleur/ORM, UASTC pour normale) ; un GLB par LOD (`_lod0/1/2`).
- Manifeste `manifest.json` par dossier : `id`, `latin`, tailles réelles, `lods` (triangles, budget, os, matériaux, maillages, animations, `sha256`, textures), `validation`.
- Cadre d'origine : voir §2 pour chaque famille.
- Masque de variation dans l'alpha de l'ORM (`_VARIATION`), lu par le moteur (teinte/valeur par individu).
- Codex ne touche qu'à `public/models/` et, côté sources, à `tools/models/`.

## 2. Familles nouvelles : origine, axes, nommage

| Famille | Fichier | Origine | Axe avant | Notes |
|---|---|---|---|---|
| Œuf, grappe, ponte | `egg_<id>_lodN.glb` | centre de la base de contact (point de pose) | +Z = normale du support | échelle réelle ; ponte = un objet (≤ 200 œufs visibles) |
| Nid de bulles | `nest_<id>_<s|m|l>_lodN.glb` | surface de l'eau, centre | +Y | **matériau transmissif sans texture**, pas d'alpha dur |
| Larve | `larva_<id>_<s|m|l>_lodN.glb` | centre de masse | +Z = tête | sans os ; ondulation en shader |
| Juvénile de famille | `fish_juv_<famille>_lodN.glb` | mi-corps | +Z = tête | **mêmes 19 os et 8 clips** que les adultes ; proportions juvéniles |
| Plante nouvelle | `plant_<id>_<young|mature|dense>_lod0..2.glb` | base de la tige, au sol | +Z = avant | tapis/flottantes : un **patch** de 6 à 12 feuilles instancié par le moteur |
| Microfaune | `micro_<id>_lod0.glb` | centre | +Z = tête | 1 LOD ; sprite d'atlas séparé |
| Matière organique | `organic_<id>_lodN.glb` | centre de contact | +Z = haut | débris, mues, coquilles vides |
| Algue (touffe) | `algae_<id>_lod0..1.glb` | base | +Y | cartes alpha cutout (pas de blending) |
| Outil | `tool_<id>_lod0.glb` | **poignée** (point de prise) | +Z = tête de l'outil | pour l'animation de geste |
| Meuble / pièce | `env_<id>_lodN.glb` | **angle arrière gauche au sol** | +Z = face | pièces modulaires à emboîter ; dimensions en cm |

## 3. Textures partagées (« E-LOD-TEX »)
Constat de l'audit : les textures sont **dupliquées** dans chaque GLB (mêmes empreintes entre formes d'un même matériau et entre LOD0 et LOD1).

Contrat proposé :
1. **Un atlas / jeu de textures par matériau**, pas par fichier. Exemple : roche seiryu → un seul jeu `seiryu_baseColor/normal/ORM` pour les 9 fichiers.
2. Les LOD partagent le **même jeu** que le LOD0 si la résolution est identique ; LOD2 peut avoir un jeu réduit (512²).
3. Livraison : les GLB **référencent les textures par URI externe** (`textures/<matériau>_*.ktx2`), au lieu de les embarquer. *Nouveau moteur* : le chargeur doit résoudre ces URI et mutualiser les textures (cache). Tant que le chargeur n'est pas livré, Codex livre au format actuel (embarqué).
4. Tailles : voir §4.
5. Pas de nouvelle texture si une existante convient : un manifeste d'**utilisation** liste, pour chaque asset, les textures utilisées.
Gain attendu (estimation de conception, à mesurer) : plusieurs dizaines de Mo en moins sur roches, bois et sols.

## 4. Budgets (cibles par famille)

| Famille | Triangles LOD0 / LOD1 / LOD2 | Texture max | Poids max (par fichier) | Notes |
|---|---|---|---|---|
| Œuf pélagique | 80 / 32 / 12 | 256² | 25 Ko | instancié, 1 matériau |
| Grappe / ponte | 600–1200 / 250–500 / 80–150 | 256² partagé | 40 Ko | atlas embryon partagé |
| Nid de bulles | 1500 / 600 / 200 | aucune | 35 Ko | |
| Larve | 300 / 120 / 40 | 256² | 15 Ko | |
| Juvénile (famille) | 1500 / 600 / 200 | 512² partagé | 90 Ko | |
| Poisson adulte (rappel) | 3000 / 1200 / 400 (petit), 8000 / 3000 / 1000 (moyen, grand) | 1024², **2048² pour ≥ 15 cm** | **400 Ko** | |
| Plante à tige / bulbe | 6000 / 2500 / 800 | 1024² partagé 3 stades | 700 Ko | |
| Tapis / flottante / mousse | 2500 / 1000 / 300 | 1024² | 450 Ko | patch instancié |
| Microfaune | 1500 (1 LOD) | 512² | 100 Ko | loupe seulement |
| Algue (touffe) | 800 / 320 / 100 | 512² (alpha) | 35 Ko | |
| Débris / mue / coquille | 120–1500 | 256²–512² | 8–55 Ko | |
| Outil | 2500 (1 LOD) | 512²–1024² | 60 Ko | |
| Meuble modulaire | 12000 / 5000 / 1500 | 1024² partagé | 600 Ko | |
| Pièce | 120 000 / 60 000 / 25 000 | 2048² partagé + cubemap 256² | **≤ 12 Mo par pièce** | |
| Catalogue vague 1 | poisson : voir ci-dessus ; invertébré 3000 / 1200 / 400 ; corail 6000 / 2500 / 800 | | | |

Budget de scène : ≤ 1,5 M de triangles visibles en 4K (contrat existant). **Les œufs, algues et débris comptent dans ce budget**, avec un plafond d'instances par bac (§7).

## 5. Contrats par famille

### 5.1 Reproduction (lot 8)
- **Œuf** : 3 stades (frais, embryon visible, œillé) portés par **un uniforme shader** `uStage` (0..2) qui sélectionne la cellule d'un atlas 256². Aucun changement de géométrie.
- **Ponte** : un objet ; le moteur répartit les œufs sur la surface de pose (grotte, roche, feuille) à partir de `Clutch.site`. Pas d'animation Codex ; la **ventilation** par le gardien est une animation moteur.
- **Nid de bulles** : surface d'eau ; matériau transmissif sans texture ; Codex fournit le maillage seul.
- **Larve** : pas d'os ; oscillation du sommet par shader ; sac vitellin = sous-maillage `yolk` avec couleur de sommet R = résorption (0 = plein, 1 = résorbé).
- **Juvénile de famille** : 19 os, 8 clips, mêmes noms que l'adulte ; **pas de squelette réduit**. Proportions juvéniles : tête 25–30 % de la longueur, œil 40 % plus grand relativement. Le moteur mélange `juvénile → adulte` par âge (cross-fade de modèle ou morph, à décider au Pack 0).
- **Gravidité** : morph target `belly` (0..1) sur les 9 modèles femelles + attribut `_BELLY` en couleur de sommet R = masque d'élargissement. **Nouveau moteur** : lecture du morph target (aujourd'hui non utilisée).
- **Crevette grainée** : sous-nœud `pleopod_anchor` dans le GLB de la crevette (rétrofit), les œufs (`berry_eggs`) s'y attachent ; 3 couleurs d'œuf (vert, brun, gris) par atlas selon le stade.
- **Incubation buccale** : morph target `throat` sur le modèle.

### 5.2 Variétés (lot 9)
- Règle générale : une variété = **texture de couleur supplémentaire** (`<id>_<variété>_baseColor.ktx2`) + éventuellement un morph target ; **la géométrie de base, l'armature et les animations restent celles du modèle de l'espèce**.
- Variante de texture : mêmes UV, même masque ORM ; 1024² (2048² pour discus). Poids : texture seule, **pas de GLB**.
- Variante de maillage (combattant, poisson rouge) : remplace des sous-maillages nommés (`fin_caudal`, `fin_dorsal`, `fin_anal`, `fin_pelvic_*`, `fin_pectoral_*`) ; **mêmes noms d'os** ; Codex livre le fichier complet (le moteur ne compose pas de fichiers).
- Morph targets (oranda « wen », télescope `eyes_telescope`) sur le modèle de base ; amplitude 0..1 ; **nouveau moteur**.
- Génotype (**nouveau moteur**) : `Fish.geno` (trois locus de couleur + un locus de forme, à définir) ; la variété est dérivée du génotype ; l'héritage est simulé. Aucune probabilité n'est inventée comme « scientifique » : les rapports de ségrégation viennent d'un schéma mendélien simple, étiqueté « paramètre de conception ».
- Albinisme : yeux sans pigment (matériau d'œil à teinte rosée) ; **modèle d'œil existant conservé**.
- Neocaridina : variantes de baseColor 512² + matériau translucide existant.

### 5.3 Flore (lot 10)
- Trois stades `young / mature / dense` (contrat inchangé) ; tiges : stade « émergé » facultatif (P3).
- **Tapis** : un patch de 6 à 12 feuilles, bords alpha cutout ; instancié (≤ 2000 patchs par bac). **Flottantes** : une feuille / un plant ; instancié (≤ 3000) ; la couverture de surface devra venir de la simulation (grandeur à créer côté moteur : elle n’existe pas aujourd’hui).
- **Mousses** : même géométrie pour *Taxiphyllum* et *Vesicularia* avec deux jeux de textures.
- Attributs de sommet : R = balancement (comme les coraux), G = jeunes pousses (couleur plus claire), B = hauteur.
- Entrée `plants.ts` fournie par Claude Code (type de croissance, lumière, CO₂, nutriments, sources) **avant** la livraison.

### 5.4 Microfaune (lot 11)
- 1 LOD, 1500 triangles maxi, 512², loupe seulement ; **atlas de sprites 1024² séparé** : 8 organismes × 3 poses, fond transparent premultiplié, 64 px par cellule.
- Pas de squelette ; mouvement par shader (bobbing) selon `uMotion`.

### 5.5 Matière organique (lot 12)
- **Algues** : cartes alpha cutout sur 3 à 6 quads croisés ; couleur selon le type (cheveux, BBA, ramifiée) ; le moteur pilote la **densité** (nombre d'instances) à partir de `TankBio.algaeG`, `diatom`, `cyano`.
- **Textures évolutives** (`grime_*`) : 1024² tuilable, canaux : RGB couleur de dépôt, A = opacité maximale ; une normale optionnelle. Le moteur les superpose avec une intensité variable. Aucune géométrie.
- **Nourriture** : 4 modèles ≤ 300 triangles ; remplacent les points.
- **Feuilles mortes** : 3 états de décomposition par texture (atlas 512²), un seul maillage.
- **Squelette** : P3, option de sensibilité ; en jeu, désactivé par défaut tant que Lucas n'a pas validé.
- **Exuvie** : maillage fin translucide, 800 triangles, texture 256².

### 5.6 Accessoires et environnement (lots 13 et 14)
- **Outils** : origine à la poignée (point de prise), 1 LOD, l'animation du geste est faite côté moteur.
- **Meuble** : pièces modulaires emboîtables (côtés, portes, pieds, poignées, plateau) ; échelle en cm ; dimensions standard 60 / 80 / 100 / 120 / 150 cm ; porte d'accès à la décantation : sous-maillage nommé `door_l/r` avec pivot à la charnière.
- **Tuyauterie, câbles** : kits instanciables ; les câbles sont des **courbes générées** côté moteur (extrusion d'une section circulaire), Codex ne fournit que les prises, fiches et colliers.
- **Pièce** : budget par pièce ≤ 12 Mo ; textures partagées avec le meuble ; éclairage cuit (lightmap) optionnel ≤ 1024².
- **Bac** : pas de GLB de bac entier (dimensions variables). Jeu de matériaux (verre, silicone, cadres, joints) et kit de pièces (coins, renforts, charnières).

### 5.7 Catalogue (lot 15)
- Même contrat que les poissons / invertébrés / coraux existants ; manifeste complet ; **fiche d'espèce sourcée dans `species.ts` avant le premier modèle**, validée par Lucas.
- Dimorphisme : décidé par la fiche (un GLB par sexe si les différences sont visibles).

### 5.8 Raffinement (lot 16)
- Entrée : la grille de contre-expertise (§8). Sortie : un rapport de défauts classés (bloquant / important / mineur) + planches de présentation ; **aucune modification de modèle sans accord**.

## 6. Pack 0 — évolutions moteur nécessaires (Claude Code)

| Réf. | Évolution | Dépend de | État |
|---|---|---|---|
| E-LOD-TEX | chargeur : textures externes mutualisées ; ne plus servir les fichiers inutilisés | contrat §3 | à faire |
| E-OEUF | rendu des pontes (`Clutch`) : instanciation d'œufs, stades, pose sur site | modèles lot 8 | à faire |
| E-GARDE | animation de garde / ventilation (mouvement moteur) | E-OEUF | à faire |
| E-NID | placement et croissance des nids de bulles à la surface | | à faire |
| E-BERRY | ancre `pleopod_anchor`, œufs sous l'abdomen | rétrofit crevettes | à faire |
| E-LARVE | rendu des larves (shader d'ondulation) | | à faire |
| E-JUV | choix du modèle selon la famille et l'âge ; cross-fade vers l'adulte | | à faire |
| E-GRAVIDE | lecture du morph target `belly` / `throat` | rétrofit | à faire |
| E-VARIETE | génotype dans `Fish`, héritage, texture/morph par variété | | à concevoir |
| E-FLORE, E-TAPIS, E-FLOTTANTE, E-MOUSSE | entrées plantes ; instanciation ; couverture de surface | | à faire |
| E-ALGUE, E-GRIME, E-DEBRIS | rendu des états algues/biofilm/mulm, débris | modèles lot 12 | à faire |
| E-NOURRITURE | remplacer les points par des modèles | | à faire |
| E-LOUPE, E-MICROFAUNE | caméra macro, sprites de population | | à concevoir |
| E-OUTILS, E-PONDOIR, E-PIEGE, E-CADRE | animations d'action, mécaniques | | à concevoir |
| E-BAC-PARAM, E-MEUBLE, E-PLOMBERIE, E-PIECE | bac paramétrique, meuble modulaire, vue extérieure, afficher le matériel déjà livré | | à concevoir |
| E-ESPECE | fiches sourcées vague 1 | | à faire |
| E-PLANCHE | outil de revue visuelle des modèles | | à faire |
| E-CADAVRE | décomposition par shader | | à concevoir |

## 7. Limites d'instances par bac (proposition, à mesurer)

| Élément | Plafond |
|---|---:|
| œufs visibles | 600 |
| débris (feuilles, déjections, mues) | 300 |
| touffes d'algue | 400 |
| patchs de tapis | 2000 |
| plants flottants | 3000 |
| bulles | 400 |
| individus de microfaune en sprites | 2000 |
| juvéniles | 200 |

Les plafonds viennent d'un raisonnement de budget (≤ 1,5 M de triangles visibles) ; **à confirmer par le protocole de performance**. Au-delà du plafond, le moteur agrège (une instance représente plusieurs).

## 8. Grille de contre-expertise (lot 16)
Pour chaque modèle : anatomie et proportions ; yeux (reflet, pupille, orientation) ; **transparence et épaisseur des nageoires** (pas de nageoires opaques plates) ; écailles et peau (pas de motif répété visible) ; PBR (rugosité, reflets, translucidité) ; silhouette à 3 distances (LOD0, LOD1, LOD2) ; animations (amplitude, cycle, fluidité) ; cohérence avec la fiche d'espèce (taille, couleur, dimorphisme) ; poids et triangles ; défauts de topologie. Verdict par modèle : **bloquant / à reprendre / acceptable / très bon**.

## 9. Validation
- Validateur existant étendu aux nouvelles familles (`src/proto/contracts.ts`, **à compléter par Claude Code**) : noms des nœuds, origines, budgets, textures, `manifest.json`.
- Aucune livraison n'est « terminée » sans : validation glTF sans erreur, manifeste, empreintes, rendu d'une planche, et vérification dans le jeu par Claude Code.
- Les contrôles de performance suivent `PROTOCOLE_PERFORMANCE.md` ; rien n'est affirmé avant exécution sur la machine de Lucas.
