/** Jeu libre : le clavier devient un saxophone, sans morceau ni score. */
import { frenchNameOfMidi, registerName } from "../core/pitch";
import { actionLabel, currentLayout, type Action } from "../input/bindings";
import { freePlay, type App, type Screen } from "./app";
import { everyFrame, h } from "./dom";
import { homeScreen } from "./home";
import { createLobby } from "./lobby";
import { createKeyboard } from "./keyboard";
import { toggle, voicePicker } from "./parts";
import { themeNamed, wear } from "./themes";

export function freePlayScreen(app: App): Screen {
  const lobby = createLobby(app);
  const keyboard = createKeyboard(app, true);
  const blowing = freePlay(app);
  const name = h("strong", {});
  const register = h("span", {});
  const hint = h("p", { class: "indice" });

  const key = (action: Action): string => actionLabel(app.settings.bindings, action);
  const explain = (): string => `Essaie : ${key("g1")} fait un si, ${key("g2")} un do, ${key("g1")} et ${key("g2")} un la. ${key("octave")}, au pouce, monte d'une octave. `
    + (app.settings.autoBreath ? `Rien d'enfoncé, c'est do♯ : écoute-le avec ${key("souffle")}.` : `Souffle avec ${key("souffle")}.`);

  // On compare les sax en jouant : les flèches changent de son sans lâcher la note.
  const voice = voicePicker(app);
  app.onKey((e, down) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.code];
    if (!step) return false;
    if (down && !e.repeat) voice.turn(step);
    return true;
  });

  const layoutName = h("span", {});
  const layoutButton = h("button", { type: "button", class: "lien", onclick: () => {
    app.update({ layout: currentLayout() === "qwerty" ? "azerty" : "qwerty" });
    layoutButton.blur();
    showLayout();
  } });
  function showLayout(): void {
    const qwerty = currentLayout() === "qwerty";
    layoutName.textContent = `Clavier ${qwerty ? "QWERTY" : "AZERTY"}`;
    layoutButton.textContent = `Passer en ${qwerty ? "AZERTY" : "QWERTY"}`;
  }
  showLayout();

  const el = h("main", { class: "ecran libre" }, lobby.canvas,
    h("header", { class: "entete" }, h("h1", {}, "Jeu libre"),
      h("nav", {}, h("button", { type: "button", class: "lien", onclick: () => app.show(homeScreen) }, "Retour"))),
    voice.el,
    h("section", { class: "libre-note" }, h("p", { class: "note-jouee", aria: { live: "off" } }, name, register), hint),
    h("section", { class: "poste" }, keyboard.el,
      h("div", { class: "disposition" }, layoutName, layoutButton,
        toggle("Souffle automatique", app.settings.autoBreath, (on) => app.update({ autoBreath: on })))));
  wear(el, themeNamed("facettes"));

  const stop = everyFrame(() => {
    const { keys, state } = app.hands;
    const blows = blowing();
    name.textContent = frenchNameOfMidi(state.pitch);
    register.textContent = registerName(state.pitch);
    el.classList.toggle("souffle", blows);
    hint.textContent = app.soundFailed ? "Les sons n'ont pas pu être chargés. Vérifie ta connexion, puis recharge la page."
      : app.loaded < 1 ? `Les sons arrivent : ${Math.round(app.loaded * 100)} %` : explain();
    keyboard.draw({ pressed: keys, blowing: state.breath > 0 });
    lobby.draw({ song: "facettes", bpm: 100, at: 0.8, size: 0.74, act: blows ? "joue" : "attente" });
  });
  return { el, destroy: () => { stop(); lobby.destroy(); } };
}
