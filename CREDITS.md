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

Basse, banjo, batterie, clics et réverbération sont calculés par le jeu (`src/audio/synth.ts`).

## Partition

- *The Entertainer* : gravure du [Mutopia Project](https://www.mutopiaproject.org/) n° 2016/11/25-263,
  par Chris Sawer et Simon Albrecht, licence CC0, d'après l'édition de 1902.
