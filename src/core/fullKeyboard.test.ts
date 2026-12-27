import { describe, expect, it } from "vitest";
import { FINGERING_CHART, primaryFingering } from "./fingerings";
import { around, crowd, USUAL_ROOM } from "./fullKeyboard";
import type { Key } from "./keys";

const RE: readonly Key[] = ["g1", "g2", "g3", "d1", "d2", "d3"];
/** Les notes dont le doigté montré demande plus de six touches. */
const BIG = [58, 59, 60, 61, 63, 74, 75];

describe("un clavier plein", () => {
  it("six touches suffisent à toutes les notes, sauf sept", () => {
    const size = (midi: number): number => [...primaryFingering(midi)].filter((k, _, all) => !(k === "g1" && all.includes("bis"))).length;
    expect([...FINGERING_CHART.keys()].filter((m) => size(m) > USUAL_ROOM).sort((a, b) => a - b)).toEqual(BIG);
  });
  it("six doigts posés : c'est un ré grave, ou n'importe lequel des grands doigtés", () => {
    expect(crowd(RE)).toEqual({ beyond: BIG });
    expect(crowd(["octave", "g1", "g2", "g3", "d1", "d2"])).toEqual({ beyond: BIG });
  });
  it("quand ces touches ne font aucune note, il en manque une : la plus simple est la bonne", () => {
    expect(crowd(["octave", "g1", "g2", "g3", "d1", "d3"])!.guess).toEqual({ midi: 74, keys: primaryFingering(74) });
    expect(crowd(["octave", "g2", "g3", "d1", "d2", "d3"])!.guess!.midi).toBe(74);
    expect(crowd(["g1", "g2", "g3", "d1", "d2", "cleDo"])!.guess!.midi).toBe(60);
    expect(crowd(["g1", "g2", "g3", "d1", "d2", "cleMib"])!.guess!.midi).toBe(63);
  });
  it("une touche déjà lâchée semble encore tenue : le clavier plein n'a pas pu le dire", () => {
    expect(crowd(["solDiese", "g1", "g2", "g3", "d1", "d2"])).toEqual({ beyond: BIG });
    // Du do♯ grave au mi♭ grave, deux petites clés sont lâchées d'un coup.
    expect(crowd(["g1", "g2", "g3", "d1", "cleDo", "doDieseGrave"])!.beyond).toContain(63);
    // Du mi♭ médium au mi♭ grave : l'octave est lâchée, mais on ne le voit pas.
    expect(crowd(["octave", "g1", "g2", "g3", "d1", "cleMib"])!.beyond).toContain(63);
  });
  it("des doigts qui n'ont rien à voir restent une fausse note", () => {
    expect(crowd(["octave", "paumeRe", "paumeMib", "paumeFa", "coteMi", "faDieseAigu"])).toBeUndefined();
    expect(crowd(["octave", "g1", "g2", "solDiese", "coteSib", "faDieseTrille"])).toBeUndefined();
  });
  it("sur un clavier encore plus limité, le ré et le mi deviennent de grands doigtés", () => {
    expect(crowd(["g1", "g2", "g3", "d1", "d2"])!.beyond).toContain(62);
    expect(crowd(["octave", "g1", "g2", "g3", "d1"])!.beyond).toEqual(expect.arrayContaining([76, 74]));
  });
  it("retrouve le doigté de la note attendue, avec la touche qu'on ne voit pas", () => {
    expect(around(RE, 74)).toBe(primaryFingering(74));
    expect(around(["g1", "g2", "g3", "d1", "d2", "doDieseGrave"], 61)).toEqual(new Set(["g1", "g2", "g3", "d1", "d2", "d3", "doDieseGrave"]));
  });
});
