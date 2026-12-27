/** Le clavier dessiné : où poser les doigts, et ce que fait chaque touche. */
import { LIPS, SAX_KEYS, VALVES, type Fingering, type Key, type SaxKey } from "../core/keys";
import { ACTIONS, codeLabel, currentLayout, KEYBOARD_ROWS, type Action } from "../input/bindings";
import type { App } from "./app";
import { h } from "./dom";

/** Ce que fait la touche, en un mot. Les six clés principales portent leur rang ; une flèche : seulement dans l'extrême grave ou aigu. */
const ROLE: Record<Action, string> = {
  g1: "1", g2: "2", g3: "3", d1: "1", d2: "2", d3: "3",
  bis: "si♭", octave: "octave", souffle: "souffle",
  solDiese: "sol♯", doDieseGrave: "do♯↓", siGrave: "si↓", siBemolGrave: "si♭↓", cleMib: "mi♭", cleDo: "do↓",
  paumeRe: "ré↑", paumeMib: "mi♭↑", paumeFa: "fa↑", faFourche: "fa↑",
  coteSib: "si♭", coteDo: "do", coteMi: "mi↑", faDieseAigu: "fa♯↑", faDieseTrille: "fa♯",
  // Trompette : la note que donnent ces lèvres quand aucun piston n'est baissé.
  p1: "piston 1", p2: "piston 2", p3: "piston 3",
  levreDoGrave: "do grave", levreSol: "sol", levreDo: "do", levreMi: "mi", levreSolAigu: "sol↑", levreDoAigu: "do↑",
};
/** Les touches de presque toutes les notes. */
const MAIN: readonly Action[] = ["g1", "bis", "g2", "g3", "d1", "d2", "d3", "octave", ...ACTIONS.trompette];

export interface KeyboardState {
  readonly pressed: Fingering;
  readonly blowing: boolean;
  /** Clés à enfoncer ; absent : rien n'est attendu. */
  readonly expected?: Fingering | undefined;
  /** Les doigts donnent la bonne note, même par un autre doigté. */
  readonly right?: boolean;
  /** Faux : on montre les doigts d'un autre, une touche en trop n'est pas une faute. */
  readonly judged?: boolean;
}

export interface KeyboardView {
  readonly el: HTMLElement;
  draw(state: KeyboardState): void;
}

/** Les clés dont il faut vraiment toucher la touche : celle du bis enfonce déjà la première clé. */
export const keysToTouch = (keys: Fingering): Key[] => [...keys].filter((k) => !(k === "g1" && keys.has("bis")));

/** Tout le clavier, pour jouer librement. Même en souffle automatique, la touche de souffle sert encore : elle joue sans rien enfoncer. */
export function createKeyboard(app: App): KeyboardView {
  const el = h("div", { class: "clavier", role: "img", aria: { label: "Clavier : les touches à enfoncer sont en surbrillance" } });
  const caps = new Map<Action, HTMLElement[]>();
  let drawn = "";

  function build(): void {
    const { bindings } = app.settings;
    const { autoBreath } = app;
    const actionOf = new Map(ACTIONS[app.instrument].flatMap((a) => bindings[a].map((code) => [code, a] as const)));
    caps.clear();
    el.replaceChildren(...KEYBOARD_ROWS.map((row, i) => h("div", { class: `rangee r${i + 1}` }, ...row.map((code) => {
      const action = actionOf.get(code);
      // Une seule touche de souffle suffit à l'image.
      if (!action || (action === "souffle" && bindings.souffle[0] !== code))
        return h("span", { class: "case vide" }, h("b", {}, codeLabel(code)));
      const role = action === "souffle" && autoBreath ? "do♯" : ROLE[action];
      const cap = h("span", { class: MAIN.includes(action) || (action === "souffle" && !autoBreath) ? "case nacre" : "case" }, h("b", {}, codeLabel(code)), h("small", {}, role));
      caps.set(action, [...(caps.get(action) ?? []), cap]);
      return cap;
    }))));
  }

  return {
    el,
    draw({ pressed, expected, blowing, right = false }) {
      const id = `${app.instrument}|${app.autoBreath}|${currentLayout()}|${ACTIONS[app.instrument].map((a) => app.settings.bindings[a].join()).join(";")}`;
      if (id !== el.dataset["id"]) { el.dataset["id"] = id; drawn = ""; build(); }
      const wanted = new Set<Action>(expected ? keysToTouch(expected) : []);
      const down = new Set<Action>(keysToTouch(pressed));
      if (blowing) down.add("souffle");
      // Première clé seule en attendant le bis : ce n'est pas une erreur, l'index y est déjà.
      const fine = (a: Action): boolean => right || wanted.has(a) || a === "souffle" || (a === "g1" && wanted.has("bis"));
      const state = `${[...wanted].join()}|${[...down].join()}|${right}|${!!expected}`;
      if (state === drawn) return;
      drawn = state;
      for (const [action, list] of caps) for (const cap of list) {
        const isDown = down.has(action);
        cap.classList.toggle("attendue", wanted.has(action) && !isDown && !right);
        cap.classList.toggle("enfoncee", isDown);
        cap.classList.toggle("juste", isDown && !!expected && fine(action));
        cap.classList.toggle("trop", isDown && !!expected && !fine(action));
      }
    },
  };
}

const HANDS: readonly (readonly SaxKey[])[] = [["g1", "g2", "g3"], ["d1", "d2", "d3"]];
const EVERYDAY: ReadonlySet<Key> = new Set<Key>(["octave", "bis", ...HANDS.flat()]);
const RARE = SAX_KEYS.filter((k) => !EVERYDAY.has(k));
/** Les petites clés à montrer, de gauche à droite : celles qu'on attend, et celles qu'on tient. */
export const extraKeysToShow = (wanted: ReadonlySet<Key>, down: ReadonlySet<Key>): Key[] => RARE.filter((k) => wanted.has(k) || down.has(k));

/** Le pupitre : les touches de tous les jours, en gros boutons, et celles en plus quand il en faut. */
export function createConsole(app: App): KeyboardView {
  const trumpet = app.instrument === "trompette";
  /** Trompette avec les vraies lèvres : chaque touche de la main gauche souffle sa note. */
  const lips = trumpet && !app.real && !app.fingers.playing.autoLips;
  const caps = new Map<Key, HTMLElement>();
  const cap = (key: Key, className = "bouton", ...more: Node[]): HTMLElement => {
    const el = h("span", { class: className }, h("b", {}, ""), ...more);
    caps.set(key, el);
    return el;
  };
  // Sur un vrai instrument, la clé porte déjà son nom.
  const extras = trumpet ? [] : RARE.map((k) => cap(k, "bouton en-plus", ...(app.real ? [] : [h("small", {}, ROLE[k])])));
  const breath = h("span", { class: "bouton souffle" }, h("b", {}, ""), h("small", {}, "souffle"));
  const row = (keys: readonly Key[], className: string): HTMLElement => h("div", { class: "main-boutons" }, ...keys.map((k) => cap(k, className)));
  const hands = trumpet ? [lips && row(LIPS.filter((l) => l !== "levreDoGrave"), "bouton petit"), row(VALVES, "bouton piston")]
    : HANDS.map((hand, i) => h("div", { class: "main-boutons" }, ...hand.map((k) => cap(k)), i === 0 && cap("bis", "bouton petit")));
  const el = h("div", { class: ["pupitre", trumpet && "trompette", app.real && "vrai"].filter(Boolean).join(" "), role: "img", aria: { label: "Les touches à enfoncer" } },
    h("div", { class: "mains" }, ...hands),
    h("div", { class: "pouces" }, lips ? cap("levreDoGrave", "bouton barre") : !trumpet && cap("octave", "bouton barre"), ...extras, breath));
  let drawn = "";
  return {
    el,
    draw({ pressed, expected, blowing, right = false, judged = true }) {
      const wanted = new Set<Key>(expected ? keysToTouch(expected) : []);
      const down = new Set<Key>(keysToTouch(pressed));
      const silent = lips || app.autoBreath || !!app.real;
      const state = [[...wanted], [...down], right, judged, blowing, silent, [...app.labels.values()]].join("|");
      if (state === drawn) return;
      drawn = state;
      const paint = (button: HTMLElement, key: Key): void => {
        const isDown = down.has(key);
        const fine = right || !judged || wanted.has(key) || !expected || (key === "g1" && wanted.has("bis"));
        button.classList.toggle("attendue", wanted.has(key) && !isDown && !right);
        button.classList.toggle("enfoncee", isDown);
        button.classList.toggle("trop", isDown && !fine);
        button.firstElementChild!.textContent = app.labels.get(key) ?? "";
      };
      for (const [key, button] of caps) paint(button, key);
      const shown = extraKeysToShow(wanted, down);
      extras.forEach((button, i) => { button.hidden = !shown.includes(RARE[i]!); });
      breath.hidden = silent;
      breath.classList.toggle("enfoncee", blowing);
      breath.firstElementChild!.textContent = codeLabel(app.settings.bindings[app.breathFor(67)][0] ?? "");
    },
  };
}
