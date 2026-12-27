/** Jeu libre : le clavier devient un saxophone ou une trompette, ou on joue du sien ; seul, ou avec l'orchestre qui tourne. Ni morceau, ni score, ni fausse note. */
import { parseChords } from "../core/notation";
import { frenchName, frenchNameOfMidi, parsePitch, pitchToMidi } from "../core/pitch";
import { scaleFor } from "../core/transpose";
import { actionLabel, codeLabel, currentLayout, type Action } from "../input/bindings";
import { JAMS, type Jam } from "../songs/jams";
import { freePlay, type App, type Screen } from "./app";
import { createBacking } from "./backing";
import { createStation } from "./dial";
import { loadEcho } from "./echo";
import { everyFrame, h } from "./dom";
import { homeScreen } from "./home";
import { createLobby } from "./lobby";
import { createImprovisation } from "./improvisation";
import { handsOf, keepSoundButton, keycap, toggle, voicePicker } from "./parts";
import { write } from "./still";
import { themeNamed, wear } from "./themes";

/** Un accord réel, nommé comme le lit l'instrument : « Cm7 » devient « la m7 » à l'alto, « ré m7 » à la trompette. */
const chordName = (symbol: string, transposition: number): string =>
  `${frenchNameOfMidi(parseChords(symbol).root - transposition)}\u00a0${symbol.replace(/^[A-G][#b]?/, "")}`.trim();

/** La feuille de l'orchestre : la grille, et les notes qui vont avec. */
function createSheet(app: App): { readonly el: HTMLElement; show(jam: Jam | undefined): void; draw(measure: number, sounding: number | undefined): void } {
  const el = h("section", { class: "grille", hidden: true, aria: { label: "Grille de l'orchestre" } });
  let bars: HTMLElement[] = [];
  let notes: { readonly name: number; readonly el: HTMLElement }[] = [];
  return {
    el,
    show(jam) {
      el.hidden = !jam;
      if (!jam) return;
      bars = jam.grid.map((bar) => h("li", {}, bar.split(" ").map((c) => chordName(c, app.player.transposition)).join("  ")));
      notes = scaleFor(jam.notes, app.player).map((text) => {
        const midi = pitchToMidi(parsePitch(text));
        const keys = handsOf(app.fingering(midi)).flat().map((k) => keycap(app.labels.get(k) ?? "?"));
        return { name: midi % 12, el: h("li", {}, h("strong", {}, frenchName(parsePitch(text))), !app.real && h("span", {}, ...keys)) };
      });
      el.replaceChildren(h("ol", { class: "accords" }, ...bars),
        h("p", {}, "Ces notes sonnent bien du début à la fin. Joue-les dans l'ordre que tu veux."),
        h("ul", { class: "bonnes-notes" }, ...notes.map((n) => n.el)));
    },
    draw(measure, sounding) {
      bars.forEach((bar, i) => bar.classList.toggle("ici", measure >= 0 && i === measure % bars.length));
      for (const n of notes) n.el.classList.toggle("jouee", sounding !== undefined && sounding % 12 === n.name);
    },
  };
}

/** `first` : l'orchestre qui joue déjà en arrivant. */
export function freePlayScreen(app: App, first?: Jam): Screen {
  app.playFreely();
  const lobby = createLobby(app);
  const station = createStation(app);
  const backing = createBacking(app.audio);
  const impro = createImprovisation(app.audio);
  /** L'instant où le joueur a joué ça, depuis le premier temps de l'orchestre s'il est là. */
  const since = (at: number): number => { const t = app.audio.heardAt(at) - app.latency; return backing.turn ? backing.since(t) : t; };
  const sounding = freePlay(app, { sound: (at, heard) => impro.sound(since(at), heard) });
  app.onHands((at, hands) => impro.hands(since(at), hands));
  const name = h("strong", {});
  const register = h("span", {});
  const hint = h("p", { class: "indice" });

  const key = (action: Action): string => actionLabel(app.settings.bindings, action);
  const explain = (): string => app.real ? "Joue ce que tu veux. L'aiguille dans le vert : ta note est juste." : (app.instrument === "trompette" ? `Ta main gauche souffle : ${key("levreSol")} fait un sol, ${key("levreDo")} un do, ${key("levreMi")} un mi, ${key("levreSolAigu")} un sol aigu. `
    + `Les pistons ${key("p1")}, ${key("p2")} et ${key("p3")} baissent la note. Change-les sans lâcher le souffle : les notes se lient.` : `Essaie : ${key("g1")} fait un si, ${key("g2")} un do, ${key("g1")} et ${key("g2")} un la. ${key("octave")}, au pouce, monte d'une octave. `
    + (app.fingers.narrow && app.settings.bindings.octave.includes("ShiftLeft") ? `Ton clavier s'arrête à six touches : quand les six doigts sont posés, fais l'octave avec ${codeLabel("ShiftLeft")} ` : "")
    + (app.settings.autoBreath ? `Rien d'enfoncé, c'est do♯ : écoute-le avec ${key("souffle")}.` : `Souffle avec ${key("souffle")}.`));

  const sheet = createSheet(app);
  const choices: readonly (Jam | undefined)[] = [undefined, ...JAMS];
  let jam: Jam | undefined;
  const orchestras = choices.map((j) => {
    // La barre d'espace sert à jouer : elle ne doit pas appuyer encore sur ce bouton.
    const b = h("button", { type: "button", class: "mode", aria: { pressed: String(!j) }, onclick: () => { b.blur(); choose(j); } }, h("b", {}, j?.name ?? "Seul"));
    return b;
  });
  function choose(next: Jam | undefined): void {
    jam = next;
    halt();
    wanted++;
    rule.textContent = RULE;
    sheet.show(jam);
    orchestras.forEach((b, i) => b.setAttribute("aria-pressed", String(choices[i] === jam)));
    el.classList.toggle("accompagne", !!jam);
    wear(el, themeNamed(jam?.decor ?? "facettes"));
    if (jam) void (async () => {
      await app.audio.unlock();
      if (!(await app.loading) || jam !== next || !el.isConnected) return;
      backing.start(jam!.song);
      impro.begin(backing.turn);
    })();
  }
  /** Plus rien ne joue ; ce qui a été improvisé reste à réécouter. */
  function halt(): void {
    backing.stop();
    impro.begin(undefined);
  }

  const hearButton = h("button", { type: "button", class: "lien", hidden: true, onclick: () => { hearButton.blur(); hear(); } }, "Réécouter");
  const keepButton = keepSoundButton((onProgress) => impro.keep(onProgress), () => "mon-improvisation.wav");
  /** Réécoute ce qu'on vient de jouer, ou revient à son instrument. */
  function hear(): void {
    listening = !impro.playing;
    // L'orchestre repart de son premier temps, pour une nouvelle improvisation.
    if (!listening) return choose(jam);
    backing.stop();
    impro.play();
  }
  let listening = false;

  // On compare les sons en jouant : les flèches changent de son sans lâcher la note. Haut et bas : l'orchestre.
  const voice = voicePicker(app);
  app.onKey((e, down) => {
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 1, ArrowUp: -1 }[e.code];
    if (!step || (app.real && /Left|Right/.test(e.code))) return false;
    if (down && !e.repeat) {
      if (e.code === "ArrowRight" || e.code === "ArrowLeft") voice.turn(step);
      else choose(choices[(choices.indexOf(jam) + step + choices.length) % choices.length]);
    }
    return true;
  });

  const RULE = `L'orchestre joue une phrase, tu la rejoues${app.settings.byEar ? " à l'oreille" : ""}.`;
  const rule = h("small", { aria: { live: "polite" } }, RULE);
  /** Avec l'orchestre choisi, ou le premier. */
  const echoButton = h("button", { type: "button", class: "mode vers-echo", onclick: () => { echoButton.blur(); void goToEcho(); } }, h("b", {}, "L'écho"), rule);
  /** Le dernier clic. Un autre orchestre, ou un autre écran, et on n'attend plus. */
  let wanted = 0;
  async function goToEcho(): Promise<void> {
    const mine = ++wanted;
    app.audio.effect("valider");
    halt();
    rule.textContent = "Les sons arrivent…";
    const screen = await loadEcho(app, jam);
    if (mine !== wanted || !el.isConnected) return;
    if (screen) app.show(screen);
    else rule.textContent = "Les sons n'ont pas pu être chargés. Vérifie ta connexion.";
  }

  const layoutName = h("span", {});
  const layoutButton = h("button", { type: "button", class: "lien", onclick: () => {
    app.update({ layout: currentLayout() === "qwerty" ? "azerty" : "qwerty" });
    layoutButton.blur();
    showLayout();
    sheet.show(jam);
  } });
  function showLayout(): void {
    const qwerty = currentLayout() === "qwerty";
    layoutName.textContent = `Clavier ${qwerty ? "QWERTY" : "AZERTY"}`;
    layoutButton.textContent = `Passer en ${qwerty ? "AZERTY" : "QWERTY"}`;
  }
  showLayout();

  const el = h("main", { class: app.real ? "ecran libre vrai" : "ecran libre" }, lobby.canvas,
    h("header", { class: "entete" }, h("h1", {}, "Jeu libre"),
      h("nav", {}, keepButton, hearButton, h("button", { type: "button", class: "lien", onclick: () => app.show(homeScreen) }, "Retour"))),
    !app.real && voice.el,
    h("section", { class: "libre-note" },
      h("div", { class: "orchestres", role: "group", aria: { label: "Orchestre" } }, ...orchestras),
      sheet.el, h("p", { class: "note-jouee", aria: { live: "off" } }, name, register), hint),
    h("section", { class: "poste" }, station.el, echoButton,
      !app.real && h("div", { class: "disposition" }, layoutName, layoutButton,
        app.instrument === "sax" && toggle("Souffle automatique", app.settings.autoBreath, (on) => app.update({ autoBreath: on })))));
  choose(first);

  const stop = everyFrame(() => {
    const live = sounding();
    const again = impro.shown();
    if (listening && !impro.playing) hear(); // finie toute seule : l'orchestre revient
    hearButton.hidden = keepButton.hidden = !impro.ready;
    write(hearButton, impro.playing ? "Arrêter" : "Réécouter");
    // On peut jouer par-dessus sa réécoute : ses propres doigts passent alors devant.
    const mine = live !== undefined || !again;
    const { keys, state: { breath } } = app.hands;
    const pitch = mine ? app.hands.state.pitch : again.pitch;
    const blows = mine ? live !== undefined : again.blowing;
    write(name, frenchNameOfMidi(pitch));
    write(register, app.player.registerOf(pitch));
    el.classList.toggle("souffle", blows);
    write(hint, app.soundFailed ? "Les sons n'ont pas pu être chargés. Vérifie ta connexion, puis recharge la page."
      : app.loaded < 1 ? `Les sons arrivent : ${Math.round(app.loaded * 100)} %` : jam ? "" : explain());
    station.draw({ pressed: mine ? keys : again.keys, blowing: mine ? breath > 0 : again.blowing }, mine ? undefined : pitch);
    sheet.draw(again?.measure ?? backing.measure(), blows ? pitch : undefined);
    lobby.draw({ song: jam?.decor ?? "facettes", bpm: jam?.song.bpm ?? 100, at: 0.8, size: app.instrument === "sax" ? 0.74 : 0.62, act: blows ? "joue" : "attente" });
  });
  return { el, destroy: () => { stop(); backing.stop(); impro.stop(); lobby.destroy(); station.destroy(); } };
}
