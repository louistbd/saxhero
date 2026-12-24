import { describe, expect, it } from "vitest";
import { compileScore, makeTimeline } from "../core/notation";
import { SONGS } from "../songs";
import { pageAt, pageFor, type Page } from "./staff-page";

const lines = (page: Page, time: number, last = 9): string => pageAt(page, time, last).cells.map((c) => c.line).join("");

describe("rangement en lignes", () => {
  it.each(SONGS.map((s) => [s.title, s] as const))("tient dans la largeur, avec des notes qui ne se touchent pas : %s", (_, song) => {
    const timeline = makeTimeline(compileScore(song), 1);
    const nearest = timeline.notes.slice(1).reduce((g, n, i) => Math.min(g, n.start - timeline.notes[i]!.start), 1);
    // Largeur utile en interlignes : une petite fenêtre, puis une grande.
    for (const width of [40, 48]) {
      const page = pageFor(timeline, width * 20, 20);
      const bars = page.line / page.bar;
      expect(bars).toBeCloseTo(Math.round(bars));
      expect(page.line * page.pixelsPerSecond).toBeCloseTo(width * 20);
      expect((nearest * page.pixelsPerSecond) / 20).toBeGreaterThan(1.45);
      expect(Math.round(page.line / page.cell), "au moins deux parts, pour lire en avance").toBeGreaterThanOrEqual(2);
    }
  });

  it("garde les mêmes lignes au ralenti", () => {
    const score = compileScore(SONGS.find((s) => s.id === "saints")!);
    const [full, slow] = [1, 0.5].map((speed) => pageFor(makeTimeline(score, speed), 1000, 22));
    expect(slow!.line).toBeCloseTo(full!.line * 2);
    expect(slow!.pixelsPerSecond).toBeCloseTo(full!.pixelsPerSecond / 2);
  });
});

describe("ce que montre la page", () => {
  // Trois mesures de deux secondes par ligne, quatre temps par mesure.
  const page: Page = { pixelsPerSecond: 100, bar: 2, beat: 0.5, cell: 2, line: 6 };

  it("attend sur la première ligne pendant le décompte", () => {
    expect(pageAt(page, -2, 9)).toEqual({ line: 0, near: 0, cells: [0, 0, 0].map((line) => ({ line, veil: 0 })) });
  });

  it("remplace chaque mesure jouée par celle de la ligne d'après, jamais devant la barre", () => {
    expect([1, 2.2, 2.5, 4.2, 4.5, 5.9, 6.2, 6.5, 8.5].map((t) => lines(page, t))).toEqual(["000", "000", "100", "100", "110", "110", "110", "111", "211"]);
  });

  it("montre la suite en gris, et l'éclaircit quand la barre va y sauter", () => {
    const veil = (t: number): number => pageAt(page, t, 9).cells[0]!.veil;
    expect(veil(2.41)).toBeGreaterThan(0.9);
    expect(veil(3)).toBeCloseTo(0.6);
    expect(veil(5.75)).toBeCloseTo(0.3);
    expect(veil(6)).toBeCloseTo(0);
    expect(pageAt(page, 5.75, 9).near).toBeCloseTo(0.5);
  });

  it("laisse la dernière ligne à l'écran", () => {
    expect(lines(page, 17, 2)).toBe("222");
    expect(pageAt(page, 25, 2)).toMatchObject({ line: 2, near: 0 });
  });
});
