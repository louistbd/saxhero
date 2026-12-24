/** Réglages et records, gardés dans ce navigateur seulement. */
import type { Volumes } from "../audio/types";
import { FIRST_HAT } from "../core/hats";
import type { Summary } from "../core/score";
import { DEFAULT_BINDINGS, readBindings, type Bindings, type LayoutChoice } from "../input/bindings";

export interface Settings {
  readonly autoBreath: boolean;
  /** Secondes. */
  readonly latency: number;
  readonly volumes: Volumes;
  readonly bindings: Bindings;
  /** Lettres à écrire sur les touches. */
  readonly layout: LayoutChoice;
  /** Jouer un extrait au choix du morceau. */
  readonly previews: boolean;
  /** Saxophone choisi : un `id` de SAX_VOICES */
  readonly voice: string;
  /** Chapeau du canard : un `id` de HATS */
  readonly hat: string;
  readonly showNames: boolean;
  /** Partition fixe : c'est la barre qui avance, pas les notes. */
  readonly fixedPage: boolean;
  /** Décor, canard et textes qui bougent avec la musique. Éteint d'origine : ça fatigue les yeux. */
  readonly motion: boolean;
  readonly showFingerings: boolean;
  /** L'accueil de première visite a été vu. */
  readonly welcomed: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  autoBreath: true,
  latency: 0,
  volumes: { sax: 0.9, band: 0.7, clicks: 0.5 },
  bindings: DEFAULT_BINDINGS,
  layout: "auto",
  previews: true,
  voice: "alto",
  hat: FIRST_HAT,
  showNames: true,
  fixedPage: false,
  motion: false,
  showFingerings: true,
  welcomed: false,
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
const bool = (v: unknown, fallback: boolean): boolean => (typeof v === "boolean" ? v : fallback);

export function parseSettings(raw: Record<string, unknown>): Settings {
  const d = DEFAULT_SETTINGS;
  const v = (typeof raw["volumes"] === "object" && raw["volumes"] !== null ? raw["volumes"] : {}) as Record<string, unknown>;
  return {
    autoBreath: bool(raw["autoBreath"], d.autoBreath),
    latency: number(raw["latency"], d.latency, -0.1, 0.35),
    volumes: {
      sax: number(v["sax"], d.volumes.sax, 0, 1),
      band: number(v["band"], d.volumes.band, 0, 1),
      clicks: number(v["clicks"], d.volumes.clicks, 0, 1),
    },
    bindings: raw["keysVersion"] === KEYS_VERSION ? readBindings(raw["bindings"]) : DEFAULT_BINDINGS,
    layout: raw["layout"] === "qwerty" || raw["layout"] === "azerty" ? raw["layout"] : d.layout,
    previews: bool(raw["previews"], d.previews),
    voice: typeof raw["voice"] === "string" ? raw["voice"] : d.voice,
    hat: typeof raw["hat"] === "string" ? raw["hat"] : d.hat,
    showNames: bool(raw["showNames"], d.showNames),
    fixedPage: bool(raw["fixedPage"], d.fixedPage),
    showFingerings: bool(raw["showFingerings"], d.showFingerings),
    motion: bool(raw["motion"], d.motion),
    welcomed: bool(raw["welcomed"], d.welcomed),
  };
}

export const loadSettings = (): Settings => parseSettings(read(SETTINGS_KEY));
export const saveSettings = (s: Settings): void => write(SETTINGS_KEY, { ...s, keysVersion: KEYS_VERSION });

/** Les records sont séparés selon le souffle : l'automatique est plus facile. */
const bestKey = (songId: string, autoBreath: boolean): string => `${songId}/${autoBreath ? "auto" : "souffle"}`;

export function bestOf(songId: string, autoBreath: boolean): Best | undefined {
  const b = read(BEST_KEY)[bestKey(songId, autoBreath)] as Partial<Best> | undefined;
  return b && typeof b.points === "number" && typeof b.pearls === "number" ? { points: b.points, pearls: b.pearls } : undefined;
}

/** Enregistre le score s'il bat le record. Renvoie vrai si c'est un record. */
export function saveBest(songId: string, autoBreath: boolean, s: Summary): boolean {
  const old = bestOf(songId, autoBreath);
  if (s.points === 0 || (old && old.points >= s.points)) return false;
  write(BEST_KEY, { ...read(BEST_KEY), [bestKey(songId, autoBreath)]: { points: s.points, pearls: s.pearls } });
  return true;
}

/** Le meilleur rang obtenu sur un morceau, de 0 (E) à 5 (S), avec ou sans souffle automatique.
 *  Gardé à part des records : une partie peut battre le score avec un rang plus bas. */
export function rankOf(songId: string): number | undefined {
  const kept = read(RANKS_KEY)[songId];
  const ranks = [kept, bestOf(songId, true)?.pearls, bestOf(songId, false)?.pearls].filter((r): r is number => typeof r === "number");
  return ranks.length > 0 ? Math.max(...ranks) : undefined;
}
export function saveRank(songId: string, rank: number): void {
  if (rank > (rankOf(songId) ?? -1)) write(RANKS_KEY, { ...read(RANKS_KEY), [songId]: rank });
}

/** Étapes du mode Apprendre déjà réussies pour ce morceau. */
export function learntSteps(songId: string): Set<string> {
  const list = read(LESSONS_KEY)[songId];
  return new Set(Array.isArray(list) ? list.filter((x): x is string => typeof x === "string") : []);
}
export function saveStep(songId: string, stepId: string): void {
  write(LESSONS_KEY, { ...read(LESSONS_KEY), [songId]: [...learntSteps(songId).add(stepId)] });
}
