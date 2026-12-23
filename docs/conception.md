# Sax Hero : conception

Nom provisoire. Ce document décrit ce qui est décidé. Les valeurs « à régler » se règlent en jouant.

## Le but

Le premier vrai jeu de rythme pour saxophonistes, dans le navigateur. On joue du saxophone avec le
clavier de l'ordinateur et les **vrais doigtés**. Une partition défile, il faut jouer les bonnes notes
au bon moment, sur un accompagnement jazz. C'est l'idée de Trombone Champ, en réaliste. On doit pouvoir
apprendre les notes, s'entraîner, ou juste s'amuser.

## Principes

- Ordinateur uniquement, sans compte. Interface en français, notes en do ré mi.
- Saxophone alto en mi♭ : le son réel est 9 demi-tons **sous** la note écrite.
- Les doigts choisissent la note, la touche souffle la déclenche. En mode débutant, le souffle est automatique.
- Un mauvais doigté produit la mauvaise note, comme sur un vrai sax.
- Trois modes : **Apprendre** (note par note, le jeu attend), **S'entraîner** (ralenti, passage en boucle),
  **Jouer** (score, série).
- Le jeu note la justesse et le rythme.
- Trois morceaux très soignés d'abord. On vérifie que c'est amusant avant d'en ajouter.

## Le clavier

Position physique des touches (`event.code`), donc indépendante de la disposition. Lettres AZERTY :

| Doigt | Clé du sax | Touche | `event.code` |
| --- | --- | --- | --- |
| Index gauche | G1 (si) | F | KeyF |
| Index gauche | G1 + bis (si♭) | G | KeyG |
| Majeur gauche | G2 | D | KeyD |
| Annulaire gauche | G3 | S | KeyS |
| Auriculaire gauche | sol♯ | Q | KeyA |
| Auriculaire gauche | do♯ grave | A | KeyQ |
| Auriculaire gauche | si grave | W | KeyZ |
| Auriculaire gauche | si♭ grave | < | IntlBackslash (Backquote sur certains Mac) |
| Pouce gauche | octave | C ou V | KeyC, KeyV |
| Paume gauche | ré aigu | R | KeyR |
| Paume gauche | mi♭ aigu | E | KeyE |
| Paume gauche | fa aigu | Z | KeyW |
| Index gauche | fa « fourche » | T | KeyT |
| Index droit | D1 | J | KeyJ |
| Majeur droit | D2 | K | KeyK |
| Annulaire droit | D3 | L | KeyL |
| Auriculaire droit | mi♭ | M | Semicolon |
| Auriculaire droit | do grave | ù | Quote |
| Côté droit | si♭ | U | KeyU |
| Côté droit | do | Y | KeyY |
| Côté droit | mi aigu | I | KeyI |
| Annulaire droit | fa♯ aigu | O | KeyO |
| Annulaire droit | fa♯ de trille | : | Period |
| Pouce droit | **souffle** | Espace | Space |

Sur un vrai sax, l'index couvre G1 et bis ensemble : la touche G appuie donc sur les deux.
Toutes les touches sont modifiables. Un test du clavier au démarrage vérifie que l'ordinateur accepte
assez de touches à la fois (jusqu'à 9) et propose une solution sinon.

## Les doigtés

G = main gauche, D = main droite, 1 = index, 2 = majeur, 3 = annulaire.

- Do♯ : rien. Do : G2. Si : G1. La : G1+2. Sol : G1+2+3. Sol♯ : sol + clé de sol♯.
- Si♭ : G1+2 + clé de côté, ou G1 + bis, ou G1 + D1 (ou D2).
- Fa : sol + D1. Fa♯ : sol + D2. Mi : sol + D1+2. Ré : sol + D1+2+3. Mi♭ : ré + clé de mi♭.
- Do grave : ré + clé de do. Do♯, si et si♭ graves : do grave + leur clé (la clé de do est facultative,
  le mécanisme la ferme sur la plupart des instruments).
- À partir du ré médium : mêmes doigtés avec l'octave. Au-dessus du do♯ aigu : octave + clés de paume.

Le jeu ne compare pas une liste : il **simule la colonne d'air** (premier trou ouvert en partant du bec).
Toute combinaison produit donc une note, et les doigtés alternatifs réels marchent d'eux-mêmes. La table
des doigtés publiés sert de référence aux tests. Voir [sources.md](sources.md).

## Le jugement

- Le début d'une note est le plus tardif de deux instants : le souffle et l'arrivée du bon doigté.
- On peut lier deux notes différentes sans recouper le souffle. Répéter la même note demande un nouveau souffle.
- Parfait à 55 ms, bien à 110 ms, juste à 170 ms, resserré pour les notes courtes.
- Tenir la note compte pour la moitié des points.
- Un souffle sans note correspondante est un couac : il casse la série.

## Technique

- TypeScript strict, Vite, Vitest, Canvas et Web Audio, sans moteur de jeu.
- `src/core` (doigtés, notation, jugement, score) ne touche jamais au navigateur et se teste seul.
- L'horloge audio est la seule référence de temps. La latence est compensée et réglable.
- Sons : `tonejs-instrument-saxophone-mp3` et `tonejs-instrument-piano-mp3` (CC BY 3.0), retravaillés.
  Basse et batterie synthétisées.

## Musique

- Aucun morceau protégé, aucun enregistrement existant : tous les accompagnements sont les nôtres.
- Facile : When the Saints Go Marching In. Moyen : un blues original de 12 mesures.
  Difficile : The Entertainer (Scott Joplin, 1902).
- Chaque morceau note pourquoi il est libre en France et aux États-Unis ([droits.md](droits.md)).

## Visuel

L'intérieur d'un étui de saxophone : velours bleu roi, laiton, touches en nacre.

- Couleurs : velours `#1B2F86`, nuit `#0C1440`, laiton `#D9A441`, reflet `#F6D98A`, nacre `#F3EEE6`,
  vert-de-gris `#58C2A4` (réussi), feutre rouge `#E4574B` (raté).
- Lettres : Sansita Swashed pour les titres, comme une gravure sur un pavillon ; Alegreya Sans pour le reste.
- La difficulté se lit comme une force d'anche : 2, 2½, 3.
- Le sax est couché dans son étui : main gauche à gauche, main droite à droite, comme sur le clavier.
- La partition défile sur une vraie portée. Chaque note porte son nom et son schéma de doigté.
- Un repère montre la note que je joue. Sur l'accueil, on joue librement tout de suite.
