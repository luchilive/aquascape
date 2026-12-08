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
