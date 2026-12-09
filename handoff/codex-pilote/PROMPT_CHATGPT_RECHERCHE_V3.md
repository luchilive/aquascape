Tu continues l'inventaire de recherche du jeu AquaScape (simulateur d'aquariophilie réaliste). Le fichier V2 que tu m'as livré couvre poissons, plantes, invertébrés et coraux. Cette V3 couvre TOUT LE RESTE : le décor et le matériel. Livre un nouveau JSON (même structure que V2 : project, version, date, warning, records, price_observations, sources) et un PDF lisible.

PÉRIMÈTRE (une catégorie par valeur de `category`) :
1. hardscape_rock : roches d'aquarium (dragon/ohko, seiryu, calcaire, lave, ardoise, quartz, granite, pierre de rivière, roche vivante, roche morte, etc.).
2. hardscape_wood : bois (mopani, racine de mangrove, bois flotté, racines de type « spiderwood », branches, noix/cônes, feuilles d'amandier catappa…).
3. substrate : sols (sable, gravier, sols nutritifs type aquasoil, argile, latérite, sable corallien/aragonite, sable de mer).
4. equipment : filtres (externe, interne, éponge, décanteur), chauffages, éclairages (rampes LED, spectre, intensité), pompes de brassage, écumeurs, osmoseurs, ATO, CO2, thermomètres/sondes, tests d'eau, aquariums (volumes, dimensions réelles, verre/extra-clair), meubles.
5. additive : conditionneur d'eau, bactéries de démarrage, engrais plantes, sels marins, traitements courants (anti-ich, anti-algues…), nourritures (paillettes, granulés, congelé, vivant) et leurs usages.
6. decor_other : tout objet de décor 3D courant (grottes, tuyaux, tonneaux, coquillages, décors « thème »), en précisant ce qui est réaliste et courant.

POUR CHAQUE ENTRÉE, champs : id (préfixe HR, HW, SU, EQ, AD, DC + numéro), category, name (français), name_en, level_proposed (D, D+, I, E), description_courte, effets_sur_l_eau (pH, KH/GH, dureté, tanins, relargage…, avec ordres de grandeur et « ND » si inconnu), compatibilite (eau douce / mer / les deux, espèces ou biotopes), dimensions_typiques_cm, densite_ou_poids, prix_observe_eur_note, asset_3d (description visuelle précise pour un modélisateur : formes, couleurs, textures, particularités), sources (références du bloc sources), verification, notes_de_prudence.

RÈGLES STRICTES :
- N'invente rien. Si une valeur n'est pas dans une source que tu as réellement consultée : « ND ». Mieux vaut ND qu'un chiffre plausible.
- Chaque chiffre important doit être rattaché à une source du bloc `sources` (URL réelle, date de consultation, type : fabricant, boutique, base scientifique, forum d'experts). Distingue source fiable (fabricant, publication) et source faible (forum, blog).
- Pas de marque inutile : décris le type de produit ; cite des marques uniquement comme exemple de prix ou de caractéristiques.
- Les valeurs doivent être cohérentes avec la réalité (par exemple ne pas dire qu'une roche calcaire est neutre pour le pH).
- Garde la mention « non validé » dans `warning` : je vérifierai avant tout import.
- Réponds en français. Ne mélange pas les unités : cm, litres, watts, euros TTC.

À LA FIN, ajoute une section « incertitudes » listant les 15 points les moins sûrs, et une section « manques » listant ce que tu n'as pas pu trouver.
Livrables : AquaScape_Catalogue_Recherche_V3.json et AquaScape_Referentiel_Decor_Materiel_V3.pdf.
