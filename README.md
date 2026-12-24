# Sax Hero

Un jeu de rythme pour saxophonistes, dans le navigateur. On joue du sax alto avec le clavier de
l'ordinateur et les vrais doigtés, avec un orchestre : swing, bossa, manouche, blues, ragtime, soul ou funk.
Une cinquantaine de morceaux : de grands standards de jazz comme Georgia on My Mind, I Got Rhythm ou Star Dust, nos compositions,
et des airs célèbres comme Jingle Bells ou Le Lac des cygnes. On peut aussi y déposer ses propres partitions.

![Un canard saxophoniste, une partition géante et des notes qui arrivent](docs/images/partie.jpg)

## Jouer sur son ordinateur

Le plus simple : ouvrir d'un double-clic le fichier `Sax Hero.html`, dans Chrome ou Edge. Le jeu entier est dedans,
il marche sans internet et sans rien installer. Pour le fabriquer : `npm run fichier`, puis dossier `dist-fichier`.

Pour jouer à la version en cours de travail, il faut [Git](https://git-scm.com) et [Node.js](https://nodejs.org) 22 ou plus récent.

```bash
git clone https://github.com/louistbd/saxhero.git
```

```bash
cd saxhero
```

```bash
npm install
```

```bash
npm run dev
```

Puis ouvrir l'adresse affichée, en général http://localhost:5173, dans Chrome, Edge ou Firefox.
Un casque filaire ou les haut-parleurs valent mieux qu'un casque Bluetooth, qui retarde le son.

## Jouer ses propres partitions

À l'accueil, « Mes partitions » ouvre un fichier MusicXML (`.musicxml`, `.mxl` ou `.xml`), le format qu'exportent
[MuseScore](https://musescore.org), les autres logiciels de partition et les applications qui lisent une page photographiée.
Le jeu transpose la mélodie pour l'alto, lit les accords et invente l'orchestre. Pour une page déjà écrite pour sax alto, choisir
« Écrite pour : sax alto » : les notes restent celles de la page. Le fichier reste dans le navigateur : rien n'est envoyé.

## Les touches

| Note | Touches |
| --- | --- |
| do | D |
| do♯ | rien |
| si | S |
| si♭ | X |
| la | S D |
| sol | S D F |
| fa, mi, ré | S D F, puis J, K, L un par un |
| la même note, une octave plus haut | Espace en plus |

Les autres clés sont écrites sur le clavier dessiné du jeu libre. Les lettres suivent un clavier QWERTY ou AZERTY,
au choix dans les réglages. Sans le souffle automatique, chaque note se lance avec N.

Tout se change dans les réglages. Échap met en pause. Pour débuter, garde le souffle automatique.

## Mettre en ligne sur Vercel

1. Sur [vercel.com](https://vercel.com), se connecter avec GitHub.
2. « Add New », « Project », puis importer `louistbd/saxhero`.
3. Vercel reconnaît Vite : commande `npm run build`, dossier `dist`. Ne rien changer, cliquer sur « Deploy ».

Ensuite, chaque commit poussé sur `main` met le site à jour tout seul. Il n'y a ni compte, ni serveur, ni secret.

## Travailler sur le jeu

```bash
npm run verifier
```

vérifie les types, lance les tests et construit le site.

Pour faire relire les doigtés par un saxophoniste : écran « Tablature », puis « Fiche à relire », et imprimer.

- [Conception](docs/conception.md)
- [Règles du dépôt](AGENTS.md)
- [Sources des doigtés et des mélodies](docs/sources.md)
