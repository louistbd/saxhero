import { describe, expect, it } from "vitest";
import { attacksOf, findBeats, offBeat } from "./pulse";
import { band, type Piece } from "./sound.fixture";
import { finish } from "./work";

const mix = ({ left, right }: { left: Float32Array; right: Float32Array }): Float32Array => left.map((v, i) => (v + right[i]!) / 2);
const hear = (piece: Piece) => {
  const played = band(piece);
  const sound = mix(played);
  const attacks = finish(attacksOf(sound));
  return { played, attacks, beats: findBeats(attacks, sound.length / 22050) };
};
/** Écart, en secondes, entre chaque vrai temps et le temps trouvé le plus proche. */
const misses = (real: readonly number[], found: readonly number[]): number[] => real.map((r) => Math.min(...found.map((f) => Math.abs(f - r))));

describe("les temps d'un enregistrement", () => {
  it.each([92, 108, 120, 138, 160])("se trouvent à moins d'un centième de seconde, à ♩ = %i", (bpm) => {
    const { played, beats } = hear({ bpm, beats: 4, bars: 12 });
    expect(Math.max(...misses(played.beats, beats))).toBeLessThan(0.01);
    // Ni deux fois trop de temps, ni deux fois trop peu.
    const inside = beats.filter((b) => b > played.beats[0]! - 0.05 && b < played.beats.at(-1)! + 0.05);
    expect(inside.length).toBe(played.beats.length);
  });

  it("couvrent tout le fichier, même avant la première note", () => {
    const { beats, played } = hear({ bpm: 120, beats: 4, bars: 10, start: 2.2 });
    expect(beats[0]).toBeGreaterThan(-0.03);
    expect(beats[0]).toBeLessThan(0.5);
    expect(beats.at(-1)).toBeGreaterThan(played.beats.at(-1)!);
  });

  it("suivent une musique dont la vitesse bouge", () => {
    const { played, beats } = hear({ bpm: 110, beats: 4, bars: 16, sway: 0.12 });
    expect(Math.max(...misses(played.beats, beats))).toBeLessThan(0.03);
  });

  it("ne s'inventent pas dans le silence", () => {
    expect(findBeats(finish(attacksOf(new Float32Array(22050 * 5))), 5)).toEqual([]);
  });
});

describe("la deuxième croche", () => {
  it.each([[0.5, 0.5], [0.6, 0.6], [0.667, 0.667]])("d'un morceau balancé à %f se retrouve", (swing, expected) => {
    const { beats, attacks } = hear({ bpm: 126, beats: 4, bars: 12, swing });
    expect(Math.abs(offBeat(beats, attacks) - expected)).toBeLessThan(0.025);
  });
});
