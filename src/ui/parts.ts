/** Morceaux d'écran réutilisés. */
import { KEY_INFO, type Fingering, type SaxKey } from "../core/keys";
import { h } from "./dom";

export function pearls(count: number, label = `${count} perles sur 5`): HTMLElement {
  return h("span", { class: "perles", role: "img", aria: { label } },
    ...Array.from({ length: 5 }, (_, i) => h("i", { class: i < count ? "perle pleine" : "perle" })));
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

/** Une touche du clavier dessinée. */
export const keycap = (text: string, pressed = false): HTMLElement => h("kbd", { class: pressed ? "touche enfoncee" : "touche" }, text);

const ORDER: readonly SaxKey[] = [
  "octave", "faFourche", "g1", "bis", "g2", "g3", "solDiese", "doDieseGrave", "siGrave", "siBemolGrave",
  "paumeRe", "paumeMib", "paumeFa", "coteSib", "coteDo", "coteMi", "d1", "d2", "d3",
  "cleMib", "cleDo", "faDieseAigu", "faDieseTrille",
];

/** Les clés d'un doigté, main par main, avec leur touche. Celles de `pressed` sont montrées enfoncées. */
export function fingeringText(keys: Fingering, labels: ReadonlyMap<SaxKey, string>, pressed: Fingering = new Set()): HTMLElement {
  if (keys.size === 0) return h("p", { class: "doigte" }, "Aucune clé : lève tous les doigts.");
  const side = (hand: "gauche" | "droite"): HTMLElement | false => {
    const list = ORDER.filter((k) => keys.has(k) && KEY_INFO[k].hand === hand);
    return list.length > 0 && h("span", { class: "main" }, `Main ${hand}`,
      ...list.map((k) => h("span", { class: "doigt", title: KEY_INFO[k].label }, keycap(labels.get(k) ?? "?", pressed.has(k)), h("small", {}, fingerName(k)))));
  };
  return h("p", { class: "doigte" }, side("gauche"), side("droite"));
}

function fingerName(k: SaxKey): string {
  const { finger, short } = KEY_INFO[k];
  if (k === "octave") return "pouce, octave";
  if (/^[gd][123]$/.test(k)) return finger;
  return `${finger}, ${short}`;
}

export interface Overlay {
  readonly el: HTMLElement;
  open(title: string, ...content: (Node | false)[]): void;
  close(): void;
}

/** Étiquette de cuir par-dessus le jeu : pause et bilans. Le bouton principal reçoit le clavier. */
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
