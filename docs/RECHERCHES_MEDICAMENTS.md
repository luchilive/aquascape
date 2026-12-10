# Médicaments : état et recherches nécessaires (10 déc. 2026)

## Ce qui a changé (code)
- `src/data/meds.ts` : une fiche par produit (cible, efficacité, toxicité pour les invertébrés, gêne du filtre biologique).
- Les concentrations sont suivies **par substance** (`bio.meds`) : doser un antibactérien ne remplace plus un antiparasitaire déjà présent. Les anciennes sauvegardes (concentration unique) sont relues sans perte.
- Un invertébré subit les dégâts de **chaque** substance présente, proportionnels à sa concentration et à la toxicité de la substance (avant : n'importe quel traitement tuait tous les invertébrés au premier dosage). La cause de mort indique le produit : « traitement (traitement antiparasitaire) ».
- Le filtre biologique est gêné selon la substance.

## Résultat mesuré (8 crevettes cerises + 16 néons, 3 jours hybrides, 5 essais, bac de démonstration)
| Traitement | Crevettes vivantes | Néons vivants |
|---|---|---|
| aucun | 8,0 / 8 | 16,4 / 16 |
| antiparasitaire × 1 dose | 0,0 / 8 | 16,0 |
| antiparasitaire × 3 doses | 0,0 / 8 | 16,4 |
| antibactérien × 1 dose | 8,0 / 8 | 17,2 |
| antibactérien × 3 doses | 0,0 / 8 | 16,0 |
(les néons dépassent 16 à cause des naissances.)

## Ce que ces valeurs ne sont PAS
Les coefficients (toxicité 1,0 / 0,12 ; gêne du filtre 1,0 / 0,35 ; efficacité 1) sont des **paramètres de conception sans source**, confiance « faible », étiquetés comme tels dans le code. Ils traduisent seulement un ordre qualitatif. Le jeu ne doit pas les présenter comme des données médicales ni comme une prescription vétérinaire.

## Limites connues
- Seulement deux produits ; pas de cuivre, formol, vert de malachite, sel, hyposalinité, chaleur, etc.
- Une seule sensibilité par produit pour tous les invertébrés (pas de différence crevette / escargot / bénitier / corail).
- Pas de dégradation par charbon actif ni par changement d'eau fin ; le changement d'eau dilue bien la concentration.
- L'efficacité ne dépend ni de la dose précise ni de la durée de traitement réelle.

## Recherches à confier à ChatGPT (avec sources et confiance, par molécule)
1. Pour chaque substance courante en aquariophilie (cuivre, formol, vert de malachite, métronidazole, antibiotiques usuels, sel, praziquantel, etc.) : cibles, doses indicatives du fabricant, durée.
2. Toxicité par groupe d'invertébrés (crevettes d'eau douce, escargots, crevettes marines, bénitiers, coraux, anémones) et seuils indicatifs.
3. Effet sur le filtre biologique et sur les plantes.
4. Interactions entre substances et avec la dureté, le pH, la salinité, la température.
5. Procédures de quarantaine et de bac de soin (durées, étapes).
6. Dégradation et retrait (charbon actif, changements d'eau, UV).
Format : une ligne par substance et par organisme, avec source, date, confiance.
