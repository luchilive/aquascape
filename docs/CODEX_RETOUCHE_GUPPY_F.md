# Retouche demandée à Codex — guppy femelle (`guppy-f`)

Retour de Lucas après intégration du lot 1 : **la forme du guppy femelle est trop plate.** Le mâle, le néon et tous les autres modèles ne changent pas.

## Mesures actuelles (LOD0, manifeste, Blender cm, corps de 5 cm)
- Largeur latérale (X) : 1,14 cm au total, mâle : 0,94 cm.
- Hauteur (Z) : 2,23 cm nageoires comprises, mâle : 2,68 cm.
- 2 536 triangles ; le corps de 5 cm doit rester exact.

## Observation dans le prototype (Claude, vue studio `?studio=guppy&sex=f&dist=90`)
- De profil, la hauteur du corps vaut environ 0,3 de sa longueur (mesure sur capture, approximative) : le profil est correct, mais le ventre reste en fuseau régulier, sans renflement d'abdomen de femelle.
- La vue de face n'a pas pu être jugée : le décor du bac masquait le poisson. Le défaut perçu vient donc surtout de l'épaisseur latérale (1,14 cm pour une hauteur de 2,23 cm) et de l'absence de ventre arrondi.

## Ce qui est demandé
1. **Volume du corps** : arrondir la section du flanc et surtout du ventre (femelle adulte, abdomen plein, silhouette de profil en goutte). Le dos reste peu bombé, le maximum de hauteur se place vers le tiers avant de l'abdomen puis le corps s'effile vers le pédoncule.
2. **Épaisseur latérale** : augmenter nettement la largeur du tronc, vue de face ou de trois quarts, sans lui donner un aspect gonflé de poisson-ballon.
3. Garder : longueur de corps 5,0 cm, 19 os, 8 clips, caudale raccourcie, anale en éventail, tache gravidique, 11 appels de dessin, budget 3000/1200/400 triangles, et moins de 400 000 octets au total manifeste compris.
4. Les trois LOD reçoivent la même correction. Les mêmes noms d'os, de clips et de nœuds sont conservés pour que mon code n'ait rien à changer.

## Cibles à vérifier (propositions, pas des mesures de référence)
Les rapports hauteur/longueur et épaisseur/longueur d'une femelle adulte doivent être comparés à des photographies réelles de la planche déjà utilisée (JacKit, *Poecilia reticulata*, mâle et femelle) avant de fixer des chiffres. Aucun chiffre n'est imposé ici : Codex mesure la photographie, annonce les rapports retenus et les justifie.

## À rendre
Comparatif avant/après de profil, de trois quarts et de face, aux trois LOD, avec les rendus Three.js habituels ; manifeste et GLB mis à jour dans `public/models/guppy-f/` ; mention des limites. Arrêt ensuite : validation de Lucas avant tout autre lot.
