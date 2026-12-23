import { primaryFingering } from "../core/fingerings";
import type { JudgeEvent } from "../core/judge";
import { compileScore, type SongSource } from "../core/notation";
import { frenchName, registerName } from "../core/pitch";
import { createSaxRenderer } from "../render/sax";
import { createStaffRenderer } from "../render/staff";
import type { Screen } from "./app";
import type { App } from "./app";
import { everyFrame, h, surface } from "./dom";
import { homeScreen } from "./home";
import { fingeringText, pearls, slider, toggle } from "./parts";
import { Run, type Mode } from "./run";
import { saveBest } from "./store";
import { latencyScreen } from "./latency";

const MODE_NAME: Record<Mode, string> = { apprendre: "Apprendre", entrainer: "S'entraîner", jouer: "Jouer" };
/** Place minimale entre deux notes, pour lire leur nom et leur doigté. */
const MIN_NOTE_GAP = 46;

interface Practice {
  speed: number;
  from: number;
  to: number;
  metronome: boolean;
}

export function gameScreen(app: App, song: SongSource, mode: Mode): Screen {
  const score = compileScore(song);
  const last = score.measures.length;
  // Une introduction jouée par l'orchestre seul n'a rien à travailler.
  const passagesToPractice = song.sections.filter((s) => score.notes.some((n) => n.measure + 1 >= s.from && n.measure + 1 <= s.to));
  const firstPassage = passagesToPractice[0]!;
  const practice: Practice = { speed: 0.7, from: firstPassage.from, to: firstPassage.to, metronome: true };
  const sax = createSaxRenderer();
  let staff = createStaffRenderer();
  const staffView = surface("portee-canvas", `Partition de ${song.title}`);
  const saxView = surface("sax-canvas", "Saxophone : les clés à enfoncer sont entourées");
  let demo = false;
  let run = create();

  const points = h("strong", {}, "0");
  const streak = h("strong", {}, "0");
  const multiplier = h("span", { class: "multiplicateur" });
  const measure = h("span", { class: "mesure" });
  const verdict = h("p", { class: "verdict", aria: { live: "off" } });
  const lesson = h("div", { class: "lecon" });
  const overlay = h("div", { class: "voile", hidden: true });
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
    staff = createStaffRenderer();
    verdict.textContent = "";
    shownNote = -1;
    overlay.hidden = true;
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
      verdict.animate([{ transform: "scale(1.18)", opacity: 1 }, { transform: "scale(1)", opacity: 1, offset: 0.2 }, { opacity: 0 }], { duration: 900, fill: "forwards" });
    }
  }

  function onEvent(e: JudgeEvent): void {
    if (mode === "apprendre") return;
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
      overlay.hidden = true;
      pauseButton.textContent = "Pause";
      run.resume();
    }
  }

  const button = (text: string, onclick: () => void, main = false): HTMLButtonElement =>
    h("button", { type: "button", class: main ? "mode jouer" : "mode", onclick }, h("b", {}, text));
  const leave = (): void => app.show(homeScreen);

  function openOverlay(title: string, ...content: (Node | false)[]): void {
    overlay.replaceChildren(h("div", { class: "etiquette", role: "dialog", aria: { label: title } }, h("h2", {}, title), ...content.filter((c): c is Node => c !== false)));
    overlay.hidden = false;
    overlay.querySelector<HTMLButtonElement>("button.jouer")?.focus();
  }

  function showPause(): void {
    openOverlay("Pause", h("div", { class: "modes" }, button("Reprendre", togglePause, true), button("Recommencer", () => restart(demo)), button("Quitter", leave)));
  }

  function onFinish(): void {
    if (demo) return restart(false);
    if (mode === "apprendre") {
      openOverlay("Tu connais toutes les notes",
        h("p", {}, "Tu as joué le morceau en entier, à ton rythme. Essaie-le au ralenti avec l'accompagnement."),
        h("div", { class: "modes" }, button("S'entraîner", () => app.show((a) => gameScreen(a, song, "entrainer")), true), button("Recommencer", () => restart()), button("Quitter", leave)));
      return;
    }
    const s = run.score.summary();
    const record = saveBest(song.id, app.settings.autoBreath, s);
    const percent = (v: number): string => `${Math.round(v * 100)} %`;
    const ms = Math.round(s.averageDelta * 1000);
    const early = Math.abs(ms) < 12 ? "Tu es bien au centre du temps." : `En moyenne, tu joues ${Math.abs(ms)} ms ${ms < 0 ? "en avance" : "en retard"}.`;
    const c = s.counts;
    const row = (name: string, value: string): Node[] => [h("dt", {}, name), h("dd", {}, value)];
    openOverlay(record ? "Nouveau record" : ["À retravailler", "Ça vient", "Pas mal", "Bien joué", "Très beau", "Magnifique"][s.pearls]!,
      h("p", { class: "total" }, pearls(s.pearls), h("strong", {}, s.points.toLocaleString("fr-FR")), " points"),
      h("dl", { class: "bilan" },
        ...row("Justesse", percent(s.justesse)), ...row("Rythme", percent(s.rythme)), ...row("Tenue des notes", percent(s.tenue)),
        ...row("Meilleure série", String(s.bestStreak)),
        ...row("Notes", `${c.parfait} parfaites, ${c.bien} bien, ${c.juste} justes, ${c.raté} ratées`),
        ...row("Couacs", String(c.couac))),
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

  const minGap = run.timeline.notes.reduce((g, n, i, all) => (i ? Math.min(g, n.start - all[i - 1]!.start) : g), 1);
  let shownNote = -1;
  function showLesson(): void {
    const index = run.target;
    if (index === shownNote) return;
    shownNote = index;
    const note = score.notes[index];
    lesson.replaceChildren(...(note ? [
      h("p", { class: "lecon-note" }, h("strong", {}, frenchName(note.pitch)), h("span", {}, registerName(note.midi))),
      fingeringText(primaryFingering(note.midi), app.labels),
    ] : []));
  }

  const el = h("main", { class: `ecran jeu ${mode}` },
    h("header", { class: "entete" },
      h("div", { class: "titre-jeu" }, h("h1", {}, song.title), h("p", {}, `${MODE_NAME[mode]}, `, measure)),
      mode === "jouer" && h("div", { class: "compteurs" }, h("p", {}, streak, " de suite", multiplier), h("p", {}, points, " points")),
      h("nav", {}, listenButton, pauseButton, h("button", { type: "button", class: "lien", onclick: leave }, "Quitter"))),
    mode === "entrainer" && practiceBar(),
    h("section", { class: "scene" }, staffView.canvas, verdict),
    mode !== "jouer" && lesson,
    h("section", { class: "libre" }, saxView.canvas),
    overlay);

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
    const hands = run.hands;
    const next = run.next;
    const nextNote = run.timeline.notes[run.target];
    const count = run.countdown;
    if (count > 0) { verdict.getAnimations().forEach((a) => a.cancel()); verdict.className = "verdict decompte"; verdict.textContent = String(count); }
    else if (verdict.classList.contains("decompte")) verdict.textContent = "";
    if (mode !== "jouer") showLesson();
    const at = score.measures.findLastIndex((m) => run.timeline.seconds(m.tick) <= Math.max(0, run.time) + 1e-6) + 1;
    measure.textContent = `mesure ${Math.max(1, at)} sur ${last}`;
    points.textContent = run.score.points.toLocaleString("fr-FR");
    streak.textContent = String(run.score.streak);
    multiplier.textContent = run.score.multiplier > 1 ? ` ×${run.score.multiplier}` : "";

    staff.draw(staffView.begin(), { x: 0, y: 0, width: staffView.width, height: staffView.height }, {
      timeline: run.timeline, time: run.time,
      pixelsPerSecond: Math.min(340, Math.max(150, MIN_NOTE_GAP / minGap)) * run.timeline.speed,
      results: run.results, next, player: { midi: hands.state.pitch, blowing: run.blowing },
      couacs: run.couacs, loop: run.passage,
      showNames: app.settings.showNames, showFingerings: app.settings.showFingerings, calm: app.calm,
    });
    sax.draw(saxView.begin(), { x: 0, y: 0, width: saxView.width, height: saxView.height }, {
      pressed: hands.keys, expected: nextNote && primaryFingering(nextNote.midi),
      labels: app.labels, blowing: run.blowing, clock: app.audio.clock(), calm: app.calm,
    });
  });

  return {
    el,
    destroy() {
      stop();
      run.stop();
      document.removeEventListener("visibilitychange", onHidden);
      removeEventListener("blur", onBlur);
      staffView.destroy();
      saxView.destroy();
    },
  };
}
