/** Jeu libre : le clavier devient un saxophone ou une trompette, ou on joue du sien ; seul, ou avec l'orchestre qui tourne. Ni morceau, ni score, ni fausse note. */
import { reachOf, voiceOf } from "../audio/timbre";
import { parseChords } from "../core/notation";
import { groundOf } from "../core/reply";
import { riffOf, type Riff } from "../core/riff";
import { frenchName, frenchNameOfMidi, parsePitch, pitchToMidi } from "../core/pitch";
import { scaleFor } from "../core/transpose";
import { actionLabel, codeLabel, currentLayout, type Action } from "../input/bindings";
import { JAMS, type Jam } from "../songs/jams";
import { freePlay, type App, type Screen } from "./app";
import { createBacking } from "./backing";
import { createStation } from "./dial";
import { createDialogue } from "./dialogue";
import { loadEcho } from "./echo";
import { everyFrame, h } from "./dom";
import { createLobby } from "./lobby";
import { createImprovisation } from "./improvisation";
import { handsOf, keepSoundButton, keycap, toggle, voicePicker } from "./parts";
import { PARTNER } from "./partner";
import { createRiffs, MOST } from "./riffs";
import { write } from "./still";
import { themeNamed, wear } from "./themes";
import { titleScreen } from "./title";

/** Un accord réel, nommé comme le lit l'instrument : « Cm7 » devient « la m7 » à l'alto, « ré m7 » à la trompette. */
const chordName = (symbol: string, transposition: number): string =>
  `${frenchNameOfMidi(parseChords(symbol).root - transposition)}\u00a0${symbol.replace(/^[A-G][#b]?/, "")}`.trim();

const ADVICE = "Ces notes sonnent toujours bien. Joue-les comme tu veux.";
interface Sheet {
  readonly el: HTMLElement;
  show(jam: Jam | undefined): void;
  /** Une phrase entre la grille et les notes. */
  say(text: string): void;
  /** `mine` : la note du joueur ; `other` : celle de l'autre musicien. */
  draw(measure: number, mine: number | undefined, other: number | undefined): void;
}
/** La feuille de l'orchestre : la grille, et les notes qui vont avec. `beside` : à droite de la phrase. */
function createSheet(app: App, beside: HTMLElement): Sheet {
  const el = h("section", { class: "grille", hidden: true, aria: { label: "Grille de l'orchestre" } });
  const line = h("p", { aria: { live: "polite" } }, ADVICE);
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
      el.replaceChildren(h("ol", { class: "accords" }, ...bars), h("div", { class: "conseil" }, line, beside), h("ul", { class: "bonnes-notes" }, ...notes.map((n) => n.el)));
    },
    say: (text) => { line.textContent = text; },
    draw(measure, mine, other) {
      bars.forEach((bar, i) => bar.classList.toggle("ici", measure >= 0 && i === measure % bars.length));
      for (const n of notes) {
        n.el.classList.toggle("jouee", mine !== undefined && mine % 12 === n.name);
        n.el.classList.toggle("reponse", other !== undefined && other % 12 === n.name);
      }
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
  const riffs = createRiffs(app.audio, backing.since);
  /** L'instant où le joueur a joué ça, depuis le premier temps de l'orchestre s'il est là. */
  const since = (at: number): number => { const t = app.audio.heardAt(at) - app.latency; return backing.turn ? backing.since(t) : t; };
  /** L'autre musicien : il ne répond que si le joueur l'a demandé, une fois ses sons arrivés. */
  const partner = PARTNER[app.instrument];
  const dialogue = createDialogue(app.audio, { since: backing.since, now: () => since(performance.now()), voice: partner.voice, live: !!app.real });
  dialogue.on = false;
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

  const sheet = createSheet(app, toggle(`${partner.the} te répond`, app.settings.answers, (on) => { app.update({ answers: on }); void invite(); }));
  /** Ce que dit la feuille quand il ne se passe rien. */
  const advise = (): void => sheet.say(dialogue.on ? "Joue une phrase, puis laisse un silence." : ADVICE);
  /** Fait venir l'autre musicien, ou le renvoie. */
  async function invite(): Promise<void> {
    dialogue.on = false;
    advise();
    if (!app.settings.answers) return;
    sheet.say("Les sons arrivent…");
    const ready = await app.callPartner(partner.voice);
    if (!app.settings.answers || !el.isConnected) return;
    dialogue.on = ready;
    if (ready) advise();
    else sheet.say("Ses sons n'ont pas pu être chargés. Vérifie ta connexion.");
  }
  /** L'autre musicien avait la parole. */
  let spoke = false;
  const choices: readonly (Jam | undefined)[] = [undefined, ...JAMS];
  let jam: Jam | undefined;
  const orchestras = choices.map((j) => {
    // La barre d'espace sert à jouer : elle ne doit pas appuyer encore sur ce bouton.
    const b = h("button", { type: "button", class: "mode", aria: { pressed: String(!j) }, onclick: () => { b.blur(); choose(j); } }, h("b", {}, j?.name ?? "Seul"));
    return b;
  });
  function choose(next: Jam | undefined): void {
    // Un riff va avec son orchestre : même allure, mêmes accords.
    if (next !== jam) riffs.clear();
    jam = next;
    halt();
    showRiffs();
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
      riffs.restart();
      dialogue.begin(groundOf(jam!, app.player, reachOf(voiceOf(partner.voice)!)));
      impro.begin(backing.turn, riffs.history, dialogue.history);
      looped = -Infinity;
    })();
  }
  /** L'orchestre, les riffs et l'autre musicien s'arrêtent. */
  function silence(): void {
    riffs.stop();
    dialogue.stop();
    backing.stop();
    spoke = false;
  }
  /** Plus rien ne joue ; ce qui a été improvisé reste à réécouter. */
  function halt(): void {
    silence();
    impro.begin(undefined);
  }

  const hearButton = h("button", { type: "button", class: "lien", hidden: true, onclick: () => { hearButton.blur(); hear(); } }, "Réécouter");
  const keepButton = keepSoundButton((onProgress) => impro.keep(onProgress), () => "mon-improvisation.wav");
  /** Réécoute ce qu'on vient de jouer, ou revient à son instrument. */
  function hear(): void {
    listening = !impro.playing;
    // L'orchestre repart de son premier temps, pour une nouvelle improvisation.
    if (!listening) return choose(jam);
    silence();
    advise();
    impro.play();
  }
  let listening = false;

  /** Les touches des riffs, si le joueur ne s'en sert pas pour jouer. */
  const [ENTER, BACK] = ["Enter", "Backspace"].map((code) => (!app.real && app.fingers.isBound(code) ? undefined : code));
  const riffRule = `Joue une phrase, puis ${ENTER ? codeLabel(ENTER) : "clique ici"} : l'orchestre la répète.`;
  /** Quand on a demandé le dernier riff : ce qui a commencé avant n'est plus à reprendre. */
  let looped = -Infinity;
  const count = h("span", { class: "combien", hidden: true });
  const riffButton = h("button", { type: "button", class: "mode vers-riff", onclick: () => { riffButton.blur(); loop(); } }, h("b", {}, "Le riff", count), h("small", {}, riffRule));
  const dropButton = h("button", { type: "button", class: "lien enlever", hidden: true, onclick: () => { dropButton.blur(); drop(); } }, "Enlever");
  const rhythm = ({ bars }: Riff): string => (bars === 1 ? "à chaque mesure" : `toutes les ${bars} mesures`);
  function showRiffs(): void {
    const { length } = riffs.layers;
    count.hidden = dropButton.hidden = length === 0;
    count.textContent = `${length} sur ${MOST}`;
    advise();
  }
  /** L'orchestre reprend la dernière phrase du joueur. */
  function loop(): void {
    if (!jam) return choose(JAMS[0]);
    if (listening) return;
    if (riffs.layers.length === MOST) return sheet.say(`${MOST} riffs tournent déjà : enlèves-en un d'abord.`);
    const now = since(performance.now());
    const riff = backing.turn && riffOf(impro.sounds, now, jam.song, looped);
    if (!riff) return sheet.say(`${riffs.layers.length ? "Joue une autre phrase" : "Joue d'abord une phrase"}, puis ${ENTER ? codeLabel(ENTER) : "clique ici"}.`);
    looped = now;
    dialogue.skip();
    riffs.add(riff, app.voice.id);
    showRiffs();
    sheet.say(`Ton riff revient ${rhythm(riff)}. Joue par-dessus !`);
  }
  function drop(): void {
    riffs.remove();
    showRiffs();
  }

  // On compare les sons en jouant : les flèches changent de son sans lâcher la note. Haut et bas : l'orchestre.
  const voice = voicePicker(app);
  app.onKey((e, down) => {
    if ((e.code === ENTER || e.code === BACK) && !(e.target instanceof HTMLButtonElement)) {
      if (down && !e.repeat) (e.code === ENTER ? loop : drop)();
      return true;
    }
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
      h("nav", {}, keepButton, hearButton, h("button", { type: "button", class: "lien", onclick: () => app.show(titleScreen) }, "Retour"))),
    !app.real && voice.el,
    h("section", { class: "libre-note" },
      h("div", { class: "orchestres", role: "group", aria: { label: "Orchestre" } }, ...orchestras),
      sheet.el, h("p", { class: "note-jouee", aria: { live: "off" } }, name, register), hint),
    h("section", { class: "poste" }, station.el, h("div", { class: "jeux" }, h("div", { class: "riff" }, riffButton, dropButton), echoButton),
      !app.real && h("div", { class: "disposition" }, layoutName, layoutButton,
        app.instrument === "sax" && toggle("Souffle automatique", app.settings.autoBreath, (on) => app.update({ autoBreath: on })))));
  choose(first);
  void invite();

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
    riffs.frame();
    dialogue.frame(impro.sounds);
    if (dialogue.talking !== spoke) sheet.say((spoke = !spoke) ? "Écoute…" : "À toi !");
    station.draw({ pressed: mine ? keys : again.keys, blowing: mine ? breath > 0 : again.blowing }, mine ? undefined : pitch);
    sheet.draw(again?.measure ?? backing.measure(), blows ? pitch : undefined, again ? again.other : dialogue.note);
    lobby.draw({ song: jam?.decor ?? "facettes", bpm: jam?.song.bpm ?? 100, at: 0.795, size: app.instrument === "sax" ? 0.68 : 0.62, act: blows ? "joue" : "attente" });
  });
  return { el, destroy: () => { stop(); riffs.clear(); dialogue.stop(); backing.stop(); impro.stop(); lobby.destroy(); station.destroy(); } };
}
