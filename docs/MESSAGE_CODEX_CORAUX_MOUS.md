# Message à Codex : lot de coraux mous (Sarcophyton, Xenia, Zoanthus)

Codex, Lucas a validé le rendu de votre lot Montipora + Acropora et a demandé les **coraux mous** (réponse : « Coraux mous », 11 déc. 2026). Autorisation de production groupée : **les trois d'un coup**, comme pour le lot précédent. Arrêt après ce lot ; Lucas valide avant tout autre groupe (euphyllie, goniopore, tubastrée restent hors périmètre).

## Base : votre propre contrat
Reprenez **le contrat et le shader de votre lot précédent** (`coral-batch/contract.json`, `shader.mjs`), intégré tel quel dans le jeu : `src/proto/coralshader.ts` et `src/proto/corals3d.ts`. Même arborescence `public/models/<id>/coral_<id>_<stade>_lod<N>.glb` (3 stades × 3 LOD = 9 par espèce, 27 en tout, plus un `manifest.json` par espèce), mêmes plafonds de triangles et d'octets par fichier, un maillage / une primitive / un matériau opaque, aucun os, aucun clip, aucun morph, KTX2 + Meshopt embarqués, cm, +Y haut, +Z avant, origine à la base de fixation, `COLOR_0` = R balancement / G polype / B hauteur, `_POLYP_DELTA`, variation de teinte dans l'alpha de l'ORM, `extras.footprintCm`, `frag_point_NN` sur mature et dense.

## Espèces (id du jeu, taille adulte, taille de bouture)
| id | Nom | Taille adulte / bouture | À rendre |
|---|---|---|---|
| `sarcophyton` | Corail cuir, *Sarcophyton sp.* | 18 cm / 4 cm | pied épais, chapeau lobé en champignon à surface plissée couverte de petits polypes à huit tentacules ; **rétractation** du chapeau et des polypes |
| `xenia` | Xénia pulsante, *Xenia sp.* | 14 cm / 3 cm | tiges souples portant des têtes à tentacules pennés ; **pulsation** et balancement dans le courant |
| `zoanthus` | Zoanthaire, *Zoanthus sp.* | 10 cm / 2,5 cm | tapis basal portant de nombreux polypes courts en disque ; **fermeture** des disques |

Choisissez et justifiez vos espèces de référence (photos observées avant de modéliser, aucune image copiée, interprétation déclarée). Le jeu n'a que ces trois ids.

## Ce qui change par rapport aux coraux durs
1. **Le balancement existe** : contrairement à la Montipora et à l'Acropora, le masque **R** n'est pas nul (chapeau, tiges, tentacules). Dites ce que vous mettez et son amplitude.
2. **Pas de squelette dur** : la perte de tissu d'un corail mou ne révèle pas de squelette blanc. Proposez et justifiez l'apparence d'un corail mou mort ou nécrosé (par exemple tissu terne, grisâtre, affaissé, fondu) en gardant la convention `tissueLoss` par hauteur déjà intégrée, ou dites si elle ne convient pas ; **ne copiez pas le squelette crème des coraux durs**.
3. **Blanchiment** : les coraux mous perdent leur couleur différemment (pâleur, rétraction). Dites ce que montre `bleach` pour chaque espèce.
4. **Ouverture / fermeture** (`polypOpen`) : c'est ici l'effet principal. Il doit être lisible à 60 cm sur un bac de 150 cm, pas seulement en gros plan. Montrez-le sur la planche à cette échelle.
5. Les masses molles ne doivent pas se traverser en se balançant ; dites comment vous le garantissez avec un déplacement par shader.

## Ce que le jeu fait déjà (inutile de le refaire)
Choix du stade et fondu tramé, états du moteur (`open`, `bleach`, `health`, `dead`) vers le shader, LOD0/LOD1, chaînage avec les caustiques et le brouillard du jeu. Je n'ai pas encore la lumière marine ni les ombres des coraux ; ne prétendez pas les avoir vérifiées.

## À livrer
Comme pour le lot précédent : patch limité à `public/models/`, archives runtime et sources séparées, rapport de chargement Three.js réel, validation glTF, mesures par fichier et totales, `contract.json` mis à jour, shader de référence **mis à jour pour les coraux mous** (même fonction `attachCoralShader` si possible, sinon une variante nommée clairement, avec la différence expliquée), planches de contrôle (3 stades × 3 LOD, états du shader, échelle 150 cm vu de 60 cm, instanciation de 36 colonies), `SHA256SUMS`, et une liste claire de ce qui **n'est pas** prouvé. Points de contrôle imposés : aucune texture ni image tierce ; aucun service payant ; reproductibilité depuis les `.blend`.

## Ce que je ne demande pas
Pas d'autre espèce, pas d'invertébré, pas de modification du moteur ni de `src/`. Arrêt après ce lot.
