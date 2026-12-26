import { describe, expect, it } from "vitest";
import { dice, MICRO_RATE as RATE } from "../core/sound.fixture";
import { HELD, MicroReader, troubleOf } from "./micro";

/** Un faux micro : du bruit, dont le navigateur ne garde que la fin. L'horloge peut avoir quelques paquets d'avance ou de retard sur lui. */
function fake({ seconds = 4, silent = false, start = 5 } = {}) {
  const random = dice();
  const sound = Float32Array.from({ length: seconds * RATE }, () => (silent ? 0 : random() * 2 - 1));
  const at = { frames: 0, late: 0 };
  const reader = new MicroReader(RATE,
    (into) => { for (let i = 0; i < HELD; i++) into[i] = sound[at.frames - HELD + i] ?? 0; },
    () => start + (at.frames + at.late * 128) / RATE);
  return { sound, at, reader, start };
}

describe("lire le micro au fil des images", () => {
  it("rend tout le son, sans trou ni doublon, quand les images arrivent quand elles veulent", () => {
    const { sound, at, reader, start } = fake();
    const got: number[] = [];
    let first: number | undefined;
    expect(reader.next()).toBeUndefined();
    for (const [i, packets] of [6, 7, 0, 13, 1, 40, 6, 200, 3].entries()) {
      at.frames += packets * 128;
      at.late = [0, 1, 0, -1, 2, 0, 1, -2, 0][i]!;
      const heard = reader.next();
      if (packets === 0) { expect(heard).toBeUndefined(); continue; }
      expect(heard!.cut).toBe(false);
      first ??= heard!.at;
      // L'heure donnée est celle du premier échantillon, à un paquet près.
      expect(Math.abs(heard!.at - (start + got.length / RATE))).toBeLessThan(3 / 1000);
      got.push(...heard!.samples);
    }
    expect(got.length).toBe(at.frames);
    expect(got.every((v, i) => v === sound[i])).toBe(true);
  });

  it("retrouve l'heure juste, même quand la première lecture tombe au mauvais moment", () => {
    // Un ordinateur calcule parfois vingt paquets d'un coup : l'horloge lue juste avant est alors en retard d'autant.
    const { at, reader, start } = fake({ seconds: 9 });
    const first = (at.frames = 9600 - (9600 % 128));
    at.late = -20;
    reader.next();
    at.late = 0;
    let count = 0, last = 0;
    for (let i = 0; i < 400; i++) {
      at.frames += 768;
      const heard = reader.next()!;
      expect(heard.cut).toBe(false);
      last = heard.at - count / RATE;
      count += heard.samples.length;
    }
    expect(count).toBe(at.frames - first);
    expect(Math.abs(last - start - first / RATE)).toBeLessThan(0.001);
  });

  it("dans le silence, se fie à l'horloge", () => {
    const { at, reader } = fake({ silent: true });
    reader.next();
    at.frames += 800;
    expect(reader.next()!.samples.length).toBe(768);
  });

  it("dit quand du son s'est perdu, et repart proprement", () => {
    const { sound, at, reader, start } = fake();
    reader.next();
    at.frames += 1280;
    reader.next();
    // L'onglet a dormi une seconde et demie.
    at.frames += 1.5 * RATE;
    const lost = reader.next()!;
    expect([lost.cut, lost.samples.length]).toEqual([true, 0]);
    at.frames += 1280;
    const again = reader.next()!;
    expect(again.cut).toBe(false);
    expect(again.at).toBeCloseTo(start + (at.frames - 1280) / RATE, 2);
    expect([...again.samples]).toEqual([...sound.subarray(at.frames - 1280, at.frames)]);
  });
});

describe("quand le micro ne s'ouvre pas", () => {
  it("dit pourquoi, avec les mots du joueur et non ceux du navigateur", () => {
    const why = (name: string): string => troubleOf(new DOMException("", name));
    expect([why("NotAllowedError"), why("SecurityError")]).toEqual(["refusé", "refusé"]);
    expect([why("NotFoundError"), why("OverconstrainedError")]).toEqual(["absent", "absent"]);
    expect([why("NotReadableError"), why("AbortError")]).toEqual(["pris", "pris"]);
    expect([why("NotSupportedError"), troubleOf(new TypeError("mediaDevices is undefined"))]).toEqual(["impossible", "impossible"]);
  });
});
