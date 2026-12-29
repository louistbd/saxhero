/** Réglages et records, gardés dans ce navigateur seulement. */
import type { Volumes } from "../audio/types";
import { DUO_HAT, duoProgress, FIRST_HAT, SOLO_HAT, soloProgress, TOUR_HAT, type Progress } from "../core/hats";
import { INSTRUMENTS, isInstrument, type InstrumentId } from "../core/instruments";
import type { JudgeEvent } from "../core/judge";
import { learn, readMastery, writeMastery, type Mastery } from "../core/mastery";
import { readReal, type Real } from "../core/real";
import { isStyle, type Style } from "../core/sheetSong";
import { tourRank } from "../core/tour";
import { DEFAULT_BINDINGS, readBindings, type Bindings, type LayoutChoice } from "../input/bindings";
import { isRoom } from "../input/keyboardTest";

export interface Settings {
  readonly instrument: InstrumentId;
  /** Sax : une bonne note suffit à souffler. */
  readonly autoBreath: boolean;
  /** Trompette : le jeu choisit la note parmi celles des pistons. */
  readonly autoLips: boolean;
  /** Secondes. */
  readonly latency: number;
  /** Ses vrais instruments, une fois réglés au micro. */
  readonly real: Readonly<Partial<Record<InstrumentId, Real>>>;
  /** Le micro choisi, sous le nom que lui donne le navigateur. Vide : celui de l'ordinateur. */
  readonly microphone: string;
  readonly volumes: Volumes;
  readonly bindings: Bindings;
  /** Lettres à écrire sur les touches. */
  readonly layout: LayoutChoice;
  /** Jouer un extrait au choix du morceau. */
  readonly previews: boolean;
  /** Son choisi pour chaque instrument : un `id` de VOICES. */
  readonly voice: string;
  readonly trumpetVoice: string;
  /** Chapeau du canard : un `id` de HATS */
  readonly hat: string;
  readonly showNames: boolean;
  /** Partition fixe : c'est la barre qui avance, pas les notes. */
  readonly stillPage: boolean;
  /** Décor, canard et textes qui bougent avec la musique. Éteint d'origine : ça fatigue les yeux. */
  readonly motion: boolean;
  readonly showFingerings: boolean;
  /** L'écho à l'oreille : l'orchestre n'écrit que la première note de sa phrase. */
  readonly byEar: boolean;
  /** En duo : l'autre instrument joue l'air, et le joueur la deuxième voix. */
  readonly duo: boolean;
  /** À l'entraînement, l'orchestre attend le joueur à chaque note. */
  readonly waits: boolean;
  /** Au jeu libre, l'autre musicien répond aux phrases du joueur. */
  readonly answers: boolean;
  /** L'orchestre choisi pour un morceau, quand ce n'est pas le sien. */
  readonly bands: Readonly<Record<string, Style>>;
  /** Les morceaux sur sa musique où le joueur a fait baisser la voix. */
  readonly hushed: readonly string[];
  /** Combien de touches à la fois dit le clavier, d'après son test. Rien : il les dit toutes, ou n'a pas été testé. */
  readonly room: number | undefined;
  /** En jouant, le jeu a compris que ce clavier s'arrête à six touches. */
  readonly narrow: boolean;
  /** Les premiers pas ont été vus, au sax et à la trompette. */
  readonly welcomed: boolean;
  readonly trumpetWelcomed: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  instrument: "sax",
  autoBreath: true,
  autoLips: true,
  latency: 0,
  real: {},
  microphone: "",
  volumes: { sax: 0.9, band: 0.7, clicks: 0.5 },
  bindings: DEFAULT_BINDINGS,
  layout: "auto",
  previews: true,
  voice: "alto",
  trumpetVoice: "trompette",
  hat: FIRST_HAT,
  showNames: true,
  stillPage: false,
  motion: false,
  showFingerings: true,
  byEar: false,
  duo: false,
  waits: false,
  answers: false,
  bands: {},
  hushed: [],
  room: undefined,
  narrow: false,
  welcomed: false,
  trumpetWelcomed: false,
};

export interface Best {
  readonly points: number;
  readonly pearls: number;
}

/** À augmenter quand les touches d'origine changent : les anciennes, enregistrées, ne doivent pas revenir. */
export const KEYS_VERSION = 2;
const SETTINGS_KEY = "saxhero.reglages";
const BEST_KEY = "saxhero.records";
const RANKS_KEY = "saxhero.rangs";
const LESSONS_KEY = "saxhero.apprentissage";
const NOTES_KEY = "saxhero.notes";

function read(key: string): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? "{}");
    return typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}
function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Stockage refusé (navigation privée) : on joue sans rien garder.
  }
}

const number = (v: unknown, fallback: number, min: number, max: number): number =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
/** Un rang : de 0 (E) à 5 (S). Tout autre nombre est abîmé. */
const isRank = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 5;
const bool = (v: unknown, fallback: boolean): boolean => (typeof v === "boolean" ? v : fallback);
const object = (v: unknown): Record<string, unknown> => (typeof v === "object" && v !== null ? v as Record<string, unknown> : {});

export function parseSettings(raw: Record<string, unknown>): Settings {
  const d = DEFAULT_SETTINGS;
  const v = object(raw["volumes"]);
  const reals = object(raw["real"]);
  return {
    instrument: isInstrument(raw["instrument"]) ? raw["instrument"] : d.instrument,
    autoBreath: bool(raw["autoBreath"], d.autoBreath),
    autoLips: bool(raw["autoLips"], d.autoLips),
    latency: number(raw["latency"], d.latency, -0.1, 0.35),
    real: Object.fromEntries((Object.keys(INSTRUMENTS) as InstrumentId[]).flatMap((id) => { const real = readReal(reals[id], id); return real ? [[id, real]] : []; })),
    microphone: typeof raw["microphone"] === "string" ? raw["microphone"] : d.microphone,
    volumes: {
      sax: number(v["sax"], d.volumes.sax, 0, 1),
      band: number(v["band"], d.volumes.band, 0, 1),
      clicks: number(v["clicks"], d.volumes.clicks, 0, 1),
    },
    bindings: raw["keysVersion"] === KEYS_VERSION ? readBindings(raw["bindings"]) : DEFAULT_BINDINGS,
    layout: raw["layout"] === "qwerty" || raw["layout"] === "azerty" ? raw["layout"] : d.layout,
    previews: bool(raw["previews"], d.previews),
    voice: typeof raw["voice"] === "string" ? raw["voice"] : d.voice,
    trumpetVoice: typeof raw["trumpetVoice"] === "string" ? raw["trumpetVoice"] : d.trumpetVoice,
    hat: typeof raw["hat"] === "string" ? raw["hat"] : d.hat,
    showNames: bool(raw["showNames"], d.showNames),
    stillPage: bool(raw["stillPage"], d.stillPage),
    showFingerings: bool(raw["showFingerings"], d.showFingerings),
    motion: bool(raw["motion"], d.motion),
    byEar: bool(raw["byEar"], d.byEar),
    duo: bool(raw["duo"], d.duo),
    waits: bool(raw["waits"], d.waits),
    answers: bool(raw["answers"], d.answers),
    bands: Object.fromEntries(Object.entries(object(raw["bands"])).flatMap(([id, band]) => (isStyle(band) ? [[id, band]] : []))),
    hushed: Array.isArray(raw["hushed"]) ? raw["hushed"].filter((id) => typeof id === "string") : d.hushed,
    room: isRoom(raw["room"]) ? raw["room"] : d.room,
    narrow: bool(raw["narrow"], d.narrow),
    welcomed: bool(raw["welcomed"], d.welcomed),
    trumpetWelcomed: bool(raw["trumpetWelcomed"], d.trumpetWelcomed),
  };
}

export const loadSettings = (): Settings => parseSettings(read(SETTINGS_KEY));
export const saveSettings = (s: Settings): void => write(SETTINGS_KEY, { ...s, keysVersion: KEYS_VERSION });

/** Les façons de jouer. Chacune a ses records : elles n'ont pas la même difficulté. */
export type Way = "auto" | "souffle" | "micro" | "trompette" | "trompette-levres" | "trompette-micro";
const WAYS: Readonly<Record<InstrumentId, readonly [Way, Way, Way]>> = { sax: ["auto", "souffle", "micro"], trompette: ["trompette", "trompette-levres", "trompette-micro"] };
/** `real` : on joue de son vrai instrument, au micro. */
export const wayOf = ({ instrument, autoBreath, autoLips }: Pick<Settings, "instrument" | "autoBreath" | "autoLips">, real = false): Way =>
  WAYS[instrument][real ? 2 : (instrument === "sax" ? autoBreath : autoLips) ? 0 : 1];

const bestKey = (songId: string, way: Way): string => `${songId}/${way}`;

export function bestOf(songId: string, way: Way): Best | undefined {
  const b = read(BEST_KEY)[bestKey(songId, way)] as Partial<Best> | undefined;
  return b && Number.isFinite(b.points) && b.points! >= 0 && isRank(b.pearls) ? { points: b.points!, pearls: b.pearls } : undefined;
}

/** Enregistre le score s'il bat le record. Renvoie vrai si c'est un record. */
export function saveBest(songId: string, way: Way, s: Best): boolean {
  const old = bestOf(songId, way);
  if (s.points === 0 || (old && old.points >= s.points)) return false;
  write(BEST_KEY, { ...read(BEST_KEY), [bestKey(songId, way)]: { points: s.points, pearls: s.pearls } });
  return true;
}

/** Ce qu'on garde d'un morceau pour cet instrument. Le sax a gardé les noms d'avant la trompette. */
const songKey = (songId: string, instrument: InstrumentId): string => (instrument === "sax" ? songId : `${songId}/${instrument}`);

/** Le meilleur rang obtenu sur un morceau, de 0 (E) à 5 (S), avec cet instrument ou, sans précision, avec n'importe lequel.
 *  Gardé à part des records : une partie peut battre le score avec un rang plus bas. */
export function rankOf(songId: string, instrument?: InstrumentId): number | undefined {
  const kept = read(RANKS_KEY);
  const ranks = (instrument ? [instrument] : (["sax", "trompette"] as const))
    .flatMap((i) => [kept[songKey(songId, i)], ...WAYS[i].map((way) => bestOf(songId, way)?.pearls)]).filter(isRank);
  return ranks.length > 0 ? Math.max(...ranks) : undefined;
}
/** Le meilleur rang de chaque morceau joué ainsi, en duo ou en solo. */
function ranksIn(part: "duo" | "solo"): number[] {
  const kept = new RegExp(`^(.+/${part})(/|$)`);
  const ids = new Set([RANKS_KEY, BEST_KEY].flatMap((key) => Object.keys(read(key))).flatMap((key) => kept.exec(key)?.[1] ?? []));
  return [...ids].flatMap((id) => rankOf(id) ?? []);
}
/** Les chapeaux qui demandent plusieurs morceaux. */
export const progressOf = (hatId: string): Progress | undefined =>
  hatId === DUO_HAT ? duoProgress(ranksIn("duo")) : hatId === SOLO_HAT ? soloProgress(ranksIn("solo").length) : undefined;
/** Le rang qui donne un chapeau : celui de son morceau, de la tournée entière, ou de plusieurs morceaux. */
export const hatRank = (hatId: string): number | undefined => (hatId === TOUR_HAT ? tourRank(rankOf) : (progressOf(hatId) ?? { rank: rankOf(hatId) }).rank);
export function saveRank(songId: string, instrument: InstrumentId, rank: number): void {
  if (rank > (rankOf(songId, instrument) ?? -1)) write(RANKS_KEY, { ...read(RANKS_KEY), [songKey(songId, instrument)]: rank });
}

/** Ce que le joueur sait de chaque note, en jouant de cette façon. */
export const masteryOf = (way: Way): Mastery => readMastery(read(NOTES_KEY)[way]);
/** Retient ce qu'une partie en apprend. `midiOf` : la note écrite de cet indice. */
export function keepNotes(way: Way, events: readonly JudgeEvent[], midiOf: (note: number) => number): void {
  if (events.length > 0) write(NOTES_KEY, { ...read(NOTES_KEY), [way]: writeMastery(learn(masteryOf(way), events, midiOf)) });
}

/** Étapes du mode Apprendre déjà réussies pour ce morceau, avec cet instrument. */
export function learntSteps(songId: string, instrument: InstrumentId): Set<string> {
  const list = read(LESSONS_KEY)[songKey(songId, instrument)];
  return new Set(Array.isArray(list) ? list.filter((x): x is string => typeof x === "string") : []);
}
export function saveStep(songId: string, instrument: InstrumentId, stepId: string): void {
  write(LESSONS_KEY, { ...read(LESSONS_KEY), [songKey(songId, instrument)]: [...learntSteps(songId, instrument).add(stepId)] });
}
