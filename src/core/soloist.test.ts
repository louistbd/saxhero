import { describe, expect, it } from "vitest";
import { SONGS } from "../songs";
import { primaryFingering, soundingPitch } from "./fingerings";
import type { Fingering, Key } from "./keys";
import { compileScore, makeTimeline, type TimedNote } from "./notation";
import { Soloist, type Sounding } from "./soloist";

const SI = 71, LA = 69, SOL = 67, RIEN = 73;
const note = (index: number, midi: number, start: number, end: number): TimedNote => ({ index, midi, start, end }) as TimedNote;

/** Fait passer le temps et relève les changements. */
function play(notes: readonly TimedNote[], hands: (t: number) => number, until: number, patience?: number): (Sounding & { at: number })[] {
  const solo = new Soloist(notes, patience);
  const heard: (Sounding & { at: number })[] = [];
  for (let i = 0; i <= until * 200; i++) {
    const t = i / 200;
    const s = solo.at(t, { breath: 0, pitch: hands(t) }, hands(t) === RIEN);
    const last = heard.at(-1);
    if (s.breath !== (last?.breath ?? 0) || (s.breath && s.pitch !== last?.pitch)) heard.push({ ...s, at: t });
  }
  return heard;
}
const line = (h: (Sounding & { at: number })[]): string => h.map((s) => `${s.breath ? s.pitch + (s.wrong ? "!" : "") : "-"}@${s.at.toFixed(2)}`).join(" ");
const two = [note(0, SI, 0.5, 1), note(1, LA, 1, 1.5)];

describe("le soliste", () => {
  it("attaque sur le temps quand les doigts sont en avance, sans couper la note d'avant", () => {
    expect(line(play(two, (t) => (t < 0.4 ? RIEN : t < 0.85 ? SI : LA), 2))).toBe("71@0.50 69@1.00 -@1.50");
  });
  it("attend des doigts en retard en prolongeant la note d'avant", () => {
    expect(line(play(two, (t) => (t < 1.08 ? SI : LA), 2))).toBe("71@0.50 69@1.08 -@1.50");
  });
  it("ignore les hauteurs de passage pendant que les doigts bougent", () => {
    expect(line(play(two, (t) => (t < 0.98 ? SI : t < 1.02 ? RIEN : t < 1.05 ? SOL : LA), 2))).toBe("71@0.50 69@1.05 -@1.50");
  });
  it("joue la fausse note quand le mauvais doigté est vraiment posé", () => {
    expect(line(play([note(0, SI, 0.5, 1.5)], () => SOL, 2))).toBe("67!@0.62 -@1.50");
  });
  it("se tait plus longtemps, si on le lui demande, tant que les doigts sont encore sur la note d'avant", () => {
    const late = (t: number): number => (t < 1.3 ? SI : LA);
    expect(line(play(two, late, 2))).toBe("71@0.50 71!@1.12 69@1.30 -@1.50");
    expect(line(play(two, late, 2, 0.35))).toBe("71@0.50 -@1.12 69@1.30 -@1.50");
    // D'autres doigts ne sont pas en retard : ils se trompent, et ça s'entend aussi vite.
    expect(line(play(two, (t) => (t < 0.9 ? SI : SOL), 2, 0.35))).toBe("71@0.50 67!@1.12 -@1.50");
  });
  it("se tait mains levées, sauf si le do♯ est attendu", () => {
    expect(line(play([note(0, SI, 0.5, 1)], () => RIEN, 2))).toBe("");
    expect(line(play([note(0, RIEN, 0.5, 1)], () => RIEN, 2))).toBe("73@0.50 -@1.00");
  });
  it("sépare deux notes pareilles", () => {
    expect(line(play([note(0, SI, 0.5, 1), note(1, SI, 1, 1.5)], () => SI, 2))).toBe("71@0.50 -@0.95 71@1.00 -@1.50");
  });
  it("joue la note attendue quand un clavier plein ne peut pas dire toutes les touches", () => {
    const solo = new Soloist([note(0, 62, 0.5, 1), note(1, 74, 1, 1.5), note(2, SOL, 1.5, 2)]);
    const full = { breath: 0, pitch: 62, beyond: [60, 74] };
    expect([0.6, 1.1].map((t) => solo.at(t, full, false).pitch)).toEqual([62, 74]);
    // Un sol n'a que trois touches : là, on voit bien que c'est faux.
    expect(solo.at(1.55, full, false)).toMatchObject({ pitch: 74 });
    expect(solo.at(1.7, full, false)).toMatchObject({ pitch: 62, wrong: true });
  });
  // Un test par morceau : tous ensemble, ils finissaient par dépasser le délai d'un test.
  it.each(SONGS.map((song) => [song.title, song] as const))("ne laisse aucun bruit parasite avec des doigts humains : %s", (_, song) => {
    for (const early of [0, -0.04, 0.05]) {
      const { notes } = makeTimeline(compileScore(song), 1);
      let seed = 7;
      const random = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5;
      const moves: { t: number; key: Key; down: boolean }[] = [];
      let held: Fingering = new Set();
      for (const n of notes) {
        const want = primaryFingering(n.midi);
        const at = n.start + early + random() * 0.04;
        for (const key of want) if (!held.has(key)) moves.push({ t: at + random() * 0.04, key, down: true });
        for (const key of held) if (!want.has(key)) moves.push({ t: at + random() * 0.04, key, down: false });
        held = want;
      }
      moves.sort((a, b) => a.t - b.t);
      const keys = new Set<Key>();
      let m = 0;
      const heard = play(notes, (t) => {
        for (; m < moves.length && moves[m]!.t <= t; m++) moves[m]!.down ? keys.add(moves[m]!.key) : keys.delete(moves[m]!.key);
        return soundingPitch(keys);
      }, notes.at(-1)!.end + 0.2);
      expect(heard.filter((s) => s.wrong), song.title).toEqual([]);
      // Un son par note, jamais plus.
      expect(heard.filter((s) => s.breath).length, song.title).toBeLessThanOrEqual(notes.length);
      expect(heard.filter((s) => s.breath).length, song.title).toBeGreaterThan(notes.length * 0.97);
    }
  });
});
