# Crédits

## Sons de saxophone et de piano (sons modifiés)

- **Saxophone** : paquet npm [`tonejs-instrument-saxophone-mp3`](https://www.npmjs.com/package/tonejs-instrument-saxophone-mp3) 1.1.2.
  Enregistrements d'origine : [Karoryfer Samples](https://www.karoryfer.com/karoryfer-samples).
- **Piano** : paquet npm [`tonejs-instrument-piano-mp3`](https://www.npmjs.com/package/tonejs-instrument-piano-mp3) 1.1.2.
  Enregistrements d'origine : VSCO 2 Community Edition, [Versilian Studios](http://vis.versilstudios.net/vsco-community.html).
- Sélection et préparation des deux : projet [tonejs-instruments](https://github.com/nbrosowsky/tonejs-instruments)
  de Nicholaus P. Brosowsky ; paquets npm par [Makefully Studios](https://github.com/Makefully-Studios/tonejs-instruments).
- Licence des sons : [Creative Commons Attribution 3.0 (CC BY 3.0)](https://creativecommons.org/licenses/by/3.0/).
  L'origine de chaque instrument vient du fichier `sample-source-info.txt` du projet.

**Les sons ont été modifiés** pour Sax Hero par `tools/fabriquer-sons.mjs` :

- début coupé pour que l'attaque soit rapide, court fondu d'entrée ;
- hauteur mesurée et corrigée ;
- volumes égalisés, niveau de la tenue aplani ;
- sax : boucle ajoutée pour tenir la note, avec un fondu enchaîné ;
- sax : le la3 réel manquait, il est fabriqué à partir du si♭3 ;
- piano : une note tous les quatre demi-tons, raccourcie avec un fondu de fin ;
- passage en mono et réencodage en mp3 à 64 kbit/s.

## Sons proposés à l'écoute (`tools/ecoute/sons`, sons modifiés)

Ces sons servent à la page d'écoute (`npm run ecoute`), pas au jeu. Seul celui qui sera choisi restera.

- **B** : le même saxophone que le jeu, en version non compressée
  ([`tonejs-instrument-saxophone-wav`](https://www.npmjs.com/package/tonejs-instrument-saxophone-wav) 1.1.0).
  Enregistrements Karoryfer Samples, projet tonejs-instruments, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).
- **C** : saxophone alto du Music Technology Group (MTG), université Pompeu Fabra, publié sur Freesound (paquets
  [20251](https://freesound.org/people/MTG/packs/20251/), [20239](https://freesound.org/people/MTG/packs/20239/),
  [20247](https://freesound.org/people/MTG/packs/20247/), [20253](https://freesound.org/people/MTG/packs/20253/)),
  préparé par kinwie : [MTG Solo Saxophones](https://github.com/sfzinstruments/MTG.SoloSax),
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- **D** : saxophone ténor de la [Versilian Community Sample Library](https://github.com/sgossner/VCSL),
  Versilian Studios, CC0 1.0.
- **E** : saxophone ténor de MuseScore_General (paquet Debian `musescore-general-soundfont-lossless` 0.2.1),
  issu de Fluid (R3). Licence MIT, texte joint : [tools/ecoute/LICENCE-E.txt](tools/ecoute/LICENCE-E.txt).

Modifications (`tools/fabriquer-candidats.mjs`) : début coupé, hauteur corrigée, niveau en partie égalisé, timbre
rapproché de celui des notes voisines, boucle ajoutée, passage en mono et en mp3 à 128 kbit/s.

Basse, banjo, batterie, clics et réverbération sont calculés par le jeu (`src/audio/synth.ts`).

## Partition

- *The Entertainer* : gravure du [Mutopia Project](https://www.mutopiaproject.org/) n° 2016/11/25-263,
  par Chris Sawer et Simon Albrecht, licence CC0, d'après l'édition de 1902.

## Dessin du saxophone

- Sax du jeu et photos des morceaux : modèle 3D original fait pour Sax Hero (`tools/sax-3d.py`, `tools/sax-photos.py`), calculé avec [Blender](https://www.blender.org/).
  Aucune image ni aucun modèle existant n'est repris. Photos regardées pour les proportions : [docs/sources.md](docs/sources.md).

## Polices

- **Alegreya Sans**, Juan Pablo del Peral, Huerta Tipográfica. Licence SIL OFL 1.1.
- **Sansita Swashed**, Pablo Cosgaya, Omnibus-Type. Licence SIL OFL 1.1.
- **Signes musicaux** : « Sax Hero Musique », version modifiée de la police Bravura 1.392,
  © Steinberg Media Technologies GmbH, licence SIL OFL 1.1. Modifications : réduite aux 31 signes
  utiles et renommée, car « Bravura » est un nom réservé. Fabriquée par `tools/police-musique.py`.
  Licence complète : [public/polices/LICENCE-musique.txt](public/polices/LICENCE-musique.txt).
