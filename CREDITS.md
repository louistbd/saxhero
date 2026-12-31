# Crédits

## Saxophones (sons modifiés)

- **Ténor feutré** et **Soprano rêveur** : saxophone ténor (prises douces, sans vibrato) et saxello (prises douces, avec
  le vibrato du musicien) de la [Versilian Community Sample Library](https://github.com/sgossner/VCSL), Versilian Studios,
  licence [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).
- **Alto chantant** : « Sax Alto single notes », enregistré par le
  [Music Technology Group](https://freesound.org/people/MTG/packs/20239/) de l'université Pompeu Fabra, Barcelone, pour le
  projet good-sounds.org ; sons en [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) sur Freesound. Découpé par
  kinwie dans [MTG Solo Saxophones](https://github.com/sfzinstruments/mtg.solosax),
  licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- **Canard** : calculé par le projet, aucun enregistrement. Le couac des fausses notes et les sons de l'interface aussi.
- **Modifiés** par `tools/fabriquer-sax.mjs` : début coupé, hauteur vérifiée, niveau et timbre rapprochés d'une note à
  l'autre, aigus adoucis, boucle ajoutée, mono, mp3 à 128 kbit/s. L'air de l'attaque, les liaisons, la salle et le
  vibrato (sauf celui du soprano) sont ajoutés par le jeu.

## Trompettes (sons modifiés)

- **Trompette chantante**, **de velours**, **de fanfare** et **bouchée** : trompette jouée fort, doucement, et avec une sourdine
  Harmon, de [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE), Versilian Studios,
  licence [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).
- **Modifiées** par `tools/fabriquer-trompette.mjs` : début coupé, hauteur vérifiée, niveau et timbre rapprochés d'une note à
  l'autre, aigus adoucis, boucle ajoutée, mono, mp3 à 128 kbit/s. La trompette chantante est jouée fort, puis ramenée vers le
  timbre de la même note jouée doucement. Le vibrato, les liaisons et la salle sont ajoutés par le jeu.

## Piano (sons modifiés)

- Paquet npm [`tonejs-instrument-piano-mp3`](https://www.npmjs.com/package/tonejs-instrument-piano-mp3) 1.1.2.
  Enregistrements d'origine : VSCO 2 Community Edition, [Versilian Studios](http://vis.versilstudios.net/vsco-community.html).
- Sélection et préparation : projet [tonejs-instruments](https://github.com/nbrosowsky/tonejs-instruments)
  de Nicholaus P. Brosowsky ; paquet npm par [Makefully Studios](https://github.com/Makefully-Studios/tonejs-instruments).
- Licence : [Creative Commons Attribution 3.0 (CC BY 3.0)](https://creativecommons.org/licenses/by/3.0/).
- **Modifié** par `tools/fabriquer-sons.mjs` : début coupé, hauteur corrigée, volumes égalisés, une note tous les quatre
  demi-tons raccourcie avec un fondu de fin, mono, mp3 à 64 kbit/s.

## Orchestre (sons modifiés)

- **Contrebasse** : [Meatbass](https://github.com/sfzinstruments/karoryfer.meatbass), Karoryfer Samples, CC0 1.0.
- **Batterie et percussions** : [Virtuosity Drums](https://github.com/sfzinstruments/virtuosity_drums), Versilian Studios
  et Virtuosity Musical Instruments, jouée par Austin McMahon, CC0 1.0.
- **Piano électrique** : [jRhodes3d](https://github.com/sfzinstruments/jlearman.jRhodes3d), Rhodes Mark I de 1977
  enregistré par Jeffrey Learman, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) pour les sons. **Sons modifiés.**
- **Basse électrique, guitare, banjo, cordes** : MuseScore_General (paquet Debian `musescore-general-soundfont-lossless`
  0.2.1), issu de Fluid (R3), licence MIT, texte joint : [public/sons/LICENCE-orchestre.txt](public/sons/LICENCE-orchestre.txt).

Modifications (`tools/fabriquer-orchestre.mjs`) : début coupé, fin en fondu, hauteur corrigée, aigus adoucis, volumes
égalisés, mono, mp3 à 96 kbit/s. Clics, salles et air de l'attaque du sax sont calculés par le jeu.

## Partition

- *The Entertainer* : gravure du [Mutopia Project](https://www.mutopiaproject.org/) n° 2016/11/25-263,
  par Chris Sawer et Simon Albrecht, licence CC0, d'après l'édition de 1902.

## Dessins

- Canard, chapeaux, décors, véhicules, sax et trompette du jeu : modèles 3D originaux faits pour Sax Hero (dossier `tools`), calculés avec [Blender](https://www.blender.org/).
  Aucune image ni aucun modèle existant n'est repris. Photos regardées pour les proportions : [docs/sources.md](docs/sources.md).

## Polices

- **Archivo**, © 2020 The Archivo Project Authors ([Omnibus-Type](https://github.com/Omnibus-Type/Archivo)), licence SIL OFL 1.1.
  Modifications : « Sax Hero Large », « Sax Hero Titre » et « Sax Hero Serre » sont la même police, figée en très gras à trois largeurs
  et renommée. Fabriquées par `tools/police-titres.py`. Licence complète : [public/polices/LICENCE-titres.txt](public/polices/LICENCE-titres.txt).
- **Signes musicaux** : « Sax Hero Musique » et « Sax Hero Signes », versions modifiées de la police Bravura 1.392,
  © Steinberg Media Technologies GmbH, licence SIL OFL 1.1. Modifications : réduites aux signes
  utiles et renommées, car « Bravura » est un nom réservé. Fabriquées par `tools/police-musique.py`.
  Licence complète : [public/polices/LICENCE-musique.txt](public/polices/LICENCE-musique.txt).
