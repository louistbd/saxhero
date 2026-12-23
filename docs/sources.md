# Sources

## Doigtés

- Tablature de référence : `@pepperhorn/fingering-components` 0.2.2 (npm, licence MIT),
  `fingerings/saxophone.json` : du si♭ grave au fa♯ aigu, doigtés principaux et alternatifs, dont
  l'auteur dit l'avoir contrôlée sur une tablature publiée. Recopiée dans `src/core/fingerings.test.ts`.
- Clés de l'aigu recoupées avec les descriptions de jazzfuel.com, learnsaxophone.com et noteatlas.org.
- Ajouté d'après la conception : si♭ avec G1 + D1 (la tablature cite G1 + D2, les deux existent).

**Ce que le modèle simplifie.** Le jeu prend le premier trou ouvert. Un vrai sax peut baisser,
étouffer ou faire canarder certaines combinaisons fautives. Les combinaisons de clés de paume
incomplètes sont une approximation. À confirmer par un saxophoniste.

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
- **Pas recoupé** : la fin de la deuxième phrase (« that number », do puis si♭ tenu) et la dernière phrase
  (la si♭ do la fa sol fa), hauteurs et durées, viennent de mémoire.

**À faire** : comparer les mesures 5 à 20 à une partition publiée, par exemple la version en do du recueil de
John Chambers sur [abcnotation.com](https://abcnotation.com/tunePage?a=trillian.mit.edu%2F%7Ejc%2Fmusic%2Fabc%2Fcontrib%2FTunes%2FWhenTheSaintsGoMarchingIn%2F0000).
Le second couplet est notre variation.

### Le Blues du velours bleu

Composition originale : pas de source.

## Mesures du son

`node tools/mesurer-son.mjs` rend le jeu hors ligne dans Chromium et contrôle attaques, justesse, tenue de
9 secondes, liaisons, saturation, équilibre et horloge. Il ne dit pas si c'est beau : ça se juge à l'oreille.
