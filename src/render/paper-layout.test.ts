import { describe, expect, it } from "vitest";
import { compileScore, TICKS, type SongSource } from "../core/notation";
import { songFor } from "../core/transpose";
import { SONGS } from "../songs";
import { fitPages, layPaper, type PaperLine } from "./paper-layout";
import { layoutStaff } from "./staff-layout";

/** Une ligne de la feuille, en interlignes : la première porte aussi le chiffrage de la mesure. */
const ROOM = { first: 94, others: 97 };
const FOUR = "E4:4 E4:4 E4:4 E4:4";
const song = (bars: readonly string[], sections: SongSource["sections"], more: Partial<SongSource> = {}): SongSource => ({
  id: "essai", title: "Essai", credit: "", level: "Facile", mood: "", preview: { from: 1, to: 1 }, reed: "2", bpm: 120, beats: 4, beatUnit: 4, swing: 0.5, fifths: 0,
  melody: bars.join(" | "), chords: bars.map(() => "C").join(" | "), sections, style: "swing", ...more,
});
const lay = (bars: readonly string[], sections: SongSource["sections"], more?: Partial<SongSource>) => layPaper(compileScore(song(bars, sections, more)), ROOM);
const all = (count: number, bar = FOUR): string[] => Array.from({ length: count }, () => bar);
/** Les mesures de chaque ligne, à partir de 1 ; « 3×4 » : quatre mesures vides réunies. */
const read = (lines: readonly PaperLine[]): string[] =>
  lines.map((l) => `${l.section ? `${l.section} : ` : ""}${l.bars.map((b) => `${b.measure + 1}${b.count > 1 ? `×${b.count}` : ""}`).join(" ")}`);

describe("les lignes de la feuille", () => {
  it("chaque partie commence une ligne, et une ligne a quatre mesures", () => {
    const { lines } = lay(all(10), [{ name: "Introduction", from: 1, to: 2 }, { name: "Thème", from: 3, to: 10 }]);
    expect(read(lines)).toEqual(["Introduction : 1 2", "Thème : 3 4 5 6", "7 8 9 10"]);
  });

  it("une mesure seule à la fin d'une partie rejoint la ligne d'avant", () => {
    const { lines } = lay(all(14), [{ name: "Thème", from: 1, to: 9 }, { name: "Final", from: 10, to: 14 }]);
    expect(read(lines)).toEqual(["Thème : 1 2 3 4", "5 6 7 8 9", "Final : 10 11 12 13 14"]);
  });

  it("des mesures vides qui se suivent se réunissent, comme sur une vraie partie de saxophone", () => {
    const { lines } = lay(["r:1", "r:1", "r:1", "r:2. E4:4", FOUR, "r:1", FOUR, FOUR], [{ name: "Introduction", from: 1, to: 4 }, { name: "Thème", from: 5, to: 8 }]);
    expect(read(lines)).toEqual(["Introduction : 1×3 4", "Thème : 5 6 7 8"]);
  });

  it("une partie entière de silence ne se mélange pas à la suivante", () => {
    const { lines } = lay(["r:1", "r:1", "r:1", "r:1", ...all(4)], [{ name: "Introduction", from: 1, to: 2 }, { name: "Solo", from: 3, to: 4 }, { name: "Thème", from: 5, to: 8 }]);
    expect(read(lines)).toEqual(["Introduction : 1×2", "Solo : 3×2", "Thème : 5 6 7 8"]);
  });

  it("trop de notes pour quatre mesures : la ligne se coupe en deux", () => {
    const fast = "E4:16 F4:16 G4:16 A4:16 E4:16 F4:16 G4:16 A4:16 E4:16 F4:16 G4:16 A4:16 E4:16 F4:16 G4:16 A4:16";
    expect(read(lay(all(4, fast), [{ name: "Thème", from: 1, to: 4 }]).lines)).toEqual(["Thème : 1 2", "3 4"]);
  });
});

describe("la place des notes sur la feuille", () => {
  it("les croches sont à égale distance, même quand l'orchestre balance", () => {
    const { timeline } = lay(all(4, "E4:8 E4:8 E4:8 E4:8 E4:8 E4:8 E4:8 E4:8"), [{ name: "Thème", from: 1, to: 4 }], { swing: 0.66 });
    const gaps = timeline.notes.slice(1, 8).map((n, i) => n.start - timeline.notes[i]!.start);
    for (const g of gaps) expect(g).toBeCloseTo(gaps[0]!, 6);
  });

  it("une ronde prend plus de place qu'une croche, mais pas huit fois plus", () => {
    const { lines } = lay(["E4:1", "E4:8 E4:8 E4:8 E4:8 E4:8 E4:8 E4:8 E4:8", FOUR, FOUR], [{ name: "Thème", from: 1, to: 4 }]);
    const [whole, eighths] = [lines[0]!.bars[1]!.x - lines[0]!.bars[0]!.x, lines[0]!.bars[2]!.x - lines[0]!.bars[1]!.x];
    expect(eighths).toBeGreaterThan(whole * 1.4);
    expect(eighths).toBeLessThan(whole * 3);
  });

  it("un accord au milieu d'une ronde se place au milieu", () => {
    const { timeline } = lay(["E4:1", ...all(3)], [{ name: "Thème", from: 1, to: 4 }]);
    const [start, middle, end] = [0, 2, 4].map((beat) => timeline.seconds(beat * TICKS - (beat === 4 ? 1e-6 : 0)));
    expect(middle! - start!).toBeCloseTo((end! - start!) / 2, 3);
  });

  it("le silence d'une mesure entière reste au milieu de sa mesure, même au bout d'une ligne", () => {
    const { lines, timeline } = lay([FOUR, FOUR, FOUR, "r:1", ...all(4)], [{ name: "Thème", from: 1, to: 8 }]);
    const rest = layoutStaff(timeline, 1, 1).glyphs.find((g) => g.symbol.kind === "rest")!;
    const { x } = lines[0]!.bars[3]!;
    expect(rest.x).toBeCloseTo((x + lines[0]!.end) / 2, 3);
  });

  it("une ligne pleine va jusqu'au bout ; une ligne courte ne s'étire pas", () => {
    const { lines } = lay(all(6), [{ name: "Thème", from: 1, to: 6 }]);
    expect(lines[0]!.end).toBeCloseTo(ROOM.first, 6);
    expect(lines[1]!.end).toBeGreaterThan(ROOM.others * 0.35);
    expect(lines[1]!.end).toBeLessThan(ROOM.others * 0.7);
  });
});

describe("tous les morceaux du jeu, au saxophone et à la trompette", () => {
  for (const player of ["sax", "trompette"] as const) it(`${player} : toutes les mesures, une seule fois, et des notes qui ne se touchent pas`, () => {
    for (const source of SONGS) {
      const score = compileScore(songFor(source, player));
      const { lines, timeline } = layPaper(score, ROOM);
      const bars = lines.flatMap((l) => l.bars);
      let next = 0;
      for (const b of bars) {
        expect(b.measure, source.title).toBe(next);
        next += b.count;
      }
      expect(next, source.title).toBe(score.measures.length);
      lines.forEach((l, i) => {
        const width = i ? ROOM.others : ROOM.first;
        expect(l.end, `${source.title}, ligne ${i + 1}`).toBeLessThanOrEqual(width + 1e-6);
        expect(l.bars.length).toBeLessThanOrEqual(5);
        const [from, to] = [l.bars[0]!.measure, l.bars.at(-1)!.measure + l.bars.at(-1)!.count];
        const notes = score.notes.filter((n) => n.measure >= from && n.measure < to).map((n) => timeline.notes[n.index]!.start - l.from);
        notes.forEach((x, k) => {
          expect(x, `${source.title}, ligne ${i + 1} : une note avant la marge`).toBeGreaterThanOrEqual(-1e-6);
          if (k) expect(x - notes[k - 1]!, `${source.title}, ligne ${i + 1} : deux notes trop près`).toBeGreaterThanOrEqual(1.7);
          expect(l.end - x, `${source.title}, ligne ${i + 1} : une note contre la fin`).toBeGreaterThanOrEqual(1.5);
        });
      });
    }
  });
});

describe("la taille des lignes sur les pages", () => {
  const page = { height: 270, between: 2, around: () => ({ header: 30, footer: 5 }) };
  it("garde la vraie taille quand tout tient déjà sur le même nombre de pages", () => {
    expect(fitPages([40, 40, 40], page)).toEqual({ scale: 1, pages: 1 });
    expect(fitPages(Array(10).fill(40), page)).toEqual({ scale: 1, pages: 2 });
  });
  it("rapetisse un peu pour éviter une page presque vide", () => {
    const { scale, pages } = fitPages(Array(6).fill(39), page);
    expect(pages).toBe(1);
    expect(scale).toBeLessThan(1);
    expect(30 + 6 * (39 * scale + 2) + 5).toBeLessThanOrEqual(270);
  });
  it("ne rapetisse jamais jusqu'à gêner la lecture", () => {
    expect(fitPages(Array(7).fill(39), page)).toEqual({ scale: 1, pages: 2 });
  });
  it("ne laisse pas la dernière page porter le seul bas de page", () => {
    // Six lignes remplissent la première page au millimètre : le bas de page n'a plus sa place.
    expect(fitPages(Array(6).fill(38), page).pages).toBe(1);
    expect(fitPages(Array(6).fill(38), page).scale).toBeLessThan(1);
  });
  it("mesure le titre à chaque taille : une page plus étroite peut le couper en deux lignes", () => {
    const asked: number[] = [];
    const wrapping = { ...page, around: (scale: number) => { asked.push(scale); return { header: scale < 0.95 ? 42 : 30, footer: 5 }; } };
    const { scale, pages } = fitPages(Array(6).fill(39), wrapping);
    expect(asked).toEqual([1, 0.97, 0.94, 0.91, 0.88]);
    // Avec le titre sur une ligne, 0,94 suffisait.
    expect(fitPages(Array(6).fill(39), page).scale).toBe(0.94);
    expect({ scale, pages }).toEqual({ scale: 0.88, pages: 1 });
  });
});
