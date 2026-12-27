import { describe, expect, it, vi } from "vitest";
import { findOnset, Studio } from "./studio";
import { EFFECTS } from "./types";

describe("attaque d'un son décodé", () => {
  it("est le premier instant où le son dépasse le dixième de sa crête, en secondes", () => {
    const a = new Float32Array(1000);
    a[200] = 0.09;
    a[300] = -0.11;
    a[500] = 1;
    expect(findOnset(a, 1000)).toBeCloseTo(0.3);
  });
  it("vaut zéro pour un son muet", () => expect(findOnset(new Float32Array(1000), 1000)).toBe(0));
});

/** Un contexte audio qui ne fait rien : ses nœuds acceptent tout. `made` compte les sons calculés. */
function silent() {
  const made: number[] = [];
  const node = (): object => {
    const target: Record<PropertyKey, unknown> = {};
    return new Proxy(target, {
      get: (_, key) => (key in target ? target[key] : key === "connect" ? (to: unknown) => to : /^(set|start|stop|linear|exponential|cancel|add)/.test(String(key)) ? () => undefined : (target[key] = { value: 0, setTargetAtTime: () => undefined })),
    });
  };
  const context = new Proxy({} as Record<PropertyKey, unknown>, {
    get: (_, key) => {
      if (key === "sampleRate") return 8000;
      if (key === "currentTime") return 0;
      if (key === "createBuffer") return (_channels: number, length: number) => { made.push(length); return { copyToChannel: () => undefined, length }; };
      if (key === "decodeAudioData") return () => Promise.resolve({ sampleRate: 8000, getChannelData: () => new Float32Array(8).fill(1) });
      return String(key).startsWith("create") ? node : node();
    },
  });
  return { context: context as unknown as BaseAudioContext, made };
}

describe("chargement des sons", () => {
  it("les bruitages se calculent un par un, entre deux fichiers reçus : la page ne se fige pas", async () => {
    const { context, made } = silent();
    const studio = new Studio(context);
    const arrive: (() => void)[] = [];
    const read = vi.fn(() => new Promise<ArrayBuffer>((r) => { arrive.push(() => { r(new ArrayBuffer(8)); }); }));
    const progress: number[] = [];
    const loading = studio.load(read, (ratio) => progress.push(ratio));
    // La voix du joueur a sa salle et son balancement, tout de suite. Le reste attend son tour.
    const start = made.length;
    expect(start).toBeLessThan(5);
    let most = 0;
    for (const next of arrive) {
      const before = made.length;
      next();
      await new Promise((r) => { setTimeout(r, 0); });
      most = Math.max(most, made.length - before);
    }
    await loading;
    expect(most).toBe(1);
    expect(made.length - start).toBe(EFFECTS.length + 12);
    expect(progress.at(-1)).toBe(1);
  });
});
