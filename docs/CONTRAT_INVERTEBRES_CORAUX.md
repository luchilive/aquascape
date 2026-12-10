# Contrat 3D : invertébrés et coraux (proposition du 10 déc. 2026)

**Statut : proposition, non validée.** À valider par Lucas puis à confronter à la contre-expertise de Codex avant toute production. Rien n'est produit : les 47 références commandées à Codex ne sont pas considérées comme livrées. Le code correspondant est `src/proto/contracts.ts` (noms, budgets, validateur de livraison) et `contracts.test.ts`.

**Ce que ce contrat fixe** : le format des modèles, leurs animations, les paramètres que le moteur enverra. **Ce qu'il ne fixe pas** : aucun comportement biologique. La simulation des coraux n'existe pas encore ; ses tolérances (lumière, courant, calcium, alcalinité, magnésium, nutriments, compétition) sont à rechercher et à sourcer (voir §8).

## 1. Principes
- Invertébrés et coraux **n'utilisent pas le squelette des poissons** (nage 3D par os). Les invertébrés mobiles se déplacent sur des surfaces ; les coraux sont fixes et s'animent par shader et morph.
- Même discipline que le contrat poisson : 1 unité = 1 cm, +Y haut, +Z avant, un `.glb` par asset et par LOD (`_lod0`, `_lod1`, `_lod2`), **un seul matériau, un seul maillage fusionné**, compression meshopt, textures KTX2, manifeste `manifest.json`.
- Nommage : `invert_<id>_lod0.glb`, `coral_<id>_<stade>_lod0.glb` (stades `young`, `mature`, `dense`), ids = ids du code.
- Aucune hybridation ni forme fantaisiste : chaque modèle suit l'organisme réel (fiche de l'espèce).

## 2. Invertébrés mobiles
Le moteur déplace l'animal le long des surfaces (sol, roche, vitre, plantes) et aligne son axe « haut » sur la normale du support. Origine du modèle = point de contact central. Clips en boucle sauf mention, 24 i/s, noms exacts :

| Type | Espèces concernées (catalogue) | Clips obligatoires |
|---|---|---|
| Crevette | cerise, amano, nettoyeuse, pistolet | `walk`, `swim`, `idle_antennae`, `feed`, `flick_escape` (non bouclé), `molt` (non bouclé), `dead` |
| Escargot | néritine, mélanie, troque, nassarius | `crawl`, `idle_retracted`, `feed`, `dead` |
| Bernard-l'ermite | bernard-l'ermite | `walk`, `idle`, `retract`, `feed`, `shell_swap`, `dead` |
| Oursin | oursin globuleux | `walk_slow`, `idle`, `dead` |
| Bénitier | bénitier | `open`, `close`, `idle_open`, `dead` |
| Anémone | anémone bulle | `sway`, `open`, `contracted`, `dead` |

Particularités : la mue de la crevette laisse une dépouille (objet séparé `exuvia`, optionnel) ; la coquille du bernard-l'ermite doit pouvoir être **échangée** (coquille = sous-objet remplaçable) ; l'anémone et le bénitier sont fixes, leurs clips sont des états.

## 3. Coraux : paramètres envoyés par le moteur
Tous entre 0 et 1 (`CoralVisual`) :

| Paramètre | Effet visuel | Mécanisme |
|---|---|---|
| `growth` | bouture → colonie adulte | mélange entre les 3 stades (échelle et fondu) |
| `polypOpen` | polypes rétractés ↔ ouverts | déplacement dans le shader, masque **G** |
| `bleach` | blanchiment | le shader désature et éclaircit la couleur (pas de seconde texture) |
| `tissueLoss` | dépérissement | le tissu disparaît des pointes vers la base, masque **B**, révèle le squelette clair |
| `flow` | balancement sous le courant | déplacement dans le shader, masque **R** |

Couleurs de sommet imposées : **R** = poids de balancement, **G** = masque des polypes, **B** = hauteur depuis la base (0 base, 1 pointe).

## 4. Groupes de coraux demandés
Les 8 groupes du catalogue : coraux mous (cuir), xenia, zoanthaires, euphyllies, goniopora, montipora, acropora, tubastraea. Chaque groupe doit avoir ses propres masques : par exemple, un xenia a des polypes qui pulsent (animation par shader périodique, sans paramètre biologique), un acropora des branches à pointes. **Les descriptions de forme sont à fournir par Codex à partir de références vérifiées ; je ne les invente pas.**

## 5. Bouturage et placement
- Le modèle fournit des points de bouturage : objets vides nommés `frag_point_01`, `frag_point_02`… Le moteur crée un jeune sujet (stade `young`, échelle réduite) à partir d'un point.
- `userData.footprintCm` : rayon d'emprise au sol, par stade, pour les collisions avec la roche et les voisins.
- Origine du corail = base de fixation (placée sur la roche par le moteur).

## 6. Budgets proposés (à confirmer par Codex)
| Catégorie | Triangles LOD0 / LOD1 / LOD2 | Poids max |
|---|---|---|
| Invertébré petit (crevette, escargot, bernard-l'ermite) | 3 000 / 1 200 / 400 | 400 Ko |
| Invertébré moyen (oursin, bénitier, anémone) | 8 000 / 3 000 / 1 000 | 400 Ko |
| Bouture ou petite colonie | 6 000 / 2 500 / 800 | 500 Ko |
| Colonie | 12 000 / 5 000 / 1 500 | 600 Ko |

Performance : un récif peut contenir des dizaines de colonies ; les coraux identiques seront **instanciés**, les polypes animés dans le shader (aucun os, aucune mise à jour de squelette). Le coût mesuré par poisson GLB fusionné (≈ 1 appel de dessin) est la référence à ne pas dépasser par organisme.

## 7. Contrôle de réception
`validateAsset()` (code) vérifie : identifiant, 3 LOD, budgets de triangles et de poids, un seul matériau, 1 unité = 1 cm, clips obligatoires (invertébrés), couleurs de sommet R/G/B, 3 stades, points de bouturage, emprise, et **absence de clips squelettiques sur les coraux**. Une livraison qui échoue est renvoyée avec la liste des écarts.

## 8. Ce qui manque avant de pouvoir intégrer
**Moteur (non commencé)** : entité corail dans la simulation (croissance, calcification, nutrition, photosymbiose, compétition, réaction au brassage, sensibilité à la lumière, blanchiment, bouturage, dépérissement), avec sorties `CoralVisual` ; état individuel pour les invertébrés mobiles (déplacement sur surfaces).
**Recherches (à confier à ChatGPT)** : tolérances par groupe de coraux et par invertébré (éclairement, courant, température, salinité, Ca, alcalinité, Mg, nitrates, phosphates), vitesses de croissance, mécanismes de blanchiment et de rétablissement, compétition entre coraux, effets des médicaments par groupe (voir `RECHERCHES_MEDICAMENTS.md`). Sans elles, les paramètres seront étiquetés « paramètres de conception » comme pour les médicaments.
**Décisions pour Lucas** : acceptation de ce contrat ; priorité entre invertébrés d'eau douce (crevette cerise, néritine, déjà dans le jeu) et coraux ; budgets de triangles ; autorisation d'envoyer ce document à Codex.
