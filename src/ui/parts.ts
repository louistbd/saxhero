/** Morceaux d'écran réutilisés. */
import { SAX_VOICES } from "../audio/timbre";
import { KEY_INFO, type Fingering, type SaxKey } from "../core/keys";
import { paintHat } from "../render/scene";
import type { Box } from "../render/types";
import type { App } from "./app";
import { h, type Surface } from "./dom";
import { keysToTouch } from "./keyboard";

/** La place du sax dans son canevas, qui va jusqu'au bord de la fenêtre : le reste est pour son ombre. */
export const saxBox = (view: Surface): Box => ({ x: 0, y: 0, width: view.width * 0.93, height: view.height * 0.95 });

/** La lettre d'une partie, comme dans les jeux de rythme. */
export const RANKS = ["E", "D", "C", "B", "A", "S"] as const;
export const medal = (count: number): HTMLElement =>
  h("span", { class: `medaille r${RANKS[count]}`, role: "img", aria: { label: `Rang ${RANKS[count]}` } }, RANKS[count]);

/** Un chapeau seul, en couleurs s'il est gagné, en ombre sinon. */
export function hatIcon(id: string, owned: boolean): HTMLCanvasElement {
  const canvas = h("canvas", { class: owned ? "chapeau" : "chapeau ombre", aria: { hidden: "true" } });
  void paintHat(canvas, id, owned);
  return canvas;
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
  const buttons = options.map(([value, name]) => h("button", { type: "button", class: "mode", onclick: () => { onPick(value); show(); } }, h("b", {}, name)));
  const show = (): void => buttons.forEach((b, i) => b.setAttribute("aria-pressed", String(options[i]![0] === current())));
  show();
  return h("div", { class: "disposition", role: "group", aria: { label } }, h("span", {}, label), h("div", {}, ...buttons));
}

/** Une durée à lire : « 1 min 05 ». */
export function minutes(seconds: number): string {
  const all = Math.round(seconds);
  return `${Math.floor(all / 60)}\u00a0min\u00a0${String(all % 60).padStart(2, "0")}`;
}

/** Une touche du clavier dessinée. */
export const keycap = (text: string, pressed = false): HTMLElement => h("kbd", { class: pressed ? "touche enfoncee" : "touche" }, text);

const ORDER: readonly SaxKey[] = [
  "octave", "faFourche", "g1", "bis", "g2", "g3", "solDiese", "doDieseGrave", "siGrave", "siBemolGrave",
  "paumeRe", "paumeMib", "paumeFa", "coteSib", "coteDo", "coteMi", "d1", "d2", "d3",
  "cleMib", "cleDo", "faDieseAigu", "faDieseTrille",
];

/** Nom à donner à une clé qui n'est pas une des six principales. */
export const keyName = (k: SaxKey): string => (/^[gd][123]$/.test(k) ? "" : k === "octave" ? "octave" : KEY_INFO[k].short);

/** Les clés à toucher pour un doigté, main par main, dans l'ordre des doigts. */
export function handsOf(keys: Fingering): readonly (readonly SaxKey[])[] {
  const touch = keysToTouch(keys);
  return (["gauche", "droite"] as const).map((hand) => ORDER.filter((k) => touch.includes(k) && KEY_INFO[k].hand === hand));
}

/** Les touches d'un doigté, main par main. Celles de `pressed` sont montrées enfoncées. */
export function fingeringText(keys: Fingering, labels: ReadonlyMap<SaxKey, string>, pressed: Fingering = new Set()): HTMLElement {
  if (keys.size === 0) return h("p", { class: "doigte" }, "Aucune touche : lève tous les doigts.");
  const [left, right] = handsOf(keys);
  const side = (hand: "gauche" | "droite"): HTMLElement | false => {
    const list = (hand === "gauche" ? left : right)!;
    return list.length > 0 && h("span", { class: "main" }, `Main ${hand}`,
      ...list.map((k) => h("span", { class: "doigt", title: KEY_INFO[k].label }, keycap(labels.get(k) ?? "?", pressed.has(k)), keyName(k) && h("small", {}, keyName(k)))));
  };
  return h("p", { class: "doigte" }, side("gauche"), side("droite"));
}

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

/** Le choix du sax, comme on choisit un personnage. `turn(1)` passe au suivant. */
export function voicePicker(app: App): { readonly el: HTMLElement; turn(step: number): void } {
  const name = h("b", {});
  const what = h("small", {});
  const show = (): void => { name.textContent = app.voice.name; what.textContent = app.voice.what; };
  function turn(step: number): void {
    const at = SAX_VOICES.findIndex((v) => v.id === app.voice.id);
    app.update({ voice: SAX_VOICES[(at + step + SAX_VOICES.length) % SAX_VOICES.length]!.id });
    show();
  }
  const arrow = (text: string, label: string, step: number): HTMLElement => {
    const b = h("button", { type: "button", class: "rond", aria: { label }, onclick: () => { b.blur(); turn(step); } }, text);
    return b;
  };
  show();
  return { turn, el: h("section", { class: "choix-sax", aria: { label: "Saxophone" } },
    arrow("‹", "Sax précédent", -1), h("p", { aria: { live: "polite" } }, name, what), arrow("›", "Sax suivant", 1)) };
}
