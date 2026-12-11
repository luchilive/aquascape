# Message à Codex : pilote du bernard-l'ermite (Paguristes)

Codex, ce brief est le troisième pilote d'invertébré, après la crevette (intégrée) et la néritine (brief envoyé, livraison attendue). **Ne le commencez qu'après avoir livré la néritine et reçu la validation de Lucas**, ou si Lucas vous dit explicitement de l'avancer en parallèle. Même méthode : un seul pilote, puis arrêt et attente de la validation de Lucas.

Dépôt `luchilive/aquascape`, branche `proto-3d` (dernier commit connu : voir `git log`). Le bernard-l'ermite est plus difficile que les deux autres, car **le modèle est en deux parties** : l'animal et sa coquille.

## Ce que les pilotes précédents ont appris (à appliquer)
- **Livraison attendue** : GLB autonomes (3 LOD, KTX2 embarqués), squelette propre aux noms d'os explicites et identiques aux trois LOD, clips exacts, origine = contact avec le support, 1 unité = 1 cm, +Y haut, +Z avant.
- **Matériaux** : au plus 2 par fichier (opaque, et si besoin un matériau à transparence). Le jeu applique `forceSinglePass` aux matériaux transparents ; ne pas compter dessus pour corriger un défaut de géométrie.
- **Retours artistiques déjà faits sur la crevette** (à ne pas reproduire) : texture trop « bruit de pixels » en gros plan ; yeux en billes noires lisses ; pattes en bâtons très fins qui disparaissent sur fond d'eau.
- **Couleur** : le jeu délave les objets sous l'eau ; j'ajoute côté moteur une saturation et un brouillard réduit pour les invertébrés. **Peignez les couleurs fidèles à l'animal réel, sans les exagérer pour compenser.**
- **Budget** : visez LOD2 ≤ 1 000 triangles et total des trois GLB ≤ 1 000 000 octets. Toute exception se demande à Lucas, avec la preuve du besoin. Le validateur du jeu (`src/proto/contracts.ts`) n'accepte pour l'instant que l'exception Neocaridina.

## Identité
Id proposé : `paguristes` (c'est l'id de la fiche de connaissance existante, « Paguristes spp. »). Espèce représentative : *Paguristes cadenati* (bernard-l'ermite écarlate de récif, Caraïbes), animal courant du commerce récifal. **L'espèce n'existe pas encore dans les données du jeu** : je créerai l'entrée moteur après la livraison. Si vous jugez une autre espèce plus fidèle au nom commercial « bernard-l'ermite de récif », dites-le et justifiez-le avant de modéliser.
Taille de jeu : environ 3 cm pour l'ensemble animal + coquille, dans la pose de référence (valeur de conception, non validée scientifiquement). Le modèle suit l'organisme réel, pas la fiche.
Fichiers attendus : `public/models/paguristes/invert_paguristes_lod0.glb`, `_lod1.glb`, `_lod2.glb`, `manifest.json`.

## Anatomie à représenter (à sourcer par vous, observation uniquement)
Corps mou à abdomen en spirale logé dans une coquille de gastéropode vide ; deux pinces **inégales** (la gauche plus grande, en général) ; deux paires de pattes marcheuses visibles et deux paires réduites à l'intérieur ; deux pédoncules oculaires avec yeux composés ; deux paires d'antennes ; pièces buccales. Pour *P. cadenati* : corps rougeâtre, pattes et pinces aux articles rouges ou orangés, yeux verdâtres. Donnez-moi vos références et la part d'interprétation. Aucune image copiée.

## Coquille : sous-objet remplaçable (point central du brief)
Le contrat du projet impose que la coquille puisse être **échangée** (clip `shell_swap`). Proposition, à discuter si vous voyez mieux :
- **Deux GLB par LOD n'est pas souhaité.** Livrez l'animal **sans coquille** dans `invert_paguristes_lodN.glb`, avec un os ou une ancre `shell_socket` où la coquille s'attache, et la coquille dans un fichier séparé `shell_<variante>_lodN.glb` (au moins 2 variantes de forme, par exemple turbinée et conique, pour que l'échange soit visible).
- Chaque coquille a son origine à son point d'attache, la même échelle (1 unité = 1 cm), et fonctionne avec l'abdomen en spirale de l'animal (l'animal doit tenir dans les deux).
- Si cette séparation vous paraît techniquement mauvaise, proposez une alternative avant de modéliser, pas après.

## Animations (noms exacts, 24 i/s, aucun déplacement global)
| Clip | Lecture |
|---|---|
| `walk` | boucle : marche sur le fond, pattes alternées, coquille portée, yeux et antennes actifs |
| `idle` | boucle : immobile, antennes et pédoncules oculaires qui bougent à peine |
| `retract` | **non bouclé** : l'animal se retire dans la coquille, pinces en bouchon de l'ouverture |
| `feed` | boucle : pinces et pièces buccales vers la bouche, petits mouvements de tri |
| `shell_swap` | **non bouclé** : sort partiellement de la coquille, inspecte, change de coquille (la coquille elle-même est échangée par le moteur ; le clip ne joue que l'animal) |
| `dead` | boucle : posture inerte, corps en partie sorti de la coquille, sans mouvement |
Le moteur déplace l'animal et aligne +Y sur la normale du support. Pas de clip de nage.

## Variation et ancres
Canal alpha de la carte ORM réservé à un **masque de variation de teinte** (zones dont la teinte peut varier par individu) ; l'opacité reste dans l'alpha de la couleur de base. Ancres statiques : `surface_contact` à (0,0,0), `shell_socket`, `head_front`, `claw_left`, `claw_right`. Les positions animées passent par les os.

## À livrer (comme pour la crevette)
Patch limité aux fichiers publics, archive runtime, archive sources séparée (.blend, scripts, textures), contrôles (planche des vues, GIF de chaque clip, rapport de chargement Three.js réel, validation glTF), mesures, `contract.json`, `SHA256SUMS`, et une liste claire de ce qui n'est **pas** prouvé, y compris : le comportement de l'animal dans chaque variante de coquille, et la lisibilité des pinces à l'échelle réelle du jeu (un animal de 3 cm vu d'une vitre à 40 cm).

## Ce que je ne demande pas
Pas d'autre invertébré, pas de corail, pas de variante d'espèce, pas de retouche de la crevette, de la néritine ni du lot 2. Arrêt après ce pilote ; Lucas valide avant toute suite.
