/** « Ta musique » : on dépose une chanson, le jeu l'écoute et en écrit l'air ; on joue par-dessus. */
import { hear } from "../audio/music";
import { knowsChords } from "../core/chorus";
import { listen, NoMusic } from "../core/listen";
import { compileScore, type SongSource } from "../core/notation";
import { firstWish, recordedTune, type Amount, type Listening, type RecordedTune, type Wish } from "../core/recorded";
import { fingerprint, type Recording } from "../core/recording";
import { LONGEST_MUSIC, tuneSong } from "../core/tune";
import type { Work } from "../core/work";
import type { App, Screen } from "./app";
import { createScreen, editScreen, recordScreen } from "./create";
import { h } from "./dom";
import { chooseSong, homeScreen } from "./home";
import { addSong, mySongs, tidyMusics } from "./library";
import { keepMusic } from "./musicFiles";
import { choice as button, minutes, picker } from "./parts";
import { createPreview } from "./preview";
import { about, sheetsScreen, songLine, STYLES } from "./sheets";
import { backdrop, themeNamed, wear } from "./themes";
import { titleScreen } from "./title";

const AMOUNTS: readonly (readonly [Amount, string])[] = [["peu", "Peu"], ["moyen", "Moyen"], ["toutes", "Toutes"]];
const METERS = [[4, "4 temps"], [3, "3 temps, comme une valse"]] as const;
/** Un fichier plus lourd remplirait la mémoire. */
const HEAVIEST = 200_000_000;
/** Temps de calcul entre deux images, en millisecondes. */
const SLICE_MS = 24;
export const isMusicFile = ({ name, type }: File): boolean =>
  /\.(mp3|m4a|aac|ogg|oga|opus|flac|wav|aiff?|weba|webm|mp4)$/i.test(name) || (type.startsWith("audio/") && !/midi?$/.test(type));

/** Avance un long calcul par petites tranches : la page reste vivante, même dans un onglet caché. Rien si on n'en veut plus. */
async function slowly<T>(work: Work<T>, onProgress: (ratio: number) => void, wanted: () => boolean): Promise<T | undefined> {
  while (wanted()) {
    const until = performance.now() + SLICE_MS;
    do {
      const step = work.next();
      if (step.done) return step.value;
      onProgress(step.value);
    } while (performance.now() < until);
    await new Promise<void>((ok) => {
      const { port1, port2 } = new MessageChannel();
      port1.onmessage = () => { port1.close(); ok(); };
      port2.postMessage(0);
    });
  }
  return undefined;
}

/** La durée que le fichier annonce, avant de le lire en entier ; 0 si on ne sait pas. */
function lengthOf(file: File): Promise<number> {
  const address = URL.createObjectURL(file);
  const sound = new Audio();
  return new Promise<number>((ok) => {
    sound.onloadedmetadata = () => ok(Number.isFinite(sound.duration) ? sound.duration : 0);
    sound.onerror = () => ok(0);
    setTimeout(() => ok(0), 4000);
    sound.src = address;
  }).finally(() => URL.revokeObjectURL(address));
}

interface Asked {
  /** Un fichier déjà déposé ailleurs. */
  readonly file?: File;
  /** Un morceau dont ce navigateur n'a pas, ou plus, la musique ; et où aller une fois qu'il l'a. */
  readonly lost?: { readonly recording: Recording; readonly then: (app: App) => Screen };
  /** On revient aux réglages d'une musique qu'on vient d'écouter. */
  readonly again?: string;
}
/** La dernière musique écoutée : on y revient sans attendre. */
let last: { readonly heard: Listening; readonly file: Pick<Recording, "id" | "file">; readonly bytes: ArrayBuffer; readonly wish: Wish } | undefined;
export const lostMusic = (recording: Recording, then: (app: App) => Screen) => (app: App): Screen => musicScreen(app, { lost: { recording, then } });

export function musicScreen(app: App, { file: first, lost, again }: Asked = {}): Screen {
  const preview = createPreview(app);
  const message = h("p", { class: "consigne", aria: { live: "polite" } });
  const work = h("section", { class: "fiche partitions" });
  const say = (text: string, bad = false): void => { message.textContent = text; message.classList.toggle("alerte", bad); };
  /** Un nouveau fichier, ou un autre écran, arrête l'écoute en cours. */
  let turn = 0;

  async function open(file: File | undefined): Promise<void> {
    if (!file) return;
    if (!isMusicFile(file)) return app.show((a) => sheetsScreen(a, file));
    const mine = ++turn;
    const wanted = (): boolean => mine === turn;
    preview.stop();
    showList();
    const long = (seconds: number): void => say(`Ce fichier dure ${minutes(seconds)}. Le jeu s'arrête à ${LONGEST_MUSIC / 60} minutes.`, true);
    if (file.size > HEAVIEST) return say("Ce fichier est trop lourd. Essaie en .mp3.", true);
    say(`J'ouvre « ${file.name} »…`);
    try {
      const announced = await lengthOf(file);
      if (!wanted()) return;
      if (announced > LONGEST_MUSIC) return long(announced);
      const bytes = await file.arrayBuffer();
      const id = fingerprint(new Uint8Array(bytes));
      if (lost) {
        if (id !== lost.recording.id) return say(`« ${file.name} » n'est pas le fichier d'origine : les notes tomberaient à côté. Il me faut exactement « ${lost.recording.file} ».`, true);
        await keepMusic(id, bytes);
        const ready = await app.openMusic(lost);
        if (!wanted()) return;
        if (ready) return app.show(lost.then);
        throw new Error("musique illisible");
      }
      const { left, right } = await hear(bytes.slice(0));
      if (!wanted()) return;
      const bar = h("progress", { max: 1, value: 0, aria: { label: "J'écoute ta musique" } });
      const percent = h("b", {}, "0 %");
      work.replaceChildren(h("h2", {}, "J'écoute ta musique"), h("p", {}, "Je cherche les temps, l'air et les accords. ", percent), bar);
      const heard = await slowly(listen(left, right), (ratio) => { bar.value = ratio; percent.textContent = `${Math.floor(ratio * 100)} %`; }, wanted);
      if (!heard) return;
      if (heard.seconds > LONGEST_MUSIC) { showList(); return long(heard.seconds); }
      await app.audio.openMusic(id, bytes.slice(0));
      if (!wanted()) return;
      say(`« ${file.name} » est écouté.`);
      last = { heard, file: { id, file: file.name }, bytes, wish: firstWish(heard, file.name) };
      showForm(last);
    } catch (e) {
      if (!wanted()) return;
      if (!(e instanceof NoMusic)) console.warn(e);
      showList();
      say(e instanceof NoMusic ? e.message : "Ton navigateur ne sait pas lire ce fichier. Essaie en .mp3 ou en .wav.", true);
    }
  }

  /** Ce que le jeu a entendu, et ce que le joueur peut changer. */
  function showForm({ heard, file, bytes, wish }: NonNullable<typeof last>): void {
    let now = wish;
    let tune!: RecordedTune;
    let song!: SongSource;
    let playing = false;
    const summary = h("p", { class: "resume" });
    const listenButton = button("Écouter", () => { playing = !playing; play(); });
    function play(): void {
      listenButton.firstElementChild!.textContent = playing ? "Arrêter" : "Écouter";
      if (playing) preview.play({ ...song, preview: { from: song.preview.from, to: Infinity } }, true, true); else preview.stop();
    }
    function change(patch: Partial<Wish>): void {
      now = { ...now, ...patch };
      last = { heard, file, bytes, wish: now };
      tune = recordedTune(heard, now, file, app.instrument) as RecordedTune;
      song = tuneSong(tune);
      const { measures, notes } = compileScore(song);
      summary.textContent = `${about(song)} ${measures.length} mesures, ${notes.length} notes${knowsChords(song) ? ", et les accords pour improviser" : ""}.`;
      if (playing) play();
    }
    /** Le fichier se garde seulement quand le morceau sert à quelque chose. */
    const keep = async (then: () => void): Promise<void> => {
      preview.stop();
      app.audio.effect("valider");
      await keepMusic(file.id, bytes);
      then();
    };
    const step = (text: string, label: string, by: number): HTMLButtonElement => {
      const b = h("button", { type: "button", class: "rond", title: label, aria: { label }, onclick: () => { b.blur(); change({ shift: now.shift + by }); } }, text);
      return b;
    };
    const title = h("input", { type: "text", class: "champ", maxLength: 60, value: now.title, oninput: () => change({ title: title.value }) });
    const style = h("select", { onchange: () => { change({ style: STYLES[style.selectedIndex]![0] }); style.blur(); } }, ...STYLES.map(([key, name]) => h("option", { selected: key === now.style }, name)));
    change({});
    const speed = (pace: Wish["pace"]): string => `♩\u00a0=\u00a0${Math.round(tune.bpm * pace)}`;
    work.replaceChildren(
      h("h2", {}, "Ta partition"),
      h("label", { class: "ligne" }, h("span", {}, "Titre"), title),
      picker("Notes à jouer", AMOUNTS, () => now.amount, (amount) => change({ amount })),
      picker("Vitesse", ([0.5, 1, 2] as const).map((pace) => [pace, speed(pace)] as const), () => now.pace, (pace) => change({ pace })),
      picker("Mesure", METERS, () => now.beats, (beats) => change({ beats })),
      h("div", { class: "disposition" }, h("span", {}, "Premier temps"),
        h("div", { class: "pas-a-pas", role: "group", aria: { label: "Premier temps" } }, step("‹", "Un demi-temps plus tôt", -1), step("›", "Un demi-temps plus tard", 1), h("small", {}, "Le clic le plus fort doit tomber sur le premier temps."))),
      h("label", { class: "ligne" }, h("span", {}, "Décor"), style),
      summary,
      h("div", { class: "modes" }, button("Ajouter au jeu", () => void keep(() => {
        if (!addSong(song)) return say("Il n'y a plus de place dans ce navigateur. Retire un morceau, puis réessaie.", true);
        chooseSong(song.id);
        app.show(homeScreen);
      }), true), listenButton, button("Annuler", () => { preview.stop(); say(""); showList(); })),
      h("p", { class: "autrement" }, "L'air n'est pas le bon ?",
        h("button", { type: "button", class: "lien", onclick: () => void keep(() => app.show((a) => editScreen(a, tune))) }, "Corriger les notes"),
        h("button", { type: "button", class: "lien", onclick: () => void keep(() => app.show((a) => recordScreen(a, { ...tune, notes: [] }))) }, "Le jouer moi-même")));
  }

  /** Les musiques déjà ajoutées. */
  function showList(): void {
    const mine = mySongs().filter((s) => s.recording);
    work.replaceChildren(h("h2", {}, "Tes musiques"), ...(mine.length === 0 ? [
      h("p", {}, "Rien pour l'instant. Dépose une chanson : le jeu trouve ses temps et son air, et t'écrit la partition. Toi, tu joues par-dessus."),
    ] : mine.map((song) => songLine(app, song, say, showList))));
  }

  const input = h("input", { type: "file", accept: "audio/*,.mp3,.m4a,.aac,.ogg,.opus,.flac,.wav,.webm,.mp4", onchange: () => { void open(input.files?.[0]); input.value = ""; } });
  const drop = h("label", { class: "depot" }, input, h("b", {}, lost ? `Dépose « ${lost.recording.file} » ici` : "Dépose ta musique ici"), h("span", {}, "ou clique pour choisir un fichier .mp3, .m4a, .ogg, .flac ou .wav"));
  const el = h("main", {
    class: "ecran page",
    ondragover: (e) => { e.preventDefault(); drop.classList.add("vise"); },
    ondragleave: () => drop.classList.remove("vise"),
    ondrop: (e) => { e.preventDefault(); drop.classList.remove("vise"); void open(e.dataTransfer?.files[0]); },
  }, backdrop(themeNamed("partition-house")),
  h("header", { class: "entete" }, h("h1", {}, "Ta musique"),
    h("nav", {}, h("button", { type: "button", class: "lien", onclick: () => app.show(titleScreen) }, "Retour"))),
  h("div", { class: "colonnes" },
    h("section", { class: "fiche" }, h("h2", {}, lost ? "Il me faut ta musique" : "Jouer sur une chanson"), drop, message,
      h("h2", {}, "Ce qui marche le mieux"),
      h("p", {}, h("b", {}, "Un air bien devant."), " Un chanteur, un sax ou un violon qu'on entend mieux que le reste."),
      h("p", {}, h("b", {}, "Un rythme net."), " Une batterie ou une basse aide le jeu à trouver les temps."),
      h("p", {}, h("b", {}, "Le jeu se trompe ?"), " Corrige les notes, ou joue l'air toi-même sur ta musique : il écrit ce que tu joues. Il trouve aussi les accords à l'oreille, avec quelques erreurs."),
      h("p", {}, h("b", {}, "Tu n'as pas la chanson ?"), " Joue l'air sans elle : ", h("button", { type: "button", class: "lien", onclick: () => app.show(createScreen) }, "Créer")),
      h("p", { class: "credit" }, "Ta musique reste dans ce navigateur : rien n'est envoyé sur internet.")),
    work));
  wear(el, themeNamed("partition-house"));
  showList();
  if (lost) say("Ce navigateur n'a pas la musique de ce morceau, ou ne l'a plus. Redonne-lui le même fichier.");
  else void tidyMusics();
  if (first) void open(first);
  else if (again !== undefined && last?.file.id === again) { showForm(last); void app.openMusic(tuneSong(recordedTune(last.heard, last.wish, last.file, app.instrument))); }
  return { el, destroy: () => { turn++; preview.stop(); } };
}
