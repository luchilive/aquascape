# AquaScape — compte rendu complet (9 décembre 2026)

Document destiné à ChatGPT, qui assiste Lucas dans la recherche et la préparation du jeu. Il résume ce qui est fait, ce qui manque, les limites connues, les idées d'amélioration, et ce que ChatGPT peut faire pour avancer. Tout ce qui est « non validé » est dit comme tel.

## 1. Le projet en deux lignes
AquaScape est un simulateur d'aquariophilie réaliste en navigateur (Vite + TypeScript + Three.js). Mission en cours : **refonte graphique totale, PC d'abord, 3D d'abord** — un aquarium cinématique en 3D, où chaque poisson affiché est un individu réellement simulé (santé, humeur, faim, âge), avec une interface repensée. Le pixel art n'est plus qu'une couche de finition optionnelle.

Dépôt : `luchilive/aquascape`, branche `proto-3d` (la branche principale `main`, en ligne, n'est pas modifiée). Déploiement Vercel Pro.

## 2. Règles imposées par Lucas
- Ne pas modifier massivement la version principale avant validation du prototype.
- Aucune dépense ni service payant sans autorisation.
- Valider la direction artistique avant de la généraliser.
- Préférer cinq poissons magnifiques à cinquante médiocres.
- Un résultat qui fonctionne techniquement n'est pas forcément satisfaisant.
- D'abord du beau en 3D ; le pixel art vient ensuite sublimer, jamais masquer des défauts.

## 3. Ce qui est fait

### 3.1 Rendu 3D (prototype `proto3d.html`)
- Moteur Three.js WebGL2 avec chaîne de post-traitement maison et quatre modes de pixel (défaut : « pixel très fin »).
- Eau, caustiques, brume, éclairage jour/nuit (y compris à l'heure réelle), plantes et décors procéduraux, caméra fixe/libre/suivi/immersive/cinéma.
- Mode fond d'écran 4K (30 i/s par défaut, 60 en option), pipeline de captures de développement.

### 3.2 Interface (direction « E » : ambiance rivière + atelier de graphiques)
Panneaux en verre fumé, titres en italique, chiffres en police mono. Écrans livrés : tableau de bord (alertes avec **cause probable et geste** déduits de l'état réel du bac), boutique, missions avec récompenses, encyclopédie, inventaire, fiche poisson, réglages (rendu, qualité, lumière, caméra, horloge), écran d'accueil, écran de chargement, dock de navigation.

### 3.3 Simulation
- Chimie de l'eau : azote (ammoniac, nitrites, nitrates, bilan fermé testé), KH/GH, pH, CO₂, oxygène, salinité, température, évaporation, appoint automatique.
- Bactéries, plantes, algues, détritus, filtres (colmatage, usure, pannes), chauffage, éclairage.
- Poissons individuels : digestion, réserves, croissance, âge, stress, santé, maladies (ich, etc.), prédation, hiérarchie, reproduction.
- **Reproduction réelle** : pontes d'œufs (conditions : femelle mature, réserves, eau, mâle, cachettes, cooldown), œufs mangés, moisissure, éclosion, garde parentale ; vivipares (guppy, platy) ; plafonds anti-explosion.
- **Coupures de courant** : environ une par mois en temps réel, 15 min à 3 h, tout s'arrête (filtre, chauffage, éclairage, pompes, distributeur).
- **Invertébrés** : crevette cerise (se reproduit), néritine, crevette nettoyeuse marine ; broutent, sont mangées par les poissons à grande bouche, meurent dans une eau traitée avec un médicament.
- Échelle de temps : par défaut 1 h simulée ≈ 60 h de vie du poisson (accélérée) ; un mode « temps réel » existe.
- Entretien automatique (autopilote) pour le bac de démonstration et le rattrapage hors ligne.

### 3.4 Données et connaissances
- **19 espèces jouables** : 16 poissons (néon, cardinal, guppy, corydoras, rasbora, ancistrus, scalaire, discus, piranha, oscar, poisson-clown, chromis, gramma, pseudochromis, chirurgien jaune, chirurgien bleu) et 3 invertébrés.
- 11 plantes, 10 décors durs (roches et bois), 5 sols, une quarantaine d'appareils et consommables, 6 nourritures.
- **Couche de connaissances** : chaque fiche est marquée `provisional` (jamais `verified`, un test l'interdit), avec preuves (URL, date de consultation, niveau de confiance). Un catalogue non jouable (espèces connues mais pas encore dans le jeu) existe à côté.
- Plusieurs plages (température, pH, GH) corrigées après lecture réelle de pages FishBase et Seriously Fish.

### 3.5 Modèles 3D (collaboration avec Codex)
- **Pilote validé : le néon bleu**, modèle GLB original (2 560 triangles, 3 niveaux de détail, 19 os, 8 animations, textures compressées KTX2, 373 Ko). Lucas l'a jugé « plus que valide ».
- Intégré au jeu (chargeur GLB, un mixeur d'animation par individu, changement de détail selon la distance, repli automatique sur l'ancien modèle procédural).
- Brief du lot 1 prêt pour Codex : 6 poissons (cardinal, rasbora, corydoras, guppy mâle/femelle, scalaire, ancistrus), 5 plantes (vallisnérie, anubias, cryptocoryne, épée amazone, fougère de Java), 2 décors (roche seiryu, bois mopani). En attente du retour du quota de Codex.

### 3.6 Qualité
- 82 tests automatiques (chimie, bilans de masse, reproduction, coupures, invertébrés, ration, longue durée, connaissances).
- Audit de simulation (`docs/AUDIT_SIMULATION.md`), vérification des fiches, rapport de refonte.
- Enquête de stabilité de la communauté : voir §5.

## 4. Les recherches de ChatGPT déjà reçues
- **V2** : 119 fiches (39 poissons d'eau douce, 19 de mer, 20 plantes, 22 invertébrés, 19 coraux), 63 sources. Utilisée pour choisir le lot 1.
- **V3** : 165 fiches (84 matériels, 29 additifs/nourritures, 18 roches, 14 sols, 11 bois, 9 décors divers), 99 sources, 15 incertitudes. Bonne discipline (« ND » plutôt qu'un chiffre inventé).
- **Constat** : ces fichiers servent de liste de candidats et de descriptions visuelles ; **rien n'est importé comme donnée scientifique**. Les effets chimiques des roches et des bois restent des estimations non sourcées du côté du jeu.

## 5. Problèmes connus (honnêtes)
- **Ancistrus** : meurt encore de faim dans 2 essais sur 3 du bac de démonstration (concurrence des corydoras pour les pastilles).
- **Sol nutritif** : à l'échelle rapide, il acidifie trop vite (alcalinité à ~0,1 dKH en une heure simulée) ; les poissons d'eau dure n'y survivent pas. Le bac de démonstration est donc volontairement tendre et acide, sans guppy ni cardinal.
- **Fiches** : toutes `provisional` ; tailles à vérifier (néon 3,5 cm, cardinal 4,5, discus 17, piranha 25, clown 8, pseudochromis 7 diffèrent des sources) ; renommage de l'ancistrus (*Ancistrus cirrhosus* vs *spp.*) reporté à plus tard.
- **3D** : seul le néon a un vrai modèle ; les autres poissons, les crevettes et escargots, les plantes et les roches sont encore procéduraux (volontairement simples). Aucune texture photo-réaliste hors néon.
- **Performance** : le néon coûte 14 appels de dessin par individu ; pas encore profilé en 4K sur le PC final, ni avec le mode pixel.
- **Variation individuelle** : le masque de variation (couleur propre à chaque poisson) existe dans le modèle mais n'est pas encore utilisé.
- **Moteur 2D historique** : suspendu, à abandonner après le basculement (décision de Lucas).
- **Interface** : la direction « E » est validée sur le prototype, mais pas encore généralisée à tout le projet.
- **Test à faire par Lucas** : `/proto3d.html?q=eco&wall` sur son PC réel (4K, double écran, 24 h).

## 6. Ce qui manque pour un vrai simulateur d'aquariophilie
Par ordre d'importance perçue :
1. **Plus d'espèces vérifiées**, avec sources, durées de vie, régimes, comportements, compatibilités (la plupart des durées et régimes ne sont pas sourcés).
2. **Plus de maladies** et de traitements réalistes (ich, oodinium, columnaris, parasites, champignons, vers), avec quarantaine et effets secondaires sur les invertébrés et les plantes.
3. **Eau de mer plus profonde** : coraux (aucun dans le jeu), calcium/magnésium/alcalinité dosés, écumeur, algues indésirables, anémones et poissons-clowns (symbiose).
4. **Plantes plus réalistes** : fertilisation, carences visibles, CO₂, compétition avec les algues.
5. **Équipement et économie** : usure, pannes, coût de l'électricité, boutique avec stocks et prix réalistes (la V3 fournit des observations de prix).
6. **Événements** : fuites, chaleur d'été, canicule, panne de chauffage, maladies introduites par un nouveau poisson.
7. **Sauvegarde et progression** : l'interface 3D est encore une démonstration distincte du jeu principal (bac déjà mûr, budget de démonstration, pas de sauvegarde de partie).
8. **Accessibilité et confort** : tailles de texte, daltonisme, raccourcis clavier, mode sans animation.
9. **Sons** : ambiance aquatique, bulles, filtre, pompes (rien de spécialisé aujourd'hui).
10. **Plusieurs aquariums** et pièce complète (meuble, éclairage de la pièce).

## 7. Idées d'amélioration de Claude Code
**Immersion et rendu**
- Lumière du jour à l'heure réelle avec lever/coucher, reflets de la pièce sur la vitre.
- Poissons qui réagissent à la lumière, au nourrissage, à la caméra (curiosité, fuite).
- Bancs plus crédibles (cohésion, évitement, leader).
- Variation individuelle de la robe (masque dans l'alpha ORM déjà prêt côté néon).

**Gameplay**
- Missions saisonnières et défis « biotope » (Amazonie, Asie du Sud-Est, Malawi, récif).
- Journal du bac avec courbes et annotations (« changement d'eau », « maladie »).
- Alertes qui expliquent la cause et proposent le bon geste (déjà amorcé).
- Mode « réalité » vs mode « apprentissage » (échelle de temps, indulgence).

**Données**
- Faire valider les fiches par lots, avec preuves (la couche de connaissances existe).
- Distinguer clairement dans l'interface ce qui est vérifié de ce qui est estimé.

**Technique**
- Chargement progressif des GLB, mutualisation des textures entre niveaux de détail, instanciation des bancs.
- Profilage 4K avant de généraliser.

## 8. Ce que ChatGPT peut faire maintenant
1. **Recherche sourcée par espèce** pour les 13 espèces et 3 invertébrés déjà dans le jeu : longueur adulte, plages de température/pH/GH/salinité, durée de vie, régime, comportement, compatibilité. Même format que V2, avec URL et date, et « ND » si non trouvé.
2. **Maladies et traitements** : liste des maladies d'aquarium courantes, symptômes, cause, traitement, risques pour les invertébrés et les plantes, durée.
3. **Eau de mer** : paramètres d'un récif (calcium, magnésium, KH, nitrates, phosphates), coraux débutants/intermédiaires, besoins en lumière et courant, sources.
4. **Événements réalistes** : fréquences et causes de pannes d'équipement (chauffage, filtre, pompe, éclairage), avec sources fabricants ou retours d'utilisateurs.
5. **Prix** : mise à jour des observations de prix (poissons, plantes, matériel), date et lien pour chaque prix.
6. **Relecture critique** : relire `docs/AUDIT_SIMULATION.md` et signaler les hypothèses de simulation qui contredisent la littérature.

Règles à respecter pour chaque réponse : ne rien inventer, « ND » pour une valeur inconnue, une source consultable pour chaque chiffre important, distinguer sources fiables (fabricants, publications) et faibles (forums, blogs).

## 9. Prochaines étapes
- Lot 1 de modèles chez Codex (6 poissons, 5 plantes, 2 décors) dès que son quota est revenu ; validation visuelle par Lucas avant le lot 2.
- Lot 2 : décors (dragon, lave, ardoise, calcaire, bois de Malaisie, spiderwood, liège) puis sols et petits objets.
- Puis thèmes : eau de mer et clowns, poissons exigeants (discus, piranha, oscar), invertébrés, coraux.
- Intégration progressive dans le prototype, mesure des performances, puis généralisation de l'interface après validation.
