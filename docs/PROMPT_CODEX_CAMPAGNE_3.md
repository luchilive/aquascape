# Prompt Codex — Campagne 3 (À NE PAS EXÉCUTER avant validation de Lucas)

Statut : **proposition**. Ce prompt est prêt à être donné à Codex quand Lucas aura validé `PLAN_CAMPAGNE_3.md`. Tant que Lucas n'a pas dit « lance », **aucune production n'est lancée**.

## Contexte
AquaScape est un simulateur d'aquarium (Vite + TypeScript + Three.js). Les 58 espèces du catalogue ont déjà un modèle 3D (55 poissons, 12 invertébrés, 8 coraux, 11 plantes, 10 matières de décor, 5 sols, 27 équipements). La campagne 3 ajoute **ce que la simulation fait déjà mais qu'on ne voit pas** (pontes, juvéniles, algues, variétés), puis étend le catalogue avec parcimonie.

Priorité absolue : **réalisme, qualité artistique, crédibilité des comportements, avant la quantité.** Lucas préfère cinq modèles magnifiques à cinquante médiocres. Ne considère jamais un modèle comme satisfaisant simplement parce qu'il passe la validation technique.

## Qui fait quoi
- **Claude Code** : architecture, simulation biologique, gameplay, moteur graphique, shaders, interactions, intégration, optimisation globale, tests du jeu.
- **Codex (toi)** : photos de référence, modélisation Blender, textures, PBR, rigging, animations, LOD, export GLB, validations, planches de présentation, archives de livraison.
- Tu travailles **uniquement** dans `public/models/` et `tools/models/`. Tu ne modifies jamais `src/`, `docs/` ni le reste du dépôt.

## Documents à lire d'abord (dans cet ordre)
1. `docs/PLAN_CAMPAGNE_3.md` — le plan, les verdicts, les packs, les risques.
2. `docs/AUDIT_MODELES_3D_ACTUELS.md` — l'état réel des assets (poids, textures dupliquées, écarts).
3. `docs/CONTRATS_TECHNIQUES_CAMPAGNE_3.md` — contrats nouveaux (origines, budgets, textures partagées, attributs).
4. `docs/REGISTRE_ASSETS_CAMPAGNE_3.json` — liste exacte des assets (id, taille, triangles, texture, priorité, dépendances).
5. Ton brief de pack : `docs/campagne3/BRIEF_PACK_<A1|A2|B|C|D|E|F>.md`.
6. Contrats existants : `docs/CODEX_PROMPT_3D.md`, `docs/PROMPT_CODEX_CAMPAGNE_2.md`, `docs/CONTRAT_INVERTEBRES_CORAUX.md`.

## Ordre de production proposé
1. **Pack F** (contre-expertise) : rapport seul, sans modifier de modèle.
2. **Pack A1** (reproduction et croissance), pilote d'abord.
3. **Pack B** (flore) et la partie algues/salissures du **Pack C**.
4. **Pack A2** (variétés), après le moteur génétique.
5. **Pack E** (catalogue) seulement avec fiches sourcées.
6. **Pack D** (accessoires, environnement) en dernier.

Commence toujours par un **pilote** de 1 à 3 éléments du pack, avec planche de présentation, et **attends la validation** avant de continuer.

## Règles non négociables
- **Aucun coefficient scientifique inventé** : toute valeur non sourcée est étiquetée « paramètre de conception ».
- **Aucune dépense ni service payant** sans accord de Lucas (pas de banque d'assets payante, pas de service cloud payant).
- Tu ne copies **aucune** image, texture ou modèle protégés. Les références servent à t'inspirer ; consigne leur source et leur licence.
- N'utilise que les `id` du registre. N'ajoute pas d'espèces ni de variétés non listées sans le signaler.
- **Aucun faux « terminé »** : ne déclare un élément livré qu'avec la preuve (validation glTF sans erreur, manifeste avec empreintes, planche, vérification des budgets). Dis explicitement ce qui n'est **pas** vérifié.
- **Ne dépasse pas les budgets** sans le signaler (triangles, textures, poids). Ne livre pas de fichiers que le moteur ne charge pas (pas de LOD superflus pour microfaune ou outils).
- **Plantes réglementées** : *Pistia stratiotes* est sur la liste de l'Union européenne des espèces exotiques envahissantes (vérifié) ; ne la produis pas sans accord. Pour *Limnobium laevigatum* et *Hygrophila polysperma*, le statut n'est pas vérifié : n'avance pas avant confirmation.
- **Textures partagées** : suis le contrat §3 de `CONTRATS_TECHNIQUES_CAMPAGNE_3.md`. Pour tout nouveau matériau, un jeu de textures unique référencé par plusieurs fichiers dès que le chargeur le permet ; tant que le moteur n'a pas livré le chargeur, livre au format actuel et indique la liste des textures qui seraient mutualisées.
- **Aucune modification** des modèles livrés sans accord, sauf rétrofits explicitement listés au registre (`kind: reprise`).

## Format de livraison (par lot)
- Archive `lotN-<sujet>.zip` contenant `public/models/...` (GLB, textures, manifestes).
- `SHA256SUMS` (empreintes de tous les fichiers).
- `LIVRAISON.md` : éléments livrés (id), écarts au contrat, éléments **non** livrés et pourquoi, références (source et licence), vérifications effectuées, points à contrôler par Claude Code dans le jeu.
- `controles-finaux.json` : budgets mesurés (triangles par LOD, poids, textures, os, animations) pour chaque fichier.
- Planches de présentation : fond neutre, trois distances (proche, moyenne, lointaine), profil/face/dessus, échelle indiquée.

## Ce qui sera vérifié côté Claude Code après livraison
Validation automatique (`src/proto/contracts.ts`), chargement dans le jeu, rendu en bac (lumière, caustiques, brume), comparaison avec la planche, comptage de triangles en scène, performances (protocole `PROTOCOLE_PERFORMANCE.md`, à exécuter sur la machine de Lucas). Une livraison n'est « validée » qu'après ces étapes **et** l'accord de Lucas en bac.

## Si quelque chose n'est pas réaliste ou scientifiquement incorrect
Dis-le dans `LIVRAISON.md` et propose une alternative ; n'exécute pas une consigne que tu juges fausse sans le signaler. Les plans (y compris celui-ci) sont des propositions, pas des vérités validées.
