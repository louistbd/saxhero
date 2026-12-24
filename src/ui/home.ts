/** Le choix du morceau, comme dans un jeu de rythme : la liste à droite, le canard qui le joue à gauche. */
import { SAX_VOICES } from "../audio/timbre";
import { compileScore, makeTimeline, type SongSource } from "../core/notation";
import { loadScene } from "../render/scene";
import { SONGS } from "../songs";
import type { App, Screen } from "./app";
import { chartScreen } from "./chart";
import { everyFrame, h } from "./dom";
import { freePlayScreen } from "./freePlay";
import { gameScreen } from "./game";
import { learnScreen } from "./learn";
import { createLobby, logo } from "./lobby";
import { medal } from "./parts";
import { createPreview } from "./preview";
import type { Mode } from "./run";
import { settingsScreen } from "./settings";
import { bestOf } from "./store";
import { themeOf, wear } from "./themes";

let chosen = 0;

const MODES: readonly { mode: Mode; name: string; what: string }[] = [
  { mode: "jouer", name: "Jouer", what: "À la vraie vitesse, pour le score" },
  { mode: "apprendre", name: "Apprendre", what: "Note par note, le jeu t'attend" },
  { mode: "entrainer", name: "S'entraîner", what: "Au ralenti, en boucle" },
];
const STARS: Record<SongSource["level"], number> = { Facile: 1, Moyen: 2, Difficile: 3 };

const minutes = (seconds: number): string => `${Math.floor(seconds / 60)}\u00a0min\u00a0${String(Math.round(seconds % 60)).padStart(2, "0")}`;

const stars = (song: SongSource): HTMLElement =>
  h("span", { class: "etoiles", role: "img", aria: { label: song.level } }, ...[1, 2, 3].map((n) => h("i", { class: n <= STARS[song.level] ? "pleine" : "" }, "★")));

export function homeScreen(app: App): Screen {
  const preview = createPreview(app);
  const lobby = createLobby(app);
  const status = h("p", { class: "etat", aria: { live: "polite" } });
  let mode = 0;

  const modeButtons = MODES.map((m, i) => h("button", { class: `mode ${m.mode}`, type: "button", title: m.what, onclick: () => { mode = i; void start(m.mode); } }, m.name));
  const modes = h("div", { class: "modes" }, ...modeButtons);
  const what = h("p", { class: "quoi" });

  const cards = SONGS.map((song, i) => {
    const best = bestOf(song.id, app.settings.autoBreath);
    const length = minutes(makeTimeline(compileScore(song), 1).duration);
    const head = h("button", {
      class: "morceau-tete", type: "button", aria: { label: `${song.title}, ${song.level.toLocaleLowerCase("fr")}`, pressed: "false" },
      onclick: () => { if (i !== chosen) { select(i); app.audio.effect("choix"); } head.blur(); },
    }, h("b", {}, song.title), stars(song), best ? medal(best.pearls) : h("span", { class: "medaille vide", aria: { hidden: "true" } }));
    const el = h("article", { class: "morceau" }, head,
      h("p", { class: "morceau-texte" }, `${song.mood}. ${length}.`, h("span", { class: "record" }, best ? ` Record : ${best.points.toLocaleString("fr-FR")}.` : " Pas encore de record.")));
    wear(el, themeOf(song));
    return { el, head };
  });

  // Le choix du sax, comme on choisit un personnage : on l'entend aussitôt sur l'extrait.
  const voiceName = h("b", {});
  const voiceWhat = h("small", {});
  function turnVoice(step: number): void {
    const at = SAX_VOICES.findIndex((v) => v.id === app.voice.id);
    app.update({ voice: SAX_VOICES[(at + step + SAX_VOICES.length) % SAX_VOICES.length]!.id });
    showVoice();
  }
  function showVoice(): void {
    voiceName.textContent = app.voice.name;
    voiceWhat.textContent = app.voice.what;
  }
  const arrow = (text: string, label: string, step: number): HTMLButtonElement => {
    const b = h("button", { type: "button", class: "rond", aria: { label }, onclick: () => { b.blur(); turnVoice(step); } }, text);
    return b;
  };
  showVoice();
  const voice = h("section", { class: "choix-sax", hidden: SAX_VOICES.length < 2, aria: { label: "Saxophone" } },
    arrow("‹", "Sax précédent", -1), h("p", { aria: { live: "polite" } }, voiceName, voiceWhat), arrow("›", "Sax suivant", 1));

  const go = (to: (a: App) => Screen) => (): void => { app.audio.effect("valider"); app.show(to); };
  const el = h("main", { class: "ecran accueil" }, lobby.canvas,
    h("header", { class: "entete" }, logo(),
      h("nav", {},
        h("button", { type: "button", class: "lien", onclick: go(freePlayScreen) }, "Jeu libre"),
        h("button", { type: "button", class: "lien", onclick: go(chartScreen) }, "Tablature"),
        h("button", { type: "button", class: "lien", onclick: go(settingsScreen) }, "Réglages"))),
    h("section", { class: "morceaux", aria: { label: "Morceaux" } }, ...cards.map((c) => c.el)),
    voice,
    h("p", { class: "aide-touches" }, h("kbd", {}, "X"), h("kbd", {}, "C"), " sax ", h("kbd", {}, "↑"), h("kbd", {}, "↓"), " morceau ", h("kbd", {}, "←"), h("kbd", {}, "→"), " mode ", h("kbd", {}, "Entrée"), " jouer"),
    status);

  function select(i: number): void {
    chosen = (i + SONGS.length) % SONGS.length;
    const song = SONGS[chosen]!;
    cards.forEach((c, k) => { c.head.setAttribute("aria-pressed", String(k === chosen)); c.el.classList.toggle("choisi", k === chosen); });
    const card = cards[chosen]!;
    card.el.append(modes, what);
    card.el.scrollIntoView({ block: "nearest" });
    wear(el, themeOf(song));
    void loadScene(song.id);
    if (!app.calm) card.el.animate([{ transform: "scale(.94)" }, { transform: "scale(1.025)", offset: 0.45 }, { transform: "none" }], { duration: 260, easing: "ease-out" });
    preview.play(song);
  }
  function pick(i: number): void {
    mode = (i + MODES.length) % MODES.length;
    modeButtons.forEach((b, k) => b.classList.toggle("choisi", k === mode));
    what.textContent = `${MODES[mode]!.what}.`;
  }

  // Le dernier clic l'emporte, et quitter l'accueil pendant le chargement annule le départ.
  let request = 0;
  let loading = false;
  async function start(to: Mode): Promise<void> {
    const mine = ++request;
    loading = true;
    await app.audio.unlock();
    app.audio.effect("valider");
    const [ready] = await Promise.all([app.soundFailed ? app.loadSounds() : app.loading, loadScene(SONGS[chosen]!.id)]);
    if (mine === request) loading = false;
    if (!ready || mine !== request) return;
    app.show((a) => (to === "apprendre" ? learnScreen(a, SONGS[chosen]!) : gameScreen(a, SONGS[chosen]!, to)));
  }

  app.onKey((e, down) => {
    const song = { ArrowDown: 1, ArrowUp: -1 }[e.code];
    const side = { ArrowRight: 1, ArrowLeft: -1 }[e.code];
    if (song || side) {
      if (down) {
        app.audio.effect("choix");
        if (song) select(chosen + song);
        else pick(mode + side!);
      }
      return true;
    }
    if (e.code === "KeyX" || e.code === "KeyC") {
      if (down && !e.repeat) turnVoice(e.code === "KeyC" ? 1 : -1);
      return true;
    }
    // Un bouton choisi au clavier garde sa propre touche Entrée.
    if (e.code !== "Enter" || document.activeElement instanceof HTMLButtonElement) return false;
    if (down && !e.repeat) void start(MODES[mode]!.mode);
    return true;
  });
  select(chosen);
  pick(0);

  const stop = everyFrame(() => {
    const song = SONGS[chosen]!;
    lobby.draw({ song: song.id, bpm: song.bpm, at: 0.21, size: 0.72 });
    status.textContent = app.soundFailed ? "Les sons n'ont pas pu être chargés. Vérifie ta connexion, puis choisis un mode pour réessayer."
      : loading && app.loaded < 1 ? `Les sons arrivent : ${Math.round(app.loaded * 100)} %` : "";
  });
  return { el, destroy: () => { request++; stop(); preview.stop(); lobby.destroy(); } };
}
