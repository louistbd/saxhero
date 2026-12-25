# Essais dans un vrai navigateur

Un robot joue avec des événements clavier, sur la vraie horloge audio, et lit le bilan comme un joueur.
Les commandes lancent elles-mêmes le jeu et le site construit.

```bash
npm run essais
```

Les essais courts (`court/`), environ deux minutes : partie juste, en retard, mauvais doigté, les trois modes, le parcours d'Apprendre,
pause, réglages gardés, sons absents, latence, focus perdu, touches fantômes, petits écrans, musique du joueur, site construit.
Ils jouent un morceau d'essai de 10 notes : changer les vrais morceaux ne les casse pas.

```bash
npm run essais:entiers
```

Tous les vrais morceaux en entier et une longue séance (`entiers/`), plus d'une heure, avec la fluidité mesurée. `PARTITION=fixe` les joue en partition fixe.
La barre jaune de la partition fixe se contrôle seule, sur tous les morceaux, en six minutes : `npm run essais:entiers -- barre` ne suffit pas (tout `entiers/` partirait), il faut `npx playwright test -c tools/essais entiers/barre`.

Pour un seul essai, ajouter `-- -g "mauvais doigté"`.

## Navigateurs

Chromium par défaut ; `NAVIGATEUR=firefox npm run essais` ou `NAVIGATEUR=webkit` (Safari) sinon. Si le navigateur
manque : `npx playwright install firefox`. GitHub lance les essais courts dans les trois à chaque envoi sur `main`
(`.github/workflows/verification.yml`), et dans Safari sur un vrai Mac chaque nuit (`safari-mac.yml`).

Sous Linux, WebKit dessine sans carte graphique, à une vingtaine d'images par seconde : sa fluidité ne dit rien de
celle d'un vrai Safari. Les mesures (fluidité, horloge du son, poids du site) s'affichent en tête du résultat sur GitHub.

## En cas d'échec

Les captures d'écran sont dans `captures/essais/` (pas envoyé dans le dépôt). Un essai qui échoue ne se désactive pas :
on corrige le jeu, ou l'essai s'il se trompe.

Ces essais ne remplacent pas un vrai clavier, un casque Bluetooth, ni l'oreille d'un saxophoniste.
