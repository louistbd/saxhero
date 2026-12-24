import { describe, expect, it } from "vitest";
import { heardTime, SteadyClock } from "./clock";

const reading = { currentTime: 10, latency: 0.048, now: 5000 };

describe("heure entendue", () => {
  it("sans repère du navigateur, retire la latence de sortie", () => {
    expect(heardTime({ ...reading, stamp: undefined }, 5000)).toBeCloseTo(9.952);
    expect(heardTime({ ...reading, stamp: {} }, 4900)).toBeCloseTo(9.852);
  });
  it("suit le repère du navigateur, plus précis (Chrome)", () => {
    expect(heardTime({ ...reading, stamp: { contextTime: 9.94, performanceTime: 4995 } }, 5000)).toBeCloseTo(9.945);
  });
  it("écarte un repère qui oublie la latence (Firefox)", () => {
    expect(heardTime({ ...reading, stamp: { contextTime: 10, performanceTime: 5000 } }, 5000)).toBeCloseTo(9.952);
  });
  it("écarte un repère périmé", () => {
    expect(heardTime({ ...reading, stamp: { contextTime: 3, performanceTime: 4990 } }, 5000)).toBeCloseTo(9.952);
  });
});

describe("heure montrée à l'écran", () => {
  /** Un petit hasard, toujours le même. */
  const noise = (i: number): number => ((Math.sin(i * 12.9898) * 43758.5453) % 1);
  /** Le son avance par paquets de `block` secondes, daté à `blur` près ; l'écran dessine à `fps`. Rend les sauts d'une image à l'autre, en secondes. */
  function jolts({ block = 0, blur = 0, fps = 60, seconds = 12, drift = 0 }): { raw: number; steady: number; late: number } {
    const clock = new SteadyClock();
    let raw = 0;
    let steady = 0;
    let late = 0;
    let before: { heard: number; shown: number } | undefined;
    for (let i = 0; i < seconds * fps; i++) {
      const ms = 5000 + (i * 1000) / fps;
      const true_ = (i / fps) * (1 + drift) + 3;
      const heard = (block ? Math.floor(true_ / block) * block + block / 2 : true_) + noise(i) * blur;
      const shown = clock.at(heard, ms);
      if (before && i > fps) {
        raw = Math.max(raw, Math.abs(heard - before.heard - 1 / fps));
        steady = Math.max(steady, Math.abs(shown - before.shown - 1 / fps));
        late = Math.max(late, Math.abs(shown - true_));
      }
      before = { heard, shown };
    }
    return { raw, steady, late };
  }

  for (const fps of [30, 60, 120, 144])
    it(`le son avance par paquets de 10 ms, l'image avance régulièrement (${fps} images par seconde)`, () => {
      const j = jolts({ block: 0.01, blur: 0.002, fps });
      expect(j.raw).toBeGreaterThan(0.003);
      expect(j.steady).toBeLessThan(0.0006);
      expect(j.late).toBeLessThan(0.004);
    });
  it("suit le son quand sa vitesse n'est pas tout à fait celle de l'écran", () => {
    expect(jolts({ drift: 0.002, seconds: 60 }).late).toBeLessThan(0.002);
  });
  it("suit tout de suite une vraie coupure ou une reprise", () => {
    const clock = new SteadyClock();
    for (let i = 0; i < 60; i++) clock.at(3 + i / 60, 5000 + (i * 1000) / 60);
    expect(clock.at(3.5, 6200)).toBeCloseTo(3.5, 6);
    expect(clock.at(9, 6216)).toBeCloseTo(9, 6);
  });
  it("rattrape sans saut un petit accroc du son", () => {
    const clock = new SteadyClock();
    let shown = 0;
    let worst = 0;
    for (let i = 0; i < 240; i++) {
      const next = clock.at(3 + i / 60 - (i >= 60 ? 0.03 : 0), 5000 + (i * 1000) / 60);
      if (i) worst = Math.max(worst, Math.abs(next - shown - 1 / 60));
      shown = next;
    }
    expect(worst).toBeLessThan(0.0015);
    expect(shown).toBeCloseTo(3 + 239 / 60 - 0.03, 2);
  });
});
