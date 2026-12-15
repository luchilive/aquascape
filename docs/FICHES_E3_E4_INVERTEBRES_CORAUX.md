# Fiches sourcées — lots E3 (5 invertébrés), E4 (5 coraux) et Crystal Red (brouillon pour validation)

Préparé le 15 décembre 2026 d'après `FICHES_A_PREPARER.csv` de Codex. **Aucun modèle lancé.** Même méthode et mêmes limites que E1 et E2 : extraits de recherche, pages primaires pas toujours ouvertes, aucun paramètre de conception sourcé, aucun coefficient inventé.

Pour les invertébrés et coraux, la taille « adulte » est ambiguë (longueur du corps, largeur de carapace, diamètre de polype, envergure de colonie). Chaque fiche dit laquelle des mesures est sourcée. Pour les coraux, le contrat Codex demande trois stades de croissance : aucune des valeurs ci-dessous n'est une courbe de croissance sourcée.

---

# Lot E3 — invertébrés

## 1. `cat_atyopsis_moluccensis` — Crevette bambou
- **Nom accepté :** *Atyopsis moluccensis* (De Haan, 1849).
- **Taille adulte :** sources hobby : 8 à 12 cm, mâle jusqu'à 12 cm (une source seulement, non scientifique) ; une autre source : 2 à 3 pouces (5 à 7,5 cm). Spécimens de musée (longueur de **carapace**) : 21,6 mm au maximum relevé, mâle de 19 mm, femelle ovigère de 15 mm. Longueur totale et carapace ne se comparent pas.
- **Dimorphisme :** mâles généralement plus grands, première paire de pattes marcheuses plus grosse (sources hobby, à recouper).
- **Biologie :** filtreur (éventails sur les pattes avant) ; à relier au système d'invertébrés filtreurs, **à sourcer**.
- **Sources :** [Plazi (description)](https://publication.plazi.org/GgServer/html/0386A02569595E36A4B4FE59C7A0D05B) · [GBIF](https://gbif.org/species/5863069) · [Fishprofiles](https://fishprofiles.com/profiles/crustaceans/Atyopsis_moluccensis/) · [Shrimp Farm](https://www.theshrimpfarm.com/posts/bamboo-shrimp-care/)
- **Décision :** longueur de référence du jeu : 8 cm (milieu de fourchette, avec une carapace ≈ 2 cm) ? À confirmer.

## 2. `cat_clea_helena` — Escargot assassin
- **Nom accepté :** *Anentome helena* (von dem Busch, 1847) ; *Clea helena* est le nom de commerce et synonyme (USFWS). **Une étude de 2017 (PeerJ) montre que le nom couvre un complexe d'au moins quatre espèces** : la détermination du taxon de commerce est ouverte (déjà signalée par Codex).
- **Taille de coquille :** résumé SICB 2013 : 15–20 mm de longueur maximale ; Wikipédia (sans citation) 18–32 mm ; une photo d'élevage : 1,6 cm. Retenir la fourchette SICB.
- **Dimorphisme :** **sexes séparés** (non hermaphrodite), mais **aucun caractère externe connu** ; mâles et femelles de même taille et forme (Wikipédia). Ne rien représenter.
- **Sources :** [Wikipédia](https://en.wikipedia.org/wiki/Anentome_helena) · [SICB](https://sicb.org/?p=21356) · [PeerJ 2017](https://peerj.com/articles/3638) · [USFWS](https://www.fws.gov/sites/default/files/documents/Ecological-Risk-Screening-Summary-Assassin-Snail.pdf)
- **Décision :** coquille 2 cm ; sans dimorphisme ; garder `cat_clea_helena` comme identifiant.

## 3. `cat_lysmata_wurdemanni` — Crevette peppermint
- **Nom accepté :** *Lysmata wurdemanni* (Gibbes, 1850). Une révision de 2006 (Rhyne & Lin) a montré que beaucoup de crevettes ainsi nommées appartiennent à d'autres espèces : **vérifier la souche de commerce** et la distinguer de *L. amboinensis* (déjà dans le code, crevette nettoyeuse).
- **Taille adulte :** ≈ 7 cm (Wikipédia, animalia.bio). Pas de valeur propre à chaque sexe.
- **Dimorphisme :** espèce **hermaphrodite simultanée protandre** : mâle d'abord, puis fonction mâle et femelle ; des mâles ne changent jamais dans certaines conditions. Il n'y a donc **pas** de « femelle » : le moteur de sexe `m`/`f` ne s'applique pas tel quel (à décider).
- **Sources :** [Wikipédia](https://en.wikipedia.org/wiki/Lysmata_wurdemanni) · [Rhyne & Lin 2006 (Bull. Mar. Sci.)](https://research.nhm.org/pdfs/27306/27306.pdf) · [PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC6474713/)
- **Décision :** 7 cm ; un seul modèle ; statut sexuel « hermaphrodite protandre » à gérer côté moteur.

## 4. `cat_mithraculus_sculptus` — Crabe émeraude
- **Nom accepté :** *Mithraculus sculptus* (Lamarck, 1818) (WoRMS).
- **Taille adulte :** ≈ 4 cm (Wikipédia, longueur) ; commerce : 3,8 à 5 cm de **largeur de carapace** (1,5 à 2 pouces). Pas de valeur par sexe.
- **Dimorphisme :** clé Naturalis : pinces des mâles adultes avec une dent sur le dactyle seulement. Pas de différence de taille documentée.
- **Sources :** [WoRMS](https://www.marinespecies.org/aphia.php?id=421990&p=taxdetails) · [Wikipédia](https://en.wikipedia.org/wiki/Mithraculus_sculptus) · [GBIF](https://gbif.org/species/2226765)
- **Décision :** largeur de carapace 4 cm ; dimorphisme : ne pas représenter.

## 5. `cat_tylomelania` — Escargot de Sulawesi (Tylomelania)
- **Nom :** genre uniquement dans le registre. Le nom *T. towutica* (Kruimel, 1913) apparaît sur Wikipédia et *T. towutensis* (Sarasin & Sarasin, 1897) ailleurs : deux noms non résolus.
- **Taille de coquille :** 2 à 12 cm selon l'ensemble du genre (Practical Fishkeeping) ; 5,1–7,6 cm (Aquarium Wiki) ; ≈ 8 cm pour *T. towutensis* (un revendeur) ; Wikipédia 62 mm de hauteur pour *T. towutensis*.
- **Biologie :** ovovivipare, jeunes de 0,5–9,3 mm, eau chaude (27–30 °C) et dure-alcaline selon sources hobby.
- **Sources :** [Wikipédia — genre](https://en.wikipedia.org/wiki/Tylomelania) · [Wikipédia — T. towutica](https://en.wikipedia.org/wiki/Tylomelania_towutica) · [Practical Fishkeeping](https://www.practicalfishkeeping.co.uk/features/snails-from-sulawesi/)
- **Décision :** **choisir une espèce** (T. towutica est la plus documentée), une coquille de référence et une taille (6 cm ?). Ne pas modéliser « Tylomelania sp. ».

---

# Lot E4 — coraux

Pour chaque corail, la distinction **polype / colonie** est demandée par le registre. Les trois stades (juvénile, adulte, grande colonie) doivent donner des dimensions mesurées ou, à défaut, être déclarés comme paramètres de conception.

## 6. `cat_discosoma` — Discosoma
- **Genre uniquement.** Espèce représentative proposée : *Discosoma nummiforme* Rüppell & Leuckart, 1828 (seule espèce sourcée ici).
- **Taille :** diamètre jusqu'à 20 mm (relevé de Singapour, Raffles Bulletin 2019) ; Wikipédia : disque pentagonal ne dépassant guère 5 cm (source du XIXᵉ s. citée, sans mesure).
- **Sources :** [Wikipédia](https://en.wikipedia.org/wiki/Discosoma_nummiforme) · [Plazi](https://tb.plazi.org/GgServer/html/A3345D71C74A0C4D97DB1A8CFA3CF7D4)
- **Décision :** retenir *D. nummiforme* ? Disque adulte 2 cm (la valeur de 5 cm n'est pas mesurée).

## 7. `cat_ricordea_yuma` — Ricordea yuma
- **Nom accepté :** *Ricordea yuma* (Duchassaing & Michelotti, 1860) (la page NOAA renvoie vers WoRMS).
- **Taille :** polype isolé jusqu'à ≈ 6 cm de diamètre (guide hobby, une source) ; colonies « beaucoup plus grandes » ; les corallimorphes en général de quelques cm à 1 m. Ne pas confondre avec *R. florida* (7,5 cm).
- **Polype vs colonie :** vit seul ou en agrégats (étude *Coral Reefs* 2023).
- **Sources :** [Wikipédia](https://en.wikipedia.org/wiki/Ricordea_yuma) · [Coral Reefs 2023](https://link.springer.com/article/10.1007/s00338-023-02382-8) · [Fishkeeper](https://www.fishkeeper.co.uk/fish/marine/soft-corals/ricordea)
- **Décision :** polype 6 cm maximum ; colonie à décrire en nombre de polypes (paramètre de conception).

## 8. `cat_caulastrea_furcata` — Caulastraea furcata (corail torche)
- **Nom accepté :** *Caulastraea furcata* Dana, 1846 (WoRMS, **avec un « a » après le « r »**) ; l'orthographe courante du commerce est *Caulastrea*. Garder l'identifiant du registre.
- **Taille :** corallite < 1 cm à 1,9 cm de diamètre (Pierre Wildlife, SeaLifeBase, Reef Builders : ≈ 1 cm de diamètre et de hauteur de branche) ; colonie : une à quelques dizaines de corallites (Reef Builders), plus de 30 cm de diamètre (Pierre Wildlife) ; amas en nature de plus de 5 m. Les sources se contredisent entre colonie de bac et amas naturel.
- **Sources :** [SeaLifeBase](https://www.sealifebase.se/summary/46674) · [Reef Builders](https://reefbuilders.com/2018/04/19/caulastrea-furcata-indo-pacific-coral-spotting) · [Pierre Wildlife](https://pierrewildlife.com/?p=41260) · [WoRMS](https://www.marinespecies.org/aphia.php?id=289577&p=taxdetails)
- **Décision :** corallite 1,5 cm ; colonie de 12 à 30 corallites en bac ; envergure maximale de bac à fixer.

## 9. `cat_seriatopora_hystrix` — Corail nid d'oiseau
- **Nom accepté :** *Seriatopora hystrix* Dana, 1846 (WoRMS).
- **Taille :** colonie jusqu'à ≈ 30 cm de diamètre ; branches fines de 0,2–0,5 cm (SeaLifeBase) ; une étude micro-CT de 2025 mesure des branches principales de 1 cm et des rameaux de 0,4–0,6 cm (échantillons non représentatifs de toute l'espèce). Corallites minuscules en rangées.
- **Polype vs colonie :** polype quasi invisible ; la géométrie utile est celle des branches (modèle de ramification).
- **Sources :** [SeaLifeBase](https://www.sealifebase.org/summary/45642) · [Wikipédia](https://en.wikipedia.org/wiki/Seriatopora_hystrix) · [Musée d'Australie-Occidentale](https://museum.wa.gov.au/online-collections/names/Seriatopora-hystrix) · [Frontiers 2025](https://www.frontiersin.org/articles/10.3389/fmars.2025.1548482/full)
- **Décision :** colonie maximale 30 cm ; branches 0,5 cm ; trois stades à définir.

## 10. `cat_clavularia_viridis` — Clavularia viridis
- **Nom accepté :** *Clavularia viridis* (Quoy & Gaimard, 1833) (GBIF).
- **Taille :** polypes jusqu'à ≈ 5 cm de diamètre (Wikipédia) ; stolons formant un tapis violet incrustant ; colonie > 30 cm (une page hobby).
- **Attention au nom commercial :** « green star polyps » désigne souvent *Pachyclavularia violacea*, de colonie 30 cm et polypes < 1,3 cm : les mesures de commerce ne s'appliquent donc pas toutes à *C. viridis*.
- **Sources :** [Wikipédia](https://en.wikipedia.org/wiki/Clavularia_viridis) · [Dwazoo](https://dwazoo.com/animal/green-star-polyps/) · [Indo-Malayan reef corals](https://indo-malayan-reef-corals.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=27748)
- **Décision :** vérifier laquelle des deux espèces est vendue sous ce nom avant de fixer la taille du polype.

---

# Crystal Red — `variant_caridina_crystal_red`

- **Taxon :** *Caridina cantonensis* Yu, 1938 (la crevette « abeille »). La Crystal Red est une **variété sélectionnée en aquarium**, pas une espèce.
- **Origine :** sources divergentes (Japon avec ancêtres sauvages chinois, ou Taiwan). Le nom de Hisashi Mori n'a pas été retrouvé dans mes sources : **non confirmé**. Le taxon sauvage vit dans le sud de la Chine, à Hong Kong, à Taiwan et peut-être au Vietnam.
- **Taille adulte :** 2,5 à 3,5 cm ; mâle ≈ 2,5 cm (1 pouce), femelle ≈ 3,8 cm (1,5 pouce) (Shrimp Farm).
- **Dimorphisme :** femelle plus grande, ventre plus large et plus courbe pour porter les œufs.
- **Identité dans le code :** *Caridina multidentata* est déjà la crevette Amano : ne pas réutiliser son identifiant. Modèle de base : à décider (une variante de texture sur un modèle de *Caridina* existant, comme les robes, plutôt qu'un nouveau modèle).
- **Sources :** [Shrimp Farm](https://www.theshrimpfarm.com/posts/shrimp-caresheet-crystal-red-shrimp/) · [Shrimp Science](https://shrimpscience.com/species/caridina/crystal-red-shrimp) · [Wikipédia (bee shrimp)](https://www.wikipedia.com/wiki/Bee_shrimp) · [Fishkeeper](https://www.fishkeeper.co.uk/fish/freshwater/miscellaneous/crystal-red-shrimp)
- **Décision :** variante « Crystal Red » de la crevette cerise / Amano par robe de texture (système de robes déjà en place) ? Paramètres d'eau : **à sourcer** (la crevette est exigeante ; les valeurs ne sont pas relevées ici).

---

## À te faire valider pour E3, E4 et Crystal Red
1. Les 11 entrées et leurs noms (surtout *Anentome helena* en complexe d'espèces, *Lysmata wurdemanni* à vérifier, *Tylomelania* à ramener à une espèce, *Discosoma* à ramener à *D. nummiforme*).
2. Quelle mesure de taille chaque entrée prend (longueur totale, carapace, coquille, polype, colonie).
3. Pour *Lysmata wurdemanni* : comment gérer l'hermaphrodisme dans le moteur.
4. La Crystal Red comme robe de texture plutôt que comme nouveau modèle.
5. Trois plantes suspendues du pack E : non préparées ici, la liste n'est pas dans le CSV ouvert.
