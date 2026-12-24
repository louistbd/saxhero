import { describe, expect, it } from "vitest";
import { arrange } from "../audio/band";
import { compileScore, makeTimeline, parseChords } from "../core/notation";
import { HIGHEST_WRITTEN, LOWEST_WRITTEN } from "../core/pitch";
import { SONGS } from "./index";

/** Ces morceaux finissent dans un autre ton que celui de l'armure, ou dans un mode ancien. */
const ELSEWHERE = new Set(["cancan", "grace", "royalgarden", "deuxfenetres", "trottoir"]);

for (const song of SONGS)
  describe(song.title, () => {
    // compileScore échoue si une seule mesure n'a pas le bon nombre de temps.
    const score = compileScore(song);
    it("a des mesures justes et une case d'accords par mesure", () => {
      expect(score.ticks).toBe(score.measures.length * score.measures[0]!.ticks);
    });
    it("reste dans l'étendue de l'alto", () => {
      for (const n of score.notes) {
        expect(n.midi).toBeGreaterThanOrEqual(LOWEST_WRITTEN);
        expect(n.midi).toBeLessThanOrEqual(HIGHEST_WRITTEN);
      }
    });
    it("n'utilise que des accords connus", () => {
      for (const c of score.chords) expect(() => parseChords(c.symbol)).not.toThrow();
    });
    if (!ELSEWHERE.has(song.id)) it("finit sur l'accord de repos", () => {
      // Ton majeur de l'armure ou son relatif mineur, en son réel.
      const major = (((song.fifths * 7 + 3) % 12) + 12) % 12;
      const from = score.measures.at(-1)!.tick;
      const end = score.chords.filter((c) => c.tick >= from);
      expect(end.length).toBeGreaterThan(0);
      for (const c of end) expect([major, (major + 9) % 12], c.symbol).toContain(parseChords(c.symbol).root);
    });
    it("ne se tait jamais plus d'une seconde une fois que le sax est entré", () => {
      // Un sax qui se tait pendant une cassure : sans rien d'autre, on croit à une panne.
      const time = makeTimeline(score, 1);
      const heard = [...arrange(score), ...score.notes]
        .map((e) => ({ from: time.seconds(e.tick), to: time.seconds(e.tick + ("ticks" in e ? e.ticks : 0)) }))
        .filter((e) => e.to >= time.seconds(score.notes[0]!.tick)).sort((a, b) => a.from - b.from);
      let until = heard[0]!.to;
      for (const { from, to } of heard) {
        expect(from - until, `à ${until.toFixed(1)} s`).toBeLessThan(1.15);
        until = Math.max(until, to);
      }
    });
    it("a des sections qui couvrent tout le morceau sans trou", () => {
      let next = 1;
      for (const s of song.sections) {
        expect(s.from).toBe(next);
        next = s.to + 1;
      }
      expect(next - 1).toBe(score.measures.length);
    });
    it("dure autour d'une minute et a un orchestre qui joue jusqu'à la fin", () => {
      expect(makeTimeline(score, 1).duration).toBeGreaterThan(50);
      expect(makeTimeline(score, 1).duration).toBeLessThan(101);
      const events = arrange(score);
      expect(events.at(-1)!.tick).toBeGreaterThanOrEqual(score.measures.at(-1)!.tick);
      // Une hauteur absente arrête tout le son du jeu.
      for (const e of events) if (e.part !== "drums") expect(Number.isInteger(e.midi), `${e.part}, tic ${e.tick}`).toBe(true);
      for (const parts of [["bass", "ebass"], ["piano", "keys"], ["drums"]]) expect(events.filter((e) => parts.includes(e.part)).length).toBeGreaterThan(40);
    });
  });

it("les Saints n'utilisent que fa sol la si♭ do, sans octave", () => {
  const notes = compileScore(SONGS.find((s) => s.id === "saints")!).notes;
  expect([...new Set(notes.map((n) => n.midi))].sort()).toEqual([65, 67, 69, 70, 72]);
});

it("Lumière basse n'utilise que sol la si do, rarement plus vite qu'une note par demi-seconde", () => {
  const timeline = makeTimeline(compileScore(SONGS.find((s) => s.id === "lumiere")!), 1);
  expect([...new Set(timeline.score.notes.map((n) => n.midi))].sort()).toEqual([67, 69, 71, 72]);
  const quick = timeline.notes.filter((n, i) => (timeline.notes[i + 1]?.start ?? Infinity) - n.start < 0.5);
  expect(quick.length / timeline.notes.length).toBeLessThan(0.1);
});

it("Trottoir mouillé reste sans octave, de ré à do", () => {
  const notes = compileScore(SONGS.find((s) => s.id === "trottoir")!).notes.map((n) => n.midi);
  expect([Math.min(...notes), Math.max(...notes)]).toEqual([62, 72]);
});

it("les trois nouveaux morceaux durent entre 1 min 10 et 1 min 40, et leur mélodie repose sur les accords", () => {
  for (const id of ["lumiere", "trottoir", "facettes"]) {
    const score = compileScore(SONGS.find((s) => s.id === id)!);
    const { duration } = makeTimeline(score, 1);
    expect(duration, id).toBeGreaterThan(70);
    expect(duration, id).toBeLessThan(100);
    // Les notes longues appartiennent à l'accord, ou en sont la neuvième, la sixte ou la quarte sur un accord mineur.
    for (const n of score.notes.filter((x) => x.ticks >= 72)) {
      const chord = parseChords(score.chords.findLast((c) => c.tick <= n.tick)!.symbol);
      const interval = (((n.midi - 9 - chord.root) % 12) + 12) % 12;
      const allowed = [...chord.intervals.map((i) => i % 12), 2, 9, ...(chord.intervals[1] === 3 ? [5] : [])];
      expect(allowed, `${id}, mesure ${n.tick / 192 + 1} : ${interval}`).toContain(interval);
    }
  }
});
