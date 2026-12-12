# État des 43 décisions et propositions — Master Prompt V3.0 (état au 10 déc. 2026)

Source : `AquaScape_Master_Prompt_V3.0.pdf` (31 décisions + 12 propositions = 43). Légende : **Fait** = vérifié avec preuve ; **Partiel** = une partie existe ; **Absent** = rien ; **À vérifier** = je n'ai pas contrôlé dans le prototype 3D. « Moteur » = `src/sim` ; « proto » = `proto3d.html`. Aucune ligne n'est « Fait » sans preuve : aucune ne l'est entièrement.

| # | Sujet | État | Preuve / ce qui manque |
|---|---|---|---|
| 1 | Commencement de partie | Partiel | Départ sans bac ni matériel, capital, achat libre, sans kit (tests `newgame.test.ts` + navigateur). Budgets 1 200 / 2 500 / 4 000 / 6 000 / 10 000 / illimité / libre proposés à l'écran de départ. Construction assistée : onglet « Guide » de l'Atelier (11 étapes lues sur l'état du bac et sur les mesures du joueur, jamais bloquantes), conseils avant achat dans FishLand, désactivable (`guide.ts`, `guide.test.ts`). **Manque** : équilibrage des budgets sur V2/V3 ; guide limité à l'installation, non étendu à l'entretien ni au marin avancé. |
| 2 | Progression pédagogique | Partiel | Missions et encyclopédie existent ; guide d'installation ; 9 missions pédagogiques validées par les actions réelles du joueur dans la partie de zéro (`lessons.ts`, `lessons.test.ts`). **Manque** : tutoriels, carnet de compétences, distinctions, conseiller ; missions pédagogiques limitées à l'installation et aux premiers soins (pas de marin, fertilisation, acclimatation). |
| 3 | Temps hybride et absences | Partiel | Hybride ×6, rattrapage hors ligne, absence testée sur 15 jours sans pénalité artificielle (`AUDIT_SIMULATION` §18), page `ECHELLES_DE_TEMPS.md`. **Manque** : algues après absence non reproduites ; accélération manuelle à vérifier dans le proto ; défaut hybride non validé en bac peuplé. |
| 4 | Alimentation réaliste | Partiel | Aliments, distributeurs, particules visibles, compétition alimentaire (moteur). Ancistrus survit avec entretien (essais §18). **Manque** : emplacement/vitesse d'immersion, péremption, nutrition individuelle à vérifier ; graine défavorable de l'Ancistrus non retestée. |
| 5 | Préparation et cyclage | Partiel | Cycle bactérien simulé, bactéries en bouteille non magiques, tests d'eau dans l'Atelier. **Manque** : pierres vivantes/masses colonisées à vérifier, suivi de maturation dédié. |
| 6 | Animalerie et économie | Partiel (étendu) | Catalogue commun unique (`sim/commerce.ts`) : poissons, nourritures, consommables, matériel, plantes et décor (colis au dépôt, installés depuis l'Atelier sans second paiement) ; stocks et promotions du jour (graine par jour), ruptures ; panier, frais de port, express, commandes payées à l'ordre et livrées en temps réel (aussi hors ligne), annulation avant expédition, renvoi remboursé si le bac n'est plus prêt ; vitrine FishLand. FishMarket (revente des nés au bac), plus de revenu passif en partie de zéro. Tout passe par `g.money`, `g.inv` et `buyFish` (pas de deuxième économie). **Paramètres de conception, non observés sur le marché réel** : délais, port, stocks, promotions. **Manque** : plusieurs fournisseurs, sol/substrat commandable (dépend du volume et de l'épaisseur du bac), occasion et négociation, réputation des vendeurs, factures et boîte mail, garanties/SAV, fournisseurs avec arrivages propres.
| 7 | Maintenance et automatisation | Partiel | Moteur : changements d'eau, vitres, siphon, pannes, distributeurs, ATO. **Manque** : carnet de maintenance, usure/colmatage détaillés et équipements de secours à vérifier ; seul le changement d'eau est dans l'Atelier. |
| 8 | Comportements individuels | Partiel | Individus simulés avec traits et état. **Manque** : hiérarchie, mémoire, relations : à vérifier. |
| 9 | Reproduction et génétique | Partiel | Vivipares et pontes (corydoras) simulés ; vente des nés au bac. **Manque** : hérédité, lignées, incubation buccale, etc. |
| 10 | Croissance végétale | Partiel | Biomasse des plantes dans le moteur. **Manque** : stades 3D, carences visibles : à vérifier. |
| 11 | Maladies et traitements | Partiel | Points blancs, cryptocaryon, infection bactérienne ; médicaments. Médicaments par substance (`src/data/meds.ts`, tests `meds.test.ts`) : un antibactérien à dose faible n'élimine plus les crevettes (8/8 vivantes contre 0/8 avec l'antiparasitaire) ; valeurs = paramètres de conception sans source. **Manque** : bibliothèque de maladies complète, autres substances, sensibilité par groupe d'invertébrés (`docs/RECHERCHES_MEDICAMENTS.md`). |
| 12 | Marin et récifal | Partiel | Salinité, Ca, Mg, écumeur, ATO, récif de démonstration. Contrat 3D invertébrés et coraux écrit (`CONTRAT_INVERTEBRES_CORAUX.md`, `contracts.ts` + validateur testé) : proposition non validée. **Manque** : simulation des coraux (aucune), modèles 3D, anémones, microfaune. |
| 13 | Aquascaping libre | Absent (proto) | Pas d'éditeur 3D dans le proto. |
| 14 | Courants | À vérifier | Pompes comme équipement ; pas de champ de courant vérifié. |
| 15 | Événements et imprévus | Partiel | Pannes d'équipement et coupures observées dans les journaux. **Manque** : canicules, fuites, configuration par mode. |
| 16 | Plusieurs aquariums | Partiel | Moteur multi-bacs et transferts ; proto mono-bac. |
| 17 | Journal du bac | Partiel (étendu) | Notes du joueur (4 types, modifiables), frise mêlée aux événements du moteur, filtres, recherche, courbe annotée, export texte, notes conservées à l'export/import. Actions du joueur inscrites automatiquement (regroupées ×n). **Manque** : photos, rappel programmé, actions de déplacement d'un poisson ou de marche/arrêt d'un appareil. |
| 18 | Assistant aquariophile | Absent | Seuls des conseils statiques. |
| 19 | Ambiance sonore | À vérifier | Réglage son présent ; sons non contrôlés. |
| 20 | Mode vacances | Partiel | Panneau « Vacances » (vraies parties) : durée au choix, constats (distributeur, osmolateur, équipements usés ou en panne, entretien, absence d'onduleur dans le jeu), gestes d'avant-départ (remplir distributeur et osmolateur, ration), prévision par 3 simulations du moteur sur copies (non garantie). Aucune protection automatique. **Manque** : onduleur dans le catalogue, programmation d'éclairage depuis ce panneau, tuteur d'absence, validation des coefficients (famine, évaporation, coupures). |
| 21 | Photo, vidéo, timelapse | Absent | Seulement l'outil de capture de développement. |
| 22 | Marché de l'occasion | Absent | LeBonFish = page d'attente. |
| 23 | Bourse aquariophile | Absent | — |
| 24 | Concours et biotopes | Absent | AquaConnect = page d'attente. |
| 25 | Laboratoire expérimental | Absent | FishLab = page d'attente. |
| 26 | Conception prévisionnelle et devis | Absent | — |
| 27 | Personnalisation | Partiel | Réglages de rendu et d'ambiance. |
| 28 | Application compagnon iPhone | Non étudiée | Synchronisation gratuite à étudier ; un transfert manuel n'est pas une synchro. |
| 29 | Mode fond d'écran | À vérifier | Existe (clé de sauvegarde séparée) ; non retesté ici. |
| 30 | Généalogie et carnet de vie | Absent | — |
| 31 | Internet intégré | Partiel | Registre de 12 sites ; WikiFish, FishLand, FishMarket ouverts ; services centraux partagés (pas de deuxième économie). **Manque** : 9 sites en attente. |
| 32–43 | Propositions : marques fictives, messagerie/facturation, sauvetage, organismes surpris, FishSocial, activités pro, microscope, AquaConnect, garanties/SAV, location, réputation vendeurs, carnet naturaliste | Non étudiées | Phase 7 de la feuille de route, après validation de Lucas. FishSocial et AquaConnect n'existent que comme pages d'attente. |

## Les 10 corrections prioritaires (section 54)
1. Échelles de temps : documentées (`ECHELLES_DE_TEMPS.md`) — **fait côté documentation**, valeurs à valider.
2. Ancistrus : survit avec entretien dans mes essais ; graine défavorable non retestée — **partiel**.
3. Sol nutritif acidifiant : comportement attendu sans tampon ; correction non faite — **non traité**.
4. Médicaments toxiques pour tous les invertébrés — **partiel** : toxicité par substance et suivi par substance ; coefficients non sourcés, deux produits seulement.
5. Sauvegarde du proto 3D : sauvegarde auto avec copies de secours pour la partie de zéro — **partiel** (pas d'export/import, pas de migration testée).
6. Commencement de partie dans le proto — **partiel** (voir décision 1).
7. Données scientifiques confirmées — **non traité** (toutes les fiches restent « à vérifier »).
8. Coraux — **contrat 3D proposé** ; simulation et modèles absents.
9. Coût graphique par poisson — **non traité** ici ; protocole de test écrit (`PROTOCOLE_PERFORMANCE.md`).
10. Profilage prolongé sur le PC final — **à faire par Lucas**.

## Écart à signaler
Le Master Prompt demande de ne pas modifier massivement `proto-3d` pendant la contre-expertise de Codex (section 58) tout en autorisant les travaux déjà autorisés. Les ajouts de cette session sont des fichiers nouveaux (`session`, `start`, `atelier`, `internet`) plus des branchements dans `main.ts`, sans toucher la version principale.


## Sauvegarde : export, import, migrations (10 déc. 2026)
Fichier d'export enveloppé (`app`, `format`, `rev`, date, somme de contrôle) ; import refusant fichier tronqué, étranger, modifié ou issu d'une version plus récente, sans toucher à la partie en cours ; copie « Avant le dernier import » ; restauration des copies de secours ; révision de format 3 (concentrations de médicaments par substance). Interface dans les réglages du prototype. Testé : 6 tests (aller-retour, ancienne partie, idempotence, refus) et un essai réel de restauration dans le navigateur. Non testé : téléchargement et sélection d'un vrai fichier depuis le sélecteur, partie multi-aquariums très volumineuse.


## Garantie, SAV et pièces détachées (10 déc. 2026, proposition 40)
Chaque appareil installé porte une référence et une date d'installation (heures de bac). En panne : diagnostic en clair, réparation personnelle immédiate (35 % du prix, déjà existante), pièce de rechange commandée (18 %, livrée en 3 h réelles, pose sur un appareil en panne), ou retour au fournisseur (gratuit sous garantie de 365 jours de bac, 25 % sinon, 6 h réelles ; l'appareil quitte le bac et revient neuf ou réparé ; traité aussi hors ligne ; remboursé si l'appareil est retiré entre-temps). Anciennes parties : garantie « inconnue », jamais inventée. Interface : Atelier › Appareils & SAV ; Internet › Pièces. 8 tests. **Paramètres de conception, non observés sur le marché réel** : durée de garantie, ratios de prix, délais. **Manque** : cas d'exclusion de garantie (mauvais usage), pièces détachées par composant, réputation et qualité du SAV selon le fournisseur, courriels de suivi.

## Second fournisseur PlantFish et jauges de temps (10 déc. 2026)
**PlantFish** (plantes, décor, éclairage et CO₂, engrais) s'ajoute à FishLand dans le même catalogue central : aucune seconde économie ni second inventaire (§55). Prix −10 % sur les plantes, −5 % sur le décor et les engrais ; port 6,90 € (offert dès 45 €) contre 4,90 € (dès 60 €) ; +1 h de délai ; arrivage hebdomadaire (jour sans rupture, stocks élargis, signalé « arrivage du jour »). Stocks et promotions sont indépendants par fournisseur ; chaque commande retient son fournisseur. 4 tests. **Paramètres de conception, non observés sur le marché réel.** **Manque** : fournisseur ReefLand (attend corail/invertébrés), occasion, réputation.
**Jauges de temps** (`src/core/gauge.ts`) : horloge murale (mélange d'eau de mer, commandes, retour SAV) et temps de simulation (tableau de bord « Minuteries du bac » : dernier changement d'eau, réserves CO₂/osmolateur/distributeur, usure des appareils, éclosion des pontes ; Atelier › SAV : usure et garantie). Traitements : minuterie par substance (agit encore X h, disparu dans Y h de bac), calculée avec les constantes du moteur (0,006/h, seuil d'action 0,08 : paramètres de conception non sourcés) + gravité moyenne de la maladie. **Manque** : quarantaine, vacances (autonomie), croissance des alevins. Le repère de 7 jours du changement d'eau est un repère de conception.

## Missions : lancement, quotidiennes, hebdomadaires, mensuelles (10 déc. 2026)
Panneau repliable à gauche (remplace l'étiquette « Prototype… »). **Lancement** : partir de zéro (sol, pierres/racines, plantes en option, filtre, chauffage, éclairage, remplissage, mise en marche, mesures, cycle, premiers poissons), coché sur l'état réel du bac et masqué en construction libre (décision 1/2). **Périodiques** : 3 quotidiennes, 3 hebdomadaires, 2 mensuelles, tirées de façon déterministe (graine = clé de période, heure locale, semaine ISO) parmi celles réalisables dans la partie ; progression lue dans les compteurs d'actes réels (nourrir, tester, changer l'eau, siphonner, vitres, tailler, entretenir) depuis le début de la période, ou dans l'état du bac (jours stables/propres). Récompense : **XP seulement, jamais d'argent** (pas d'économie parallèle). Cibles et XP = paramètres de conception à équilibrer. 6 tests. **Manque** : missions liées aux événements/concours, séries (« streaks »), missions de reproduction/aquascaping, rattrapage d'une période manquée.
Fusion (10 déc.) : l'ancien panneau « Missions » du dock est supprimé ; ses objectifs de long terme (premier cycle, banc, eau stable, naissance…, avec réclamation XP + bonus) sont une section « Objectifs » du panneau de gauche, qui affiche aussi le niveau. Le bouton Missions du dock et la touche M ouvrent/ferment ce panneau.

## Éclairage classique / haut de gamme (10 déc. 2026)
Deux familles de rampes : **classique** (blanc chaud fixe, rampes existantes) et **haut de gamme** (`led_smart100` eau douce 640 €, `led_smart_marine100` mer 790 €, niveau 3, `smart: true`) dont la couleur suit l'heure locale dans la scène 3D (aube ambrée, midi blanc froid, couchant orangé, nuit bleu lune ; palette bleutée en récif) et dont les rampes d'aube/crépuscule durent 1,5 h au lieu de 40 min. Puissance lumineuse (PAR) comparable à la rampe plantes : **le gain est visuel et un rythme plus progressif, pas une croissance supérieure**. Couleurs, durée de rampe et prix = paramètres de conception. 2 tests. **Manque** : réglage manuel du spectre/de la courbe par le joueur, sunrise/sunset personnalisés, effet de la couleur sur la photosynthèse ou les algues (non modélisé), apparence 3D propre à chaque modèle de rampe. Le bouton Missions du dock n'apparaît plus en démo (il n'y fait rien).
Réglages de lampe (10 déc., Atelier › Matériel) : pour chaque rampe installée, allumage, extinction et intensité (toutes les rampes, avec effet réel sur la simulation) ; pour le haut de gamme en plus durée d'aube/crépuscule (0,25–3 h) et teinte (plus chaude/plus froide). La courbe de couleur suit la photopériode choisie (aube à l'allumage, couchant à l'extinction). **Manque** : réglage point par point de la courbe, préréglages enregistrés, réglage depuis le tableau de bord.
Bouton « i » (10 déc.) : sur chaque produit des sites marchands (Internet, 7 onglets) et du matériel de l'Atelier, une fiche dépliable lit les définitions du jeu (caractéristiques, conseils, description). **Manque** : fiche dans la Boutique intégrée (ses cartes montrent déjà nom latin et description), fiches de pièces avec compatibilité détaillée.
Budget et sol en 3D (10 déc.) : le budget s'affiche en permanence en haut à gauche (partie réelle) ; l'Atelier › Sol propose une épaisseur libre de 1 à 15 cm (curseur + champ) avec, sur chaque sol, le volume et le prix calculés pour l'épaisseur choisie, et rappelle le remboursement de 40 % de l'ancien sol. **Manque** : réglage de la pente dans la version 3D (fixée à 0,5), confirmation avant achat, aperçu de l'épaisseur dans la scène.
Pente du sol en 3D (10 déc.) : Atelier › Sol propose en plus de l'épaisseur une pente 0–100 % avec profil dessiné (hauteur devant / fond) et volume/prix recalculés ; la pente choisie est celle réellement installée. **Manque** : aperçu du profil dans la scène avant achat.

## Campagne 2 / lot 2 — 9 modèles GLB intégrés (10 déc. 2026)
Livraison Codex vérifiée (SHA256SUMS : 0 écart) : discus, piranha, oscar, clown, chromis, gramma, pseudo, yellowtang, bluetang (27 GLB + 9 manifestes, 2,95 Mo, < 400 ko par espèce, 19 os, 8 clips). Intégrés dans `GLB_FILES` avec les tailles adultes de `SPECIES` (identiques aux manifestes) ; repli procédural conservé. Vérifié : 27 fichiers servis et valides (en-tête glTF), rendu en studio du clown et du chirurgien bleu. **Non fait** : validation artistique de Lucas pour les 9 espèces (en attente), masque de variation ORM-alpha par individu, ancres anatomiques, test de performance PC. Limites déclarées par Codex : membranes non transmissives, dents/rayons simplifiés, motifs parfois trop réguliers, nage non validée quantitativement.

## Lot 2 Codex — validé par Lucas (2026-12-10)
- Décision : Lucas valide le lot 2 (9 espèces GLB) tel quel ; les améliorations viendront plus tard.
- Contrôle technique avant validation : les 9 espèces s'affichent en studio (`?studio=<id>&glb`) avec leurs textures (discus, piranha, oscar, chromis, gramma, pseudochromis, chirurgien jaune ; clown et chirurgien bleu vus avant).
- Non mesuré : nage en bac, performance avec beaucoup de GLB, masque de variation ORM-alpha, ancrages anatomiques.
- Retouches à renvoyer à Codex plus tard : membranes non transparentes, dents/rayons simplifiés, motifs trop réguliers, couleurs un peu pâles (piranha, chromis).

## Sol : message clarifié (2026-12-10)
- Bac rempli sans sol : le message explique qu'il faut vider le bac (onglet Eau) avant de poser un sol.
- Le rechargement de la scène après un changement de sol est voulu (reconstruction du monde 3D).

## Objectifs : plus de récompense sur bac vide (2026-12-10)
- Constat (test navigateur) : « Aucune perte » et « Nitrates maîtrisés » étaient réclamables sans aucun poisson (XP + € gratuits).
- Correction : « Aucune perte » exige d'avoir hébergé au moins un poisson ; « Nitrates maîtrisés » exige des poissons présents.
- Vérifié : « Réclamer » crédite XP et € une seule fois, le bouton disparaît.

## Vérifications navigateur (2026-12-10)
- Barre de chargement : présente (300 px, animée), visible environ 1,5 s avant la disparition de l'écran de chargement.
- Plein cadre (touche C) : vitre masquée, caméra rapprochée ; rendu non jugé sur bac vide sans eau.
- « Effacer ma partie » : bouton et confirmation présents dans le code ; non cliqué (suppression irréversible de la sauvegarde locale).
- Jauge de mélange d'eau salée : n'existe que dans l'interface pixel (`src/ui/water.ts`) ; la 3D n'affiche qu'un message texte. À ajouter.

## Eau de mer dans l'Atelier 3D (2026-12-10)
- Atelier › Eau, bac d'eau salée : carte « Eau de mer artificielle » (quantité 50–1200 L, salinité 30–38 ‰, sel nécessaire, stock de sel), bouton Préparer et jauge « Mélange et brassage » qui se rafraîchit seule. Même moteur que l'interface pixel (`prepareSaltwater`, `saltReady`) ; aucune règle modifiée.
- Vérifié en navigateur (bac converti en eau salée temporairement, sauvegarde restaurée ensuite) : refus sans sel avec le message du moteur ; achat de sel ; préparation de 50 L (1,7 kg consommés) ; jauge qui décompte (28 s → 25 s).
- Non vérifié : fin du mélange (« prête ») puis remplissage d'un bac salé par ce circuit.

## Performance GLB (2026-12-10)
- Outil : `?demo&fish=espèce:n,…` peuple le bac de démonstration (jusqu'à 200 par espèce) ; réservé aux mesures et à la revue des modèles.
- Méthode : profil Haute (60 i/s), panneau navigateur du poste de Lucas au premier plan et focus, temps de calcul mesuré en chronométrant la boucle de rendu (images réellement dessinées), 6 à 8 s par mesure. Les mesures prises pendant que la page était en arrière-plan (bridée à ~2,5 images/s) ont été écartées.
- Résultats (modèles GLB, 9 espèces du lot 2 et espèces précédentes mélangées) :
  - 34 poissons : ≈ 40 i/s mesurés au passage, 3,7 ms de calcul par image.
  - 155 poissons : 60 i/s tenus, 8 ms par image (budget 16,7 ms) ; mém. 340 géo, 389 tex.
  - 366 poissons : 46 i/s, 21,8 ms par image (au-delà du budget 60 i/s) ; mém. 601 géo, 823 tex, tas JS 287 Mo.
  - Coût ≈ 0,04–0,05 ms de calcul par poisson ; le seuil des 60 i/s se situe vers 200–250 poissons sur ce poste.
- Limites : un seul poste, petite fenêtre (556×1522), GPU non identifié ; temps GPU non mesuré (seul le temps de calcul côté navigateur l'est) ; aucun test sur machine modeste, mobile ou grand écran ; poissons placés par le moteur sans comportement de banc particulier ; 366 poissons dépasse largement ce qu'un bac réel accepte.

## Variation de couleur par individu — masque ORM-alpha (2026-12-10)
- Les modèles GLB déclarent `variationMask` (texture ORM, canal alpha, plage 0–1). Il est maintenant lu dans le shader (`shading.ts`, option `variation`) : rotation de teinte autour de l'axe des gris et léger changement de valeur, pondérés par le masque, avec des valeurs propres à chaque poisson (graine).
- Amplitude : teinte ±0,32 rad (≈ ±18°), valeur ×0,86 à ×1,14 — **paramètre de conception**, sans source biologique ; à ajuster par espèce après revue de Lucas.
- Outil : `?vardebug` exagère la variation pour voir les zones couvertes (néon : bandes colorées touchées, dos argenté intact).
- Vérifié : rendu studio du néon en mode debug ; banc mixte (néon, clown, discus, chromis) sans erreur console, variation discrète visible entre discus.
- Non vérifié : effet sur chacune des 17 références ; le masque de chaque espèce n'a pas été inspecté une à une ; une rotation de teinte peut dénaturer une couleur d'identification (ex. bande bleue du néon) : à juger en bac.
- Tests : les 170 passent quand le navigateur ne tourne pas en parallèle (délais dépassés sinon, sans lien avec le code).

## Nourrissage dans la 3D (2026-12-10)
- Constat : la 3D n'avait aucun moyen de nourrir (ni bouton, ni rendu de la nourriture) alors que le moteur gère `feedParticles` ; la mission « Nourrir » y était donc inatteignable.
- Ajout (`src/proto/nourrir.ts`) : bouton « Nourrir » + liste des nourritures en stock dans la barre du haut (touche N), message de retour, particules de nourriture rendues depuis `tank.food` (couleur par type), compteur de mission `learned.feed` alimenté par le vrai moteur.
- Dose : proportionnelle au nombre de poissons vivants (4–40 particules pour les petites, 2–12 pour les gros granulés/pastilles) — **paramètre de conception** ; l'excès est puni par la simulation, pas par l'interface.
- Vérifié (démo) : 34 particules lâchées, stock −34 mg, mission +1, les poissons montent à la surface, particules dessinées au bon endroit (test en rouge agrandi). Particules petites et vite mangées : visibilité en couleur réelle à juger par Lucas.
- Non vérifié : partie réelle (pas de stock au départ : message d'achat), nourrir pendant une coupure de courant, bac d'eau salée, rendu fin des types (surgelé, pastilles, nori).
- Étroit (< 720 px) : liste et message masqués, le bouton reste.

## Ancres anatomiques et événements en 3D (2026-12-10)
- Les événements du moteur (`worldEvents` : manger, mordre) n'étaient lus que par le rendu pixel ; la 3D les ignorait. Ils sont maintenant lus (`main.ts: drainEvents`) : bulles qui partent de la bouche du poisson concerné (`src/proto/effets.ts`) ; morsure = bulles rosées.
- API `GlbFish.anchor(nom, out)` : position monde d'un os d'ancrage du modèle (`joint_mouth`, `joint_fin_dorsal`, …). Seule `mouth` est utilisée pour l'instant ; les poissons procéduraux (repli) utilisent la position de l'événement.
- Vérifié : après un nourrissage, jusqu'à 7 bulles simultanées ; l'ancre `mouth` d'un néon est à ≈ 1,4 cm du centre du poisson. Rendu visuel des bulles non jugé en détail (petites, vite disparues).
- Non utilisé : les autres ancres (nageoires, branchies) ; `splash` et `burst` ignorés en 3D.

## Jauges : jeunes, gestation, quarantaine, vacances (2026-12-10)
- Tableau de bord › Minuteries du bac : **Jeunes** (par espèce : taille moyenne vs taille adulte, jours de bac avant la maturité sexuelle — même critère `isAdult` que le moteur), **Gestation** (progression et alevins attendus, lue dans `preg`), **Quarantaine** (bac marqué quarantaine : jours de bac du dernier arrivé vs repère de 21 j).
- Moteur : `Fish.quarantineH` (champ existant, jusqu'ici inutilisé) s'incrémente maintenant dans un bac de quarantaine et garde son total si le poisson est transféré ; aucune règle de jeu n'en dépend.
- Mode vacances : section « Autonomie des réserves » (distributeur : min(réserve, stock)/ration rapportée à la durée choisie ; osmolateur : réserve/capacité), mêmes données que le constat existant.
- Le repère de 21 jours de quarantaine est un **paramètre de conception sans source** ; à valider ou ajuster par Lucas.
- Vérifié : tests moteur (autonomie, heures de quarantaine) ; navigateur (démo) : barres Jeunes et Quarantaine avec valeurs cohérentes sur des poissons modifiés pour l'occasion, barre d'autonomie = 33,3 j identique au constat.
- Non vérifié : gestation sur une vraie femelle gravide (barre non observée) ; panneau vacances avec osmolateur ; aucun parcours « acheter un bac de quarantaine » de bout en bout.

## Troisième fournisseur ReefLand (2026-12-10)
- **ReefLand** s'ouvre (SITES : « ouvert ») dans le même catalogue central (`SUPPLIERS`, préfixe `rl:`), sans seconde économie ni second inventaire. Spécialiste de l'eau de mer : poissons marins (clown, demoiselle, gramma, pseudochromis, chirurgiens, crevette nettoyeuse), nourriture, consommables (sel, calcium, réactifs…), matériel marin (écumeur, rampes LED marines, groupe froid, pompes, sondes, osmolateur, osmoseur, UV). Ni plantes, ni décor, ni pièces de rechange.
- Paramètres de conception (non observés) : poissons −8 %, consommables −5 %, nourriture +5 %, matériel +3 % ; port 7,90 € (offert dès 90 €) ; +2 h de délai ; arrivage le samedi (poissons : pas de rupture, stock élargi).
- Nouveau champ `Supplier.waters` : un spécialiste d'un type d'eau n'expose rien de l'autre ; si l'aquarium actif est en eau douce, le site l'explique au lieu d'afficher un catalogue vide.
- **Aucun corail** : ils n'existent ni dans le moteur ni en 3D ; le site ne les promet pas (la note le dit).
- Vérifié : 3 tests ajoutés (assortiment, prix/port/délai, séparation des catalogues) ; navigateur (bac converti temporairement en eau de mer, sauvegarde restaurée) : 7 poissons, 20 consommables, 13 matériels, commande de sel passée (2,09 € + 7,90 € de port, 3 h, budget −10 €).
- Non vérifié : livraison et déballage d'une commande ReefLand de bout en bout ; achat de poissons marins dans un bac marin rempli ; jour d'arrivage du samedi en navigateur.
- **Manque** : coraux (dépend du moteur et des modèles), occasion (LeBonFish), réputation.

## Occasion : LeBonFish (2026-12-10)
- Quatrième fournisseur du catalogue central (`lb:`), sans seconde économie : même `g.money`, mêmes commandes, même dépôt. Annonces du jour (déterministes), une pièce chacune, poissons adultes et matériel, vendu en l'état, sans retour. Port 5,50 €, +8 h de délai.
- Le joueur voit : vendeur (pseudonyme fictif), note moyenne, nombre de ventes, texte d'annonce. Il ne voit pas : l'usure réelle, la panne, le portage de maladie.
- Fiabilité du vendeur = paramètre de conception caché (tiré de son nom). Vendeur peu fiable : plus de pannes cachées, usure minimisée, maladie tue ; vendeur sérieux : dit vrai et avoue parfois la panne (prix cassé). La note est corrélée à la fiabilité sans la révéler.
- À la livraison : l'appareil garde son usure/heures/panne réelles à l'installation (`DepotItem.used`) ; le poisson porteur arrive porteur (`buyFish` option `used`).
- Vérifié : 5 tests (déterminisme, une pièce, fiabilité vs pannes/minimisation, note, panne et portage transmis) ; affichage navigateur d'une annonce.
- Non vérifié : achat et livraison en navigateur ; équilibrage des prix ; lisibilité pour le joueur ; réputation de l'acheteur (absente).
- Tous les chiffres sont des paramètres de conception, sans source.

## Mobile : reporté (2026-12-10)
- Décision de Lucas : le mode mobile est laissé de côté ; il sera traité plus tard, avec la maquette Canva.
- Diagnostic fait en émulation 375×812, aucun code modifié : dock de 11 boutons coupé des deux côtés (Tableau de bord, Atelier, Réglages, Vue hors écran) ; panneaux qui s'empilent (Missions ouvert au démarrage, Échap sans effet) ; en-tête tronqué ; aide décrivant souris/clavier ; aucun geste tactile dans la scène 3D.
- Non testé : gestes tactiles, toucher d'un poisson, performance sur téléphone réel, tablette.

## Pilote Neocaridina : validé et intégré (2026-12-10)
- Lucas a validé le pilote et le contrat proposé (« Valide tout, on verra plus tard » : retouches artistiques possibles ultérieurement). Mon avis consigné : silhouette bonne, texture en gros plan peu convaincante (bruit de pixels), yeux en billes lisses, pattes en bâtons ; acceptable à distance d'aquarium, pas au niveau « cinq poissons magnifiques » en gros plan.
- Livraison vérifiée : empreintes SHA256 OK, poids des 3 GLB conformes (1 167 439 o), patch appliqué sur `proto-3d` sans conflit.
- Intégré : `public/models/neocaridina/` ; `GLB_FILES.neocaridina` (`invert: true`) ; chemin invertébré dans `glbfish.ts` (clips walk/swim/idle_antennae/feed/flick_escape/molt/dead, flick et molt en LoopOnce + clamp, `forceSinglePass` sur les membranes BLEND, pas de variation de teinte) ; affichage : pieds posés sur le sol (`floorAt`), cap seul (pas de tangage ni de retournement) ; validateur : budget `invertShrimpPilot` (exception du pilote, 2 matériaux, 1,2 Mo, LOD2 1052) sans toucher aux enveloppes générales.
- Correspondance moteur → clip : mort → dead ; début de fuite → flick_escape (0,75 s) puis swim ; broutage lent → feed ; déplacement → walk ; repos → idle_antennae. `molt` n'est jamais déclenché (le moteur n'a pas de mue).
- Vérifié : tests (validation du manifeste réel, poids), chargement en jeu (12 crevettes, 55 os, modèle invertébré), pieds au sol (écart 0 à 2,6 cm selon la position simulée), orientation à plat.
- Non vérifié : qualité visuelle en gros plan dans le bac, animations en mouvement réel (marche, détente) à l'œil, performance avec beaucoup de crevettes (60 max par bac), mue/œufs/mâle (absents), rendu 3 → 2 appels couleur mesuré.

## Neocaridina : couleur corrigée (2026-12-11)
- Constat (mode studio) : dans l'eau du jeu la crevette était délavée (saumon grisâtre) alors que les planches de Codex montrent un rouge vif. Cause : brouillard d'eau et éclairage.
- Correction côté rendu, sans toucher au modèle : invertébrés avec `fogScale 0,1` et une saturation ×1,6 (nouvelle option `sat` de `patch()`). La clé de cache des programmes inclut maintenant `variation` et `sat`, pour éviter qu'un matériau en réutilise un autre.
- Vérifié : captures studio avant/après (rouge franc après). Non vérifié : rendu dans un bac réel avec décor, autres lumières (nuit, cycle), pattes toujours pâles.

## Neocaridina : animations vérifiées dans un bac (2026-12-11)
- Bac de démonstration, crevette adulte placée devant la caméra, page au premier plan (120 i/s côté navigateur ; une première mesure à 1,3 i/s a été écartée, page en arrière-plan).
- Marche : les extrémités de pattes (péréiopodes 3 et 5) se déplacent de 0,03 à 0,05 longueur de corps (≈ 0,1 à 0,15 cm), les antennes de 0,03 à 0,07 ; l'abdomen et les pléopodes à peine. Cohérent avec un cycle de marche de faible amplitude (valeur de conception 0,2 cm).
- Détente de fuite : la distance carapace-telson passe de 0,62 à 0,49 (≈ −21 %) en ~300 ms puis revient, puis la crevette enchaîne en nage.
- Non vérifié à l'œil : fluidité réelle, pas de glissement des pieds, lisibilité à distance normale (crevette de 3 cm ≈ 25 pixels sur une capture réduite à 556 px de large ; Lucas doit juger sur son écran).

## Réputation du joueur-vendeur (2026-12-11)
- **Périmètre choisi** : la réputation s'exerce là où le joueur peut vendre à d'autres, c'est-à-dire sur LeBonFish (onglet « Vendre · ma réputation »). Pas de réputation globale du joueur : rien dans le jeu ne l'utiliserait. Les acheteurs sont fictifs ; pas de seconde économie (l'argent passe par `earn`, le poisson sort de son bac).
- **Mécanique** (`src/sim/reputation.ts`) : le joueur publie une annonce (prix, annonce honnête ou non), le poisson reste dans son bac ; un acheteur répond sous 4 à 24 h réelles (même hors ligne, via `simulate`). Valeur d'occasion de référence = prix neuf × 0,7 × taille^1,2 × santé × stress. L'acheteur accepte jusqu'à environ cette valeur × (0,9 + 0,1 × (note − 3)), avec un aléa de ±10 % propre à chaque annonce.
- **Avis** (1 à 5 ★, moyenne des 20 derniers, nouveau vendeur = « aucun avis ») : défauts visibles (maladie, santé < 70 %, stress > 60 %) annoncés = −0,8 ★ ; cachés = −3,4 ★ ; portage de maladie sans quarantaine de 21 jours = −1,5 ★ (−0,4 avec quarantaine) ; quarantaine faite = +0,2 ; prix > 125 % de la valeur = −1 ; < 85 % = +0,3 ; aléa ±0,3. Le portage reste invisible pour le joueur : c'est ce qui rend la quarantaine utile. Tous ces coefficients sont des **paramètres de conception**, sans source.
- Limites de règles : une annonce par poisson, 6 annonces actives au plus, retrait possible, poisson mort ou disparu = annonce annulée, prix de 1 à 5 000 €. L'état du poisson au moment de la réponse compte : un bac négligé pendant l'attente fait baisser la valeur et peut faire expirer l'annonce.
- Vérifié : 7 tests (vente et encaissement, honnêteté vs défauts cachés, portage et quarantaine, annonce trop chère, effet de la note, règles, règlement après absence et export/import) ; navigateur : publication, réponse acheteur, vente à 1,20 €, avis 5 ★ « bon prix », réputation affichée, poisson sorti du bac.
- Non vérifié : équilibrage (prix, délais, poids des avis), lisibilité pour le joueur, vente de nombreux poissons, achat côté occasion (la réputation ne change pas encore les annonces des vendeurs fictifs), effet sur les missions/objectifs.

## Séries de missions (2026-12-11)
- **Règle** : une série compte les jours où TOUTES les missions quotidiennes du jour sont terminées (lues dans les actes réels, comme les missions). Elle est créditée une seule fois par jour, dès que la dernière mission du jour est faite.
- **Indulgence** (rattrapage) : un « joker » pardonne un jour de repos (1 au départ, +1 tous les 7 jours de série, 2 au plus). Un jour manqué sans joker remet la série à 1 ; le record est conservé. Rien d'autre n'est perdu.
- **Récompense** : XP seulement, aux paliers 3, 7, 14, 30, 60 et 100 jours (10, 25, 50, 120, 250, 400 XP) ; pas d'argent (pas d'économie parallèle). Valeurs = paramètres de conception, sans source.
- **Affichage** : dans le panneau Missions, une ligne « Série : N jours » avec l'état (faite aujourd'hui, à poursuivre, joker en cours, rompue), le record, les jokers et le prochain palier. Rien tant que le joueur n'a jamais complété un jour.
- **Pourquoi indulgente** : un aquarium n'exige pas un geste chaque jour ; la série est un repère, pas une pression. Limite connue : le mode vacances n'est pas relié à la série (les jokers servent de filet).
- Vérifié : 3 tests (crédit unique par jour, joker et rupture, paliers et regain de jokers) ; ligne affichée dans le navigateur (série fixée à la main puis retirée de la sauvegarde). Non vérifié : une vraie série sur plusieurs jours, la perception du joueur, l'équilibrage.

## Substrats commandés sur Internet (2026-12-11)
- **Constat** : le substrat était le seul matériau acheté hors catalogue (paiement instantané à l'installation), contrairement à la règle « un seul catalogue commun » (§55).
- **Changement** : nouveau type d'article `substrate` dans le catalogue central. Sacs de 10 L, 8 % moins chers que l'achat immédiat (paramètre de conception), livraison 5 h réelles. FishLand vend les cinq substrats du bon type d'eau ; PlantFish quartz, gravier et sol nutritif ; ReefLand aragonite et corail concassé (eau de mer). Onglet « Substrats » sur ces sites.
- **Livraison** : le stock arrive en litres dans l'inventaire (`g.inv['sub:<id>']`, visible dans l'inventaire). À l'installation, le stock livré est **consommé en premier**, sans second paiement ; seul le complément est facturé au prix immédiat. L'Atelier › Sol montre le stock par substrat et le coût restant. Sans stock, le comportement est inchangé (achat immédiat), ce qui permet toujours de démarrer sans attente.
- Le remboursement partiel de l'ancien sol (40 %) est inchangé. Le stock restant n'est ni remboursé ni perdu.
- Vérifié : 3 tests (catalogues par fournisseur, commande → livraison → installation avec stock partiel, stock suffisant / sans stock) ; navigateur : onglet, commande de gravier (8,28 € + 4,90 € de port, 5 h), livraison, stock affiché dans Sol (« 6,31 € dont 10 L déjà livrés ») et dans l'inventaire ; sauvegarde restaurée.
- Non vérifié : prix et délais (paramètres de conception), une installation réelle avec stock dans un bac vide à l'écran, le cas de plusieurs bacs partageant le stock, la lisibilité pour le joueur.

## Coraux : moteur de simulation (2026-12-11)
- **Périmètre** : le moteur seulement. **Aucun modèle 3D n'existe et rien ne s'affiche** : la boutique de coraux de ReefLand est donc **fermée** (`CORAL_FLAGS.shop = false` dans `src/data/corals.ts`) et aucune interface de pose n'est branchée. Le moteur, la commande, la livraison et la pose sont prêts et testés ; l'ouverture attend les modèles (Codex) et une interface.
- **Données** : 8 espèces représentatives, une par groupe du catalogue (cuir, xénia, zoanthaire, euphyllie, goniopore, montipora, acropora, tubastrée). **Tous les chiffres sont des paramètres de conception** : repères d'aquariophilie arrondis (température, salinité, KH, Ca, Mg) sans source vérifiée, et ordres de grandeur inventés pour la lumière, le courant, la croissance et le squelette. La recherche des tolérances réelles reste à faire (§8 du contrat).
- **Entité** : `Tank.corals` (liste séparée de `Tank.items`, absente des anciennes sauvegardes) ; un corail est fixé sur une roche (4 boutures au plus par roche) ; retirer la roche retire ses coraux (détritus).
- **Simulation** (`src/sim/corals.ts`, appelée par `stepTank` dans les bacs d'eau de mer) : contrainte = la pire de : température, lumière excessive, courant hors plage, salinité / KH / Ca / Mg, nitrates et phosphates, traitements (toxicité invertébrés des médicaments), ammoniaque et nitrites, famine. Énergie = lumière (part photosymbiotique de l'espèce, réduite par le blanchiment) + nourriture en suspension. Conséquences : blanchiment (espèces à photosymbiontes seulement, chaleur ou excès de lumière, retour lent), perte de tissu puis mort (squelette nu qui ne ressuscite pas), croissance, polypes ouverts ou fermés. La calcification consomme calcium et alcalinité avec la stœchiométrie du moteur (`caco3Exchange`).
- **Sorties de rendu** : `coralVisual()` renvoie les 5 paramètres du contrat (`growth`, `polypOpen`, `bleach`, `tissueLoss`, `flow`), prêts pour un shader.
- **Commerce** : `OrderLine.kind` et `DepotItem.kind` acceptent `coral` ; ReefLand (arrivage du vendredi avec les poissons) ; livraison au dépôt puis `installFromDepot` sans second paiement.
- **Constat utile** : dans le bac récif de démonstration, le courant au niveau de la roche est stagnant (1–2 sur l'échelle du moteur) et un acropora y dépérit. Il faut des pompes de brassage ; c'est le comportement voulu, pas un défaut. Les fenêtres de courant des coraux sont exprimées dans l'échelle du champ de courant du moteur (quelques cm/s), pas en cm/s mesurés.
- **Non modélisé** : compétition et agression entre coraux, ombrage mutuel, bouturage, variations rapides d'alcalinité, nourrissage ciblé par le joueur, parasites et prédateurs, lune. Pas d'interface (pose, état, soins), pas de rendu.
- Vérifié : 8 tests (pose et refus, prix, retrait de roche, sauvegarde ancienne et nouvelle, croissance et calcification, vague de chaleur, retour à de bonnes conditions, tubastrée avec et sans nourriture, diagnostic des contraintes, boutique fermée puis ouverte jusqu'à la pose) ; 10 exécutions consécutives stables. Non vérifié : l'équilibrage (durées, sensibilités), le comportement sur plusieurs semaines réelles, le coût de calcul avec des dizaines de colonies.

### Coraux : interface (Atelier › Coraux)
- Onglet visible seulement dans un bac d'eau de mer qui contient des coraux ou des boutures en attente, ou si la boutique est ouverte. Il liste les boutures du dépôt (choix de la roche, 4 au plus par roche) et chaque corail : état (sain, en souffrance, dépérit, blanchi, squelette nu), taille, tissu vivant, blanchiment, polypes ouverts, et jusqu'à 3 « pistes ».
- Les pistes sont des catégories que le joueur peut vérifier lui-même (température, courant, lumière, chimie à tester, nutriments, traitement) : l'interface ne révèle aucune valeur interne non mesurée. Retirer un corail est sans remboursement.
- `?coraux` dans l'URL ouvre la boutique pour les tests ; le joueur ne la voit pas (`CORAL_FLAGS.shop = false`).
- Vérifié dans le navigateur : onglet, liste, pistes, pose d'une bouture sur la roche choisie (colis consommé, pas de second paiement). Non vérifié : le bouton Retirer (confirmation native), le rendu sur mobile, la commande en ligne (boutique fermée).

### Coraux : équilibrage (paramètres de conception, aucune source)
- **Constat de départ** : les 8 espèces réagissaient de la même façon (une vague de chaleur de +2 °C tuait tout en 12 jours, qu'il s'agisse d'un zoanthaire ou d'un acropora).
- **Changement** : chaque espèce a une robustesse `hard` (0,7 délicat à 1,3 rustique) qui élargit ses plages de tolérance (température, salinité, KH, calcium, magnésium, nutriments) et ralentit la perte de tissu ; la perte maximale est un peu plus lente (mort à contrainte maximale ≈ 10 à 20 jours selon l'espèce). Zoanthaire 1,3 · corail cuir 1,25 · xénia 1,15 · euphyllie 1,0 · tubastrée 1,0 · montipora 0,9 · goniopore 0,75 · acropora 0,7.
- **Résultat mesuré** (bac de démonstration + 2 pompes, 30 jours simulés) : à +2 °C, mort de l'acropora en ≈ 7 j, du goniopore en ≈ 9 j, de la montipora en ≈ 12 j, de l'euphyllie en ≈ 15 j, du xénia, du corail cuir et du zoanthaire en 19 à 22 j ; la tubastrée (sans photosymbiontes) ne blanchit pas. À KH 4, les espèces rustiques survivent en souffrance au-delà de 3 semaines. Aucun corail ne meurt en eau saine, sauf la tubastrée **sans nourriture en suspension** (≈ 18 jours à tissu < 60 %) : voulu.
- La mortalité n'a pas été corrigée par une résistance globale accrue : la différenciation par espèce est un choix de conception, à ajuster avec des tolérances sourcées.
- Interface : un corail dont la cause est identifiée mais dont le stress lissé n'a pas encore réagi est marqué « à surveiller » au lieu de « sain ».
- **Blanchiment par espèce** (suite) : vitesse = 0,0044 × contrainte / robustesse² par heure biologique. À +2 °C : blanchi à 50 % en ≈ 2,5 j (acropora), 3 j (goniopore), 5 j (montipora), 6 j (euphyllie), 9 à 11 j (rustiques), toujours plusieurs jours avant la mort. Après 3 jours de chaleur puis retour à 25,5 °C, l’acropora survit (santé 85 %) et retrouve ses couleurs en ≈ 7 j. Non vérifié : tout ressenti sur partie réelle ; tous ces délais sont des paramètres de conception.

### Coraux : courant et lumière (paramètres de conception)
- Le **manque de courant** (eau stagnante) pèse plus que son **excès** (0,7 contre 0,45 de la distance relative à la plage) ; les deux sont divisés par la robustesse de l'espèce. La **lumière excessive** s'élargit avec la robustesse (zone de blanchiment : 0,6 × le maximum × robustesse).
- Mesuré (20 jours, eau saine) : zoanthaire à 1,3 × la lumière max : blanchi à ≈ 50 %, tissu intact ; à 2 × : mort. À 0,5 × la lumière min : croissance réduite (≈ 65 %), aucune mort. Courant 0,5 pour un zoanthaire : polypes à demi ouverts, tissu intact ; pour un acropora : mort en 20 j. Courant 2 × le max : zoanthaire en bonne santé, acropora en perte de tissu.
- Non vérifié : les fenêtres de lumière et de courant sont des ordres de grandeur du moteur, pas des mesures ; le jeu ne montre pas encore la lumière reçue par un corail (seulement une piste textuelle).
- **Repère lumière et courant** (Atelier › Coraux) : deux étiquettes par corail, « lumière : faible / correct / fort » et « courant : faible / correct / fort », comparées à la plage de **l'espèce** (jamais un chiffre) ; lumière « sans objet » pour la tubastrée. Vérifié en navigateur : une montipora correcte, un acropora « lumière faible » dans le même bac. Le repère n'est pas un instrument de mesure : il reflète la valeur du moteur à cet endroit.

## Bernard-l'ermite : moteur (2026-12-11)
- **Espèce jouable** `paguristes` (Paguristes cadenati, « Bernard-l'ermite écarlate »), eau de mer, invertébré (insensible aux maladies de poissons, détruit par les médicaments), 6 € l'unité, niveau 2, 3 cm adulte, pas de reproduction en bac. **Toutes les valeurs sont indicatives, sans source** (fiche de connaissances `provisional`, comme les autres invertébrés). Le modèle 3D n'existe pas : il utilise l'apparence provisoire générique (forme aplatie rouge) en attendant le pilote de Codex.
- **Coquilles** : consommable « Coquilles vides » (6 pour 6 €, eau de mer), posé dans le bac via les consommables (`Tank.shells`). Règle : s'il y a moins de coquilles de rechange que de bernard-l'ermite, chacun peut tuer un gastéropode à coquille (`shelled`, aujourd'hui la néritine, d'eau douce : cas sans objet tant qu'aucun gastéropode marin n'existe) pour prendre la sienne ; le risque est proportionnel au manque de coquilles, ≈ 10 % par jour et par bernard-l'ermite quand il n'y en a aucune (paramètre de conception). Avec au moins une coquille par bernard-l'ermite : aucun risque.
- **Non modélisé** : la croissance qui impose de changer de coquille, la taille des coquilles, l'attaque entre bernard-l'ermite, la coquille visible sur le modèle. Aucun affichage du nombre de coquilles dans l'interface (le stock se voit dans l'inventaire).
- Vérifié : tests (espèce marine seulement, achat, mort d'un gastéropode sans coquille et pas avec). Le test utilise la crevette nettoyeuse temporairement marquée « à coquille », faute de gastéropode marin dans le jeu ; ce n'est donc pas une vérification sur un vrai gastéropode marin.
- **Constat vérifié (fausse alerte)** : les crevettes nettoyeuses du bac de démonstration meurent autour du « 20e jour » du banc d'essai, de **vieillesse** (cause relevée dans le journal). Les tests font tourner `simulateWithCare` en secondes réelles accélérées (×60) : 20 jours d'essai ≈ 3,3 ans biologiques, soit la durée de vie de 3 ans de l'espèce. Ce n'est pas un défaut de jeu. Pendant ce temps, des crevettes cerises d'un bac d'eau douce de 22 individus montrent des santés qui oscillent entre 3 % et 100 % : non examiné.

### Invertébrés : âges mélangés dans les colonies (paramètres de conception)
- **Constat** : une colonie de crevettes cerises (4 adultes → plafond de 60 en ≈ 4 jours d'essai) vieillissait en bloc, d'où des vagues de mortalité, puis un pic d'intoxication aux nitrites. L'oscillation de santé observée n'avait pas d'autre cause (le pH bas des premiers jours vient du bac de démonstration très peu tamponné, alcalinité ≈ 0,8 dKH).
- **Changement (invertébrés vivipares seulement ; les poissons ne changent pas)** : maturité propre à chaque individu (±15 %), gestation variable (±20 %), délai entre portées variable (×0,7 à ×1,5), conception moins rapide (taux 0,005 au lieu de 0,012 par heure), durée de vie propre à chaque individu (±20 %).
- **Mesuré** (bac d'eau douce de démonstration, 40 jours d'essai ≈ 6,6 ans biologiques, 3 graines aléatoires) : part maximale de crevettes à < 60 % de santé : 34 % → 15 % et 25 % → 17 % ; la population reste entre 58 et 62. Les vagues n'ont pas disparu, elles sont atténuées. Une colonie de 4 mâles ne se reproduit évidemment pas (graine 3) : cas hors sujet, pas corrigé.
- Non vérifié : l'effet sur les crevettes marines et les escargots (non reproducteurs), et le ressenti en partie réelle.

### Bac de démonstration d'eau douce (entretien automatique)
- **Constat** : le sol nutritif absorbe la dureté carbonatée et le calcium ; l'entretien automatique, au pas grossier (≈ 15 jours biologiques), ne dosait qu'une fois de petites quantités. Résultat : alcalinité ≈ 0,5–2 dKH, pH 6,1–7,2, GH ≈ 1 ; des crevettes cerises (GH 4–14, pH ≥ 6,5) restaient en forte contrainte (stress 90 dès le premier jour).
- **Correction (autopilote uniquement, donc bacs de démonstration et soins automatiques)** : l'alcalinité est rétablie d'un coup vers 4,5 dKH au lieu d'une dose fixe ; le GH est maintenu vers 6 (seuil de déclenchement 5 au lieu de 3). pH mesuré ensuite : 6,9–7,7.
- Vérifié : le test de colonie (4 crevettes → 40+ en bonne santé sur 40 jours d'essai, jamais plus d'un quart d'affaiblies) passe ; 211 tests passent. Non vérifié : effet sur les poissons d'eau douce à pH acide (néons : plage 5,5–7,5, un pH jusqu'à 7,7 peut les gêner un peu) ; le jeu du joueur n'est pas concerné (il doute lui-même ses produits).

## Néritine : modèle 3D intégré (2026-12-11, pilote Codex validé par Lucas)
- **Fichiers** : `public/models/neritina/` (3 GLB + manifeste, 762 033 octets au total ; 2 433 / 1 017 / 551 triangles ; 18 os ; clips `crawl`, `idle_retracted`, `feed`, `dead`), appliqués tels que livrés par Codex (patch `0001-neritina-pilote.patch`, empreintes dans `SHA256SUMS` de la livraison).
- **Contrat** : exception propre à ce pilote `invertSnailPilot` (LOD2 ≤ 1 000 triangles, ≤ 1 Mo au total, un matériau) ; l'enveloppe générale `invertSmall` (400 triangles, 400 Ko) est inchangée et refuserait toujours ce modèle. Un test lit les fichiers réels et leur manifeste.
- **Jeu** : `GLB_FILES.neritina` (taille adulte 2,5 cm, type `snail`). Choix du clip : mort → `dead` ; broutage lent → `feed` ; déplacement → `crawl` (vitesse de lecture suivant la vitesse) ; sinon `idle_retracted`. Même traitement de rendu que la crevette (saturation 1,6, brouillard réduit).
- **Vérifié** : chargement réel des GLB (niveaux 0 et 2) dans le jeu, 6 néritines instanciées, aucune erreur console, rendu en vue rapprochée (coquille rayée, pied, tentacules, éclairage et teinte de l'eau appliqués).
- **Non vérifié** : lecture des quatre clips en jeu (on n'a vu que la pose), contact sur roche irrégulière, comportement de rétraction (aucune transition livrée), performances avec beaucoup de néritines, couleur dans l'eau : la teinte paraît plus jaune que dans les rendus de Codex à cause de la saturation du jeu, à juger sur place.
- **Saturation de la néritine** : le rendu des invertébrés applique une hausse de saturation de 1,6 (conçue pour la crevette) ; sur la coquille ocre de la néritine elle donnait un jaune trop vif. Valeur propre au type escargot : **1,15** (décidée par Lucas après vue en bac ; essais antérieurs : 1,1 trop pâle en vue studio, 1,3 jaune trop vif en bac). Jugement visuel en vue rapprochée dans le jeu, sur un seul écran et un seul éclairage ; à confirmer en bac par Lucas.

### Vue de contrôle `?watch=espèce[&n=2]`
- Outil de test (aucun effet pour le joueur) : ouvre le bac et place la caméra de suivi, à l'échelle de la taille de l'espèce (adulte ÷ 12 cm, entre 0,12 et 1), sur le n-ième individu de l'espèce. Exemple : `/?demo&fish=neritina:8&watch=neritina&n=1`. Sert à juger un modèle dans le décor réel sans que les plantes le cachent.
- Premier constat avec cette vue (néritine, jour, saturation 1,3) : la coquille posée sur le sable est vue en gros plan, éclairée par la lampe et les caustiques ; le jaune est franc et les rayures très contrastées, plus vifs que dans la vue studio. À juger par Lucas ; non évalué de nuit ni sur une roche. Les néritines se déplacent (vitesses 0,02 à 0,46) : la lecture de l'animation de marche n'a pas été capturée.

### Montants du site Internet (ReefLand et autres)
- Les montants étaient arrondis à l'euro dès 10 € (panier et tableau des commandes disaient « 49 € » pour 49,30 € réellement payés). Désormais : entier sans décimales (ex. 90 €), sinon deux décimales (49,30 €, 7,90 €). Vérifié dans le jeu : la commande ReefLand affiche « 49,30 € dont port 7,90 € ». Le panier utilise la même fonction (non capturé à l'écran). Livraison à l'écran toujours non testée (seul le moteur l'est).
- **Suivi des commandes à l'écran** : l'onglet « Mes commandes » ne se rafraîchissait pas tant qu'il restait ouvert (le décompte restait figé, l'état « livrée » n'apparaissait qu'en changeant d'onglet). Il se met maintenant à jour toutes les 3 s (uniquement sur cet onglet, sans champ de saisie à perdre). Texte « arrivée dans imminente » corrigé en « arrivée imminente ». Vérifié dans le jeu sur une commande FishLand (2 néons bleus, bac d'eau douce de démonstration) : commandée → expédiée → livrée (2 poissons introduits, journal à jour) sans clic. Les délais ont été avancés en modifiant les heures de la commande dans la page, pas en attendant le temps réel. Non testé : ReefLand en livraison à l'écran, colis passant au dépôt à l'écran.
- **Virgule décimale dans les messages du moteur** : confirmation de commande, journal de commande, « Il manque … € » (commande et SAV), annonces et ventes (reputation.ts), coût SAV. Nouvelle fonction `fr2` (src/core/util.ts) : deux décimales, virgule. Vérifié dans le jeu : « Commande confirmée : 15,00 €. » et journal « 15,00 € dont 6,90 € de port ». Non vérifié à l'écran : annonces/ventes LeBonFish, SAV (seulement compilation et tests).
- **Retour SAV (Atelier › Appareils & SAV)** — vérifié dans le jeu (échéances avancées dans la page, pas de vraie attente de 6 h) : sous garantie → appareil remplacé (usure 0, remis en marche, 0 €) ; hors garantie → « Réparé » avec l'usure de pièce (0,3) après paiement (24 € chauffage, 65 € rampe) ; appareil retiré du bac pendant le SAV → dossier annulé et frais remboursés (65 €). Défaut trouvé et corrigé : l'onglet restait figé sur « Chez le fournisseur » tant qu'on ne changeait pas d'onglet ; il se rafraîchit maintenant toutes les 3 s tant qu'un dossier est en cours, plus une dernière fois à sa clôture. Non testé : plusieurs dossiers en parallèle, retour pendant une panne d'un autre appareil.

### Ma note de vendeur influence les achats d'occasion (LeBonFish) — choix de Lucas
- Fonction `repStanding` (src/sim/commerce.ts). **Paramètres de conception, non issus d'un marché réel** : à partir de 3 avis, chaque étoile au-dessus de 3,5 baisse les prix de 4 % (plafond ±6 %) et augmente de 10 % le nombre d'annonces du jour (plafond ±15 %) ; en dessous de 3,5, l'inverse. Moins de 3 avis ou aucun : aucun effet.
- **Ne change jamais** : la fiabilité cachée des vendeurs, les défauts réels, les porteurs de maladie, le texte des annonces (test dédié). La réputation ne rend donc pas les achats plus sûrs, seulement un peu moins chers et un peu plus nombreux.
- Affichage : une ligne en haut de LeBonFish (note, nombre d'avis, effet en %). Vérifié dans le jeu pour 4,5 ★ (« 4 % de remise et 10 % d'annonces en plus »), 2 ★ (« majorent de 6 %, 15 % d'annonces en moins ») et sans avis.
- Tests : 3 nouveaux (sans effet < 3 avis ; prix/annonces sur 30 jours ; fiabilité et défauts inchangés). Non vérifié : équilibrage réel (aucune mesure de jeu longue), effet sur les missions, achat réel d'une annonce avec la remise à l'écran.

### Mode vacances et série de missions — décision de Lucas : ne rien changer au comportement
- Le mode vacances reste un panneau de préparation, sans état « absent » : il ne met pas la série en pause. Seuls les jokers (1 au départ, +1 tous les 7 jours de série, 2 au plus) couvrent des jours manqués.
- Ajout d'information seulement : le panneau « Mode vacances » affiche, pour la durée choisie, si les jours manqués seront couverts par les jokers (consommés) ou si la série repartira de 1 (record conservé). Le jour de départ non encore crédité compte comme manqué. Vérifié dans le jeu avec 5 cas de série simulés en mémoire (aucune écriture dans la sauvegarde, bloquée pendant le test) et recoupé avec la règle de `creditSerie`. Non testé : un vrai retour après absence avec crédit de la série.

### Coefficients de maladie marqués comme paramètres de conception — décision de Lucas
- Les coefficients de contamination et de maladie (`fish.ts`, `game.ts`, `step.ts`) sont commentés dans le code (« PARAMÈTRES DE CONCEPTION ») et listés dans `COEFFICIENTS.md`. **Aucun comportement n'a changé** : seule modification de code utile, la suppression de l'expression sans effet `(t.quarantine ? 1 : 1)` (le résultat est identique ; l'écart « la quarantaine ne protège pas » est désormais écrit au lieu d'être caché). 215 tests passent.
- Non fait (voir `ANALYSE_REFERENTIEL_INCIDENTS.md` §4) : provenance du vendeur, quarantaine efficace, symptômes avant diagnostic, médicaments et invertébrés, passagers clandestins, algues de démarrage.

### Quarantaine : effet sur le transfert (décision « Vasy » de Lucas)
- Un porteur sain qui a terminé 21 jours de bac en quarantaine sans maladie n'apporte plus que 30 % de la charge d'agent (`QUARANTINE_RESIDUAL`, paramètre de conception) en rejoignant le bac principal ; un malade visible ou un porteur non quarantainé apporte toujours 100 %. Test ajouté (216 tests).
- **Provenance non modifiée volontairement** : FishLand et ReefLand n'ont aucune donnée qui les distingue, leur donner des taux différents serait inventer. LeBonFish a déjà la provenance (fiabilité du vendeur → porteur). À reprendre si Lucas fixe des profils de vendeurs.
- Mesure avant changement (30 bacs, 8 cardinaux, quarantaine 21 jours simulée, traitement automatique crudement scripté) : 26 achats avec porteur, 20 maladies déclarées en quarantaine, 0 mort en quarantaine ; 10 à 19 bacs principaux sur 30 ont ensuite eu une épidémie selon le script de traitement. **Non refaite après changement** : le script de mesure n'était pas fiable (traitement approximatif), je ne l'ai pas présenté comme preuve.

### Diagnostic par symptômes (décision « vasy » de Lucas, référentiel §08)
- Nouveau `src/sim/symptoms.ts` : la fiche du poisson et le tableau de bord affichent des **signes** (niveau léger/marqué/sévère) et des **hypothèses**, plus l'identifiant interne (`ich`…) ni la gravité en %. Les seuils d'apparition des signes sont des paramètres de présentation, pas des données scientifiques.
- Le moteur n'est pas modifié. Les médicaments restent choisis par le joueur (non guidés). FishLab (« à venir ») reste le lieu prévu pour confirmer.
- Vérifié : 3 tests (219 au total), build. **Non vérifié à l'écran** (fiche d'un poisson malade et tableau de bord).

### Médicaments et invertébrés (décision « vasy » de Lucas)
- **Correction de mon analyse** : j'avais écrit que la mortalité des invertébrés était « quasi systématique ». C'était exact seulement pour l'antiparasitaire. Le moteur distingue déjà les produits (antibactérien 1 dose : 8 crevettes sur 8 survivantes, mesuré le 10 déc., `docs/RECHERCHES_MEDICAMENTS.md`). Je n'ai donc **pas modifié** les coefficients de toxicité : sans source par molécule et par groupe d'invertébrés, les changer serait en inventer (recherche déjà listée dans ce document).
- Ajouté : un **avertissement** lors du dosage dans un bac abritant des invertébrés vivants (rien n'est bloqué, le joueur garde la main). Test ajouté (220 au total).
- Reste : toxicité par groupe (crevette, escargot, bernard-l'ermite…), autres produits (cuivre, sel…), à faire quand les recherches sourcées seront rendues.

### Diatomées de démarrage (décision « vasy » de Lucas, référentiel §02 et §05)
- Nouvelle variable `bio.diatom` (+ `bio.ageH`, optionnelles : anciennes sauvegardes lues sans perte). Mesure (bac de démonstration sans poisson, échelle hybride) : pic de 0,12 (avec plantes) à 0,19 (sans plantes) vers le jour 10, 0,02 à 0,04 au jour 20, ≈ 0 au jour 30-40. Un bac déjà mûr n'en produit presque pas. Sans lumière : aucune.
- Affichage : une ligne neutre « Dépôt brun (diatomées) — normal en bac jeune » au tableau de bord au-dessus de 10 % ; aucune alerte, aucun effet sur les poissons. Aucun effet sur la lumière des plantes pour l'instant.
- **Non fait** : rendu 3D du dépôt (le moteur n'affiche pas non plus les algues vertes par cette variable), biofilm, voile bactérien, cyanobactéries, silicates, différence mer/eau douce. Vérifié : 5 tests (225 au total), build ; non vérifié à l'écran.
- Observation hors sujet : dans ce bac de démonstration sans poisson ni brouteur, les algues vertes montent à 0,85-1,0 en 40 jours (comportement existant, non modifié).

### Passagers clandestins marins : Aiptasia seulement (décision « vasy » de Lucas, référentiel §11)
- Choix volontairement étroit : **un seul organisme**, celui que le référentiel cite en premier et dont le comportement général (vecteur, population qui dépend des nutriments) est qualitativement décrit. Aucune liste d'organismes ni de rareté n'a été inventée au-delà ; les 14 autres lignes marines et les 8 d'eau douce restent à faire.
- Vecteur unique : roche vivante (15 % par roche, paramètre de conception). Pas de roche sèche, pas d'eau douce, pas de coraux/boutures (boutique fermée). Découverte par un simple message d'information à 5 % de population, sans alerte. Le bac de démonstration est remis à zéro pour rester déterministe.
- Effet : population limitée par les nutriments (s'éteint seule en eau pauvre), gêne des coraux seulement au-delà de 30 %. Retrait manuel −70 % : `removeAiptasia` existe dans le moteur mais **n'est branché à aucun bouton** de l'interface (non fait). Pas de prédateur (crevette peppermint, poisson papillon) : non modélisé.
- Vérifié : 4 tests (229 au total), build, mesure d'équilibre par niveau de phosphate. Non vérifié : effet sur de vrais coraux en simulation longue, affichage à l'écran, équilibrage sur une partie réelle.

### Bouton de retrait des Aiptasia (décision « vasy » de Lucas)
- Ajouté dans le panneau **Entretien** de l'interface classique (`src/ui/care.ts`), visible seulement quand la population atteint 5 % (même seuil que le message de découverte). Il appelle `removeAiptasia` (−70 %).
- **Le prototype 3D (`src/proto`) n'a aujourd'hui aucun panneau d'entretien** (ni siphon, ni vitres, ni changement d'eau) : ce bouton n'y est donc pas, et ces actions non plus. À traiter avec la direction artistique de l'interface, pas avant ta validation.
- Vérifié : compilation, 229 tests, build. **Non vérifié à l'écran.**

### Événement extérieur : canicule (décision « vasy » de Lucas, référentiel §14)
- Une canicule d'été, rare (≈ 35 % des années), 4 à 9 jours, +5 °C sur la pièce ; **déterminée par la date** (donc identique en ligne et au rattrapage hors ligne, jamais deux tirages). Un message d'information au début (conseils : brassage, ventilation, éclairage plus court) et un à la fin, par bac. Pas d'alerte permanente.
- Les valeurs sont des paramètres de conception (`COEFFICIENTS.md`). Je n'ai **pas** inventé de fréquence « réelle » ; tu peux la changer en une ligne (`HEATWAVE`).
- Vérifié : 4 tests (233 au total), build ; une mesure sur le bac d'eau douce de démonstration (+2,9 °C, 12 poissons sur 12 vivants). **Non vérifié** : bac de mer sans refroidisseur (ma mesure a donné 0 poisson à cause d'une simulation à date artificielle, résultat écarté), effet sur un bac réel mal ventilé, affichage à l'écran, effet du mode vacances.
- Reste dans la catégorie « événements » : fuite, poisson qui saute, produit ménager, rupture d'appareil à un moment critique.

### Canicule : vérification et mode vacances (décision « vasy » de Lucas)
- **Mode vacances** : le panneau signale maintenant « Canicule prévue » (constat d'avant-départ, car une météo annoncée est connue du joueur) et la prévision ajoute la température d'eau maximale atteinte (`tempMax`). 2 tests (235 au total).
- **Température mesurée** (prévision de 10 jours, 3 simulations, bacs de démonstration sans soin) : eau douce 27,6 °C en canicule contre 25,2 °C au témoin ; mer 27,4 °C contre 25,2 °C. Soit **+2,2 à +2,4 °C d'eau pour +5 °C de pièce**.
- **Effet sur les poissons : NON établi.** Le bac de démonstration laissé sans soin perd presque tous ses poissons en 10 jours même hors canicule (eau douce 34 → 4 à 5 par famine ; mer 15 → 0 par salinité et nitrites : réserve de l'osmolateur vide, distributeur non rempli). Ce sont des défauts de mon banc d'essai (l'autopilote remplit ces réserves en jeu normal), pas une mesure du jeu réel ; la différence canicule/témoin (3-5 contre 4-5 survivants) est dans le bruit. Je ne tire donc aucune conclusion sur la mortalité due à la chaleur.
- À faire pour conclure : une prévision avec des réserves pleines (osmolateur, distributeur) sur un bac de mer sans refroidisseur.

### Canicule : mesure refaite proprement (décision « vasy » de Lucas)
- **Correction de ma mesure précédente** : j'avais forcé l'échelle de temps « hybride » (physique ×6), ce qui n'est pas celle du jeu (défaut : `fast`, physique ×8, biologie ×60) et rendait 10 jours de prévision absurdes. Refait à l'échelle du jeu, réserves pleines (osmolateur et distributeur remplis, stocks d'aliments), 5 simulations par cas, bacs de démonstration **sans coraux**, **sans refroidisseur**.
- **Résultats** (poissons vivants au retour / au départ) :
  - absence de 2 jours, canicule : eau douce 34-35 / 34 (témoin 34-36), mer 15 / 15 (témoin 15). Eau à 27,7 °C (douce) et 27,5 °C (mer) contre 25,1-25,2 °C au témoin.
  - absence de 5 jours, canicule : eau douce 32-34 / 34 (témoin 34-36) ; eau à 27,8-28,4 °C. Quelques morts par famine dans les deux cas (réserve de nourriture), pas de mort liée à la chaleur identifiée dans les causes.
- **Conclusion prudente** : à ce niveau de réglage (+5 °C de pièce, ≈ +2,5 °C d'eau), la canicule n'est **pas létale** pour ces bacs sur 2 à 5 jours ; elle pousse l'eau à 27-28 °C, ce qui peut stresser des espèces à plage étroite et surtout des coraux (non testés ici). Pas d'effet mesurable sur la mortalité au-dessus du bruit.
- **Constat sans rapport avec la chaleur, à ne pas oublier** : le bac de mer de démonstration perd tous ses poissons en 5 jours d'absence, **même hors canicule** (cause : « stress chronique, salinité » ; niveau d'eau 73 %, réserve d'osmolateur de 20 L épuisée). C'est probablement réaliste (≈ 10 L d'eau évaporés par jour), et le mode vacances le signale déjà (« Réserve d'osmolateur »), mais ça mérite d'être regardé avec toi.
- Non testé : bacs avec coraux, bac avec refroidisseur, canicule de 9 jours, pièce plus chaude que le modèle.

### Bac de mer sans soin : pourquoi tous les poissons meurent en 5 jours d'absence (décision « vasy » de Lucas)
- **Mesure** (bac de mer de démonstration, 852 L, surface 1,14 m², osmolateur coupé, échelle `fast`) : −46,4 L pour 24 h **réelles**, soit −5,4 % ; la salinité passe de 34,7 à 36,7 ‰ en un jour réel. Eau douce : −36,1 L (−4,4 %).
- **Explication** : l'échelle `fast` fait écouler 8 h de physique par heure réelle, donc 24 h réelles = **8 jours de bac**. 46,4 L sur 8 jours de bac = **≈ 5,8 L par jour de bac, soit ≈ 0,7 % du volume par jour** : ce n'est pas excessif (non sourcé, à comparer à une mesure réelle). L'évaporation n'est donc **pas** défectueuse.
- La réserve de l'osmolateur (20 L) couvre ≈ 3,5 **jours de bac** sur ce bac, soit **≈ 10 h réelles** à l'échelle `fast`. Une absence de 5 jours réels = 40 jours de bac de physique : sans réapprovisionnement, la mer meurt de salinité même avec un osmolateur. C'est la conséquence directe du choix de temps accéléré (1 min réelle = 1 h de bac), pas d'un coefficient faux.
- **Rien n'a été modifié.** Pistes, à ta décision : (1) laisser tel quel, le mode vacances le signale déjà ; (2) proposer une réserve plus grande au catalogue (prix et capacité à définir par toi, je n'ai pas de donnée) ; (3) l'échelle `hybrid`/`real` (déjà codée, cible V2) change le sens des « jours d'absence ». La décision de l'échelle de temps est la tienne.
- **Décision (Lucas : « je te fais confiance »)** : piste 1, **rien n'est modifié**. Raison : la réserve de 20 L est cohérente avec le taux d'évaporation du moteur, le mode vacances affiche la réserve et la prévision dit si elle suffit (« Vide avant la fin… »), et les pistes 2 et 3 demandent des valeurs (capacité et prix d'un produit, échelle de temps) que je n'ai pas à inventer. À rouvrir si tu veux un osmolateur plus grand ou un changement d'échelle de temps.

### Registre des incidents implémentés (décision « vasy » de Lucas, référentiel §19)
- Nouveau `src/data/incidents.ts` (version 1) : **17 incidents** réellement présents dans le moteur (ammoniac, nitrites, oxygène, chlore, CO₂, salinité, choc d'acclimatation, sous-alimentation, points blancs/Cryptocaryon, pourriture des nageoires, algues vertes, diatomées, Aiptasia, panne d'appareil, coupure de courant, canicule, toxicité des traitements pour les invertébrés). Champs du §19 : cause, aggravants, protecteurs, signes, transmission, gravité, diagnostic, traitements, prévention, fréquence, sources, confiance, vérification, + état d'implémentation, fichiers de code et **limites**.
- **Honnêteté imposée par un test** : aucune source citée (liste vide), confiance « faible », vérification « non validé », chaque fréquence étiquetée `conception` ou `ND`. Les fichiers de code cités doivent exister.
- Ce registre **décrit** le moteur, il ne le pilote pas : le modifier ne change aucun comportement. Il ne contient pas les ~45 incidents du référentiel non implémentés (leur liste reste dans `REFERENTIEL_INCIDENTS_EAU_DOUCE_MER.md`).
- Vérifié : 3 tests (238 au total), build. Les formulations de signes/diagnostic décrivent ce que le jeu fait aujourd'hui, pas une vérité scientifique.

### Cyanobactéries (décision « vasy » de Lucas, référentiel §05)
- Nouvelle variable `bio.cyano` : tapis visqueux qui **ne naît que de causes identifiables** (détritus accumulés au sol, lumière, eau peu brassée) ; **aucun tirage aléatoire**. Siphonner en retire 70 %. Message d'information à 5 %, ligne neutre au tableau de bord au-dessus de 5 %. Ajouté au registre (18 incidents).
- Bug trouvé et corrigé en cours de route : la remise à zéro « sous 0,002 » effaçait la croissance par petits pas, le tapis ne démarrait jamais ; elle ne s'applique plus qu'à une population qui décline.
- Vérifié : bac entretenu → eau douce 0, mer ≤ 0,025 sur 10 graines et 6 mois (donc aucun incident ressenti, conforme à « un bac mature entretenu reste stable ») ; un bac sans siphonnage accumule des déchets ; test sans lumière, test siphon. 243 tests, build.
- **Non vérifié / non fait** : rendu 3D ; lien avec nitrates bas ou phosphates (on ne l'a pas inventé) ; dinoflagellés, algues filamenteuses, Bryopsis ; effet sur les plantes (aucun) ; équilibrage sur une partie réelle ; le prototype 3D n'a pas de panneau d'entretien pour siphonner.

### Panneau « Entretien » dans le prototype 3D (décision « vasy » de Lucas)
- Nouveau `src/proto/entretien.ts`, au gabarit des panneaux de la direction E (mêmes classes `pe`, mêmes styles que Vacances/Boutique), entrée « Entretien » dans le dock en mode partie. Boutons : siphonner le fond, nettoyer les vitres, retirer les dépouilles, tailler les plantes, compléter le niveau, retirer les petites anémones (visible seulement une fois découvertes), et un changement d'eau (10/25/40/50 %, conditionneur en eau douce, eau neuve à la température du bac).
- **Aucune règle nouvelle** : chaque bouton appelle la fonction du moteur déjà utilisée par l'interface classique. Dosages et traitements ne sont pas dans ce panneau (à décider avec l'inventaire).
- Vérifié : compilation, 243 tests, build. **Non vérifié à l'écran** : le navigateur intégré a refusé l'accès à `127.0.0.1:5199` (autorisation non accordée) ; je n'ai pas voulu ouvrir `localhost:5199`, qui partage le stockage de ta vraie partie. Le style n'a donc pas été contrôlé visuellement.
- Correction : un test des cyanobactéries (« accumule des déchets ») dépendait du hasard non fixé et échouait environ une fois sur deux ; j'avais poussé le commit du panneau Entretien sans le voir (ma commande masquait l'échec). Le test est maintenant à graine fixe (6 exécutions isolées + 3 de la suite complète : 243/243).
- **Panneau Entretien vérifié à l'écran** (11 déc., serveur de test séparé, sauvegarde préparée, ta vraie partie non touchée) : bac d'eau douce peuplé et sale → siphon (9,0 → 1,1 g), vitres, dépouille, plantes taillées (19, +65 €), appoint (+94,3 L), changement d'eau 25 % (204 L) : tous fonctionnent, messages affichés, boutons grisés quand il n'y a plus d'objet. Bac de mer avec Aiptasia (0,35) → bouton visible ; 1er clic 0,35 → 0,105 (sauvegarde relue dans le stockage : 0,105) ; 2e clic → 0,031, le bouton disparaît (< 5 %). Non testé : conditionneur décoché, sauvegarde après les autres gestes, bac avec coraux.

### Dosages et traitements dans le panneau Entretien (décision « vasy » de Lucas)
- Section « Dosages et traitements » ajoutée au panneau (mêmes produits et même fonction `dose` que l'interface classique : conditionneur, bactéries, ammoniaque, KH+, GH+, pH−, engrais, antiparasitaire, antibactérien ; filtrés par type d'eau). Boutons +1 et +3 grisés si le stock est insuffisant ; note fixe sur les invertébrés quand le bac en contient.
- Vérifié à l'écran (serveur de test séparé) : bac d'eau douce avec une crevette, +1 antibactérien → stock 4 → 3, message « 1 dose de traitement antibactérien ajoutée. Attention : 1 invertébré vivant dans ce bac… ». 243 tests, build.
- Constat visuel : le panneau est devenu haut ; sur une fenêtre de 900 px il défile (la barre du haut peut chevaucher le titre quand on est descendu). Non retouché, à voir avec toi (le gabarit E est inchangé).
- Non testé : les autres produits, l'achat de stock depuis ce panneau (non prévu : l'achat passe par Boutique/Internet).
- Hauteur du panneau Entretien corrigée : la section « Dosages et traitements » est repliée par défaut (`<details>`, titre avec le nombre de produits en stock) ; elle reste dépliée après un dosage. Vérifié à l'écran (fenêtre 1280 × 900) : plié, aucun chevauchement ; déplié, le panneau reste plus haut que la fenêtre et la barre « Missions » mord le coin du titre (géométrie du gabarit `pe`, non modifiée).
- Gabarit des panneaux `pe` et du tableau de bord : hauteur maximale ramenée de `100vh - 150px` à `100vh - 230px` (le panneau défile au lieu de dépasser). Vérifié à l'écran sur Entretien déplié à 1280 × 900 : le titre est dégagé de la barre « Missions », le bas défile. Non revérifié à l'écran : les autres panneaux (Atelier, Internet, Journal, Vacances, tableau de bord) ; leur contenu est plus court ou défilait déjà, mais je n'ai pas ouvert chacun. La barre « Missions » mord encore légèrement le coin supérieur gauche du cadre du panneau.
- Panneaux `pe` et tableau de bord : mesure à 1280 × 800 sur les six (Tableau de bord, Atelier, Internet, Entretien, Journal, Vacances) → tous ouvraient à y = 71 et chevauchaient la boîte « Missions » (y 62–105). Correction : `top: calc(50% - 4px)`, hauteur max `100vh - 240px`. Remesuré : début y = 116 (Entretien 193), fin y = 676, dock à y = 735 ; capture de l'Atelier. Vérifié par mesure sur les six, par capture sur Atelier et Entretien seulement ; non testé : fenêtres plus petites que 800 px de haut, boîte Missions dépliée.
- Atelier, onglet Sol : la phrase « Votre budget… » occupait une colonne étroite à droite ; elle prend maintenant toute la largeur (`flex:1 1 100%`). Vérifié sur capture à 1280 × 800 ; autres onglets non revus.

### Passagers clandestins : escargots de plantes (eau douce) et vers plats (mer) — décision « vasy » de Lucas
- Choix : deux organismes seulement, de comportements opposés (le premier est utile voire bénin, le second nuit aux coraux), plutôt que les ~22 du référentiel (« cinq beaux plutôt que cinquante médiocres »). Chacun a un vecteur crédible (plante ; roche vivante ou bouture), n'est jamais garanti, et dépend de l'état du bac.
- Calibrage mesuré (bac d'eau douce de démonstration à 35 poissons, mode hybride, 60 jours) : bac siphonné régulièrement → escargots ≈ 0,3 ; bac négligé → ≈ 0,5 ; sans poissons et sans détritus ≈ 0,15 ; fort détritus → 0,8 (plafond). Première version : explosion à 0,8 même en bac propre à cause d'une boucle de rétroaction (leurs propres déchets) → déchets retirés du modèle, pente de la nourriture divisée par 3.
- Tests (seedés) : introduction rare mais possible, jamais par roche sèche ni en mer/eau douce croisée, propre < sale, effet sur les algues, extinction des vers plats en eau pauvre, gêne des coraux, retraits.
- Non vérifié : à l'écran (boutons « Retirer des escargots » et « Aspirer les vers plats », lignes du tableau de bord) ; effet des médicaments sur les escargots (non modélisé) ; équilibrage en partie réelle.

### Bernard-l'ermite (Paguristes cadenati) : pilote de Codex intégré pour examen en bac — EN ATTENTE de la validation de Lucas
- Livraison appliquée telle quelle (patch de 10 fichiers sous `public/models/paguristes/`, vérifié par `git apply --check`) ; aucune retouche des modèles.
- Intégration dans `src/proto/glbfish.ts` : espèce `paguristes` (kind `hermit`, 3 cm) ; l'animal (54 os, 6 clips) et les deux coquilles (turbinée, conique) sont chargés ensemble par niveau de détail (sinon repli procédural) ; la coquille suit la matrice monde du nœud `shell_socket` à chaque image ; retract et shell_swap lus une fois (pose finale maintenue) ; coquille initiale choisie par la graine de l'individu, conservée lors d'un changement de LOD.
- Comportement : mort → `dead` ; fuite → `retract` (maintenu 3 s après la fin de la fuite) ; broute → `feed` ; avance → `walk` ; sinon `idle`. **Échange de coquille purement visuel** : à l'arrêt, un individu en change de lui-même toutes les 60 à 150 s (date de conception) ; le moteur n'a pas d'événement « coquille » (les coquilles de rechange `t.shells` ne sont pas reliées à l'affichage). Relier ce transfert à l'état moteur reste à faire.
- Contrat propre au pilote (`BUDGETS.invertHermitPilot` : assemblage LOD2 ≤ 1000 tri., 9 GLB + manifeste ≤ 1 Mo, un matériau par fichier) ; le test lit le manifeste et les fichiers réels. Les exceptions crevette et néritine ne sont pas réutilisées.
- Saturation : l'animal reçoit la même hausse que la crevette (×1,6), les coquilles celle de la néritine (×1,15) — réglage à juger à l'œil.
- Vérifié à l'écran (studio, serveur de test) : modèle et coquille attachés, marche animée, échange turbinée → conique observé (pose penchée, coquille changée à mi-clip, retour à `idle` avec la nouvelle coquille). Non vu : les 4 bernards dans le bac de mer (introuvables à l'écran avec la caméra libre, à regarder par Lucas), retract en fuite réelle, LOD1 et LOD2 en jeu, comportement lors de la mort, 3 cm à distance normale.
- Outils de développement ajoutés : `?studio=paguristes&state=flee|forage|dead&spd=0` (voir chaque animation) et `?swapdebug` (échange de coquille en ~1 s de simulation).
- **Bernard-l'ermite validé par Lucas le 11 déc. 2026** (après examen en bac). Le manifeste de Codex porte encore `pilot_pending_Lucas` (fichier livré, non modifié). Restent : relier l'échange de coquille à l'état du moteur (`t.shells`), et l'invertébré suivant (l'arrêt de Codex est levé par cette validation, sur décision de Lucas).

### Bernard-l'ermite : coquilles reliées au moteur
- Chaque bernard porte une forme de coquille (`shell`, tirée au sort), un compteur d'échanges (`shellSwaps`) et la longueur au dernier échange. Le moteur décide l'échange (`src/sim/fish.ts`) seulement s'il y a une coquille de rechange dans le bac ; le rendu 3D rejoue l'animation `shell_swap` à chaque incrément du compteur et change la coquille à mi-clip. Un journal « Un bernard-l'ermite change de coquille » est écrit (en ligne uniquement).
- Vérifié : tests moteur (`coquilles.test.ts`, 3 cas, sans coquille → aucun échange ; avec → échanges et stock inchangé ; croissance de 8 % → échange) ; à l'écran en studio, échange turbinée → conique commandé par l'état, animation visible.
- Non vérifié : dans un vrai bac de mer avec caméra sur un bernard ; sauvegardes anciennes (champs optionnels, tirage à la première occasion) ; les coquilles ne sont toujours pas visibles dans l'inventaire comme objets 3D.
- Constat : dans le bac de démonstration, les bernards meurent vers le jour 10 d'un mois simulé (santé 100 → 0 en ~4 jours) : cause non étudiée ici, à examiner séparément.

### Coraux : lot Montipora + Acropora (Codex) intégré au rendu 3D — EN ATTENTE de la validation de Lucas ; boutique TOUJOURS FERMÉE
- Livraison : 18 GLB (2 espèces × 3 stades × 3 LOD, 5,87 Mo au total) appliquée telle quelle par `git apply` (20 fichiers sous `public/models/{montipora,acropora}/`). Aucune retouche des modèles ; sources `.blend` et outillage restent chez Codex (non versionnés ici).
- Rendu (`src/proto/corals3d.ts`, `coralshader.ts` = shader de référence livré, copié tel quel) : une colonie du moteur (`t.corals`) = une colonie 3D posée sur sa roche. Stade jeune/mature/dense et fondu tramé (`growthStages`) selon `size` ; LOD0, LOD1 au-delà de 140 cm de la caméra (LOD2 non chargé). Envergure = `size × adultCm`, chaque stade remis à cette envergure. Matériau cloné par colonie, shader corail + caustiques/brouillard du jeu chaînés.
- Conventions graphiques (pas des modèles biologiques) : ouverture des polypes = `open` ; blanchiment = `bleach` ; perte de tissu = 0 si santé ≥ 0,6, sinon jusqu'à 0,95 à santé nulle ; colonie morte = squelette nu ; courant = 0,3 constant ; variation de teinte = fonction de la graine.
- Vérifié à l'écran (bac de mer de test, caméra libre) : 6 colonies à différents stades ; Montipora saine (rose), blanchie, Acropora saine (verte) et à 20 % de santé (squelette blanc), fondu tramé visible entre stades ; aucune erreur console ; 259 tests, build OK.
- NON vérifié : Montipora/Acropora en vrai jeu avec boutique ouverte, performance avec beaucoup de colonies, LOD1 à distance, ombres (les colonies ne projettent pas d'ombre), courant réel (constante), jour/nuit, éclairage de la lampe marine, rendu à `size` intermédiaire sur de vraies roches (hauteur d'ancrage = celle du moteur ; à juger), 4K, 24 h.
- Réserves artistiques de Codex : Montipora trop concentrique, Acropora plus clairsemé que la référence, détails répétitifs, pas de diffusion sous la surface. Le stade dense d'Acropora mesure ≈ 21 cm de large pour `adultCm` = 28 : mis à l'échelle par le rendu.
- Pour voir : `?coraux` (ouvre aussi la boutique) ; `CORAL_FLAGS.shop` reste `false` par défaut tant que Lucas n'a pas validé.

- **Montipora et Acropora validés par Lucas le 11 déc. 2026 (rendu).** Boutique ReefLand ouverte pour ces deux coraux seulement (`CORAL_FLAGS.modeled`) ; les autres coraux restent invendus tant qu'ils n'ont pas de modèle. Les points « non vérifié » ci-dessus restent à regarder en jouant.

### Roche par litre (eau de mer) — demande de Lucas, 11 déc. 2026
- Ajout d'une étape-conseil « Poser de la roche » au guide, en mer seulement : fourchette ≈ 0,12 à 0,24 kg/L (1 à 2 lb/gal), « fait » dès 0,06 kg/L, mention explicite de règle empirique. Aucun nouvel effet moteur : la filtration/dénitrification suivent déjà la masse. Test ajouté (260 tests).
- À décider avec Lucas : faut-il que le moteur sature l'effet de la roche (au-delà d'un certain kg/L), ou limite le nombre de roches posables ? Non fait : pas de donnée sourcée.
- **Effet moteur ajouté (demande de Lucas)** : saturation de la roche vivante au-delà de 0,24 kg/L (paramètre de conception, voir COEFFICIENTS.md). Test `roche.test.ts`. Non vérifié en partie longue : l'effet sur le cycle de l'azote d'un bac très chargé.
- **Avertissement de roche en excès (demande de Lucas)** : au-delà de 0,3 kg/L (1,25 × 0,24, seuil de conception), la pose d'une roche affiche un ⚠ dans le message et écrit une ligne au journal ; l'étape « Poser de la roche » du guide repasse en conseil. Jamais bloquant. Non vérifié à l'écran.

### Mort des bernards dans le bac de démonstration : cause trouvée (11 déc. 2026) — pas un défaut des bernards
- Constat corrigé : ce ne sont pas seulement les bernards, **tous les poissons** du bac de démonstration meurent (15 sur 15) quand on laisse le temps passer sans intervenir. Ils meurent de **stress chronique dû à la salinité**.
- Cause : l'évaporation (≈ 35 L par 6 jours physiques, soit ≈ 6 L par jour pour ce bac de 835 L avec vague) dépasse la réserve de l'osmolateur (20 L, vidée en ≈ 3 jours physiques, soit ≈ 13 h réelles en temps hybride ×6). Ensuite l'eau pure ne remplace plus l'eau évaporée : salinité 34,6 → 39,6 en 12 pas de 6 h, 41,6 au pas 16, mort de tout le monde vers le pas 12–16.
- C'est cohérent avec le jeu : le joueur doit remplir la réserve (`refillAto`) ; le planificateur de vacances (`vacation.ts`) le dit déjà. Aucune correction de moteur faite.
- Reste (décision de Lucas, déjà au carnet) : réserve plus grande / évaporation moindre / avertissement « réserve d'osmolateur presque vide » / temps hybride moins rapide. Non fait.
- **Alerte de réserve d'osmolateur (option choisie par Lucas)** : journal « presque vide » à ≤ 25 % de la réserve (warn), « vide » à ≈ 0 (bad), une fois par palier, réarmée quand la réserve repasse au-dessus de 50 %. Paliers = paramètre de conception. Test `osmo.test.ts` (263 tests). Non vérifié à l'écran.

### Lot de coraux mous (Sarcophyton, Xenia, Zoanthus) — livré par Codex, intégré le 11 déc. 2026, EN ATTENTE DE VALIDATION de Lucas
- Patch `0001-coraux-mous.patch` appliqué tel quel (30 fichiers sous `public/models/`, base e30ae77). Branche « soft » du shader (`shader.mjs` de Codex) ajoutée dans `src/proto/coralshader.ts` (choix par `softCoralKind` des extras du matériau, repli sur le shader dur sinon). Ids ajoutés à `CORAL_MODELS`. La clé de cache du programme est maintenant dérivée de celle du shader (le suffixe `+patch` ne l'écrase plus), sinon mous et durs auraient partagé un programme.
- **Boutique NON ouverte** pour ces trois coraux (`CORAL_FLAGS.modeled` inchangé : montipora, acropora) ; à ouvrir après validation de Lucas.
- Vérifié : patch appliqué, tsc propre, tests (265), build ; rendu en jeu d'un bac de mer avec 9 colonies (3 par espèce, tailles et états variés) : conforme à l'aperçu de Codex, aucune erreur console.
- Non vérifié : achat par l'interface, ouverture/fermeture et pulsation animées à l'écran, colonies blanchies/malades/mortes vues de près, performance avec beaucoup de colonies, lampe marine, jour/nuit, LOD1 à distance, ancrage sur les grosses roches (un tapis de Zoanthus est apparu en bord de roche, mal posé contre la pente).
- Réserves artistiques de Codex, confirmées à l'écran : Xenia schématique (troncs épais, couronnes petites), Zoanthus répétitif, Sarcophyton à grande coiffe régulière.
- Test `referentiel.test.ts` (bilan azote-algues) dépendait de l'heure réelle : il échouait la nuit (lampe éteinte, algues = 0), ce que Codex avait aussi rencontré. Corrigé avec un midi fixe. Le test cyano « siphon » a échoué une fois sur plusieurs dizaines d'exécutions, non reproduit (cause non établie).

### Ancrage des coraux mous : découpe en morceaux (demande de Lucas, 11 déc. 2026)
- Constat : un tapis de Zoanthus posé au bord d'une roche en pente flottait en partie dans le vide (le modèle est plat, la roche non).
- Fait (option choisie par Lucas : « découper les colonies en morceaux ») : Zoanthus et Xenia sont découpés au chargement en au plus 9 morceaux (grille 3×3 dans le plan du sol) ; chaque morceau est posé séparément sur la surface réelle de la roche par un rayon vers le bas (`setGround` dans `corals3d.ts`, rayon lancé dans `main.ts`). Géométries et coordonnées d'origine inchangées (le shader en dépend) : seule la hauteur du morceau change, bornée à ±40 % de la taille de la colonie. Recalcul seulement si la colonie, son stade, sa taille ou sa roche changent.
- Coût : jusqu'à 9 draw calls par stade et par colonie au lieu de 1 (le budget de Codex disait 1) ; non mesuré sur GPU.
- Vu à l'écran : les morceaux suivent la pente. Limites visibles : certains socles sont tranchés aux bords des morceaux et des morceaux s'enfoncent par endroits dans la roche. Sarcophyton n'est pas découpé (un seul pied). Non vérifié : performance avec beaucoup de colonies, roches déplacées en jeu, colonies en croissance.

### Coraux mous validés par Lucas le 11 déc. 2026 — boutique ouverte
- « On valide » : Sarcophyton, Xenia et Zoanthus ajoutés à `CORAL_FLAGS.modeled` (boutique des coraux : 5 espèces modélisées). Réserves artistiques de Codex et limites listées plus haut inchangées (Xenia schématique, Zoanthus répétitif, découpe en morceaux non mesurée sur GPU). Mobile en paysage : abandonné par Lucas pour l'instant.

### Référentiel d'incidents : vague de froid (§14), 11 déc. 2026
- Ajout de la vague de froid, miroir de la canicule (déterministe par année, jamais en même temps qu'elle), avec messages de début et de fin au journal, avertissement dans le mode vacances, entrée `evenement.froid` au registre (18 incidents) et paramètres de conception dans `COEFFICIENTS.md`. Tests : `froid.test.ts` (déterminisme, saison, durée, fréquence, messages une seule fois chacun).
- Non mesuré : effet réel sur la température d'un bac chauffé (chauffage suffisant ou non), sur les espèces tropicales, sur les coraux.
- Restent au §14 : fuite de joint, fissure de vitre, rupture de bac, tuyau débranché, débordement de décantation, siphonnage involontaire, support inadapté, effondrement de pierres, poisson qui saute (aucun couvercle dans le jeu), produit ménager / aérosol, objet métallique immergé, animal mort caché. Chacun demande une décision de conception (voir proposition ci-dessous à Lucas).

### Mobile : version minimale en paysage (demande de Lucas, 11 déc. 2026)
- Fait : manifeste en `landscape` ; écran « Tourne ton téléphone » en portrait (téléphones tactiles de moins de 900 px) ; caméra tactile (OrbitControls : glisser pour tourner, pincer pour zoomer, `touch-action:none` sur le canvas) ; zones tactiles de 44 px minimum sur le dock et la barre ; marges de zone sûre ; en écran bas (< 520 px de haut) : aide masquée, bandeau et info compacts, fiche poisson plus étroite, panneaux (boutique, etc.) sur toute la hauteur au-dessus du dock et défilants.
- Vérifié (navigateur du Mac, fenêtre émulée 375×812 puis 812×375) : l'écran de rotation en portrait ; en paysage, l'interface compacte et la boutique lisible et défilante. 
- NON vérifié : tout ce qui demande un vrai téléphone : tactile réel (glisser, pincer, tap), fluidité 3D, chaleur, encoche et barre du navigateur, le verrouillage d'orientation (le manifeste ne vaut qu'en application installée ; dans le navigateur iOS Safari il est ignoré, d'où l'écran de rotation), les autres panneaux (atelier, tableau de bord, fiches, mode vacances), le clavier virtuel.

### Mobile paysage : direction B validée par Lucas (11 déc. 2026)
- Maquettes proposées (A : dock en bas + tiroir ; B : rail à gauche + volet à droite) ; Lucas a choisi B. Implémenté en CSS (`index.html`, écrans de moins de 520 px de haut en paysage) : dock en rail vertical à gauche, bac plein écran, panneaux (`.pe`, tableau de bord) en volet à droite de 46 % de large au plus 440 px, grilles en une colonne, bandeau et infos compacts, barre de vue décalée.
- Vérifié (navigateur du Mac, 812×375) : rail, boutique et tableau de bord en volet, bac visible à côté. NON vérifié : vrai téléphone, fiche poisson en volet, atelier, journal, entretien, internet, mode vacances, clavier virtuel, encoche, pincer/glisser.

### PWA branchée sur la version 3D (11 déc. 2026)
- Constat : manifeste et service worker n'existaient que pour l'ancienne interface 2D. Ajouté à `index.html` : lien du manifeste, `theme-color`, icônes, titre et barre d'état iPhone ; `src/proto/entry.ts` enregistre `/sw.js` en production seulement (le worker est généré au build par `vite.config.ts` : précache du code, cache à la volée des modèles 3D, version dérivée du contenu).
- Vérifié (build de production servi en local, vrai Chrome) : manifeste lié, worker activé, cache créé (26 entrées dont le code du jeu), 4 modèles 3D mis en cache à la volée. Le navigateur intégré à l'app Claude ne supporte pas les service workers (échec « fetching the script »), ce n'est pas un défaut du jeu.
- NON vérifié : installation sur un vrai téléphone (nécessite le déploiement HTTPS sur Vercel, non fait), usage hors ligne complet (les 73 Mo de modèles ne sont pas préchargés : seuls ceux déjà vus sont disponibles), mise à jour après un nouveau déploiement, iPhone (Safari ignore l'orientation du manifeste).

### Mobile : premier retour de Lucas sur son téléphone (11 déc. 2026)
- Constat (capture iPhone en paysage, partie de zéro) : le rail en une colonne dépassait de l'écran (boutons coupés en haut et en bas) ; le panneau Missions, à gauche, passait sous le rail et le recouvrait.
- Corrigé : rail en deux colonnes de boutons de 42 px (12 boutons tiennent sur 330 px de haut, défilement en secours), barre du haut et barre de vue décalées de la largeur du rail, panneau Missions en volet à droite comme les autres panneaux.
- Vérifié : fenêtre émulée 740×330 avec 12 boutons (tous visibles). NON vérifié : le panneau Missions réellement ouvert (absent du mode démo), sur le téléphone de Lucas.
- Mobile seulement (demande de Lucas) : panneau Missions et son bouton du rail masqués en CSS (écran bas en paysage) ; ordinateur inchangé. Non vérifié sur le téléphone (le bouton Missions n'existe qu'en partie de zéro, absent du mode démo).
- Mobile, 2e retour de Lucas (atelier ouvert sur iPhone) : le volet défilait horizontalement (rangée d'onglets Colis/Coraux/Sol/Matériel/Appareils trop large) et coupait le contenu à gauche. Corrigé : onglets sur plusieurs lignes, plus de défilement horizontal des panneaux. Vérifié sur la boutique (onglets ajoutés à la main, aucun débordement) ; l'atelier lui-même n'a pas été ouvert ici (partie de zéro seulement).
- Mobile, correction (malentendu) : « enlève le dépliant des missions » = retirer le bandeau Missions déplié en permanence, PAS les missions. Le bouton Missions du rail est rétabli ; le panneau n'apparaît plus que s'il est ouvert, en volet à droite. Vérifié sur une partie de zéro simulée (fenêtre 740×330) : masqué au départ, ouvert par le bouton.
- Mobile, 3e retour de Lucas (Internet › FishLand sur iPhone) : la barre d'adresse et la rangée de 10 onglets débordaient du volet (défilement horizontal, contenu coupé). Corrigé : barre d'adresse sur plusieurs lignes. Vérifié en fenêtre émulée 740×330 sur FishLand : largeur du contenu = largeur du volet, aucun élément ne dépasse. NON vérifié sur le téléphone.

### Direction artistique des fenêtres : B « poste de commande » (choix de Lucas, 11 déc. 2026)
- Constat de Lucas : les panneaux (verre sombre translucide, flou, dégradés, bordure dorée, pilules, italique partout) font « overlay d'IA », sur ordinateur comme sur mobile.
- Trois directions maquettées (`docs/maquettes_da.html`) : A carnet de terrain, B poste de commande, C comptoir et étiquettes. Lucas a choisi **B** : fond opaque #1b2a30, filet #3d5862, texte #d6e4e6 / #7f9ca2, accent unique #7fb7b0, avertissement #e0a95c, coins droits, police à chasse fixe, aucun flou ni dégradé ni halo, panneau collé au bord droit sur toute la hauteur.
- Étape 1 (faite) : appliquée à la **boutique seule** (`#shopp` dans `src/proto/panels.ts`, ajustement mobile dans `index.html`), à valider par Lucas avant de généraliser (rail, barre du haut, autres panneaux, toasts) conformément à sa consigne.
- NON vérifié : rendu sur le téléphone de Lucas ; panneaux autres que la boutique inchangés (ancien style).

### Direction B généralisée à toute l'interface (validée par Lucas, 12 déc. 2026)
- Après validation de la boutique, le style B est appliqué partout : palette froide opaque (#1b2a30 / #16232a, filets #3d5862, texte #d6e4e6 / #7f9ca2, accent unique #7fb7b0, avertissement #e0a95c), police à chasse fixe, coins droits, aucun flou, dégradé ni halo.
- Mise en œuvre : les teintes chaudes (crème, or) des feuilles de style de `src/proto/*.ts` et `index.html` ont été remplacées à la source ; un bloc « Direction artistique B » dans `index.html` impose la structure (rail vertical à gauche réduit aux icônes avec infobulle, barre du haut et bloc d'informations collés aux bords, panneaux collés au bord droit sur toute la hauteur : 470 px, 580 px pour le tableau de bord, 600 px pour Internet, entretien, journal et vacances, 940 px pour l'encyclopédie et l'inventaire). Missions reste un petit bandeau à gauche sur ordinateur et un volet à droite sur mobile.
- Exceptions volontaires : écran de chargement (logo) inchangé ; les sites fictifs d'Internet gardent leur couleur de marque sur le titre et le filet.
- Vérifié (navigateur intégré, ordinateur et 740×330) : les 11 panneaux s'ouvrent, aucun ne déborde, largeurs et fond uniformes ; tests 274/274, build OK. NON vérifié : téléphone réel ; écran d'accueil et écran de création de partie (restylés par règles, non regardés) ; panneaux avec contenus rares (maladies, événements, alertes, fiche poisson ouverte) ; menu « Vue » (rendu, caméra) seulement entrevu.

## Boutique : poids des pierres et du bois (12 déc.)
- Les boutons de taille (boutique 3D, boutique 2D, boutiques Internet) affichent maintenant le poids : « Moyenne · 12 kg · 24 € ». La fiche affiche aussi dimensions et prix au kilo. Les poids viennent des données existantes (`mass`), aucune valeur inventée.
- **Constat à traiter (non corrigé)** : `cyano.test.ts` (bac d'eau douce de démonstration, 3 jours) échoue si le bac démarre entre ≈ 6 h et 12 h (cyanobactéries jusqu'à 25 %), et passe le reste de la journée. Il passait jusqu'ici parce que je le lançais l'après-midi/le soir. J'ai figé l'horloge du test à 00 h pour qu'il soit déterministe ; la cause n'est pas établie. Hypothèse non vérifiée : le décalage entre le passage du soin automatique (toutes les 6 h depuis l'heure de départ) et les heures du nourrisseur laisse plus de détritus au sol certains jours. Le modèle de cyanobactéries (step.ts) dépend de la lumière et du détritus par litre, pas directement de l'heure.

## Eau de mer : plus de filtre exigé (12 déc.)
- Retour de Lucas : en eau de mer, le jeu demandait d'installer une filtration alors qu'un filtre externe est déconseillé en récif.
- Corrigé : l'assistant de construction, les leçons (« Poser les bases », « Tout mettre en marche »), les diagnostics du tableau de bord et la liste de départ de l'ancienne interface demandent en mer brassage + écumeur (la roche fournit la biologie). L'eau douce est inchangée.
- Le moteur n'exigeait déjà pas de filtre : la capacité bactérienne compte la surface de la roche et de la roche vivante (`bacteriaCapacity`). Un filtre reste achetable en mer (non interdit).
- Non vérifié : rendu à l'écran du guide en partie neuve d'eau de mer (testé par tests unitaires seulement) ; pas de simulation longue d'un bac de mer sans filtre avec poissons.

## Coraux mous, révision 2 de Codex (12 déc.) — NON mise en production
- Livraison : `outputs/coraux-mous-revision2` (27 GLB Sarcophyton / Xenia / Zoanthus, 3 stades × 3 LOD, patch de 30 fichiers publics, shader soft v3). Elle se déclare elle-même « validation artistique en attente de Lucas ».
- Intégré sur la branche `coraux-mous-r2` seulement (pas sur `main`, donc pas en production) : patch appliqué (30 fichiers, tous sous `public/models/{sarcophyton,xenia,zoanthus}`), `coralshader.ts` passé à la branche soft v3 (drapeau `featherCutout` pour les pinnules de Xenia, brun des tissus oraux du Zoanthus, clé de cache `aquascape-soft-corals-v3`).
- Vérifié : tests 275/275, build OK, les 27 GLB se chargent dans le jeu, la clé de cache v3 est active, l'extra `featherCutout` est bien lu (vrai pour Xenia, faux pour les deux autres).
- Non vérifié : rendu dans un bac de mer jugé à l'œil sur la caméra normale du joueur ; animation (pulsation, fermeture) ; performance ; lampe marine ; téléphone. Mes captures en vue rapprochée dans un bac de test montrent des colonies sombres et peu lisibles, avec l'ancienne version aussi : à juger par Lucas dans un vrai bac.

## Groupe 9 de Codex : 3 coraux + 6 végétaux (12 déc.) — NON mis en production
- Livraison `outputs/groupe9-coraux-vegetaux` : Euphyllia, Goniopora, Tubastraea (coraux durs « LPS »), Ludwigia, Cabomba, Rotala, Éléocharis (eau douce), Chaetomorpha, Caulerpa (mer). 81 GLB. Codex écrit lui-même que le réalisme n'est pas atteint en macro et qu'aucun modèle n'est accepté.
- Intégré sur la branche `groupe9-coraux-vegetaux` (pas sur `main`) : patch appliqué (90 fichiers, tous sous `public/models`), six plantes ajoutées à `PLANT_FILE` avec `vertexColors` désactivé (COLOR_0 y est un masque), trois coraux ajoutés à `CORAL_MODELS` et à la liste des coraux modélisés, hook `attachLps` (clé de cache `aquascape-lps-v1`) choisi par `lpsCoralKind`.
- Vérifié : tsc propre, 281 tests, build OK ; en eau douce (démo), les 4 plantes se chargent et s'affichent ; en mer, les 3 coraux s'affichent sur la roche, sans erreur console.
- Non vérifié : les LOD éloignés des plantes (seul le LOD 0 est chargé, comme les autres plantes) ; animation des coraux (ouverture/fermeture) ; Chaetomorpha et Caulerpa en gros plan ; performance ; téléphone ; rendu jugé par Lucas dans son bac.

## Mise en production (12 déc., sur demande de Lucas : « Vas-y pousse »)
La révision 2 des coraux mous et le groupe 9 sont fusionnés dans `main`. La révision 2 remplace les GLB précédents des trois coraux mous (récupérables dans l'historique git, avant ce commit). Aucun des deux lots n'est validé artistiquement : à juger par Lucas en bac.
