/** Les phrases de la page d'écoute : ce que ferait le joueur, daté en secondes depuis le début du passage. */
import type { PlayerState } from "../../src/core/judge";
import { compileScore, makeTimeline, type Timeline } from "../../src/core/notation";
import { modelNotes } from "../../src/audio/studio";
import { SONGS } from "../../src/songs";

export interface Phrase {
  readonly id: string;
  readonly label: string;
  readonly timeline: Timeline;
  readonly fromTick: number;
  readonly toTick: number;
  readonly gestures: readonly { readonly at: number; readonly state: PlayerState }[];
}

function passage(song: string, from: number, to: number): { timeline: Timeline; fromTick: number; toTick: number } {
  const source = SONGS.find((s) => s.id === song);
  if (!source) throw new Error(`Morceau absent : ${song}`);
  const score = compileScore(source);
  return { timeline: makeTimeline(score, 1), fromTick: score.measures[from - 1]!.tick, toTick: score.measures[to]?.tick ?? score.ticks };
}

/** Joue le passage écrit, tout lié ou tout détaché. `couac` : rang des notes où un doigt manque (un demi-ton à côté). */
function played(p: ReturnType<typeof passage>, slurred: boolean, couac: readonly number[] = []): Phrase["gestures"] {
  const zero = p.timeline.seconds(p.fromTick);
  const notes = modelNotes(p.timeline).filter((n) => n.tick >= p.fromTick && n.tick < p.toTick);
  const all: { at: number; state: PlayerState }[] = [];
  let breath = 0;
  notes.forEach((n, i) => {
    const before = notes[i - 1], next = notes[i + 1];
    const linked = slurred && before !== undefined && n.start - before.end < 0.05 && n.midi !== before.midi;
    if (!linked) breath++;
    all.push({ at: n.start - zero, state: { breath, pitch: n.midi + (couac.includes(i) ? 1 : 0) } });
    // Un doigt oublié se rattrape en cours de note.
    if (couac.includes(i)) all.push({ at: n.start - zero + 0.17, state: { breath, pitch: n.midi } });
    if (!next || next.start - n.end > 0.05 || !slurred) all.push({ at: n.end - zero, state: { breath: 0, pitch: n.midi } });
  });
  return all;
}

const held = passage("velours", 5, 6);
const blues = passage("velours", 5, 8);
const saints = passage("saints", 5, 12);

/** La gamme qui va avec l'orchestre du blues, montée puis descendue. */
const SCALE = [67, 69, 71, 72, 74, 76, 77, 79, 77, 76, 74, 72, 71, 69, 67];
const scale: Phrase["gestures"] = [
  ...SCALE.map((pitch, i) => ({ at: i * 0.26, state: { breath: 1, pitch } })),
  { at: SCALE.length * 0.26 + 0.4, state: { breath: 0, pitch: 67 } },
];

export const PHRASES: readonly Phrase[] = [
  { id: "tenue", label: "Une longue note", ...held, gestures: [{ at: 0, state: { breath: 1, pitch: 74 } }, { at: 4, state: { breath: 0, pitch: 74 } }] },
  { id: "gamme", label: "Une gamme", ...held, gestures: scale },
  { id: "blues", label: "Un blues, notes liées", ...blues, gestures: played(blues, true) },
  { id: "saints", label: "Les Saints, notes détachées", ...saints, gestures: played(saints, false) },
  { id: "couac", label: "Le blues avec deux couacs", ...blues, gestures: played(blues, true, [4, 11]) },
];
