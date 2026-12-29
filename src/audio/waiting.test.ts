import { describe, expect, it } from "vitest";
import { WaitingBand, type Touch } from "./waiting";

/** Ce qu'a donné une touche : quand elle part, quand elle s'éteint, quand sa source s'arrête. */
interface Heard { readonly name: string; readonly at: number; fades: number | undefined; stops: number | undefined }

/** Un contexte audio qu'on avance à la main. */
function stage(touches: readonly (readonly [name: string, start: number, end: number, delay?: number, who?: string])[]) {
  const heard: Heard[] = [];
  const ctx = { currentTime: 100 };
  const door = () => {
    let mine: Heard | undefined;
    const planned: number[] = [];
    const gain = {
      value: 1,
      cancelScheduledValues: (from: number) => { while (planned.length && planned.at(-1)! >= from) planned.pop(); if (mine) mine.fades = planned.at(-1); },
      setTargetAtTime: (to: number, at: number) => { expect(to).toBe(0); expect(at).toBeGreaterThanOrEqual(ctx.currentTime); planned.push(at); mine!.fades = planned[0]; },
    };
    return { gain, connect: () => {}, disconnect: () => {}, take: (h: Heard) => { mine = h; } };
  };
  const parts = touches.map(([name, start, end, delay = 0, who]): Touch => ({
    start, end, delay, who, into: {} as AudioNode,
    play: (at, out) => {
      expect(at).toBeGreaterThanOrEqual(ctx.currentTime);
      const mine: Heard = { name, at, fades: undefined, stops: undefined };
      (out as unknown as ReturnType<typeof door>).take(mine);
      heard.push(mine);
      return { stop: (when: number) => { mine.stops = when; }, addEventListener: () => {} } as unknown as AudioScheduledSourceNode;
    },
  }));
  const band = new WaitingBand({ get currentTime() { return ctx.currentTime; }, createGain: door } as unknown as BaseAudioContext, parts);
  /** Laisse passer le temps, comme la minuterie du moteur. */
  const wait = (seconds: number): void => { for (let t = 0; t < seconds - 1e-9; t += 0.025) { ctx.currentTime += 0.025; band.feed(); } };
  /** Ce qu'on a vraiment entendu : pas ce qui était prévu puis annulé avant l'heure. */
  const sounds = (): Heard[] => heard.filter((h) => h.stops === undefined || h.stops > h.at);
  return { band, wait, heard: sounds, now: () => ctx.currentTime };
}

describe("l'orchestre qui attend", () => {
  const steady: Parameters<typeof stage>[0] = [["basse 1", 0, 0.5], ["accord 1", 0, 1], ["basse 2", 0.5, 1], ["basse 3", 1, 1.5], ["accord 2", 1.25, 2], ["basse 4", 1.5, 2]];

  it("joue tout de suite ce qui tombe avec la note, et la suite à l'allure du joueur, sans dépasser la note suivante", () => {
    const { band, wait, heard } = stage(steady);
    band.go(0, 1, 2);
    wait(8);
    expect(heard().map((h) => h.name)).toEqual(["basse 1", "accord 1", "basse 2"]);
    expect(heard()[0]!.at).toBeCloseTo(100, 1);
    expect(heard()[2]!.at - heard()[0]!.at).toBeCloseTo(1);
  });
  it("tient l'accord tant que la note suivante n'est pas jouée, puis le lâche quand on repart", () => {
    const { band, wait, heard, now } = stage(steady);
    band.go(0, 1, 1);
    wait(3);
    const [first, chord, second] = heard();
    expect(first!.fades! - first!.at).toBeCloseTo(0.5);
    expect([chord!.fades, second!.fades]).toEqual([undefined, undefined]);
    band.go(1, 2, 1);
    expect(chord!.fades).toBeCloseTo(now(), 1);
    expect(second!.fades).toBeCloseTo(now(), 1);
  });
  it("chaque musicien tient sa dernière note jusqu'à la suivante du joueur, même courte ; les autres gardent leur longueur", () => {
    const { band, wait, heard, now } = stage([["la-mi", 0, 0.2, 0, "piano"], ["la-do", 0.5, 0.7, 0, "piano"], ["la", 0, 0.6, 0, "basse"], ["l'air", 0, 0.8]]);
    band.go(0, 1, 1);
    wait(3);
    const fades = (): (string | undefined)[] => heard().map((h) => (h.fades === undefined ? `${h.name} tient` : `${h.name} ${(h.fades - 100).toFixed(1)}`));
    expect(fades()).toEqual(["la-mi 0.2", "la tient", "l'air 0.8", "la-do tient"]);
    // Le joueur repart : l'accord est fini depuis longtemps, il s'éteint.
    band.go(1, 2, 1);
    expect(heard().find((h) => h.name === "la-do")!.fades).toBeCloseTo(now(), 1);
    expect(heard().find((h) => h.name === "la")!.fades).toBeCloseTo(now(), 1);
  });
  it("une note qui déborde sur la suite n'est pas coupée quand on repart", () => {
    const { band, wait, heard, now } = stage([["ronde", 0, 2], ["basse", 1, 2]]);
    band.go(0, 0.5, 1);
    wait(1);
    band.go(0.5, 1, 1);
    expect(heard()[0]!.fades).toBeUndefined();
    wait(0.5);
    band.go(1, 3, 1);
    expect(heard()[0]!.fades! - now()).toBeCloseTo(1, 1);
  });
  it("si le joueur va plus vite, ce qui n'a pas encore sonné s'efface", () => {
    const { band, wait, heard } = stage([["un", 0, 0.5], ["et", 0.25, 0.5], ["deux", 0.5, 1]]);
    band.go(0, 0.5, 1);
    wait(0.1); // « et » est déjà programmé, mais pas encore entendu
    band.go(0.5, 1, 1);
    wait(2);
    expect(heard().map((h) => h.name)).toEqual(["un", "deux"]);
  });
  it("au premier départ, prend l'accord en route : on n'entre pas dans le silence", () => {
    const { band, wait, heard } = stage([["accord", 0, 1], ["fini", 0, 0.5], ["basse", 1, 2]]);
    band.go(0.5, 1, 1);
    wait(1);
    expect(heard().map((h) => h.name)).toEqual(["accord"]);
    band.go(1, 2, 1);
    expect(heard().map((h) => h.name)).toEqual(["accord", "basse"]);
  });
  it("garde le petit retard de la main qui égrène", () => {
    const { band, heard } = stage([["do", 0, 1], ["mi", 0, 1, 0.02]]);
    band.go(0, 1, 1);
    expect(heard()[1]!.at - heard()[0]!.at).toBeCloseTo(0.02);
  });
  it("s'arrête net, ou laisse sonner la fin, et ne joue plus rien ensuite", () => {
    for (const ringing of [false, true]) {
      const { band, wait, heard, now } = stage(steady);
      band.go(0, 1, 1);
      wait(0.1);
      band.stop(ringing);
      const [first] = heard();
      expect(first!.fades).toBeCloseTo(now(), 1);
      expect(first!.stops! - now() > 0.5).toBe(ringing);
      wait(3);
      expect(heard()).toHaveLength(2);
    }
  });
});
