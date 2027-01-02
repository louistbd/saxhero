/** Morceaux d'écran réutilisés. */
import { HATS, type Reward } from "../core/hats";
import type { InstrumentId } from "../core/instruments";
import type { JudgeEvent, MissReason } from "../core/judge";
import { KEY_INFO, LIPS, TRUMPET_KEYS, VALVES, type Fingering, type Key, type Lip } from "../core/keys";
import type { SongSource } from "../core/notation";
import type { BarResult, Passage } from "../core/stumbles";
import type { Verdict } from "../render/film";
import { paintHat } from "../render/scene";
import type { Box } from "../render/types";
import type { App } from "./app";
import { download, h, type Surface } from "./dom";
import { keysToTouch } from "./keyboard";
import type { Activity } from "./launch";

/** La place du sax dans son canevas, qui va jusqu'au bord de la fenêtre : le reste est pour son ombre. */
export const saxBox = (view: Surface): Box => ({ x: 0, y: 0, width: view.width * 0.93, height: view.height * 0.95 });

/** La lettre d'une partie, comme dans les jeux de rythme. */
export const RANKS = ["E", "D", "C", "B", "A", "S"] as const;
export const medal = (count: number): HTMLElement =>
  h("span", { class: `medaille r${RANKS[count]}`, role: "img", aria: { label: `Rang ${RANKS[count]}` } }, RANKS[count]);

/** Ce qu'on peut faire d'un morceau. */
export const MODES: readonly { readonly mode: Activity; readonly name: string; readonly what: string }[] = [
  { mode: "jouer", name: "Jouer", what: "À la vraie vitesse, pour le score" },
  { mode: "apprendre", name: "Apprendre", what: "Note par note, le jeu t'attend" },
  { mode: "entrainer", name: "S'entraîner", what: "Au ralenti, en boucle" },
  { mode: "improviser", name: "Improviser", what: "L'orchestre joue, tu inventes la mélodie" },
];
export const modeButtons = (onPick: (index: number) => void): HTMLButtonElement[] =>
  MODES.map(({ mode, name, what }, i) => h("button", { type: "button", class: `mode ${mode}`, title: what, onclick: () => onPick(i) }, name));

const STARS: Readonly<Record<SongSource["level"], number>> = { Facile: 1, Moyen: 2, Difficile: 3 };
/** La difficulté d'un morceau, en étoiles. */
export const stars = ({ level }: SongSource): HTMLElement =>
  h("span", { class: "etoiles", role: "img", aria: { label: level } }, ...[1, 2, 3].map((n) => h("i", { class: n <= STARS[level] ? "pleine" : "" }, "★")));

/** Un chapeau seul, en couleurs s'il est gagné, en ombre sinon. */
export function hatIcon(id: string, owned: boolean): HTMLCanvasElement {
  const canvas = h("canvas", { class: owned ? "chapeau" : "chapeau ombre", aria: { hidden: "true" } });
  void paintHat(canvas, id, owned);
  return canvas;
}

/** Ce qu'une partie vient de faire gagner, avec ses images. `fresh` : à l'instant, et non en rouvrant le bilan. */
export const gain = (pictures: readonly Node[], title: string, text: string, fresh: boolean): HTMLElement =>
  h("p", { class: fresh ? "gain" : "gain deja-vu" }, ...pictures, h("span", {}, h("b", {}, title), text));

/** Un chapeau gagné, ou qui se met à briller. `why` : ce qui le fait briller. */
export function hatGain(id: string, reward: Reward, why: string, fresh: boolean): HTMLElement {
  const { name } = HATS.find((hat) => hat.id === id)!;
  return reward === "chapeau" ? gain([hatIcon(id, true)], "Nouveau chapeau !", `Tu gagnes ${name}. À retrouver au vestiaire.`, fresh)
    : gain([hatIcon(id, true)], "Ça brille !", `${why} : ${name} scintille.`, fresh);
}
/** Ce qu'il reste à faire pour un chapeau. `owned` : il est à soi, il ne lui manque que de briller. */
export const hatGoal = (id: string, owned: boolean, text: string): HTMLElement =>
  h("p", { class: "gain a-venir" }, hatIcon(id, owned), h("span", {}, text));

export const percent = (v: number): string => `${Math.round(v * 100)} %`;

/** Garde un son en fichier. Le bouton dit où en est le calcul, puis où est le fichier. */
export function keepSoundButton(make: (onProgress: (ratio: number) => void) => Promise<Blob>, name: () => string): HTMLButtonElement {
  const button = h("button", { type: "button", class: "lien", onclick: () => void (async () => {
    button.blur();
    button.disabled = true;
    const show = (ratio: number): void => { button.textContent = `Calcul du son : ${Math.floor(ratio * 100)} %`; };
    show(0);
    try {
      download(await make(show), name());
      button.textContent = "C'est dans tes téléchargements";
    } catch (e) {
      console.warn(e);
      button.textContent = "Le son n'a pas pu être gardé";
    }
    setTimeout(() => { button.disabled = false; button.textContent = KEEP; }, 4000);
  })() }, KEEP);
  return button;
}
const KEEP = "Garder le son";

/** Le morceau en un coup d'œil : une colonne par mesure, pleine si tout y est juste. `hard` : le passage à reprendre, souligné. */
export function relief(bars: readonly BarResult[], hard: Passage | undefined, text: string, onPractice: () => void): HTMLElement {
  return h("figure", { class: "relief" },
    h("div", { aria: { hidden: "true" } }, ...bars.map(({ notes, missed }, i) => {
      const bar = h("i", { class: [notes === 0 && "muette", hard && i + 1 >= hard.from && i + 1 <= hard.to && "reprendre"].filter(Boolean).join(" ") });
      bar.style.setProperty("--part", String(notes ? 1 - missed / notes : 0));
      return bar;
    })),
    h("figcaption", {}, `${text}.`),
    !!hard && h("button", { type: "button", class: "lien", onclick: onPractice }, "Travailler ce passage"));
}

export function toggle(label: string, checked: boolean, onChange: (on: boolean) => void, help?: string): HTMLElement {
  const input = h("input", { type: "checkbox", checked, onchange: () => { onChange(input.checked); input.blur(); } });
  return h("label", { class: "bascule" }, input, h("span", { class: "bascule-rail" }), h("span", {}, label, help && h("small", {}, help)));
}

export function slider(label: string, value: number, range: { min: number; max: number; step: number }, format: (v: number) => string, onInput: (v: number) => void): HTMLElement {
  const out = h("output", {}, format(value));
  const input = h("input", {
    type: "range", min: String(range.min), max: String(range.max), step: String(range.step),
    oninput: () => { out.textContent = format(input.valueAsNumber); onInput(input.valueAsNumber); },
    onchange: () => input.blur(),
  });
  input.value = String(value);
  return h("label", { class: "curseur" }, h("span", {}, label), input, out);
}

/** Une rangée de boutons dont un seul est choisi. `current` : le choix, après chaque clic. */
export function picker<T>(label: string, options: readonly (readonly [T, string])[], current: () => T, onPick: (value: T) => void): HTMLElement {
  return livePicker(label, options, current, onPick).el;
}
/** La même, quand le choix change aussi d'ailleurs : `show` le relit. */
export function livePicker<T>(label: string, options: readonly (readonly [T, string])[], current: () => T, onPick: (value: T) => void): { readonly el: HTMLElement; show(): void } {
  const buttons = options.map(([value, name]) => h("button", { type: "button", class: "mode", onclick: () => { onPick(value); show(); } }, h("b", {}, name)));
  const show = (): void => buttons.forEach((b, i) => b.setAttribute("aria-pressed", String(options[i]![0] === current())));
  show();
  return { show, el: h("div", { class: "disposition", role: "group", aria: { label } }, h("span", {}, label), h("div", {}, ...buttons)) };
}

/** Une durée à lire : « 1 min 05 ». */
export function minutes(seconds: number): string {
  const all = Math.round(seconds);
  return `${Math.floor(all / 60)}\u00a0min\u00a0${String(all % 60).padStart(2, "0")}`;
}

/** Une touche du clavier dessinée. */
/** Les touches utiles sur cet écran, en bas : chaque groupe dit ce que ses touches font. */
export const keyHelp = (...groups: readonly (readonly [readonly string[], string | Node])[]): HTMLElement =>
  h("p", { class: "aide-touches" }, ...groups.map(([keys, what]) => h("span", {}, ...keys.map((k) => h("kbd", {}, k)), " ", what, " ")));
export const keycap = (text: string, pressed = false): HTMLElement => h("kbd", { class: pressed ? "touche enfoncee" : "touche" }, text);

const ORDER: readonly Key[] = [
  "octave", "faFourche", "g1", "bis", "g2", "g3", "solDiese", "doDieseGrave", "siGrave", "siBemolGrave",
  "paumeRe", "paumeMib", "paumeFa", "coteSib", "coteDo", "coteMi", "d1", "d2", "d3",
  "cleMib", "cleDo", "faDieseAigu", "faDieseTrille", ...TRUMPET_KEYS,
];

/** Nom à donner à une clé qui n'est pas une des six principales. */
export const keyName = (k: Key): string => (/^[gdp][123]$/.test(k) ? "" : k === "octave" ? "octave" : k.startsWith("levre") ? "souffle" : KEY_INFO[k].short);

/** Les clés à toucher pour un doigté, main par main, dans l'ordre des doigts. */
export function handsOf(keys: Fingering): readonly (readonly Key[])[] {
  const touch = keysToTouch(keys);
  return (["gauche", "droite"] as const).map((hand) => ORDER.filter((k) => touch.includes(k) && KEY_INFO[k].hand === hand));
}

/** Pourquoi une note est ratée. Au micro, on ne voit pas les doigts : on n'entend que la note. */
export const missText = (reason: MissReason, real: boolean): string =>
  ({ fausse: real ? "Fausse note" : "Mauvais doigté", liée: real ? "Détache la note" : "Souffle à nouveau", silence: "Raté" })[reason];

/** Ce que le jeu dit d'une note, et la couleur du mot. Un couac s'entend et se voit déjà : il efface seulement le mot d'avant. */
export function verdictOf(e: JudgeEvent, real: boolean): { readonly text: string; readonly kind: Verdict } | undefined {
  switch (e.type) {
    case "hit": return { text: { parfait: "Parfait !", bien: "Bien !", juste: "Juste" }[e.grade] + (e.grade === "parfait" ? "" : e.delta < 0 ? " Trop tôt" : " Trop tard"), kind: e.grade };
    case "miss": return { text: missText(e.reason, real), kind: "rate" };
    case "couac": return { text: "", kind: "rate" };
    default: return undefined;
  }
}

/** Les touches d'un doigté, main par main. Celles de `pressed` sont montrées enfoncées. `breath` : la touche qui souffle, quand le jeu choisit les lèvres. */
export function fingeringText(keys: Fingering, labels: ReadonlyMap<Key, string>, instrument: InstrumentId, pressed: Fingering = new Set(), breath?: string): HTMLElement {
  if (keys.size === 0 && instrument === "sax") return h("p", { class: "doigte" }, "Aucune touche : lève tous les doigts.");
  if (keys.size === 0 && breath === undefined) return h("p", { class: "doigte" }, "Aucun piston : lève tous les doigts.");
  const blow = breath !== undefined && h("span", { class: "main" }, keys.size === 0 && "Aucun piston, juste", keycap(breath), h("small", {}, "souffle"));
  const [left, right] = handsOf(keys);
  const side = (hand: "gauche" | "droite"): HTMLElement | false => {
    const list = (hand === "gauche" ? left : right)!;
    return list.length > 0 && h("span", { class: "main" }, `Main ${hand}`,
      ...list.map((k) => {
        // Les clés principales d'un vrai instrument n'ont pas de nom : on dit quel doigt les tient.
        const text = labels.get(k) === "" ? KEY_INFO[k].finger : labels.get(k) ?? "?";
        return h("span", { class: "doigt", title: KEY_INFO[k].label }, keycap(text, pressed.has(k)), keyName(k) !== text && keyName(k) && h("small", {}, keyName(k)));
      }));
  };
  return h("p", { class: "doigte" }, side("gauche"), side("droite"), blow);
}

/** Ce que joue chaque touche de la main gauche, à la trompette, sans piston. */
export const lipKeys = (app: App): HTMLElement =>
  h("p", { class: "doigte" }, ...LIPS.map((k) => h("span", { class: "doigt" }, keycap(app.labels.get(k) ?? "?"), h("small", {}, LIP_NOTES[k]))));
const LIP_NOTES: Readonly<Record<Lip, string>> = { levreDoGrave: "do grave", levreSol: "sol", levreDo: "do", levreMi: "mi", levreSolAigu: "sol aigu", levreDoAigu: "do aigu" };

/** Les trois pistons d'un doigté de trompette : plein = baissé. */
export const pistons = (keys: Fingering): HTMLElement =>
  h("span", { class: "pistons", role: "img", aria: { label: VALVES.filter((v) => keys.has(v)).map((v) => KEY_INFO[v].short).join(" et ") || "à vide" } },
    ...VALVES.map((v) => h("i", { class: keys.has(v) ? "baisse" : "" }, KEY_INFO[v].short)));

export interface Overlay {
  readonly el: HTMLElement;
  open(title: string, ...content: (Node | false)[]): void;
  close(): void;
}

/** Un panneau par-dessus le jeu : pause et bilans. Le bouton principal reçoit le clavier. */
export function overlay(): Overlay {
  const el = h("div", { class: "voile", hidden: true });
  return {
    el,
    open(title, ...content) {
      el.replaceChildren(h("div", { class: "etiquette", role: "dialog", aria: { label: title } }, h("h2", {}, title), ...content.filter((c): c is Node => c !== false)));
      el.hidden = false;
      el.querySelector<HTMLButtonElement>("button.jouer")?.focus();
    },
    close() { el.hidden = true; },
  };
}

export const choice = (text: string, onclick: () => void, main = false): HTMLButtonElement =>
  h("button", { type: "button", class: main ? "mode jouer" : "mode", onclick }, h("b", {}, text));

/** Au clavier, ou avec son vrai instrument. */
export const handsPicker = (app: App, onPick: (real: boolean) => void): HTMLElement =>
  picker("Jouer", [[false, "Au clavier"], [true, app.instrument === "sax" ? "Avec ton sax" : "Avec ta trompette"]], () => !!app.real, (real) => { if (real !== !!app.real) onPick(real); });

const INSTRUMENT_NAMES = [["sax", "Saxophone"], ["trompette", "Trompette"]] as const satisfies readonly (readonly [InstrumentId, string])[];
/** Saxophone ou trompette. `turn` passe de l'un à l'autre. */
export function instrumentPicker(app: App, onPick: (id: InstrumentId) => void): { readonly el: HTMLElement; turn(): void } {
  const pick = (id: InstrumentId): void => { if (id !== app.instrument) onPick(id); };
  return {
    el: picker<InstrumentId>("Instrument", INSTRUMENT_NAMES, () => app.instrument, pick),
    turn: () => pick(app.instrument === "sax" ? "trompette" : "sax"),
  };
}

/** Le choix du son, comme on choisit un personnage. `turn(1)` passe au suivant. */
export function voicePicker(app: App): { readonly el: HTMLElement; turn(step: number): void } {
  const name = h("b", {});
  const what = h("small", {});
  const show = (): void => { name.textContent = app.voice.name; what.textContent = app.voice.what; };
  function turn(step: number): void {
    const { voices } = app;
    const at = voices.findIndex((v) => v.id === app.voice.id);
    app.chooseVoice(voices[(at + step + voices.length) % voices.length]!.id);
    show();
  }
  const arrow = (text: string, label: string, step: number): HTMLElement => {
    const b = h("button", { type: "button", class: "rond", aria: { label }, onclick: () => { b.blur(); turn(step); } }, text);
    return b;
  };
  show();
  return { turn, el: h("section", { class: `choix-sax ${app.instrument}`, aria: { label: "Son" } },
    arrow("‹", "Son précédent", -1), h("p", { aria: { live: "polite" } }, name, what), arrow("›", "Son suivant", 1)) };
}
