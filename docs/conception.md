# Sax Hero : conception

Nom provisoire. Ce document décrit ce qui est décidé. Les valeurs « à régler » se règlent en jouant.

## Le but

Le premier vrai jeu de rythme pour saxophonistes, dans le navigateur. On joue du saxophone avec le
clavier de l'ordinateur et les **vrais doigtés**. Une partition défile, il faut jouer les bonnes notes
au bon moment, sur un accompagnement jazz. C'est l'idée de Trombone Champ, en réaliste. On doit pouvoir
apprendre les notes, s'entraîner, ou juste s'amuser.

## Principes

- Ordinateur uniquement, sans compte. Interface en français, notes en do ré mi.
- Saxophone alto en mi♭ : le son réel est 9 demi-tons **sous** la note écrite. La trompette a son chapitre plus bas.
- Les doigts choisissent la note, la touche souffle la déclenche. En mode débutant, le souffle est automatique.
- Un mauvais doigté produit la mauvaise note, comme sur un vrai sax.
- Trois modes : **Apprendre** (note par note, l'orchestre attend), **S'entraîner** (ralenti, passage en boucle),
  **Jouer** (score, série). Un quatrième bouton, **Improviser**, laisse inventer la mélodie : ni score, ni fausse note.
- Le jeu note la justesse et le rythme.
- Beaucoup de morceaux, et surtout beaucoup de **classiques de jazz** : c'est la demande la plus répétée de Louis.

## Le clavier

Position physique des touches (`event.code`), donc indépendante de la disposition. Les lettres affichées
suivent le clavier reconnu, sinon QWERTY ; le joueur peut choisir QWERTY ou AZERTY.
Disposition choisie après le premier essai du jeu : S D F puis J K L suivent le tube, de gauche à droite.

| Clé du sax | QWERTY | AZERTY | `event.code` |
| --- | --- | --- | --- |
| G1 (si) | S | S | KeyS |
| G1 + bis (si♭) | X | X | KeyX |
| G2 (do) | D | D | KeyD |
| G3 | F | F | KeyF |
| octave, au pouce | Espace, ou Maj à gauche | Espace, ou Maj à gauche | Space, ShiftLeft |
| D1, D2, D3 | J, K, L | J, K, L | KeyJ, KeyK, KeyL |
| sol♯ | A | Q | KeyA |
| do♯ grave | Q | A | KeyQ |
| si grave | Z | W | KeyZ |
| si♭ grave | C | C | KeyC |
| paume : ré, mi♭, fa aigus | R, E, W | R, E, Z | KeyR, KeyE, KeyW |
| fa « fourche » | T | T | KeyT |
| mi♭ | ; | M | Semicolon |
| do grave | ' | ù | Quote |
| côté : si♭, do, mi aigu | U, Y, I | U, Y, I | KeyU, KeyY, KeyI |
| fa♯ aigu | O | O | KeyO |
| fa♯ de trille | . | : | Period |
| **souffle** | N ou B | N ou B | KeyN, KeyB |

Seul D : do. Rien : do♯. Seul S : si. X : si♭. S et D : la. S, D et F : sol.
Sur un vrai sax, l'index couvre G1 et bis ensemble : la touche X appuie donc sur les deux.
Le souffle automatique est réglé d'origine : la touche de souffle ne sert qu'à ceux qui le coupent.
Toutes les touches sont modifiables. Dans les réglages, un test du clavier compte combien de touches passent à la fois.

### Les claviers qui s'arrêtent à six touches

Le ré médium demande sept clés : six doigts et l'octave. Or beaucoup de claviers, dont ceux des Mac, ne transmettent que six touches
à la fois ; la septième n'est jamais vue. Sans aide, 162 des 169 morceaux auraient des notes impossibles.

- Six touches vues, et la note attendue en demande plus : si les touches vues lui ressemblent, le jeu complète, la note sonne et compte.
  Deux d'entre elles peuvent ne pas être les siennes, parce qu'un clavier plein ne dit pas non plus qu'on vient d'en lâcher une.
- Dans Apprendre, le jeu ne devine pas en silence. Il dit d'abord ce qu'il ne voit pas : « Il manque Espace. Tu la tiens déjà ? »
  Relever les doigts et les reposer suffit. Il le dit une fois, retient que ce clavier s'arrête à six, et n'en parle plus.
- En jeu libre et dans l'improvisation, aucune note n'est attendue : Maj à gauche fait aussi l'octave, parce que ces claviers la
  comptent à part. Avec six doigts posés, c'est elle qu'il faut prendre.
- Un clavier qui laisse passer sept touches est jugé à la lettre. Cela se voit en jouant, et n'est jamais enregistré : on peut
  changer de clavier.

Contrôlé sur des claviers simulés, avec les 169 morceaux. Reste à essayer sur de vrais claviers.

## Les doigtés

G = main gauche, D = main droite, 1 = index, 2 = majeur, 3 = annulaire.

- Do♯ : rien. Do : G2. Si : G1. La : G1+2. Sol : G1+2+3. Sol♯ : sol + clé de sol♯.
- Si♭ : G1 + bis (enseigné d'abord : une seule touche), ou G1+2 + clé de côté, ou G1 + D1 (ou D2).
- Fa : sol + D1. Fa♯ : sol + D2. Mi : sol + D1+2. Ré : sol + D1+2+3. Mi♭ : ré + clé de mi♭.
- Do grave : ré + clé de do. Do♯, si et si♭ graves : do grave + leur clé (la clé de do est facultative,
  le mécanisme la ferme sur la plupart des instruments).
- À partir du ré médium : mêmes doigtés avec l'octave. Au-dessus du do♯ aigu : octave + clés de paume.

Le jeu ne compare pas une liste : il **simule la colonne d'air** (premier trou ouvert en partant du bec).
Toute combinaison produit donc une note, et les doigtés alternatifs réels marchent d'eux-mêmes. La table
des doigtés publiés sert de référence aux tests. Voir [sources.md](sources.md).

## La trompette

Demandée par Louis : « un mode trompette complet ». Les mêmes écrans et les mêmes morceaux, avec un autre instrument. On la choisit
à la première visite, à l'accueil (touche V) ou dans les réglages. Le saxophone reste l'instrument de départ, et rien n'a changé pour lui.

- Trompette en si♭ : le son réel est un ton **sous** la note écrite. Étendue écrite : du fa♯ grave au do aigu.
- La main droite tient les trois pistons, la main gauche souffle, du plus grave au plus aigu :

| Geste | QWERTY | AZERTY | `event.code` |
| --- | --- | --- | --- |
| pistons 1, 2 et 3 | J, K, L | J, K, L | KeyJ, KeyK, KeyL |
| souffler le do grave | Espace | Espace | Space |
| souffler le sol, le do, le mi | A, S, D | Q, S, D | KeyA, KeyS, KeyD |
| souffler le sol aigu, le do aigu | F, G | F, G | KeyF, KeyG |

- À vide, les lèvres donnent do, sol, do, mi, sol, do. Un piston baissé allonge le tuyau : le 2 baisse la note d'un demi-ton, le 1
  d'un ton, le 3 d'un ton et demi. Toute la tablature en découle ; deux tableaux publiés la contrôlent ([sources.md](sources.md)).
- **Lèvres automatiques**, d'origine : pour débuter, n'importe quelle touche de souffle convient, et le jeu prend la note la plus
  proche de celle qu'on attend. Un mauvais piston reste une mauvaise note. Sans elles, la main gauche choisit la hauteur.
  Dans Jeu libre, Tablature et Créer, aucune note n'est attendue : la main gauche choisit toujours.
- Pas de souffle automatique : do, mi et sol se jouent tous à vide, seul le souffle les sépare. Un souffle par note ; changer de
  pistons dans le même souffle lie les notes, comme sur l'instrument.
- Le joueur lit les mêmes notes qu'au sax, et c'est l'orchestre qui change de ton (`src/core/transpose.ts`). Seuls deux morceaux
  montent trop haut (*Le Roi de la montagne* et la *Danse hongroise n° 5*) : ils descendent d'une quarte.
- Chaque instrument a ses records, chaque façon de jouer aussi. Les chapeaux gagnés servent aux deux.
- Cinq sons au choix : trompette chantante (au départ), de velours, de fanfare, bouchée, et canard.
- **À confirmer par un trompettiste** : les touches du souffle, la justesse des doigtés et le plaisir de jeu.

## Le vrai instrument

Le clavier reste la façon normale de jouer. Mais celui qui a un sax ou une trompette chez lui peut les prendre : à l'accueil, « Avec ton
sax » ou « Avec ta trompette ». Le jeu écoute au micro, et tout le reste est pareil : mêmes morceaux, même partition, même jugement.

- **Régler en trente secondes** : ouvrir le micro, tenir un sol, puis jouer un sol court sur huit clics. Le sol dit quel instrument joue
  (soprano, alto, ténor, baryton ou trompette) et comment il est accordé ; les clics disent combien de temps met le son. C'est fait une fois
  pour toutes, et se corrige à l'accueil avec « Régler », ou d'un clic au bilan si l'on est toujours en retard.
- Le joueur lit toujours les mêmes notes : c'est l'orchestre qui passe dans le ton de son instrument.
- **L'oreille** (`src/core/live.ts`) cherche la hauteur toutes les 5 ms environ, et sépare deux notes pareilles au coup de langue. Les notes
  attendues l'aident dans le doute, à l'octave surtout, mais une fausse note reste fausse. Contrôlée sur des prises de vrais musiciens
  (11 au sax, 5 à la trompette, 2 513 notes) : 99 % des notes réussies, entendues 30 ms environ après le début du son.
- Un accordeur à aiguille remplace le clavier dessiné dans Jeu libre et Tablature : dans le vert, la note est juste.
- Au micro, pas de couacs, pas de souffle automatique, et ses propres records. Changer de fenêtre ne met pas en pause : les mains sont sur
  l'instrument.
- Un casque est conseillé : sans lui, le micro entend aussi l'orchestre.
- Le son du micro est écouté sur l'ordinateur, au fur et à mesure. Il n'est ni envoyé ni gardé. Le micro ne s'ouvre qu'à la demande du
  joueur, et se ferme dès qu'il revient au clavier.
- **À confirmer par un saxophoniste et un trompettiste** : aucun vrai micro n'a encore été essayé dans une vraie pièce.

## L'orchestre qui attend

Dans Apprendre, une phrase se jouait note par note, dans le silence. Maintenant le piano et la basse la jouent avec le joueur, et l'attendent.
S'entraîner le propose aussi, pour un passage ou pour tout le morceau : l'interrupteur « L'orchestre t'attend », que le jeu retient.

- Une bonne note, et ils partent avec elle. Ils avancent jusqu'à la suivante, tiennent leur dernier accord, et attendent. Les notes de
  l'écran avancent avec eux, et s'arrêtent sous la barre.
- Ils commencent à 60 % de la vitesse du morceau, puis prennent l'allure du joueur : jamais plus vite que le morceau, jamais plus de trois
  fois plus lentement. Une note jouée juste après son arrivée (0,15 s) ne les ralentit pas : sinon, chacun attendrait l'autre, de plus en plus
  lentement. Une note longtemps cherchée les ralentit à peine, et ils reviennent à l'allure du début dès que les notes tombent à temps.
- Un joueur en avance n'est jamais retenu : ils le rejoignent. Au souffle automatique, seule une note répétée tombe à l'heure de
  l'orchestre, parce qu'aucun geste ne la redemande.
- La note jouée reste affichée, en vert, tant qu'il faut la tenir. La suivante s'annonce 1,2 s avant. Personne n'hésite tant que la note
  n'est pas arrivée.
- Ils jouent la version légère du morceau d'un bout à l'autre : ni batterie, ni cuivres, ni arrêts. Joué si lentement, un silence de plus
  d'un temps serait un trou : l'accord est alors tenu jusqu'au suivant. Mesuré : le joueur reste 3 à 10 dB devant, sans un claquement.
- Au souffle automatique, le sax tient sa note pendant qu'on cherche la suivante, mais s'arrête là où un silence est écrit.
- Dans S'entraîner, la vitesse, « Accélère » et le métronome disparaissent : c'est le joueur qui mène. À la fin d'un tour, le jeu dit combien de
  fois l'orchestre a attendu, à partir d'une demi-seconde. Zéro fois : le passage est réussi, et « Sans m'attendre » le reprend en rythme, à la
  vitesse que le joueur vient de tenir.
- Dans S'entraîner, un clavier qui s'arrête à six touches est complété sans rien dire, comme dans Jouer.
- En duo, l'autre musicien joue l'air, et attend aussi.
- Au micro, l'orchestre se tait : sans casque, il ferait entendre la note attendue, et le morceau avancerait tout seul. Sur la musique du
  joueur aussi : un disque n'attend personne.

Reste à essayer avec un vrai débutant : l'allure et les temps ci-dessus sont réglés sur des joueurs simulés.

## Dans tous les tons

Les musiciens de jazz travaillent une phrase dans les douze tons, pour pouvoir la ressortir n'importe où. L'interrupteur « Tous les tons »
de S'entraîner le fait pour n'importe quel passage, à l'alto comme à la trompette.

- Un tour sans faute, et le passage monte d'un demi-ton : l'air, l'armure, les accords et les cuivres (`inKey`, `src/core/transpose.ts`).
  Une note ratée, et on reste dans le même ton. Le titre dit où on en est : « ton 3 sur 12 ».
- La vitesse ne bouge pas toute seule : « Accélère » disparaît. Le joueur la règle quand il veut, et elle suit d'un ton à l'autre.
- Quand le passage monterait trop haut pour l'instrument, il reprend une octave plus bas. Au sax, trois passages du jeu dépassent deux
  octaves : dans quelques tons, une note y change d'octave.
- Avec « L'orchestre t'attend », c'est un tour joué d'une traite qui fait monter.
- Éteindre l'interrupteur ramène au ton du morceau. Changer de passage remet le compte à un.
- Pas sur la musique du joueur : un disque ne change pas de ton.

Reste à essayer par un vrai musicien : commencer par le ton du morceau et monter, ou suivre les quartes, comme certaines méthodes.

## Le jugement

- Le début d'une note est le plus tardif de deux instants : le souffle et l'arrivée du bon doigté.
- Un bon doigté seulement traversé (moins de 30 ms) en allant vers un autre ne compte pas.
- On peut lier deux notes différentes sans recouper le souffle. Répéter la même note demande un nouveau souffle.
- Parfait à 55 ms, bien à 110 ms, juste à 170 ms, resserré pour les notes courtes.
- Tenir la note compte pour la moitié des points.
- Un souffle sans note correspondante est un couac : il casse la série.

## Récompenses

- Un duel contre un canard rival a été essayé puis retiré à la demande de Louis : ne pas le remettre.
- Chaque morceau a son chapeau. Le rang B le fait gagner, le rang S le fait briller. Rien ne se perd ensuite.
  **Ces deux rangs sont validés** : ne pas les changer.
- Cinq autres se gagnent ailleurs : à la tournée, à l'écho, en duo, en improvisant et au concert.
- Au bilan, le chapeau gagné tombe sur la tête du canard. Sinon, le bilan dit ce qu'il reste à faire.
- Tous se choisissent au vestiaire ; ceux qui restent à gagner n'y sont que des ombres.
- Aucun achat, aucun compte à rebours, rien à faire chaque jour : on rejoue parce qu'on en a envie.

## La tournée

Un chemin à suivre parmi tous les morceaux : huit villes sur la route du jazz, La Nouvelle-Orléans, Memphis, Saint-Louis, Kansas City,
Chicago, Harlem, Broadway et Paris. Une affiche de concert par ville, et la route en bas de l'écran.

- Quatre morceaux par ville, puis un **rappel** : quarante en tout, du plus facile au plus difficile (`src/core/tour.ts`).
- Trois morceaux au rang C ou mieux, et le public demande le rappel. Rang C au rappel : la ville est gagnée, et le vapeur, le train ou le
  paquebot part pour la suivante. Rang B partout : la ville affiche **complet**.
- On joue dans le décor de la ville, et le bilan propose la suite : le rappel, le morceau suivant, ou la route.
- Rien de plus n'est enregistré que les rangs des morceaux : ce qui était déjà gagné compte, et rien ne se perd.
- C'est un chemin, pas un verrou : tous les morceaux restent ouverts à l'accueil.
- Les huit villes gagnées donnent un chapeau, la tour Eiffel de poche. Complet partout, elle brille.
- Une phrase par ville dit ce qu'elle a donné au jazz ; chaque fait a sa source ([sources.md](sources.md)).

## Le concert

Trois morceaux d'affilée, comme sur scène, et un rappel si le public en redemande (`src/core/concert.ts`).

- Le programme est tiré au sort parmi le jazz du niveau choisi : un morceau ni lent ni rapide pour ouvrir, le lent au milieu, le rapide
  pour finir. « Autre programme » ne reprend rien du précédent, et change de ville.
- Rang C de moyenne sur les trois, et le public demande le **rappel** : un grand classique du même niveau, gardé secret jusque-là.
  Un morceau raté se rattrape donc avec les autres.
- On ne recommence pas un morceau pendant le concert : la suite, ou s'arrêter là. Un morceau quitté au milieu, lui, se reprend.
- Le niveau proposé d'abord : le suivant, dès que trois morceaux du niveau ont un rang B.
- Chaque morceau garde son record, son rang et son chapeau, comme ailleurs. Le concert en cours se perd en fermant la page, rien d'autre.
- Un concert entier au rang B de moyenne, rappel compris, donne un chapeau, le gramophone. Rang S aux quatre morceaux, il brille.

## L'écho

Dans le jeu libre, le bouton jaune. L'orchestre tourne ; un autre musicien joue une phrase de deux mesures, et le joueur la rejoue
aussitôt, de mémoire. Douze phrases, de deux à neuf notes. C'est ainsi que les musiciens de jazz apprennent, en répétant ce qu'ils entendent.

- Ce n'est pas un duel : personne ne gagne contre personne. L'autre musicien joue, puis écoute.
- Pendant sa phrase, ses notes et ses doigtés s'affichent. Pendant la réponse, la portée ne garde que le rythme, en barres obliques
  comme sur une grille de jazz ; chaque note trouvée s'écrit à sa place.
- Réussie, la phrase suivante est plus longue. Ratée, la même revient, et cette fois ses notes sont écrites : on la lit, puis on repart
  de mémoire. Ratée même en la lisant, la suivante est plus simple. À partir de cinq notes, une erreur est pardonnée.
- **À l'oreille** : l'orchestre n'écrit plus que la première note de sa phrase, il faut trouver les autres en écoutant. On le choisit en pause
  ou au bilan, le jeu s'en souvient, et chaque façon a son record.
- Huit phrases sur douze rejouées de mémoire donnent un chapeau, le casque de studio. Les douze le font briller.
- De mémoire, on n'est pas au centième : le jugement est plus large (parfait à 90 ms, bien à 180, juste à 350).
- L'autre musicien ne joue jamais du même instrument que le joueur, pour ne pas confondre les deux : une trompette répond au sax, un sax à la
  trompette. Il joue à la même hauteur que lui.
- Les phrases s'inventent (`src/core/echo.ts`), sur les cinq notes qui sonnent bien avec la grille : des rythmes écrits à la main, une ligne
  qui avance par petits pas, un motif qui revient, une fin posée sur l'accord. Aucune n'est prise dans un morceau existant.
- Au micro, on répond avec son vrai instrument. La partie se réécoute et se garde comme les autres.

## Le riff

Dans le jeu libre, avec un orchestre. Le joueur invente une petite phrase et appuie sur Entrée : l'orchestre la répète en boucle, et il joue
par-dessus. C'est ce que fait une section de cuivres derrière un soliste.

- Le riff, c'est la dernière phrase jouée : une mesure de silence la sépare de ce qui précède. Il entre tout de suite, à sa place dans la mesure.
- Le jeu remet ses notes sur les temps, avec le balancement de l'orchestre (`src/core/riff.ts`). Un tour dure une, deux ou quatre mesures : ce
  que demande la phrase, plus le silence qu'on laisse avant d'appuyer.
- Quatre au plus. Chacun garde le son choisi quand on l'a joué, et sa place, à gauche ou à droite. Le joueur reste au milieu et devant : à force
  égale, 5 dB au-dessus d'un riff, un peu plus de 2 dB au-dessus de quatre.
- « Enlever », ou Retour arrière, retire le dernier. Changer d'orchestre les retire tous : ils vont avec son allure et ses accords.
- « Réécouter » et « Garder le son » les font entendre aussi. Au micro, tout marche pareil.
- Si le joueur a choisi Entrée ou Retour arrière pour jouer, ces touches ne commandent plus rien : il lui reste les deux boutons.

## Le dialogue

Dans le jeu libre, avec un orchestre. Le joueur invente une phrase et s'arrête ; l'autre musicien, une trompette ou un saxophone, lui répond
avec ce qu'il vient d'entendre. C'est la conversation des solistes de jazz, chacun son tour. Un interrupteur l'allume, éteint au départ.

- Il répond à l'idée du joueur (`src/core/reply.ts`) : la même, une ou deux marches plus haut ou plus bas, ou en miroir. Puis il lui donne
  une autre fin, posée sur l'accord du moment. La moitié de la phrase au plus change, et il ne la rejoue jamais telle quelle.
- D'une longue phrase, il reprend les huit derniers temps. D'une ou deux notes, il continue l'idée.
- Il invente avec les cinq notes qui sonnent bien avec la grille. Aucune phrase n'est prise dans un morceau existant.
- Il attend un vrai silence, un demi-temps environ, puis entre au même endroit de la mesure que la phrase.
- Le joueur a toujours la priorité. S'il rejoue, l'autre finit sa note et se tait ; s'il n'avait pas commencé, il attend la suite.
- Au micro, il finit sa phrase : sans casque, le micro l'entend aussi, et ses notes ne doivent pas passer pour celles du joueur.
- Il joue un peu à droite, comme dans un duo : 2 à 3 dB en dessous du joueur, 3 à 4 dB au-dessus de l'orchestre.
- Ses notes s'allument en jaune sur la feuille, celles du joueur en vert. « Réécouter » et « Garder le son » gardent toute la conversation.

## Improviser

Sur chaque morceau du jeu. Son orchestre joue le morceau entier, une fois, de l'introduction à la fin ; la page est blanche, et ce que joue
le joueur s'y écrit.

- En haut de la page, le nom de chaque accord, dans le ton du joueur et en do ré mi. Sur la portée, ses trois ou quatre notes, en gris, avec
  leurs doigtés dessous : celles du moment attendent sur la ligne de jeu, les suivantes arrivent (`src/core/chorus.ts`).
- Elles sont montrées dans l'octave la plus facile à faire. Si le joueur joue plus haut, elles y montent, mais seulement quand l'accord
  change : rien ne saute sous ses yeux.
- Rien n'est faux : une note de l'accord s'écrit en vert, une autre en noir, jamais en rouge. Ni score, ni rang, ni record.
- Au bilan, le nombre de notes, combien vont avec leur accord, et un conseil. Le solo se réécoute avec l'orchestre et se garde en fichier son.
- Un solo de seize notes au moins donne un chapeau, l'ampoule des bonnes idées, quelles que soient ces notes. Des solos sur cinq morceaux la
  font briller.
- **Garder le solo** le range dans « Mes partitions », avec les accords et l'orchestre du morceau. On peut alors le jouer, l'apprendre ou le
  travailler comme les autres, au saxophone ou à la trompette (`src/ui/soloRun.ts`).
- Sur la musique du joueur aussi, avec les accords que le jeu y a trouvés à l'oreille. Ce qu'on joue se range sur les vrais temps de la
  chanson, même quand elle ralentit, et le solo gardé reste posé sur elle. Une chanson ajoutée avant n'a pas d'accords, donc pas le bouton :
  la déposer à nouveau suffit.

## En duo

Un interrupteur sur la carte du morceau choisi (touche D). L'autre musicien joue l'air, et le joueur l'accompagne : chaque morceau a ainsi
deux parties à jouer, sans un écran de plus.

- L'autre musicien est celui de l'écho : une trompette pour le saxophoniste, un sax pour le trompettiste. Il se tient un peu sur le côté, et
  joue un peu moins fort que le joueur, pour que celui-ci s'entende.
- La deuxième voix s'écrit seule (`src/core/duo.ts`). Elle part et s'arrête avec chaque note de l'air, le plus souvent dessous, en tierces ou en
  sixtes, sur les notes des accords. Si l'accord change sous une note tenue, c'est elle qui bouge. Jamais la même note que l'air, ni sa voisine.
- Rien n'est tiré au sort : de toutes les lignes possibles, le jeu garde la meilleure d'après ces règles. C'est toujours la même, on peut
  donc l'apprendre.
- Elle se joue, s'apprend, se travaille et s'imprime comme l'air. Records et leçons sont à part ; les rangs et les chapeaux se gagnent avec
  l'une ou l'autre.
- Le rang B sur trois morceaux en duo donne un chapeau, la casquette à deux visières ; le rang S sur trois la fait briller. Les duos joués avant
  que ce chapeau existe comptent.
- La tournée, l'écho et l'improvisation ne changent pas.
- Sur la musique du joueur, la chanson garde l'air et aucun autre musicien ne vient. Le jeu écrit la deuxième voix sur l'air et les accords
  qu'il y a trouvés à l'oreille : elle ne vaut que ce qu'ils valent.
- Contrôle sur les 169 morceaux : plus de neuf notes sur dix en tierces ou en sixtes, et chacun se joue sans faute sur les claviers à six touches.
- **À confirmer à l'oreille** : aucun musicien ne l'a encore jugée.

## Changer d'orchestre

Une petite liste sur la carte du morceau choisi (touche O) : le même air, joué par un autre orchestre. Georgia en bossa, les Saints en funk.

- Sept orchestres : swing, bossa, manouche, Nouvelle-Orléans, soul, funk et house. Celui du morceau est toujours le premier de la liste.
- Les notes, les accords et le plan du morceau ne changent pas : début léger, arrêt, retour plus fort, fin nette. Seuls changent les
  instruments, les rythmes, la place des croches et la vitesse (`src/core/cover.ts`).
- Chaque orchestre a les vitesses où il est à l'aise. Le morceau garde la sienne si elle convient, sinon il prend la plus proche. Ses étoiles
  et sa durée suivent : plus lent, il devient plus facile.
- Les records sont à part, puisque la vitesse change. Les rangs, les médailles et les chapeaux se gagnent avec n'importe quel orchestre.
- On joue, apprend, travaille, improvise, imprime et joue en duo avec l'orchestre choisi. Le jeu s'en souvient, morceau par morceau.
- La tournée garde les orchestres d'origine. Les valses, les morceaux à cinq temps, les ragtimes et la musique du joueur gardent le leur.
- Contrôle : les 146 morceaux à quatre temps se jouent avec les sept orchestres. Mesuré sur dix d'entre eux, le joueur dépasse toujours
  l'orchestre de 3 à 7 dB, comme avec celui d'origine.
- **À confirmer à l'oreille** : personne n'a encore écouté ces versions.

## Imprimer la partition

Le jeu se joue au clavier ; la feuille sert au vrai instrument, sur un pupitre. Un petit bouton sur la carte du morceau choisi.

- Une page A4 comme chez un éditeur : quatre mesures par ligne, une nouvelle ligne à chaque partie du morceau, les mesures vides réunies en un
  seul silence. Les notes sont espacées d'après leur durée, sans suivre le swing : il s'entend, il ne s'écrit pas (`src/render/paper-layout.ts`).
- Mêmes notes gravées que dans le jeu, tout en noir (`src/render/paper.ts`). Dessous, les vrais doigtés : un rond par doigt, une barre pour la
  clé d'octave, un point pour le bis, et le nom des petites clés. À la trompette, trois pistons numérotés.
- Doigtés, noms des notes et accords se retirent d'un clic. Les lignes rapetissent un peu si cela évite une page presque vide.
- C'est le navigateur qui imprime ou qui fait le PDF : rien n'est envoyé.

## Après la partie

- Le bilan montre le morceau mesure par mesure : une colonne pleine et verte, tout y est juste ; plus elle est rouge, plus
  il y a de notes ratées. Il nomme le passage le plus dur et l'ouvre dans S'entraîner d'un clic.
- **S'entraîner** commence à 70 % de la vitesse et accélère après chaque tour sans faute, jusqu'à la vraie vitesse. « Tout » prend le morceau entier.
  Un tour raté ne ralentit rien. « Accélère » se coupe.
- **Réécouter** : le jeu garde chaque geste à son heure, sans micro. Il rejoue la partie telle quelle, fautes comprises, avec
  l'orchestre. **Garder le son** en fait un fichier WAV, calculé sur l'ordinateur du joueur : rien n'est envoyé.
- **Garder la vidéo** en fait un film mp4 à envoyer à un ami : 1280 × 720, 30 images par seconde, environ 12 Mo par minute : un morceau du jeu tient
  dans un message (18 Mo en moyenne, 22 au plus). On y voit la partition, les points, les touches enfoncées, puis une carte avec le rang. « Improviser » garde aussi ses solos.
  - Ce n'est pas une capture de l'écran : le jeu rejoue la partie sans un son et la dessine image par image, au plus vite. L'image tombe donc
    exactement sur le son, même si l'ordinateur est lent, et la taille de la fenêtre n'y change rien. `MediaRecorder`, essayé d'abord, décalait
    le son de 20 à 90 ms.
  - Le navigateur compresse (H.264, ou VP9 à défaut, avec un son AAC ou Opus) et le jeu range le tout dans le fichier (`src/core/mp4.ts`).
    Safari se trompe sur la durée des bouts de son et emballe la recette de l'AAC : le jeu lit la durée dans le son et déballe la recette.
    Quand le navigateur ne sait pas compresser, le bouton ne se montre pas.
  - Le film sort du jeu : sa carte de fin cite les auteurs des sons sous licence CC BY, et un test compare ces noms à `CREDITS.md`.
    Sur une chanson du joueur, le jeu rappelle de ne pas la mettre en ligne sans en avoir le droit.
- La salle réagit : applaudissements polis pour un D ou un E, une vraie salle pour un C ou un B, une ovation pour un A ou un S.

## Travailler une note

Le jeu retient, note par note, ce que le joueur réussit. La Tablature le montre, et fait travailler dans un vrai morceau la note qui échappe.

- Sous chaque note, une barre : la part réussie en vert, le reste en rouge, comme au bilan. Il faut l'avoir jouée trois fois. L'écran s'ouvre sur
  la note la plus fragile, et la fiche dit « Réussie 3 fois sur 10 ».
- Seules les parties de Jouer et de S'entraîner comptent, avec un poids plus fort pour les douze dernières fois (`src/core/mastery.ts`). Ni la
  démonstration, ni la réécoute, ni l'orchestre qui attend n'apprennent rien au jeu. Un joueur qui s'arrête au milieu d'un morceau n'a pas raté
  toutes les notes de la fin : la première seule compte.
- « Travailler cette note » ouvre S'entraîner sur quatre mesures au plus, où la note revient souvent et où le reste est facile
  (`src/core/drill.ts`). Le jeu cherche dans tous ses morceaux et en propose un autre à chaque clic, six en tout. « Quitter » ramène à la Tablature.
- Chaque façon de jouer a son compte, comme pour les records : sax ou trompette, avec ou sans souffle automatique, au clavier ou au micro.
- Rien ne baisse quand on ne joue pas, et rien ne sort de l'ordinateur.

## Technique

- TypeScript strict, Vite, Vitest, Canvas et Web Audio, sans moteur de jeu.
- `src/core` (doigtés, notation, jugement, score) ne touche jamais au navigateur et se teste seul.
- L'horloge audio est la seule référence de temps. La latence est compensée et réglable.
- Sons : échantillons libres retravaillés pour les sax, les trompettes et l'orchestre, le reste est calculé. La liste, les
  licences et les modifications sont dans [CREDITS.md](../CREDITS.md). Seul l'instrument choisi se charge.
- Les grandes images sont décompressées à l'avance, à côté du jeu, et gardées prêtes (`src/render/pictures.ts`) : un écran s'ouvre sans se figer.
  Le jeu calme ne montre qu'une image de chaque geste. Elles ont leurs petites planches, à refaire avec `tools/poses.py` quand on change un
  personnage ou un chapeau.
- Quand rien ne bouge, rien ne se redessine : un menu immobile ne fait pas travailler l'ordinateur.
- Au démarrage passent d'abord les lettres, puis l'écran titre et ses images, puis les sons, vingt fois plus lourds.
- Le jeu se télécharge sur GitHub, sans être mis en ligne : `Sax-Hero.zip`, à la racine, contient le jeu entier dans un seul fichier à
  ouvrir d'un double-clic, et les licences des sons et des polices. Il se refait pour une vraie nouvelle version, pas à chaque commit.

## Sécurité

- Le jeu n'a ni compte, ni serveur, ni secret. Records, partitions, musique et réglages restent dans le navigateur du joueur.
- La page ne charge que ses propres fichiers et ne peut rien envoyer ailleurs : c'est le navigateur qui l'interdit (`index.html`), même si
  une erreur se glissait un jour dans le code. Le fichier unique va plus loin : il ne lance que ses deux scripts, reconnus à leur empreinte
  (`tools/fichier-unique.mjs`). Les en-têtes du site sont dans `vercel.json`. Les essais tentent de sortir, et doivent échouer.
- Un fichier déposé vient de n'importe où : partition, MIDI, archive, morceau partagé. Les lecteurs (`src/core/xml.ts`, `musicxml.ts`, `midi.ts`,
  `tune.ts`, `src/ui/sheetFile.ts`) lisent d'un seul trait, ignorent les valeurs impossibles et refusent ce qui est démesuré, avec un message
  clair. `src/core/traps.test.ts` leur donne des fichiers faits exprès pour bloquer la page.
- Ce que le navigateur a gardé peut être abîmé : un rang, un record ou une partition impossibles sont ignorés, le reste s'ouvre.
- Le texte d'un fichier s'affiche comme du texte, jamais comme du code : pas de `innerHTML` dans le projet.
- Les outils : installés sans rien lancer (`.npmrc`), pris sur GitHub à leur numéro exact, et contrôlés chaque lundi (`securite.yml`).

## Musique

- Aucun morceau protégé, aucun enregistrement existant : tous les accompagnements sont les nôtres.
- Deux familles : des compositions à nous (soul, funk, disco, blues) et des airs célèbres libres de droits.
  Rangés du plus facile au plus difficile ; la liste est dans `src/songs/index.ts`. L'ordre et les étoiles viennent
  d'une mesure (`src/core/effort.ts` : notes, doigts qui bougent, contretemps, notes différentes), calée sur les
  onze premiers morceaux, dont la difficulté a été validée en jouant.
  **La difficulté des onze premiers est validée** : ne pas la changer, et s'en servir de repère pour les suivants.
  Les cinq suivants (joie, aurevoir, grace, glory, hongroise) plaisent aussi : les garder tels quels.
- Jazz : les grands standards publiés avant 1931, les airs traditionnels et nos compositions. Le thème entier d'abord,
  reconnaissable, puis un chœur écrit par nous. L'accueil s'ouvre sur les **grands classiques**, du plus connu au moins connu
  (`src/songs/famous.ts`) ; d'autres filtres montrent tout le jazz, et ce que Charlie Parker et John Coltrane ont enregistré. Leurs propres thèmes, comme *Blue Bossa*, sont protégés : jamais dans le jeu.
- **Créer** : comme dans osu!, chacun fait ses morceaux. Le joueur joue un air sur la batterie, le jeu écrit les notes et ajoute
  l'orchestre. Il corrige une note en cliquant dessus, avec les flèches, ou en jouant la bonne ; il peut rejouer un passage.
  Le morceau rejoint les autres (« À moi ») et se partage dans un petit fichier `.saxhero`, qui ne contient que les notes et les réglages.
  Un air protégé qu'on y joue reste chez le joueur : il n'entre jamais dans le jeu ni dans le dépôt.
- **Mes partitions** : pour ces morceaux-là, le joueur dépose son propre fichier MusicXML. Le jeu le transpose pour l'alto,
  lui invente un orchestre et des passages à travailler. L'orchestre suit le plan des classiques du jeu : début léger,
  silence avant le retour, final plus fort, fin nette. Un thème court se rejoue, de une à quatre fois. Le fichier reste dans son navigateur : rien n'est envoyé ni publié.
  Une page photographiée pour sax alto garde ses notes telles quelles. Un exemple est prêt pour essayer sans fichier.
  Un **fichier MIDI** s'ouvre aussi (`src/core/midi.ts`) : le jeu range les parties de la plus chantante à la moins chantante, remet les
  notes sur des figures lisibles, même jouées à la main, et retrouve la tonalité. Contrôle : les 169 morceaux du jeu, écrits en MIDI avec
  tout leur orchestre puis relus, reviennent avec leur mélodie note pour note.
- **Ta musique** : comme dans osu!, le joueur dépose une chanson à lui (.mp3, .m4a, .ogg, .flac, .wav) et joue par-dessus. Le jeu écoute le
  fichier dans le navigateur (`src/core/listen.ts`) : il trouve les temps un par un, la mesure, l'accord du disque et l'air, puis écrit la partition
  (`src/core/recorded.ts`). La musique ne change ni de ton ni de vitesse : c'est la partition qui suit ses vrais temps, même quand elle ralentit.
  Le joueur choisit peu, moyen ou toutes les notes, double ou divise la vitesse, décale le premier temps, corrige l'air note par note, ou
  le joue lui-même sur la chanson et le jeu l'écrit. S'entraîner ralentit la musique sans la rendre plus grave (`src/audio/stretch.ts`).
  Le fichier est gardé dans le navigateur (`src/ui/musicFiles.ts`), jamais envoyé ; un morceau partagé n'en contient que les notes et les
  temps, et le jeu redemande le même fichier à l'ami. L'oreille (`src/core/ear.ts`) pèse pour chaque note ce qui parle pour elle, ses
  harmoniques, et ce qui parle contre, tout ce qui sonne entre elles ; puis elle suit la voix, qui va par petits pas et garde son registre.
  Contrôle : sur 17 morceaux du jeu transformés en fichiers son, plus de neuf notes sur dix sont justes et à leur place. Sur une vraie chanson
  chantée, les temps et la mesure sont bons, et l'air suit la voix sept fois sur dix ; un peu moins de six quand l'orchestre joue aussi fort
  qu'elle. C'est pour cela qu'il se corrige.
- **Où se tient le soliste** (`src/core/places.ts`) : sur un disque en stéréo, chaque musicien a sa place entre la gauche et la droite. Le
  chanteur est presque toujours au milieu, et c'est là que le jeu écoute d'abord. Mais beaucoup de disques de jazz des années cinquante et
  soixante mettent le soliste tout d'un côté, et celui qui prend le relais, de l'autre. Les harmoniques de chaque note de l'air disent d'où
  elle vient. Si ce n'est pas clairement du milieu, le jeu réécoute tout sans préférer personne, trouve la place de chaque soliste et l'heure
  des relais, puis écoute une dernière fois de là. Le moindre doute profite au milieu : sur une vraie chanson, une guitare forte, tout à droite,
  faisait quitter la voix pendant un refrain entier. Contrôle sur vingt morceaux du jeu mis en scène de douze façons, avec ou sans écho : quand la
  voix est au milieu, rien ne change ; quand le soliste est sur un côté, ou que deux se relaient, le jeu trouve en moyenne 96 à 99 notes de
  l'air sur 100, au lieu de 61 à 97. Limites : un invité qui ne joue qu'un court passage sur le côté est écouté du milieu, et ces essais sont
  faits avec nos sons, pas avec un vrai disque de l'époque.
- **Les accords d'une chanson à soi** (`src/core/chordEar.ts`) : à chaque temps, le jeu mesure la force de chaque note dans quatre registres,
  de la basse à l'aigu, puis cherche la suite d'accords qui l'explique le mieux. Il l'a appris sur des sons dont on connaît chaque accord :
  les morceaux du jeu et d'autres versions, tous joués par l'ordinateur, jamais un disque. Contrôle sur des morceaux qu'il n'avait jamais
  entendus : la fondamentale est juste huit temps sur dix en jazz, neuf sur dix sur des suites simples. Sur de vrais disques, ce n'est pas
  mesuré. Les accords s'impriment avec la partition, et ils aident à choisir l'armure : juste 95 fois sur 100, au lieu de 90 avec l'air seul.
- **Baisser la voix** (`src/core/hush.ts`), comme au karaoké, pour prendre la place du chanteur. Le jeu sait où se tient le soliste. Entre
  170 Hz et 7 kHz, un filtre ne garde que ce qui sonne ailleurs. La basse et les cymbales passent telles quelles, et ce qui reste remonte un
  peu. Quand un autre soliste prend le relais, le filtre le suit. C'est un interrupteur sur la carte du morceau (touche O), gardé morceau
  par morceau. Il n'apparaît pas sur un disque en mono, où tout vient du même endroit, ni en duo, où c'est la voix qui joue l'air. Contrôle
  sur une vraie chanson dont on a les pistes séparées : la voix baisse de 12 dB, le reste de moins de 2, et la musique reste à l'heure à un
  échantillon près, même au ralenti. Limites : l'écho de la voix reste, et un instrument placé au même endroit qu'elle baisse avec elle.
- **Accords trouvés seuls** (`src/core/harmony.ts`) : pour un air sans grille (MIDI, morceau créé, partition sans accords), le jeu
  cherche la suite d'accords la plus probable, d'après les habitudes des grilles du jeu (`tools/apprendre-accords.mjs`). Avec un
  accompagnement à écouter, neuf temps sur dix retrouvent le bon accord ; avec le sax seul, un peu moins d'un sur deux : une autre grille, qui sonne avec l'air.
- Un champ « Chercher », à l'accueil, trouve un titre, un auteur, un musicien ou un style (« bossa », « valse »).
- L'orchestre s'écarte devant le sax : quand il tient une note, aucun accord ne joue sa voisine d'un demi-ton.
- Durée : d'une minute à une minute trente, pour avoir envie de recommencer.
- Chaque morceau note pourquoi il est libre en France et aux États-Unis ([droits.md](droits.md)).
- **Jeu libre** : le sax seul, ou avec l'orchestre qui tourne en boucle sur une de nos grilles (blues, bossa, ballade, manouche,
  funk, house). La grille s'affiche, avec cinq notes qui sonnent bien du début à la fin. On improvise : ni score, ni fausse note.
  Ce qu'on vient de jouer se réécoute avec le même orchestre et se garde en fichier : les deux dernières minutes et demie au plus.
- Quatre saxophones au choix, à l'accueil et dans Jeu libre : alto chantant, soprano rêveur, ténor feutré et canard.
  **L'alto chantant est celui de départ** : choix validé, ne pas le changer.

## Visuel

Une affiche de concert de jazz qui serait un jeu de rythme. Tout a été refait le 31 décembre 2026, à la demande de Louis, en
regardant les grands jeux du genre. Le héros est un canard saxophoniste, parce qu'une fausse note de sax s'appelle un canard.

- **Une encre par morceau.** Le décor est dans l'ombre, teinté d'une seule couleur franche ; le canard et la partition sont en
  pleine lumière. La même encre va aux boutons, à la pochette et au bilan. Les encres sont dans `src/render/inks.ts`, les autres
  couleurs dans `src/render/palette.ts`, seules sources.
- **Des lettres d'affiche** : Archivo très gras, en trois largeurs. Large pour les scores et le nom du jeu, normale pour les titres
  et les notes, serrée pour les longs titres. Le texte courant est en Archivo aussi. `tools/police-titres.py` les fabrique.
- **Aucun contour noir**, aucune bulle : des plaques penchées de neuf degrés pour ce qui se clique, des panneaux blancs pour ce qui se lit.

- **Rien ne bouge tout seul** : Louis avait mal à la tête. Le canard garde sa pose, le décor est immobile, et le public de
  canetons a été retiré : ne pas le remettre. « Animations », dans les réglages, rend le mouvement à qui le veut.
- **Une vraie partition**, noire sur blanc : les notes arrivent vers la ligne de jeu, avec leur nom et les touches à poser.
  La prochaine est en noir, les suivantes en gris. Vert : juste. Rouge : raté. Pas d'autre couleur sur la portée.
- **Les notes défilent** : Louis a comparé avec une partition fixe le 24 décembre 2026 et préfère le défilement. Il doit rester
  régulier : l'heure montrée à l'écran est lissée (`SteadyClock`), celle qui juge les notes ne l'est pas.
- **Partition fixe**, au choix dans les réglages, éteinte d'origine : les notes ne bougent plus, c'est la barre jaune qui avance.
  Au moins deux mesures par ligne ; derrière la barre, la ligne d'après s'écrit en gris, pour lire en avance.
- Un anneau monte et descend avec les doigts. Une fausse note fait « Couac ! ».
- **Les touches du bas** : dorée, à enfoncer ; verte, tenue à raison ; vert pâle, à lever pour la note qui s'annonce ; violette, de trop.
  Tant que la note suivante commence à peine (110 ms), les doigts de la précédente sont encore permis : qui ne se trompe pas ne voit jamais de violet.
- L'écran titre est le menu : Jouer, La tournée, Le concert, Jeu libre, puis les autres écrans en plus petit. Les flèches et Espace suffisent.
- Choix du morceau : à gauche la pochette du disque, dont les lettres se règlent sur le titre, avec les quatre façons de jouer ;
  à droite la liste. Le canard joue l'extrait.
- Bilan : la partition s'en va, le canard a la scène pour lui, et une lettre géante, de E à S, dit le rang.
- Pause : une bande de l'encre du morceau, d'un bord à l'autre.
- Première visite : quatre notes à jouer avec S, D et F, puis le premier morceau. Pas de texte à lire.
- Dièses et bémols sont tirés de Bravura.
- Juste et raté se distinguent aussi par la forme et par un mot, pas seulement par la couleur.
- Le sax de la tablature enfonce ses clés en même temps que le joueur.
