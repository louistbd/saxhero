import { createRival } from "../core/rival";
import { goalOf, HATS, rewardFor } from "../core/hats";
import type { JudgeEvent } from "../core/judge";
import { compileScore, makeTimeline, type SongSource } from "../core/notation";
import type { Screen } from "./app";
import type { App } from "./app";
import { everyFrame, h } from "./dom";
import { homeScreen } from "./home";
import { choice as button, hatIcon, medal, overlay, slider, toggle } from "./parts";
import { Run, type Mode } from "./run";
import { HAT_LANDING, paintFace } from "../render/scene";
import { createStage, HAT_DELAY } from "./stage";
import { bestOf, rankOf, saveBest, saveRank } from "./store";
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
  // Le duel : contre ton record, ou contre un rival tant que tu n'en as pas.
  const rivalName = h("small", {});
  const [myFace, rivalFace] = [h("canvas", { class: "tete" }), h("canvas", { class: "tete rival" })];
  const duel = h("div", { class: "duel", role: "img", aria: { label: "Duel" } }, myFace, h("div", {}, h("span", { class: "duel-barre" }, h("i", {})), h("p", {}, h("small", {}, "Toi"), rivalName)), rivalFace);
  let rival = newRival();
  let leading = false;
  function newRival(): ReturnType<typeof createRival> {
    const best = bestOf(song.id, app.settings.autoBreath)?.points;
    rivalName.textContent = best ? "Ton record" : "Rival";
    void paintFace(myFace, app.hat.id);
    void paintFace(rivalFace, song.id);
    return createRival(makeTimeline(score, 1).notes, best);
  }
  let run = create();

  const points = h("strong", {}, "0");
  const streak = h("strong", {}, "0");
  const combo = h("p", { class: "combo", hidden: true }, streak, h("span", {}, "à la suite"));
  const multiplier = h("strong", { class: "multiplicateur" }, "×1");
  const pips = Array.from({ length: 10 }, () => h("i", {}));
  const progress = h("i", {});
  const measure = h("span", { class: "mesure" });
  const verdict = h("p", { class: "verdict", aria: { live: "off" } });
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
    rival = newRival();
    leading = false;
    run = create();
    run.onEvent = onEvent;
    run.onFinish = onFinish;
    stage.reset();
    verdict.textContent = "";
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
    if (!app.calm) {
      verdict.getAnimations().forEach((a) => a.cancel());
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

  function onFinish(): void {
    if (demo) return restart(false);
    const s = run.score.summary();
    const before = rankOf(song.id);
    const reward = rewardFor(song.id, before, s.pearls);
    const record = saveBest(song.id, app.settings.autoBreath, s);
    saveRank(song.id, s.pearls);
    // Gagné : le canard le met aussitôt, sous les yeux du joueur.
    if (reward) { app.update({ hat: song.id }); hatLands = performance.now() + (HAT_DELAY + HAT_LANDING) * 1000; }
    const goal = goalOf(song.id, rankOf(song.id));
    const hatName = HATS.find((x) => x.id === song.id)?.name ?? "";
    const percent = (v: number): string => `${Math.round(v * 100)} %`;
    const ms = Math.round(s.averageDelta * 1000);
    const early = Math.abs(ms) < 12 ? "Tu es bien au centre du temps." : `En moyenne, tu joues ${Math.abs(ms)} ms ${ms < 0 ? "en avance" : "en retard"}.`;
    const c = s.counts;
    const row = (name: string, value: string, className = ""): Node => h("div", { class: className }, h("dt", {}, name), h("dd", {}, value));
    finale = s.pearls >= 2 ? "fete" : "couac";
    el.classList.add("bilan-ouvert");
    app.audio.effect(record && s.points > 0 ? "record" : "foule");
    const total = h("strong", {}, "0");
    panel.open(["Aïe, les oreilles !", "Ça vient !", "Pas mal !", "Bien joué !", "Superbe !", "Magnifique !"][s.pearls]!,
      h("div", { class: "resultat" }, medal(s.pearls), h("p", { class: "total" }, total, h("span", {}, s.points > rival.total ? `Duel gagné !${record ? " Nouveau record !" : ""}` : `Il te manque ${(rival.total - s.points + 1).toLocaleString("fr-FR")} points pour gagner le duel.`))),
      reward ? h("p", { class: "gain" }, hatIcon(song.id, true), h("span", {}, h("b", {}, reward === "chapeau" ? "Nouveau chapeau !" : "Il brille !"),
        reward === "chapeau" ? `Tu gagnes ${hatName}. Il est aussi au vestiaire.` : `Rang S : ${hatName} scintille.`))
        : !!goal && h("p", { class: "gain a-venir" }, hatIcon(song.id, goal.rank === "S"), h("span", {}, `Rang ${goal.rank} pour ${goal.text}.`)),
      h("dl", { class: "comptes" }, row("Parfait", String(c.parfait), "parfait"), row("Bien", String(c.bien), "bien"), row("Juste", String(c.juste), "juste"), row("Raté", String(c.raté), "rate"), row("Couacs", String(c.couac), "couac")),
      h("dl", { class: "bilan" }, row("Justesse", percent(s.justesse)), row("Rythme", percent(s.rythme)), row("Tenue des notes", percent(s.tenue)), row("Meilleure série", String(s.bestStreak))),
      h("p", { class: "conseil" }, early, Math.abs(ms) >= 35 && s.justesse > 0.5 && h("button", { type: "button", class: "lien", onclick: () => app.show(latencyScreen) }, "Régler la latence")),
      h("div", { class: "modes" }, button("Rejouer", () => restart(), true), button("S'entraîner", () => app.show((a) => gameScreen(a, song, "entrainer"))), button("Autre morceau", leave)));
    // Le total monte sous les yeux du joueur.
    const began = performance.now();
    const climb = (now: number): void => {
      const t = app.calm ? 1 : Math.min(1, (now - began) / 1100);
      total.textContent = Math.round(s.points * (1 - (1 - t) ** 3)).toLocaleString("fr-FR");
      if (t < 1 && finale) requestAnimationFrame(climb);
    };
    climb(began);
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
      passages, toggle("Métronome", practice.metronome, (on) => { practice.metronome = on; restart(); }), listenButton);
  }

  const el: HTMLElement = h("main", { class: `ecran jeu ${mode}` }, stage.canvas,
    h("section", { class: "bord" }, pauseButton,
      h("div", { class: "titre-jeu" }, h("h1", {}, song.title), h("p", {}, `${MODE_NAME[mode]}, `, measure)),
      mode === "jouer" && duel,
      mode === "jouer" ? h("div", { class: "compteurs" }, h("p", { class: "points" }, points),
        h("p", { class: "serie" }, multiplier, h("span", { class: "crans", aria: { hidden: "true" } }, ...pips)))
        : practiceBar()),
    h("div", { class: "avancee", aria: { hidden: "true" } }, progress),
    verdict, mode === "jouer" && combo, stage.keys,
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

  const stop = everyFrame(() => {
    run.frame();
    if (performance.now() >= hatLands) { hatLands = Infinity; app.audio.effect("serie"); }
    const count = run.countdown;
    if (count > 0) { verdict.getAnimations().forEach((a) => a.cancel()); verdict.className = "verdict decompte"; verdict.textContent = String(count); }
    else if (verdict.classList.contains("decompte")) verdict.textContent = "";
    const at = score.measures.findLastIndex((m) => run.timeline.seconds(m.tick) <= Math.max(0, run.time) + 1e-6) + 1;
    measure.textContent = `mesure ${Math.max(1, at)} sur ${last}`;
    if (mode === "jouer" && !demo && !finale) {
      const side = rival.balance(run.score.points, run.time);
      duel.style.setProperty("--part", side.toFixed(3));
      // Une petite marge évite de changer de tête à chaque note.
      if (leading ? side < 0.48 : side > 0.52) {
        leading = !leading;
        duel.classList.toggle("devant", leading);
        if (leading) app.audio.effect("serie");
      }
    }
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
