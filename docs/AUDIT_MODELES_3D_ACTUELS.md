# Audit des modèles 3D actuels — préalable à la campagne 3

Date : 13 déc. 2026. Dépôt : `luchilive/aquascape`, branche `proto-3d` au commit `5fb0c6a` (identique à `main`).
Méthode : inventaire par script de `public/models/` et des manifestes, lecture du code d'intégration (`src/proto/glbfish.ts`, `glbdecor.ts`, `corals3d.ts`, `equip3d.ts`, `soil3d.ts`, `fonds.ts`, `thumbs.ts`, `contracts.ts`) et des documents existants. Chaque chiffre ci-dessous vient d'un fichier ou d'un script ; ce qui est une estimation ou une hypothèse est dit comme tel.

**Ce que cet audit ne contient pas** : la contre-expertise **visuelle** des modèles (lot 16). Je n'ai pas regardé les 55 poissons un par un sous tous les angles dans ce passage ; elle est décrite comme un lot à part (protocole dans `PLAN_CAMPAGNE_3.md` et `campagne3/BRIEF_PACK_F.md`). Les constats ci-dessous sont donc quantitatifs et structurels.

## 1. Inventaire réel de `public/models/`

| Catégorie | Dossiers | Fichiers GLB | Poids | Remarque |
|---|---:|---:|---:|---|
| Poissons (`fish`) | 55 | 165 | 17,4 Mo | 46 espèces ; 9 espèces dimorphes ont un dossier `-m` et `-f` (46 − 9 + 18 = 55) |
| Invertébrés (`invert`) | 12 | 42 | 5,2 Mo | 12 espèces du jeu ; coquilles de bernard-l'ermite en sous-modèles |
| Coraux (`coral`) | 8 | 72 | 18,3 Mo | 8 groupes × 3 stades × 3 LOD |
| Plantes (`plant`) | 11 | 99 | 24,1 Mo | 11 espèces × 3 stades × 3 LOD |
| Roches (`rock`) | 7 | 75 | **218,2 Mo** | dragon, calcaire, seiryu, lave, ardoise, roche vivante, roche morte |
| Bois (`wood`) | 3 | 39 | **97,8 Mo** | mopani, mangrove, bois flotté |
| Sols (`substrate`) | 5 | 40 | **113,0 Mo** | quartz, gravier, sol nutritif, aragonite, corail concassé |
| Matériel (`equipment`) | 27 | 99 | 16,7 Mo | filtres, chauffages, pompes, sondes, lampes, osmolateur… |
| Fonds de bac | 3 | 6 | 17,3 Mo | amazon, japan, reef (2 couches chacun) |
| **Total** | **131 dossiers** | **637** | **≈ 554 Mo** (`du` : 530 Mio) | 128 manifestes |

Les 58 espèces de `src/data/species.ts` ont toutes un GLB (vérifié par script : 58 sur 58). Plus aucune espèce du jeu n'est rendue en procédural quand le chargement réussit.

## 2. Intégration effective dans le moteur

| Famille | Ce que le moteur charge réellement | Conséquence |
|---|---|---|
| Poissons et invertébrés | LOD0 au démarrage pour tous ; LOD1 au-delà de 80 cm de la caméra, LOD2 au-delà de 170 cm (moitié pour les invertébrés), chargés à la demande (`glbfish.ts:204`) | seule famille avec un vrai LOD |
| Plantes | `lod0` seulement, 3 stades (`glbdecor.ts`, `PLANT_FILE`) | LOD1 et LOD2 jamais utilisés |
| Roches et bois | `lod0` seulement, forme choisie par la graine, taille 1 à 3 | idem |
| Matériel | `lod0` seulement ; seuls 14 types sont affichés (`SHOWN`) + 6 lampes/couvercle (`TOP`) | 8 modèles livrés ne sont jamais montrés (filtres, décantation, groupe froid, écumeur, UV, osmoseur) ; voir §6 |
| Sols | un seul fichier par sol : `substrate_<id>_0_lod0.glb` (`soil3d.ts:19`) | les formes 1 à 3 et tous les autres LOD sont inutilisés |
| Coraux | stades et LOD demandés par `corals3d.ts` | non audité en détail ici |
| Fonds | couches `far`/`middle` en `lod0` | |

**Poids jamais chargé** (calcul par motif de nom de fichier) : environ **182 Mo sur 554**. Principaux postes : seiryu 34 Mo, mopani 33 Mo, aragonite 21 Mo, quartz 21 Mo, corail concassé 17 Mo, gravier 17 Mo, sol nutritif 16 Mo. Ce poids est servi par Vercel et versé dans le dépôt git sans servir au jeu.

## 3. Constats structurels, par ordre d'importance

### 3.1 Textures dupliquées (constat vérifié par empreinte)
Dans `public/models/seiryu/manifest.json`, les trois tailles (`_0_1`, `_0_2`, `_0_3`) d'une même forme portent **les mêmes textures 2048²** (mêmes `sha256` : 427 637 octets de couleur, 2 619 013 octets de normale, 625 197 octets d'ORM). Le LOD1 reprend aussi ces mêmes textures 2048² (3 976 triangles mais **3,75 Mo contre 3,80 Mo** pour le LOD0). Seul le LOD2 (512²) est léger (0,37 Mo).
Conséquence : le LOD1 des roches n'économise presque rien en poids ni en mémoire vidéo ; trois tailles de la même pierre coûtent trois fois la même texture. Une roche chargée pèse 3,8 Mo ; cinq formes différentes dans un bac font ≈ 19 Mo téléchargés.
Pistes : textures partagées par URI entre LOD et entre tailles (voir `CONTRATS_TECHNIQUES_CAMPAGNE_3.md` §3), normale 1024² suffisante en LOD1, livraison de seulement ce que le moteur charge.

### 3.2 Poids du dépôt git : 806 Mo
`.git` pèse 806 Mo (pack de 804 Mio) pour 260 commits. Les modèles et leurs versions successives en sont la cause. Ce n'est pas bloquant aujourd'hui, mais chaque nouvelle livraison de plusieurs dizaines de Mo l'aggrave, et GitHub recommande de rester sous 1 Go par dépôt. Je ne propose aucune action payante ; les options sont listées dans `PLAN_CAMPAGNE_3.md` §6 (réduction avant d'ajouter, livraison sans fichiers inutilisés, décision de Lucas sur Git LFS ou un autre stockage).

### 3.3 Textures des poissons : 1024² pour tous
Les 55 poissons ont une texture LOD0 de **1024²**, y compris le piranha (35 cm), l'oscar (30 cm) et le chirurgien bleu (30 cm). Le contrat d'origine (`CODEX_PROMPT_3D.md` §6) demandait 2048² pour les grands poissons. Écart à confirmer visuellement (une texture 1024² peut suffire si l'UV est bien employé) mais c'est le premier suspect pour un rendu « mou » sur les gros spécimens, avec la peau d'écailles à fort grossissement.

### 3.4 Poids proche du plafond
Le poisson le plus lourd (discus) pèse 395 088 octets pour une limite de 400 000. La médiane est de 324 Ko. Il n'y a **plus de marge** pour ajouter des variantes ou des masques dans les fichiers existants : tout supplément doit passer par des textures partagées (lot 9) ou des fichiers séparés.

### 3.5 Uniformité des squelettes et animations
Les 55 poissons ont exactement 19 os et 8 clips (`swim_slow`, `swim_fast`, `idle_hover`, `turn_left`, `turn_right`, `eat`, `sick`, `dead`). C'est précieux pour le moteur (un seul code d'animation) mais cela veut dire qu'un poisson-chat de fond, une loche serpentiforme ou un chirurgien utilisent le même jeu d'animations. Aucun clip spécifique (fouissage, broutage, parade, garde de ponte) n'existe ; le contrat de la campagne 2 demandait de les proposer, pas de les ajouter.

### 3.6 Conformité aux budgets
Sur les 74 manifestes qui exposent des triangles LOD0 : **aucun dépassement de budget**, **0 erreur** du validateur glTF. Un seul manifeste (néocaridine) a plus d'un matériau (exception validée). Les avertissements du validateur (15 par poisson : `UNSUPPORTED_EXTENSION`, `NODE_SKINNED_MESH_NON_ROOT`, `IMAGE_UNRECOGNIZED_FORMAT`…) sont connus et acceptés ; je n'ai pas relu chacun.

### 3.7 Sources non versionnées
Le dossier `tools/models/` (sources `.blend`, scripts, textures sources) **n'existe pas dans le dépôt** ; les manifestes y renvoient. Les sources vivent chez Codex. Risque : impossible de régénérer ou de corriger un modèle sans passer par lui. À formaliser dans la campagne 3 (archive de sources versionnée hors du dépôt du jeu, avec empreintes).

## 4. Ce qui est encore rendu de façon procédurale ou absent

Vérifié par lecture du code (`src/proto/*.ts`) :

| Élément | État actuel |
|---|---|
| **Œufs, pontes, nids de bulles, larves** | **aucun rendu** : la simulation crée des pontes (`Clutch`) mais rien ne les dessine |
| **Alevins et juvéniles** | le modèle adulte mis à l'échelle (`grp.scale = longueur`), mêmes proportions ; pas de proportions juvéniles |
| **Femelles gravides, crevettes grainées** | aucun rendu (aucune cible morphologique, aucune ancre d'œufs) |
| **Algues, biofilm, diatomées, cyanobactéries, mulm** | l'état est simulé (`TankBio.algaeG`, `diatom`, `cyano`, `detS`…) mais **aucun rendu 3D** ne le montre sur les vitres, roches ou plantes |
| **Cadavres** | le poisson retourné qui flotte ; pas de décomposition visible |
| **Nourriture** | points lumineux (`nourrir.ts`), pas de modèles |
| **Déjections, restes, feuilles mortes, mues, coquilles vides** | absents |
| **Bulleurs** | diffuseur gris procédural et bulles en points (`air3d.ts`, ajoutés aujourd'hui) |
| **Microfaune** | populations de passagers (`snails`, `flat`, `aiptasia`) en fractions 0..1 sans rendu individuel |
| **Aquarium, meuble, pièce** | procéduraux (`world.ts`) ; pas de meuble modulaire, pas de décantation visible, pas de pièce |
| **Accessoires d'entretien** | aucun objet 3D (les actions passent par le panneau Entretien) |
| **Matériel sous meuble** | modèles livrés mais non affichés (§2) |

## 5. Limites du moteur graphique (état réel)

- Rendu Three.js, un seul `WebGLRenderer` partagé (les vignettes de la boutique l'utilisent aussi), post-traitement maison (`post.ts`), matériaux modifiés par `patch()` (brouillard sous-marin, caustiques, variation individuelle).
- **Variation individuelle** : deux paramètres par poisson (`uVarHue`, `uVarVal`) modulent la teinte et la valeur via le canal alpha de l'ORM. Cela permet des individus un peu différents ; cela **ne permet pas** des variétés (motifs différents, queues différentes).
- **Dimorphisme** : un dossier GLB par sexe, géré pour 9 espèces ; l'état `Fish` ne porte qu'un scalaire `hue` et le sexe : **pas de génotype, pas de variété**.
- Pas de cible morphologique (morph target) exploitée par le moteur aujourd'hui, pas d'attribut de sommet personnalisé (`_BELLY`, etc.).
- Pas de couche de plantes flottantes, de tapis par surface, de mousses attachées aux supports.
- Pas de caméra macro / loupe, pas de profondeur de champ.
- Pas de LOD pour le décor (roches, plantes), pas d'instanciation des plantes identiques (non vérifié en détail).
- Les cartes (brassage, lumière) et vignettes de la boutique sont récentes et simples.

## 6. Performances, mémoire, stockage — ce qui est mesuré et ce qui ne l'est pas

- **Mesuré** (AUDIT_SIMULATION §17.bis) : coût CPU de soumission d'image ≈ 2,6 ms. 
- **Non mesuré** : FPS réels, temps GPU, mémoire vidéo, tenue 24 h, comportement en 4K, sur PC et sur téléphone (protocole prêt : `PROTOCOLE_PERFORMANCE.md`, à exécuter sur la machine de Lucas). **Aucune affirmation de performance ne doit accompagner une livraison tant que ce protocole n'est pas exécuté.**
- Budget visé par le contrat : ≤ 1,5 M de triangles visibles en 4K.
- Stockage : 554 Mo servis, dont ≈ 182 Mo inutilisés ; dépôt 806 Mo.
- Mémoire vidéo : non mesurée. Estimation de conception : une texture 2048² KTX2 ETC1S/UASTC se décompresse en mémoire GPU à 4 à 5,3 Mo avec mipmaps (UASTC non compressé en GPU : plus) ; les roches seules (3 textures 2048² par forme) coûtent donc ≈ 15 Mo de VRAM par forme chargée. À mesurer.

## 7. Contrats techniques existants (à conserver)

- `docs/CODEX_PROMPT_3D.md` (lot 1) : 1 unité = 1 cm, +Y haut, +Z avant, racine nommée comme le fichier, origine à mi-corps (poissons) ou au contact du sol (plantes, roches), un GLB par LOD (`_lod0/1/2`), meshopt, KTX2, manifeste, masque de variation en alpha d'ORM, 19 os, 8 clips.
- `docs/PROMPT_CODEX_CAMPAGNE_2.md` : dimorphisme = un GLB par sexe (`<id>-m`/`<id>-f`), variations par masques, 400 Ko max par poisson.
- `docs/CONTRAT_INVERTEBRES_CORAUX.md` + `src/proto/contracts.ts` (validateur) : invertébrés sans squelette de poisson, coraux animés par shader, couleurs de sommet R (balancement), G (polypes), B (hauteur), 3 stades, points de bouturage `frag_point_NN`.
- Exceptions validées par pilote : crevette cerise (LOD2 ≤ 1052 tri.), néritine, bernard-l'ermite (assemblage animal + coquilles).

## 8. Oublis et écarts de Codex relevés

1. Textures 1024² sur tous les poissons, y compris les grands (contrat : 2048²) — §3.3.
2. Textures identiques dupliquées dans chaque fichier GLB de roche et de sol (cf. §3.1), LOD1 sans gain de poids.
3. Sols : 5 matières × 4 formes × 2 LOD livrées (113 Mo) alors que le moteur n'en lit qu'une (forme 0, LOD0).
4. Équipements : 8 modèles livrés mais non affichés par choix d'intégration (côté Claude Code, pas un oubli de Codex) ; **4 équipements sans modèle** : les 3 bulleurs (ajoutés aujourd'hui, donc normal) et `ato60` (réutilise `ato`, à vérifier).
5. Aucune animation spécifique par groupe (loche, poisson-chat, hippocampe) ; aucune cible morphologique ni attribut `_BELLY` pour les femelles gravides.
6. Sources `.blend` absentes du dépôt (§3.7).
7. Quatre sols et trois fonds de bac ne sont pas accompagnés de variantes d'usure (sale/propre) — non demandées jusqu'ici.
8. Les stades des plantes sont `young`/`mature`/`dense` ; aucun stade « émergé » pour les plantes qui franchissent la surface ni de forme de croissance différente (racines aériennes, stolons) alors que le moteur n'en a pas besoin aujourd'hui.

## 9. Fonctionnalités de simulation qui profiteraient de nouveaux assets

| Fonctionnalité déjà simulée | Ce qu'il manque à l'écran |
|---|---|
| Pontes et incubation buccale (`Clutch`, `carried`, `site`, `guard`) | œufs, nids, gorge dilatée, gardiens qui ventilent |
| Naissance de jeunes (vivipares, crevettes, escargots) | juvéniles aux bonnes proportions |
| Algues, diatomées, cyanobactéries, mulm | tout l'état visuel du bac |
| Escargots passagers, planaires récifaux, aiptasias | individus visibles |
| Mue des crevettes, coquilles du bernard-l'ermite | exuvies, coquilles vides |
| Détritus, nourriture non mangée, cadavres | débris, décomposition visible |
| Entretien (siphon, raclette, changements d'eau) | outils |
| Quarantaine 40 L | bac de quarantaine distinct |
| Bulleurs et matériel | affichage du matériel sous meuble |

## 10. Feuille de route existante

`docs/ROADMAP.md` date du 8 déc. et est **périmée** (elle parle encore de 15 espèces et de sprites). La source à jour est `docs/REGISTRE_PLAN_CHATGPT_2026-12-13.md` (A01–A32 : fonctionnalités absentes ou partielles — microfaune marine, généalogie, devis avant achat, vues techniques, etc.) et `docs/ETAT_43_DECISIONS.md`. Plusieurs lots de la campagne 3 couvrent des items de ce registre (A21 vues techniques, microfaune, généalogie via le lot 9).

## 11. Conclusion de l'audit

1. Le catalogue est entièrement modélisé ; l'écart de réalisme est maintenant ailleurs : **la vie qui se voit** (pontes, jeunes, état du bac) et **le poids/la structure des assets** (textures dupliquées, 182 Mo inutilisés).
2. Avant de commander de nouveaux assets, il faut un **socle côté Claude Code** (voir `PLAN_CAMPAGNE_3.md`, « Pack 0 ») : textures partagées, nettoyage des fichiers inutilisés, hooks de rendu (cibles morphologiques, œufs, variétés).
3. La contre-expertise visuelle (lot 16) doit passer **en premier**, car elle valide le pipeline et peut modifier les contrats avant de produire plus.
