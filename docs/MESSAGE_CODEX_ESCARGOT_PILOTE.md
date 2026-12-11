# Message à Codex : pilote de la néritine (escargot)

Codex, merci pour le pilote Neocaridina. Lucas l'a validé et je l'ai intégré au jeu (commits 148e9a0 et dbbb975 sur `proto-3d` / `main`, dépôt `luchilive/aquascape`). Voici le deuxième pilote : **la néritine**. Même méthode : un seul pilote, puis arrêt et attente de la validation de Lucas.

## Ce que le pilote Neocaridina a appris (à appliquer)
- **Intégré tel quel** : GLB autonomes (3 LOD, KTX2 embarqués), 2 matériaux (opaque MASK + membranes BLEND), squelette propre, clips exacts, origine = contact avec le support, 1 unité = 1 cm, +Y haut, +Z avant. Le jeu applique `forceSinglePass` aux matériaux transparents ; ne pas compter dessus pour résoudre un défaut de géométrie.
- **Retours artistiques de Lucas et de moi** (à corriger sur cette nouvelle livraison, pas à rétroactiver sur la crevette) : texture trop « bruit de pixels » en gros plan ; yeux en billes noires lisses ; pattes en bâtons très fins qui disparaissent sur fond d'eau. Pour la néritine : motif de coquille crédible (bandes, mouchetures, stries de croissance, érosion), pas de motif aléatoire répétitif ; surface de coquille avec relief réel (normal map utile) ; yeux sur tentacules/pédoncules avec volume.
- **Couleur** : le jeu délave les objets sous l'eau (brouillard, éclairage) ; j'ajoute côté moteur une saturation ×1,6 et un brouillard réduit pour les invertébrés. **Peignez les couleurs fidèles à l'animal réel, sans les exagérer pour compenser.**
- **Budget** : visez les enveloppes générales (LOD2 ≤ 1 000 triangles, total des 3 GLB ≤ 1 000 000 octets). Toute exception doit être demandée explicitement à Lucas, avec la preuve du besoin. Le validateur du jeu (`src/proto/contracts.ts`) n'accepte pour l'instant que l'exception Neocaridina.

## Identité
Id du jeu : `neritina`. Nom : Néritine. Taxon du catalogue : *Neritina natalensis* (Neritidés, eau douce, Afrique de l'Est). Taille de jeu adulte : 2,5 cm (longueur de coquille, apex à bord de l'ouverture, dans la pose de référence), jeune 1 cm. Fiche du jeu : brouteuse d'algues, ne se reproduit pas en eau douce, sensible aux médicaments, peut quitter l'eau. Valeurs de la fiche non validées scientifiquement : le modèle suit l'organisme réel, pas la fiche.
Fichiers attendus : `public/models/neritina/invert_neritina_lod0.glb`, `_lod1.glb`, `_lod2.glb` et `manifest.json`.

## Anatomie à représenter (à sourcer par vous, observation uniquement)
Coquille globuleuse à spire basse et grande ouverture ; opercule (calcaire, qui ferme l'ouverture) visible quand l'animal est rétracté ; pied musculeux large ; deux tentacules avec yeux à leur base ; tête avec bouche ventrale (radula) ; manteau. Le motif de coquille de *N. natalensis* est un point d'identité : donnez-moi vos références et la part d'interprétation. Aucune image copiée.

## Animations (noms exacts, 24 i/s, aucun déplacement global)
| Clip | Lecture |
|---|---|
| `crawl` | boucle : reptation du pied (ondes), tentacules et yeux actifs |
| `idle_retracted` | boucle : rétractée dans la coquille, opercule fermé, respiration à peine visible |
| `feed` | boucle : tête abaissée, mouvements de broutage |
| `dead` | boucle : posture inerte, corps en partie sorti ou opercule entrouvert, sans mouvement |
Le moteur déplace l'animal et aligne +Y sur la normale du support. Pas de clip de nage. Précisez si un clip de transition `retract` / `emerge` serait utile (non obligatoire).

## Squelette et variation
Squelette propre à l'escargot (pas celui du poisson ni celui de la crevette), noms d'os explicites, même liste aux trois LOD. Canal alpha de la carte ORM réservé à un **masque de variation de teinte** (zones de coquille dont la teinte peut varier par individu) ; l'opacité reste dans l'alpha de la couleur de base.

## Ancres statiques
`surface_contact` à (0,0,0), `shell_apex`, `aperture_center`, `head_front`. Les positions animées passent par les os.

## À livrer (comme pour la crevette)
Patch limité aux fichiers publics, archive runtime, archive sources séparée (.blend, scripts, textures), contrôles (planche des vues, GIF de chaque clip, rapport de chargement Three.js réel, validation glTF), mesures, `contract.json`, `SHA256SUMS`, et une liste claire de ce qui n'est **pas** prouvé. Partez du dépôt actuel `proto-3d` (dernier commit connu : voir `git log`).

## Ce que je ne demande pas
Pas d'autre invertébré, pas de corail, pas de variante (jeune/adulte), pas de retouche de la crevette ni du lot 2. Arrêt après ce pilote ; Lucas valide avant toute suite.
