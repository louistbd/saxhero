# Sax Hero

Un jeu de rythme pour saxophonistes et trompettistes, dans le navigateur. On joue du sax alto ou de la trompette avec le
clavier de l'ordinateur et les vrais doigtés, avec un orchestre : swing, bossa, manouche, blues, ragtime, soul ou funk.
Plus de 160 morceaux : de grands standards de jazz comme All of Me, Georgia on My Mind, As Time Goes By ou Star Dust, nos compositions,
et des airs célèbres comme Jingle Bells ou Le Lac des cygnes. On peut aussi y déposer ses propres partitions, ou une chanson à soi
et jouer par-dessus.

![Un canard saxophoniste, une partition géante et des notes qui arrivent](docs/images/partie.jpg)

## Jouer sur son ordinateur

**[Télécharger le jeu](https://github.com/louistbd/saxhero/raw/main/Sax-Hero.zip)** (16 Mo, version du 1er janvier 2027)

1. Ouvre le fichier téléchargé, `Sax-Hero.zip`.
2. Double-clique sur `Sax Hero.html`. Le jeu s'ouvre dans ton navigateur : prends Chrome ou Edge.

Il n'y a rien à installer, et le jeu marche ensuite sans internet. Tes records restent dans le navigateur de cet ordinateur.
Un casque filaire ou les haut-parleurs valent mieux qu'un casque Bluetooth, qui retarde le son.

## Lancer la version en cours de travail

Le jeu à télécharger n'est pas refait à chaque changement. Pour avoir la toute dernière version, il faut [Git](https://git-scm.com) et
[Node.js](https://nodejs.org) 22 ou plus récent.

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

## Apprendre un morceau

Le bouton « Apprendre » de chaque morceau. D'abord les notes nouvelles, une par une, puis les phrases. Dans une phrase, le piano et la basse
jouent avec toi, et t'attendent : tu joues une note, ils avancent jusqu'à la suivante. Prends ton temps, ils prennent ton allure. À la fin du
passage, tout s'enchaîne au ralenti avec l'orchestre entier.

Pour jouer ainsi un passage ou le morceau entier, va dans « S'entraîner » et allume « L'orchestre t'attend ». À la fin, il te dit combien de fois
il t'a attendu. Zéro fois : c'est réussi, et tu peux reprendre le même passage en rythme.

## Un passage dans tous les tons

Comme les musiciens de jazz : dans « S'entraîner », choisis un passage et allume « Tous les tons ». Après chaque tour sans faute, le
passage monte d'un demi-ton, l'orchestre aussi. Au bout de douze tours, tu le sais partout.

## Travailler une note

Quand tu joues un morceau ou que tu t'entraînes, le jeu retient les notes que tu réussis. Dans le menu, « Tablature » les montre toutes avec
leurs doigtés. Sous chaque note déjà jouée, une petite barre : en vert ce que tu réussis, en rouge ce qui t'échappe encore. L'écran s'ouvre sur
la note qui t'échappe le plus. « Travailler cette note » t'emmène dans un vrai morceau, sur quelques mesures où elle revient souvent. Clique
encore : c'est un autre morceau.

## Jouer de son vrai instrument

Tu as un saxophone ou une trompette ? Au choix du morceau, clique sur « Avec ton sax » ou « Avec ta trompette », et autorise le micro. Tiens un sol,
puis réponds à huit clics : le jeu sait alors si tu joues du soprano, de l'alto, du ténor, du baryton ou de la trompette, et l'orchestre se met
dans ton ton. Mets un casque, avec un fil si tu peux : le micro ne doit entendre que toi.

Le son du micro reste dans ton ordinateur : il n'est ni envoyé ni gardé.

## La tournée

Dans le menu, juste sous « Jouer ». Huit villes à gagner, de La Nouvelle-Orléans à Paris, avec quatre morceaux chacune. Réussis-en trois
(rang C ou mieux), et le public demande un rappel. Réussis le rappel : la ville est à toi, et la suivante s'ouvre. Tous les morceaux
restent aussi dans « Jouer », sans rien à débloquer.

## Le concert

Dans le menu, sous « La tournée ». Une affiche, trois morceaux de jazz d'affilée : un pour ouvrir, un lent, un rapide. Joue-les avec un
rang C de moyenne, et le public demande un rappel : un grand classique, gardé secret jusque-là. Trois niveaux, et un autre programme
quand tu veux. Un concert entier au rang B de moyenne te donne un chapeau : le gramophone.

## L'écho

Dans « Jeu libre », le bouton jaune. L'orchestre joue une phrase, tu la rejoues de mémoire. Il y en a douze, de plus en plus longues.
Si tu en rates une, elle revient avec ses notes écrites. Sept orchestres au choix, au clavier ou avec ton vrai instrument.
Trop facile ? En pause ou au bilan, « à l'oreille » cache les notes : il ne reste qu'à écouter.

Huit phrases sur douze te donnent un chapeau : le casque de studio.

## Le riff

Dans « Jeu libre », choisis un orchestre, joue une petite phrase, puis appuie sur Entrée : l'orchestre la remet en rythme et la répète en
boucle. À toi de jouer par-dessus. Change de son et ajoute un autre riff : il y a de la place pour quatre. Retour arrière enlève le dernier.

## Le dialogue

Toujours dans « Jeu libre », avec un orchestre, allume « La trompette te répond ». Joue une phrase, puis laisse un silence : elle reprend ton
idée à sa façon, et ses notes s'allument en jaune. Dès que tu rejoues, elle te laisse la place. Si tu joues de la trompette, c'est un
saxophone qui te répond. « Réécouter » garde toute la conversation.

## En duo

Un interrupteur sous chaque morceau, ou la touche D. L'autre musicien joue la mélodie, et toi tu l'accompagnes avec la deuxième voix :
une trompette joue avec ton saxophone, un saxophone avec ta trompette. Tu peux jouer cette voix, l'apprendre, la travailler et l'imprimer,
et elle a ses propres records. Sur une chanson à toi, c'est la chanson qui garde la mélodie. Avec un ami qui joue du même instrument que toi, imprimez les deux voix et jouez ensemble.

Trois morceaux réussis en duo, au rang B ou mieux, te donnent un chapeau : la casquette à deux visières.

## Change d'orchestre

Georgia en bossa, les Saints en funk… Sur la carte du morceau, choisis un autre orchestre : swing, bossa, manouche, Nouvelle-Orléans, soul,
funk ou house. L'air et les accords restent les mêmes, l'ambiance et la vitesse changent. La touche O fait défiler les orchestres, et tu
entends tout de suite un extrait. C'est aussi un bon moyen de rendre un morceau plus facile : « I Got Rhythm » est bien plus calme en soul.

## Improviser

Le quatrième bouton de chaque morceau. L'orchestre joue, la page est blanche, et c'est toi qui inventes la mélodie. En gris, les notes
qui vont avec l'accord du moment, et comment les faire. Les autres sont permises : ici, rien n'est faux. Ce que tu joues s'écrit sur la page.
À la fin, réécoute-toi, garde le son, ou garde ton solo dans « Mes partitions » pour le rejouer comme un vrai morceau.
Ça marche aussi sur une chanson à toi, ajoutée avec « Ta musique ».

Un solo de seize notes te donne un chapeau : l'ampoule des bonnes idées. Avec cinq morceaux, elle brille.

## Imprimer la partition

Sur la carte de chaque morceau, « Imprimer la partition » met le morceau sur de vraies pages, pour le jouer sur ton saxophone ou ta trompette :
les notes, leurs noms, les accords et les doigtés. Coche ce que tu veux garder, puis imprime, ou choisis « Enregistrer au format PDF »
dans la fenêtre de ton navigateur. Ça marche aussi avec tes propres partitions et avec les solos que tu as gardés.

## Jouer sur sa propre musique

Dans le menu, « Ta musique » ouvre une chanson que tu as sur ton ordinateur, en `.mp3`, `.m4a`, `.ogg`, `.flac` ou `.wav`. Le jeu l'écoute
quelques secondes, trouve les temps, l'air et les accords, et écrit la partition. Tu choisis peu, moyen ou toutes les notes, tu écoutes, puis tu joues.

- Le rythme va deux fois trop vite ou trop lentement : change « Vitesse ».
- Le clic le plus fort ne tombe pas sur le premier temps : décale « Premier temps ».
- L'air n'est pas le bon : corrige les notes, ou joue-le toi-même sur la chanson, le jeu écrit ce que tu joues.

Pour prendre la place du chanteur, comme au karaoké, allume « Baisser la voix » sur la carte du morceau, ou appuie sur O. La voix passe loin
derrière, sans disparaître tout à fait. Il faut un disque en stéréo : en mono, le bouton n'apparaît pas.

Sur beaucoup de vieux disques de jazz, le sax est tout à gauche ou tout à droite. Le jeu le cherche là où il est, et change de côté quand un
autre soliste prend le relais.

Ça marche mieux quand la voix ou l'instrument est bien devant, avec un rythme net. Les accords sont trouvés à l'oreille : il y a des
erreurs, surtout en jazz. Une chanson ajoutée il y a longtemps n'a ni accords, ni « Baisser la voix » : dépose-la à nouveau. La chanson reste
dans ton navigateur : rien n'est envoyé.

## Jouer ses propres partitions

Dans le menu, « Mes partitions » ouvre un fichier MusicXML (`.musicxml`, `.mxl` ou `.xml`), le format qu'exportent
[MuseScore](https://musescore.org), les autres logiciels de partition et les applications qui lisent une page photographiée.
Le jeu transpose la mélodie pour l'alto, lit les accords et invente l'orchestre. Pour une page déjà écrite pour sax alto, choisir
« Écrite pour : sax alto » : les notes restent celles de la page. Le fichier reste dans le navigateur : rien n'est envoyé.

Un fichier MIDI (`.mid`) marche aussi. Il ne dit ni où est l'air ni quels sont les accords : le jeu les cherche. S'il se trompe d'air,
changer « Partie à jouer ».

## Se réécouter

À la fin d'un morceau, « Réécouter » rejoue ta partie avec l'orchestre. « Garder le son » en fait un fichier WAV dans tes téléchargements,
et « Garder la vidéo » un film à envoyer à un ami : la partition, les touches que tu enfonces, le son, et ton rang à la fin.
« Improviser » garde tes solos de la même façon, et le jeu libre en garde le son. Tout se calcule sur ton ordinateur.

La vidéo cite à la fin les auteurs des sons du jeu. Si tu publies un fichier son, cite-les aussi : leurs noms sont dans « Réglages », « Crédits ».

## Les touches

### Saxophone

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

Beaucoup de claviers, dont ceux des Mac, ne transmettent que six touches à la fois, alors que le ré médium en demande sept.
Le jeu le remarque et complète : tous les morceaux se jouent. En jeu libre, quand les six doigts sont posés, fais l'octave avec Maj à gauche.

### Trompette

Au choix du morceau, clique sur « Trompette », ou appuie sur V. La main droite tient les pistons, la main gauche souffle.

| Geste | Touches |
| --- | --- |
| pistons 1, 2 et 3 | J, K et L |
| souffler | Espace |
| sol, do, mi médium | Espace seul |
| la, mi grave | J K et Espace |
| fa, si♭, ré médium | J et Espace |
| si | K et Espace |
| ré grave | J L et Espace |

Chaque note demande un souffle : relâche Espace, puis appuie de nouveau. Pour débuter, garde les lèvres automatiques : le jeu
choisit la bonne hauteur. Sans elles, Espace, A, S, D, F et G soufflent du plus grave au plus aigu.

Tout se change dans les réglages. Échap met en pause. Pour débuter, garde le souffle ou les lèvres automatiques.

## Mettre en ligne sur Vercel

1. Sur [vercel.com](https://vercel.com), se connecter avec GitHub.
2. « Add New », « Project », puis importer `louistbd/saxhero`.
3. Vercel reconnaît Vite : commande `npm run build`, dossier `dist`. Ne rien changer, cliquer sur « Deploy ».

Ensuite, chaque commit poussé sur `main` met le site à jour tout seul. Il n'y a ni compte, ni serveur, ni secret.
Les protections du site sont déjà dans `vercel.json`.

## Travailler sur le jeu

```bash
npm run verifier
```

vérifie les types, lance les tests et construit le site.

```bash
npm run fichier
```

met le jeu entier dans un seul fichier, `dist-fichier/Sax Hero.html`, et prépare `dist-fichier/Sax-Hero.zip` avec les licences.
Pour changer le jeu à télécharger, copier ce zip à la racine et corriger la date plus haut. Pas à chaque commit : l'historique
garde toutes les versions, et chacune pèse 16 Mo.

Pour faire relire les doigtés par un saxophoniste ou un trompettiste : écran « Tablature », puis « Fiche à relire », et imprimer.

- [Conception](docs/conception.md)
- [Sécurité](SECURITY.md)
- [Règles du dépôt](AGENTS.md)
- [Sources des doigtés et des mélodies](docs/sources.md)
