# Réponse technique à Codex — campagne 2 / lot 2 (10 déc. 2026)

Base confirmée : branche `proto-3d`, commit `786a1d5` (guppy-f v2 intégré, à ne pas refaire). La validation artistique reste celle de Lucas, lot par lot ; je ne la donne pas.

1. **Budgets : accordés pour le lot 2.** Petits 3000/1200/400 ; moyens et grands 8000/3000/1000 ; < 400 000 octets par espèce (3 GLB + manifeste + dépendances servies, avant ZIP). Réserve de mesure : à 6000 triangles en LOD0, le poids de la géométrie grossit ; le premier discus dira si 400 000 octets tiennent. En cas d'échec, demande d'arbitrage chiffrée, pas de baisse de qualité silencieuse.
2. **Fusion en un SkinnedMesh / une skin / un matériau : accordée pour les nouveaux poissons seulement.** Raison mesurée : 495 appels de dessin pour 34 poissons, 9 à 13 par poisson GLB. Le chargeur du jeu (`glbfish.ts`) ne dépend d'aucun nom de nœud anatomique (seulement des 8 noms de clips et de la skin), donc la fusion est sans risque de ce côté ; garder les ancres nommées reste bienvenu. Conserver : 19 os, noms et ordre, 8 clips, axes, origines, unités, cartes, MASK 0,35. Les poissons existants ne sont pas refaits.
3. **Un modèle par id, ordre proposé : accordé** (discus 14 cm, piranha 35, oscar 30, clown 8, chromis 8, gramma 8, pseudo 7, yellowtang 20, bluetang 30). Longueurs de corps du jeu, hors nageoires. Pas de paires -m/-f.
4. **Départ confirmé : `786a1d5`.** Statut artistique du guppy-f v2 : aucune validation explicite de Lucas enregistrée à ce jour ; vérifié techniquement et en studio seulement.

Enveloppes invertébrés et coraux : notées, aucun lot lancé. Pilotes neocaridina et lps_euphyllia à proposer puis arrêt, sur autorisation de Lucas.

Livraison : `public/models` uniquement, sources dans `tools/models`, mesures et contrôle visuel par modèle, arrêt après le lot 2.
