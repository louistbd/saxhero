/** Le clavier dessiné : où poser les doigts, et ce que fait chaque touche. */
import type { Fingering, SaxKey } from "../core/keys";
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
};
/** Les touches de presque toutes les notes. */
const MAIN: readonly Action[] = ["g1", "bis", "g2", "g3", "d1", "d2", "d3", "octave"];

export interface KeyboardState {
  readonly pressed: Fingering;
  readonly blowing: boolean;
  /** Clés à enfoncer ; absent : rien n'est attendu. */
  readonly expected?: Fingering | undefined;
  /** Les doigts donnent la bonne note, même par un autre doigté. */
  readonly right?: boolean;
}

export interface KeyboardView {
  readonly el: HTMLElement;
  draw(state: KeyboardState): void;
}

/** Les clés dont il faut vraiment toucher la touche : celle du bis enfonce déjà la première clé. */
export const keysToTouch = (keys: Fingering): SaxKey[] => [...keys].filter((k) => !(k === "g1" && keys.has("bis")));

/** `free` : jeu libre. Là, même en souffle automatique, la touche de souffle sert encore à jouer sans rien enfoncer. */
export function createKeyboard(app: App, free = false): KeyboardView {
  const el = h("div", { class: "clavier", role: "img", aria: { label: "Clavier : les touches à enfoncer sont en surbrillance" } });
  const caps = new Map<Action, HTMLElement[]>();
  let drawn = "";

  function build(): void {
    const { bindings, autoBreath } = app.settings;
    const actionOf = new Map(ACTIONS.flatMap((a) => bindings[a].map((code) => [code, a] as const)));
    caps.clear();
    el.replaceChildren(...KEYBOARD_ROWS.map((row, i) => h("div", { class: `rangee r${i + 1}` }, ...row.map((code) => {
      const action = actionOf.get(code);
      // Une seule touche de souffle suffit à l'image, et seulement si elle sert.
      if (!action || (action === "souffle" && (bindings.souffle[0] !== code || (autoBreath && !free))))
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
      const id = `${app.settings.autoBreath}|${currentLayout()}|${ACTIONS.map((a) => app.settings.bindings[a].join()).join(";")}`;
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

/** Le pupitre : les touches de tous les jours, en gros boutons, et celles en plus quand il en faut. */
export function createConsole(app: App): KeyboardView {
  const caps = new Map<SaxKey, HTMLElement>();
  const cap = (key: SaxKey, className = "bouton"): HTMLElement => {
    const el = h("span", { class: className }, h("b", {}, ""));
    caps.set(key, el);
    return el;
  };
  const extra = h("span", { class: "bouton en-plus" }, h("b", {}, ""), h("small", {}, ""));
  const breath = h("span", { class: "bouton souffle" }, h("b", {}, ""), h("small", {}, "souffle"));
  const el = h("div", { class: "pupitre", role: "img", aria: { label: "Les touches à enfoncer" } },
    h("div", { class: "mains" }, ...HANDS.map((hand, i) => h("div", { class: "main-boutons" }, ...hand.map((k) => cap(k)), i === 0 && cap("bis", "bouton petit")))),
    h("div", { class: "pouces" }, cap("octave", "bouton barre"), extra, breath));
  let drawn = "";
  return {
    el,
    draw({ pressed, expected, blowing, right = false }) {
      const wanted = new Set<SaxKey>(expected ? keysToTouch(expected) : []);
      const down = new Set<SaxKey>(keysToTouch(pressed));
      const more = [...wanted].find((k) => !caps.has(k)) ?? [...down].find((k) => !caps.has(k));
      const { autoBreath, bindings } = app.settings;
      const state = [[...wanted], [...down], right, more, blowing, autoBreath, [...app.labels.values()]].join("|");
      if (state === drawn) return;
      drawn = state;
      const paint = (button: HTMLElement, key: SaxKey): void => {
        const isDown = down.has(key);
        const fine = right || wanted.has(key) || !expected || (key === "g1" && wanted.has("bis"));
        button.classList.toggle("attendue", wanted.has(key) && !isDown && !right);
        button.classList.toggle("enfoncee", isDown);
        button.classList.toggle("trop", isDown && !fine);
        button.firstElementChild!.textContent = key === "octave" ? `${app.labels.get(key) ?? ""}` : app.labels.get(key) ?? "";
      };
      for (const [key, button] of caps) paint(button, key);
      extra.hidden = !more;
      if (more) {
        paint(extra, more);
        extra.lastElementChild!.textContent = ROLE[more];
      }
      breath.hidden = autoBreath;
      breath.classList.toggle("enfoncee", blowing);
      breath.firstElementChild!.textContent = codeLabel(bindings.souffle[0] ?? "");
    },
  };
}
