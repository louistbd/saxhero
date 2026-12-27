/** Test du clavier : certains bloquent quand on appuie sur beaucoup de touches à la fois. */
import { USUAL_ROOM } from "../core/fullKeyboard";
import type { InstrumentId } from "../core/instruments";
import { actionLabel, type Action, type Bindings } from "./bindings";

export interface KeyboardTrial {
  readonly name: string;
  readonly why: string;
  readonly actions: readonly Action[];
}

const RE: readonly Action[] = ["g1", "g2", "g3", "d1", "d2", "d3"];

export const TRIALS: Readonly<Record<InstrumentId, readonly KeyboardTrial[]>> = {
  sax: [
    { name: "Ré grave", why: "les six doigts et le souffle", actions: [...RE, "souffle"] },
    { name: "Ré médium", why: "la même chose avec l'octave", actions: [...RE, "octave", "souffle"] },
    { name: "Fa aigu", why: "les clés de paume", actions: ["octave", "paumeRe", "paumeMib", "paumeFa", "coteMi", "souffle"] },
    { name: "Do grave", why: "les six doigts et le petit doigt", actions: [...RE, "cleDo", "souffle"] },
  ],
  trompette: [
    { name: "Do♯ grave", why: "les trois pistons et le souffle", actions: ["p1", "p2", "p3", "levreSol"] },
    { name: "Mi♭", why: "deux pistons, et deux souffles qui se suivent de près", actions: ["p2", "p3", "levreDo", "levreSolAigu"] },
    { name: "Fa♯ grave", why: "les trois pistons, et le souffle sous le pouce", actions: ["p1", "p2", "p3", "levreDoGrave"] },
  ],
};

/** Actions de l'essai qui n'arrivent pas jusqu'au navigateur. */
export function missingActions(trial: KeyboardTrial, bindings: Bindings, held: ReadonlySet<string>): Action[] {
  return trial.actions.filter((a) => !bindings[a].some((c) => held.has(c)));
}

export interface TrialOutcome {
  readonly trial: KeyboardTrial;
  readonly missing: readonly Action[];
}

/** Le jeu devine une touche ou deux ; davantage, ce ne serait plus jouer. */
const ENOUGH = 5;
/** Une limite que le jeu sait compléter. */
export const isRoom = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= ENOUGH && (n as number) <= USUAL_ROOM;
const seenIn = ({ trial, missing }: TrialOutcome): number => trial.actions.length - missing.length;
/** Combien de touches à la fois dit ce clavier, s'il s'arrête avant la fin des grands doigtés et que le jeu peut compléter. */
export function roomOf(outcomes: readonly TrialOutcome[]): number | undefined {
  const least = Math.min(...outcomes.filter(({ trial, missing }) => missing.length > 0 && RE.every((a) => trial.actions.includes(a))).map(seenIn));
  return isRoom(least) ? least : undefined;
}

/** Conseil en clair d'après les essais. */
export function advice(outcomes: readonly TrialOutcome[], bindings: Bindings): string {
  const blocked = outcomes.filter((o) => o.missing.length > 0);
  const sax = outcomes.some((o) => o.trial.actions.includes("souffle"));
  if (blocked.length === 0) return `Ton clavier accepte toutes les combinaisons.${sax ? " Tu peux jouer avec le vrai souffle." : ""}`;
  const room = roomOf(outcomes);
  if (room) {
    // Ailleurs, davantage de touches passent : ce n'est pas leur nombre qui bloque, mais lesquelles.
    const mixed = outcomes.some((o) => seenIn(o) > room);
    return `Ton clavier ${mixed ? "bloque une touche de certains grands doigtés" : `s'arrête à ${room === USUAL_ROOM ? "six" : "cinq"} touches à la fois, comme beaucoup d'autres`}. Rien de grave : le jeu complète. Garde le souffle automatique, il libère une touche.`;
  }
  const notes = blocked.map((o) => o.trial.name.toLocaleLowerCase("fr")).join(", ");
  const lost = [...new Set(blocked.flatMap((o) => o.missing))].map((a) => actionLabel(bindings, a)).join(", ");
  if (!sax) return `Ton clavier bloque des touches sur : ${notes} (${lost}). Change-les dans les réglages, ou branche un autre clavier.`;
  if (blocked.every((o) => o.missing.length === 1))
    return `Ton clavier bloque une touche sur : ${notes} (${lost}). Le souffle automatique libère une touche et devrait suffire. Sinon, change la touche bloquée dans les réglages.`;
  return `Ton clavier bloque plusieurs touches sur : ${notes} (${lost}). Joue avec le souffle automatique, change ces touches dans les réglages, ou branche un autre clavier.`;
}
