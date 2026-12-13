# Plan de la campagne 3 — proposition à valider (rien n'est lancé)

Date : 13 déc. 2026. Rédigé par Claude Code après l'audit (`AUDIT_MODELES_3D_ACTUELS.md`). **Aucune production n'est lancée.** Ce plan est une proposition à examiner par Lucas, ChatGPT et Codex ; les propositions de la demande initiale n'ont pas été prises pour validées. Les nombres viennent de `REGISTRE_ASSETS_CAMPAGNE_3.json` (173 entrées) ; ce sont des **estimations de conception**, pas des mesures.

Principe directeur : moins, mais mieux. Tout ce qui est biologiquement faux, réglementairement douteux, disproportionné ou qui ne se voit pas à l'écran est écarté ou reporté, avec la raison.

## 1. Verdict global

| Verdict | Lots |
|---|---|
| **À faire en priorité** | 8 (reproduction et croissance, dont les juvéniles), 12 (matière organique, surtout algues et salissures), 16 (contre-expertise) |
| **À faire après le socle moteur** | 9 (variétés), 10 (flore, réduite), 15 (catalogue, vague 1 de 30 au lieu de 65) |
| **À reporter** | 11 (microfaune : surtout sprites), 13 (accessoires), 14 (environnement : meuble et matériaux d'abord, pièces ensuite) |
| **Condition préalable à tout** | Pack 0 (moteur, Claude Code) et lot 16 (revue) |

## 2. Ce que j'ai changé dans les propositions

### Lot 8 — Reproduction et croissance (22 modèles + 11 reprises)
- **Garder** : œuf pélagique, grappe adhésive, 3 pontes (petite/moyenne/grande), 3 nids de bulles, œufs de crevette sous l'abdomen, 3 larves à sac vitellin, **9 juvéniles par famille** (pas par espèce), cibles « gravide » sur les femelles existantes.
- **Écarter** : des modèles de juvéniles par espèce (58 modèles pour un gain visuel nul : un alevin de 1 cm n'a pas de motif reconnaissable). Neuf familles partagent la silhouette ; la pigmentation vient du shader (teinte de l'adulte, motifs atténués).
- **Écarter** : des juvéniles d'invertébrés. Crevettes, escargots, crabes, oursins ont un développement **direct** (miniature de l'adulte) en eau douce ; le modèle adulte mis à l'échelle est **correct** biologiquement. Les larves planctoniques marines (poisson-clown, crevettes marines) ne sont pas élevables dans un bac domestique ordinaire et ne sont pas modélisées : un sprite de larve suffit.
- **Réserve** : les œufs de poisson-clown (pontes sur roche plate) utilisent `egg_clutch_cave_*` avec une pose « plate » côté moteur ; si le rendu ne convainc pas, ajouter un `egg_clutch_flat` en révision.
- **Pas de modèle** pour les capsules de néritine en eau douce hors décalcomanie (elles n'éclosent pas en eau douce) : `egg_capsules_nerite` est un détail P3.
- **Dépendance** : Pack 0 doit fournir l'état d'œufs dans le rendu (§Pack 0) et les ancres `pleopod` sur les crevettes.

### Lot 9 — Variétés (7 modèles, 22 variantes de texture ou de morphologie)
- **Principe retenu** : une variété = **une variante de texture ou de morph target sur un modèle existant**, pas un nouveau GLB. Seuls les cas où la **forme** change vraiment (queues de combattant, poisson rouge) justifient de la géométrie.
- **Garder** : guppy (6 variétés mâles + 3 femelles), combattant (halfmoon, plakat, crowntail, dumbo, koi), discus (4 souches), poisson rouge (commun existant ; comète, fantail, ranchu, + oranda et télescope par morph targets), crevettes (jaune, orange, blue dream, rili, chocolate), crystal red.
- **Écarter / préciser** : « Blue grass » et « full red » sont des souches d'élevage, pas des espèces — à étiqueter ainsi dans le jeu. Les discus « pigeon blood », « turquoise », « red melon », « blue diamond » sont des **souches d'élevage de *Symphysodon***, pas des taxons.
- **Dépendance forte** : le moteur n'a ni génotype ni variété (`Fish` porte `hue` seulement). Sans le Pack 0 (génétique), ces assets ne servent à rien.
- **Bien-être** (à décider par Lucas) : les queues hypertrophiées du combattant halfmoon, les yeux télescopes ou le « wen » de l'oranda ont des conséquences réelles (nage limitée, vue réduite, sensibilité). Le jeu devrait les rendre visibles par un paramètre de conception, **sans** inventer de coefficient scientifique.
- **Crystal red** : eau très douce et acide, nouvelle fiche d'espèce nécessaire avant le modèle.

### Lot 10 — Flore (17 espèces + 1 cultivar)
| Plante | Verdict | Raison |
|---|---|---|
| *Microsorum pteropus* ‘Trident’ | **variante** de `javafern` | cultivar ; ce n'est pas une espèce distincte |
| *Bucephalandra* spp. | garder (P1) | très utilisée en aquascaping ; épiphyte |
| *Taxiphyllum barbieri*, *Vesicularia montagnei* | garder, **même géométrie, deux textures** | les deux mousses se distinguent surtout par la ramification ; un jeu de géométrie + 2 matériaux suffit |
| *Riccia fluitans* | garder (P1) | flottante ou fixée ; rendu par feuilles instanciées |
| Monte Carlo, *Hemianthus callitrichoides*, *Glossostigma* | garder (P1), **tapis instanciés** | un patch de feuilles répété ; pas de modèle géant |
| *Staurogyne repens* | garder (P1) | |
| *Alternanthera reineckii*, *Limnophila sessiliflora*, *Hygrophila polysperma* | garder, *H. polysperma* P2 | plantes à tige ; voir statut réglementaire |
| *Nymphaea lotus* | garder (P2) | nénuphar ; grandes feuilles flottantes |
| *Ceratophyllum demersum* | garder (P2) | native cosmopolite |
| *Pistia stratiotes* | **à reconsidérer** | listée dans la liste de l'Union des espèces exotiques envahissantes (règlement UE 2016/1141, ajout 2022 ; **vérifié par recherche**) : vente et détention interdites dans l'UE |
| *Salvinia natans* | garder avec réserve | n'est **pas** *Salvinia molesta* (celle-ci est sur la liste de l'Union, vérifié) ; *S. natans* est une espèce indigène en Europe, souvent protégée localement |
| *Limnobium laevigatum* | **statut non vérifié** | je n'ai pas pu confirmer par la recherche ; à contrôler dans l'annexe consolidée du règlement avant tout modèle |
| *Lemna minor* | garder (P2) | indigène, très répandue |

- **Règle** : on ne modélise pas une plante dont le statut réglementaire n'est pas vérifié. Je fournis les sources utilisées (§8).
- ***Cabomba caroliniana*** est **déjà dans le jeu** et figure sur la liste de l'Union depuis 2016 (**vérifié par recherche**). À traiter par Lucas : avertissement dans la fiche, ou retrait.
- **Dépendance** : chaque plante exige une entrée dans `src/data/plants.ts` (type de croissance, lumière, CO₂, nutriments) avec sources ; Claude Code les écrit avant la livraison du modèle.

### Lot 11 — Microfaune (9 modèles, 1 LOD chacun, + 1 atlas de sprites)
- **Principe** : la microfaune se voit **en population** (nuage, tapis, mouvement), pas en individus. Rendu normal : **sprites et particules** (un atlas 1024²). Les GLB ne servent que pour la **loupe** (macro) et pour les animaux visibles à l'œil nu (gammare 1,2 cm, physe, planorbe).
- **Garder en GLB** (1 LOD suffit : on les voit de près) : daphnie, artémia, copépode (+ cyclope en variante de texture), ostracode, planaire, hydre, gammare (+ amphipode marin en variante), physe, planorbe.
- **Écarter en GLB (simulation + sprite seulement)** : vers du détritus (tubifex, nématodes), « organismes du substrat », petits escargots marins sans intérêt visuel.
- **Reporter** : tout le lot tant que la caméra macro et la loupe n'existent pas côté moteur. Priorité basse.

### Lot 12 — Matière organique et vie du bac (19 modèles + 6 textures évolutives)
- **Priorité haute pour les salissures et algues** : c'est ce qui **manque le plus** à l'écran (aujourd'hui : rien). Algues en touffes **instanciées**, biofilm/diatomées/cyano/mulm/calcaire en **textures évolutives** superposées par shader (pas de modèles).
- **Nourriture** : 4 modèles très légers (granulé, pastille, amas de paillettes, cube congelé). Le moteur n'en a pas aujourd'hui (points).
- **Cadavres** : on commence par un **shader** (désaturation, voile, perte de volume) sur le modèle existant ; le squelette 3D est un **P3** facultatif, avec réglage de sensibilité (scènes dures).
- **Écarter** : une déjection par espèce (un seul modèle suffit), des feuilles mortes par arbre (3 modèles bien choisis : catappa, chêne, cône d'aulne).
- **Mue** : l'objet `exuvia` est déjà prévu au contrat invertébrés ; il n'existe pas encore.

### Lot 13 — Accessoires et entretien (17 modèles)
- **Reporter** : ces objets n'existent que le temps d'une action de l'utilisateur ; ils exigent une **animation d'action** (le geste) côté moteur avant d'avoir un sens. Aujourd'hui l'entretien se fait par panneau.
- **Alternative** (moins chère) : icônes 2D dans l'interface.
- **Garder P3** : épuisette, siphon, raclette, aimant (les 4 gestes les plus fréquents) ; les autres (flacons, sacs) seulement si une scène les montre.
- **Pondoir, piège à escargots, kit quarantaine** : nécessitent une mécanique de jeu nouvelle ; à concevoir avant de modéliser.

### Lot 14 — Environnement et immersion (10 modèles/kits)
- **Écarter** : un GLB de bac par forme. Les bacs ont des **dimensions variables** (volume, ratios) ; un modèle figé serait faux. À la place : **matériaux** (verre, silicone, cadres) et **pièces modulaires** (coins, renforts, couvercles) assemblées par le moteur.
- **Garder** : meuble modulaire (4 styles), kits de tuyauterie et câblage, accrochages d'éclairage.
- **Sump visible, filtres** : les modèles existent déjà (GLB livrés, non affichés). **Aucun asset à produire** : c'est un travail moteur (afficher le matériel sous le meuble).
- **Pièces** (salon, fishroom) : budget par pièce ≤ 12 Mo, P3. À faire après le meuble.
- **Caméra extérieure** : moteur uniquement.

### Lot 15 — Extension du catalogue (30 espèces au lieu de 65)
- **Écarter** (disproportionné) : 65 espèces d'un coup. Lucas préfère « cinq poissons magnifiques à cinquante médiocres ». De plus **les 58 espèces actuelles ont toutes une fiche « provisoire »** : ajouter 65 fiches non sourcées aggraverait la dette scientifique.
- **Garder** une **vague 1 de 30** : 12 d'eau douce, 8 marines, 5 invertébrés, 5 coraux (`REGISTRE…json`, lot 15), choisie pour la **différence de comportement** avec l'existant (pas pour la quantité) : poisson-chat algivore, poisson d'eau trouble, vivipare goodéidé, nano-poisson, loche, cichlidé de Malawi, prédateur discret, etc.
- **Règle** : pas de modèle sans fiche sourcée dans `species.ts` ; Claude Code écrit la fiche (sources, valeurs de conception étiquetées) avant que Codex commence.
- **Vague 2** (restant des 65) : à décider après la vague 1.
- **Attention** : *Hippocampus erectus* (hippocampe) et *Valenciennea strigata* (gobie fouisseur) sont difficiles à maintenir ; à n'inclure que si le jeu sait reproduire ces difficultés (alimentation vivante, eau stable). Retirable sans conséquence sur le reste.

### Lot 16 — Raffinement artistique (21 entrées, dont 16 reprises)
- **À faire en premier** (avant de produire plus). 
- Méthode : une **grille de contre-expertise** (anatomie, yeux, transparence des nageoires, écailles, PBR, silhouette, animation) appliquée aux 55 poissons, 12 invertébrés, 8 coraux, 11 plantes, 10 matières de décor. Résultat attendu : une liste de défauts classée par gravité, pas des reprises systématiques.
- **Textures 2048² des grands poissons** (16 poissons) : seule reprise déjà justifiée par l'audit (§3.3 de l'audit), à confirmer visuellement.
- **Attention** particulière aux crevettes, escargots, coraux, racines (gommes opaques) et poissons à nageoires trop opaques.

## 3. Packs proposés

| Pack | Contenu | Qui | Entrées | Fichiers GLB | Poids estimé | Priorité |
|---|---|---|---:|---:|---:|---|
| **0 — Socle moteur** | partage de textures entre LOD, livraison des seuls fichiers utilisés, morph targets, œufs/juvéniles/algues dans le rendu, génotype, ancres | **Claude Code** | — | — | **−182 Mo** (nettoyage) | **P0** |
| **F — Contre-expertise** (lot 16) | revue, planches de présentation, reprise des grands poissons | Codex | 21 | 0 + 16 reprises | 2,3 Mo | **P1** |
| **A1 — Reproduction et croissance** (lot 8) | œufs, nids, larves, juvéniles par famille, gravides | Codex | 33 | 66 | 1,2 Mo | **P1** |
| **B — Flore et algues** (lot 10 et algues du lot 12) | 17 plantes + cultivar, tapis, flottantes | Codex | 18 | 54 | 8,8 Mo | P1/P2 |
| **C — Vie du bac** (lots 11, 12) | salissures, algues, nourriture, microfaune (loupe) | Codex | 35 | 66 | 2,0 Mo | P1/P2/P3 |
| **A2 — Variétés** (lot 9) | souches et variantes | Codex | 29 | 21 | 2,8 Mo | P2 |
| **E — Catalogue, vague 1** (lot 15) | 30 espèces | Codex | 30 | 90 | 14,4 Mo | P2 |
| **D — Accessoires et environnement** (lots 13, 14) | outils, meuble, pièces | Codex | 28 | 53 | 21,8 Mo | P3 |
| **Total** | | | **173** | **350 fichiers pour 132 modèles** | **≈ 53 Mo** | |

Les nombres du tableau sont ceux du registre. Le poids total attendu (≈ 53 Mo) représente environ 10 % du poids actuel (554 Mo) ; le nettoyage du Pack 0 en retirerait 182 Mo. **Estimation de conception**, à confirmer à la première livraison de chaque pack.

### Tableau récapitulatif par lot

| Lot | Sujet | Entrées | Modèles GLB | Fichiers (LOD) | Poids estimé | P1 | Complexité | Dépendances principales |
|---:|---|---:|---:|---:|---:|---:|---|---|
| 8 | Reproduction et croissance | 33 | 22 | 66 | 1,2 Mo | 21 | moyenne | E-OEUF, E-JUV, E-NID, E-BERRY, E-GRAVIDE |
| 9 | Variétés | 29 | 7 | 21 | 2,8 Mo | 0 | haute (génétique) | E-VARIETE (génotype) |
| 10 | Flore | 18 | 18 | 54 | 8,8 Mo | 10 | moyenne | E-FLORE, E-TAPIS, E-FLOTTANTE, E-MOUSSE |
| 11 | Microfaune | 10 | 9 | 9 | 0,9 Mo | 0 | basse | E-LOUPE, E-MICROFAUNE |
| 12 | Matière organique | 25 | 19 | 57 | 1,0 Mo | 13 | moyenne | E-ALGUE, E-GRIME, E-DEBRIS, E-NOURRITURE |
| 13 | Accessoires | 17 | 17 | 23 | 1,0 Mo | 0 | haute (mécanique) | E-OUTILS, E-PONDOIR |
| 14 | Environnement | 11 | 10 | 30 | 20,8 Mo | 0 | haute | E-BAC-PARAM, E-MEUBLE, E-PIECE |
| 15 | Catalogue vague 1 | 30 | 30 | 90 | 14,4 Mo | 0 | haute (fiches sourcées) | E-ESPECE |
| 16 | Contre-expertise | 21 | 0 | 0 | 2,3 Mo | 21 | moyenne | E-PLANCHE, E-LOD-TEX |

## 4. Ordre proposé

1. **Pack 0** (Claude Code) et **Pack F** (Codex) en parallèle : le premier rend le moteur capable de montrer les nouveaux assets, le second vérifie que ce que l'on a est bon.
2. **A1** (reproduction et croissance), car c'est ce qui manque le plus à l'écran et que tout le simulateur est prêt.
3. **B** (flore) et la partie algues/salissures de **C**.
4. **A2** (variétés), une fois le génotype en place.
5. **E** (catalogue, vague 1), une fois les fiches sourcées.
6. **D** (accessoires, environnement) en dernier : valeur surtout visuelle.

## 5. Ce que fait Claude Code (hors Codex)

**Pack 0** (détaillé dans `CONTRATS_TECHNIQUES_CAMPAGNE_3.md` §6) :
- E-LOD-TEX : lire les textures partagées par URI entre LOD et tailles ; nettoyer ou ne plus livrer ce qui n'est pas chargé ; mesurer les gains.
- E-OEUF / E-NID / E-BERRY / E-JUV / E-GRAVIDE : rendu des pontes, nids, œufs sous l'abdomen, juvéniles, gravidité (morph targets).
- E-VARIETE : génotype, héritage, variantes de texture/morph ; reproduction avec transmission.
- E-ALGUE / E-GRIME / E-DEBRIS : rendu des états déjà simulés.
- E-LOUPE / E-MICROFAUNE : caméra macro, nuages de sprites.
- E-FLORE et suivants : entrées `plants.ts`, tapis et flottantes instanciés.
- E-ESPECE : fiches sourcées pour la vague 1.
- E-PLANCHE : outil de revue visuelle.
- Mesures de performance avec `PROTOCOLE_PERFORMANCE.md` sur la machine de Lucas.

## 6. Risques et décisions pour Lucas

1. **Poids du dépôt (806 Mo)** : ajouter 53 Mo est acceptable, mais le dépôt grossit à chaque version d'un fichier. Options sans coût : (a) Pack 0 retire les fichiers inutilisés ; (b) Codex livre uniquement ce que le moteur charge ; (c) archiver les sources hors du dépôt. Toute option payante (Git LFS payant, stockage externe) **nécessite ton accord**.
2. **Plantes réglementées** : *Pistia stratiotes* (vérifié sur la liste de l'Union), *Cabomba* déjà présent (vérifié) ; *Limnobium* et *Hygrophila* non vérifiés. Décision : avertir, exclure, ou autoriser avec mention.
3. **Bien-être des variétés** (queues halfmoon, télescopes, ranchu) : quelles conséquences veux-tu rendre visibles ?
4. **Dette scientifique** : 58 fiches « provisoires » ; je recommande de ne rien ajouter au catalogue (lot 15) tant qu'une fraction n'est pas sourcée.
5. **Pièces entières** : ~9 Mo chacune ; utiles si tu veux une vue extérieure, sinon à abandonner.
6. **Performance** : non mesurée sur machine réelle ; aucune promesse avant le protocole.

## 7. Ce qui est vérifié et ce qui ne l'est pas

**Vérifié** (script ou lecture du code) : inventaire des fichiers et des poids ; intégration réelle (ce qui est chargé) ; textures dupliquées (mêmes empreintes) ; absence de rendu pour œufs, juvéniles, algues, mulm ; espèces avec modèle ; budgets triangles et absence d'erreur de validation des manifestes ; recherche réglementaire pour *Cabomba*, *Pistia*, *Salvinia molesta*.
**Non vérifié** : contre-expertise visuelle de chaque modèle ; performances GPU, FPS, VRAM, 24 h ; statut réglementaire de *Limnobium laevigatum* et *Hygrophila polysperma* ; noms et tailles des 30 espèces de la vague 1 (à confirmer par fiches sourcées) ; poids estimés des nouveaux assets (hypothèses de conception).

## 8. Sources réglementaires consultées
- Règlement d'exécution (UE) 2016/1141 et ajouts : https://eur-lex.europa.eu/eli/reg_impl/2016/1141/2025-08-07/eng/pdf
- EPPO : https://gd.eppo.int/reporting/article-7409
- Liste des EEE préoccupantes pour l'Union : https://en.wikipedia.org/wiki/List_of_invasive_alien_species_of_Union_concern
- Annexe consolidée : https://www.legislation.gov.uk/eur/2016/1141/annex/data.htm?view=plain (version britannique, à ne pas confondre avec la liste de l'UE actuelle).
