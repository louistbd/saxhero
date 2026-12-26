import { describe, expect, it } from "vitest";
import { LiveEar, type Heard } from "./live";
import { dice } from "./sound.fixture";

const RATE = 48000;
const hz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

interface Blow {
  readonly midi: number;
  readonly from: number;
  readonly to: number;
  /** Lié à la note d'avant : la langue ne coupe pas le son. */
  readonly tied?: boolean;
  readonly loud?: number;
}
/** Un instrument à anche de synthèse : des harmoniques fortes, un souffle, une attaque, et la langue qui coupe à peine. */
function reed(blows: readonly Blow[], { seconds = blows.at(-1)!.to + 0.4, partials = [1, 1.3, 0.9, 0.7, 0.4, 0.3, 0.15], noise = 0.002, cents = 0, vibrato = 0, rate = RATE } = {}): Float32Array {
  const out = new Float32Array(Math.round(seconds * rate));
  const random = dice();
  let phase = 0;
  blows.forEach((b, k) => {
    const next = blows[k + 1];
    for (let i = Math.round(b.from * rate); i < Math.min(out.length, Math.round(b.to * rate)); i++) {
      const t = i / rate - b.from, left = b.to - i / rate;
      phase += (2 * Math.PI * hz(b.midi + cents / 100 + vibrato * Math.sin(2 * Math.PI * 5.5 * t))) / rate;
      const shape = (b.tied ? 1 : Math.min(1, t / 0.02)) * (next?.tied ? 1 : Math.min(1, left / 0.02));
      let v = 0;
      partials.forEach((p, n) => { v += p * Math.sin((n + 1) * phase); });
      out[i]! += 0.12 * (b.loud ?? 1) * shape * v;
    }
  });
  for (let i = 0; i < out.length; i++) out[i]! += noise * (random() * 2 - 1);
  return out;
}
/** Fait entendre le son par petits bouts inégaux, comme le navigateur. */
function hear(sound: Float32Array, range = { lowest: 49, highest: 81 }, rate = RATE): Heard[] {
  const ear = new LiveEar(rate, range);
  const heard: Heard[] = [];
  for (let at = 0, k = 0; at < sound.length; k++) {
    const size = [800, 1024, 640, 1536][k % 4]!;
    heard.push(...ear.hear(sound.subarray(at, at + size)));
    at += size;
  }
  return heard;
}
/** Les notes entendues, chacune à son heure ; « lié » si le souffle continue. */
const notes = (heard: readonly Heard[]): string[] => heard.filter((h) => h.breath > 0).map((h, i, all) => `${h.pitch}${all[i - 1]?.breath === h.breath ? " lié" : ""}`);
const starts = (heard: readonly Heard[]): number[] => heard.filter((h) => h.breath > 0).map((h) => h.at);

describe("l'oreille en direct", () => {
  it("ne dit rien dans le silence", () => {
    expect(hear(new Float32Array(RATE))).toEqual([]);
    expect(hear(reed([{ midi: 60, from: 0, to: 0.001 }], { seconds: 1.5, noise: 0.01 }))).toEqual([]);
  });

  it("nomme chaque note, du plus grave au plus aigu", () => {
    for (const range of [{ lowest: 49, highest: 81 }, { lowest: 37, highest: 69 }, { lowest: 52, highest: 84 }]) {
      for (let midi = range.lowest; midi <= range.highest; midi++) {
        const heard = hear(reed([{ midi, from: 0.2, to: 0.7 }]), range);
        expect(notes(heard), `note ${midi}`).toEqual([String(midi)]);
        expect(starts(heard)[0], `note ${midi}`).toBeCloseTo(0.2, 1);
        expect(Math.abs(starts(heard)[0]! - 0.2), `début de ${midi}`).toBeLessThan(0.025);
        expect(heard.at(-1)!.breath).toBe(0);
        expect(Math.abs(heard.at(-1)!.at - 0.7), `fin de ${midi}`).toBeLessThan(0.06);
      }
    }
  });

  it("suit une gamme liée, sans inventer de notes de passage", () => {
    const scale = [55, 57, 59, 60, 62, 64, 66, 67, 79, 67];
    const heard = hear(reed(scale.map((midi, i) => ({ midi, from: 0.2 + i * 0.2, to: 0.4 + i * 0.2, tied: i > 0 }))));
    expect(notes(heard)).toEqual(scale.map((m, i) => (i ? `${m} lié` : `${m}`)));
    starts(heard).forEach((at, i) => expect(Math.abs(at - (0.2 + i * 0.2)), `note ${i}`).toBeLessThan(0.025));
  });

  it("entend la langue qui répète la même note", () => {
    const heard = hear(reed(Array.from({ length: 8 }, (_, i) => ({ midi: 62, from: 0.2 + i * 0.18, to: 0.2 + i * 0.18 + 0.165 }))));
    expect(notes(heard)).toEqual(Array(8).fill("62"));
    starts(heard).forEach((at, i) => expect(Math.abs(at - (0.2 + i * 0.18)), `note ${i}`).toBeLessThan(0.025));
  });

  it("un vibrato reste une seule note", () => {
    expect(notes(hear(reed([{ midi: 65, from: 0.2, to: 2.2 }], { vibrato: 0.35 })))).toEqual(["65"]);
  });

  it("entend une petite note détachée", () => {
    expect(notes(hear(reed([{ midi: 58, from: 0.2, to: 0.28 }, { midi: 60, from: 0.35, to: 0.43 }, { midi: 62, from: 0.5, to: 0.58 }])))).toEqual(["58", "60", "62"]);
  });

  it("n'écoute pas l'orchestre qui sort doucement des haut-parleurs", () => {
    const sax = reed([{ midi: 63, from: 0.5, to: 0.9 }, { midi: 65, from: 1, to: 1.4 }, { midi: 67, from: 2, to: 2.4 }], { seconds: 3 });
    const band = reed(Array.from({ length: 6 }, (_, i) => ({ midi: [60, 64, 55][i % 3]!, from: i * 0.5, to: i * 0.5 + 0.45, loud: 0.06 })), { seconds: 3 });
    const both = sax.map((v, i) => v + band[i]!);
    const ear = new LiveEar(RATE, { lowest: 49, highest: 81 });
    ear.hear(reed([{ midi: 62, from: 0.1, to: 0.8 }]));
    const heard = ear.hear(both);
    expect(notes(heard)).toEqual(["63", "65", "67"]);
  });

  it("s'accorde sur un instrument un peu haut ou un peu bas", () => {
    for (const cents of [-45, 45]) {
      const ear = new LiveEar(RATE, { lowest: 49, highest: 81 }, { cents });
      expect(notes(ear.hear(reed([{ midi: 60, from: 0.2, to: 0.6 }, { midi: 62, from: 0.7, to: 1.1 }], { cents, vibrato: 0.2 })))).toEqual(["60", "62"]);
    }
  });

  it("un crescendo, un vibrato de volume ou un souffle bruyant ne sont pas des coups de langue", () => {
    const long = reed([{ midi: 57, from: 0.2, to: 2.2 }], { noise: 0.01 });
    const swell = long.map((v, i) => v * (0.15 + 0.85 * Math.min(1, i / RATE / 1.5)));
    const tremolo = long.map((v, i) => v * (0.75 + 0.25 * Math.sin((2 * Math.PI * 5 * i) / RATE)));
    for (const sound of [long, swell, tremolo]) expect(notes(hear(sound))).toEqual(["57"]);
  });

  describe("avec la note que le morceau attend", () => {
    const after = (sound: Float32Array, hopes: readonly number[]): string[] => {
      const ear = new LiveEar(RATE, { lowest: 49, highest: 81 });
      ear.hopes = hopes;
      return notes(ear.hear(sound));
    };
    it("une note un peu fausse garde son nom", () => {
      const flat = reed([{ midi: 64, from: 0.2, to: 0.7 }], { cents: -56 });
      expect(after(flat, [])).toEqual(["63"]);
      expect(after(flat, [64])).toEqual(["64"]);
      expect(after(flat, [67])).toEqual(["63"]);
    });
    it("un demi-ton à côté reste une fausse note", () => {
      expect(after(reed([{ midi: 63, from: 0.2, to: 0.7 }], { cents: 15 }), [64])).toEqual(["63"]);
    });
    it("une octave à côté reste une fausse note", () => {
      expect(after(reed([{ midi: 58, from: 0.2, to: 0.7 }]), [70])).toEqual(["58"]);
      expect(after(reed([{ midi: 70, from: 0.2, to: 0.7 }]), [58])).toEqual(["70"]);
    });
    it("un grave qui sonne surtout à l'octave est bien un grave", () => {
      const low = reed([{ midi: 55, from: 0.2, to: 0.7 }], { partials: [0.12, 1, 0.1, 0.5, 0.05, 0.3] });
      expect(after(low, [])).toEqual(["67"]);
      expect(after(low, [55])).toEqual(["55"]);
    });
    it("une langue très douce suffit quand la note se répète", () => {
      const sound = reed([{ midi: 60, from: 0.2, to: 1 }]);
      const soft = sound.map((v, i) => v * (1 - 0.38 * Math.exp(-(((i / RATE - 0.6) / 0.012) ** 2))));
      expect(after(soft, [60])).toEqual(["60"]);
      expect(after(soft, [60, 60])).toEqual(["60", "60"]);
    });
  });

  it("dit à l'accordeur la note du moment, sa justesse et sa force", () => {
    const ear = new LiveEar(RATE, { lowest: 49, highest: 81 });
    expect(ear.now.midi).toBeUndefined();
    ear.hear(reed([{ midi: 58, from: 0, to: 1 }], { seconds: 0.6, cents: 20 }));
    expect(ear.now.midi).toBeCloseTo(58.2, 1);
    expect(ear.now.level).toBeGreaterThan(-30);
  });

  it("donne les mêmes notes à toutes les cadences du navigateur", () => {
    for (const rate of [16000, 44100, 96000])
      expect(notes(hear(reed([{ midi: 58, from: 0.2, to: 0.5 }, { midi: 70, from: 0.6, to: 0.9 }], { rate }), undefined, rate)), `${rate} Hz`).toEqual(["58", "70"]);
  });
});
