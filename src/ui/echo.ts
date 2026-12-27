/** « L'écho » : l'orchestre joue une phrase, on la rejoue. Douze phrases, de plus en plus longues. */
import { loadScene } from "../render/scene";
import { echoRank, EXCHANGES, FINE, stepsOf } from "../core/echo";
import { ECHO_HAT, HATS, rewardFor } from "../core/hats";
import type { InstrumentId } from "../core/instruments";
import { scaleFor } from "../core/transpose";
import { plainName } from "../core/tune";
import { JAMS, type Jam } from "../songs/jams";
import type { App, Screen } from "./app";
import { everyFrame, h } from "./dom";
import { EchoRun, type Outcome, type Round } from "./echoRun";
import { freePlayScreen } from "./freePlay";
import { choice as button, gain, hatIcon, keepSoundButton, overlay } from "./parts";
import { createStage } from "./stage";
import { bestOf, rankOf, saveBest, saveRank } from "./store";
import { themeNamed, wear } from "./themes";

/** L'autre musicien ne joue pas du même instrument : on ne confond pas sa phrase et la sienne. */
const PARTNER: Readonly<Record<InstrumentId, { readonly voice: string; readonly name: string; readonly the: string }>> = {
  sax: { voice: "trompette", name: "Trompette", the: "La trompette" }, trompette: { voice: "alto", name: "Saxophone", the: "Le saxophone" },
};

/** L'écran de « L'écho » avec l'orchestre du jeu libre, ou le premier, une fois ses sons et ses images prêts. Rien si des sons manquent. */
export async function loadEcho(app: App, from: Jam | undefined): Promise<((app: App) => Screen) | undefined> {
  const jam = from ?? JAMS[0]!;
  await app.audio.unlock();
  const partner = app.audio.loadVoice(PARTNER[app.instrument].voice).then(() => true, (error: unknown) => { console.warn(error); return false; });
  const ready = await Promise.all([app.soundFailed ? app.loadSounds() : app.loading, partner, loadScene(app.instrument, jam.decor, app.hat.id)]);
  return ready[0] && ready[1] ? (a) => echoScreen(a, jam, from) : undefined;
}

/** Ce qu'on dit d'une réponse. */
const CHEER: Readonly<Record<Outcome, string>> = { mémoire: "Bravo !", lue: "C'est ça !", ratée: "Presque !" };
/** Ce qu'on dit de la phrase qui suit. */
const coming = (next: Round | undefined): string =>
  !next ? "C'était la dernière." : next.exchange.written ? "Réécoute-la : cette fois, ses notes sont écrites." : `La suivante a ${next.answer.length} notes.`;
/** Le bouton de nacre d'une phrase : sa classe, et ce qu'en dit un lecteur d'écran. */
const PEARL: Readonly<Record<Outcome, readonly [string, string]>> = { mémoire: ["sue", "de mémoire"], lue: ["lue", "en la lisant"], ratée: ["ratee", "ratée"] };
const pearlOf = (round: Round | undefined, now: boolean): readonly [string, string] => (round?.outcome ? PEARL[round.outcome] : now ? ["encours", "en cours"] : ["", "à venir"]);

/** Silence avant le premier temps, dans un fichier. */
const BEFORE = 0.3;
const HAT = HATS.find((hat) => hat.id === ECHO_HAT)!.name;

/** `from` : l'orchestre du jeu libre, à retrouver en partant. */
function echoScreen(app: App, jam: Jam, from: Jam | undefined): Screen {
  const song = app.fit(jam.echo);
  // Le repos d'une phrase se cherche d'après sa place dans la gamme : elle a pu changer d'octave en route.
  const notes = scaleFor(jam.notes, app.player);
  const scale = stepsOf(notes, jam.rests.map((name) => notes[jam.notes.indexOf(name)]!));
  const partner = PARTNER[app.instrument];
  const stage = createStage(app, { ...jam.echo, id: jam.decor });

  const place = h("span", {});
  const pearls = Array.from({ length: EXCHANGES }, () => h("li", {}));
  const row = h("ol", { class: "phrases", aria: { label: "Tes réponses" } }, ...pearls);
  const count = h("p", { class: "verdict decompte", aria: { live: "off" } });
  const turn = h("strong", {});
  const word = h("span", {});
  const panel = overlay();
  const pauseButton = h("button", { type: "button", class: "rond", aria: { label: "Pause" }, onclick: () => { pauseButton.blur(); togglePause(); } }, h("span", {}, "Ⅱ"));
  /** Ce qu'on a dit de la dernière réponse, et de la phrase qui suit. */
  let said = { cheer: "", then: "" };
  /** La dernière partie finie, à réécouter ou à garder, et son bilan. */
  let finished: { readonly run: EchoRun; show(fresh: boolean): void } | undefined;
  let run = create();

  function create(replay?: readonly Round[]): EchoRun {
    return new EchoRun(app.audio, {
      song, scale, voice: partner.voice, instrument: app.player, autoBreath: app.autoBreath, latency: app.latency, live: app.live, random: Math.random,
      byEar: app.settings.byEar, ...(replay && { replay }),
    });
  }
  function begin(next: EchoRun, onEnd: () => void): void {
    run.stop();
    run = next;
    run.onOutcome = onOutcome;
    run.onFinish = onEnd;
    said = { cheer: "", then: `${partner.the} joue ${run.round.call.length} notes : retiens-les.` };
    stage.reset();
    bar.append(row);
    panel.close();
    el.classList.remove("bilan-ouvert");
    run.start();
  }
  function restart(): void {
    begin(create(), onFinish);
    run.input(performance.now(), app.hands);
  }
  /** Montrer ou cacher les notes de l'autre musicien : on repart du début, et chaque façon a son record. */
  const earButton = (verb: string): HTMLElement => h("button", { type: "button", class: "lien", onclick: () => {
    app.update({ byEar: !app.settings.byEar });
    restart();
  } }, `${verb} ${app.settings.byEar ? "avec les notes" : "à l'oreille"}`);
  function hearAgain(): void {
    begin(create(finished!.run.rounds), backToResults);
  }
  function backToResults(): void {
    run.stop();
    ({ run } = finished!);
    stage.reset();
    finished!.show(false);
  }

  function onOutcome({ outcome, index }: Round): void {
    said = { cheer: CHEER[outcome!], then: coming(run.rounds[index + 1]) };
    if (outcome === "mémoire" && !run.options.replay) app.audio.effect("serie");
  }

  function togglePause(): void {
    if (run.phase === "joue") {
      run.pause();
      panel.open("Pause", h("div", { class: "modes" }, button("Reprendre", togglePause, true),
        ...(run.options.replay ? [button("Revenir au bilan", backToResults)] : [button("Recommencer", restart), button("Quitter", leave)])),
        !run.options.replay && h("div", { class: "autres" }, earButton("Recommencer")));
    } else if (run.phase === "pause") {
      panel.close();
      run.resume();
    }
  }
  const leave = (): void => { app.audio.effect("retour"); app.show((a) => freePlayScreen(a, from)); };

  /** Toute la partie dans un fichier : l'orchestre, l'autre musicien et le joueur. */
  const keepButton = keepSoundButton((onProgress) => app.audio.recordTake(finished!.run.recording(BEFORE), onProgress), () => `l-echo-${plainName(jam.name)}.wav`);

  function onFinish(): void {
    const { remembered, longest } = run.summary;
    const { byEar } = app.settings;
    const id = jam.echo.id + (byEar ? "-oreille" : "");
    const before = bestOf(id, app.way)?.points ?? 0;
    const rank = echoRank(remembered);
    const record = saveBest(id, app.way, { points: remembered, pearls: rank });
    const reward = rewardFor(ECHO_HAT, rankOf(ECHO_HAT), rank);
    saveRank(ECHO_HAT, app.instrument, rank);
    // Gagné : le canard le met aussitôt, sous les yeux du joueur.
    if (reward) app.update({ hat: ECHO_HAT });
    app.audio.effect(remembered >= 10 ? "ovation" : remembered >= 5 ? "foule" : "politesse");
    if (record && before) app.audio.effect("record");
    const news = [
      longest > 0 && `La plus longue : ${longest} notes.`,
      record && before ? `Record battu ! Avant : ${before}.` : before > 0 && `Ton record : ${before}.`,
      !byEar && remembered >= FINE && "Et à l'oreille, sans voir ses notes ?",
    ].filter(Boolean).join(" ");
    finished = { run, show(fresh) {
      el.classList.add("bilan-ouvert");
      panel.open("L'écho",
        h("p", { class: "total" }, h("strong", {}, `${remembered} sur ${EXCHANGES}`), remembered > 1 ? "phrases rejouées de mémoire" : "phrase rejouée de mémoire"),
        row, reward === "chapeau" && gain([hatIcon(ECHO_HAT, true)], "Nouveau chapeau !", `Tu gagnes ${HAT}. À retrouver au vestiaire.`, fresh),
        reward === "éclat" && gain([hatIcon(ECHO_HAT, true)], "Ça brille !", `${EXCHANGES} phrases sur ${EXCHANGES} : ${HAT} scintille.`, fresh),
        !!news && h("p", { class: "conseil" }, news),
        h("div", { class: "modes" }, button("Rejouer", restart, true), button("Réécouter", hearAgain), button("Changer d'orchestre", leave)), h("div", { class: "autres" }, earButton("Rejouer"), keepButton));
    } };
    finished.show(true);
  }

  const bar = h("section", { class: "bord" }, pauseButton, h("div", { class: "titre-jeu" }, h("h1", {}, "L'écho"), h("p", {}, `${jam.name}, `, place)), row);
  const el: HTMLElement = h("main", { class: "ecran jeu echo" }, stage.canvas, bar, count,
    h("section", { class: "repliques" }, h("p", { class: "parole", aria: { live: "off" } }, turn, word), stage.keys), panel.el);
  wear(el, themeNamed(jam.decor));

  const onHidden = (): void => { if (document.hidden && run.phase === "joue") togglePause(); };
  document.addEventListener("visibilitychange", onHidden);
  // Dans une autre fenêtre, le clavier n'arrive plus jusqu'ici. Le micro, si.
  const onBlur = (): void => { if (run.phase === "joue" && !app.real) togglePause(); };
  addEventListener("blur", onBlur);
  app.onHands((at, hands) => run.input(at, hands));
  app.awaits = () => run.round.run.awaited;
  app.onKey((e, down) => {
    if (e.code !== "Escape") return false;
    if (down && !e.repeat) togglePause();
    return true;
  });
  restart();
  // Pour les essais automatiques, en développement seulement.
  if (import.meta.env.DEV) Object.assign(window, { saxhero: { app, run: () => run.round.run, echo: () => run } });

  const stop = everyFrame((frameMs) => {
    run.frame(frameMs);
    const { round, rounds, countdown, shown } = run;
    count.textContent = countdown > 0 ? String(countdown) : "";
    const again = !!run.options.replay;
    place.textContent = `${run.options.byEar ? "à l'oreille, " : ""}${again ? "réécoute, " : ""}phrase ${round.index + 1} sur ${EXCHANGES}`;
    turn.textContent = round.outcome ? said.cheer : run.mine ? (again ? "Toi" : "À toi !") : again ? partner.name : "Écoute";
    word.textContent = !again && (round.outcome || !run.mine) ? said.then : "";
    pearls.forEach((pearl, i) => {
      const [state, label] = pearlOf(rounds[i], i === round.index);
      if (pearl.className !== state || !pearl.ariaLabel) { pearl.className = state; pearl.ariaLabel = label; }
    });
    stage.draw(shown, { ...shown, playAt: 0.5, finale: run.phase === "fini" ? "fete" : undefined });
  });

  return {
    el,
    destroy() {
      stop();
      run.stop();
      document.removeEventListener("visibilitychange", onHidden);
      removeEventListener("blur", onBlur);
      stage.destroy();
    },
  };
}
