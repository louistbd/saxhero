/** Touches du clavier → clés de l'instrument. Position physique (`event.code`), donc valable en AZERTY comme en QWERTY. */
import type { InstrumentId } from "../core/instruments";
import { KEY_INFO, LIPS, SAX_KEYS, TRUMPET_KEYS, VALVES, type Key } from "../core/keys";

export type Action = Key | "souffle";
/** Tout ce qui se joue sur chaque instrument. Une même touche peut servir aux deux. */
export const ACTIONS: Readonly<Record<InstrumentId, readonly Action[]>> = { sax: [...SAX_KEYS, "souffle"], trompette: TRUMPET_KEYS };
/** Ce qui fait souffler. À la trompette, on souffle et on choisit ses lèvres d'un même geste. */
export const BREATHS: Readonly<Record<InstrumentId, readonly Action[]>> = { sax: ["souffle"], trompette: LIPS };
export type Bindings = Readonly<Record<Action, readonly string[]>>;

/**
 * Les touches suivent le tube, de gauche à droite : S D F puis J K L. Seul D : do. Seul S : si. S et D : la.
 * X fait le si♭ d'un seul doigt, le pouce gauche tient l'octave sur la barre d'espace, comme derrière un vrai sax.
 * Maj à gauche la fait aussi : un clavier qui s'arrête à six touches ne la compte pas (core/fullKeyboard.ts).
 * Trompette : les pistons sous la main droite, le souffle sous la gauche, du plus grave au plus aigu.
 */
export const DEFAULT_BINDINGS: Bindings = {
  octave: ["Space", "ShiftLeft"],
  g1: ["KeyS"], bis: ["KeyX"], g2: ["KeyD"], g3: ["KeyF"],
  // Dans l'extrême grave, le pouce gauche est libre : il prend le si♭.
  solDiese: ["KeyA"], doDieseGrave: ["KeyQ"], siGrave: ["KeyZ"], siBemolGrave: ["KeyC"],
  paumeRe: ["KeyR"], paumeMib: ["KeyE"], paumeFa: ["KeyW"], faFourche: ["KeyT"],
  d1: ["KeyJ"], d2: ["KeyK"], d3: ["KeyL"],
  cleMib: ["Semicolon"], cleDo: ["Quote"],
  coteSib: ["KeyU"], coteDo: ["KeyY"], coteMi: ["KeyI"],
  faDieseAigu: ["KeyO"], faDieseTrille: ["Period"],
  souffle: ["KeyN", "KeyB"],
  p1: ["KeyJ"], p2: ["KeyK"], p3: ["KeyL"],
  levreDoGrave: ["Space"], levreSol: ["KeyA"], levreDo: ["KeyS"], levreMi: ["KeyD"], levreSolAigu: ["KeyF"], levreDoAigu: ["KeyG"],
};

/** Les rangées du clavier, pour le dessiner. */
export const KEYBOARD_ROWS: readonly (readonly string[])[] = [
  ["KeyQ", "KeyW", "KeyE", "KeyR", "KeyT", "KeyY", "KeyU", "KeyI", "KeyO", "KeyP"],
  ["KeyA", "KeyS", "KeyD", "KeyF", "KeyG", "KeyH", "KeyJ", "KeyK", "KeyL", "Semicolon", "Quote"],
  ["KeyZ", "KeyX", "KeyC", "KeyV", "KeyB", "KeyN", "KeyM", "Comma", "Period"],
  ["Space"],
];

export type Layout = "qwerty" | "azerty";
export type LayoutChoice = Layout | "auto";

const COMMON: Record<string, string> = {
  Space: "Espace", ShiftLeft: "Maj g.", ShiftRight: "Maj d.", Enter: "Entrée",
  ControlLeft: "Ctrl g.", ControlRight: "Ctrl d.", AltLeft: "Alt", AltRight: "Alt Gr", Tab: "Tab",
  Backspace: "Retour", CapsLock: "Verr. maj", ArrowUp: "↑", ArrowDown: "↓", ArrowLeft: "←", ArrowRight: "→",
};
const NAMES: Record<Layout, Record<string, string>> = {
  qwerty: {
    Semicolon: ";", Comma: ",", Period: ".", Slash: "/", Quote: "'", Backslash: "\\", BracketLeft: "[", BracketRight: "]",
    IntlBackslash: "<", Backquote: "`", Minus: "-", Equal: "=",
  },
  azerty: {
    KeyQ: "A", KeyW: "Z", KeyA: "Q", KeyZ: "W", Semicolon: "M", KeyM: ",", Comma: ";", Period: ":", Slash: "!",
    Quote: "ù", Backslash: "*", BracketLeft: "^", BracketRight: "$", IntlBackslash: "<", Backquote: "<", Minus: ")", Equal: "=",
  },
};
const AZERTY_DIGITS = ["à", "&", "é", '"', "'", "(", "-", "è", "_", "ç"];

let detected: ReadonlyMap<string, string> | undefined;
let choice: LayoutChoice = "auto";

/** Lit la vraie disposition du clavier quand le navigateur la donne (Chrome, Edge). Sinon : QWERTY. */
export async function detectLayout(): Promise<void> {
  const keyboard = (navigator as { keyboard?: { getLayoutMap?: () => Promise<ReadonlyMap<string, string>> } }).keyboard;
  try {
    const map = await keyboard?.getLayoutMap?.();
    if (map && map.size > 0) detected = map;
  } catch {
    // Refusé par le navigateur : on garde le QWERTY, et le joueur peut choisir.
  }
}

/** « auto » suit le clavier reconnu ; sinon, c'est le joueur qui décide. */
export function chooseLayout(layout: LayoutChoice): void {
  choice = layout;
}
export const currentLayout = (): Layout => (choice !== "auto" ? choice : detected?.get("KeyQ") === "a" ? "azerty" : "qwerty");

/** Ce qui est écrit sur la touche. */
export function codeLabel(code: string): string {
  const real = choice === "auto" ? detected?.get(code) : undefined;
  if (real) return real.length === 1 && real !== "ß" ? real.toLocaleUpperCase("fr").replace("Ù", "ù") : real;
  const layout = currentLayout();
  const name = COMMON[code] ?? NAMES[layout][code];
  if (name) return name;
  const letter = /^Key([A-Z])$/.exec(code);
  if (letter) return letter[1]!;
  const digit = /^Digit(\d)$/.exec(code);
  if (digit) return layout === "azerty" ? AZERTY_DIGITS[Number(digit[1])]! : digit[1]!;
  return code.replace("Numpad", "Pavé ");
}

export const actionLabel = (bindings: Bindings, action: Action): string => {
  const code = bindings[action][0];
  return code ? codeLabel(code) : "aucune";
};

/** Ce qui est écrit sur la touche de chaque clé. */
export function keyLabels(bindings: Bindings, instrument: InstrumentId): Map<Key, string> {
  const keys = instrument === "sax" ? SAX_KEYS : TRUMPET_KEYS;
  return new Map(keys.filter((k) => bindings[k].length > 0).map((k) => [k, actionLabel(bindings, k)]));
}

/** Sur un vrai instrument, on reconnaît les clés principales à leur place. Les autres portent leur nom, et les pistons leur numéro. */
export const realLabels = (instrument: InstrumentId): Map<Key, string> =>
  new Map((instrument === "sax" ? SAX_KEYS : VALVES).map((k) => [k, /^[gd][123]$/.test(k) ? "" : KEY_INFO[k].short]));

/** Donne une touche à une action et la retire à celle qui l'avait sur le même instrument. */
export function rebind(bindings: Bindings, action: Action, code: string): Bindings {
  const others = Object.values(ACTIONS).find((list) => list.includes(action))!;
  return { ...bindings, ...Object.fromEntries(others.map((a) => [a, a === action ? [code] : bindings[a].filter((c) => c !== code)])) };
}

/** Remet les touches d'origine d'un instrument, sans toucher à celles de l'autre. */
export const originalKeys = (bindings: Bindings, instrument: InstrumentId): Bindings =>
  ({ ...bindings, ...Object.fromEntries(ACTIONS[instrument].map((a) => [a, DEFAULT_BINDINGS[a]])) });

export const unboundActions = (bindings: Bindings, instrument: InstrumentId): Action[] => ACTIONS[instrument].filter((a) => bindings[a].length === 0);

/** Relit des touches enregistrées. Un instrument dont il en manque, ou dont une est abîmée, reprend celles d'origine. */
export function readBindings(value: unknown): Bindings {
  if (typeof value !== "object" || value === null) return DEFAULT_BINDINGS;
  const saved = value as Record<string, unknown>;
  const fine = (a: Action): boolean => Array.isArray(saved[a]) && (saved[a] as unknown[]).every((c) => typeof c === "string");
  const kept = Object.values(ACTIONS).filter((list) => list.every(fine)).flat();
  if (kept.length === 0) return DEFAULT_BINDINGS;
  const read: Bindings = { ...DEFAULT_BINDINGS, ...Object.fromEntries(kept.map((a) => [a, saved[a]])) };
  // Des touches gardées depuis avant que Maj fasse l'octave : elle s'ajoute, si elle est libre.
  const before = read.octave.join() === "Space" && !ACTIONS.sax.some((a) => read[a].includes("ShiftLeft"));
  return before ? { ...read, octave: DEFAULT_BINDINGS.octave } : read;
}
