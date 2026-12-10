# Protocole de test de performance (à exécuter sur le PC de Lucas)

Ce que j'ai mesuré ici : coût CPU de soumission ≈ 2,6 ms par image (AUDIT_SIMULATION §17.bis). **Le temps GPU et les FPS réels ne sont pas mesurés** (navigateur intégré, machine non représentative).

## Mesures à relever pour chaque cas
FPS moyen et minimum sur 60 s · temps image (ms) · appels de dessin · triangles · mémoire géométrie/textures · mémoire JS · température/ventilateur si possible.
Les compteurs sont déjà affichés en haut à droite de `proto3d.html` (« i/s », « appels », « mém. »).

## Matrice
| Axe | Valeurs |
|---|---|
| Résolution | 1080p, 1440p, 4K (plein écran, `F`) |
| Cadence cible | 30 et 60 FPS (réglage Réglages) |
| Population | démo (≈ 22 plantes, 34 poissons), `?guppys=24`, partie de zéro vide |
| Aquariums | 1, puis 2 bacs dont un non affiché (le non affiché ne doit coûter que la simulation) |
| Écrans | un écran, puis deux écrans |
| Durée | 10 min pour chaque cas, puis **24 h** sur un cas (fuite mémoire) |

## Critères proposés (à valider)
60 FPS stables en 1440p sur la démo ; aucune croissance mémoire > 5 % sur 24 h ; aucun bac non affiché ne dessine.

## Ce qui est en place / à faire
En place : matériaux partagés, maillages fusionnés pour les poissons (contrat GLB), brouillard à coût constant. À faire : LOD des poissons lointains, chargement progressif, pause du rendu des bacs non affichés (le second bac n'existe pas encore en 3D).
