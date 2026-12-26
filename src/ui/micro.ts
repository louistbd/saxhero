/** Jouer de son vrai instrument : on ouvre le micro, on tient un sol, puis on répond à quelques clics. Le jeu sait alors qui joue, dans quel ton, et combien de temps met le son. */
import { MicroError, type Microphone, type MicroTrouble } from "../audio/micro";
import { LiveEar, type Range } from "../core/live";
import { frenchNameOfMidi } from "../core/pitch";
import { REALS, realsOf, roundTrip, TUNING_NOTE, type Real, type RealId } from "../core/real";
import { Tuner } from "../core/tuner";
import { Ears } from "../input/ears";
import type { App, Screen } from "./app";
import { createDial } from "./dial";
import { everyFrame, h } from "./dom";
import { homeScreen } from "./home";
import { createLobby } from "./lobby";
import { choice, picker } from "./parts";
import { themeNamed, wear } from "./themes";

/** Les clics : on en écoute quelques-uns, puis on y répond. */
const BEAT = 0.6;
const LISTEN = 4;
const ANSWERS = 8;
/** On programme les clics au fur et à mesure : quitter l'écran les arrête. */
const AHEAD = 0.5;
/** Rien entendu depuis ce temps, en secondes : le micro est peut-être le mauvais. */
const DEAF = 5;

type Trouble = MicroTrouble | "débranché";
const TROUBLES: Readonly<Record<Trouble, readonly [string, string]>> = {
  refusé: ["Le micro est bloqué.", "Autorise-le dans ton navigateur, avec le bouton à gauche de l'adresse, puis réessaie."],
  absent: ["Je ne trouve pas de micro.", "Branches-en un, puis réessaie."],
  pris: ["Le micro ne répond pas.", "Un autre logiciel s'en sert peut-être : ferme-le, puis réessaie."],
  impossible: ["Ici, le jeu n'a pas droit au micro.", "Ouvre-le plutôt avec Chrome, Edge ou Firefox."],
  débranché: ["Le micro s'est coupé.", "Rebranche-le, puis rouvre-le."],
};
const troubleIn = (error: unknown): Trouble => (error instanceof MicroError ? error.trouble : "impossible");
/** Ouvre le micro choisi la dernière fois, ou celui de l'ordinateur s'il n'est plus là. */
async function openMicrophone(app: App, id = app.settings.microphone): Promise<Microphone> {
  void app.audio.unlock();
  try {
    return await app.audio.openMicrophone(id || undefined);
  } catch (error) {
    if (!id || troubleIn(error) !== "absent") throw error;
    return app.audio.openMicrophone();
  }
}

const lost = (app: App): Screen => microScreen(app, "débranché");
/** Prend son vrai instrument : tout de suite s'il est déjà réglé, sinon en passant par le réglage. `from` : l'écran d'où l'on vient. */
export async function takeReal(app: App, from: HTMLElement): Promise<void> {
  const real = app.settings.real[app.instrument];
  if (!real) return app.show(microScreen);
  try {
    const microphone = await openMicrophone(app);
    // Le navigateur a pu demander l'accord du joueur, et lui changer d'avis.
    if (!from.isConnected) return microphone.close();
    app.playReal(microphone, real, lost);
    app.show(homeScreen);
  } catch (error) {
    if (from.isConnected) app.show((a) => microScreen(a, troubleIn(error)));
  }
}

const capital = (text: string): string => text.charAt(0).toLocaleUpperCase("fr") + text.slice(1);
/** « Saxophone alto », tel que le jeu l'a reconnu. */
export const realName = (id: RealId): string => capital(REALS[id].name);

/** Tout ce que cette famille d'instruments peut jouer : avant le premier sol, on ne sait pas encore lequel c'est. */
function rangeOf(app: App): Range {
  const players = realsOf(app.instrument).map((r) => r.player);
  return { lowest: Math.min(...players.map((p) => p.lowest + p.transposition)), highest: Math.max(...players.map((p) => p.highest + p.transposition)) };
}

export function microScreen(app: App, trouble?: Trouble): Screen {
  const trumpet = app.instrument === "trompette";
  /** On revient régler un instrument déjà en main : sans rien refaire, on le garde. */
  const before = app.real;
  let microphone = app.releaseMicrophone();
  let step: "porte" | "sol" | "clics" | "joue" | "pret" = "porte";
  let ear!: LiveEar;
  let tuner!: Tuner;
  let ears: Ears | undefined;
  /** Ce que le sol a dit. */
  let found: Omit<Real, "lag"> | undefined;
  let quietSince = 0;

  const order = h("h2", { aria: { live: "polite" } });
  const help = h("p", { class: "aide-pas", aria: { live: "polite" } });
  const dial = createDial();
  const lamps = h("div", { class: "lampes" }, ...Array.from({ length: ANSWERS }, () => h("i", { class: "perle" })));
  const name = h("strong", {});
  const played = h("p", { class: "note-jouee", aria: { live: "off" } }, name);
  const actions = h("div", { class: "modes" });
  const extra = h("div", { class: "autres" });
  const say = (title: string, text = ""): void => { order.textContent = title; if (help.textContent !== text) help.textContent = text; };
  const listenAgain = (): void => { ear = new LiveEar(microphone!.rate, rangeOf(app)); tuner = new Tuner(app.instrument); quietSince = app.audio.clock(); };

  /** Montre l'étape : ce qu'on attend du joueur, et de quoi y répondre. */
  function show(next: typeof step, title: string, text: string, ...buttons: (HTMLElement | false)[]): void {
    step = next;
    say(title, text);
    dial.el.hidden = step === "porte" || step === "pret";
    lamps.hidden = step !== "joue";
    played.hidden = step !== "pret";
    actions.replaceChildren(...buttons.filter((b): b is HTMLElement => b !== false));
    actions.querySelector<HTMLButtonElement>("button.jouer")?.focus();
    extra.replaceChildren();
  }

  function door(problem?: Trouble): void {
    microphone?.close();
    microphone = undefined;
    const [title, text] = problem ? TROUBLES[problem] : [trumpet ? "Joue avec ta vraie trompette" : "Joue avec ton vrai sax", "Mets un casque, avec un fil si tu peux : le micro ne doit entendre que toi. Le son reste dans ton ordinateur."];
    show("porte", title, text, choice(problem ? "Réessayer" : "Ouvrir le micro", () => void open(), true));
  }

  async function open(id?: string): Promise<void> {
    show("porte", "Ton navigateur te demande la permission.", "Réponds « Autoriser ».");
    microphone?.close();
    microphone = undefined;
    try {
      const opened = await openMicrophone(app, id);
      if (!el.isConnected) return opened.close();
      microphone = opened;
      app.update({ microphone: id ?? app.settings.microphone });
      askForSol();
    } catch (error) {
      if (el.isConnected) door(troubleIn(error));
    }
  }

  const POSITION = trumpet ? "Sans piston, au milieu de la trompette." : "Trois doigts de la main gauche, sans la clé d'octave.";
  function askForSol(): void {
    listenAgain();
    show("sol", "Joue un sol, et tiens-le.", POSITION);
    const mine = microphone!;
    void app.audio.microphones().then((all) => {
      if (step !== "sol" || microphone !== mine || all.length < 2) return;
      const select = h("select", { onchange: () => void open(all[select.selectedIndex]!.id) }, ...all.map((m, i) => h("option", { selected: m.id === mine.id }, m.name || `Micro ${i + 1}`)));
      extra.replaceChildren(h("label", { class: "ligne" }, h("span", {}, "Micro"), select));
    }).catch(() => {});
  }

  function recognised(real: Omit<Real, "lag">): void {
    found = real;
    app.audio.effect("valider");
    askForClicks("Il reste à mesurer le trajet du son. Écoute quatre clics, puis joue un sol court avec chacun des huit suivants.");
  }
  function askForClicks(text: string): void {
    show("clics", `${trumpet ? "Trompette" : realName(found!.id)}, c'est noté !`, text, choice("Lancer les clics", () => void beginClicks(), true));
    // Un ré de soprano sonne comme le sol du ténor, à l'octave : le joueur a le dernier mot.
    if (!trumpet) extra.replaceChildren(picker("Mon saxophone", realsOf("sax").map(({ id, name: full }) => [id, capital(full.replace("saxophone ", ""))] as const), () => found!.id, (id) => { found = { ...found!, id }; order.textContent = `${realName(id)}, c'est noté !`; }));
  }

  // Les clics, et les notes qui leur répondent. Tout est à l'heure du contexte audio.
  let first = 0;
  let clicks = 0;
  let starts: number[] = [];
  let lastBreath = 0;
  /** Ce que le navigateur sait déjà du retard des écouteurs, en moyenne. */
  let known = { sum: 0, count: 0 };
  async function beginClicks(): Promise<void> {
    await app.audio.unlock();
    if (!(await app.loading) || !microphone || step !== "clics") return;
    ears = new Ears(microphone.rate, REALS[found!.id], found!.cents);
    ears.await([TUNING_NOTE, TUNING_NOTE]);
    first = app.audio.clock() + 0.4;
    clicks = lastBreath = 0;
    starts = [];
    known = { sum: 0, count: 0 };
    show("joue", "Écoute…", "");
    if (import.meta.env.DEV) Object.assign(window, { saxhero: { app, clics: { premier: first, ecart: BEAT, ecoute: LISTEN, reponses: ANSWERS } } });
  }
  function followClicks(): void {
    const now = app.audio.clock();
    for (; clicks < LISTEN + ANSWERS && first + clicks * BEAT < now + AHEAD; clicks++) app.audio.click(first + clicks * BEAT, clicks % 4 === 0);
    known = { sum: known.sum + now - app.audio.heard(), count: known.count + 1 };
    if (now > first + (LISTEN - 0.6) * BEAT) say("Joue avec chaque clic !");
    const answers = starts.filter((s) => s > first + (LISTEN - 0.5) * BEAT).length;
    [...lamps.children].forEach((l, i) => l.classList.toggle("pleine", i < answers));
    if (now > first + (LISTEN + ANSWERS + 1) * BEAT) finishClicks();
  }
  function finishClicks(): void {
    ears = undefined;
    const trip = roundTrip(starts, { first: first + LISTEN * BEAT, beat: BEAT, count: ANSWERS });
    if (!trip) {
      listenAgain();
      return askForClicks(starts.length < ANSWERS / 2 ? "Je n'ai pas entendu assez de notes. Rejoue un sol court, bien détaché, avec chaque clic." : "Tes notes n'étaient pas toutes avec les clics. On recommence ?");
    }
    ready({ ...found!, lag: trip.delay - known.sum / known.count });
  }
  function ready(real: Real): void {
    app.audio.effect("serie");
    app.playReal(microphone!, real, lost);
    microphone = undefined;
    show("pret", "Tout est prêt.", "Joue quelques notes : le jeu t'entend.", choice("Choisir un morceau", () => app.show(homeScreen), true), choice("Refaire", () => app.show(microScreen)));
  }

  const lobby = createLobby(app);
  const leave = (): void => { app.audio.effect("retour"); app.show(homeScreen); };
  const el = h("main", { class: "ecran premiers-pas micro" }, lobby.canvas,
    h("header", { class: "entete" }, h("h1", {}, trumpet ? "Ta vraie trompette" : "Ton vrai sax"), h("nav", {}, h("button", { type: "button", class: "lien", onclick: leave }, "Retour"))),
    h("section", { class: "pas" }, order, help, dial.el, lamps, played, actions, extra));
  wear(el, themeNamed("velours"));
  if (trouble) door(trouble); else if (microphone) askForSol(); else door();

  app.onKey((e, down) => {
    if (e.code !== "Escape") return false;
    if (down && !e.repeat) leave();
    return true;
  });

  /** Une image du son : l'aiguille, puis ce qu'on en fait à cette étape. */
  function listen(): boolean {
    if (!microphone) return false;
    if (!microphone.open) { door("débranché"); return false; }
    const sound = microphone.next();
    if (sound) {
      if (sound.cut) ear = new LiveEar(microphone.rate, rangeOf(app)); else ear.hear(sound.samples);
      for (const { at, state } of ears?.hear(sound) ?? []) if (state.breath > lastBreath) { lastBreath = state.breath; starts.push(at); }
    }
    const { midi } = ear.now;
    const now = app.audio.clock();
    const real = found ? REALS[found.id] : trumpet ? REALS.trompette : undefined;
    const result = tuner.hear(midi, now);
    if (midi !== undefined) quietSince = now;
    if (step === "sol") {
      if (result) recognised({ id: result.real.id, cents: result.cents });
      else if (tuner.other !== undefined) say("Joue un sol, et tiens-le.", `${real ? `J'entends un ${frenchNameOfMidi(Math.round(tuner.other - real.player.transposition))}` : "Je t'entends, mais ce n'est pas un sol"}. ${POSITION}`);
      else if (now - quietSince > DEAF) say("Joue un sol, et tiens-le.", "Je n'entends rien. Rapproche-toi du micro, ou vérifie que c'est le bon.");
    }
    if (step === "joue") followClicks();
    const heardAs = midi !== undefined && real ? Math.round(midi) - real.player.transposition : undefined;
    dial.show(midi, heardAs === undefined ? "?" : frenchNameOfMidi(heardAs), heardAs === TUNING_NOTE);
    return midi !== undefined;
  }

  const stop = everyFrame(() => {
    const { breath, pitch } = app.hands.state;
    const sounds = step === "pret" ? breath > 0 : listen();
    if (step === "pret") name.textContent = sounds ? frenchNameOfMidi(pitch) : "";
    lobby.draw({ song: "velours", bpm: 96, at: 0.21, size: 0.76, act: sounds ? "joue" : "attente" });
  });
  return {
    el,
    destroy() {
      stop();
      dial.destroy();
      lobby.destroy();
      if (!microphone) return;
      if (before) app.playReal(microphone, before, lost); else microphone.close();
    },
  };
}
