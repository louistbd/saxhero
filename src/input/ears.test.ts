import { describe, expect, it } from "vitest";
import type { MicroSound } from "../audio/micro";
import { REALS } from "../core/real";
import { MICRO_RATE as RATE, reed } from "../core/sound.fixture";
import type { TakeHands } from "../core/take";
import { Ears } from "./ears";

/** Heure du contexte audio au premier échantillon. */
const ZERO = 12;
/** Fait entendre le son image par image. `cut` : du son se perd à cet instant. */
function hear(ears: Ears, sound: Float32Array, { from = ZERO, cut = Infinity } = {}): TakeHands[] {
  const out: TakeHands[] = [];
  let lost = false;
  for (let i = 0; i < sound.length; i += 800) {
    const part: MicroSound = { samples: sound.subarray(i, i + 800), at: from + i / RATE, cut: false };
    if (!lost && i / RATE >= cut) {
      lost = true;
      out.push(...ears.hear({ samples: new Float32Array(0), at: part.at, cut: true }));
    } else out.push(...ears.hear(part));
  }
  return out;
}
const told = (gestures: readonly TakeHands[]): string[] => gestures.map(({ state, keys }) => (state.breath ? `${state.breath}:${state.pitch} ${[...keys].join("+")}` : "silence"));

describe("un vrai instrument, rendu comme des mains", () => {
  it("dit la note écrite, son doigté habituel et l'heure où le micro l'a entendue", () => {
    const ears = new Ears(RATE, REALS.alto);
    expect([ears.hands.state.breath, ears.hands.keys.size]).toEqual([0, 0]);
    // Un la puis un sol de saxophone alto, détachés.
    const gestures = hear(ears, reed([{ midi: 60, from: 0.5, to: 0.9 }, { midi: 58, from: 1, to: 1.4 }]));
    expect(told(gestures)).toEqual(["1:69 g1+g2", "silence", "2:67 g1+g2+g3", "silence"]);
    expect(gestures[0]!.at).toBeCloseTo(ZERO + 0.5, 1);
    expect(gestures[2]!.at).toBeCloseTo(ZERO + 1, 1);
    expect(ears.hands).toEqual({ state: gestures[3]!.state, keys: new Set() });
  });

  it("la même note écrite sort plus grave d'un baryton, et sans piston ou presque d'une trompette", () => {
    expect(told(hear(new Ears(RATE, REALS.baryton), reed([{ midi: 48, from: 0.3, to: 0.8 }])))[0]).toBe("1:69 g1+g2");
    expect(told(hear(new Ears(RATE, REALS.trompette), reed([{ midi: 67, from: 0.3, to: 0.8 }])))[0]).toBe("1:69 p1+p2");
  });

  it("une note liée garde le même souffle", () => {
    const gestures = hear(new Ears(RATE, REALS.alto), reed([{ midi: 60, from: 0.3, to: 0.7 }, { midi: 62, from: 0.7, to: 1.1, tied: true }]));
    expect(told(gestures).slice(0, 2)).toEqual(["1:69 g1+g2", "1:71 g1"]);
  });

  it("les notes attendues par le morceau sont écrites, l'oreille entend les réelles", () => {
    // Un ténor joue son la un quart de ton trop haut, et un peu plus : sans aide, c'est un si♭.
    const sound = reed([{ midi: 55, from: 0.3, to: 0.8 }], { cents: 56 });
    const alone = new Ears(RATE, REALS.tenor), helped = new Ears(RATE, REALS.tenor);
    helped.await([69]);
    expect(told(hear(alone, sound))[0]).toMatch(/^1:70/);
    expect(told(hear(helped, sound))[0]).toMatch(/^1:69/);
    // Son accord une fois mesuré, plus besoin d'aide.
    expect(told(hear(new Ears(RATE, REALS.tenor, 35), sound))[0]).toMatch(/^1:69/);
  });

  it("quand du son se perd, la note s'arrête et la suivante est un nouveau souffle", () => {
    const ears = new Ears(RATE, REALS.alto);
    ears.await([69]);
    const gestures = hear(ears, reed([{ midi: 60, from: 0.3, to: 2 }]), { cut: 1 });
    expect(told(gestures)).toEqual(["1:69 g1+g2", "silence", "2:69 g1+g2", "silence"]);
    expect(gestures[1]!.at).toBeCloseTo(ZERO + 1, 1);
    expect(gestures[2]!.at).toBeGreaterThan(ZERO + 1);
  });

  it("une note hors de l'étendue n'a pas de doigté, et ne casse rien", () => {
    expect(told(hear(new Ears(RATE, REALS.alto), reed([{ midi: 83, from: 0.3, to: 0.8 }])))[0]).toBe("1:92 ");
  });
});
