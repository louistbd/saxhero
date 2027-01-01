import { describe, expect, it } from "vitest";
import { parsePitch, pitchToMidi, staffDegree } from "../core/pitch";
import { compileScore, makeTimeline, type SongSource } from "../core/notation";
import { soundingPitch } from "../core/fingerings";
import { INSTRUMENTS, usualFingering, VALVES_ONLY } from "../core/instruments";
import { fingering, type SaxKey } from "../core/keys";
import { songFor } from "../core/transpose";
import { SONGS } from "../songs";
import { degreeY, extraKeys, extraPlaces, labelSlots, layoutStaff, ledgerDegrees, stackChord, staffMetrics, staffReach } from "./staff-layout";

const GAP = 14;
const song = (melody: string, extra: Partial<SongSource> = {}): SongSource => ({
  id: "essai", title: "Essai", credit: "", level: "Facile", mood: "Essai", preview: { from: 1, to: 1 }, reed: "2", bpm: 120, beats: 4, beatUnit: 4,
  swing: 0.5, fifths: 0, style: "swing", sections: [], melody,
  chords: melody.split("|").map(() => "C").join(" | "), ...extra,
});
const layout = (melody: string, pps = 200, extra: Partial<SongSource> = {}) =>
  layoutStaff(makeTimeline(compileScore(song(melody, extra)), 1), pps, GAP);

describe("positions", () => {
  it("place mi4 sur la ligne du bas et fa5 sur celle du haut", () => {
    expect(degreeY(30, GAP)).toBeCloseTo(0);
    expect(degreeY(38, GAP)).toBeCloseTo(-4 * GAP);
  });

  it("ajoute les lignes supplémentaires du si♭ grave au fa♯ aigu", () => {
    expect(ledgerDegrees(27)).toEqual([28]); // si3 : ligne du do
    expect(ledgerDegrees(29)).toEqual([]); // ré4
    expect(ledgerDegrees(39)).toEqual([]); // sol5
    expect(ledgerDegrees(45)).toEqual([40, 42, 44]); // fa6
  });

  it("espace les notes comme le temps", () => {
    const { glyphs } = layout("C5:4 C5:8 C5:8 C5:2");
    expect(glyphs.map((g) => Math.round(g.x))).toEqual([0, 100, 150, 200]);
  });

  it("centre une pause d'une mesure", () => {
    expect(layout("r:1").glyphs[0]!.x).toBeCloseTo(200);
  });
});

describe("hampes et ligatures", () => {
  it("lève les hampes sous la ligne du milieu et les baisse à partir d'elle", () => {
    const { glyphs } = layout("A4:4 B4:4 C5:4 r:4");
    expect(glyphs.slice(0, 3).map((g) => g.up)).toEqual([true, false, false]);
    expect(layout("C5:1").glyphs[0]!.stem).toBeUndefined();
  });

  it.each([
    "C4:16 E4:16 G4:16 C5:16 r:4 r:2",
    "C6:16 A5:16 F5:16 D5:16 r:4 r:2",
    "F4:8 F5:8 r:4 r:2",
    "Bb3:8 F#6:8 r:4 r:2",
    "G4:16 C5:8 G4:16 r:4 r:2",
    "D6:32 C6:32 B5:32 A5:32 G5:16 F5:16 r:4 r:2",
  ])("incline sans excès et garde des hampes assez longues : %s", (melody) => {
    const [group] = layout(melody).groups;
    const beam = group!.beams[0]!;
    const slope = Math.abs((beam.y2 - beam.y1) / (beam.x2 - beam.x1));
    expect(slope).toBeLessThanOrEqual(0.2501);
    expect(Math.abs(beam.y2 - beam.y1)).toBeLessThanOrEqual(GAP + 1e-6);
    for (const g of group!.glyphs) {
      const length = (g.y - g.stem!.y2) * (group!.up ? 1 : -1);
      expect(length).toBeGreaterThanOrEqual(2.7 * GAP);
      // Chaque hampe s'arrête exactement sur la ligature.
      const t = (g.stem!.x2 - beam.x1) / (beam.x2 - beam.x1);
      expect(g.stem!.y2).toBeCloseTo(beam.y1 + (beam.y2 - beam.y1) * t);
    }
  });

  it("suit la mélodie : une ligature monte quand les notes montent", () => {
    const up = layout("E4:8 G4:8 r:4 r:2").groups[0]!.beams[0]!;
    const down = layout("G4:8 E4:8 r:4 r:2").groups[0]!.beams[0]!;
    expect(up.y2).toBeLessThan(up.y1);
    expect(down.y2).toBeGreaterThan(down.y1);
  });

  it("met un croc à la double isolée", () => {
    const { groups } = layout("C5:8. D5:16 r:4 r:2");
    expect(groups[0]!.beams).toHaveLength(2);
    const stub = groups[0]!.beams[1]!;
    expect(stub.x2 - stub.x1).toBeCloseTo(1.1 * GAP);
    expect(stub.x2).toBeCloseTo(groups[0]!.beams[0]!.x2);
  });
});

describe("liaisons, triolets et barres", () => {
  it("relie les notes tenues", () => {
    const { ties } = layout("r:2 C5:2~ | C5:1");
    expect(ties).toHaveLength(1);
    expect(ties[0]!.above).toBe(true);
  });

  it("met un seul 3 par triolet, avec crochet sans ligature", () => {
    const { triplets } = layout("C5:8t D5:8t E5:8t A4:4t C5:8t C5:4t D5:4t E5:4t");
    expect(triplets.map((t) => t.bracket)).toEqual([false, true, true]);
  });

  it("place la barre avant la première note et son altération", () => {
    const { barlines, glyphs } = layout("C5:1 | F#5:1");
    expect(barlines).toHaveLength(3);
    expect(glyphs[1]!.x - barlines[1]!.x).toBeGreaterThan(2 * GAP);
    expect(barlines[2]!.final).toBe(true);
  });
});

describe("noms et schémas", () => {
  it("donne à chaque note une largeur sans chevauchement", () => {
    const xs = [0, 46, 92, 300, 320];
    const slots = labelSlots(xs);
    for (let i = 1; i < xs.length; i++) expect(xs[i - 1]! + slots[i - 1]! / 2).toBeLessThanOrEqual(xs[i]! - slots[i]! / 2);
  });

  it("écarte des doubles croches comme le temps", () => {
    // À 120 à la noire, une double dure 1/8 s : 368 px/s.
    const { slots } = layout("C5:16 D5:16 E5:16 F5:16 r:4 r:2", 368);
    expect(Math.min(...slots)).toBeCloseTo(46);
    expect(Math.min(...slots)).toBeGreaterThan(0);
  });

  it("compte la place des hampes, des ligatures et des triolets : rien ne sort en haut ni ne touche les noms", () => {
    for (const s of SONGS) {
      const timeline = makeTimeline(compileScore(s), 1);
      const { above, below } = staffReach(timeline);
      const { glyphs, triplets } = layoutStaff(timeline, 14 * GAP, GAP);
      const ys = [...glyphs.flatMap((g) => [g.y, g.stem?.y2 ?? g.y]), ...triplets.flatMap((t) => [t.y - 0.95 * GAP, t.y + 0.65 * GAP])];
      expect(Math.min(...ys), s.title).toBeGreaterThan((-4 - above) * GAP);
      // Les noms commencent un tiers d'interligne plus bas que la place réservée.
      expect(Math.max(...ys), s.title).toBeLessThan((below + 0.35) * GAP);
    }
  });

  it("fait tenir portée, noms et doigts dans la bande, quelle que soit la fenêtre", () => {
    for (const s of SONGS) {
      const reach = staffReach(makeTimeline(compileScore(s), 1));
      for (const height of [250, 300, 384, 540]) for (const [names, fingers] of [[true, true], [true, false], [false, false]] as const) {
        const m = staffMetrics({ x: 0, y: 90, width: 1400, height }, reach, names, fingers);
        expect(m.bottom - m.gap * (4 + reach.above)).toBeGreaterThanOrEqual(89.9);
        expect(m.fingersY + m.row * m.rows).toBeLessThanOrEqual(90 + height + 0.1);
        // Assez gros pour lire en jouant, même sur un petit portable.
        if (height >= 300) expect(m.gap, s.title).toBeGreaterThanOrEqual(12);
      }
    }
  });

  it("à la trompette, trois pistons suffisent sous chaque note, et une rangée de plus pour les lèvres", () => {
    for (const s of SONGS) {
      const timeline = makeTimeline(compileScore(songFor(s, "trompette")), 1);
      for (const [instrument, rows] of [[VALVES_ONLY, 3], [INSTRUMENTS.trompette, 4]] as const) {
        const reach = staffReach(timeline, instrument);
        for (const height of [250, 300, 540]) {
          const m = staffMetrics({ x: 0, y: 90, width: 1400, height }, reach, true, true);
          expect([s.title, m.rows]).toEqual([s.title, rows]);
          expect(m.bottom - m.gap * (4 + reach.above)).toBeGreaterThanOrEqual(89.9);
          expect(m.fingersY + m.row * m.rows).toBeLessThanOrEqual(90 + height + 0.1);
          if (height >= 300) expect(m.gap, s.title).toBeGreaterThanOrEqual(14);
        }
      }
    }
  });

  it("montre de quoi jouer chaque note du sax : le do♯ grave demande deux petites clés, une seule donnerait un do", () => {
    const { sax } = INSTRUMENTS;
    const fingers: readonly SaxKey[] = ["octave", "g1", "bis", "g2", "g3", "d1", "d2", "d3"];
    for (let midi = sax.lowest; midi <= sax.highest; midi++) {
      const keys = usualFingering(sax, midi);
      const shown = fingering(...fingers.filter((k) => keys.has(k)), ...(extraKeys(keys) as readonly SaxKey[]));
      expect(soundingPitch(shown), `note ${midi}`).toBe(midi);
    }
  });

  it("garde une rangée par petite clé, deux au plus, et une pour la touche du souffle quand rien n'est à enfoncer", () => {
    const extra = (melody: string, breath = false): number =>
      staffReach(makeTimeline(compileScore(song(melody)), 1), INSTRUMENTS.sax, breath).extra;
    expect(extra("D4:1")).toBe(0);
    expect(extra("D4:2 C4:2")).toBe(1);
    expect(extra("C4:2 C#4:2")).toBe(2);
    expect(extra("F6:1")).toBe(2);
    expect([extra("C#5:1"), extra("C#5:1", true), extra("D4:1", true)]).toEqual([0, 1, 0]);
  });

  it("place les petites clés l'une sous l'autre, ou côte à côte s'il manque des rangées", () => {
    expect(extraPlaces(1, 1)).toEqual([{ row: 0, from: 0, to: 1 }]);
    expect(extraPlaces(1, 2)).toEqual([{ row: 0, from: 0, to: 1 }]);
    expect(extraPlaces(2, 2).map((p) => p.row)).toEqual([0, 1]);
    expect(extraPlaces(2, 1)).toEqual([{ row: 0, from: 0, to: 0.5 }, { row: 0, from: 0.5, to: 1 }]);
    expect(extraPlaces(5, 2).map((p) => p.row)).toEqual([0, 0, 0, 1, 1]);
    expect(extraPlaces(0, 0)).toEqual([]);
  });

  it("laisse la place d'une étiquette au-dessus de la note la plus aiguë, sans trop rapetisser", () => {
    for (const s of SONGS) {
      const timeline = makeTimeline(compileScore(s), 1);
      const reach = staffReach(timeline);
      const m = staffMetrics({ x: 0, y: 0, width: 1024, height: 333 }, { ...reach, above: reach.aboveWithLabel }, true, true);
      const highest = Math.min(...timeline.score.notes.map((n) => m.bottom + degreeY(staffDegree(n.pitch), m.gap)));
      const label = m.gap * 0.17 + Math.max(15, m.gap * 1.05) * 1.45;
      expect(highest - m.gap * 0.52, s.title).toBeGreaterThan(label);
      expect(m.gap, s.title).toBeGreaterThanOrEqual(12);
    }
  });
});

describe("notes à retrouver", () => {
  const timeline = makeTimeline(compileScore(song("F#4:8 D5:8 Bb4:4 A4:2 | G4:4 C5:2.")), 1);
  const { glyphs, groups, barlines } = layoutStaff(timeline, 200, GAP, new Set([0, 1, 2]));
  it("gardent leur rythme, sans rien dire de leur hauteur", () => {
    expect(glyphs.slice(0, 5).map((g) => g.degree)).toEqual([34, 34, 34, 33, 32]);
    expect(glyphs.some((g) => g.accidental)).toBe(false);
    expect(glyphs.map((g) => g.symbol.value)).toEqual([8, 8, 4, 2, 4, 2]);
    // La ligature qui monte trahirait la phrase.
    const [beam] = groups[0]!.beams;
    expect(beam!.y1).toBeCloseTo(beam!.y2);
  });
  it("gardent leurs hampes en l'air quand une voisine plus grave se montre", () => {
    const up = (hidden: number[]): boolean[] => layoutStaff(timeline, 200, GAP, new Set(hidden)).glyphs.slice(0, 3).map((g) => g.up);
    expect(up([0, 1, 2])).toEqual([true, true, true]);
    expect(up([1, 2])).toEqual([true, true, true]);
  });
  it("ne bougent pas les barres de mesure quand elles se montrent", () => {
    expect(barlines).toEqual(layoutStaff(timeline, 200, GAP).barlines);
  });
});

describe("les notes d'un accord, empilées", () => {
  const stacked = (chord: string, fifths = 0, up: 0 | 12 = 0): ReturnType<typeof stackChord> =>
    stackChord(chord.split(" ").map((text) => ({ midi: pitchToMidi(parsePitch(text)), pitch: parsePitch(text) })), fifths, up);

  it("tiennent l'une sur l'autre quand elles sont à la tierce", () => {
    expect(stacked("D4 F#4 A4 C5", 1).map((n) => [n.midi, n.dx, n.accidental])).toEqual([[62, 0, undefined], [66, 0, undefined], [69, 0, undefined], [72, 0, undefined]]);
  });
  it("deux voisines se décalent, sinon on n'en verrait qu'une", () => {
    const [mi, sol, si, dod] = stacked("Eb4 G4 Bb4 C5", -2);
    expect([mi!.dx, sol!.dx, si!.dx]).toEqual([0, 0, 0]);
    expect(dod!.dx).toBeGreaterThan(1);
    // Trois voisines de suite : une sur deux.
    expect(stacked("G4 A4 B4").map((n) => n.dx > 0)).toEqual([false, true, false]);
  });
  it("ne portent que les altérations que l'armure ne donne pas", () => {
    expect(stacked("D4 F#4 A4 C5", 0).map((n) => n.accidental)).toEqual([undefined, "sharp", undefined, undefined]);
    expect(stacked("C4 E4 G4", 4).map((n) => n.accidental)).toEqual(["natural", undefined, "natural"]);
  });
  it("leurs altérations ne se touchent pas", () => {
    const signs = stacked("C#4 E4 F#4 A#4").filter((n) => n.accidental);
    expect(signs).toHaveLength(3);
    for (const a of signs) for (const b of signs) {
      if (a !== b && Math.abs(a.degree - b.degree) < 6) expect(Math.abs(a.accidentalDx - b.accidentalDx)).toBeGreaterThanOrEqual(1);
      expect(a.accidentalDx).toBeLessThan(-1);
    }
  });
  it("une octave plus haut, tout monte de sept degrés", () => {
    const [low, high] = [stacked("D4 F#4 A4 C5"), stacked("D4 F#4 A4 C5", 0, 12)];
    expect(high.map((n) => n.midi)).toEqual(low.map((n) => n.midi + 12));
    expect(high.map((n) => n.degree)).toEqual(low.map((n) => n.degree + 7));
    expect(high.map((n) => n.pitch.octave)).toEqual(low.map((n) => n.pitch.octave + 1));
  });
});
