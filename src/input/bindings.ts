/** Touches du clavier → clés du sax. Position physique (`event.code`), donc valable en AZERTY comme en QWERTY. */
import { SAX_KEYS, type SaxKey } from "../core/keys";

export type Action = SaxKey | "souffle";
export const ACTIONS: readonly Action[] = [...SAX_KEYS, "souffle"];
export type Bindings = Readonly<Record<Action, readonly string[]>>;

export const DEFAULT_BINDINGS: Bindings = {
  octave: ["KeyC", "KeyV"],
  g1: ["KeyF"], bis: ["KeyG"], g2: ["KeyD"], g3: ["KeyS"],
  solDiese: ["KeyA"], doDieseGrave: ["KeyQ"], siGrave: ["KeyZ"],
  // Certains Mac inversent ces deux codes sur la touche à gauche du W.
  siBemolGrave: ["IntlBackslash", "Backquote"],
  paumeRe: ["KeyR"], paumeMib: ["KeyE"], paumeFa: ["KeyW"], faFourche: ["KeyT"],
  d1: ["KeyJ"], d2: ["KeyK"], d3: ["KeyL"],
  cleMib: ["Semicolon"], cleDo: ["Quote"],
  coteSib: ["KeyU"], coteDo: ["KeyY"], coteMi: ["KeyI"],
  faDieseAigu: ["KeyO"], faDieseTrille: ["Period"],
  souffle: ["Space"],
};

const AZERTY: Record<string, string> = {
  KeyQ: "A", KeyW: "Z", KeyA: "Q", KeyZ: "W", Semicolon: "M", KeyM: ",", Comma: ";", Period: ":", Slash: "!",
  Quote: "ù", Backslash: "*", BracketLeft: "^", BracketRight: "$", IntlBackslash: "<", Backquote: "<",
  Minus: ")", Equal: "=", Space: "Espace", ShiftLeft: "Maj g.", ShiftRight: "Maj d.", Enter: "Entrée",
  ControlLeft: "Ctrl g.", ControlRight: "Ctrl d.", AltLeft: "Alt", AltRight: "Alt Gr", Tab: "Tab",
  Backspace: "Retour", CapsLock: "Verr. maj", ArrowUp: "↑", ArrowDown: "↓", ArrowLeft: "←", ArrowRight: "→",
};
const DIGITS = ["à", "&", "é", '"', "'", "(", "-", "è", "_", "ç"];

let layout: ReadonlyMap<string, string> | undefined;

/** Lit la vraie disposition du clavier quand le navigateur la donne (Chrome, Edge). Sinon : AZERTY. */
export async function detectLayout(): Promise<void> {
  const keyboard = (navigator as { keyboard?: { getLayoutMap?: () => Promise<ReadonlyMap<string, string>> } }).keyboard;
  try {
    const map = await keyboard?.getLayoutMap?.();
    if (map && map.size > 0) layout = map;
  } catch {
    // Refusé par le navigateur : on garde l'AZERTY.
  }
}

/** Ce qui est écrit sur la touche. */
export function codeLabel(code: string): string {
  const real = layout?.get(code);
  if (real) return real.length === 1 && real !== "ß" ? real.toLocaleUpperCase("fr").replace("Ù", "ù") : real;
  if (AZERTY[code]) return AZERTY[code];
  const letter = /^Key([A-Z])$/.exec(code);
  if (letter) return letter[1]!;
  const digit = /^Digit(\d)$/.exec(code);
  if (digit) return DIGITS[Number(digit[1])]!;
  return code.replace("Numpad", "Pavé ");
}

export const actionLabel = (bindings: Bindings, action: Action): string => {
  const code = bindings[action][0];
  return code ? codeLabel(code) : "aucune";
};

export function saxLabels(bindings: Bindings): Map<SaxKey, string> {
  return new Map(SAX_KEYS.filter((k) => bindings[k].length > 0).map((k) => [k, actionLabel(bindings, k)]));
}

/** Donne une touche à une action et la retire à celle qui l'avait. */
export function rebind(bindings: Bindings, action: Action, code: string): Bindings {
  const next = Object.fromEntries(
    ACTIONS.map((a) => [a, a === action ? [code] : bindings[a].filter((c) => c !== code)]),
  );
  return next as unknown as Bindings;
}

export const unboundActions = (bindings: Bindings): Action[] => ACTIONS.filter((a) => bindings[a].length === 0);

/** Relit des touches enregistrées ; toute donnée abîmée redonne les touches d'origine. */
export function readBindings(value: unknown): Bindings {
  if (typeof value !== "object" || value === null) return DEFAULT_BINDINGS;
  const saved = value as Record<string, unknown>;
  const ok = ACTIONS.every((a) => Array.isArray(saved[a]) && (saved[a] as unknown[]).every((c) => typeof c === "string"));
  return ok ? (Object.fromEntries(ACTIONS.map((a) => [a, saved[a]])) as unknown as Bindings) : DEFAULT_BINDINGS;
}
