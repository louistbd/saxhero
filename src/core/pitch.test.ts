import { describe, expect, it } from "vitest";
import { frenchName, frenchNameOfMidi, HIGHEST_WRITTEN, LOWEST_WRITTEN, midiToPitch, parsePitch, pitchToMidi, registerName, staffDegree, writtenToConcert } from "./pitch";

describe("hauteurs", () => {
  it("lit et nomme les notes", () => {
    expect(pitchToMidi(parsePitch("C4"))).toBe(60);
    expect(pitchToMidi(parsePitch("F#5"))).toBe(78);
    expect(frenchName(parsePitch("Bb4"))).toBe("si♭");
    expect(frenchNameOfMidi(66)).toBe("fa♯");
    expect(() => parsePitch("H2")).toThrow();
  });
  it("transpose pour l'alto : un do écrit sonne mi♭", () => {
    expect(frenchNameOfMidi(writtenToConcert(72))).toBe("mi♭");
    expect(writtenToConcert(LOWEST_WRITTEN)).toBe(49);
    expect(writtenToConcert(HIGHEST_WRITTEN)).toBe(81);
  });
  it("fait l'aller-retour sur toute l'étendue", () => {
    for (let m = LOWEST_WRITTEN; m <= HIGHEST_WRITTEN; m++) expect(pitchToMidi(midiToPitch(m))).toBe(m);
  });
  it("place les notes sur la portée", () => {
    expect(staffDegree(parsePitch("G4")) - staffDegree(parsePitch("E4"))).toBe(2);
    expect(staffDegree(parsePitch("F#4"))).toBe(staffDegree(parsePitch("F4")));
  });
  it("nomme les registres", () => {
    expect([73, 74, 85, 86].map(registerName)).toEqual(["grave", "médium", "médium", "aigu"]);
  });
});
