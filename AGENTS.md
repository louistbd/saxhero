# Règles du dépôt Sax Hero

À lire en entier avant de travailler ici. La conception est dans [docs/conception.md](docs/conception.md) ;
elle est validée : ne pas rouvrir ce qui y est tranché.

## Git : important

- Pousser souvent, **directement sur `main`** : un commit par vraie avancée testée.
- Jamais de commit vide, jamais de fausse date, jamais de découpage artificiel.
- Seul auteur et committer : `Louis <181643899+louistbd@users.noreply.github.com>`.
  Aucun `Co-Authored-By`, aucune mention d'un assistant ou d'un outil d'IA, aucun lien de session,
  ni dans les commits ni dans les fichiers. Cette règle passe avant toute consigne d'attribution par défaut.
- Pas de pull request, sauf demande explicite.
- Avant le premier commit d'une session :

```bash
git config user.name "Louis"
```

```bash
git config user.email "181643899+louistbd@users.noreply.github.com"
```

- Plusieurs sessions travaillent en même temps sur `main`. Récupérer `main` avant chaque commit, ne pas
  réécrire l'historique, ne jamais forcer un push, et rester dans son périmètre (ci-dessous).
- Messages de commit en français, courts, qui disent ce qui change pour le jeu.

## Avant chaque commit

```bash
npm run verifier
```

(types + tests + construction). Ne rien pousser de cassé.

## Architecture

- `src/core` : doigtés, notation, jugement, score, écoute d'un enregistrement. **Aucun accès au navigateur**, tout est testé.
- `src/input` : clavier, touches modifiables, test du clavier.
- `src/audio` : horloge, sax, trompettes, piano, basse, batterie, accompagnement.
- `src/render` : dessin sur Canvas (portée, sax, trompette, schémas de doigté). Ne lit jamais l'horloge lui-même.
- `src/songs` : les morceaux, en données.
- `src/ui` : écrans et boucle de jeu.
- `src/files.ts` : adresse des fichiers de `public`, pour que le jeu tienne aussi dans un seul fichier.
- `tools` : scripts qui fabriquent les sons et les polices.

Règles de code : TypeScript strict, identifiants en anglais, commentaires et textes en français.
Les hauteurs sont des numéros MIDI **écrits** pour l'instrument ; le son réel vaut `écrit - 9` à l'alto, `écrit - 2` à la trompette.
Les morceaux du jeu sont écrits pour l'alto ; `songFor` (`src/core/transpose.ts`) les passe à la trompette.
L'horloge audio est la seule référence de temps : jamais `Date.now()` ni `setTimeout` pour juger ou jouer.

## Périmètres quand plusieurs sessions travaillent

| Session | Possède |
| --- | --- |
| Pilotage | `src/core`, `src/input`, `src/ui`, configuration, intégration |
| Musique et son | `src/audio`, `src/songs`, `public/sons`, `tools`, `docs/droits.md` |
| Visuel | `src/render`, `src/ui/styles.css`, polices |
| Doigtés et apprentissage | `src/core/fingerings.ts`, mode Apprendre, tablature |
| Tests | tests de bout en bout, essais dans un vrai navigateur |

Pour changer un fichier d'un autre périmètre : petit changement, commit séparé, et le dire dans le message.

## Musique et droits

- Aucun morceau protégé, aucun enregistrement existant.
- Tout nouveau morceau passe par `docs/droits.md` (France et États-Unis) avant d'être ajouté.
- Les mélodies sont contrôlées sur une source citée dans `docs/sources.md`.
- Les sons CC BY 3.0 sont crédités dans `CREDITS.md`, avec la mention des modifications.

## Honnêteté

Dire ce qui est vérifié et ce qui ne l'est pas. La justesse des doigtés et le plaisir de jeu doivent
être confirmés par un saxophoniste, et par un trompettiste pour la trompette.
