/** « Improviser » : l'orchestre joue tout le morceau, et le joueur en invente la mélodie. La page est blanche : elle s'écrit quand il joue. */
import { keptSolo } from "../core/chorus";
import { ownsHat, rewardFor, shines, SOLO_HAT, SOLO_NOTES, soloKey, TO_WIN, type Reward } from "../core/hats";
import type { SongSource } from "../core/notation";
import { plainName } from "../core/tune";
import { freePlay, type App, type Screen } from "./app";
import { everyFrame, h } from "./dom";
import { createLauncher } from "./launch";
import { addSong, mySongs } from "./library";
import { choice as button, hatGain, hatGoal, keepSoundButton, overlay } from "./parts";
import { SoloRun } from "./soloRun";
import { createStage, SOLO_AT } from "./stage";
import { write } from "./still";
import { hatRank, progressOf, saveRank } from "./store";
import { themeOf, wear } from "./themes";
import { keepVideo, offerVideo, soloFilm, videoButton } from "./video";

/** Silence au début du fichier son, en secondes. */
const BEFORE = 0.3;
/** Après ces quelques notes, le joueur a compris : on le laisse jouer. */
const LEARNED = 6;

/** Un conseil, jamais une note : d'après la part des notes qui vont avec leur accord. */
function advice(notes: number, inside: number): string {
  const part = inside / notes;
  if (notes < 8) return "Peu de notes, bien placées, font déjà une mélodie. La prochaine fois, essaie d'en répéter une petite phrase.";
  if (part > 0.85) return "Presque tout va avec l'accord. Glisse d'autres notes entre deux notes grises : ça donne du goût.";
  if (part < 0.45) return "Quand l'accord change, vise une note grise : ta phrase tombera juste, même avec des détours.";
  return "Bel équilibre : des notes de l'accord, et d'autres pour le goût. C'est comme ça qu'on improvise.";
}

export function improviseScreen(app: App, song: SongSource): Screen {
  app.playFreely();
  const stage = createStage(app, song);
  const launcher = createLauncher(app);
  let run = create();
  /** Le dernier solo fini, à réécouter ou à garder. */
  let finished: { readonly solo: SoloRun; readonly reward: Reward | undefined; kept?: SongSource } | undefined;
  let results = false;
  /** Pendant que la vidéo se prépare : de quoi l'abandonner. */
  let filming: (() => void) | undefined;

  const measure = h("span", { class: "mesure" });
  const modeName = h("span", {});
  const count = h("p", { class: "verdict decompte", aria: { live: "off" } });
  const progress = h("i", {});
  const word = h("strong", {});
  const hint = h("span", {});
  const panel = overlay();
  const pauseButton = h("button", { type: "button", class: "rond", aria: { label: "Pause" }, onclick: () => { pauseButton.blur(); togglePause(); } }, h("span", {}, "Ⅱ"));

  function create(replay?: SoloRun): SoloRun {
    return new SoloRun(app.audio, { song, latency: app.latency, ...(replay && { replay }) });
  }
  function begin(next: SoloRun, onEnd: () => void): void {
    run.stop();
    run = next;
    run.onFinish = onEnd;
    results = false;
    stage.reset();
    panel.close();
    el.classList.remove("bilan-ouvert");
    modeName.textContent = run.options.replay ? "Ton solo" : "Improviser";
    run.start();
    run.hands(performance.now(), app.hands);
  }
  const restart = (): void => begin(create(), onFinish);
  const hearAgain = (): void => begin(create(finished!.solo), () => showResults(false));
  const leave = (): void => { app.audio.effect("retour"); app.show(app.menu.screen); };

  function togglePause(): void {
    if (filming) return endFilm();
    if (run.phase === "joue") {
      run.pause();
      panel.open("Pause", h("div", { class: "modes" }, button("Reprendre", togglePause, true),
        ...(run.options.replay ? [button("Revenir au bilan", () => showResults(false))] : [button("Terminer", () => run.finish()), button("Recommencer", restart), button("Quitter", leave)])));
    } else if (run.phase === "pause") {
      panel.close();
      run.resume();
    }
  }

  function onFinish(): void {
    const { notes } = run.summary;
    const before = hatRank(SOLO_HAT);
    if (notes >= SOLO_NOTES) saveRank(soloKey(song.id), app.instrument, TO_WIN);
    const reward = rewardFor(SOLO_HAT, before, hatRank(SOLO_HAT));
    // Gagné : le canard le met aussitôt, sous les yeux du joueur.
    if (reward) app.update({ hat: SOLO_HAT });
    finished = { solo: run, reward };
    app.audio.effect(notes > 0 ? "foule" : "politesse");
    showResults(true);
  }
  /** Le solo fini. On y revient après l'avoir réécouté : `fresh` est alors faux. */
  function showResults(fresh: boolean): void {
    run.stop();
    run = finished!.solo;
    results = true;
    stage.reset();
    el.classList.add("bilan-ouvert");
    const { notes, inside } = run.summary;
    if (notes === 0) return panel.open("Ton solo", h("p", {}, song.recording ? "Ta musique" : "L'orchestre", " a joué, mais pas une note de toi. Une seule suffit pour commencer : prends-en une grise, et tiens-la."),
      h("div", { class: "modes" }, button("Recommencer", restart, true), button("Quitter", leave)));
    const { rank, text } = progressOf(SOLO_HAT)!;
    const { reward } = finished!;
    panel.open("Ton solo",
      h("p", { class: "total" }, h("strong", {}, String(notes)), `${notes > 1 ? "notes" : "note"}, dont ${inside} avec l'accord`),
      reward ? hatGain(SOLO_HAT, reward, "Un solo sur cinq morceaux", fresh) : !shines(rank) && hatGoal(SOLO_HAT, ownsHat(SOLO_HAT, rank), text),
      h("p", { class: "conseil" }, advice(notes, inside)),
      h("div", { class: "modes" }, button("Réécouter", hearAgain, true), button("Recommencer", restart), button("Quitter", leave)),
      h("div", { class: "autres" }, keepButton(), keepSound, film), saved);
    write(saved, "");
    offerVideo(film);
  }
  /** Le solo en images. Rien d'autre ne bouge pendant ce temps : l'ordinateur est tout à lui. */
  const film = videoButton(() => {
    filming = keepVideo(panel, soloFilm(app, finished!.solo), `${plainName(song.title)}-mon-solo.mp4`, { song, done: endFilm, cancel: endFilm });
  });
  function endFilm(): void {
    filming?.();
    filming = undefined;
    showResults(false);
  }

  const saved = h("p", { class: "garde", aria: { live: "polite" } });
  /** Garde le solo dans « Mes partitions ». Le même bouton propose alors de le jouer comme un morceau. */
  function keepButton(): HTMLElement {
    const mine = finished!;
    const b = h("button", { type: "button", class: "lien", onclick: () => {
      if (mine.kept) return void launcher.start(mine.kept, "jouer");
      const solo = keptSolo(song, mine.solo.notes, mySongs().map((s) => s.title));
      if (!addSong(solo)) return write(saved, "Il n'y a plus de place dans ce navigateur. Retire un morceau dans « Mes partitions », puis réessaie.");
      mine.kept = solo;
      app.audio.effect("valider");
      b.textContent = PLAY_IT;
      write(saved, `« ${solo.title} » est maintenant dans « Mes partitions ».`);
    } }, mine.kept ? PLAY_IT : "Garder le solo");
    return b;
  }
  const PLAY_IT = "Jouer ce solo";
  const keepSound = keepSoundButton((onProgress) => app.audio.recordTake(finished!.solo.recording(BEFORE), onProgress), () => `${plainName(song.title)}-mon-solo.wav`);

  const el: HTMLElement = h("main", { class: "ecran jeu improviser" }, stage.canvas,
    h("section", { class: "bord" }, pauseButton, h("div", { class: "titre-jeu" }, h("h1", {}, song.title), h("p", {}, modeName, ", ", measure))),
    h("div", { class: "avancee", aria: { hidden: "true" } }, progress), count,
    h("section", { class: "repliques" }, h("p", { class: "parole", aria: { live: "off" } }, word, hint), stage.keys), panel.el);
  wear(el, themeOf(song));

  const sounding = freePlay(app, {
    on: () => run.phase === "joue" && !run.options.replay,
    gesture: (at, breath, pitch) => run.gesture(at, breath, pitch),
    sound: (at, heard) => run.sound(at, heard),
  });
  app.onHands((at, hands) => run.hands(at, hands));
  const onHidden = (): void => { if (document.hidden && run.phase === "joue") togglePause(); };
  document.addEventListener("visibilitychange", onHidden);
  // Dans une autre fenêtre, le clavier n'arrive plus jusqu'ici. Le micro, si ; et se réécouter reste possible.
  const onBlur = (): void => { if (run.phase === "joue" && !run.options.replay && !app.real) togglePause(); };
  addEventListener("blur", onBlur);
  app.onKey((e, down) => {
    if (e.code !== "Escape") return false;
    if (down && !e.repeat) togglePause();
    return true;
  });
  restart();
  // Pour les essais automatiques, en développement seulement.
  if (import.meta.env.DEV) Object.assign(window, { saxhero: { app, run: () => run } });

  const bars = song.chords.split("|").length;
  /** La partie du morceau qu'on entend : le thème, le pont… */
  const section = (): string => song.sections.findLast((s) => s.from <= run.measure)?.name ?? "";
  const stop = everyFrame((frameMs) => {
    if (filming) return;
    sounding();
    run.frame(frameMs);
    const { countdown, chords, up, shown, page } = run;
    write(count, countdown > 0 ? String(countdown) : "");
    write(measure, `mesure ${run.measure} sur ${bars}`);
    const learned = !!run.options.replay || page.notes.length >= LEARNED;
    write(word, learned ? section() : "À toi !");
    write(hint, learned ? "" : "Invente la mélodie : les notes grises vont avec l'accord, les autres sont permises.");
    progress.style.transform = `scaleX(${Math.min(1, Math.max(0, run.time / run.duration))})`;
    const writing = !results && !run.options.replay;
    stage.draw(shown, { playAt: SOLO_AT, chords: { list: chords, up }, writing, listening: results, finale: results && page.notes.length > 0 ? "fete" : undefined });
  });

  return {
    el,
    destroy() {
      filming?.();
      launcher.cancel();
      stop();
      run.stop();
      document.removeEventListener("visibilitychange", onHidden);
      removeEventListener("blur", onBlur);
      stage.destroy();
    },
  };
}
