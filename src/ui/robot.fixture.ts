/** Pour les essais : un joueur qui ne se trompe jamais de doigté. */
import { primaryFingering } from "../core/fingerings";
import type { FakeAudio } from "./audio.fixture";
import type { Run } from "./run";

/** Joue tout seul, avec un décalage constant en secondes. */
export function robot(run: Run, audio: FakeAudio, shift = 0, until = 400): void {
  let breath = 0;
  let played = -1;
  for (let i = 0; i < until * 100 && run.phase === "joue"; i++) {
    audio.now += 0.01;
    const t = audio.heard() - audio.bands.at(-1)!.startAt + run.timeline.seconds(audio.bands.at(-1)!.fromTick);
    const note = run.timeline.notes.findLast((n) => n.start + shift <= t + 1e-9);
    if (note && note.index !== played) {
      played = note.index;
      run.input(audio.now * 1000, { state: { breath: ++breath, pitch: note.midi }, keys: primaryFingering(note.midi) });
    }
    run.frame(audio.now * 1000);
  }
}
