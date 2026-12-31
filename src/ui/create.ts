/** « Créer » : on joue un air sur la batterie, le jeu l'écrit ; on le corrige, puis on le garde avec son orchestre. */
import type { BandHandle } from "../audio/types";
import { SheetError } from "../core/musicxml";
import { INSTRUMENTS } from "../core/instruments";
import { compileScore, makeTimeline, TICKS, type SongSource, type Timeline } from "../core/notation";
import { frenchName } from "../core/pitch";
import { isRecorded, wholeSong } from "../core/recorded";
import { firstChoice, swingOf } from "../core/sheetSong";
import { liveSong, Recorder, tuneSheet, writeDown } from "../core/transcribe";
import { earliest, erase, lengthName, nudge, punchIn, repitch, resize, translator, tuneFor, tuneSong, type Tune } from "../core/tune";
import { actionLabel, type Action } from "../input/bindings";
import { freePlay, type App, type Screen } from "./app";
import { createBacking, createTrack } from "./backing";
import { everyFrame, h } from "./dom";
import { chooseSong, homeScreen } from "./home";
import { addSong, draft, keepDraft, mySongs, removeSong } from "./library";
import { lostMusic, musicScreen } from "./music";
import { choice as button, lipKeys, picker, slider, toggle } from "./parts";
import { sheetsScreen, STYLES, TIMES } from "./sheets";
import { createStage, type Shown } from "./stage";
import { backdrop, themeNamed, wear } from "./themes";
import { titleScreen } from "./title";

const METERS = [[4, "4 temps"], [3, "3 temps, comme une valse"], [5, "5 temps"]] as const;
/** Mesures de batterie, jouées en boucle. */
const LOOP = 8;
/** Au-delà, on s'arrête : c'est déjà dix fois un standard. */
const MOST_BARS = 300;
/** Un morceau a 500 mesures au plus, introduction et fin comprises. */
const LONGEST = 490;
/** Notes relues à chaque instant : bien plus que ce que la page en montre. */
const SEEN = 48;
/** Une note tenue depuis tant de secondes : c'est bien celle que le joueur veut. Le micro entend aussi la pièce : il lui faut plus de temps. */
const SURE = 0.13;
const SURE_AT_MICRO = 0.4;
/** Durée de la note entendue quand on la choisit. */
const HINT = 0.45;
/** Sans casque, le micro entend aussi cette note. Ce qui sonne avant qu'elle retombe ne change rien. */
const ECHO = 0.25;

/** Les derniers réglages, gardés d'une prise à l'autre. */
let wanted: Omit<Tune, "notes" | "title" | "instrument"> = { beats: 4, bpm: 100, style: "swing", times: 1 };
/** « Mon morceau », puis « Mon morceau 2 »… */
function freeTitle(): string {
  const taken = new Set(mySongs().map((s) => s.title));
  for (let n = 1; ; n++) {
    const title = n === 1 ? "Mon morceau" : `Mon morceau ${n}`;
    if (!taken.has(title)) return title;
  }
}
let metronome = true;

const nothing: Pick<Shown, "results" | "couacs" | "passage"> = { results: new Map(), couacs: [], passage: undefined };
const themeOf = (tune: Pick<Tune, "style">): ReturnType<typeof themeNamed> => themeNamed(`partition-${tune.style}`);

export function createScreen(app: App): Screen {
  const el = h("main", { class: "ecran page" });
  const saved = draft();
  const style = h("div", {});
  const show = (): void => {
    wear(el, themeOf(wanted));
    // À trois et cinq temps, un seul orchestre sait jouer.
    style.hidden = wanted.beats !== 4;
  };
  const change = (patch: Partial<typeof wanted>): void => { wanted = { ...wanted, ...patch }; if (wanted.beats !== 4) wanted = { ...wanted, style: "swing" }; show(); };
  style.append(picker("Orchestre", STYLES, () => wanted.style, (s) => change({ style: s })));
  const record = (): void => { app.audio.effect("valider"); app.show((a) => recordScreen(a, { ...wanted, title: freeTitle(), notes: [], ...(a.instrument !== "sax" && { instrument: a.instrument }) })); };
  const cap = (action: Action): HTMLElement => h("kbd", {}, actionLabel(app.settings.bindings, action));

  el.append(backdrop(themeOf(wanted)),
    h("header", { class: "entete" }, h("h1", {}, "Créer"),
      h("nav", {},
        h("button", { type: "button", class: "lien", onclick: () => app.show(sheetsScreen) }, "Mes partitions"),
        h("button", { type: "button", class: "lien", onclick: () => app.show(titleScreen) }, "Retour"))),
    h("div", { class: "colonnes" },
      h("section", { class: "fiche" }, h("h2", {}, "Comment ça marche"),
        h("ol", { class: "etapes" },
          h("li", {}, h("b", {}, "Joue ton air"), " sur la batterie, après une mesure de décompte. Le jeu écrit les notes."),
          h("li", {}, h("b", {}, "Corrige"), " une note si besoin, et écoute."),
          h("li", {}, h("b", {}, "Garde-le"), " : tout l'orchestre t'accompagne, comme pour les autres morceaux.")),
        h("p", {}, "Joue lentement si tu préfères. Tu pourras accélérer après."),
        h("p", {}, "Tu as la chanson en .mp3 ? Joue dessus : ", h("button", { type: "button", class: "lien", onclick: () => app.show(musicScreen) }, "Ta musique")),
        app.autoBreath && h("p", {}, "Le do♯ se joue sans aucun doigt : fais-le sonner avec ", cap("souffle"), "."),
        ...(app.instrument === "trompette" && !app.real ? [h("p", {}, "Ici, c'est toi qui choisis la hauteur : ta main gauche souffle la note, et les pistons ", cap("p1"), " ", cap("p2"), " ", cap("p3"), " la baissent."), lipKeys(app)] : []),
        h("p", { class: "credit" }, "Ton morceau reste dans ce navigateur : rien n'est envoyé sur internet.")),
      h("section", { class: "fiche partitions" }, h("h2", {}, "Ton morceau"),
        picker("Mesure", METERS, () => wanted.beats, (beats) => change({ beats })), style,
        slider("Vitesse", wanted.bpm, { min: 50, max: 240, step: 2 }, (v) => `♩\u00a0=\u00a0${v}`, (bpm) => change({ bpm })),
        toggle("Métronome", metronome, (on) => { metronome = on; }, "Un clic sur chaque temps, en plus de la batterie."),
        h("div", { class: "modes" }, button("Enregistrer", record, true),
          !!saved && button(`Reprendre « ${saved.title} »`, () => app.show((a) => editScreen(a, saved)))))));
  show();
  app.onKey((e, down) => {
    if (e.code !== "Enter" || e.target instanceof HTMLButtonElement) return false;
    if (down && !e.repeat) record();
    return true;
  });
  return { el, destroy: () => {} };
}

/** Ce que l'éditeur retient d'une prise à l'autre. */
interface Editing {
  /** La note choisie. */
  readonly at?: number;
  /** Le morceau déjà gardé qu'on retouche : la nouvelle version prend sa place. */
  readonly replaces?: string | undefined;
  /** Les versions d'avant, pour pouvoir annuler. */
  readonly past?: readonly { readonly tune: Tune; readonly at: number }[];
}

/** D'où vient cet air : de « Créer », ou d'une musique qu'on vient d'écouter. */
const origin = ({ recording }: Tune) => (app: App): Screen => (recording ? musicScreen(app, { again: recording.id }) : createScreen(app));

/** On joue, le jeu écrit. `from` : la mesure à partir de laquelle on rejoue ; ce qui la précède reste. */
export function recordScreen(app: App, tune: Tune, from = 0, editing: Editing = {}): Screen {
  app.playFreely();
  const { beats, bpm, style } = tune;
  const recorded = isRecorded(tune);
  const swing = tune.swing ?? swingOf(style, bpm);
  const bar = beats * TICKS;
  const start = from * bar;
  const [beatSeconds, barSeconds] = [60 / bpm, (beats * 60) / bpm];
  const how = { beats, bpm, swing, style };
  /** Ce qu'on entend en jouant : la batterie qui tourne, ou la musique du joueur. */
  const under: SongSource = recorded ? wholeSong(tune) : { ...liveSong([], how, LOOP - 1), arrangement: Array.from({ length: LOOP }, () => "groove").join(" | ") };
  const longest = recorded ? compileScore(under).measures.length - from : Math.max(1, Math.min(MOST_BARS, LONGEST - from));
  const { keep, read } = translator(tune, app.player);
  /** Les notes d'avant, telles que le joueur les lit. */
  const before = tune.notes.filter((n) => n.tick < start).map((n) => ({ ...n, midi: read(n.midi), tick: n.tick - start }));

  const stage = createStage(app, under);
  const backing = recorded ? createTrack(app.audio, from) : createBacking(app.audio);
  let recorder = new Recorder();
  /** Instant d'un geste, depuis le premier temps. */
  const since = (heard: number): number => backing.since(heard) - app.latency;
  const sounding = freePlay(app, { gesture: (at, breath, pitch) => {
    const t = since(app.audio.heardAt(at));
    if (Number.isFinite(t)) recorder.input(t, breath, pitch);
  } });

  let timeline: Timeline;
  let written: string | undefined;
  /** Récrit ce qui se voit. Le début du morceau, sorti de la page, ne change plus. */
  function write(now: number): void {
    const bars = Math.max(2, Math.floor(now / barSeconds) + 3);
    const notes = punchIn(before, writeDown(recorder.notes(now).slice(-SEEN), how), 0, Infinity);
    const id = `${bars}|${notes.map((n) => `${n.midi}:${n.tick}:${n.ticks}`).join()}`;
    if (id === written) return;
    written = id;
    timeline = makeTimeline(compileScore(liveSong(notes, how, bars)), 1);
  }

  const message = h("p", { aria: { live: "polite" } });
  const measure = h("p", {});
  const count = h("p", { class: "verdict decompte", aria: { live: "off" } });
  const say = (text: string): void => { if (message.textContent !== text) message.textContent = text; };
  let warned = false;

  async function begin(): Promise<void> {
    backing.stop();
    recorder = new Recorder();
    written = undefined;
    warned = false;
    write(-1);
    await app.audio.unlock();
    const [ready, music] = await Promise.all([app.loading, app.openMusic(tune)]);
    if (!el.isConnected || !ready) return;
    if (!music) return app.show(lostMusic(tune.recording!, (a) => recordScreen(a, tune, from, editing)));
    backing.start(under, recorded ? {} : { part: "drums", metronome });
  }
  const again = tune.notes.length > 0;
  const leave = (): void => { app.audio.effect("retour"); app.show((a) => (again ? editScreen(a, tune, editing) : origin(tune)(a))); };
  function finish(): void {
    const fresh = writeDown(recorder.notes(since(app.audio.heard())), how).map((n) => ({ ...n, midi: keep(n.midi), tick: n.tick + start })).filter((n) => n.tick >= earliest(tune));
    const last = fresh.at(-1);
    if (!last) { warned = true; return; }
    const notes = punchIn(tune.notes, fresh, start, Math.ceil((last.tick + last.ticks) / bar) * bar);
    app.audio.effect("valider");
    const taken = { ...tune, notes };
    // Un air court se rejoue plusieurs fois, pour durer comme les morceaux du jeu.
    const next = again || recorded ? taken : { ...taken, times: firstChoice(tuneSheet(notes, taken)).times };
    keepDraft(next);
    app.show((a) => editScreen(a, next, {
      ...editing, at: Math.max(0, notes.findIndex((n) => n.tick >= fresh[0]!.tick)), past: again ? [...editing.past ?? [], { tune, at: editing.at ?? 0 }] : [],
    }));
  }

  const el = h("main", { class: "ecran jeu creer" }, stage.canvas,
    h("section", { class: "bord" },
      h("button", { type: "button", class: "rond", aria: { label: "Retour" }, onclick: leave }, "‹"),
      h("div", { class: "titre-jeu" }, h("h1", {}, tune.title), measure)),
    count,
    h("div", { class: "atelier" }, message,
      h("div", { class: "modes" }, button("J'ai fini", finish, true), button("Recommencer", () => { (document.activeElement as HTMLElement).blur(); void begin(); }))),
    stage.keys);
  wear(el, themeOf(tune));

  app.onKey((e, down) => {
    if (e.code !== "Enter" && e.code !== "Escape") return false;
    if (down && !e.repeat) { if (e.code === "Enter") finish(); else leave(); }
    return true;
  });
  // Dans un autre onglet, on n'entend plus la batterie : on garde ce qui est joué, ou on recommence au retour.
  const onHidden = (): void => {
    if (document.hidden) { if (recorder.notes(0).length > 0) finish(); else backing.stop(); } else if (backing.since(0) === -Infinity) void begin();
  };
  document.addEventListener("visibilitychange", onHidden);
  void begin();

  let frames = 0;
  const stop = everyFrame((frameMs) => {
    const blows = sounding() !== undefined;
    backing.measure();
    const now = Math.max(backing.since(app.audio.shownAt(frameMs)), -barSeconds);
    if (++frames % 3 === 0 && now > -barSeconds) write(since(app.audio.heard()));
    if (now > longest * barSeconds && !warned) return finish();
    count.textContent = now < 0 && now > -barSeconds ? String(Math.ceil(-now / beatSeconds)) : "";
    measure.textContent = `Enregistrement, mesure ${from + Math.max(1, Math.floor(now / barSeconds) + 1)}`;
    say(app.soundFailed ? "Les sons n'ont pas pu être chargés. Vérifie ta connexion, puis recharge la page."
      : app.loaded < 1 ? `Les sons arrivent : ${Math.round(app.loaded * 100)} %` : warned && recorder.notes(0).length === 0 ? "Tu n'as encore rien joué. Joue ton air, puis Entrée."
        : now < 0 ? "Prépare-toi…" : "Joue ton air. Entrée quand tu as fini.");
    const { hands } = app;
    const time = now + barSeconds;
    stage.draw({
      ...nothing, timeline, time, beat: time / beatSeconds, hands, blowing: blows, sounding: { breath: blows ? 1 : 0, pitch: hands.state.pitch },
      right: true, next: timeline.notes.length, target: timeline.notes.length, options: { mode: "jouer" },
    }, { writing: true, playAt: 0.72 });
  });
  return { el, destroy: () => { stop(); backing.stop(); stage.destroy(); document.removeEventListener("visibilitychange", onHidden); } };
}

/** On relit : une note choisie sous la barre, de quoi la corriger, écouter, puis garder. */
export function editScreen(app: App, first: Tune, editing: Editing = {}): Screen {
  app.playFreely();
  let tune = tuneFor(first, app.instrument);
  let at = Math.min(editing.at ?? 0, tune.notes.length - 1);
  const past = [...editing.past ?? []];
  let timeline!: Timeline;
  let time = 0;
  let playing: { readonly band: BandHandle; readonly zero: number; readonly back: number } | undefined;

  /** Le morceau de l'éditeur, une seule fois l'air, écrit pour l'instrument du joueur. Chaque note y est à la même place que dans l'air. */
  const written = (): SongSource => app.fit(tuneSong({ ...tune, times: 1 }));
  const { keep: kept } = translator(tune, app.player);
  const own = INSTRUMENTS[app.instrument];
  const stage = createStage(app, written());
  const place = h("p", {});
  const name = h("strong", {});
  const length = h("span", {});
  const message = h("p", { class: "consigne", aria: { live: "polite" } });
  const HELP = `Clique sur une note, ou ← →. Change-la avec ↑ ↓, ou ${app.real ? "tiens la bonne sur ton instrument" : "joue la bonne"} : elle prend sa place.`;
  const say = (text = HELP, bad = false): void => { message.textContent = text; message.classList.toggle("alerte", bad); };

  function build(): void {
    timeline = makeTimeline(compileScore(written()), 1);
    wear(el, themeOf(tune));
    undoButton.disabled = past.length === 0;
    show();
  }
  function show(): void {
    const { notes, measures } = timeline.score;
    const note = notes[at]!;
    name.textContent = frenchName(note.pitch);
    length.textContent = lengthName(tune.notes[at]!.ticks);
    place.textContent = `Mesure ${note.measure + 1} sur ${measures.length}, note ${at + 1} sur ${notes.length}`;
  }
  /** Garde l'ancienne version, pour pouvoir annuler. */
  function change(next: Tune, select = at): void {
    stopListening();
    past.push({ tune, at });
    tune = next;
    at = Math.min(select, tune.notes.length - 1);
    keepDraft(tune);
    say();
    build();
  }
  /** Retouche la note choisie. Une retouche impossible ne change rien, et le dit. */
  function edit(notes: Tune["notes"], select = at, sound = true): void {
    if (notes === tune.notes) return say(tune.notes[at]!.tick <= earliest(tune) ? "Elle ne peut pas commencer plus tôt." : "Il n'y a pas la place. Raccourcis ou efface d'abord une note voisine.", true);
    change({ ...tune, notes }, select);
    if (sound) sing();
  }
  function undo(): void {
    const last = past.pop();
    if (!last) return;
    stopListening();
    ({ tune, at } = last);
    keepDraft(tune);
    refreshForm();
    say();
    build();
  }
  function remove(): void {
    if (tune.notes.length === 1) return say("C'est la seule note : change-la plutôt.", true);
    edit(erase(tune.notes, at), Math.max(0, at - 1), false);
  }
  function select(i: number): void {
    stopListening();
    at = Math.min(tune.notes.length - 1, Math.max(0, i));
    say();
    show();
    sing();
  }

  // Ce qu'on entend : la note choisie, un instant ; ou l'instrument du joueur.
  let ghost: { readonly breath: number; readonly pitch: number; readonly until: number } | undefined;
  let ghosts = 2_000_000;
  /** Au micro, l'instrument du jeu se tait : la note vient de l'orchestre. Jusqu'à `deafUntil`, c'est peut-être elle que le micro entend. */
  let hint: BandHandle | undefined;
  let deafUntil = 0;
  function sing(): void {
    const { midi: pitch } = timeline.notes[at]!;
    const now = app.audio.clock();
    ghost = { breath: ++ghosts, pitch, until: now + HINT };
    if (!app.real) return;
    hint?.stop();
    hint = app.audio.startTake({ sounds: [{ at: 0, breath: ghosts, pitch }, { at: HINT, breath: 0, pitch }], zero: now + 0.02 });
    deafUntil = ghost.until + app.real.lag + ECHO;
  }
  /** Le joueur a posé de nouveaux doigts ici : ceux qui restaient de l'écran d'avant ne comptent pas. */
  let ready = app.hands.keys.size === 0;
  let gesture: { readonly breath: number; readonly pitch: number; readonly at: number } | undefined;
  const sounding = freePlay(app, { gesture: (_, breath, pitch) => {
    ghost = undefined;
    if (app.hands.keys.size === 0 && !breath) ready = true;
    gesture = ready && breath && !playing ? { breath, pitch, at: Math.max(app.audio.clock(), deafUntil) } : undefined;
  } });

  let asked = 0;
  async function listen(): Promise<void> {
    if (playing) return stopListening();
    const mine = ++asked;
    void app.audio.unlock();
    if (!(await app.openMusic(tune))) return app.show(lostMusic(tune.recording!, (a) => editScreen(a, tune, { ...editing, at, past })));
    if (mine !== asked || !el.isConnected) return;
    ghost = undefined;
    const { score } = timeline;
    // La première note s'écoute avec l'introduction de l'orchestre. Sur un enregistrement, une mesure suffit.
    const bar = score.notes[at]!.measure;
    const fromTick = at > 0 ? score.measures[bar]!.tick : isRecorded(tune) ? score.measures[Math.max(0, bar - 1)]!.tick : 0;
    const startAt = app.audio.clock() + 0.12;
    playing = {
      zero: startAt - timeline.seconds(fromTick), back: at,
      band: app.audio.startBand({ timeline, fromTick, toTick: score.ticks, startAt, countInBeats: 0, melody: true, metronome: false }),
    };
    listenButton.firstElementChild!.textContent = "Arrêter";
  }
  function stopListening(): void {
    asked++;
    playing?.band.stop();
    playing = undefined;
    listenButton.firstElementChild!.textContent = "Écouter";
  }
  function keep(): void {
    try {
      const done = tuneSong(tune);
      if (!addSong(done)) return say("Il n'y a plus de place dans ce navigateur. Retire un morceau dans « Mes partitions », puis réessaie.", true);
      if (editing.replaces && editing.replaces !== done.id) removeSong(editing.replaces);
      keepDraft(undefined);
      app.audio.effect("valider");
      chooseSong(done.id);
      app.show(homeScreen);
    } catch (e) {
      say(e instanceof SheetError ? e.message : "Ce morceau n'a pas pu être gardé.", true);
    }
  }
  const leave = (): void => { app.audio.effect("retour"); app.show(origin(tune)); };
  const again = (): void => { const bar = Math.max(0, Math.floor(tune.notes[at]!.tick / (tune.beats * TICKS))); app.show((a) => recordScreen(a, tune, bar, { ...editing, at, past })); };

  /** Un bouton rend le clavier à l'instrument dès qu'il a servi. */
  const act = (text: string, label: string, run: () => void, round = true): HTMLButtonElement => {
    const b = h("button", { type: "button", class: round ? "rond" : "lien", title: label, ...(round ? { aria: { label } } : {}), onclick: () => { b.blur(); run(); } }, text);
    return b;
  };
  const steps = (label: string, less: HTMLElement, more: HTMLElement): HTMLElement => h("div", { class: "pas-a-pas", role: "group", aria: { label } }, h("span", {}, label), less, more);
  const notes = (): Tune["notes"] => tune.notes;
  const pitchBy = (by: number): void => { const midi = notes()[at]!.midi + by; const next = repitch(notes(), at, midi, own); if (next[at]!.midi === notes()[at]!.midi) say(`${app.instrument === "sax" ? "Le sax" : "La trompette"} ne va pas plus loin.`, true); else edit(next); };
  const undoButton = act("Annuler", "Revenir en arrière (Ctrl + Z)", undo, false);
  const listenButton = button("Écouter", () => { listenButton.blur(); void listen(); });

  const title = h("input", { type: "text", class: "champ", maxLength: 60, onkeydown: (e) => { if (e.code === "Enter" || e.code === "Escape") title.blur(); }, oninput: () => { tune = { ...tune, title: title.value }; heading.textContent = title.value || "Ton morceau"; keepDraft(tune); } });
  const style = h("select", { onchange: () => { change({ ...tune, style: STYLES[style.selectedIndex]![0] }); style.blur(); } }, ...STYLES.map(([, text]) => h("option", {}, text)));
  const times = h("select", { onchange: () => { change({ ...tune, times: TIMES[times.selectedIndex]![0] }); times.blur(); } }, ...TIMES.map(([, text]) => h("option", {}, text)));
  const speed = slider("Vitesse", tune.bpm, { min: 40, max: 300, step: 2 }, (v) => `♩\u00a0=\u00a0${v}`, () => {});
  const speedInput = speed.querySelector("input")!;
  speedInput.addEventListener("change", () => change({ ...tune, bpm: speedInput.valueAsNumber }));
  const heading = h("h1", {}, tune.title);
  function refreshForm(): void {
    title.value = tune.title;
    heading.textContent = tune.title || "Ton morceau";
    style.selectedIndex = STYLES.findIndex(([key]) => key === tune.style);
    times.selectedIndex = tune.times - 1;
    speedInput.value = String(tune.bpm);
    speedInput.nextElementSibling!.textContent = `♩\u00a0=\u00a0${tune.bpm}`;
  }

  const el = h("main", { class: "ecran jeu creer" }, stage.canvas,
    h("section", { class: "bord" },
      h("button", { type: "button", class: "rond", aria: { label: "Retour" }, onclick: leave }, "‹"),
      h("div", { class: "titre-jeu" }, heading, place),
      h("nav", {}, listenButton, button("Garder", keep, true))),
    h("div", { class: "etabli" },
      h("section", { aria: { label: "Note choisie" } },
        h("div", { class: "note-choisie" }, act("‹", "Note d'avant (←)", () => select(at - 1)), h("p", { aria: { live: "off" } }, name, length), act("›", "Note d'après (→)", () => select(at + 1))),
        h("div", { class: "gestes" },
          steps("Hauteur", act("−", "Plus grave (↓)", () => pitchBy(-1)), act("+", "Plus aigu (↑)", () => pitchBy(1))),
          steps("Durée", act("−", "Plus courte d'une croche", () => edit(resize(notes(), at, -1))), act("+", "Plus longue d'une croche", () => edit(resize(notes(), at, 1)))),
          steps("Place", act("«", "Plus tôt d'une croche", () => edit(nudge(notes(), at, -1, earliest(tune)))), act("»", "Plus tard d'une croche", () => edit(nudge(notes(), at, 1))))),
        h("div", { class: "gestes" }, act("Effacer la note", "Effacer (Suppr)", remove, false), act("Rejouer à partir d'ici", "Enregistre de nouveau à partir de cette mesure", again, false), undoButton),
        message),
      h("section", { aria: { label: "Le morceau" } },
        h("label", { class: "ligne" }, h("span", {}, "Titre"), title),
        ...(isRecorded(tune) ? [h("label", { class: "ligne" }, h("span", {}, "Décor"), style)] : [
          tune.beats === 4 && h("label", { class: "ligne" }, h("span", {}, "Orchestre"), style),
          h("label", { class: "ligne" }, h("span", {}, "Thème"), times),
          speed]))));

  app.onKey((e, down) => {
    const run = {
      ArrowLeft: () => select(at - 1), ArrowRight: () => select(at + 1), ArrowUp: () => pitchBy(1), ArrowDown: () => pitchBy(-1),
      Delete: remove, Backspace: remove, Enter: () => void listen(), Escape: leave,
    }[e.code] ?? ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" ? undo : undefined);
    // Un bouton choisi au clavier garde sa touche Entrée ; un réglage garde ses flèches.
    if (!run || (e.target instanceof HTMLButtonElement && e.code === "Enter") || ((e.target instanceof HTMLSelectElement || e.target instanceof HTMLInputElement) && e.code !== "Escape")) return false;
    if (down && (!e.repeat || /^Arrow/.test(e.code))) run();
    return true;
  });
  // On clique aussi sur la note elle-même : la plus proche du pointeur.
  stage.canvas.addEventListener("pointerdown", (e) => {
    const t = stage.timeAt(e.clientX, e.clientY);
    if (t === undefined) return;
    const { notes: all } = timeline;
    select(all.reduce((best, n) => (Math.abs(n.start - t) < Math.abs(all[best]!.start - t) ? n.index : best), 0));
  });
  refreshForm();
  say();
  build();
  time = timeline.notes[at]!.start;

  let lastFrame = Infinity;
  const stop = everyFrame((frameMs) => {
    const dt = Math.min(0.1, Math.max(0, frameMs - lastFrame) / 1000);
    lastFrame = frameMs;
    const { notes: all } = timeline;
    if (playing) {
      time = app.audio.shownAt(frameMs) - playing.zero;
      const now = Math.max(0, all.findLastIndex((n) => n.start <= time + 0.02));
      if (now !== at) { at = now; show(); }
      if (time > timeline.duration + 0.8) { at = playing.back; stopListening(); show(); }
    } else {
      const target = all[at]!.start;
      time = app.reduced || Math.abs(target - time) < 0.002 ? target : time + (target - time) * (1 - Math.exp(-dt * 12));
    }
    let blows = false;
    if (ghost && app.audio.clock() < ghost.until) app.audio.play({ breath: ghost.breath, pitch: ghost.pitch });
    else if (playing) app.audio.play({ breath: 0, pitch: app.hands.state.pitch });
    else { ghost = undefined; blows = sounding() !== undefined; }
    // La bonne note, jouée et tenue un instant, prend la place de celle qui est choisie.
    if (gesture && app.audio.clock() - gesture.at > (app.real ? SURE_AT_MICRO : SURE)) {
      const { pitch } = gesture;
      gesture = undefined;
      if (!playing && pitch !== timeline.notes[at]!.midi) edit(repitch(tune.notes, at, kept(pitch), own), at, false);
    }
    const note = timeline.notes[at]!;
    const sings = !!playing && time >= note.start && time < note.end;
    const hands = playing || !blows ? { keys: app.fingering(note.midi), state: { breath: sings ? 1 : 0, pitch: note.midi } } : app.hands;
    stage.draw({
      ...nothing, timeline, time, beat: timeline.beat(time), hands, blowing: blows || sings || !!ghost, sounding: { breath: 1, pitch: hands.state.pitch },
      right: true, next: at, target: at, options: { mode: "entrainer" },
    }, { playAt: 0.44 });
  });
  return { el, destroy: () => { stop(); stopListening(); hint?.stop(); stage.destroy(); } };
}
