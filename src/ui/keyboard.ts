/** Le clavier dessiné : où poser les doigts, et ce que fait chaque touche. */
import { LIPS, SAX_KEYS, VALVES, type Fingering, type Key, type SaxKey } from "../core/keys";
import { ACTIONS, codeLabel, currentLayout, KEYBOARD_ROWS, type Action } from "../input/bindings";
import type { Pad, PadState } from "../render/film";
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
  /** Les doigts donnent la note attendue, même par un autre doigté. */
  readonly right?: boolean;
  /** Les clés de la note d'avant, tant qu'on a le droit d'y être encore : on les lève, mais elles ne sont pas de trop. */
  readonly leaving?: Fingering | undefined;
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

/** Trompette avec les vraies lèvres : chaque touche de la main gauche souffle sa note. */
const realLips = (app: App): boolean => app.instrument === "trompette" && !app.real && !app.fingers.playing.autoLips;
/** Le jeu souffle tout seul, ou le joueur souffle vraiment : pas de touche de souffle à montrer. */
const noBreathKey = (app: App): boolean => realLips(app) || app.autoBreath || !!app.real;
const breathLabel = (app: App): string => codeLabel(app.settings.bindings[app.breathFor(67)][0] ?? "");

/** Ce que montre chaque touche, d'après ce qu'on attend et ce qui est tenu. */
export function padStates({ pressed, expected, leaving, right = false, judged = true }: KeyboardState): { readonly wanted: ReadonlySet<Key>; readonly down: ReadonlySet<Key>; of(key: Key): PadState } {
  const wanted = new Set<Key>(expected ? keysToTouch(expected) : []);
  const down = new Set<Key>(keysToTouch(pressed));
  return {
    wanted, down,
    of(key) {
      if (!down.has(key)) return wanted.has(key) && !right ? "attendue" : "libre";
      return right || !judged || wanted.has(key) || !expected || (key === "g1" && wanted.has("bis")) ? "juste" : leaving?.has(key) ? "lever" : "trop";
    },
  };
}

/** Le pupitre : les touches de tous les jours, en gros boutons, et celles en plus quand il en faut. */
export function createConsole(app: App): KeyboardView {
  const trumpet = app.instrument === "trompette";
  const lips = realLips(app);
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
    draw(keys) {
      const { right = false, judged = true, blowing, leaving = [] } = keys;
      const { wanted, down, of } = padStates(keys);
      const silent = noBreathKey(app);
      const state = [[...wanted], [...down], [...leaving], right, judged, blowing, silent, [...app.labels.values()]].join("|");
      if (state === drawn) return;
      drawn = state;
      for (const [key, button] of caps) {
        const now = of(key);
        button.classList.toggle("attendue", now === "attendue");
        button.classList.toggle("enfoncee", now !== "attendue" && now !== "libre");
        button.classList.toggle("lever", now === "lever");
        button.classList.toggle("trop", now === "trop");
        button.firstElementChild!.textContent = app.labels.get(key) ?? "";
      }
      const shown = extraKeysToShow(wanted, down);
      extras.forEach((button, i) => { button.hidden = !shown.includes(RARE[i]!); });
      breath.hidden = silent;
      breath.classList.toggle("enfoncee", blowing);
      breath.firstElementChild!.textContent = breathLabel(app);
    },
  };
}

/** Le même pupitre, à dessiner sur une vidéo : ses rangées, main par main. Avec un vrai instrument, il n'y a pas de touches à montrer. */
export function padRows(app: App, keys: KeyboardState): readonly (readonly (readonly Pad[])[])[] {
  if (app.real) return [];
  const { wanted, down, of } = padStates(keys);
  const pad = (key: Key, width: number, height: number, name?: string): Pad => ({ label: app.labels.get(key) ?? "", state: of(key), width, height, ...(name && { name }) });
  const lips = realLips(app);
  const hands = app.instrument === "trompette" ? [...(lips ? [LIPS.filter((l) => l !== "levreDoGrave").map((l) => pad(l, 2.35, 2.6))] : []), VALVES.map((v) => pad(v, 4.6, 3.7))]
    : HANDS.map((hand, i) => [...hand.map((k) => pad(k, 3.9, 3.7)), ...(i === 0 ? [pad("bis", 2.6, 2.6)] : [])]);
  const extras = extraKeysToShow(wanted, down).map((k) => pad(k, 5.6, 3, ROLE[k]));
  // La barre, ou le souffle de la trompette, prend la place que les autres lui laissent.
  const breath: Pad[] = noBreathKey(app) ? [] : [{ label: breathLabel(app), name: ROLE.souffle, state: keys.blowing ? "juste" : "libre", width: app.instrument === "sax" ? 6.6 : 0, height: 3 }];
  const wide = lips ? "levreDoGrave" : app.instrument === "sax" ? "octave" : undefined;
  const thumbs = [...(wide ? [pad(wide, 0, 3)] : []), ...extras, ...breath];
  return thumbs.length ? [hands, [thumbs]] : [hands];
}
