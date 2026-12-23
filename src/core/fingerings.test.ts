import { describe, expect, it } from "vitest";
import { FINGERING_CHART, fingeringsFor, primaryFingering, soundingPitch, whichFingering } from "./fingerings";
import { HIGHEST_WRITTEN, LOWEST_WRITTEN, parsePitch, pitchToMidi } from "./pitch";
import { fingering, SAX_KEYS, type SaxKey } from "./keys";

const M = (t: string): number => pitchToMidi(parsePitch(t));

/**
 * Tablature publiée (voir docs/sources.md), recopiée indépendamment du code du jeu :
 * T = octave, 123 = main gauche, 456 = main droite.
 */
const PUBLISHED: [string, string[]][] = [
  ["Bb3", ["123456 lBb", "123456 lBb lC"]],
  ["B3", ["123456 lB", "123456 lB lC"]],
  ["C4", ["123456 lC"]],
  ["C#4", ["123456 lC#", "123456 lC# lC"]],
  ["D4", ["123456"]],
  ["Eb4", ["123456 Eb"]],
  ["E4", ["12345"]],
  ["F4", ["1234"]],
  ["F#4", ["1235", "1234 tr"]],
  ["G4", ["123"]],
  ["G#4", ["123 G#"]],
  ["A4", ["12"]],
  ["Bb4", ["12 sBb", "1 bis", "15", "14"]],
  ["B4", ["1"]],
  ["C5", ["2", "1 sC"]],
  ["C#5", [""]],
  ["D5", ["T123456"]],
  ["Eb5", ["T123456 Eb"]],
  ["E5", ["T12345"]],
  ["F5", ["T1234"]],
  ["F#5", ["T1235", "T1234 tr"]],
  ["G5", ["T123"]],
  ["G#5", ["T123 G#"]],
  ["A5", ["T12"]],
  ["Bb5", ["T12 sBb", "T1 bis", "T15"]],
  ["B5", ["T1"]],
  ["C6", ["T2", "T1 sC"]],
  ["C#6", ["T"]],
  ["D6", ["T pD"]],
  ["Eb6", ["T pD pEb"]],
  ["E6", ["T pD pEb sE", "T23 fF"]],
  ["F6", ["T pD pEb pF sE", "T2 fF"]],
  ["F#6", ["T pD pEb pF sE hF#", "T2 fF sBb", "T2 fF hF#"]],
];
const CODE: Record<string, SaxKey> = {
  T: "octave", "1": "g1", "2": "g2", "3": "g3", "4": "d1", "5": "d2", "6": "d3",
  lBb: "siBemolGrave", lB: "siGrave", "lC#": "doDieseGrave", lC: "cleDo", Eb: "cleMib", "G#": "solDiese",
  sBb: "coteSib", sC: "coteDo", sE: "coteMi", bis: "bis", tr: "faDieseTrille",
  pD: "paumeRe", pEb: "paumeMib", pF: "paumeFa", fF: "faFourche", "hF#": "faDieseAigu",
};
function decode(text: string): Set<SaxKey> {
  const keys = new Set<SaxKey>();
  for (const word of text.split(" ").filter(Boolean)) {
    if (CODE[word]) keys.add(CODE[word]);
    else for (const c of word) keys.add(CODE[c]!);
  }
  return keys;
}

describe("doigtés publiés", () => {
  it("couvre toute l'étendue de l'alto", () => {
    expect(PUBLISHED.map(([n]) => M(n))).toEqual(
      Array.from({ length: HIGHEST_WRITTEN - LOWEST_WRITTEN + 1 }, (_, i) => LOWEST_WRITTEN + i),
    );
  });
  for (const [note, list] of PUBLISHED)
    for (const text of list)
      it(`${note} : ${text || "aucune clé"}`, () => expect(soundingPitch(decode(text))).toBe(M(note)));
});

/**
 * Deuxième table, indépendante : paquet Rust `sax-fingering-chart` 0.2.5, `cfg.ron` (voir docs/sources.md),
 * recopiée en entier sauf trois lignes, qui contredisent les autres sources :
 * si♭ grave avec la clé de mi♭, ré médium avec la clé de si grave, et fa♯ médium de trille sans l'octave.
 */
const SECOND: [string, string[]][] = [
  ["B3", ["123456 lB lC"]], ["C4", ["123456 lC"]], ["C#4", ["123456 lC lC#"]], ["D4", ["123456"]], ["Eb4", ["123456 Eb"]],
  ["E4", ["12345"]], ["F4", ["1234"]], ["F#4", ["1235"]], ["G4", ["123"]], ["G#4", ["123 G#"]], ["A4", ["12", "12 G#"]],
  ["Bb4", ["14", "12 sBb", "1 bis"]], ["B4", ["1", "1 sBb"]], ["C5", ["2", "1 sC"]], ["C#5", ["", "T3"]],
  ["D5", ["T123456"]], ["Eb5", ["T123456 Eb"]], ["E5", ["T12345"]], ["F5", ["T1234"]], ["F#5", ["T1235"]], ["G5", ["T123"]], ["G#5", ["T123 G#"]],
  ["A5", ["T12"]], ["Bb5", ["T14", "T12 sBb", "T1 bis"]], ["B5", ["T1"]], ["C6", ["T2", "T1 sC"]], ["C#6", ["T", "T45"]],
  ["D6", ["T pD"]], ["Eb6", ["T pD pEb"]], ["E6", ["T pD pEb sE", "T23 fF"]], ["F6", ["T pD pEb pF sE", "T2 fF"]],
];

/** Usages décrits en toutes lettres par des saxophonistes, un par un dans docs/sources.md. */
const DESCRIBED: [string, string, string][] = [
  ["C#5", "T35", "do♯ médium assoupli, avec le majeur droit en plus"],
  ["C#5", "T123456 lC lC#", "do♯ « long » : do♯ grave et octave"],
  ["D5", "123456 pD", "ré médium, clé de paume à la place de l'octave"],
  ["D5", "T123456 pD", "ré médium ouvert par la clé de paume ré"],
  ["D5", "2 pD", "trille do-ré"],
  ["D5", "2 pEb", "trille do-ré à l'alto"],
  ["D6", "T pEb", "ré aigu près du do"],
  ["Eb5", "sE", "trille do♯-ré♯ avec la clé de mi aigu"],
  ["Eb6", "T sE", "le même trille, une octave plus haut"],
  ["E6", "T pD sE", "mi aigu sans la clé de paume mi♭"],
];

describe("deuxième table publiée", () => {
  for (const [note, list] of SECOND)
    for (const text of list)
      it(`${note} : ${text || "aucune clé"}`, () => expect(soundingPitch(decode(text))).toBe(M(note)));
});

describe("usages décrits par des saxophonistes", () => {
  for (const [note, text, use] of DESCRIBED)
    it(`${use} (${note} : ${text})`, () => expect(soundingPitch(decode(text))).toBe(M(note)));
});

describe("clés de l'aigu incomplètes : déduit, à confirmer", () => {
  it("une clé isolée sonne un demi-ton sous sa note", () => {
    for (const [text, note] of [["T pEb", "D6"], ["T sE", "Eb6"], ["T pF", "E6"], ["T hF#", "F6"]] as const)
      expect(soundingPitch(decode(text))).toBe(M(note));
  });
  it("oublier une seule clé en dessous laisse la note", () => {
    for (const [text, note] of [["T pD pEb pF", "F6"], ["T pEb pF sE", "F6"], ["T pD pEb pF hF#", "F#6"]] as const)
      expect(soundingPitch(decode(text))).toBe(M(note));
  });
  it("ajouter une clé ne fait jamais baisser la note", () => {
    const high = ["pD", "pEb", "sE", "pF", "hF#"];
    for (let mask = 0; mask < 32; mask++)
      for (let i = 0; i < 5; i++) {
        const keys = high.filter((_, j) => mask & (1 << j));
        const more = high.filter((_, j) => (mask | (1 << i)) & (1 << j));
        expect(soundingPitch(decode(["T", ...more].join(" ")))).toBeGreaterThanOrEqual(soundingPitch(decode(["T", ...keys].join(" "))));
      }
  });
});

describe("table des doigtés du jeu", () => {
  it("donne à chaque note un doigté principal qui sonne juste", () => {
    for (let m = LOWEST_WRITTEN; m <= HIGHEST_WRITTEN; m++) {
      expect(FINGERING_CHART.has(m)).toBe(true);
      for (const f of fingeringsFor(m)) expect(soundingPitch(f.keys)).toBe(m);
    }
  });
  it("suit la conception pour les doigtés de base", () => {
    expect([...primaryFingering(M("A4"))]).toEqual(["g1", "g2"]);
    expect(primaryFingering(M("C#5")).size).toBe(0);
    expect(primaryFingering(M("Bb4"))).toEqual(fingering("g1", "g2", "coteSib"));
  });
  it("reconnaît le doigté employé", () => {
    expect(whichFingering(fingering("g1", "d1"))?.name).toContain("fourche");
    expect(whichFingering(fingering("g1", "g3"))).toBeUndefined();
  });
});

describe("mauvais doigtés : la mauvaise note, comme sur un vrai sax", () => {
  it("oublier l'octave fait sonner l'octave du dessous", () => {
    for (let m = M("D5"); m <= M("C#6"); m++) {
      const keys = new Set(primaryFingering(m));
      keys.delete("octave");
      expect(soundingPitch(keys)).toBe(m - 12);
    }
  });
  it("lever un doigt au milieu ouvre un trou plus haut", () => {
    expect(soundingPitch(decode("12456"))).toBe(M("A4"));
    expect(soundingPitch(decode("23456"))).toBe(M("C5"));
    expect(soundingPitch(decode("456"))).toBe(M("C#5"));
  });
  it("les clés de l'auriculaire gauche ouvrent le sol♯ (sol♯ articulé)", () => {
    expect(soundingPitch(decode("123 lB"))).toBe(M("G#4"));
    expect(soundingPitch(decode("123 lC#"))).toBe(M("G#4"));
    expect(soundingPitch(decode("1234 G#"))).toBe(M("F4"));
  });
  it("le ré aigu sans octave donne un ré médium", () => {
    expect(soundingPitch(decode("pD"))).toBe(M("D5"));
  });
  it("produit toujours une note de l'étendue, quelle que soit la combinaison", () => {
    let seed = 7;
    for (let i = 0; i < 20000; i++) {
      const keys = new Set<SaxKey>();
      for (const k of SAX_KEYS) {
        seed = (seed * 1103515245 + 12345) % 2147483648;
        if (seed / 2147483648 < 0.3) keys.add(k);
      }
      const p = soundingPitch(keys);
      expect(p).toBeGreaterThanOrEqual(LOWEST_WRITTEN);
      expect(p).toBeLessThanOrEqual(HIGHEST_WRITTEN);
    }
  });
});
