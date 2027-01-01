# Sources

## Doigtés

- Tablature de référence : `@pepperhorn/fingering-components` 0.2.2 (npm, licence MIT),
  `fingerings/saxophone.json` : du si♭ grave au fa♯ aigu, doigtés principaux et alternatifs, dont
  l'auteur dit l'avoir contrôlée sur une tablature publiée. Recopiée dans `src/core/fingerings.test.ts`.
- Deuxième table, indépendante : [`sax-fingering-chart`](https://crates.io/crates/sax-fingering-chart) 0.2.5
  (paquet Rust d'Eolu), fichier `cfg.ron`, lu en entier : du si♭ grave au fa aigu. Recopiée dans le même test.
  Elle confirme les 32 notes qu'elle couvre et leur doigté principal, sauf le si♭ grave (ci-dessous).
  Elle ajoute si♭ avec G1 + D1, la avec la clé de sol♯, si avec la clé de côté si♭, do♯ aigu avec D1 + D2,
  et do♯ médium avec octave + G3.

**Désaccords entre les deux tables.** Le jeu garde la première.

- Si♭ grave : la deuxième table met la clé de mi♭ au lieu de la clé de do. Aucune autre source ne le dit.
- Clé de si grave sans clé de do : si grave pour la première table, simple variante du ré pour la deuxième.
  Cela dépend de la mécanique de l'instrument. Question posée au saxophoniste.
- Fa♯ médium de trille : la deuxième table l'écrit sans l'octave, alors que ses autres notes médiums l'ont.

**Usages décrits par des saxophonistes.** Les sites sont bloqués par le réseau de la session : seuls des
extraits donnés par un moteur de recherche ont été lus, pas les pages entières.

| Doigté | Note | Source |
| --- | --- | --- |
| octave + G3, avec ou sans D2 | do♯ médium | [dansr.com](https://www.dansr.com/resources/alternate-fingerings-utilizing-situational-rules-to-simplify-difficult-passages) ; impossible sur les Selmer à évent de do♯ |
| do♯ grave + octave | do♯ médium | [saxontheweb.net](https://www.saxontheweb.net/threads/middle-c-sharp-alternate-fingerings.166405/) |
| ré + paume ré, à la place de l'octave ou en plus | ré médium | [saxontheweb.net](https://www.saxontheweb.net/threads/the-stuffy-middle-d.384779/), [bestsaxophonewebsiteever.com](https://bestsaxophonewebsiteever.com/ask-a-saxophone-repairman-why-your-middle-d-plays-too-soft-and-what-to-do-about-it/) |
| G2 + paume ré | ré médium | [dawkes.co.uk](https://www.dawkes.co.uk/sound-room/saxophone-fingerings-a-complete-guide-to-alternatives/) |
| G2 + paume mi♭ | ré médium | [saxontheweb.net](https://www.saxontheweb.net/threads/when-to-use-the-short-fingering-of-middle-d-c2.246039/) |
| octave + paume mi♭ seule | ré aigu | [thefingeringchart.com](https://thefingeringchart.com/tenor-saxophone/notes/high-d/) (ténor) |
| clé de mi aigu seule, avec ou sans octave | trille do♯-ré♯ | [wfg.woodwind.org](https://www.wfg.woodwind.org/sax/sax_fing.html) |
| mi aigu sans paume mi♭ | mi aigu, justesse discutée | [saxontheweb.net](https://www.saxontheweb.net/threads/using-alternative-grips-keys-to-get-a-clean-high-e-f.178834/) |

**Clés de paume incomplètes.** Règle tirée de ces exemples : une clé de l'aigu dont les deux voisines du
dessous restent fermées sonne un demi-ton plus bas ; une seule clé oubliée ne change pas la note. Pour le fa
et le fa♯ aigus, c'est **déduit**, sans source. Un message de forum dit même que la clé de mi seule peut
donner un mi un peu haut. À confirmer par un saxophoniste.

**Ce que le modèle simplifie.** Le jeu prend le premier trou ouvert. Un vrai sax peut baisser,
étouffer ou faire canarder certaines combinaisons fautives.

### Trompette

- Première table : `@pepperhorn/fingering-components` 0.2.2 (npm, licence MIT), `fingerings/trumpet.json`, notes écrites, du fa♯
  grave au do aigu, un doigté par note.
- Deuxième table, indépendante : [`trumpet-figering-diagram`](https://www.npmjs.com/package/trumpet-figering-diagram) 1.0.2
  (npm, licence ISC, de Takayoshi Aoyagi), fichier `js/trumpet.js`, avec des doigtés de rechange.
- **Les deux donnent le même doigté habituel** pour chacune des 31 notes. Elles sont recopiées dans `src/core/trumpet.test.ts`, à
  part du code, qui calcule les siens à partir de la longueur du tuyau.
- La deuxième donne aussi « 3 seul » à la place de 1 et 2, pour la et mi. Le jeu l'étend au do♯ médium : c'est **calculé**, sans source.
- Le si♭ aigu à vide existe sur l'instrument, trop bas pour servir : le jeu ne le propose pas.
- Aucun trompettiste n'a encore relu ces doigtés : « Fiche à relire », dans la Tablature, s'imprime pour ça.

## Mélodies

### The Entertainer : contrôlé note à note

Source : `docs/partitions/entertainer.ly`, gravure du Mutopia Project (n° 2016/11/25-263, licence CC0)
d'après la reproduction de l'édition de 1902. `src/songs/entertainer.test.ts` relit cette gravure
(`tools/lilypond.ts`) et compare **chaque note** : place, durée et hauteur, main gauche comprise.

Ce qui change par rapport à la partition :

- une quarte plus bas (do → sol écrit), et seulement la note du haut de la main droite ;
- la mesure 3 et le motif du début (ré ré♯ mi do…) **montés d'une octave** : une quarte plus bas, le motif
  descend au la grave, que l'alto n'a pas, et l'introduction encore plus bas ;
- une seule note réécrite, mi♯ en fa, même son ;
- pas de reprises : introduction, première partie, deuxième partie, retour de la première.

### When the Saints Go Marching In : **pas encore contrôlé sur une partition complète**

Les partitions publiées sont sur des sites bloqués par le réseau de la session (Wikipédia, Hymnary,
abcnotation.com, Timeless Truths), et aucun paquet npm ou PyPI examiné ne contient l'air. Ce qui est recoupé,
seulement par des extraits de pages :

- **Hauteurs** : la leçon de [Hoffman Academy](https://www.hoffmanacademy.com/lessons/piano/video/when-the-saints-go-marching-in-right-hand)
  donne, en do, « do mi fa sol » trois fois, puis « mi mi ré do do mi sol sol sol fa ». C'est notre premier
  couplet. Le début « fa la si♭ do » est aussi donné en fa par [piano.org](https://piano.org/songs/hymns/when-the-saints-go-marching-in/).
- **Durées** : la même leçon dit que l'air commence par un soupir au premier temps et contient des blanches
  pointées. Un autre cours n'y trouve que des rondes, blanches pointées, blanches et noires, comme ici.
- **Pas recoupé** : les hauteurs de la dernière phrase (la si♭ do la fa sol fa) et la place exacte des durées,
  mesure par mesure, viennent de mémoire.

**À faire** : comparer les mesures 5 à 20 à une partition publiée, par exemple la version en do du recueil de
John Chambers sur [abcnotation.com](https://abcnotation.com/tunePage?a=trillian.mit.edu%2F%7Ejc%2Fmusic%2Fabc%2Fcontrib%2FTunes%2FWhenTheSaintsGoMarchingIn%2F0000).
Le second couplet est notre variation.

### Jingle Bells : contrôlé, sauf quatre mesures ; **pas de partition publiée**

Comparé à une sonnerie de la collection PICAXE, recopiée dans [rtttl-hub](https://github.com/explooosion/rtttl-hub)
(révision `0c4a963`), et à des leçons de piano ([noteatlas](https://www.noteatlas.org/piano/songs/jingle-bells/),
[epiano](https://www.epiano.org/songs/jingle-bells)).

- **Refrain** : 50 notes sur 51 concordent, durées comprises. L'autre est une faute de la sonnerie (fa au lieu de la,
  les leçons donnent comme nous).
- **Couplet** : la seconde moitié concorde, sauf un si♭ que la sonnerie écrit la. La première moitié commence pareil,
  mais ses quatre dernières mesures (25 à 28) viennent de mémoire.
- **Ordre** : le refrain passe avant le couplet, puis revient. C'est notre choix.

### Le Lac des cygnes : hauteurs contrôlées, **pas de partition publiée**

Comparé par un script à la mélodie « SwanLake » de la collection de sonneries PICAXE, recopiée dans
[rtttl-hub](https://github.com/explooosion/rtttl-hub) (révision `0c4a963`) : les 73 notes du thème et de la montée ont la
même hauteur, à la transposition près. Durées : identiques, sauf la note longue qui finit chaque phrase ; la sonnerie la
donne trop longue d'une croche pour une mesure à quatre temps. Cette source est un travail d'amateur, pas une gravure.

### L'Air du toréador : contrôlé sur une gravure

Source : prélude de *Carmen*, gravure Mutopia n° 2005/11/22-635 d'après l'édition Schirmer de 1895
([dépôt](https://github.com/MutopiaProject/MutopiaProject), `ftp/BizetG/prelude/prelude.ly`). Comparé par un script :
les 44 notes de l'air et les 35 du passage en mineur ont la bonne hauteur. Ce qui change :

- les rythmes pointés deviennent des croches balancées ; deux ornements en doubles croches sont réduits à une note ;
- le passage en mineur est joué deux fois plus lentement, une sixte majeure plus bas, avec une fin différente ;
- l'introduction et les deux dernières mesures sont à nous.

**La Habanera**, prévue au départ, a été écartée : aucune source lisible depuis la session ne permettait de la contrôler.

### Le Roi de la montagne : contrôlé sur une gravure

Source : version pour piano de Grieg, gravure Mutopia n° 2013/12/07-1888
([dépôt](https://github.com/MutopiaProject/MutopiaProject), `ftp/GriegE/O46/`). Comparé par un script : thème et partie à
la dominante ont les mêmes notes et les mêmes durées, en ré mineur écrit au lieu de si mineur. Ce qui change : la
deuxième phrase reste à la même octave au lieu de monter, l'ordre et le nombre des reprises, un tempo fixe (l'original
accélère), et une fin raccourcie, avec les coups de l'original simplifiés.

### French Cancan : thème contrôlé, **pas de partition publiée**

Comparé par un script à deux sonneries « CanCan » de la collection PICAXE, recopiée dans
[rtttl-hub](https://github.com/explooosion/rtttl-hub) (révision `0c4a963`) : les 47 notes du thème concordent, durées
comprises. La sonnerie la plus complète a deux notes à la mauvaise octave, que l'autre donne comme nous. Le pont en mi
mineur est écrit pour le jeu : ce n'est pas la suite du galop d'Offenbach.

### L'Hymne à la joie : hauteurs contrôlées

Sources : gravure Mutopia n° 2009/08/05-528 ([dépôt](https://github.com/MutopiaProject/MutopiaProject),
`ftp/BeethovenLv/ode/`), lue à l'œil, et une sonnerie de [rtttl-hub](https://github.com/explooosion/rtttl-hub), comparée
par un script : 62 notes sur 62, durées comprises, dans les deux passages. L'entrée en avance d'un temps au retour du
thème, propre à Beethoven, n'est pas reprise ; la gravure ne l'a pas non plus. Introduction et fin sont à nous.

### Ce n'est qu'un au revoir : contrôlé, **pas de partition publiée**

Comparé par un script à la plus longue sonnerie « AuldLang » de
[rtttl-hub](https://github.com/explooosion/rtttl-hub) (révision `0c4a963`) : 55 notes sur 56 concordent. Seule la
dernière levée du refrain diffère : la sonnerie monte plus haut, nous gardons la même note que la fois d'avant.
Le premier couplet concorde aussi, à la lecture, avec les sonneries courtes. Introduction et fin sont à nous.

### Amazing Grace : premier couplet contrôlé sur une gravure

Source : gravure Mutopia n° 2008/02/19-1283 ([dépôt](https://github.com/MutopiaProject/MutopiaProject),
`ftp/Anonymous/new_britain/`). Comparé par un script : les 35 notes du premier couplet ont les mêmes hauteurs. Les durées
changent, car l'air passe de trois à quatre temps. Le second couplet, une quarte plus haut, est orné par nous.

### Glory Hallelujah : refrain contrôlé, **pas de partition publiée**

Comparé par un script à une sonnerie « GloryGlo » de [rtttl-hub](https://github.com/explooosion/rtttl-hub) (révision
`0c4a963`) : les 30 hauteurs du refrain concordent. Les durées viennent de la mémoire, comme les notes répétées du
couplet, qui suit le même air. Introduction et fin sont à nous.
**Down by the Riverside**, prévu au départ, a été écarté : aucune source lisible depuis la session.

### Danse hongroise n° 5 : contrôlée, **pas de partition publiée**

Comparé par un script à une sonnerie « Brahms » de [rtttl-hub](https://github.com/explooosion/rtttl-hub) (révision
`0c4a963`) : 74 notes sur 74, durées comprises, une fois les valeurs doublées. La partie lente du milieu et les
changements de vitesse de l'original ne sont pas repris ; le tempo est fixe. Introduction et fin sont à nous.

### Les Yeux noirs : hauteurs contrôlées, **pas d'édition ancienne**

Comparé par un script à la transcription « Ochi Chornye » de [openbook](https://github.com/veltzer/openbook) : 31 notes sur 31, une quarte plus haut (la 32e y
est la reprise). Le rythme est passé à quatre temps par nous. Le solo est à nous.

### Motherless Child : contrôlé, **pas d'édition ancienne**

Comparé par un script à la transcription d'[openbook](https://github.com/veltzer/openbook) : les 34 premières notes sont les mêmes, durées comprises. La fin du
couplet est raccourcie de quatre mesures. Le solo est à nous.

### Bill Bailey : refrain contrôlé, **pas d'édition ancienne**

Comparé par un script à la transcription d'[openbook](https://github.com/veltzer/openbook) : 73 notes, mêmes hauteurs, mêmes places. Le solo est à nous.

### Minuit bleu

Composition originale : pas de source.

### Down by the Riverside : contrôlé, **pas d'édition ancienne**

Comparé par un script à la transcription d'[openbook](https://github.com/veltzer/openbook) : couplet et refrain, 89 notes, mêmes hauteurs, mêmes places. Accords,
solo et fin sont à nous.

### Swing Low, Sweet Chariot : hauteurs contrôlées, **pas d'édition ancienne**

Comparé par un script à la transcription d'[openbook](https://github.com/veltzer/openbook) : refrain et couplet, 71 notes, mêmes hauteurs. Les doubles croches y
sont inégales ; ici elles deviennent des croches, plus faciles, donc 46 notes tombent un peu ailleurs dans le temps. Le
dernier refrain a quelques ornements à nous.

### Sable tiède

Composition originale : pas de source.

### Zigzag

Composition originale : pas de source.

### Maple Leaf Rag : écrit d'après la gravure

Source : gravure Mutopia n° 2011/11/13-23 de l'édition de 1899 ([dépôt](https://github.com/MutopiaProject/MutopiaProject),
`ftp/JoplinS/maple/`). La mélodie (note du haut de la main droite) et la main gauche en sont tirées par un script. Ce qui
change : pas de reprises ni de retour de la première partie, mélodie une octave plus bas, mesures 7 à 12 repliées.

### Frankie and Johnny : contrôlé, **pas d'édition ancienne**

Comparé par un script à la transcription d'[openbook](https://github.com/veltzer/openbook) : mêmes hauteurs et mêmes places dans les deux couplets, un ton plus
haut. La fin et le solo sont à nous.

### Valse du petit matin

Composition originale : pas de source.

### Brume sur le quai

Composition originale : pas de source.

### My Baby Just Cares for Me : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/m/my_baby_just_cares_for_me.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Georgia on My Mind : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/g/georgia_on_my_mind.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. La première des deux phrases du début n'est pas rejouée. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Sweet Georgia Brown : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/s/sweet_georgia_brown.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### On the Sunny Side of the Street : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/o/on_the_sunny_side_of_the_street.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Croches pointées devenues croches balancées ; le solo prend la place de la deuxième phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### I Got Rhythm : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/i/i_got_rhythm.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain avec ses deux mesures de plus à la fin, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Embraceable You : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/e/embraceable_you.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Oh, Lady Be Good! : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/o/oh_lady_be_good.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. Les triolets de noires ne sont lus que par le premier script. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Indiana : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/i/indiana.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Bye Bye Blackbird : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/b/bye_bye_blackbird.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Honeysuckle Rose : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/h/honeysuckle_rose.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Softly, as in a Morning Sunrise : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/s/softly_as_in_a_morning_sunrise.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Makin' Whoopee : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/m/makin_whoopee.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Ain't Misbehavin' : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/a/aint_misbehavin.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis ses dernières mesures. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Love Me or Leave Me : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/l/love_me_or_leave_me.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Star Dust : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/s/star_dust.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain seul, sans le couplet. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Charleston : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/t/the_charleston.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain, couplet, puis fin du refrain. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### St. Louis Blues : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/s/st_louis_blues.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Les deux premiers blues, la partie en mineur et le dernier blues ; l'introduction n'est pas jouée. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### After You've Gone : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/a/after_youve_gone.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa seconde moitié. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Love for Sale : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/l/love_for_sale.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. La deuxième phrase, le pont, la dernière phrase et sa fin. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Blue Skies : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/b/blue_skies.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Quart de tour

Composition originale : pas de source.

### Anatole prend le train

Composition originale : pas de source.

### Greensleeves : air traditionnel, **pas d'édition ancienne**

Air entier ; chaque demi-mesure à 6/8 devient une mesure à 3/4. Une seconde lecture par script donne les mêmes intervalles, sauf aux reprises, déroulées à la main. Source : `src/openbook/g/greensleeves.ly.tera` d'[openbook](https://github.com/veltzer/openbook). La transcription n'a pas été comparée à une édition ancienne.

### But Not for Me : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/b/but_not_for_me.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Russian Lullaby : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/r/russian_lullaby.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa seconde moitié. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### La Cucaracha : air traditionnel, **pas d'édition ancienne**

Refrain et couplet lus par un script, dans l'ordre refrain, couplet, refrain. Les accords de la transcription étaient décalés d'une mesure : les nôtres sont remis sous la mélodie. Source : `src/folk/la_cucaracha.ly.tera` d'[openbook](https://github.com/veltzer/openbook). La transcription n'a pas été comparée à une édition ancienne.

### Puttin' On the Ritz : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/p/puttin_on_the_ritz.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain seul, sans le couplet du début, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Singin' in the Rain : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/s/singing_in_the_rain.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. Croches pointées devenues croches balancées. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Tea for Two : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/t/tea_for_two.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### The Man I Love : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/t/the_man_i_love.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier ; pas de solo, la ballade remplit déjà la durée. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Lover, Come Back to Me : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/l/lover_come_back_to_me.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Avalon : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/a/avalon.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Someone to Watch Over Me : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/s/someone_to_watch_over_me.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier ; pas de solo, la ballade remplit déjà la durée. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Trois portes

Composition originale : pas de source.

### Deux fenêtres

Composition originale : pas de source.

### Three Little Words : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/t/three_little_words.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Whispering : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/w/whispering.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Dinah : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/d/dinah.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. Croches pointées devenues croches balancées. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Tiger Rag : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/t/tiger_rag.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. La dernière partie seulement, puis sa fin. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### My Ideal : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/m/my_ideal.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Le couplet, le refrain, puis sa fin prolongée. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### I'm a Dreamer, Aren't We All : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/i/im_a_dreamer_arent_we_all.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Why Was I Born? : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/w/why_was_i_born.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### I'll Get By : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/i/ill_get_by.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### S'posin' : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/s/sposin.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Sweet Sue, Just You : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/s/sweet_sue_just_you.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### My Melancholy Baby : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/m/my_melancholy_baby.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### I've Found a New Baby : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/i/ive_found_a_new_baby.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Why Do I Love You? : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/w/why_do_i_love_you.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### La Paloma : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/l/la_paloma.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. L'air entier. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Coquette : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/c/coquette.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. Les triolets de noires ne sont lus que par le premier script. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### When You're Smiling : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/w/when_youre_smiling.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### I Can't Give You Anything but Love : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/i/i_cant_give_you_anything_but_love.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### 'S Wonderful : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/s/s_wonderful.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### It Had to Be You : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/i/it_had_to_be_you.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Ol' Man River : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/o/ol_man_river.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### My Blue Heaven : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/m/my_blue_heaven.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Always : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/a/always.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa seconde moitié. Les accords, à trois temps, sont recopiés à la main. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### What'll I Do : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/w/whatll_i_do.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa seconde moitié. Le couplet n'est pas joué. Les accords, à trois temps, sont recopiés à la main. Les triolets ne sont lus que par le premier script. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Exactly Like You : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/e/exactly_like_you.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Memories of You : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/m/memories_of_you.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Somebody Loves Me : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/s/somebody_loves_me.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Mean to Me : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/m/mean_to_me.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Sweet Lorraine : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/s/sweet_lorraine.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Can't Help Lovin' Dat Man : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/c/cant_help_lovin_dat_man.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Some of These Days : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/s/some_of_these_days.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Fascinating Rhythm : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/f/fascinating_rhythm.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### More Than You Know : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/m/more_than_you_know.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Just You, Just Me : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/j/just_you_just_me.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Time on My Hands : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/t/time_on_my_hands.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. Les triolets de noires ne sont lus que par le premier script. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### You Do Something to Me : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/y/you_do_something_to_me.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Manhattan : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/m/manhattan.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Black and Blue : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/b/black_and_blue.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Royal Garden Blues : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/r/royal_garden_blues.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Les trois parties, chacune jouée une fois. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Careless Love : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/c/careless_love.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. L'air, joué deux fois. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Rose Room : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/r/rose_room.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa seconde moitié. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Get Happy : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/g/get_happy.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### The Sheik of Araby : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/t/the_sheik_of_araby.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Them There Eyes : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/t/them_there_eyes.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La note finale dure une mesure de plus que dans la transcription, pour finir le refrain sur un nombre pair. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### I'm Confessin' : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/i/im_confessin_that_i_love_you.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. Les triolets de noires ne sont lus que par le premier script. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### You're Driving Me Crazy : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/y/youre_driving_me_crazy.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### I'll See You in My Dreams : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/i/ill_see_you_in_my_dreams.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Nobody Knows You When You're Down and Out : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/n/nobody_knows_you_when_youre_down_and_out.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Le couplet, puis le refrain. Les triolets ne sont lus que par le premier script. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Chicago : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/c/chicago.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. L'accord final est à nous. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Nagasaki : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/n/nagasaki.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### The Birth of the Blues : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/t/the_birth_of_the_blues.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### How Long Has This Been Going On? : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/h/how_long_has_this_been_going_on.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### I've Got a Crush on You : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/i/ive_got_a_crush_on_you.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Le refrain, joué deux fois. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Liza : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/l/liza_all_the_cloudsll_roll_away.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. Le couplet n'est pas joué. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Strike Up the Band : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/s/strike_up_the_band.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La fanfare d'ouverture et la coda ne sont pas jouées. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Without a Song : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/w/without_a_song.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Muskrat Ramble : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/m/muskrat_ramble.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### That's a Plenty : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/t/thats_a_plenty.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. La partie mineure, puis le refrain, joué deux fois. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Way Down Yonder in New Orleans : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/w/way_down_yonder_in_new_orleans.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain de 28 mesures, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Darktown Strutters' Ball : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/d/darktown_strutters_ball.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain de 20 mesures, joué deux fois. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Baby Won't You Please Come Home : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/b/baby_wont_you_please_come_home.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Le refrain, joué deux fois. Les triolets ne sont lus que par le premier script. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Everybody Loves My Baby : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/e/everybody_loves_my_baby.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Runnin' Wild : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/r/runnin_wild.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La note finale dure une mesure de plus que dans la transcription. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Thou Swell : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/t/thou_swell.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### You Took Advantage of Me : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/y/you_took_advantage_of_me.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### If I Could Be with You : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/i/if_i_could_be_with_you_one_hour_tonight.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Le couplet, le refrain, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Who's Sorry Now? : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/w/whos_sorry_now.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. Le couplet n'est pas joué. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### I Want to Be Happy : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/i/i_want_to_be_happy.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Sometimes I'm Happy : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/s/sometimes_im_happy.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Am I Blue? : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/a/am_i_blue.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La note finale dure une mesure de plus que dans la transcription. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Rockin' Chair : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/r/rockin_chair.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Alexander's Ragtime Band : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/a/alexanders_ragtime_band.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Le refrain, puis sa dernière phrase. **Accords corrigés par nous** : la transcription garde un seul accord pendant six mesures de la reprise, alors que l'air est celui du début ; nous y remettons les accords du début. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Yes Sir, That's My Baby : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/y/yes_sir_thats_my_baby.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Poor Butterfly : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/p/poor_butterfly.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### I Cried for You : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/i/i_cried_for_you.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Fine and Dandy : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/f/fine_and_dandy.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Ja-Da : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/j/ja_da.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Le refrain, joué deux fois. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### St. James Infirmary : contrôlé, **pas d'édition ancienne**

La mélodie est lue par un script dans `src/openbook/s/st_james_infirmary_blues.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis comparée à une seconde
lecture indépendante. Deux couplets, puis le dernier. La transcription ne donne les accords que du premier couplet ; nous les
reprenons sous les autres. Le solo du milieu est à nous.

### Blue Room : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/b/blue_room.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, avec sa reprise, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Let's Do It : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/l/lets_do_it_lets_fall_in_love.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La note finale est posée par nous sur deux mesures. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Crazy Rhythm : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/c/crazy_rhythm.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. **Accord corrigé par nous** : la transcription garde l'accord de tension sous la note finale ; nous y mettons l'accord de repos. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### She's Funny That Way : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/s/shes_funny_that_way.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Margie : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/m/margie.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### China Boy : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/c/china_boy.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Bill : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/b/bill.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Make Believe : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/m/make_believe.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. Les triolets ne sont lus que par le premier script. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Squeeze Me : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/s/squeeze_me.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Le couplet, puis le refrain joué deux fois. La levée du second refrain est un peu simplifiée : trois croches au lieu d'une double croche et de notes pointées. La note finale est tenue une mesure de plus. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### I'm Coming Virginia : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/i/im_coming_virginia.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Le couplet en mineur, puis le refrain entier. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Black and Tan Fantasy : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/b/black_and_tan_fantasy.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Le blues en mineur, le thème en majeur, puis le retour du blues. Quelques doubles croches du thème en majeur sont remplacées par des croches ou des noires, pour rester jouables. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### I Wanna Be Loved by You : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/i/i_wanna_be_loved_by_you.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Ain't She Sweet : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/a/aint_she_sweet.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; une seconde lecture par un autre script donne les mêmes intervalles. Refrain entier, puis sa dernière phrase. **Accords corrigés par nous** : à la cinquième mesure, la transcription n'a pas les mêmes accords qu'à la reprise, sur le même air ; nous mettons partout ceux de la reprise. La transcription elle-même n'a
pas été comparée à la partition d'origine.

### Dream a Little Dream of Me : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/d/dream_a_little_dream_of_me.ly.tera` d'[openbook](https://github.com/veltzer/openbook) ;
une seconde lecture par un autre script donne les mêmes intervalles, sauf pour les triolets, qu'elle ne lit pas. Refrain entier, puis
sa dernière phrase. **À écouter** : dans le pont, deux notes graves (do ré écrits, mesures 20 et 24 du jeu) descendent brusquement ;
elles sont dans la transcription, mais pourraient y être notées une octave trop bas. La transcription n'a pas été comparée
à la partition d'origine.

### All of Me : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/a/all_of_me.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; le logiciel de gravure LilyPond, qui lit la même transcription de son côté, donne les mêmes notes aux mêmes endroits. Le refrain, puis sa deuxième moitié.
La transcription elle-même n'a pas été comparée à la partition d'origine.

### As Time Goes By : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/a/as_time_goes_by.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; le logiciel de gravure LilyPond, qui lit la même transcription de son côté, donne les mêmes notes aux mêmes endroits. Le refrain entier, sans le couplet.
La transcription elle-même n'a pas été comparée à la partition d'origine.

### Minnie the Moocher : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/m/minnie_the_moocher.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; le logiciel de gravure LilyPond, qui lit la même transcription de son côté, donne les mêmes notes aux mêmes endroits. L'histoire et ses appels, deux fois, avec les deux fins.
La transcription elle-même n'a pas été comparée à la partition d'origine.

### Mood Indigo : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/m/mood_indigo.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; le logiciel de gravure LilyPond, qui lit la même transcription de son côté, donne les mêmes notes aux mêmes endroits. Les deux thèmes à la suite.
La transcription elle-même n'a pas été comparée à la partition d'origine.

### Out of Nowhere : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/o/out_of_nowhere.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; le logiciel de gravure LilyPond, qui lit la même transcription de son côté, donne les mêmes notes aux mêmes endroits. Le refrain entier.
La transcription elle-même n'a pas été comparée à la partition d'origine.

### Lazy River : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/l/lazy_river.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; le logiciel de gravure LilyPond, qui lit la même transcription de son côté, donne les mêmes notes aux mêmes endroits. Le refrain deux fois, avec sa fin. Les croches pointées suivies d'une double croche deviennent des croches balancées.
La transcription elle-même n'a pas été comparée à la partition d'origine.

### Between the Devil and the Deep Blue Sea : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/b/between_the_devil_and_the_deep_blue_sea.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; le logiciel de gravure LilyPond, qui lit la même transcription de son côté, donne les mêmes notes aux mêmes endroits. Le refrain, puis sa dernière phrase. Les croches pointées suivies d'une double croche deviennent des croches balancées.
La transcription elle-même n'a pas été comparée à la partition d'origine.

### When It's Sleepy Time Down South : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/w/when_its_sleepy_time_down_south.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; le logiciel de gravure LilyPond, qui lit la même transcription de son côté, donne les mêmes notes aux mêmes endroits. Le refrain entier, avec la deuxième fin.
La transcription elle-même n'a pas été comparée à la partition d'origine.

### Beautiful Love : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/b/beautiful_love.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; le logiciel de gravure LilyPond, qui lit la même transcription de son côté, donne les mêmes notes aux mêmes endroits. Le refrain deux fois, avec ses deux fins. **Rythme changé par nous** : deux anticipations et deux notes liées de la transcription, à la mode des jazzmen, sont remises sur le temps.
La transcription elle-même n'a pas été comparée à la partition d'origine.

### Dancing in the Dark : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/d/dancing_in_the_dark.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; le logiciel de gravure LilyPond, qui lit la même transcription de son côté, donne les mêmes notes aux mêmes endroits. Le refrain entier. **Accord changé par nous** : la deuxième mesure garde l'accord de la première, comme à la reprise.
La transcription elle-même n'a pas été comparée à la partition d'origine.

### When Your Lover Has Gone : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/w/when_your_lover_has_gone.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; le logiciel de gravure LilyPond, qui lit la même transcription de son côté, donne les mêmes notes aux mêmes endroits. Le refrain entier, avec la deuxième fin.
La transcription elle-même n'a pas été comparée à la partition d'origine.

### Wrap Your Troubles in Dreams : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/w/wrap_your_troubles_in_dreams.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; le logiciel de gravure LilyPond, qui lit la même transcription de son côté, donne les mêmes notes aux mêmes endroits. Le refrain, puis sa dernière phrase.
La transcription elle-même n'a pas été comparée à la partition d'origine.

### Sweet and Lovely : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/s/sweet_and_lovely.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; le logiciel de gravure LilyPond, qui lit la même transcription de son côté, donne les mêmes notes aux mêmes endroits. Le refrain entier.
La transcription elle-même n'a pas été comparée à la partition d'origine.

### I Surrender, Dear : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/i/i_surrender_dear.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; le logiciel de gravure LilyPond, qui lit la même transcription de son côté, donne les mêmes notes aux mêmes endroits. Le refrain entier, sans la mesure ajoutée à la fin de la transcription. **Accord changé par nous** : la deuxième mesure de chaque phrase, où l'air frottait avec l'accord transcrit.
La transcription elle-même n'a pas été comparée à la partition d'origine.

### You're My Everything : thème repris d'une transcription, **pas d'édition ancienne**

La mélodie et la grille sont lues par un script dans `src/openbook/y/youre_my_everything.ly.tera` d'[openbook](https://github.com/veltzer/openbook), puis
transposées ; le logiciel de gravure LilyPond, qui lit la même transcription de son côté, donne les mêmes notes aux mêmes endroits. Le refrain, puis sa deuxième moitié.
La transcription elle-même n'a pas été comparée à la partition d'origine.

### Le Blues du velours bleu

Composition originale : pas de source.

## Enregistrements de Charlie Parker et de John Coltrane

Le champ `playedBy` d'un morceau dit seulement que l'un d'eux l'a enregistré. Rien de leurs solos n'est repris.

- Parker : *Lady Be Good* et *Honeysuckle Rose* (Wichita, 1940), *Lady Be Good* et *After You've Gone* (Jazz at the
  Philharmonic, 28 janvier 1946), *I Got Rhythm* (même tournée, 22 avril 1946) :
  [catalogue Frémeaux](https://www.fremeaux.com/fr/6528-integrale-charlie-parker-intcp.html). *Sweet Georgia Brown* :
  [disque Verve de 1977](https://search.library.wisc.edu/catalog/999816536402121). *Embraceable You* (Dial, 28 octobre 1947) :
  [séances Savoy et Dial](https://www.wikipedia.org/wiki/Charlie_Parker%27s_Savoy_and_Dial_Sessions).
  *Indiana* (avec Dizzy Gillespie et Don Byas, 1943) : même catalogue Frémeaux, lu en extrait. *Love for Sale* (Verve, 1954) :
  [article](https://en.wikipedia.com/wiki/The_Cole_Porter_Songbook). *La Cucaracha* (23 janvier 1952) :
  [article](https://en.wikipedia.com/wiki/South_of_the_Border_(Charlie_Parker_album)).
- Coltrane : *Softly, as in a Morning Sunrise* (Village Vanguard, 2 novembre 1961) :
  [fiche de l'enregistrement](https://musicfactsdb.com/Recording/Index/424837). *Bye Bye Blackbird* (Helsinki, 20 novembre 1962) :
  [fiche du concert](https://www.last.fm/music/John+Coltrane/Live+At+Kulttuuritalo,+Helsinki,+Finland,+November+20,+1962).
  *Greensleeves* (23 mai 1961) : [Africa/Brass](https://wikipedia.com/wiki/Africa/Brass). *Russian Lullaby* (7 février 1958) :
  [Soultrane](https://www.wikipedia.org/wiki/Soultrane). *Star Dust* (1958) et *Lover, Come Back to Me* :
  [disques Prestige](https://librarycatalog.ecu.edu/catalog/4851789) (le second titre est coupé dans l'extrait lu).
  *But Not for Me* (Atlantic, 1960) : [fiche](https://www.allsolos.com/recording/379/but-not-for-me).
- Coltrane, suite : *My Ideal* et *I'm a Dreamer, Aren't We All* (1958) : [Bahia](https://en.wikipedia.com/wiki/Bahia_(album)).
  *Why Was I Born?* (mars 1958) : [Kenny Burrell & John Coltrane](https://www.wikipedia.org/wiki/Kenny_Burrell_%26_John_Coltrane).
  *Three Little Words* (15 janvier 1959) : [Bags & Trane](https://en.wikipedia.org/wiki/Bags_%26_Trane). *I'll Get By* (11 juillet
  1958) : [Standard Coltrane](https://en.wikipedia.org/wiki/Standard_Coltrane). Avec Miles Davis : *S'posin'* (16 novembre 1955),
  [Miles](https://www.wikipedia.com/wiki/The_Original_Quintet) ;
  *Sweet Sue, Just You* (1956),
  [discographie](https://cannonball-adderley.com/miles/miles01.htm).
- Parker, suite : *My Melancholy Baby* (6 juin 1950) : [fiche](https://musicfactsdb.com/Recording/Index/396646).
  *I've Found a New Baby* (30 novembre 1940) : [MusicBrainz](https://musicbrainz.org/work/c088e36a-9320-3d40-be1c-59c6b6b49d25).
  *Out of Nowhere* (Dial, 4 novembre 1947) : [séances Savoy et Dial](https://en.wikipedia.org/wiki/Charlie_Parker%27s_Savoy_and_Dial_sessions), lu en extrait.
  *Why Do I Love You?* (12 mars 1951) et *La Paloma* (janvier 1952) :
  [South of the Border](https://jazzjournal.co.uk/2020/12/04/charlie-parker-south-of-the-border/).

## Les villes de la tournée

Une phrase par ville, dans `src/core/tour.ts`. Lu dans des pages ou des extraits donnés par un moteur de recherche.

- **La Nouvelle-Orléans**, les défilés, les fêtes et les bals :
  [National Park Service, A New Orleans Jazz History](https://www.nps.gov/jazz/learn/historyculture/jazz_history.htm).
- **Memphis** : W. C. Handy publie lui-même *The Memphis Blues* en septembre 1912 :
  [National Park Service](https://www.nps.gov/locations/lowermsdeltaregion/wc-handy.htm),
  [IMSLP](https://imslp.org/wiki/The_Memphis_Blues_(Handy,_W._C.)).
- **Saint-Louis** : Scott Joplin y habite de 1901 à 1903, et *The Entertainer* paraît en 1902 :
  [maison de Scott Joplin](https://en.wikipedia.org/wiki/Scott_Joplin_House_State_Historic_Site).
- **Kansas City**, où Charlie Parker a grandi : [The Clio](https://theclio.com/entry/148548),
  [université du Missouri à Kansas City](https://libweb.umkc.edu/exhibits/saxophone). Ses enregistrements des cinq airs : listes ci-dessus.
- **Chicago** : Louis Armstrong arrive par le train à l'été 1922 pour rejoindre King Oliver. Les sources hésitent entre juillet et août,
  le jeu ne dit donc que l'année : [Louis Armstrong House](https://www.louisarmstronghouse.org/?p=4446).
- **Harlem** : l'orchestre de Duke Ellington entre au Cotton Club le 4 décembre 1927
  ([Cotton Club](https://en.wikipedia.org/wiki/Cotton_Club)) ; *Ain't Misbehavin'*, de Fats Waller, est créé au Connie's Inn en 1929
  ([Connie's Inn](https://en.wikipedia.org/wiki/Connie%27s_Inn)).
- **Broadway** : *I Got Rhythm* vient de *Girl Crazy*, créé le 14 octobre 1930 : [IBDB](https://www.ibdb.com/production.php?id=11231).
- **Paris** : premiers disques du Quintette du Hot Club de France en décembre 1934, dont *Dinah* :
  [Wikipédia](https://en.wikipedia.org/wiki/Quintette_du_Hot_Club_de_France).

## Mesures du son

`node tools/mesurer-son.mjs` rend le jeu hors ligne dans Chromium et contrôle attaques, justesse, tenue de
9 secondes, liaisons, saturation, équilibre et horloge. Il ne dit pas si c'est beau : ça se juge à l'oreille.

## Dessin du saxophone

Le sax est un modèle 3D original. Photos regardées pour les proportions et la place des clés, sans rien en copier :

- deux altos anciens du Metropolitan Museum, images en libre accès :
  [Adolphe Sax](https://www.metmuseum.org/art/collection/search/503909) et
  [Lecomte](https://www.metmuseum.org/art/collection/search/504626) ;
- des photos d'altos modernes sous licence Creative Commons du jeu de données Open Images, pour le clétage d'aujourd'hui.

Écarts voulus : les nacres regardent un peu plus vers le joueur que sur un vrai sax, et les clés descendent
un peu plus, pour rester lisibles en petit.

La trompette est aussi un modèle original, aux dimensions courantes d'une trompette en si♭ (48,5 cm de long, pavillon de 12,2 cm).
Aucune photo n'a servi. Entre les mains du canard, elle est plus courte et plus ronde : c'est un dessin animé.

**À confirmer par un saxophoniste** : l'ordre des trois clés de paume (fa, ré, mi♭ de haut en bas) et celui de do♯ et
si graves, côte à côte sous l'auriculaire gauche.
