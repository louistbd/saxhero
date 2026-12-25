import { goalOf, HATS, rewardFor } from "../core/hats";
import type { JudgeEvent } from "../core/judge";
import { compileScore, type SongSource } from "../core/notation";
import type { Summary } from "../core/score";
import { barResults, hardestPassage, type Passage } from "../core/stumbles";
import type { Screen } from "./app";
import type { App } from "./app";
import { everyFrame, h } from "./dom";
import { homeScreen } from "./home";
import { choice as button, hatIcon, medal, overlay, relief, slider, toggle } from "./parts";
import { Run, type Mode } from "./run";
import { HAT_LANDING } from "../render/scene";
import { createStage, HAT_DELAY } from "./stage";
import { rankOf, saveBest, saveRank, wayOf } from "./store";
import { latencyScreen } from "./latency";
import { themeOf, wear } from "./themes";

/** Apprendre a son propre écran : learn.ts. */
type GameMode = Exclude<Mode, "apprendre">;
const MODE_NAME: Record<GameMode, string> = { entrainer: "S'entraîner", jouer: "Jouer" };

interface Practice {
  speed: number;
  from: number;
  to: number;
  metronome: boolean;
  /** La vitesse monte après chaque tour sans faute. */
  climb: boolean;
}
/** Vitesse où commence l'entraînement. */
const SLOW = 0.7;
/** Ce qu'elle gagne après un tour sans faute. */
const CLIMB = 0.1;
const percent = (v: number): string => `${Math.round(v * 100)} %`;
const barsText = ({ from, to }: Passage): string => (from === to ? `Mesure ${from}` : `Mesures ${from} à ${to}`);

/** `passage` : ce qu'il faut travailler, si on vient du bilan. */
export function gameScreen(app: App, song: SongSource, mode: GameMode, passage?: Passage): Screen {
  const score = compileScore(song);
  const last = score.measures.length;
  // Une introduction jouée par l'orchestre seul n'a rien à travailler.
  const passagesToPractice = song.sections.filter((s) => score.notes.some((n) => n.measure + 1 >= s.from && n.measure + 1 <= s.to));
  const { from: firstBar, to: lastBar } = passage ?? passagesToPractice[0]!;
  const practice: Practice = { speed: SLOW, from: firstBar, to: lastBar, metronome: true, climb: true };
  const stage = createStage(app, song);
  let demo = false;
  let run = create();

  const points = h("strong", {}, "0");
  const streak = h("strong", {}, "0");
  const combo = h("p", { class: "combo", hidden: true }, streak, h("span", {}, "à la suite"));
  const multiplier = h("strong", { class: "multiplicateur" }, "×1");
  const pips = Array.from({ length: 10 }, () => h("i", {}));
  const progress = h("i", {});
  const measure = h("span", { class: "mesure" });
  const verdict = h("p", { class: "verdict", aria: { live: "off" } });
  /** S'entraîner : ce que le dernier tour a donné. */
  const lapText = h("p", { class: "tour", aria: { live: "polite" } });
  const panel = overlay();
  /** Le bilan est à l'écran : le canard fête ça, ou pas. */
  let finale: "fete" | "couac" | undefined;
  /** Instant où le chapeau gagné touche la tête du canard. */
  let hatLands = Infinity;
  const pauseButton = h("button", { type: "button", class: "rond", aria: { label: "Pause" }, onclick: () => { pauseButton.blur(); togglePause(); } }, h("span", {}, "Ⅱ"));

  function create(): Run {
    const training = mode === "entrainer";
    return new Run(score, app.audio, {
      mode: demo ? "entrainer" : mode,
      speed: training ? practice.speed : 1,
      autoBreath: app.autoBreath,
      instrument: app.player,
      fromMeasure: training ? practice.from : 1,
      toMeasure: training ? practice.to : last,
      loop: training && !demo,
      metronome: training && practice.metronome,
      demo,
      latency: app.settings.latency,
    });
  }

  function restart(listen = false): void {
    run.stop();
    demo = listen;
    run = create();
    run.onEvent = onEvent;
    run.onFinish = onFinish;
    run.onLap = onLap;
    stage.reset();
    verdict.textContent = "";
    lapText.textContent = "";
    panel.close();
    listenButton.textContent = demo ? "À moi de jouer" : "Écouter";
    finale = undefined;
    hatLands = Infinity;
    el?.classList.remove("bilan-ouvert");
    run.start();
    run.input(performance.now(), app.hands);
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
    if (e.type === "hit") {
      const side = e.grade === "parfait" ? "" : e.delta < 0 ? " Trop tôt" : " Trop tard";
      say({ parfait: "Parfait !", bien: "Bien !", juste: "Juste" }[e.grade] + side, e.grade);
    } else if (e.type === "miss")
      say({ fausse: "Mauvais doigté", liée: "Souffle à nouveau", silence: "Raté" }[e.reason], "rate");
    else if (e.type === "couac") say("", "rate");
  }

  function togglePause(): void {
    if (run.phase === "joue") {
      run.pause();
      showPause();
    } else if (run.phase === "pause") {
      panel.close();
      run.resume();
    }
  }

  const leave = (): void => { app.audio.effect("retour"); app.show(homeScreen); };

  function showPause(): void {
    panel.open("Pause", h("div", { class: "modes" }, button("Reprendre", togglePause, true), button("Recommencer", () => restart(demo)), mode === "jouer" && button(demo ? "À moi de jouer" : "Écouter", () => restart(!demo)), button("Quitter", leave)));
  }

  /** Un tour sans faute fait monter la vitesse ; à la vraie vitesse, le passage est réussi. */
  function onLap({ counts }: Summary): void {
    const lost = counts.raté;
    if (lost + counts.couac > 0) {
      lapText.textContent = lost > 1 ? `${lost} notes ratées. On recommence !` : lost === 1 ? "Une seule note ratée. On recommence !" : "Un souffle de trop. On recommence !";
      return;
    }
    if (!practice.climb) { lapText.textContent = "Sans faute !"; return; }
    if (practice.speed >= 1) return mastered();
    app.audio.effect("serie");
    setSpeed(Math.min(1, practice.speed + CLIMB));
    restart();
    lapText.textContent = `Sans faute ! Vitesse : ${percent(practice.speed)}`;
  }

  function mastered(): void {
    run.stop();
    app.audio.effect("record");
    const whole = practice.from <= passagesToPractice[0]!.from && practice.to === last;
    const next = passagesToPractice.find((s) => s.from > practice.to);
    panel.open("Passage réussi !", h("p", {}, `${whole ? "Le morceau entier" : barsText(practice)}, à la vraie vitesse, sans une faute.`),
      h("div", { class: "modes" }, button("Jouer le morceau", () => app.show((a) => gameScreen(a, song, "jouer")), true),
        !!next && button("Passage suivant", () => { setBars(next); setSpeed(SLOW); restart(); }), button("Encore", () => restart()), button("Quitter", leave)));
  }

  function onFinish(): void {
    if (demo) return restart(false);
    const s = run.score.summary();
    const before = rankOf(song.id);
    const reward = rewardFor(song.id, before, s.pearls);
    const record = saveBest(song.id, wayOf(app.settings), s);
    saveRank(song.id, app.instrument, s.pearls);
    // Gagné : le canard le met aussitôt, sous les yeux du joueur.
    if (reward) { app.update({ hat: song.id }); hatLands = performance.now() + (HAT_DELAY + HAT_LANDING) * 1000; }
    const goal = goalOf(song.id, rankOf(song.id));
    const hatName = HATS.find((x) => x.id === song.id)?.name ?? "";
    const missed = new Set([...run.results].filter(([, r]) => r.outcome === "raté").map(([i]) => i));
    const bars = barResults(score, missed);
    const hard = hardestPassage(bars, song.sections);
    const where = hard ? `${barsText(hard)} : ${hard.missed} notes ratées` : missed.size === 0 ? "Aucune note ratée" : missed.size === 1 ? `Une seule note ratée, mesure ${score.notes[[...missed][0]!]!.measure + 1}` : "Quelques notes ratées, çà et là";
    const ms = Math.round(s.averageDelta * 1000);
    const early = Math.abs(ms) < 12 ? "Tu es bien au centre du temps." : `En moyenne, tu joues ${Math.abs(ms)} ms ${ms < 0 ? "en avance" : "en retard"}.`;
    const c = s.counts;
    const row = (name: string, value: string, className = ""): Node => h("div", { class: className }, h("dt", {}, name), h("dd", {}, value));
    finale = s.pearls >= 2 ? "fete" : "couac";
    el.classList.add("bilan-ouvert");
    app.audio.effect(s.pearls >= 4 ? "ovation" : s.pearls >= 2 ? "foule" : "politesse");
    if (record && s.points > 0) app.audio.effect("record");
    const total = h("strong", {}, "0");
    panel.open(["Aïe, les oreilles !", "Ça vient !", "Pas mal !", "Bien joué !", "Superbe !", "Magnifique !"][s.pearls]!,
      h("div", { class: "resultat" }, medal(s.pearls), h("p", { class: "total" }, total, h("span", {}, record ? "Nouveau record !" : "points")), relief(bars, hard, where)),
      reward ? h("p", { class: "gain" }, hatIcon(song.id, true), h("span", {}, h("b", {}, reward === "chapeau" ? "Nouveau chapeau !" : "Il brille !"),
        reward === "chapeau" ? `Tu gagnes ${hatName}. Il est aussi au vestiaire.` : `Rang S : ${hatName} scintille.`))
        : !!goal && h("p", { class: "gain a-venir" }, hatIcon(song.id, goal.rank === "S"), h("span", {}, `Rang ${goal.rank} pour ${goal.text}.`)),
      h("dl", { class: "comptes" }, row("Parfait", String(c.parfait), "parfait"), row("Bien", String(c.bien), "bien"), row("Juste", String(c.juste), "juste"), row("Raté", String(c.raté), "rate"), row("Couacs", String(c.couac), "couac")),
      h("dl", { class: "bilan" }, row("Justesse", percent(s.justesse)), row("Rythme", percent(s.rythme)), row("Tenue des notes", percent(s.tenue)), row("Meilleure série", String(s.bestStreak))),
      h("p", { class: "conseil" }, early, Math.abs(ms) >= 35 && s.justesse > 0.5 && h("button", { type: "button", class: "lien", onclick: () => app.show(latencyScreen) }, "Régler la latence")),
      h("div", { class: "modes" }, button("Rejouer", () => restart(), true), button(hard ? "Travailler ce passage" : "S'entraîner", () => app.show((a) => gameScreen(a, song, "entrainer", hard))), button("Autre morceau", leave)));
    // Le total monte sous les yeux du joueur.
    const began = performance.now();
    const climb = (now: number): void => {
      const t = app.calm ? 1 : Math.min(1, (now - began) / 1100);
      total.textContent = Math.round(s.points * (1 - (1 - t) ** 3)).toLocaleString("fr-FR");
      if (t < 1 && finale) requestAnimationFrame(climb);
    };
    climb(began);
  }

  /** Changent la vitesse et le passage, et ce que l'atelier en montre. */
  let setSpeed = (speed: number): void => { practice.speed = speed; };
  let setBars = ({ from, to }: Passage): void => { practice.from = from; practice.to = to; };

  function practiceBar(): HTMLElement {
    const measures = (onPick: (v: number) => void): HTMLSelectElement => {
      const select = h("select", { onchange: () => { onPick(Number(select.value)); select.blur(); restart(); } },
        ...Array.from({ length: last }, (_, i) => h("option", { value: String(i + 1) }, i + 1)));
      return select;
    };
    const from = measures((v) => setBars({ from: v, to: Math.max(v, practice.to) }));
    const to = measures((v) => setBars({ from: Math.min(v, practice.from), to: v }));
    const passages = passagesToPractice.map((s) => ({ s, el: h("button", { type: "button", class: "lien", onclick: (e) => {
      (e.currentTarget as HTMLElement).blur();
      setBars(s);
      restart();
    } }, s.name) }));
    setBars = (bars) => {
      practice.from = bars.from;
      practice.to = bars.to;
      from.value = String(bars.from);
      to.value = String(bars.to);
      for (const { s, el: b } of passages) b.setAttribute("aria-current", String(s.from === bars.from && s.to === bars.to));
    };
    setBars(practice);
    const speed = slider("Vitesse", practice.speed * 100, { min: 40, max: 100, step: 5 }, (v) => `${v} %`, (v) => { practice.speed = v / 100; });
    const cursor = speed.querySelector("input")!;
    cursor.addEventListener("change", () => restart());
    setSpeed = (v) => {
      cursor.value = String(Math.round(v * 100));
      cursor.dispatchEvent(new Event("input"));
    };
    const climb = toggle("Accélère", practice.climb, (on) => { practice.climb = on; });
    climb.title = `Après chaque tour sans faute, la vitesse monte de ${percent(CLIMB)}.`;
    return h("div", { class: "atelier" }, speed,
      h("span", { class: "boucle" }, "Mesures ", h("label", {}, h("span", { class: "cache" }, "de"), from), " à ", h("label", {}, h("span", { class: "cache" }, "à"), to)), listenButton,
      h("div", { class: "passages" }, ...passages.map((p) => p.el)), climb, toggle("Métronome", practice.metronome, (on) => { practice.metronome = on; restart(); }));
  }

  const el: HTMLElement = h("main", { class: `ecran jeu ${mode}` }, stage.canvas,
    h("section", { class: "bord" }, pauseButton,
      h("div", { class: "titre-jeu" }, h("h1", {}, song.title), h("p", {}, `${MODE_NAME[mode]}, `, measure)),
      mode === "jouer" ? h("div", { class: "compteurs" }, h("p", { class: "points" }, points),
        h("p", { class: "serie" }, multiplier, h("span", { class: "crans", aria: { hidden: "true" } }, ...pips)))
        : practiceBar()),
    h("div", { class: "avancee", aria: { hidden: "true" } }, progress),
    verdict, mode === "jouer" ? combo : lapText, stage.keys,
    panel.el);
  let shownLevel = 1;
  let shownStreak = 0;
  wear(el, themeOf(song));

  const onHidden = (): void => { if (document.hidden && run.phase === "joue") togglePause(); };
  document.addEventListener("visibilitychange", onHidden);
  // Dans une autre fenêtre, le clavier n'arrive plus jusqu'ici. Écouter le modèle reste possible.
  const onBlur = (): void => { if (run.phase === "joue" && !demo && !(document.activeElement instanceof HTMLSelectElement)) togglePause(); };
  addEventListener("blur", onBlur);
  app.onHands((at, hands) => run.input(at, hands));
  app.onKey((e, down) => {
    if (e.code !== "Escape") return false;
    if (down && !e.repeat) togglePause();
    return true;
  });
  restart();
  // Pour les essais automatiques, en développement seulement.
  if (import.meta.env.DEV) Object.assign(window, { saxhero: { app, run: () => run } });

  const stop = everyFrame((frameMs) => {
    run.frame(frameMs);
    if (performance.now() >= hatLands) { hatLands = Infinity; app.audio.effect("serie"); }
    const count = run.countdown;
    if (count > 0) { verdict.getAnimations().forEach((a) => a.cancel()); verdict.className = "verdict decompte"; verdict.textContent = String(count); }
    else if (verdict.classList.contains("decompte")) verdict.textContent = "";
    const at = score.measures.findLastIndex((m) => run.timeline.seconds(m.tick) <= Math.max(0, run.time) + 1e-6) + 1;
    measure.textContent = `mesure ${Math.max(1, at)} sur ${last}`;
    points.textContent = run.score.points.toLocaleString("fr-FR");
    // La salle s'enflamme avec la série. Une note ratée la refroidit.
    const level = mode === "jouer" && !demo ? run.score.multiplier : 1;
    if (level !== shownLevel) {
      if (level > shownLevel) {
        app.audio.effect("serie");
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
      stop();
      run.stop();
      document.removeEventListener("visibilitychange", onHidden);
      removeEventListener("blur", onBlur);
      stage.destroy();
    },
  };
}
