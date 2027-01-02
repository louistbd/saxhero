import type { Follower } from "../core/follower";
import type { JudgeEvent } from "../core/judge";
import { compileScore, type SongSource } from "../core/notation";
import type { Summary } from "../core/score";
import type { Passage } from "../core/stumbles";
import { inKey } from "../core/transpose";
import { plainName } from "../core/tune";
import type { Screen } from "./app";
import type { App } from "./app";
import { everyFrame, h } from "./dom";
import { createLauncher } from "./launch";
import { choice as button, keepSoundButton, overlay, percent, slider, toggle, verdictOf } from "./parts";
import { barsText, finishRun } from "./results";
import { Run, type Mode } from "./run";
import { HAT_LANDING } from "../render/scene";
import { SONGS } from "../songs";
import { createStage, HAT_DELAY } from "./stage";
import { write } from "./still";
import { keepNotes } from "./store";
import { latencyScreen } from "./latency";
import { themeOf, wear } from "./themes";
import { gameFilm, keepVideo, offerVideo, videoButton } from "./video";

/** Apprendre a son propre écran : learn.ts. */
type GameMode = Exclude<Mode, "apprendre">;
const MODE_NAME: Record<GameMode, string> = { entrainer: "S'entraîner", jouer: "Jouer" };

/** Ce qu'on vient travailler, et ce qu'on y cherche, à dire au joueur en arrivant. */
export type Work = Passage & { readonly about?: string };
/** « Tous les tons » : le morceau dans son ton, de combien de demi-tons on est monté, et combien de tons sont déjà réussis. */
interface Keys {
  readonly home: SongSource;
  readonly up: number;
  readonly done: number;
}
const ALL_KEYS = 12;

interface Practice {
  speed: number;
  from: number;
  to: number;
  metronome: boolean;
  /** La vitesse monte après chaque tour sans faute. */
  climb: boolean;
}
/** Vitesse où commence l'entraînement, et la plus lente. */
const SLOW = 0.7;
const SLOWEST = 0.4;
/** Ce qu'elle gagne après un tour sans faute, et le pas du curseur. */
const CLIMB = 0.1;
const STEP = 0.05;
/** Silence au début du fichier son, en secondes. */
const BEFORE = 0.3;

/** `work` : ce qu'il faut travailler, si on vient du bilan ou de la Tablature. `same` : l'atelier qu'on avait, quand le passage change de ton. */
export function gameScreen(app: App, song: SongSource, mode: GameMode, work?: Work, same?: Practice, inKeys?: Keys): Screen {
  let keys = inKeys;
  const score = compileScore(song);
  const last = score.measures.length;
  const hasNotes = ({ from, to }: Passage): boolean => score.notes.some((n) => n.measure + 1 >= from && n.measure + 1 <= to);
  // Une introduction jouée par l'orchestre seul n'a rien à travailler.
  const passagesToPractice = song.sections.filter(hasNotes);
  const { from: firstBar, to: lastBar } = work ?? passagesToPractice[0]!;
  const practice: Practice = { speed: SLOW, metronome: true, climb: true, ...same, from: firstBar, to: lastBar };
  /** L'orchestre peut attendre le joueur. Pas au micro : sans casque, il y entendrait la note attendue. Et un disque n'attend personne. */
  const canWait = mode === "entrainer" && !app.live && !song.recording;
  const stage = createStage(app, song);
  const launcher = createLauncher(app);
  let demo = false;
  let run = create();
  /** Le bilan de la dernière partie : elle peut se réécouter, puis on y revient. */
  let results: ({ readonly run: Run; show(fresh: boolean): void } & Parameters<typeof gameFilm>[2]) | undefined;
  /** On réécoute sa partie. */
  let listening = false;
  /** La façon de jouer de cette partie, et ce que ses notes apprennent du joueur, pas encore retenu. */
  const { way } = app;
  const judged: JudgeEvent[] = [];
  const remember = (): void => keepNotes(way, judged.splice(0), (note) => score.notes[note]!.midi);
  /** Pendant que la vidéo se prépare : de quoi l'abandonner. Rien d'autre ne bouge, l'ordinateur est tout à elle. */
  let filming: (() => void) | undefined;

  const points = h("strong", {}, "0");
  const streak = h("strong", {}, "0");
  const combo = h("p", { class: "combo", hidden: true }, streak, h("span", {}, "à la suite"));
  const multiplier = h("strong", { class: "multiplicateur" }, "×1");
  const pips = Array.from({ length: 10 }, () => h("i", {}));
  const progress = h("i", {});
  const measure = h("span", { class: "mesure" });
  const modeName = h("span", {});
  const verdict = h("p", { class: "verdict", aria: { live: "off" } });
  /** S'entraîner : ce que le dernier tour a donné. */
  const lapText = h("p", { class: "tour", aria: { live: "polite" } });
  const panel = overlay();
  /** Le bilan est à l'écran : le canard fête ça, ou pas. */
  let finale: "fete" | "couac" | undefined;
  /** Instant où le chapeau gagné touche la tête du canard. */
  let hatLands = Infinity;
  const pauseButton = h("button", { type: "button", class: "rond pause", aria: { label: "Pause" }, onclick: () => { pauseButton.blur(); togglePause(); } });

  function create(): Run {
    const training = mode === "entrainer";
    const follow = canWait && app.settings.waits && !demo && hasNotes(practice);
    return new Run(score, app.audio, {
      mode: demo ? "entrainer" : follow ? "apprendre" : mode,
      ...(follow && { follow, trust: true }),
      speed: training ? practice.speed : 1,
      autoBreath: app.autoBreath,
      instrument: app.player,
      fromMeasure: training ? practice.from : 1,
      toMeasure: training ? practice.to : last,
      loop: training && !demo,
      metronome: training && practice.metronome,
      demo,
      latency: app.latency,
      live: demo ? undefined : app.live,
    });
  }

  function restart(listen = false): void {
    demo = listen;
    begin(create(), onFinish);
    run.input(performance.now(), app.hands);
  }

  /** La partie qu'on vient de finir, avec ses fautes. */
  function hearAgain(): void {
    const { options, take } = results!.run;
    begin(new Run(score, app.audio, { ...options, replay: take, latency: 0, live: undefined }), backToResults);
    listening = true;
    el.classList.add("reecoute");
    offerVideo(film);
  }
  function backToResults(): void {
    run.stop();
    listening = false;
    el.classList.remove("reecoute");
    results!.show(false);
  }

  const nameMode = (): void => {
    modeName.textContent = run.options.replay ? "Réécoute" : `${MODE_NAME[mode]}${song.lead ? " en duo" : ""}${keys ? `, ton ${keys.done + 1} sur ${ALL_KEYS}` : ""}`;
  };
  function begin(next: Run, onEnd: () => void): void {
    run.stop();
    remember();
    run = next;
    run.onEvent = onEvent;
    run.onFinish = onEnd;
    run.onLap = onLap;
    listening = false;
    stage.reset();
    verdict.textContent = "";
    lapText.textContent = "";
    panel.close();
    listenButton.textContent = demo ? "À moi de jouer" : "Écouter";
    finale = undefined;
    hatLands = Infinity;
    el?.classList.remove("bilan-ouvert", "reecoute");
    nameMode();
    run.start();
  }

  const listenButton = h("button", { type: "button", class: "lien", onclick: () => { listenButton.blur(); restart(!demo); } }, "Écouter");

  function say(text: string, kind: string): void {
    verdict.textContent = text;
    verdict.className = `verdict ${kind}`;
    verdict.getAnimations().forEach((a) => a.cancel());
    if (app.calm) verdict.animate([{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], { duration: 900, fill: "forwards" });
    else {
      verdict.animate([{ transform: "scale(.5)", opacity: 0 }, { transform: "scale(1.18)", opacity: 1, offset: 0.1 }, { transform: "none", offset: 0.2 }, { transform: "none", opacity: 1, offset: 0.7 }, { transform: "translateY(-14px)", opacity: 0 }], { duration: 760, easing: "ease-out", fill: "forwards" });
    }
  }

  function onEvent(e: JudgeEvent): void {
    // Quand l'orchestre attend, chaque note finit par être juste ; la démonstration et la réécoute ne sont pas du joueur.
    if (!run.follower && !demo && !listening) judged.push(e);
    // Quand l'orchestre attend, une note n'est ni en avance ni en retard.
    const said = run.follower ? undefined : verdictOf(e, !!app.real);
    if (said) say(said.text, said.kind);
  }

  function togglePause(): void {
    filming?.();
    filming = undefined;
    if (run.phase === "joue") {
      run.pause();
      showPause();
    } else if (run.phase === "pause") {
      panel.close();
      run.resume();
    }
  }

  const leave = (): void => { app.audio.effect("retour"); app.show(app.menu.screen); };

  function showPause(): void {
    panel.open("Pause", h("div", { class: "modes" }, button("Reprendre", togglePause, true), ...(listening ? [button("Revenir au bilan", backToResults)] : pauseChoices())));
  }
  const pauseChoices = (): (Node | false)[] => [button("Recommencer", () => restart(demo)), mode === "jouer" && button(demo ? "À moi de jouer" : "Écouter", () => restart(!demo)), button("Quitter", leave)];

  /** Le même atelier, le morceau tant de demi-tons plus haut que le sien. Rien : il revient dans son ton, et y reste. */
  function changeKey(to: Keys | undefined, about = ""): void {
    const home = keys?.home ?? song;
    const { from, to: until } = practice;
    app.show((a) => gameScreen(a, to ? inKey(home, to.up, practice) : home, "entrainer", { from, to: until, about }, practice, to));
  }
  /** Un tour réussi dans ce ton : le passage monte d'un demi-ton, et au bout de douze il est su partout. */
  function keyDone({ home, up, done }: Keys): void {
    if (done + 1 >= ALL_KEYS) return mastered();
    app.audio.effect("serie");
    changeKey({ home, up: up + 1, done: done + 1 }, `Réussi ! Un demi-ton plus haut : ton ${done + 2} sur ${ALL_KEYS}.`);
  }

  /** L'orchestre a suivi le joueur jusqu'au bout du passage. S'il ne l'a jamais attendu, c'est réussi. */
  function arrived({ waits }: Follower): void {
    if (waits === 0) return keys ? keyDone(keys) : mastered();
    restart();
    lapText.textContent = `L'orchestre t'a attendu ${waits > 1 ? `${waits} fois` : "une fois"}.`;
  }

  /** Un tour sans faute fait monter la vitesse ; à la vraie vitesse, le passage est réussi. */
  function onLap({ counts }: Summary): void {
    remember();
    const lost = counts.raté;
    if (lost + counts.couac > 0) {
      lapText.textContent = lost > 1 ? `${lost} notes ratées. On recommence !` : lost === 1 ? "Une seule note ratée. On recommence !" : "Un souffle de trop. On recommence !";
      return;
    }
    if (keys) return keyDone(keys);
    if (!practice.climb) { lapText.textContent = "Sans faute !"; return; }
    if (practice.speed >= 1) return mastered();
    app.audio.effect("serie");
    setSpeed(Math.min(1, practice.speed + CLIMB));
    restart();
    lapText.textContent = `Sans faute ! Vitesse : ${percent(practice.speed)}`;
  }

  function mastered(): void {
    run.stop();
    lapText.textContent = "";
    app.audio.effect("record");
    const whole = practice.from <= passagesToPractice[0]!.from && practice.to === last;
    const next = passagesToPractice.find((s) => s.from > practice.to);
    const { follower } = run;
    const how = !follower ? "à la vraie vitesse, sans une faute" : `d'une traite${follower.speed ? `, à ${percent(follower.speed)} de la vitesse` : ""}`;
    const said = keys ? `dans les douze tons, à ${percent(follower?.speed ?? practice.speed)} de la vitesse` : how;
    // Le passage suivant, ou le même encore une fois, repart du ton du morceau.
    const again = (): void => (keys ? changeKey({ ...keys, up: 0, done: 0 }) : restart());
    // La suite, quand l'orchestre attendait : le même passage en rythme, à la vitesse que le joueur vient de tenir.
    const alone = (): void => { setSpeed(Math.min(1, Math.max(SLOWEST, Math.round((follower!.speed ?? SLOW) / STEP) * STEP))); setWaits(false); };
    panel.open(keys ? "Les douze tons !" : "Passage réussi !", h("p", {}, `${whole ? "Le morceau entier" : barsText(practice)}, ${said}.`),
      h("div", { class: "modes" }, follower && !keys ? button("Sans m'attendre", alone, true) : button("Jouer le morceau", () => app.show((a) => gameScreen(a, keys?.home ?? song, "jouer")), true),
        !!next && button("Passage suivant", () => { setBars(next); setSpeed(SLOW); again(); }), button("Encore", again), button("Quitter", leave)));
  }

  function onFinish(): void {
    remember();
    if (demo) return restart(false);
    if (run.follower) return arrived(run.follower);
    const { pearls, newHat, ovation, record, open } = finishRun(app, run, {
      again: () => restart(), listen: hearAgain, leave, play: (id) => void launcher.start(SONGS.find((s) => s.id === id)!, "jouer"),
      practise: (hard) => app.show((a) => gameScreen(a, song, "entrainer", hard)), setLatency: () => app.show(latencyScreen),
    });
    if (newHat) hatLands = performance.now() + (HAT_DELAY + HAT_LANDING) * 1000;
    const effect = pearls >= 4 || ovation ? "ovation" : pearls >= 2 ? "foule" : "politesse";
    app.audio.effect(effect);
    if (record) app.audio.effect("record");
    results = {
      run, pearls, effect,
      show(fresh) {
        finale = pearls >= 2 ? "fete" : "couac";
        el.classList.add("bilan-ouvert");
        open(panel, fresh);
      },
    };
    results.show(true);
  }

  /** La partie avec l'orchestre, dans un fichier. */
  const fileName = `${plainName(song.title)}${song.lead ? "-en-duo" : ""}`;
  const keepButton = keepSoundButton((onProgress) => app.audio.recordTake(results!.run.recording(BEFORE), onProgress), () => `${fileName}.wav`);
  /** La même, en images : la réécoute s'arrête le temps de la faire. */
  const film = videoButton(() => {
    if (run.phase === "joue") run.pause();
    filming = keepVideo(panel, gameFilm(app, results!.run, results!), `${fileName}.mp4`, { song, done: () => { filming = undefined; backToResults(); }, cancel: togglePause });
  });

  /** Changent la vitesse, le passage et l'attente, et ce que l'atelier en montre. */
  let setWaits = (waits: boolean): void => { app.update({ waits }); };
  let setSpeed = (speed: number): void => { practice.speed = speed; };
  let setBars = ({ from, to }: Passage): void => { practice.from = from; practice.to = to; };

  function practiceBar(): HTMLElement {
    /** Un autre passage : les douze tons sont à refaire, et il tient peut-être mieux à l'autre octave. */
    const moved = (): void => (keys && keys.up > 0 ? changeKey({ ...keys, done: 0 }) : restart());
    const measures = (onPick: (v: number) => void): HTMLSelectElement => {
      const select = h("select", { onchange: () => { onPick(Number(select.value)); select.blur(); moved(); } },
        ...Array.from({ length: last }, (_, i) => h("option", { value: String(i + 1) }, i + 1)));
      return select;
    };
    const from = measures((v) => setBars({ from: v, to: Math.max(v, practice.to) }));
    const to = measures((v) => setBars({ from: Math.min(v, practice.from), to: v }));
    const all = { name: "Tout", from: passagesToPractice[0]!.from, to: last };
    const passages = [...passagesToPractice, ...(passagesToPractice.length > 1 ? [all] : [])].map((s) => ({ s, el: h("button", { type: "button", class: "lien", onclick: (e) => {
      (e.currentTarget as HTMLElement).blur();
      setBars(s);
      moved();
    } }, s.name) }));
    setBars = (bars) => {
      practice.from = bars.from;
      practice.to = bars.to;
      from.value = String(bars.from);
      to.value = String(bars.to);
      for (const { s, el: b } of passages) b.setAttribute("aria-current", String(s.from === bars.from && s.to === bars.to));
    };
    setBars(practice);
    const speed = slider("Vitesse", practice.speed * 100, { min: SLOWEST * 100, max: 100, step: STEP * 100 }, (v) => `${v} %`, (v) => { practice.speed = v / 100; });
    const cursor = speed.querySelector("input")!;
    cursor.addEventListener("change", () => restart());
    setSpeed = (v) => {
      cursor.value = String(Math.round(v * 100));
      cursor.dispatchEvent(new Event("input"));
    };
    const climb = toggle("Accélère", practice.climb, (on) => { practice.climb = on; });
    climb.title = `Après chaque tour sans faute, la vitesse monte de ${percent(CLIMB)}.`;
    const allKeys = toggle("Tous les tons", !!keys, (on) => {
      const away = (keys?.up ?? 0) % ALL_KEYS !== 0;
      if (!on && away) return changeKey(undefined);
      keys = on ? { home: song, up: 0, done: 0 } : undefined;
      showSpeed();
      nameMode();
    });
    allKeys.title = "Après chaque tour sans faute, le passage monte d'un demi-ton. Douze tours, et tu le sais partout.";
    // Un disque ne change pas de ton.
    allKeys.hidden = !!song.recording;
    const metronome = toggle("Métronome", practice.metronome, (on) => { practice.metronome = on; restart(); });
    const wait = toggle("L'orchestre t'attend", app.settings.waits, (on) => { app.update({ waits: on }); showSpeed(); restart(); });
    wait.title = "Tu joues une note, il avance jusqu'à la suivante. Il prend ton allure.";
    wait.hidden = !canWait;
    const waiting = wait.querySelector("input")!;
    setWaits = (on) => { if (on !== waiting.checked) waiting.click(); };
    // Quand l'orchestre prend l'allure du joueur, il n'y a plus de vitesse à régler.
    const showSpeed = (): void => {
      for (const part of [speed, climb, metronome]) part.hidden = canWait && app.settings.waits;
      // La vitesse reste la même d'un ton à l'autre.
      if (keys) climb.hidden = true;
    };
    showSpeed();
    return h("div", { class: "atelier" }, wait, speed,
      h("span", { class: "boucle" }, "Mesures ", h("label", {}, h("span", { class: "cache" }, "de"), from), " à ", h("label", {}, h("span", { class: "cache" }, "à"), to)), listenButton,
      h("div", { class: "passages" }, ...passages.map((p) => p.el)), climb, allKeys, metronome);
  }

  const el: HTMLElement = h("main", { class: `ecran jeu ${mode}` }, stage.canvas,
    h("section", { class: "bord" }, pauseButton,
      h("div", { class: "titre-jeu" }, h("h1", {}, song.title), h("p", {}, modeName, ", ", measure)),
      ...(mode === "jouer" ? [h("div", { class: "compteurs" }, h("p", { class: "points" }, points),
        h("p", { class: "serie" }, multiplier, h("span", { class: "crans", aria: { hidden: "true" } }, ...pips))),
      h("div", { class: "ecoute" }, keepButton, film, h("button", { type: "button", class: "lien", onclick: () => backToResults() }, "Revenir au bilan"))]
        : [practiceBar(), lapText])),
    h("div", { class: "avancee", aria: { hidden: "true" } }, progress),
    verdict, mode === "jouer" && combo, stage.keys,
    panel.el);
  let shownLevel = 1;
  let shownStreak = 0;
  wear(el, themeOf(song));

  const onHidden = (): void => { if (document.hidden && run.phase === "joue") togglePause(); };
  document.addEventListener("visibilitychange", onHidden);
  // Dans une autre fenêtre, le clavier n'arrive plus jusqu'ici. Le micro, si ; et écouter le modèle reste possible.
  const onBlur = (): void => { if (run.phase === "joue" && !demo && !listening && !app.real && !(document.activeElement instanceof HTMLSelectElement)) togglePause(); };
  addEventListener("blur", onBlur);
  app.onHands((at, hands) => run.input(at, hands));
  app.awaits = () => run.awaited;
  app.onKey((e, down) => {
    if (e.code !== "Escape") return false;
    if (down && !e.repeat) togglePause();
    return true;
  });
  restart();
  lapText.textContent = work?.about ?? "";
  // Pour les essais automatiques, en développement seulement.
  if (import.meta.env.DEV) Object.assign(window, { saxhero: { app, run: () => run } });

  const stop = everyFrame((frameMs) => {
    if (filming) return;
    run.frame(frameMs);
    if (performance.now() >= hatLands) { hatLands = Infinity; app.audio.effect("serie"); }
    const count = run.countdown;
    if (count > 0) { verdict.getAnimations().forEach((a) => a.cancel()); verdict.className = "verdict decompte"; verdict.textContent = String(count); }
    else if (verdict.classList.contains("decompte")) verdict.textContent = "";
    const at = score.measures.findLastIndex((m) => run.timeline.seconds(m.tick) <= Math.max(0, run.time) + 1e-6) + 1;
    write(measure, `mesure ${Math.max(1, at)} sur ${last}`);
    write(points, run.score.points.toLocaleString("fr-FR"));
    // La salle s'enflamme avec la série. Une note ratée la refroidit.
    const level = mode === "jouer" && !demo ? run.score.multiplier : 1;
    if (level !== shownLevel) {
      if (level > shownLevel) {
        if (!listening) app.audio.effect("serie");
        if (!app.calm) multiplier.animate([{ transform: "scale(2) rotate(-12deg)" }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.2,.9,.3,1)" });
      }
      shownLevel = level;
      multiplier.textContent = `×${level}`;
      multiplier.dataset["niveau"] = String(level);
    }
    if (run.score.streak !== shownStreak) {
      shownStreak = run.score.streak;
      streak.textContent = String(shownStreak);
      combo.hidden = shownStreak < 5;
      pips.forEach((p, i) => p.classList.toggle("plein", level === 4 || i < shownStreak % 10));
      if (!combo.hidden && !app.calm) streak.animate([{ transform: "translateY(-24%) scale(1.1)" }, { transform: "none" }], { duration: 160, easing: "ease-out" });
    }
    const { from, to } = run.passage ?? { from: 0, to: run.timeline.duration };
    progress.style.transform = `scaleX(${Math.min(1, Math.max(0, (run.time - from) / (to - from)))})`;
    stage.draw(run, { multiplier: finale === "fete" ? 4 : level, finale });
  });

  return {
    el,
    destroy() {
      filming?.();
      launcher.cancel();
      stop();
      run.stop();
      remember();
      document.removeEventListener("visibilitychange", onHidden);
      removeEventListener("blur", onBlur);
      stage.destroy();
    },
  };
}
