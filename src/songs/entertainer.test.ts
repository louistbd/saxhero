import { describe, expect, it } from "vitest";
import { ENTERTAINER_FORM, ENTERTAINER_RAISED, readVoice, type LyNote } from "../../tools/lilypond";
import source from "../../docs/partitions/entertainer.ly?raw";
import { parsePart } from "../audio/band";
import { compileScore, makeTimeline, TICKS } from "../core/notation";
import { entertainer } from "./entertainer";

/** Notes à jouer de la gravure : liaisons réunies, en tics dans la forme jouée. */
function played(measures: LyNote[][]): { tick: number; ticks: number; midis: number[] }[] {
  const out: { tick: number; ticks: number; midis: number[] }[] = [];
  let tick = 0;
  let tied = false;
  for (const m of ENTERTAINER_FORM) for (const n of measures[m - 1]!) {
    const ticks = ((TICKS * 4) / n.value) * (n.dotted ? 1.5 : 1);
    const midis = n.pitches.map((p) => p.midi).sort((a, b) => a - b);
    if (tied) out.at(-1)!.ticks += ticks;
    else if (midis.length) out.push({ tick, ticks, midis });
    tied = n.tied;
    tick += ticks;
  }
  return out;
}

describe("The Entertainer, comparé à la gravure de l'édition de 1902", () => {
  const score = compileScore(entertainer);

  it("lit la gravure correctement : le motif connu est là (ré ré♯ mi do mi do mi do)", () => {
    const top = readVoice(source, "top", 4, 54);
    const names = [...top[3]!.slice(-2), ...top[4]!].flatMap((n) => n.pitches.map((p) => p.midi));
    expect(names).toEqual([62, 63, 64, 72, 64, 72, 64, 72]);
  });

  it("joue la note du haut de la main droite, une quarte plus bas, mêmes places et mêmes durées", () => {
    const expected = played(readVoice(source, "top", 4, 54)).map(({ tick, ticks, midis }) => {
      const raised = ENTERTAINER_RAISED.some(([from, to]) => tick >= from && tick < to);
      return [tick, ticks, midis.at(-1)! - 5 + (raised ? 12 : 0)];
    });
    expect(score.notes.map((n) => [n.tick, n.ticks, n.midi])).toEqual(expected);
    expect(expected.length).toBeGreaterThan(250);
  });

  it("garde la main gauche de Joplin, dans le ton réel de si♭", () => {
    const expected = played(readVoice(source, "bottom", 3, 54)).map((n) => ({ ...n, midis: n.midis.map((m) => m - 2) }));
    expect(parsePart(entertainer.leftHand!, 2 * TICKS)).toEqual(expected);
  });

  it("reste jouable au clavier : aucune note à moins de 180 ms de la précédente", () => {
    const { notes } = makeTimeline(score, 1);
    for (let i = 1; i < notes.length; i++) expect(notes[i]!.start - notes[i - 1]!.start).toBeGreaterThanOrEqual(0.18);
  });
});
