# AQUASCAPE — CAMPAGNE 2 DE PRODUCTION 3D (lots 2 à 7)

Version réécrite le 10 déc. 2026 à partir du prompt de Lucas : mêmes ambitions, mais alignée sur les données du jeu, avec arrêts de validation et contrat d'animation à valider pour les invertébrés et les coraux.

# 1. Mission

Tu poursuis la production des modèles 3D d'AquaScape (dépôt `luchilive/aquascape`, branche `proto-3d`, base : le dernier commit que Claude te communique ; `de40082` ou plus récent). Le lot 1 est livré et intégré. Cette campagne commence par une retouche, puis les poissons du jeu sans modèle, puis 47 nouvelles références du catalogue.

Périmètre : **poissons, invertébrés, coraux seulement.** Plantes, roches, bois, sols, équipements et fonds de bac sont hors périmètre (liste dans `docs/LISTE_MANQUANTS_3D.md`).

# 2. Direction artistique

AquaScape doit être aussi réaliste dans son apparence que dans son gameplay. Le néon bleu validé par Lucas est le **minimum** qualitatif. Pas de poissons cartoon, de géométrie grossière, de texture simpliste, de couleurs artificielles, de nageoires rigides, de modèle générique recoloré, de corail en plastique, ni de pixelisation dans les textures : la pixelisation sera ajoutée par Claude dans le moteur. Un export réussi n'est pas une validation artistique : un modèle techniquement valide mais médiocre se refait.

# 3. Ordre et arrêts (règle absolue)

**Après chaque lot, et après chaque modèle pilote, tu t'arrêtes et tu attends la validation de Lucas, transmise par Claude.** Tu n'enchaînes jamais deux lots. À l'intérieur d'un lot autorisé, tu avances en autonomie, avec contrôle complet avant de rendre.

| Lot | Contenu |
|---|---|
| 2 | Retouche du guppy femelle (voir `docs/MESSAGE_CODEX_GUPPY_F.md`) + les 9 poissons du jeu sans modèle |
| 3 | Eau douce communautaire (11 fiches du catalogue) |
| 4 | Fond et cichlidés (10) |
| 5 | Poissons marins (9) |
| 6 | Invertébrés (9 du catalogue + 3 du jeu) — **pilote d'abord** |
| 7 | Coraux (8) — **pilote d'abord** |

Le lot 2 est prioritaire : ce sont les espèces que le joueur a déjà dans son bac.

# 4. Références à produire

Les identifiants ci-dessous sont ceux du code (`src/data/species.ts` pour le jeu, `src/data/knowledge.ts` pour le catalogue). **Le catalogue fait foi pour l'espèce.** Si tu penses qu'un taxon est discutable, tu produis celui du catalogue et tu documentes ton avis pour Claude.

## Lot 2 — poissons du jeu (id → taille adulte du jeu)
| id | Nom | Taxon | Adulte |
|---|---|---|---:|
| discus | Discus | *Symphysodon aequifasciatus* | 17 cm |
| piranha | Piranha rouge | *Pygocentrus nattereri* | 35 cm |
| oscar | Oscar | *Astronotus ocellatus* | 30 cm |
| clown | Poisson-clown ocellaris | *Amphiprion ocellaris* | 8 cm |
| chromis | Demoiselle verte | *Chromis viridis* | 8 cm |
| gramma | Gramma royal | *Gramma loreto* | 8 cm |
| pseudo | Pseudochromis fridmani | *Pseudochromis fridmani* | 7 cm |
| yellowtang | Chirurgien jaune | *Zebrasoma flavescens* | 20 cm |
| bluetang | Chirurgien bleu | *Paracanthurus hepatus* | 30 cm |

## Lot 3 — eau douce communautaire
`faux_neon` *Paracheirodon simulans* · `tetra_amande` *Hyphessobrycon amandae* · `nez_rouge` *Hemigrammus rhodostomus* (et **non** *Petitella bleheri*) · `danio` *Danio rerio* · `neon_chinois` *Tanichthys albonubes* · `molly` *Poecilia sphenops* · `platy` *Xiphophorus maculatus* · `xipho` *Xiphophorus hellerii* (épée du mâle) · `betta` *Betta splendens* (nageoires très détaillées) · `gourami_miel` *Trichogaster chuna* (pelviennes filamenteuses) · `barbus_tetrazona` *Puntigrus tetrazona*.

## Lot 4 — fond et cichlidés
`cory_paleatus` *Corydoras paleatus* · `cory_sterbai` *Corydoras sterbai* (genre aujourd'hui *Hoplisoma* : mêmes animaux, garde l'id du jeu) · `otocinclus` *Otocinclus* spp. (choisis une espèce représentative, documente-la) · `pangio` *Pangio kuhlii* · `ramirezi` *Mikrogeophagus ramirezi* · `apisto` *Apistogramma cacatuoides* · `pelvicachromis` *Pelvicachromis pulcher* · `labidochromis` *Labidochromis caeruleus* · `multifasciatus` *Neolamprologus multifasciatus* · `poisson_rouge` *Carassius auratus* (forme classique).

## Lot 5 — marins
`clown_percula` *Amphiprion percula* (**modèle distinct** de l'ocellaris) · `kauderni` *Pterapogon kauderni* · `magnifica` *Nemateleotris magnifica* · `cinctus` *Cryptocentrus cinctus* (et **non** *Gobiodon okinawae*) · `blenny_fasciatus` *Salarias fasciatus* · `mandarin` *Synchiropus splendidus* · `halichoeres` *Halichoeres chrysus* · `centropyge` *Centropyge bispinosa* · `pseudocheilinus` *Pseudocheilinus hexataenia*.

## Lot 6 — invertébrés
Du jeu : `neocaridina` (crevette cerise), `neritina` (néritine), `lysmata` (crevette nettoyeuse *Lysmata amboinensis*). Du catalogue : `caridina` *Caridina multidentata* · `melanoides` *Melanoides tuberculata* · `alpheus` *Alpheus* spp. (une espèce représentative, documentée) · `trochus` *Trochus* spp. (*Tectus niloticus* est acceptable : même animal, nom actuel) · `nassarius` *Nassarius* spp. (une espèce de récif, documentée) · `paguristes` bernard-l'ermite *Paguristes* spp. (et **non** *Clibanarius*) · `mespilia` *Mespilia globulus* · `tridacna` *Tridacna* spp. · `entacmaea` *Entacmaea quadricolor*.

## Lot 7 — coraux (regroupements aquariophiles, pas des taxons stricts)
`soft_sarcophyton` · `soft_xenia` · `zoa` (*Zoanthus*/*Palythoa*) · `lps_euphyllia` · `lps_goniopora` · `sps_montipora` · `sps_acropora` · `tubastraea`.

Taxons du lot 2 confirmés dans `species.ts` et `knowledge.ts` (statut « provisoire », rien n'est encore validé). Longueur de corps du jeu pour discus, piranha et oscar : celle du tableau ; les fiches de la littérature citent 14 cm SL (discus) et 35 cm SL (piranha, oscar) : si l'écart de 17 cm pour le discus te paraît gênant visuellement, signale-le, ne le corrige pas toi-même.

# 5. Contrat technique (identique au lot 1, sauf mention contraire)

Tu ne modifies pas ce contrat sans accord écrit de Claude. Rappel : 1 unité = 1 cm ; glTF +Y haut, +Z avant ; racine nommée comme le fichier, rotation identité, échelle 1 ; poissons : origine à mi-corps, longueur de corps (hors nageoires) égale à celle du jeu ; 19 os aux mêmes noms que le néon ; clips `swim_slow`, `swim_fast`, `idle_hover`, `turn_left`, `turn_right`, `eat`, `sick`, `dead` (2 s, 24 i/s, boucle) ; 3 LOD ; un matériau principal, double face, alpha MASK 0,35 ; cartes KTX2 (couleur, normale, ORM, alpha ORM = masque de variation) ; Meshopt ; manifeste JSON ; noms de dossiers = id du jeu.

- **Budgets** : petits poissons 3 000/1 200/400 triangles, moyens 8 000/3 000/1 000, moins de 400 000 octets par poisson (manifeste compris). **Avant de produire un lot**, tu m'envoies tes budgets proposés par catégorie (grands poissons : discus, oscar, piranha, chirurgiens ; invertébrés ; coraux) et tu attends mon accord.
- **Dimorphisme sexuel** : un GLB par sexe, dossiers `<id>-m` / `<id>-f`, manifeste `id` du jeu + `sex`. Liste-moi ceux que tu produis : mon code ne gère aujourd'hui le sexe que pour le guppy et je dois l'étendre.
- **Variations individuelles** : masques et paramètres plutôt que multiplication de fichiers ; vingt individus de la même espèce ne doivent pas ressembler à vingt clones.
- **Animations spécialisées** (fouissage, broutage, repos, défense, parade, enfouissement) : propose-les, ne les ajoute pas sans coordination.
- **Optimisation** : mutualisation de matériaux et de textures, peu d'appels de dessin. Tu ne déclares **aucune** performance 4K ou 24 h validée sans test correspondant.

# 6. Invertébrés et coraux : pas de contrat imposé

Ne force pas le squelette de poisson. Ces familles n'ont **aucune mécanique de jeu** pour l'instant : rendu seulement (croissance, bouturage, réaction à la lumière ou au courant seront décidés plus tard).

**Procédure pour chacun des lots 6 et 7 :**
1. Produis d'abord **un seul pilote** : la crevette cerise (`neocaridina`) pour les invertébrés, les euphyllies (`lps_euphyllia`) pour les coraux.
2. Écris avec lui une **proposition de contrat d'animation** (os, formes clés, animation procédurale dans le moteur, etc.) avec le coût estimé et les alternatives.
3. Arrête-toi. Claude et Lucas valident ; seulement ensuite tu produis le reste du lot.

Pour les coraux, prévois si pertinent trois stades visuels (bouture, colonie intermédiaire, colonie mature) et des variations naturelles, mais présente-les comme des assets de rendu : aucune biologie n'est simulée.

# 7. Identification scientifique

Avant chaque modèle : vérifie l'id et la fiche dans les données du jeu, consulte des photographies de vrais spécimens (anatomie seulement : aucune texture, aucun modèle ni aucune ressource tierce reprise), vérifie la taille adulte, les différences sexuelles, les variations naturelles et les mouvements caractéristiques. Les noms commerciaux couvrant plusieurs espèces (otocinclus, apisto, troque, nassarius, bernard-l'ermite, coraux) : choisis une espèce représentative, documente-la et signale-la. Ne remplace jamais un taxon du catalogue par un autre.

# 8. Livrables par lot

- Patch du dépôt **limité à `public/models/`** (GLB, manifestes, et seulement ce qui doit être servi par le jeu).
- Sources `.blend`, textures source et scripts de génération dans un **dossier séparé** (`tools/models/`), livrés à part et non destinés au dépôt Git du jeu.
- Planche de présentation, vues de face, profil, dessus et trois-quarts, aperçus animés.
- **Mini-rapport du lot** (pas de PDF unique à la fin) : triangles, matériaux, os, appels de dessin, poids des fichiers, mémoire estimée, animations, variations, références anatomiques consultées, résultats de validation, limites et défauts connus, instructions d'intégration pour Claude.
- Registre JSON du lot (id du jeu, taxon, catégorie, variantes, statut de production, statut de validation) cumulatif d'un lot à l'autre.

# 9. Coordination

Claude est responsable du moteur, de l'interface et de l'intégration ; Codex de la production des modèles. Tu ne modifies pas le moteur de simulation, l'économie, l'interface ni les sauvegardes, et tu limites tes modifications aux répertoires graphiques. Si une évolution du moteur est nécessaire, rédige une demande technique précise pour Claude.

# 10. Règles absolues

Aucun service payant, aucun achat de modèles, aucune ressource tierce non autorisée, aucun résultat inventé, aucun modèle générique présenté comme une espèce réaliste, aucun changement majeur du moteur sans accord de Claude, aucun déploiement en production, aucune baisse injustifiée de qualité, aucune modification du travail validé sans raison documentée (la retouche du guppy femelle est la seule demandée).

# Objectif

Observer un aquarium AquaScape pendant des heures et avoir l'impression de regarder de véritables organismes vivants. Le néon bleu validé est un point de départ, pas une limite.
