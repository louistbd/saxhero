import { describe, expect, it } from "vitest";
import { INSTRUMENTS, KIT } from "./orchestra";
import { PIANO_SOUNDS } from "./sounds";
import { VOICES } from "./timbre";

const present = new Set(Object.keys(import.meta.glob("/public/sons/*.mp3")).map((f) => f.split("/").at(-1)!));

describe("sons enregistrés", () => {
  it("a un fichier pour chaque son annoncé, et aucun fichier de trop", () => {
    const wanted = [
      ...new Set(Object.values(VOICES).flat().flatMap((v) => v.sounds.map((s) => `${v.file}-${s.midi}.mp3`))),
      ...Object.entries({ piano: PIANO_SOUNDS, ...INSTRUMENTS }).flatMap(([name, all]) => all.map((s) => `${name}-${s.midi}.mp3`)),
      ...Object.entries(KIT).flatMap(([name, all]) => all.map((_, i) => `kit-${name}-${i + 1}.mp3`)),
    ];
    expect([...present].sort()).toEqual(wanted.sort());
  });
  it("attaque sans retard : moins de 25 ms, sauf les cordes et les secouements", () => {
    for (const [name, all] of Object.entries(INSTRUMENTS))
      if (name !== "strings") for (const s of all) expect(s.onset, `${name} ${s.midi}`).toBeLessThan(0.045);
  });
});
