# Fiches sourcées — lot E1 : 12 poissons d'eau douce (brouillon pour validation)

Préparé le 15 décembre 2026 d'après `FICHES_A_PREPARER.csv` de Codex (campagne3-arbitrages). **Aucun modèle n'est lancé.** Chaque fiche attend ta validation ; une validation par sous-lot suffit.

**Méthode et limites (à lire).** Recherche web par espèce (FishBase, Seriously Fish, Wikipédia, Fishkeeper, GBIF). Les pages FishBase n'ont pas toutes été ouvertes en entier : plusieurs valeurs viennent des extraits renvoyés par la recherche. Quand deux sources divergent, les deux sont notées et rien n'est tranché. Les images de référence n'ont pas été identifiées une à une (auteur, licence non vérifiés). Les mentions « conception » sont des paramètres de jeu sans source. Aucun coefficient scientifique n'est inventé.

Convention de mesure : SL = longueur standard (museau → base de la caudale), TL = longueur totale. Le jeu mesure `len` en longueur du corps ; à trancher par espèce (voir « Décision »).

Rappel du contrat : les modèles de poissons de 15 cm et plus prennent des textures 2048² (contrat §4) ; le registre dit 10 cm, à aligner sur 15 cm sauf décision contraire. Parmi ce lot, seuls *Chromobotia macracanthus* (30 cm) et *Heros severus* (20 cm) dépassent 15 cm.

---

## 1. `cat_hyphessobrycon_herbertaxelrodi` — Tétra néon noir
- **Nom accepté :** *Hyphessobrycon herbertaxelrodi* Géry, 1961 (GBIF l'accepte). Nom commun : tétra néon noir.
- **Taille adulte :** ≈ 4 cm TL (TFH, Fishkeeper) ; EOL : 3,2 cm. FishBase : valeur exacte non relevée dans l'extrait → **à confirmer sur la page FishBase 10654**.
- **Dimorphisme :** non documenté pour l'espèce. Seriously Fish (légende de photo, genre) : mâle adulte aux rayons dorsaux légèrement allongés. Femelles plus rondes en période de ponte (usage courant, non sourcé ici).
- **Proportions :** corps fusiforme comprimé ; bande noire sous une bande fluorescente claire. Valeurs de proportion : à mesurer sur les photos de référence.
- **Biologie utile au jeu :** banc ≥ 6, eaux douces et acides d'Amérique du Sud. Plages de température et de pH : **à sourcer**.
- **Sources :** [FishBase](https://www.fishbase.se/summary/SpeciesSummary.php?id=10654) · [Seriously Fish](https://www.seriouslyfish.com/species/hyphessobrycon-herbertaxelrodi) · [TFH](https://www.tfhmagazine.com/articles/freshwater/hyphessobrycon-herbertaxelrodi) · [GBIF](https://gbif.org/uk/species/2354640)
- **Décision :** retenir 4 cm (TL) comme adulte ? Oui / non.

## 2. `cat_nannostomus_beckfordi` — Poisson-crayon doré
- **Nom accepté :** *Nannostomus beckfordi* Günther, 1872.
- **Taille adulte :** 6,5 cm SL (FishBase, mâle/non sexé ; Seriously Fish 65 mm SL).
- **Dimorphisme :** pas de description propre à l'espèce. Au niveau du genre : mâles plus colorés (surtout les nageoires) ; la nageoire anale est l'indicateur le plus fiable. FishBase ne signale pas de différence de taille.
- **Proportions, biologie :** à sourcer (corps très allongé, bandes longitudinales ; rig à prévoir comme un poisson fin).
- **Sources :** [FishBase](https://www.fishbase.org/summary/Nannostomus-beckfordi) · [Seriously Fish](https://seriouslyfish.com/species/nannostomus-beckfordi) · [Wikipédia](https://en.wikipedia.org/wiki/Nannostomus_beckfordi)
- **Décision :** retenir 6,5 cm SL ; dimorphisme : coloration des nageoires seulement ?

## 3. `cat_boraras_brigittae` — Rasbora moustique
- **Nom accepté :** *Boraras brigittae* (Vogt, 1978). Attention : le lien FishBase du CSV renvoie en réalité vers *B. naevus*.
- **Taille adulte : sources contradictoires.** Seriously Fish : 20 mm SL. Fishkeeper : 3,5 cm. La valeur FishBase de 1,3 cm SL relevée est celle de *B. naevus*, **pas applicable**. Rien n'est tranché.
- **Dimorphisme :** Fishkeeper (une seule source) : mâles un peu plus colorés, femelles plus grandes et au ventre plus rond. Seriously Fish : des mâles rayés existent, ce qui a fait supposer un lien avec *B. merah*.
- **Sources :** [Seriously Fish](https://seriouslyfish.com/species/boraras-brigittae) · [Fishkeeper](https://www.fishkeeper.co.uk/fish/freshwater/cyprinids/chilli-rasbora)
- **Décision :** retenir 2 cm SL (Seriously Fish) en attendant une source primaire ? À sourcer avec la description originale avant de valider.

## 4. `cat_celestichthys_margaritatus` — Danio perlé galaxie
- **Nom accepté :** *Danio margaritatus* (Roberts, 2007) d'après GBIF et FishBase. Le registre garde l'identifiant historique `celestichthys`.
- **Taille adulte :** FishBase 2,1 cm SL (mâle et femelle) ; Wikipédia et Earth.com : 2 à 2,5 cm SL, parfois 3 cm.
- **Dimorphisme :** mâle : petit coussinet noir sur la mâchoire inférieure, nageoires rouges, ventre rouge en parade. Femelle : tache noire à la base de l'anale, couleurs plus ternes.
- **Sources :** [FishBase](https://www.fishbase.org/summary/63298) · [Seriously Fish](https://seriouslyfish.com/species/celestichthys-margaritatus) · [Wikipédia](https://en.wikipedia.org/wiki/Danio_margaritatus)
- **Décision :** retenir 2,2 cm SL ? Dimorphisme visible : couleurs des nageoires et du ventre.

## 5. `cat_crossocheilus_oblongus` — Mangeur d'algues siamois
- **Nom accepté :** *Crossocheilus oblongus* Kuhl & van Hasselt, 1823 — **mais FishBase signale que ce nom est mal appliqué à plusieurs espèces** : les mesures peuvent mélanger des espèces (le poisson de commerce est souvent *C. oblongus* au sens large). À décider : « nom de commerce » ou « espèce stricte ».
- **Taille adulte :** 16 cm SL (FishBase, mâle/non sexé) ; Fishkeeper : 16 cm.
- **Dimorphisme :** non relevé. À sourcer.
- **Sources :** [FishBase](https://fishbase.se/summary/12063) · [Fishkeeper](https://www.fishkeeper.co.uk/fish/freshwater/cyprinids/siamese-flying-fox-siamese-algae-eater-) · [GBIF](https://gbif.org/species/2361970)
- **Décision :** 16 cm SL ; texture 2048² (> 15 cm).

## 6. `cat_chromobotia_macracanthus` — Loche clown
- **Nom accepté :** *Chromobotia macracanthus* (Bleeker, 1852).
- **Taille adulte : sources divergentes.** FishBase 30,5 cm TL ; Seriously Fish jusqu'à 40 cm SL ; Wikipédia 40 à 50 cm en nature. Poids FishBase 469 g.
- **Dimorphisme :** non établi. Fishkeeper : mâles probablement plus minces à caudale plus fourchue ; Loaches.com : les femelles seraient plus corpulentes. **Les deux sources se contredisent sur la forme du corps** : ne pas représenter de dimorphisme visible sans source supplémentaire.
- **Sources :** [FishBase](https://fishbase.se/summary/10897) · [Seriously Fish](https://seriouslyfish.com/species/chromobotia-macracanthus) · [Loaches.com](https://www.loaches.com/species-index/clown-loach-chromobotia-macracanthus) · [Wikipédia](https://en.wikipedia.org/wiki/Clown_loach)
- **Décision :** valeur de référence du jeu : 30 cm (FishBase) ou 40 cm ? Un bac de démonstration de 160 cm convient aux deux. Texture 2048².

## 7. `cat_trichopodus_leerii` — Gourami perlé
- **Nom accepté :** *Trichopodus leerii* (Bleeker, 1852).
- **Taille adulte :** 12,0 cm TL (FishBase, mâle/non sexé) ; Seriously Fish 120 mm SL ; Fishi-pedia 13 cm.
- **Dimorphisme (cohérent entre sources) :** mâle plus grand, plus coloré ; dorsale plus pointue, rayons de l'anale plus longs ; gorge et poitrine orange à rouge à maturité. Jeunes difficiles à sexer.
- **Sources :** [FishBase](https://www.fishbase.se/summary/4674) · [Seriously Fish](https://www.seriouslyfish.com/species/trichopodus-leerii) · [Fishkeeper](https://www.fishkeeper.co.uk/fish/freshwater/anabantids/pearl-gourami-lace-gourami)
- **Décision :** 12 cm TL ; deux modèles par sexe (mâle : dorsale pointue + gorge orange).

## 8. `cat_melanotaenia_boesemani` — Poisson-arc-en-ciel de Boeseman
- **Nom accepté :** *Melanotaenia boesemani* Allen & Cross, 1980.
- **Taille adulte : sources divergentes.** Georgia Aquarium : mâle 9 cm, femelle 7 cm. ANGFA : jusqu'à 12 cm, souvent < 10 cm. Animal Diversity Web : 11,5 cm. Un modèle DEB utilise 9,3 cm SL en citant FishBase (valeur FishBase directe non relevée).
- **Dimorphisme :** mâles plus grands avec la fameuse bichromie bleu-gris / orange ; femelles plus petites et plus ternes (taille mâle > femelle selon Georgia Aquarium, à recouper).
- **Sources :** [ANGFA](https://rainbowfish.angfa.org.au/rainbowfish_species/northern_bh/melanotaenia_boesemani.html) · [Georgia Aquarium](https://georgiaaquarium.org/?p=1580) · [Seriously Fish](https://www.seriouslyfish.com/species/melanotaenia-boesemani) · [FishBase](https://fishbase.se/summary/10489)
- **Décision :** retenir mâle 9 cm / femelle 7 cm (une seule source) ou intervalle 9–12 cm ? À recouper avec la page FishBase.

## 9. `cat_xenotoca_eiseni` — Goodéide à queue rouge
- **Nom accepté :** *Xenotoca eiseni* (Rutter, 1896). Statut nomenclatural et limites de population : à confirmer (référence spécialisée : Goodeid Working Group).
- **Taille adulte :** FishBase : 6,0 cm TL mâle/non sexé, 7,0 cm TL femelle. Seriously Fish : 60 mm SL. Goodeid Working Group : jusqu'à 75 mm SL (Miller et al., 2005).
- **Dimorphisme (net) :** mâle : queue et base de queue rouge-orange, bosse derrière la tête qui grossit avec l'âge, encoche dans l'anale (organe copulateur), dorsale plus grande. Femelle un peu plus grande.
- **Biologie (livebearer) :** ovovivipare à placentation (trophotaéniae) : à rapprocher du moteur `livebearer`. Durée de gestation : **à sourcer**.
- **Sources :** [FishBase](https://www.fishbase.org/summary/11953) · [Goodeid Working Group](https://goodeidworkinggroup.com/node/63) · [Wikipédia](https://en.wikipedia.org/wiki/Redtail_splitfin)
- **Décision :** mâle 6 cm / femelle 7 cm TL (FishBase) ?

## 10. `cat_carinotetraodon_travancoricus` — Tétrodon nain de Malabar
- **Nom accepté :** *Carinotetraodon travancoricus* (Hora & Nair, 1941).
- **Taille adulte :** 3,5 cm TL (FishBase, mâle/non sexé ; article de Cambridge : 35 mm) ; typiquement moins de 2,5 cm.
- **Dimorphisme :** mâle : carène médio-ventrale marquée avec bande noire à périphérie jaune-orangé, jaune plus soutenu, « ride » iridescente sous l'œil ; femelle : ventre gonflé à la ponte.
- **Sources :** [FishBase](https://www.fishbase.org/summary/25293) · [Seriously Fish](https://www.seriouslyfish.com/species/carinotetraodon-travancoricus) · [Cambridge (développement embryonnaire)](https://cambridge.org/core/services/aop-cambridge-core/content/view/6766B6CD122577723189D82C2310EFFF/S0967199424000273a.pdf/embryonic-development-of-the-worlds-smallest-puffer-fish-carinotetraodon-travancoricus-a-threatened-freshwater-fish-of-the-western-ghats-biodiversity-hotspot.pdf)
- **Remarque jeu :** poisson agressif et mangeur d'invertébrés (à confirmer dans la fiche de comportement).
- **Décision :** 3,5 cm TL ; mâle avec carène colorée.

## 11. `cat_heros_severus` — Cichlidé sévère (severum)
- **Nom accepté :** *Heros severus* Heckel, 1840 (Fricke et al., 2025). Certains sites emploient *Heros efasciatus* pour le même poisson, ce qui explique des écarts de taille.
- **Taille adulte :** 20,0 cm SL (FishBase, mâle/non sexé) ; taille courante 13,5 cm TL.
- **Dimorphisme :** sources secondaires seulement : mâle plus grand. Pas de description FishBase. **À sourcer** (filaments de nageoires, points sur les opercules souvent cités sans source ici).
- **Sources :** [FishBase](https://fishbase.se/summary/3617) · [Seriously Fish](https://seriouslyfish.com/species/heros-efasciatus) · [USFWS](https://www.fws.gov/sites/default/files/documents/2026-02/ecological-risk-screening-summary-banded-cichlid-feb-2026.pdf)
- **Décision :** 20 cm SL ; texture 2048² (> 15 cm).

## 12. `cat_aulonocara_baenschi` — Aulonocara de Benga
- **Nom accepté :** *Aulonocara baenschi* Meyer & Riehl, 1985.
- **Taille adulte :** FishBase 13,0 cm TL (mâle/non sexé). Seriously Fish : mâle 12 cm SL, femelle 9 cm SL. Animal-World : mâles jusqu'à 15 cm.
- **Dimorphisme (net) :** mâle bleu et jaune bien plus grand et coloré ; femelle plus petite et terne, grise-argentée.
- **Sources :** [FishBase](https://fishbase.net.br/summary/2179) · [Seriously Fish](https://seriouslyfish.com/species/aulonocara-baenschi) · [Wikipédia](https://en.wikipedia.org/wiki/Nkhomo-benga_peacock)
- **Décision :** mâle 12 cm SL / femelle 9 cm SL (Seriously Fish) ; un modèle par sexe.

---

## À te faire valider pour le lot E1
1. Les 12 espèces et leurs noms acceptés (ou « renommer »).
2. La convention de taille par espèce (SL ou TL, valeur retenue).
3. Les 3 espèces à sourcer davantage avant modélisation : *Boraras brigittae* (taille), *Crossocheilus oblongus* (identité du poisson de commerce), *Melanotaenia boesemani* (taille).
4. Les paramètres de conception à fixer ensuite (températures, pH, comportements) : aucun n'est rédigé ici faute de source ouverte.
