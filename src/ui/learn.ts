/**
 * Apprendre : quelques notes nouvelles, la phrase qui s'en sert, puis le passage au ralenti (core/lesson.ts).
 * Le morceau attend la bonne note ; si les doigts se trompent, on dit lequel manque ou est en trop.
 */
import { partKey } from "../core/duo";
import { fingeringAdvice } from "../core/hint";
import { VALVES_ONLY } from "../core/instruments";
import type { JudgeEvent } from "../core/judge";
import type { Key } from "../core/keys";
import { buildLessons, type Step } from "../core/lesson";
import { compileScore, type ScoreNote, type SongSource } from "../core/notation";
import { frenchName, frenchNameOfMidi, pitchToMidi, type Pitch } from "../core/pitch";
import { actionLabel } from "../input/bindings";
import type { App, Screen } from "./app";
import { everyFrame, h } from "./dom";
import { gameScreen } from "./game";
import { choice, fingeringText, keycap, keyName, missText, overlay } from "./parts";
import { Run } from "./run";
import { createStage } from "./stage";
import { learntSteps, saveStep } from "./store";
import { themeOf, wear } from "./themes";

/** Doigts immobiles depuis ce temps sur une mauvaise note : ce n'est plus un passage, on aide. */
const SETTLED = 0.6;
/** De mémoire, sans rien faire pendant ce temps : on montre les doigts. */
const STUCK = 4;
/** Tout semble en place, et rien ne se passe : on dit ce qu'il reste à faire. */
const READY = 1.5;
/** Le temps de lire ce que le jeu a compris du clavier. */
const NEWS = 7;
/** Vitesse de l'enchaînement. */
const SLOW = 0.6;
/** Justesse à atteindre à l'enchaînement. */
const FLOW_PASS = 0.7;
/** Part des notes où l'on peut hésiter sans refaire l'étape. */
const HESITATIONS = 0.25;

export function learnScreen(app: App, song: SongSource): Screen {
  const score = compileScore(song);
  const chapters = buildLessons(score);
  const steps = chapters.flatMap((c) => c.steps.map((step) => ({ step, chapter: c })));
  const learnt = learntSteps(partKey(song.id, !!song.lead), app.instrument);
  const stage = createStage(app, song);
  const panel = overlay();
  /** Notes du morceau qui ont le même nom dans un autre registre : on précise lequel. */
  const ambiguous = (p: Pitch): boolean => score.notes.some((n) => frenchName(n.pitch) === frenchName(p) && n.midi !== pitchToMidi(p));
  const noteName = (p: Pitch): string => frenchName(p) + (ambiguous(p) ? ` ${app.player.registerOf(pitchToMidi(p))}` : "");

  /** L'orchestre joue les phrases avec le joueur, et l'attend. Pas au micro : sans casque, il y entendrait la note attendue, et le morceau avancerait tout seul. */
  const follow = !app.live && !song.recording;

  let at = Math.max(0, steps.findIndex(({ step }) => !learnt.has(step.id)));
  let demo = false;
  let run!: Run;

  const place = h("span", {});
  const stepName = h("p", { class: "etape-nom", aria: { live: "polite" } });
  const chapterLinks = h("div", { class: "passages" });
  const pearlRow = h("div", { class: "perles etapes" });
  const verdict = h("p", { class: "verdict", aria: { live: "off" } });
  const lesson = h("div", { class: "lecon" });
  const advice = h("p", { class: "conseil", aria: { live: "polite" } });
  const pauseButton = h("button", { type: "button", class: "lien", onclick: () => { pauseButton.blur(); togglePause(); } }, "Pause");
  const listenButton = h("button", { type: "button", class: "lien", onclick: () => { listenButton.blur(); restart(!demo); } }, "Écouter");
  const skipButton = h("button", { type: "button", class: "lien", title: "Aller à l'étape suivante", onclick: () => { skipButton.blur(); goTo(at + 1); } }, "Passer");

  const step = (): Step => steps[at]!.step;
  const phrasesOf = (s: Step): number => chapters.find((c) => c.steps.includes(s))!.steps.filter((x) => x.kind === "phrase").length;
  function nameOf(s: Step): string {
    if (s.kind === "notes") return `${s.fresh.length > 1 ? "Notes nouvelles" : "Note nouvelle"} : ${s.fresh.map(noteName).join(", ")}`;
    if (s.kind === "phrase") return `Phrase ${s.number} sur ${phrasesOf(s)}`;
    return "Tout enchaîner, au ralenti";
  }

  function create(): Run {
    const s = step();
    const base = { autoBreath: app.autoBreath, instrument: app.player, loop: false, demo, latency: app.latency, live: demo ? undefined : app.live };
    if (s.kind === "notes")
      return new Run(s.exercise, app.audio, { ...base, mode: demo ? "entrainer" : "apprendre", speed: 1, fromMeasure: 1, toMeasure: s.exercise.measures.length, metronome: false });
    if (s.kind === "enchainement")
      return new Run(score, app.audio, { ...base, mode: "entrainer", speed: SLOW, fromMeasure: s.fromMeasure, toMeasure: s.toMeasure, metronome: true });
    const fromMeasure = score.notes[s.from]!.measure + 1;
    const toMeasure = score.notes[s.to]!.measure + 1;
    return new Run(score, app.audio, { ...base, mode: demo ? "entrainer" : "apprendre", speed: SLOW, fromMeasure, toMeasure, metronome: false, ...(!demo && { notes: { from: s.from, to: s.to }, follow }) });
  }

  /** Aide en cours pour la note attendue. */
  let awaited = -1;
  let awaitedSince = 0;
  /** Note dont on montre les doigts : celle qu'on attend ou, avec l'orchestre, celle qu'il faut encore tenir. */
  let shown = -1;
  let shownKeys: unknown;
  let movedAt = 0;
  let tried = false;
  let helped = false;
  let struggles = new Set<number>();
  /** Le jeu savait déjà que ce clavier s'arrête à six touches ; et jusqu'à quand le dire, s'il vient de le comprendre. */
  let known = app.fingers.narrow;
  let newsUntil = -Infinity;

  function restart(listen = false): void {
    run?.stop();
    demo = listen;
    run = create();
    run.onEvent = onEvent;
    run.onTrust = () => app.fingers.learn("étroit");
    run.onFinish = onFinish;
    stage.reset();
    awaited = shown = -1;
    struggles = new Set();
    verdict.textContent = "";
    advice.replaceChildren();
    panel.close();
    pauseButton.textContent = "Pause";
    listenButton.textContent = demo ? "À moi de jouer" : "Écouter";
    showPlace();
    run.start();
    run.input(performance.now(), app.hands);
  }

  function goTo(index: number): void {
    if (index >= steps.length) return finished();
    at = index;
    restart();
  }

  function showPlace(): void {
    const { chapter } = steps[at]!;
    place.textContent = chapter.name;
    stepName.textContent = nameOf(step());
    chapterLinks.replaceChildren(...(chapters.length < 2 ? [] : chapters.map((c) =>
      h("button", { type: "button", class: "lien", aria: { current: String(c === chapter) }, onclick: () => goTo(steps.findIndex((s) => s.chapter === c)) }, c.name))));
    pearlRow.replaceChildren(...steps.map((s, i) => ({ s, i })).filter(({ s }) => s.chapter === chapter).map(({ s, i }) => {
      const label = `${nameOf(s.step)}${learnt.has(s.step.id) ? ", réussie" : ""}`;
      return h("button", { type: "button", title: label, aria: { label, current: i === at ? "step" : "false" }, class: learnt.has(s.step.id) ? "perle pleine" : "perle", onclick: () => goTo(i) });
    }));
  }

  function say(text: string, kind: string): void {
    verdict.textContent = text;
    verdict.className = `verdict ${kind}`;
    verdict.getAnimations().forEach((a) => a.cancel());
    verdict.animate([{ opacity: 1 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }], { duration: 1500, fill: "forwards" });
  }

  function onEvent(e: JudgeEvent): void {
    if (step().kind !== "enchainement") return;
    if (e.type === "hit") say({ parfait: "Parfait", bien: "Bien", juste: "Juste" }[e.grade] + (e.grade === "parfait" ? "" : e.delta < 0 ? ", en avance" : ", en retard"), e.grade);
    else if (e.type === "miss") say(missText(e.reason, !!app.real), "rate");
    else if (e.type === "couac") say("Couac !", "rate");
  }

  function pass(): void {
    learnt.add(step().id);
    saveStep(partKey(song.id, !!song.lead), app.instrument, step().id);
  }

  function onFinish(): void {
    if (demo) return restart(false);
    const again = (main: boolean): HTMLElement => choice("Refaire", () => restart(), main);
    const next = (main: boolean): HTMLElement => choice("Continuer", () => goTo(at + 1), main);
    if (step().kind === "enchainement") {
      const { justesse } = run.score.summary();
      const good = justesse >= FLOW_PASS;
      if (good) pass();
      showPlace();
      panel.open(good ? "Ça s'enchaîne" : "Presque",
        h("p", {}, `${Math.round(justesse * 100)} % de bonnes notes au ralenti. ${good ? "Tu peux passer à la suite." : "Refais-le : les doigts vont s'y faire."}`),
        h("div", { class: "modes" }, ...(good ? [next(true), again(false)] : [again(true), next(false)])));
      return;
    }
    const allowed = Math.ceil(run.noteCount * HESITATIONS);
    if (struggles.size <= allowed) {
      pass();
      goTo(at + 1);
      if (run.phase === "joue") say(steps[at - 1]!.step.kind === "notes" ? "C'est su" : "Phrase sue", "bien");
      return;
    }
    const hard = [...new Set([...struggles].map((i) => noteName(run.timeline.score.notes[i]!.pitch)))];
    panel.open("Encore une fois ?",
      h("p", {}, `Tes doigts ont hésité sur ${hard.length > 1 ? `${hard.slice(0, -1).join(", ")} et ${hard.at(-1)}` : hard[0]}. Refaire tout de suite aide à les retenir.`),
      h("div", { class: "modes" }, again(true), next(false)));
  }

  function finished(): void {
    run.stop();
    const all = steps.every(({ step: s }) => learnt.has(s.id));
    panel.open(all ? "Tu connais le morceau" : "Fin du parcours",
      h("p", {}, all ? "Toutes les notes, toutes les phrases. Il reste à le jouer à sa vitesse." : "Il reste des étapes à réussir : ce sont les perles vides."),
      h("div", { class: "modes" },
        !all && choice("Reprendre les étapes vides", () => goTo(steps.findIndex(({ step: s }) => !learnt.has(s.id))), true),
        choice("S'entraîner", () => app.show((a) => gameScreen(a, song, "entrainer")), all),
        choice("Jouer", () => app.show((a) => gameScreen(a, song, "jouer"))),
        choice("Quitter", leave)));
  }

  const leave = (): void => app.show(app.menu.screen);

  function togglePause(): void {
    if (run.phase === "joue") {
      run.pause();
      pauseButton.textContent = "Reprendre";
      panel.open("Pause", h("div", { class: "modes" }, choice("Reprendre", togglePause, true), choice("Refaire l'étape", () => restart(demo)), choice("Quitter", leave)));
    } else if (run.phase === "pause") {
      panel.close();
      pauseButton.textContent = "Pause";
      run.resume();
      awaited = shown = -1;
    }
  }

  /** Cette note se joue-t-elle de mémoire, sans aide pour l'instant ? */
  function fromMemory(index: number): boolean {
    const s = step();
    return s.kind === "notes" && !demo && index >= s.memoryFrom && !helped;
  }

  function showLesson(note: ScoreNote): void {
    lesson.replaceChildren(
      h("p", { class: "lecon-note" }, h("strong", {}, frenchName(note.pitch)), h("span", {}, app.player.registerOf(note.midi))),
      fromMemory(note.index) ? h("p", { class: "doigte" }, "De mémoire. Les doigts s'affichent si tu hésites.") : fingeringText(app.fingering(note.midi), app.labels, app.instrument, run.hands.keys, app.player === VALVES_ONLY && !app.real ? actionLabel(app.settings.bindings, app.breathFor(note.midi)) : undefined));
  }

  /** Une nouvelle note est attendue : ce qu'on savait des doigts ne vaut plus. */
  function arrive(): void {
    const { next, target } = run;
    if (next !== awaited) {
      awaited = next;
      awaitedSince = app.audio.clock();
      tried = helped = false;
      advice.replaceChildren();
    }
    if (target === shown) return;
    shown = target;
    const note = run.timeline.score.notes[target];
    if (note) showLesson(note);
  }

  /** Au micro, on ne voit pas les doigts : on dit la note entendue, et son registre si elle porte le même nom. */
  function heardInstead(pitch: number, { midi, pitch: written }: ScoreNote): string {
    const heard = frenchNameOfMidi(pitch);
    const same = pitch % 12 === midi % 12;
    return `J'entends un ${same ? `${heard} ${app.player.registerOf(pitch)}` : heard}. Il faut un ${same ? `${heard} ${app.player.registerOf(midi)}` : noteName(written)}.`;
  }

  /** Dit quel doigt corriger, une fois les doigts posés. */
  function showAdvice(note: ScoreNote): void {
    const now = app.audio.clock();
    const { keys, state } = run.hands;
    // Au micro, on reprend son souffle quand on veut : le silence n'est pas une hésitation. Attendre que la note arrive avec l'orchestre non plus.
    const settled = tried && now - Math.max(movedAt, run.due) > SETTLED && !(app.real && state.breath === 0);
    const waiting = settled || now - Math.max(awaitedSince, run.due) > READY;
    const diff = fingeringAdvice(keys, note.midi, app.player);
    // Le clavier est plein : le joueur a peut-être tout posé. Ce n'est donc pas une hésitation.
    const full = !!state.beyond?.includes(note.midi);
    if (diff && !full && (settled || (fromMemory(note.index) && now - awaitedSince > STUCK)) && !helped) {
      helped = true;
      struggles.add(note.index);
      showLesson(note);
    }
    // Un conseil reste affiché pendant qu'on corrige, et suit les doigts.
    const content: (string | Node)[] = [];
    const list = (ks: readonly Key[]): (string | Node)[] => ks.flatMap((k, i) => [...(i ? [i === ks.length - 1 ? " et " : ", "] : []), keycap(app.labels.get(k) ?? "?"), keyName(k) && ` (${keyName(k)})`]);
    if (!known && app.fingers.narrow) {
      known = true;
      newsUntil = now + NEWS;
    }
    if (app.real) {
      if (settled) content.push(state.pitch === note.midi ? "Même note : détache-la avec la langue." : heardInstead(state.pitch, note));
    } else if (!app.autoBreath && (!diff || (full && state.narrow))) {
      if (waiting) {
        const key = keycap(actionLabel(app.settings.bindings, app.breathFor(note.midi)));
        // Six doigts posés sur un clavier qui s'arrête là : le souffle n'y entre plus.
        content.push(...(state.breath > 0 ? ["Même note : relâche ", key, " et souffle à nouveau."] : state.narrow ? ["Souffle d'abord avec ", key, ", puis pose les doigts."] : ["Bons doigts. Souffle avec ", key, "."]));
      }
    } else if (diff && full) {
      if (waiting && !state.narrow) content.push(...(diff.extra.length > 0 ? ["Lève tous les doigts, puis pose ceux qui sont montrés."]
        : ["Il manque ", ...list(diff.missing), `. Tu ${diff.missing.length > 1 ? "les" : "la"} tiens déjà ? Relève tes doigts, puis repose-les.`]));
    } else if (diff && helped && tried) {
      // Du bis à la première clé, on change de touche : lâcher l'une ne suffit pas.
      const swap = diff.extra.includes("bis") && diff.target.keys.has("g1") && !app.fingers.holds("g1");
      const missing: Key[] = swap ? ["g1", ...diff.missing] : diff.missing.filter((k) => !(k === "g1" && diff.missing.includes("bis")));
      if (diff.missing.length + diff.extra.length > 3) content.push("Lève tous les doigts, puis pose ceux qui sont montrés.");
      else {
        if (missing.length > 0) content.push("Il manque ", ...list(missing), ". ");
        if (diff.extra.length > 0) content.push("En trop : ", ...list(diff.extra), ".");
      }
    }
    if (content.length === 0 && run.due === -Infinity && step().kind === "phrase" && follow) content.push("L'orchestre joue avec toi, et t'attend. Pars quand tu veux.");
    if (content.length === 0 && now < newsUntil) content.push("Ton clavier s'arrête à six touches à la fois : le jeu complète celles qui manquent.");
    const text = content.map((c) => (typeof c === "string" ? c : c.textContent)).join("");
    if (text !== advice.textContent) advice.replaceChildren(...content);
  }

  const el = h("main", { class: "ecran jeu apprendre" }, stage.canvas,
    h("section", { class: "bord" },
      h("div", { class: "titre-jeu" }, h("h1", {}, song.title), h("p", {}, song.lead ? "Apprendre la 2e voix, " : "Apprendre, ", place)),
      chapterLinks,
      h("div", { class: "parcours", role: "group", aria: { label: "Étapes" } }, stepName, pearlRow),
      h("div", { class: "consignes" }, lesson, advice),
      h("nav", {}, pauseButton, listenButton, skipButton, h("button", { type: "button", class: "lien", onclick: leave }, "Quitter"))),
    verdict, stage.keys,
    panel.el);
  wear(el, themeOf(song));

  const onHidden = (): void => { if (document.hidden && run.phase === "joue") togglePause(); };
  document.addEventListener("visibilitychange", onHidden);
  // Ce qui attend le joueur n'a pas besoin de pause ; l'enchaînement, si.
  const onBlur = (): void => { if (run.phase === "joue" && !demo && step().kind === "enchainement") togglePause(); };
  addEventListener("blur", onBlur);
  app.onHands((time, hands) => {
    arrive(); // la note attendue avant ce geste
    movedAt = app.audio.clock();
    tried = true;
    run.input(time, hands);
    arrive(); // et après : un doigt peut bouger encore avant la prochaine image
  });
  app.awaits = () => run.awaited;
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
    const { countdown } = run;
    if (countdown > 0) { verdict.getAnimations().forEach((a) => a.cancel()); verdict.className = "verdict decompte"; verdict.textContent = String(countdown); }
    else if (verdict.classList.contains("decompte")) verdict.textContent = "";
    arrive();
    const index = run.target;
    const note = run.timeline.score.notes[index];
    if (note && shownKeys !== run.hands.keys) showLesson(note);
    shownKeys = run.hands.keys;
    const expected = run.timeline.score.notes[run.next];
    if (expected && run.phase === "joue" && !demo && step().kind !== "enchainement") showAdvice(expected);
    const s = step();
    stage.draw(run, { hideExpected: fromMemory(index), fingeringsHiddenFrom: s.kind === "notes" && !demo ? Math.max(s.memoryFrom, helped ? index + 1 : 0) : undefined });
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
