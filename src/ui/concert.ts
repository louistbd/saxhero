/** Le concert : une affiche, trois morceaux d'affilée, et un rappel si le public en redemande. Les règles sont dans core/concert.ts. */
import { concertGoal, concertRank, LEVELS, makeProgram, nextSong, over, startLevel, type Concert } from "../core/concert";
import type { SongSource } from "../core/notation";
import { STOPS } from "../core/tour";
import { loadScene } from "../render/scene";
import { SONGS } from "../songs";
import { FAMOUS } from "../songs/famous";
import type { App, Screen } from "./app";
import { everyFrame, h } from "./dom";
import { createLauncher } from "./launch";
import { createLobby } from "./lobby";
import { choice, keyHelp, livePicker, medal, stars } from "./parts";
import { createPreview } from "./preview";
import { write } from "./still";
import { rankOf } from "./store";
import { themeNamed, wear } from "./themes";
import { titleScreen } from "./title";
import { cityName } from "./tour";

type Level = SongSource["level"];
/** Le concert en cours : on peut le quitter et y revenir, tant que la page reste ouverte. */
let stage: { now: Concert } | undefined;

const songOf = (id: string): SongSource => SONGS.find((s) => s.id === id)!;
const fresh = (level: Level): { now: Concert } => ({ now: { program: makeProgram(SONGS, FAMOUS, level, Math.random, stage?.now.program), played: [] } });

export function concertScreen(app: App): Screen {
  stage ??= fresh(startLevel(SONGS, rankOf));
  const preview = createPreview(app);
  const launcher = createLauncher(app);
  const lobby = createLobby(app);
  const status = h("p", { class: "etat", aria: { live: "polite" } });
  let sheet = h("article", {});
  /** Le décor affiché : celui d'avant, tant que le nouveau n'est pas chargé. */
  let decor = stage.now.program.city;

  function play(): void {
    const id = nextSong(stage!.now);
    if (id === undefined) return another();
    void launcher.start(songOf(id), "jouer");
  }
  function another(level = stage!.now.program.level): void {
    app.audio.effect("choix");
    stage = fresh(level);
    show();
  }

  /** L'affiche du soir : ce qui est joué a sa lettre, le rappel reste un secret jusqu'à ce qu'on le demande. */
  function show(): void {
    const concert = stage!.now;
    const { program, played } = concert;
    const stop = STOPS.find((s) => s.id === program.city)!;
    const next = nextSong(concert);
    const ended = over(concert);
    app.menu = { screen: concertScreen, name: "Le concert", city: stop.id, concert: stage! };
    const rows = [...program.songs, program.encore].map((id, i) => {
      const encore = i === program.songs.length;
      const done = played[i];
      const secret = encore && !done && id !== next;
      return h("li", { class: ["numero", encore && "rappel", id === next && "choisi", secret && "ferme"].filter(Boolean).join(" "), aria: id === next ? { current: "true" } : {} },
        h("div", { class: "numero-tete" }, encore && h("small", {}, "Rappel"), h("b", {}, secret ? "Surprise" : songOf(id).title), h("i", { class: "conduite" }),
          !secret && stars(songOf(id)), done ? medal(done.pearls) : h("span", { class: "medaille vide", aria: { hidden: "true" } })),
        id === next && h("div", { class: "modes" }, choice(played.length === 0 ? "Commencer" : encore ? "Jouer le rappel" : "Continuer", play, true)));
    });
    const rank = concertRank(concert);
    const old = sheet;
    sheet = h("article", { class: "affiche", aria: { label: `Concert à ${stop.name}` } },
      h("header", {}, h("p", {}, "Ce soir, un canard joue à"), cityName(stop)),
      h("ol", { class: "programme" }, ...rows),
      ended && h("div", { class: "modes" }, choice("Un autre concert", play, true)),
      h("p", { class: "pied" }, concertGoal(concert)),
      rank !== undefined && rank >= 3 && h("p", { class: "bande" }, "Complet"));
    wear(sheet, themeNamed(stop.id));
    old.replaceWith(sheet);
    levels.show();
    if (next !== undefined) preview.play(app.fit(songOf(next))); else preview.stop();
    void loadScene(app, stop.id, app.hat.id).then(() => { if (stage!.now.program.city === stop.id) decor = stop.id; });
  }

  const back = (): void => { app.audio.effect("retour"); app.show(titleScreen); };
  const levels = livePicker<Level>("Niveau", LEVELS.map((l) => [l, l] as const), () => stage!.now.program.level, (level) => { if (level !== stage!.now.program.level) another(level); });
  const el = h("main", { class: "ecran tournee concert" }, lobby.canvas,
    h("header", { class: "entete" }, h("h1", {}, "Le concert"),
      h("nav", {}, h("button", { type: "button", class: "lien", onclick: back }, "Retour"))),
    keyHelp([["←", "→"], "niveau"], [["↓"], "autre programme"], [["Entrée"], "jouer"]),
    sheet,
    h("nav", { class: "choix-concert", aria: { label: "Le programme" } }, levels.el, h("button", { type: "button", class: "lien", onclick: (e) => { (e.currentTarget as HTMLElement).blur(); another(); } }, "Autre programme")),
    status);
  show();

  app.onKey((e, down) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.code];
    if (step || e.code === "ArrowDown") {
      if (down) another(step ? LEVELS[(LEVELS.indexOf(stage!.now.program.level) + step + LEVELS.length) % LEVELS.length]! : undefined);
      return true;
    }
    if (e.code === "Escape") {
      if (down && !e.repeat) back();
      return true;
    }
    // Un bouton choisi au clavier garde sa propre touche Entrée.
    if (e.code !== "Enter" || document.activeElement instanceof HTMLButtonElement) return false;
    if (down && !e.repeat) play();
    return true;
  });

  const stop = everyFrame(() => {
    const concert = stage!.now;
    lobby.draw({ song: decor, bpm: 120, at: app.instrument === "sax" ? 0.17 : 0.15, size: 0.6, floor: 0.955, mirror: decor === "memphis", act: over(concert) ? "fete" : "joue" });
    write(status, launcher.status());
  });
  return { el, destroy: () => { launcher.cancel(); stop(); preview.stop(); lobby.destroy(); } };
}
