# AquaScape

Simulateur d'aquariophilie réaliste, en **pixel art 3D** (PWA installable, iPhone d'abord). Vite + TypeScript strict, Canvas 2D, aucune dépendance runtime, aucun service payant.

- Démarrez avec un bac vide de ~1 000 L et 3 500 €, choisissez eau douce ou eau de mer.
- Préparez substrat, décor, équipement, eau, plantes, cycle de l'azote, tests, puis introduisez les poissons.
- Le jeu informe mais n'interdit jamais (cohabitations incompatibles possibles).

```bash
npm install
npm run dev     # développement
npm test        # tests de simulation (vitest)
npm run build   # typecheck + build + sw.js
```

Documentation : [docs/DESIGN.md](docs/DESIGN.md) (décisions, mécaniques, systèmes), [docs/ROADMAP.md](docs/ROADMAP.md) (limites, bugs connus, suite).

Sprites poissons et lot A (roches / bois) : `npm run assets` reconstruit les modèles Blender et les atlas
PNG-8 ; voir [tools/assets/README.md](tools/assets/README.md) pour les prérequis
et les aperçus. La galerie de contrôle est disponible en développement à `/?assets`.
Le lot A livre 111 sprites et attend sa validation visuelle avant les plantes.
Son intégration au bac est documentée pour Claude Code ; le rendu procédural
reste actif dans le moteur jusqu’à ce branchement.

## Mode fond d'écran
`/?wallpaper=1` (eau douce) ou `/?wallpaper=salt` (récif) : aquarium mature déjà peuplé, entretenu automatiquement (pilote auto : nourrissage, changements d'eau, réparations, rempoissonnement), interface masquée, caméra qui dérive, 30 fps, écran maintenu allumé. Sauvegarde séparée (`aquascape.wall.v1`).
Touches : `F` ou double-clic = plein écran, `C` = horloge. Options : `&fps=60`, `&px=4` (taille du pixel d'art), `&zoom=1.3`, `&clock=1`.

**Bascule Jeu / Fond d'écran** : Réglages › Mode d'affichage, ou le petit logo au bord droit de l'écran de jeu. En fond d'écran, le logo réapparaît au mouvement de souris (ou touche `G`) pour revenir au jeu. Options : pilote automatique (nourrit, change l'eau, répare), horloge, 30/60 images/s.

## Diagnostic et performances
`?debug=1` affiche FPS, temps d'image/rendu/simulation, nombre de poissons et de particules, taille de sauvegarde, uptime, erreurs et mémoire (si le navigateur l'expose).
Réglages > Mode d'affichage : profils Éco (15 i/s, pixels plus gros), Standard (30), Fluide (60), Ultra (60, pixels fins). Un gouverneur baisse la cadence d'un palier si le calcul dépasse 70 % du budget pendant 6 s, et la remonte après 90 s sous 30 % (jamais au-dessus du profil choisi). `&fps=` force une cadence sans adaptation.
Les mesures sur matériel réel (4K, Safari iPhone, 24 h) restent à faire ; voir docs/ROADMAP.md.

## Transférer une partie entre appareils

Réglages › Sauvegarde : **Copier un code de transfert** (gzip + base64 + somme de contrôle, aucun serveur), puis **Importer un code** sur l'autre appareil (le presse-papiers est lu, sinon coller dans la zone). La partie de l'appareil d'arrivée est remplacée après confirmation. Les deux appareils évoluent ensuite séparément : ce n'est pas une synchronisation continue.

## Test d'endurance (24 h)

Ouvrir `/?debug=1&soak=1&wallpaper=1` sur l'écran d'atelier et laisser tourner. Un échantillon par minute (FPS min/moyen, pire image, mémoire JS, taille de sauvegarde, palier, erreurs) est conservé dans le navigateur (jusqu'à ~33 h). Le panneau affiche un résumé ; **Maj+E** exporte le JSON complet, **Maj+R** efface. Verdict mémoire : pente de régression sur la seconde moitié des mesures, « croissance suspecte » au-dessus de 5 Mo/h après au moins 4 h ; « mesure indisponible » sur Safari (pas de `performance.memory`). Garder l'onglet visible : un onglet masqué est ralenti par le navigateur et fausse les FPS.
