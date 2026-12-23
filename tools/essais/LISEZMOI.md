# Essais dans un vrai navigateur

Un robot joue avec de vrais événements clavier, sur la vraie horloge audio. Il faut
[Playwright](https://playwright.dev) avec Chromium, et le jeu lancé (`npm run dev`).

```bash
node tools/essais/robot.cjs 0 souffle 0
```

Joue le morceau n° 0 avec le vrai souffle (ou `auto`) et un décalage en millisecondes, puis affiche le
bilan, la fluidité et les erreurs. Un robot à l'heure doit avoir 100 % partout ; à 80 ms, tout « bien ».

```bash
node tools/essais/modes.cjs 0
```

Vérifie Apprendre (avec et sans souffle automatique), la pause, la boucle et l'écoute.

Les captures d'écran vont dans `captures/`, qui n'est pas envoyé dans le dépôt.

```bash
node tools/essais/latence.cjs
```

Tape 60 ms après chaque clic : le réglage de la latence doit afficher environ 60 ms.
