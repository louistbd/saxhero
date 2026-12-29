import { describe, expect, it } from "vitest";
import type { Heard } from "./ear";
import { isCentred, placesOf, sideAt, votesOf, type Place } from "./places";
import { RATE } from "./pulse";
import { air, AIR, bass, CENTRE, guitar, piano, scene, singer, type Sound } from "./stage.fixture";
import { finish } from "./work";

const votes = ([left, right]: Sound, notes: readonly Heard[] = AIR, cents = 0) => finish(votesOf(left, right, notes, cents));
const places = (...args: Parameters<typeof votes>): readonly Place[] => placesOf(votes(...args));
const band = (seconds = 5) => [piano(seconds), guitar(seconds), bass(seconds)];

describe("d'où vient l'air", () => {
  it.each([["au milieu", CENTRE], ["à gauche", 0.1], ["un peu à droite", 1.05], ["tout à droite", Math.PI / 2]] as const)("%s, avec l'orchestre autour", (_, side) => {
    const [only, ...more] = places(scene([singer(side), ...band()]));
    expect(more).toEqual([]);
    expect(only!.from).toBe(0);
    expect(only!.side).toBeCloseTo(side, 1);
  });
  it("même s'il ne joue pas plus fort que les autres, si le disque est un peu haut, et si l'air a quelques fausses notes", () => {
    const wrong = AIR.map((n, i) => (i === 2 || i === 5 ? { ...n, midi: n.midi + 4 } : n));
    expect(places(scene([singer(CENTRE, 0.15), ...band()], { cents: 35 }), wrong, 35)).toEqual([{ from: 0, side: CENTRE }]);
  });
  it("clairement du milieu, ou non : cela décide s'il faut réécouter", () => {
    expect(isCentred(votes(scene([singer(CENTRE), ...band()])))).toBe(true);
    for (const side of [0.1, 0.5, 1.05, 1.5]) expect(isCentred(votes(scene([singer(side), ...band()]))), `place ${side}`).toBe(false);
    expect(isCentred([])).toBe(false);
  });
  it("à un cheveu du milieu, il est au milieu : presque tous les disques sont faits comme ça", () => {
    expect(places(scene([singer(CENTRE + 0.04), ...band()]))).toEqual([{ from: 0, side: CENTRE }]);
  });
  it("un refrain où l'on entend surtout une guitare, à droite, ne fait pas quitter le chanteur : le moindre doute profite au milieu", () => {
    const [verse, chorus] = [air([69, 71, 74, 72, 71, 69, 74, 71, 69, 72, 74, 71, 69, 71]), air([76, 79, 83, 81, 79, 76, 74, 79], 7.2)];
    const song = scene([singer(CENTRE, 0.3, verse), singer(1.5, 0.3, chorus), ...band(12)], { seconds: 12 });
    expect(places(song, [...verse, ...chorus])).toEqual([{ from: 0, side: CENTRE }]);
  });
  it("quand personne ne se détache, il est au milieu aussi", () => {
    // Huit musiciens, de gauche à droite, jouent chacun une note.
    const everywhere = AIR.map((n, i) => singer(((i * 3) % 8) * (Math.PI / 14), 0.3, [n]));
    expect(places(scene([...everywhere, bass()]))).toEqual([{ from: 0, side: CENTRE }]);
  });
  it("sans air, dans le silence, ou si les notes tombent hors du disque : au milieu, sans deviner", () => {
    const middle = [{ from: 0, side: CENTRE }];
    expect(places(scene(band()), [])).toEqual(middle);
    expect(places([new Float32Array(RATE), new Float32Array(RATE)])).toEqual(middle);
    expect(places(scene(band()), [{ midi: 69, start: 99, end: 100, legato: false }, { midi: 69, start: -3, end: -2, legato: false }])).toEqual(middle);
  });
});

describe("deux solistes", () => {
  const [first, second] = [air([64, 67, 72, 71, 67, 69, 65, 72, 74, 72, 67, 64]), air([60, 64, 65, 69, 67, 64, 62, 67, 71, 69, 65, 60], 6.2)];
  it("qui se relaient sont trouvés chacun à sa place, et le relais à une note près", () => {
    const found = places(scene([singer(0.1, 0.3, first), singer(1.45, 0.3, second), ...band(13)], { seconds: 13 }), [...first, ...second]);
    expect(found).toHaveLength(2);
    expect(found[0]!.side).toBeCloseTo(0.1, 1);
    expect(found[1]!.side).toBeCloseTo(1.45, 1);
    expect(found[1]!.from).toBeGreaterThan(5.5);
    expect(found[1]!.from).toBeLessThan(6.7);
  });
  it("une seule note venue d'ailleurs ne fait pas changer de place", () => {
    const stray = first.map((_, i) => (i === 6 ? 1.45 : 0.1));
    const found = places(scene([...first.map((n, i) => singer(stray[i]!, 0.3, [n])), ...band(7)], { seconds: 7 }), first);
    expect(found).toHaveLength(1);
    expect(found[0]!.side).toBeCloseTo(0.1, 1);
  });
});

describe("la place à un instant du fichier", () => {
  const two = [{ from: 0, side: 0.1 }, { from: 6, side: 1.4 }];
  it.each([[-3, 0.1], [0, 0.1], [5.99, 0.1], [6, 1.4], [99, 1.4]])("à %s secondes : %s", (t, side) => expect(sideAt(two, t)).toBe(side));
});
