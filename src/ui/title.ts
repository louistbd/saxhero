/** L'écran titre. La première touche réveille le son : les navigateurs se taisent avant. */
import { SONGS } from "../songs";
import type { App, Screen } from "./app";
import { everyFrame, h } from "./dom";
import { chooseInstrumentScreen } from "./firstSteps";
import { homeScreen } from "./home";
import { createLobby, logo } from "./lobby";
import { themeOf, wear } from "./themes";

export function titleScreen(app: App): Screen {
  const song = SONGS[0]!;
  const lobby = createLobby(app);
  let gone = false;
  const enter = (): void => {
    if (gone) return;
    gone = true;
    void app.audio.unlock().then(() => app.audio.effect("valider"));
    app.show(app.settings.welcomed || app.settings.trumpetWelcomed ? homeScreen : chooseInstrumentScreen);
  };
  const el = h("main", { class: "ecran titre", onclick: enter }, lobby.canvas,
    h("div", { class: "titre-bloc" }, logo(),
      h("button", { type: "button", class: "gros-bouton", onclick: enter }, "Appuie sur ", h("kbd", {}, "Espace"))));
  wear(el, themeOf(song));
  app.onKey((e, down) => {
    if (!["Space", "Enter", "NumpadEnter"].includes(e.code)) return false;
    if (down && !e.repeat) enter();
    return true;
  });
  const stop = everyFrame(() => lobby.draw({ song: song.id, bpm: song.bpm, at: 0.27, size: 0.86, level: 2 }));
  return { el, destroy: () => { stop(); lobby.destroy(); } };
}
