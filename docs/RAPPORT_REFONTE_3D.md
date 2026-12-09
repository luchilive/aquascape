# Rapport — refonte graphique 3D (9 décembre 2026)

Branche `proto-3d` (dépôt luchilive/aquascape). `main` et la production ne sont pas modifiées. Prévisualisation : https://aquascape-git-proto-3d-luchi-live.vercel.app/proto3d.html (et `/maquettes.html`). Détails techniques : `docs/REFONTE_3D.md`. Prompt Codex : `docs/CODEX_PROMPT_3D.md`.

## 1. Défauts du rendu actuel
Rendu 2D sans volume : ombres, reflets, réfraction et caustiques peints, donc incohérents dès que la vue change ; une seule vue frontale ; poissons en poses fixes (nageoires non indépendantes, croissance et maladie par simple recoloration) ; pixel art imposé par le moteur, ce qui masque la pauvreté des modèles ; interface générique sans identité.

## 2. Abandonner le 2D comme moteur principal ?
Oui. Caméra libre, lumière volumétrique, suivi d'un poisson, nuit crédible et 4K sont hors de portée du 2D. Le pixel devient un post-traitement du rendu 3D, réglable.

## 3. Technologies recommandées
Three.js (WebGL2), post-traitement maison en une passe (tone mapping, étalonnage, vignette, halo, modes pixel), rendu interne à résolution réduite, modèles glTF/GLB compressés (meshopt/Draco, textures KTX2), instancing et niveaux de détail. Aucun service payant. WebGPU : à surveiller, pas nécessaire.

## 4. Architecture
La simulation (`src/sim`, `src/data`) ne change pas et ne connaît pas le rendu. Le rendu (`src/proto`, futur `src/view3d`) lit l'état simulé : un poisson affiché = un individu simulé. L'interface DOM se superpose au canvas.

## 5. À garder / refaire / supprimer
Garder : simulation, données, sauvegardes, temps hybride ×6, logique des écrans. Refaire : rendu et habillage de l'interface. Suspendre : atlas 2D (déjà livrés). Réutiliser : les 37 modèles `.blend` de roches et bois du lot A (à améliorer en GLB). Refaire : poissons (pas de squelette, nageoires fusionnées). Créer : plantes, sols, coraux, invertébrés, matériel, bacs.

## 6. Maquettes d'interface
Quatre directions sur sept écrans (principal, gestion, fiche poisson, eau, boutique, missions, fond d'écran) : A Verre, B Atelier, C Rivière, D Instrument. **Choix de Lucas : ambiance C + graphiques et statistiques de B**, maquette hybride « E · Rivière + Atelier ».

## 7. Rendu 3D : niveaux de pixel
Naturel, très fin, cinéma, marqué. **Choix de Lucas : « très peu » → pixel très fin par défaut**, les autres restent en option.

## 8. Pipeline de production des modèles
Codex produit des GLB (cahier des charges complet : unités en cm, axes glTF, origines, nommage, PBR, squelettes, 8 animations de poisson, 3 niveaux de détail, budgets de triangles et de poids, validation gltf-validator et chargement Three.js). Lot pilote strict : néon bleu d'abord (avec arrêt et validation), puis scalaire, discus, poisson-clown, guppy, 3 plantes, 2 roches, 1 bois. Brief et mini-prompt envoyés. Pas de production de masse avant validation.

## 9. Ce que le prototype fait réellement
- Scène 3D du vrai bac simulé : 40 poissons individuels, 22 plantes, roches, bois, sol, verre, surface, rayons, caustiques, bulles, particules.
- 4 niveaux de pixel, jour/nuit (y compris heure réelle), 5 caméras (fixe, libre, suivi, immersion, cinéma).
- Mode fond d'écran : plein écran, interface masquée au repos, horloge, caméra cinéma.
- 4 profils de qualité (30 ou 60 images/s), suivi mémoire.
- Écrans dans la direction retenue, branchés sur la simulation : tableau de bord (8 paramètres avec courbes et jauges, population, alertes), boutique (achats réels, visibles en direct), missions, encyclopédie, inventaire, fiche poisson, réglages persistants, accueil, chargement, dock de navigation.
- Tests : 72 réussis ; build réussi.

## 10. Ce qui n'est pas bon ou pas vérifié
- **La qualité artistique n'est pas atteinte.** Poissons, plantes et roches sont générés par code : couleurs pâles et plates, pas d'écailles ni de textures, plantes en tiges, roches lisses, sol uni. C'est une maquette technique. Le rendu « magnifique » dépend des modèles de Codex.
- **Performances non mesurées sur un vrai PC.** Mes mesures (45 à 64 images/s à 3200×1800) viennent d'un navigateur à carte graphique virtualisée. Rien n'est prouvé pour le 4K, le double écran, les 24 h, la consommation GPU.
- Les 10 missions sont un exemple calculé depuis l'état du bac ; le jeu n'a pas de système de missions ni de récompenses définies.
- Toutes les fiches d'espèces restent « à vérifier » (aucune source originale confirmée).
- Les courbes du tableau de bord sont plates dans un bac stable (normal) et n'affichent d'abord que les dernières minutes.
- Les modèles Blender existants n'ont pas été rouverts un par un ; l'analyse détaillée est demandée à Codex (étape 1 du pilote).
- Pas encore testé : iPhone, PWA installée, Chrome/Firefox/Safari autres que celui de développement.

## 11. Migration (rappel)
1. Validation artistique (ce rapport). 2. Lot pilote Codex, intégration et comparaison. 3. Généralisation de l'interface. 4. Bascule de `main` derrière un réglage, le 2D en repli une version. 5. Bibliothèque complète par lots. 6. Optimisation et tests sur vrais PC.

## 12. Risques
Qualité des modèles (haute, parade : pilote étroit et critères de rejet) ; coût GPU en 4K (moyenne, profils et résolution interne) ; fuite mémoire 24 h (moyenne, compteur intégré, test à faire) ; poids des GLB (moyenne, compression, chargement progressif) ; cohérence simulation et rendu (haute, la vue ne fait que lire).

## 13. Décisions restant à valider
1. Lancer la bascule de l'interface E sur tout le jeu (après le pilote).
2. Récompenses des missions (XP, argent, déblocages) et vrai système de missions dans le jeu.
3. Cibles de performance : 30 images/s en 4K par défaut, 60 en option ?
4. Abandon définitif du moteur 2D après la bascule.
5. Validation du néon bleu de Codex avant les autres modèles.

## 14. Actions de Lucas (non faisables par Claude)
Rendre le dépôt GitHub privé ; tester le prototype sur le PC (`/proto3d.html?q=eco&wall`, plein écran, 24 h) et sur le deuxième écran ; valider ou refuser chaque décision ci-dessus ; transmettre à Codex le mini-prompt et rapporter ses livraisons.
