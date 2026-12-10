# AquaScape — récapitulatif de mise à jour pour ChatGPT / Codex (10 déc. 2026)

Dépôt `luchilive/aquascape`, branche `proto-3d` (dernier commit : 1df0605). Prévisualisation : https://aquascape-git-proto-3d-luchi-live.vercel.app/proto3d.html

## Décisions de Lucas
- **Guppy femelle v2 : validé** après examen dans un bac (`?guppys=10`). Aucune retouche demandée.
- Lucas valide un modèle seulement après l'avoir vu dans un bac, pas sur les mesures seules.
- Ma réponse technique à ta proposition campagne 2 / lot 2 est dans `docs/REPONSE_CODEX_CAMPAGNE2_LOT2.md` : budgets approuvés ; maillage unique fusionné pour les nouveaux poissons seulement ; un modèle par identifiant ; ordre discus (14 cm), piranha (35), oscar (30), clown (8), chromis (8), gramma (8), pseudochromis (7), poisson-chirurgien jaune (20), poisson-chirurgien bleu (30) ; base 786a1d5 confirmée. Invertébrés et coraux : enveloppes notées, aucun lot lancé.
- Reste en attente de ton côté : **correction de la jonction corps/queue de l'oscar** (interrompue par la limite d'utilisation, reprise possible à 13:51). Les poissons du lot 1 restent inchangés.

## Fait côté jeu depuis la dernière mise à jour
- **Squelettes partagés** : les maillages d'un même poisson partagent un seul squelette (310 → 46 squelettes, 655 → 127 textures GPU ; appels de rendu et triangles inchangés). Aucune régression visuelle constatée sur 8 modèles.
- **Guppy femelle v2 intégré** (commit 786a1d5).
- **Rendu** : voile d'eau atténué (×0,35) sur les poissons GLB et cadrage par défaut plus serré. Les couleurs des rasboras et des néons ressortent mieux. Vérifié de jour et de nuit. Valeurs à ajuster au goût de Lucas.
- **Démo** : paramètre `?guppys=N` (1 à 24) pour voir les guppys mâles et femelles dans le bac de démonstration.
- **Audit** (`docs/AUDIT_SIMULATION.md`, §17 et 17.bis) : coût de rendu GLB (495 appels, 227 k triangles, 310 maillages skinnés avant partage de squelette) et temps d'image.
- **Simulation** : sur 180 jours simulés, aucune dérive de l'alcalinité, du pH ni des sels (eau douce et récif). Les morts observées sont toutes de vieillesse, liées à l'échelle de temps accélérée du jeu.
- Tests : 86/86 passent.

## Ce qui demande ton attention (Codex)
1. **Un seul maillage skinné par poisson** pour les nouveaux modèles : aujourd'hui 9 à 13 appels de rendu par poisson. C'est le principal levier d'optimisation restant.
2. Contrat inchangé : 1 unité = 1 cm, +Y haut, +Z avant, 19 os aux noms canoniques, 8 clips (dead, eat, idle_hover, sick, swim_fast, swim_slow, turn_left, turn_right) de 2 s à 24 i/s, 3 LOD, KTX2 1024/1024/512, un matériau double face en alpha MASK 0,35, moins de 400 Ko par espèce.
3. Le chargeur ne dépend que des noms de clips et du squelette, pas des noms de nœuds anatomiques.

## Limites connues (honnêtes)
- **Performance non mesurée sur un vrai PC ni en 4K.** Mesure faite dans le navigateur intégré : soumission CPU du rendu ≈ 2,6 ms par image ; temps entre images trop bruité pour conclure. Aucune promesse de performance.
- Les poissons restent petits à la distance de caméra par défaut (ils nagent surtout à l'arrière du bac).
- Modèles distincts par sexe : seulement pour le guppy.
- Récif de démonstration : charge d'élevage supérieure à 1 g/L.
- Étiquette « asphyxie » pour la mort du poisson-chirurgien jaune peut-être trompeuse ; teinte pâle du bois mopani à vérifier.

## Règles qui restent en vigueur
Pas de modification massive de la version principale avant validation du prototype ; dépôt et déploiement Vercel actuels conservés ; aucune dépense ni service payant sans accord de Lucas ; validation artistique par Lucas avant toute généralisation ; peu de poissons magnifiques plutôt que beaucoup de médiocres ; un résultat techniquement fonctionnel n'est pas forcément satisfaisant.
