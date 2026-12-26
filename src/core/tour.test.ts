import { describe, expect, it } from "vitest";
import { SONGS } from "../songs";
import { newsFrom, nextSong, STOPS, stopGoal, tourRank, tourState, type Stop } from "./tour";

const [D, C, B] = [1, 2, 3];
type Ranks = Readonly<Record<string, number>>;
const of = (ranks: Ranks) => (id: string): number | undefined => ranks[id];
/** Le même rang partout dans une ville, rappel compris. */
const all = (stop: Stop, rank: number): Ranks => Object.fromEntries([...stop.songs, stop.encore].map((id) => [id, rank]));
const [first, second, third] = STOPS as readonly [Stop, Stop, Stop, ...Stop[]];
const last = STOPS.at(-1)!;
const everywhere = (rank: number): Ranks => Object.assign({}, ...STOPS.map((stop) => all(stop, rank)));

describe("le programme de la tournée", () => {
  it("passe par huit villes, de La Nouvelle-Orléans à Paris", () => {
    expect(STOPS.map((s) => s.name)).toEqual(["La Nouvelle-Orléans", "Memphis", "Saint-Louis", "Kansas City", "Chicago", "Harlem", "Broadway", "Paris"]);
  });
  it("donne quatre morceaux et un rappel par ville, tous dans le jeu, et jamais deux fois le même", () => {
    const played = STOPS.flatMap((s) => [...s.songs, s.encore]);
    expect(STOPS.map((s) => s.songs.length)).toEqual(STOPS.map(() => 4));
    expect(played.filter((id) => !SONGS.some((s) => s.id === id))).toEqual([]);
    expect(new Set(played).size).toBe(played.length);
  });
  it("ne joue à Kansas City que des airs enregistrés par Charlie Parker, comme c'est écrit sur l'affiche", () => {
    const { songs, encore } = STOPS.find((s) => s.id === "kansas-city")!;
    expect([...songs, encore].filter((id) => !SONGS.find((s) => s.id === id)?.playedBy?.includes("Charlie Parker"))).toEqual([]);
  });
});

describe("la route", () => {
  it("remonte le Mississippi en bateau, continue par le train, et traverse l'océan", () => {
    expect(STOPS.map((s) => s.by)).toEqual(["vapeur", "vapeur", "vapeur", "train", "train", "train", "train", "paquebot"]);
  });
});

describe("où en est la tournée", () => {
  it("commence dans la première ville, la seule ouverte", () => {
    const state = tourState(of({}));
    expect(state.map((s) => s.open)).toEqual(STOPS.map((_, i) => i === 0));
    expect(state[0]).toMatchObject({ passed: 0, encore: false, won: false, full: false });
  });
  it("demande un rappel après trois morceaux sur quatre au rang C", () => {
    const [a, b, c] = first.songs as [string, string, string];
    expect(tourState(of({ [a]: C, [b]: C, [c]: D }))[0]).toMatchObject({ passed: 2, encore: false });
    expect(tourState(of({ [a]: C, [b]: C, [c]: C }))[0]).toMatchObject({ passed: 3, encore: true, won: false });
  });
  it("donne la ville quand le rappel est réussi, et ouvre la suivante seulement", () => {
    const state = tourState(of(all(first, C)));
    expect(state[0]).toMatchObject({ won: true, full: false });
    expect(state.map((s) => s.open)).toEqual(STOPS.map((_, i) => i <= 1));
  });
  it("ne donne pas la ville pour un rappel réussi sans les morceaux d'avant", () => {
    expect(tourState(of({ [first.encore]: B }))[0]).toMatchObject({ encore: false, won: false });
  });
  it("affiche complet quand les cinq morceaux sont au rang B", () => {
    expect(tourState(of(all(first, B)))[0]!.full).toBe(true);
    expect(tourState(of({ ...all(first, B), [first.songs[3]!]: C }))[0]).toMatchObject({ won: true, full: false });
  });
  it("compte ce qui est déjà gagné, de ville en ville, mais ne saute pas une ville", () => {
    const state = tourState(of({ ...all(first, C), ...all(second, B), ...all(STOPS[3]!, B) }));
    expect(state.map((s) => s.won).slice(0, 4)).toEqual([true, true, false, false]);
    expect(state[2]!.open).toBe(true);
    expect(state[3]).toMatchObject({ open: false, encore: false, full: false });
  });
});

describe("ce qu'une partie change à la tournée", () => {
  const [a, b, c, d] = first.songs as [string, string, string, string];
  const news = (id: string, before: Ranks, now: number): ReturnType<typeof newsFrom> => newsFrom(id, of(before), of({ ...before, [id]: Math.max(now, before[id] ?? -1) }));
  it("rien pour un morceau hors tournée, ou dans une ville encore fermée", () => {
    expect(news("jingle", {}, B)).toBeUndefined();
    expect(news(third.songs[0]!, {}, B)).toBeUndefined();
  });
  it("dit où on en est après un morceau", () => {
    expect(news(a, {}, C)).toMatchObject({ what: undefined, state: { stop: first, passed: 1 } });
    expect(news(a, {}, D)).toMatchObject({ what: undefined, state: { stop: first, passed: 0 } });
  });
  it("annonce le rappel, une seule fois", () => {
    expect(news(c, { [a]: C, [b]: C }, C)!.what).toBe("rappel");
    expect(news(d, { [a]: C, [b]: C, [c]: C }, C)!.what).toBeUndefined();
  });
  it("annonce la ville gagnée, avec la suivante", () => {
    const before = { [a]: C, [b]: C, [c]: C };
    expect(news(first.encore, before, D)!.what).toBeUndefined();
    expect(news(first.encore, before, C)).toMatchObject({ what: "ville", next: second });
  });
  it("annonce la ville même quand c'est un morceau qui débloque un rappel déjà réussi", () => {
    expect(news(c, { [a]: C, [b]: C, [first.encore]: C }, C)!.what).toBe("ville");
  });
  it("annonce la fin de la tournée dans la dernière ville", () => {
    const before = { ...everywhere(C), [last.encore]: D };
    expect(news(last.encore, before, C)).toMatchObject({ what: "tournée", next: undefined });
  });
  it("annonce le complet quand la ville était déjà gagnée", () => {
    expect(news(d, { ...all(first, B), [d]: C }, B)!.what).toBe("complet");
    expect(news(first.encore, { ...all(first, B), [first.encore]: D }, B)).toMatchObject({ what: "ville", state: { full: true } });
  });
});

describe("le rang de la tournée entière", () => {
  it("vaut B quand toutes les villes sont gagnées, et S quand elles affichent toutes complet", () => {
    expect(tourRank(of({ ...everywhere(C), [last.encore]: D }))).toBeUndefined();
    expect(tourRank(of(everywhere(C)))).toBe(3);
    expect(tourRank(of(everywhere(B)))).toBe(5);
  });
});

describe("ce qu'il reste à faire dans une ville", () => {
  const [a, b, c] = second.songs as [string, string, string];
  const goal = (ranks: Ranks): string => stopGoal(tourState(of({ ...all(first, C), ...ranks }))[1]!);
  it("dit d'abord combien de morceaux réussir", () => {
    expect(goal({})).toBe("Rang C ou mieux sur trois morceaux, et le public demande un rappel.");
    expect(goal({ [a]: C })).toBe("Encore deux morceaux au rang C ou mieux, et le public demande un rappel.");
    expect(goal({ [a]: C, [b]: B })).toBe("Encore un morceau au rang C ou mieux, et le public demande un rappel.");
  });
  it("puis demande le rappel", () => {
    expect(goal({ [a]: C, [b]: C, [c]: C })).toBe("Le public en redemande ! Rang C au rappel, et Memphis est à toi.");
  });
  it("puis propose d'afficher complet", () => {
    expect(goal(all(second, C))).toBe("Memphis est à toi. Rang B partout pour afficher complet : encore cinq morceaux.");
    expect(goal({ ...all(second, B), [a]: C })).toBe("Memphis est à toi. Rang B partout pour afficher complet : encore un morceau.");
    expect(goal(all(second, B))).toBe("Memphis est à toi, et la salle est comble.");
  });
  it("renvoie à la ville d'avant quand celle-ci est encore fermée", () => {
    expect(stopGoal(tourState(of({}))[1]!)).toBe("Gagne d'abord La Nouvelle-Orléans.");
  });
});

describe("le morceau proposé dans une ville", () => {
  const [a, b, c, d] = first.songs as [string, string, string, string];
  const offer = (ranks: Ranks, last?: string): string => nextSong(tourState(of(ranks))[0]!, of(ranks), last);
  it("est le premier qui n'est pas réussi, puis le rappel", () => {
    expect(offer({})).toBe(a);
    expect(offer({ [a]: C })).toBe(b);
    expect(offer({ [a]: C, [b]: D, [c]: C })).toBe(b);
    expect(offer({ [a]: C, [c]: C, [d]: C })).toBe(first.encore);
  });
  it("est le premier sous le rang B quand la ville est gagnée, et le premier de tous quand elle est complète", () => {
    expect(offer({ ...all(first, B), [c]: C })).toBe(c);
    expect(offer(all(first, B))).toBe(a);
  });
  it("reste celui qu'on vient de jouer tant qu'il n'est pas réussi", () => {
    expect(offer({ [c]: D }, c)).toBe(c);
    expect(offer({ [c]: C }, c)).toBe(a);
    expect(offer({ [c]: D }, "jingle")).toBe(a);
  });
  it("ne reste pas sur un rappel que le public ne demande pas", () => {
    expect(offer({ [first.encore]: D }, first.encore)).toBe(a);
  });
});
