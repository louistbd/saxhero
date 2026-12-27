/** Ne refaire que ce qui a changé : un écran où rien ne bouge laisse l'ordinateur tranquille. */

/** Une image immobile est redessinée quand même de temps en temps, au cas où le navigateur l'aurait perdue. En millisecondes. */
const REFRESH = 1000;

/** Rend de quoi demander, à chaque image, s'il faut redessiner : vrai si une des choses montrées a changé. */
export function createStill(clock: () => number = () => performance.now()): (...shown: readonly unknown[]) => boolean {
  let before: string | undefined;
  let at = 0;
  return (...shown) => {
    const wanted = shown.join("|");
    const now = clock();
    if (wanted === before && now - at < REFRESH) return false;
    before = wanted;
    at = now;
    return true;
  };
}

/** Écrit un texte s'il change. Réécrire le même, soixante fois par seconde, ferait refaire la mise en page à certains navigateurs. */
export function write(el: Pick<HTMLElement, "textContent">, text: string): void {
  if (el.textContent !== text) el.textContent = text;
}
