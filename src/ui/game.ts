import type { JudgeEvent } from "../core/judge";
import { compileScore, type SongSource } from "../core/notation";
import type { Screen } from "./app";
import type { App } from "./app";
import { everyFrame, h } from "./dom";
import { homeScreen } from "./home";
import { choice as button, overlay, pearls, slider, toggle } from "./parts";
import { Run, type Mode } from "./run";
import { createStage } from "./stage";
import { saveBest } from "./store";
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
}

export function gameScreen(app: App, song: SongSource, mode: GameMode): Screen {
  const score = compileScore(song);
  const last = score.measures.length;
  // Une introduction jouée par l'orchestre seul n'a rien à travailler.
  const passagesToPractice = song.sections.filter((s) => score.notes.some((n) => n.measure + 1 >= s.from && n.measure + 1 <= s.to));
  const firstPassage = passagesToPractice[0]!;
  const practice: Practice = { speed: 0.7, from: firstPassage.from, to: firstPassage.to, metronome: true };
  const stage = createStage(app, song);
  let demo = false;
  let run = create();

  const points = h("strong", {}, "0");
  const streak = h("span", {}, "0");
  const multiplier = h("strong", {}, "×1");
  const progress = h("i", {});
  const measure = h("span", { class: "mesure" });
  const verdict = h("p", { class: "verdict", aria: { live: "off" } });
  const theme = themeOf(song);
  const panel = overlay(theme);
  const pauseButton = h("button", { type: "button", class: "lien", onclick: () => { pauseButton.blur(); togglePause(); } }, "Pause");

  function create(): Run {
    const training = mode === "entrainer";
    return new Run(score, app.audio, {
      mode: demo ? "entrainer" : mode,
      speed: training ? practice.speed : 1,
      autoBreath: app.settings.autoBreath,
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
    stage.reset();
    verdict.textContent = "";
    panel.close();
    pauseButton.textContent = "Pause";
    listenButton.textContent = demo ? "Reprendre la main" : "Écouter";
    run.start();
    run.input(performance.now(), app.hands);
  }

  const listenButton = h("button", { type: "button", class: "lien", onclick: () => { listenButton.blur(); restart(!demo); } }, "Écouter");

  function say(text: string, kind: string): void {
    verdict.textContent = text;
    verdict.className = `verdict ${kind}`;
    if (!app.calm) {
      verdict.getAnimations().forEach((a) => a.cancel());
      verdict.animate([{ transform: "translateY(10px) scale(.86)", opacity: 0 }, { transform: "none", opacity: 1, offset: 0.12 }, { transform: "none", opacity: 1, offset: 0.65 }, { transform: "translateY(-8px)", opacity: 0 }], { duration: 850, easing: "ease-out", fill: "forwards" });
    }
  }

  function onEvent(e: JudgeEvent): void {
    if (e.type === "hit") {
      const side = e.grade === "parfait" ? "" : e.delta < 0 ? ", en avance" : ", en retard";
      say({ parfait: "Parfait", bien: "Bien", juste: "Juste" }[e.grade] + side, e.grade);
    } else if (e.type === "miss")
      say({ fausse: "Mauvais doigté", liée: "Souffle à nouveau", silence: "Raté" }[e.reason], "rate");
    else if (e.type === "couac") say("Couac !", "rate");
  }

  function togglePause(): void {
    if (run.phase === "joue") {
      run.pause();
      pauseButton.textContent = "Reprendre";
      showPause();
    } else if (run.phase === "pause") {
      panel.close();
      pauseButton.textContent = "Pause";
      run.resume();
    }
  }

  const leave = (): void => app.show(homeScreen);

  function showPause(): void {
    panel.open("Pause", h("div", { class: "modes" }, button("Reprendre", togglePause, true), button("Recommencer", () => restart(demo)), button("Quitter", leave)));
  }

  function onFinish(): void {
    if (demo) return restart(false);
    const s = run.score.summary();
    const record = saveBest(song.id, app.settings.autoBreath, s);
    const percent = (v: number): string => `${Math.round(v * 100)} %`;
    const ms = Math.round(s.averageDelta * 1000);
    const early = Math.abs(ms) < 12 ? "Tu es bien au centre du temps." : `En moyenne, tu joues ${Math.abs(ms)} ms ${ms < 0 ? "en avance" : "en retard"}.`;
    const c = s.counts;
    const row = (name: string, value: string, className = ""): Node => h("div", { class: className }, h("dt", {}, name), h("dd", {}, value));
    panel.open(record ? "Nouveau record" : ["À retravailler", "Ça vient", "Pas mal", "Bien joué", "Très beau", "Magnifique"][s.pearls]!,
      h("p", { class: "total" }, pearls(s.pearls), h("strong", {}, s.points.toLocaleString("fr-FR")), " points"),
      h("dl", { class: "bilan" },
        row("Justesse", percent(s.justesse)), row("Rythme", percent(s.rythme)), row("Tenue des notes", percent(s.tenue)),
        row("Meilleure série", String(s.bestStreak)),
        row("Couacs", String(c.couac)),
        row("Notes", `${c.parfait} parfaites, ${c.bien} bien, ${c.juste} justes, ${c.raté} ratées`, "detail")),
      h("p", {}, early),
      Math.abs(ms) >= 35 && s.justesse > 0.5 && h("p", {}, h("button", { type: "button", class: "lien", onclick: () => app.show(latencyScreen) }, "Régler la latence"), " peut corriger un décalage régulier."),
      h("div", { class: "modes" }, button("Rejouer", () => restart(), true), button("S'entraîner", () => app.show((a) => gameScreen(a, song, "entrainer"))), button("Quitter", leave)));
  }

  function practiceBar(): HTMLElement {
    const measures = (value: number, onPick: (v: number) => void): HTMLSelectElement => {
      const select = h("select", { onchange: () => { onPick(Number(select.value)); select.blur(); restart(); } },
        ...Array.from({ length: last }, (_, i) => h("option", { value: String(i + 1), selected: i + 1 === value }, i + 1)));
      return select;
    };
    const from = measures(practice.from, (v) => { practice.from = v; if (practice.to < v) { practice.to = v; to.value = String(v); } });
    const to = measures(practice.to, (v) => { practice.to = v; if (practice.from > v) { practice.from = v; from.value = String(v); } });
    const passages = h("div", { class: "passages" }, ...passagesToPractice.map((s) =>
      h("button", { type: "button", class: "lien", onclick: (e) => {
        practice.from = s.from; practice.to = s.to; from.value = String(s.from); to.value = String(s.to);
        (e.currentTarget as HTMLElement).blur(); restart();
      } }, s.name)));
    const speed = slider("Vitesse", practice.speed * 100, { min: 40, max: 100, step: 5 }, (v) => `${v} %`, (v) => { practice.speed = v / 100; });
    speed.querySelector("input")!.addEventListener("change", () => restart());
    return h("div", { class: "atelier" }, speed,
      h("span", { class: "boucle" }, "Mesures ", h("label", {}, h("span", { class: "cache" }, "de"), from), " à ", h("label", {}, h("span", { class: "cache" }, "à"), to)),
      passages, toggle("Métronome", practice.metronome, (on) => { practice.metronome = on; restart(); }));
  }

  stage.board.append(verdict);
  const el = h("main", { class: `ecran jeu ${mode}` },
    h("div", { class: "avancee", aria: { hidden: "true" } }, progress),
    h("section", { class: "bord" },
      h("div", { class: "titre-jeu" }, h("h1", {}, song.title), h("p", {}, `${MODE_NAME[mode]}, `, measure)),
      mode === "jouer" ? h("div", { class: "compteurs" },
        h("p", { class: "points" }, points, " points"),
        h("p", { class: "serie" }, multiplier, h("span", {}, streak, " de suite")))
        : practiceBar(),
      h("nav", {}, pauseButton, listenButton, h("button", { type: "button", class: "lien", onclick: leave }, "Quitter"))),
    stage.board,
    h("aside", { class: "etui" }, stage.sax),
    panel.el);
  let worn = 1;
  wear(el, theme);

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

  const stop = everyFrame(() => {
    run.frame();
    const count = run.countdown;
    if (count > 0) { verdict.getAnimations().forEach((a) => a.cancel()); verdict.className = "verdict decompte"; verdict.textContent = String(count); }
    else if (verdict.classList.contains("decompte")) verdict.textContent = "";
    const at = score.measures.findLastIndex((m) => run.timeline.seconds(m.tick) <= Math.max(0, run.time) + 1e-6) + 1;
    measure.textContent = `mesure ${Math.max(1, at)} sur ${last}`;
    points.textContent = run.score.points.toLocaleString("fr-FR");
    streak.textContent = String(run.score.streak);
    multiplier.textContent = `×${run.score.multiplier}`;
    // La salle s'allume avec la série. Une note ratée l'éteint.
    const level = mode === "jouer" && !demo ? run.score.multiplier : 1;
    if (level !== worn) {
      if (!app.calm && level > worn) multiplier.animate([{ transform: "scale(1.7)" }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.2,.9,.3,1)" });
      worn = level;
      wear(el, theme, level);
    }
    const { from, to } = run.passage ?? { from: 0, to: run.timeline.duration };
    progress.style.transform = `scaleX(${Math.min(1, Math.max(0, (run.time - from) / (to - from)))})`;
    stage.draw(run, { multiplier: level });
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
