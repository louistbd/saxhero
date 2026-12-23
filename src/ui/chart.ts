import { fingeringsFor, primaryFingering, soundingPitch } from "../core/fingerings";
import { frenchNameOfMidi, HIGHEST_WRITTEN, LOWEST_WRITTEN, registerName, writtenToConcert } from "../core/pitch";
import type { Fingering } from "../core/keys";
import { drawFingering } from "../render/diagram";
import { PALETTE } from "../render/palette";
import { createSaxRenderer } from "../render/sax";
import { freePlay, type App, type Screen } from "./app";
import { everyFrame, h, surface } from "./dom";
import { homeScreen } from "./home";
import { createKeyboard } from "./keyboard";
import { fingeringText, saxBox } from "./parts";
import { backdrop, themeNamed, wear } from "./themes";
import { reviewScreen } from "./review";

const { papier: PAPER, encre: INK } = PALETTE;

/** Tablature : toutes les notes de l'alto, leurs doigtés, et le sax pour essayer. */
export function chartScreen(app: App): Screen {
  let midi = 67;
  let expected: Fingering = primaryFingering(midi);
  const sax = createSaxRenderer();
  const view = surface("sax-canvas", "Saxophone : les clés de la note choisie sont entourées");
  const keyboard = createKeyboard(app, true);
  const blowing = freePlay(app);
  const sheet = h("div", { class: "fiche" });
  const heard = h("p", { class: "note-jouee", aria: { live: "off" } });
  const all = Array.from({ length: HIGHEST_WRITTEN - LOWEST_WRITTEN + 1 }, (_, i) => LOWEST_WRITTEN + i);
  const buttons = new Map(all.map((m) => [m, h("button", {
    type: "button", class: frenchNameOfMidi(m).length > 3 || /[♯♭]/.test(frenchNameOfMidi(m)) ? "note alteree" : "note",
    aria: { label: `${frenchNameOfMidi(m)} ${registerName(m)}`, pressed: "false" },
    onclick: () => { midi = m; expected = primaryFingering(m); buttons.get(m)!.blur(); show(); },
  }, frenchNameOfMidi(m))]));

  function show(): void {
    buttons.forEach((b, m) => b.setAttribute("aria-pressed", String(m === midi)));
    sheet.replaceChildren(
      h("div", { class: "fiche-note" },
        h("h2", {}, h("strong", {}, frenchNameOfMidi(midi)), " ", h("small", {}, registerName(midi))),
        fingeringText(expected, app.labels),
        h("p", { class: "credit" }, `Son réel : ${frenchNameOfMidi(writtenToConcert(midi))}.`)),
      h("div", { class: "doigtes" }, ...fingeringsFor(midi).map((f) => {
        const canvas = h("canvas", { width: 180, height: 420, class: "schema" });
        const ctx = canvas.getContext("2d")!;
        ctx.scale(2, 2);
        drawFingering(ctx, { x: 5, y: 5, width: 80, height: 200 }, f.keys, INK, PAPER);
        const pick = h("button", { type: "button", class: "doigte-choix", aria: { pressed: String(f.keys === expected) }, onclick: () => { expected = f.keys; show(); } },
          canvas, h("span", {}, f.name));
        return pick;
      })),
    );
  }
  show();

  const registers: { from: number; to: number; title: string }[] = [
    { from: LOWEST_WRITTEN, to: 73, title: "Sans octave" }, { from: 74, to: 85, title: "Avec l'octave" }, { from: 86, to: HIGHEST_WRITTEN, title: "Clés de paume" },
  ];
  const el = h("main", { class: "ecran tablature" }, backdrop(themeNamed("saints")),
    h("header", { class: "entete" }, h("h1", {}, "Tablature"),
      h("nav", {}, h("button", { type: "button", class: "lien", onclick: () => app.show(reviewScreen) }, "Fiche à relire"), h("button", { type: "button", class: "lien", onclick: () => app.show(homeScreen) }, "Retour"))),
    h("section", { class: "notes" },
      h("div", { class: "registres" }, ...registers.map((r) =>
        h("div", { class: "registre" }, h("h3", {}, r.title), ...all.filter((m) => m >= r.from && m <= r.to).map((m) => buttons.get(m)!)))),
      sheet),
    h("section", { class: "poste" }, keyboard.el, heard),
    h("aside", { class: "etui" }, view.canvas));

  const stop = everyFrame(() => {
    const { keys, state } = app.hands;
    const blows = blowing();
    const right = soundingPitch(keys) === midi;
    heard.textContent = !blows ? "Essaie ce doigté sur le clavier." : right ? `${frenchNameOfMidi(state.pitch)} : c'est la bonne note.` : `Tu joues ${frenchNameOfMidi(state.pitch)} ${registerName(state.pitch)}.`;
    heard.classList.toggle("bonne", blows && right);
    keyboard.draw({ pressed: keys, expected, blowing: state.breath > 0, right });
    sax.draw(view.begin(), saxBox(view),
      { pressed: keys, expected, labels: app.labels, blowing: blows, clock: performance.now() / 1000, calm: app.calm });
  });
  wear(el, themeNamed("saints"));
  return { el, destroy: () => { stop(); view.destroy(); } };
}
