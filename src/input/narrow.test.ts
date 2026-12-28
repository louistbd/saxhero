/** Les morceaux du jeu, joués sans une faute sur un clavier qui s'arrête à six touches. */
import { describe, expect, it } from "vitest";
import { secondVoice } from "../core/duo";
import { primaryFingering } from "../core/fingerings";
import { Judge } from "../core/judge";
import type { Key } from "../core/keys";
import { compileScore, makeTimeline, type TimedNote } from "../core/notation";
import { Soloist } from "../core/soloist";
import { SONGS } from "../songs";
import { DEFAULT_BINDINGS } from "./bindings";
import { Fingers } from "./fingers";
import { NarrowKeyboard, type Limit } from "./narrow.fixture";

interface Move { readonly at: number; readonly code: string; readonly down: boolean }
const codes = (midi: number): string[] => [...primaryFingering(midi)].map((k: Key) => DEFAULT_BINDINGS[k][0]!);

/** Des doigts humains : ils changent autour de l'heure, dans le désordre. */
function movesFor(notes: readonly TimedNote[], early: number): Move[] {
  let seed = 7;
  const random = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5;
  const moves: Move[] = [];
  let held: readonly string[] = [];
  for (const n of notes) {
    const want = codes(n.midi);
    const at = n.start + early + random() * 0.03;
    for (const code of want) if (!held.includes(code)) moves.push({ at: at + random() * 0.04, code, down: true });
    for (const code of held) if (!want.includes(code)) moves.push({ at: at + random() * 0.04, code, down: false });
    held = want;
  }
  return moves.sort((a, b) => a.at - b.at);
}

function perform(notes: readonly TimedNote[], limit: Limit, early: number): { missed: number[]; wrong: number } {
  const fingers = new Fingers(DEFAULT_BINDINGS);
  const judge = new Judge(notes, { autoBreath: true });
  const soloist = new Soloist(notes);
  const missed: number[] = [];
  let wrong = 0;
  const moves = movesFor(notes, early);
  const keyboard = new NarrowKeyboard(limit, (code, down, at) => {
    if (down) fingers.press(code, at); else fingers.release(code, at);
    for (const e of judge.input(at / 1000, fingers.state)) if (e.type === "miss") missed.push(notes[e.note]!.midi);
  });
  // Comme au début d'une partie : le juge sait que les doigts sont levés. Un do♯ se joue ainsi.
  judge.input(-1, fingers.state);
  const end = notes.at(-1)!.end + 0.2;
  let m = 0;
  for (let t = Math.min(0, moves[0]!.at); t < end; t += 0.01) {
    for (; m < moves.length && moves[m]!.at <= t; m++) keyboard.move(moves[m]!.code, moves[m]!.down, moves[m]!.at * 1000);
    if (soloist.at(t, fingers.state, fingers.keys.size === 0).wrong) wrong++;
  }
  for (const e of judge.advance(Infinity)) if (e.type === "miss") missed.push(notes[e.note]!.midi);
  return { missed, wrong };
}

describe("un clavier qui s'arrête à six touches", () => {
  it.each(SONGS.map((song) => [song.title, song] as const))("laisse jouer tout le morceau, et sa deuxième voix : %s", (_, song) => {
    for (const part of [song, secondVoice(song, "trompette")]) {
      const { notes } = makeTimeline(compileScore(part), 1);
      for (const limit of ["muet", "premières"] as const) for (const early of [0, -0.04]) expect(perform(notes, limit, early), `${part.lead ? "deuxième voix, " : ""}${limit}, ${early}`).toEqual({ missed: [], wrong: 0 });
    }
  });
});
