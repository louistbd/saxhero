import { describe, expect, it } from "vitest";
import { arrange } from "../audio/band";
import { SONGS } from "../songs";
import { BANDS, canCover, cover, recordKey } from "./cover";
import { compileScore, makeTimeline, type SongSource } from "./notation";
import { songFor } from "./transpose";

const named = (id: string): SongSource => SONGS.find((s) => s.id === id)!;
const georgia = named("georgia");

describe("un autre orchestre pour le même air", () => {
  it("garde l'air, les accords et la place de chaque note, et change le style, la vitesse et les croches", () => {
    const bossa = cover(georgia, "bossa");
    expect(bossa).toEqual({ ...georgia, style: "bossa", bpm: 112, swing: 0.5, title: "Georgia on My Mind en bossa", cover: true });
    const [a, b] = [compileScore(georgia), compileScore(bossa)];
    expect(b.notes).toEqual(a.notes);
    expect(b.chords).toEqual(a.chords);
  });
  it("laisse un tempo qui convient déjà, et ramène les autres dans ceux où l'orchestre est à l'aise", () => {
    expect([cover(named("blueskies"), "bossa").bpm, cover(named("rhythm"), "soul").bpm, cover(named("rhythm"), "funk").bpm, cover(georgia, "house").bpm]).toEqual([132, 104, 112, 116]);
    // Au pire, l'air va un peu plus d'une fois et demie plus vite, ou un peu moins de deux fois plus lentement.
    for (const song of SONGS.filter(canCover)) for (const band of BANDS) {
      const ratio = cover(song, band).bpm / song.bpm;
      expect(ratio, `${song.id} ${band}`).toBeGreaterThan(0.6);
      expect(ratio, `${song.id} ${band}`).toBeLessThan(1.65);
    }
  });
  it("ne presse ni ne traîne trop un air du joueur, même très lent ou très rapide", () => {
    expect([cover({ ...georgia, bpm: 50 }, "bossa").bpm, cover({ ...georgia, bpm: 240 }, "soul").bpm]).toEqual([80, 144]);
  });
  it("a les étoiles de sa vitesse : plus lent, un morceau devient plus facile", () => {
    const rhythm = named("rhythm");
    expect([rhythm.level, cover(rhythm, "soul").level, cover(rhythm, "house").level]).toEqual(["Difficile", "Moyen", "Difficile"]);
  });
  it("l'orchestre d'origine ne change rien, ni un orchestre inconnu", () => {
    expect(cover(georgia, georgia.style)).toBe(georgia);
    expect(cover(georgia, undefined)).toBe(georgia);
    // Le ragtime se joue à deux temps : ses mesures ne vont pas à un morceau à quatre temps.
    expect(cover(georgia, "ragtime")).toBe(georgia);
  });
  it("ne se propose ni pour une valse, ni pour un ragtime, ni sur la musique du joueur", () => {
    expect(canCover(georgia)).toBe(true);
    for (const song of SONGS.filter((s) => s.beats !== 4 || s.style === "ragtime")) {
      expect(canCover(song), song.id).toBe(false);
      expect(cover(song, "funk"), song.id).toBe(song);
    }
    expect(canCover({ ...georgia, recording: {} as NonNullable<SongSource["recording"]> })).toBe(false);
    expect(SONGS.filter(canCover)).toHaveLength(160);
  });
  it("a ses propres records, à l'air comme en duo", () => {
    expect([recordKey(georgia), recordKey({ ...georgia, lead: { melody: "" } })]).toEqual(["georgia", "georgia/duo"]);
    const funk = cover(georgia, "funk");
    expect([recordKey(funk), recordKey(funk, true)]).toEqual(["georgia/funk", "georgia/duo/funk"]);
  });
  it.each(BANDS)("%s : sait jouer les 160 morceaux à quatre temps", (band) => {
    SONGS.filter(canCover).forEach((song, i) => {
      const player = i % 2 ? "sax" : "trompette";
      const score = compileScore(songFor(cover(song, band), player));
      const events = arrange(score);
      const where = `${song.id} ${band} ${player}`;
      // Aucune mesure vide, sauf celles qui doivent se taire.
      const words = song.arrangement!.split("|").map((w) => w.trim().replace("+", ""));
      words.forEach((word, i) => {
        const bar = score.measures[i]!;
        if (word !== "tacet") expect(events.some((e) => e.tick >= bar.tick && e.tick < bar.tick + bar.ticks), `${where}, mesure ${i + 1}`).toBe(true);
      });
      expect(events.every((e) => e.gain > 0 && e.gain <= 1.35 && e.tick < score.ticks && (e.part === "drums" || Number.isFinite(e.midi))), where).toBe(true);
      expect(makeTimeline(score, 1).duration, where).toBeLessThan(200);
    });
  });
});
