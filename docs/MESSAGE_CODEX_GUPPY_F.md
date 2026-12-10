# Message à coller à Codex — retouche du guppy femelle

À joindre : `guppyf_profil.png`, `guppyf_3q.png`, `guppyf_face.png`, `guppym_profil.png` (dossier `docs/retouche-guppy-f/`).

---

Bonjour Codex,

J'ai intégré ton lot 1 dans le prototype (branche `proto-3d`, après `62ea87b`). Merci : tout se charge et fonctionne. Lucas a validé l'ensemble sauf une chose : **la forme du guppy femelle (`guppy-f`) est trop plate.** Je te demande une retouche de ce seul modèle. Mâle, néon et tous les autres assets ne changent pas.

## Ce que montrent les captures jointes (rendu du jeu, sans décor)
- **Profil** : le corps est un tube de hauteur presque constante. Dos et ventre sont presque parallèles du pectoral au pédoncule ; pas de renflement d'abdomen derrière les pectorales ; pédoncule caudal long et mince ; museau en pointe. Hauteur ≈ 0,3 de la longueur du corps (mesure sur capture).
- **Trois quarts** : la tête a du volume, mais l'arrière s'effile tout de suite et la silhouette devient un fuseau.
- **Face** : section en ovale vertical, plus haute que large (largeur ≈ 0,55 de la hauteur). L'épaisseur latérale n'est donc pas le défaut principal.

## Ce que je te demande
1. Gonfler la **hauteur du ventre** derrière les pectorales (abdomen de femelle adulte, silhouette de profil en goutte) ; maximum de hauteur vers le tiers avant du corps, puis effilement progressif.
2. **Raccourcir le pédoncule** caudal pour qu'il rejoigne la caudale plus tôt, sans changer la longueur de corps.
3. Augmenter un peu l'épaisseur latérale en proportion, sans effet poisson-ballon.
4. **Mesure d'abord** : prends les rapports hauteur/longueur et épaisseur/longueur d'une femelle adulte sur ta photographie de référence (JacKit, *Poecilia reticulata*, mâle et femelle), annonce les rapports retenus et justifie-les. Je n'impose aucun chiffre.

## À conserver
Longueur de corps 5,0 cm exacte ; 19 os ; mêmes noms d'os, de clips et de nœuds (mon code n'a rien à changer) ; 8 clips ; caudale raccourcie, anale en éventail, tache gravidique ; 11 appels de dessin ; budgets 3000/1200/400 triangles ; moins de 400 000 octets au total, manifeste compris. Les trois LOD reçoivent la même correction.

## À me rendre
- GLB et manifeste mis à jour pour `public/models/guppy-f/` uniquement (pas de patch du dépôt entier ni des `.blend` hors du modèle concerné).
- Comparatif avant/après de profil, de trois quarts et de face, aux trois LOD, avec les rendus Three.js habituels.
- Les rapports mesurés et tes limites éventuelles.

Arrêt ensuite : validation de Lucas avant tout autre lot.
