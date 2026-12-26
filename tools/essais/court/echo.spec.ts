/** « L'écho » : l'orchestre joue une phrase, le joueur la rejoue. */
import { expect, ouvrir, test } from "../aides";

test("la phrase vient d'un autre instrument, à la hauteur de celui du joueur", async ({ page }) => {
  await ouvrir(page);
  await page.getByRole("button", { name: "Jeu libre" }).click();
  await page.waitForFunction(() => !!window.saxhero);
  const notes = await page.evaluate(async () => {
    const { audio } = window.saxhero.app;
    await audio.loadVoice("trompette");
    /** Un la écrit d'une seconde. Rend sa hauteur et la part de ses huit premières harmoniques. */
    const jouer = async (voice?: string) => {
      const sounds = [{ at: 0, breath: 1, pitch: 69 }, { at: 1, breath: 0, pitch: 69 }];
      const fichier = await audio.recordTake({ bands: [], takes: [{ sounds, zero: 0.2, ...(voice ? { voice } : {}) }], seconds: 1.5 });
      const octets = await fichier.arrayBuffer();
      const debit = new DataView(octets).getUint32(24, true);
      const gauche = Float32Array.from(new Int16Array(octets, 44).filter((_, i) => i % 2 === 0), (x) => x / 32768);
      const de = Math.round(0.7 * debit), long = Math.round(0.12 * debit);
      const force = (hertz: number): number => {
        let [a, b] = [0, 0];
        for (let i = 0; i < long; i++) {
          const x = (2 * Math.PI * hertz * i) / debit, w = gauche[de + i]! * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / long));
          a += w * Math.cos(x);
          b += w * Math.sin(x);
        }
        return Math.hypot(a, b);
      };
      let hauteur = 0;
      for (let h = 200, mieux = 0; h < 340; h += 0.5) { const f = force(h) + force(2 * h) + force(3 * h); if (f > mieux) [mieux, hauteur] = [f, h]; }
      const harmoniques = [1, 2, 3, 4, 5, 6, 7, 8].map((k) => force(k * hauteur));
      const total = harmoniques.reduce((s, x) => s + x);
      return { hauteur, couleur: harmoniques.map((x) => x / total) };
    };
    return { joueur: await jouer(), pareil: await jouer(), autre: await jouer("trompette") };
  });
  // Un la écrit pour l'alto s'entend do : 261,6 Hz.
  for (const { hauteur } of Object.values(notes)) expect(Math.abs(hauteur - 261.6)).toBeLessThan(3);
  const ecart = (a: number[], b: number[]): number => a.reduce((s, x, i) => s + Math.abs(x - b[i]!), 0);
  const [pareil, autre] = [ecart(notes.joueur.couleur, notes.pareil.couleur), ecart(notes.joueur.couleur, notes.autre.couleur)];
  expect(pareil).toBeLessThan(0.03);
  expect(autre).toBeGreaterThan(5 * Math.max(pareil, 0.02));
});
