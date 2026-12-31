/** « Mes partitions » : ouvrir un fichier MusicXML, choisir le style et la vitesse, écouter, puis l'ajouter aux morceaux. */
import { factsOf } from "../core/effort";
import { readMusicXml, SheetError, type Sheet } from "../core/musicxml";
import { compileScore, type SongSource } from "../core/notation";
import { firstChoice, MOST_TIMES, onlyBand, saysNothing, songFromSheet, type SheetChoice, type Style, type Written } from "../core/sheetSong";
import { openTuneFile, readTune, tuneFile, tuneFileName, type Tune } from "../core/tune";
import type { App, Screen } from "./app";
import { createScreen, editScreen } from "./create";
import { download, h } from "./dom";
import { exampleSheet } from "./exampleSheet";
import { chooseSong, homeScreen } from "./home";
import { addSong, mySongs, removeSong } from "./library";
import { isMusicFile, musicScreen } from "./music";
import { choice as button, minutes, picker, slider } from "./parts";
import { createPreview } from "./preview";
import { openSheet } from "./sheetFile";
import { backdrop, themeNamed, wear } from "./themes";
import { titleScreen } from "./title";

export const STYLES: readonly (readonly [Style, string])[] = [
  ["swing", "Swing"], ["bossa", "Bossa"], ["manouche", "Manouche"], ["nouvelle-orleans", "Nouvelle-Orléans"],
  ["ragtime", "Ragtime"], ["soul", "Soul"], ["funk", "Funk"], ["house", "House"],
];
export const TIMES = Array.from({ length: MOST_TIMES }, (_, i) => [i + 1, `${i + 1} fois`] as const);
const WRITTEN: readonly (readonly [Written, string])[] = [
  ["mib", "Sax alto, en mi♭"], ["do", "Piano, chant ou flûte, en do"], ["sib", "Sax ténor ou trompette, en si♭"],
];
/** Un morceau créé dans le jeu ne pèse que quelques dizaines de kilo-octets. */
const HEAVIEST = 2_000_000;
export const about = (song: SongSource): string => `${song.level}. ${minutes(factsOf(song).seconds)}.`;

/** Un morceau du joueur, et ce qu'on peut en faire. */
export function songLine(app: App, song: SongSource, say: (text: string) => void, onGone: () => void): HTMLElement {
  const tune = readTune(song.tune);
  /** Enregistre le morceau dans un fichier, à envoyer comme on veut. */
  function share(tune: Tune): void {
    const name = tuneFileName(tune);
    download(new Blob([tuneFile(tune)], { type: "application/json" }), name);
    say(`« ${name} » est dans tes téléchargements. Envoie-le à un ami : il le dépose dans « Mes partitions ».${tune.recording ? ` Ta musique n'est pas dedans : il lui faudra le même fichier, « ${tune.recording.file} ».` : ""}`);
  }
  let sure = false;
  const remove = button("Retirer", () => {
    if (!sure) { sure = true; remove.firstElementChild!.textContent = "Retirer pour de bon"; return; }
    removeSong(song.id);
    onGone();
  });
  return h("div", { class: "ligne" }, h("span", {}, h("b", {}, song.title), h("small", {}, ` ${about(song)}`)),
    h("div", { class: "modes" }, button("Jouer", () => { app.audio.effect("valider"); chooseSong(song.id); app.show(homeScreen); }, true),
      ...(tune ? [button("Retoucher", () => app.show((a) => editScreen(a, tune, { replaces: song.id }))), button("Partager", () => share(tune))] : []), remove));
}

/** `file` : un fichier déposé sur un autre écran. */
export function sheetsScreen(app: App, file?: File): Screen {
  const preview = createPreview(app);
  const theme = themeNamed("partition-swing");
  const message = h("p", { class: "consigne", aria: { live: "polite" } });
  const work = h("section", { class: "fiche partitions" });
  const say = (text: string, bad = false): void => { message.textContent = text; message.classList.toggle("alerte", bad); };

  async function open(file: File | undefined): Promise<void> {
    if (!file) return;
    preview.stop();
    if (isMusicFile(file)) return app.show((a) => musicScreen(a, { file }));
    if (/\.saxhero$/i.test(file.name)) {
      const tune = file.size < HEAVIEST ? openTuneFile(await file.text()) : undefined;
      if (!tune) return say("Ce morceau est abîmé, ou il vient d'une version plus récente du jeu. Demande à ton ami de le partager à nouveau.", true);
      app.audio.effect("valider");
      return app.show((a) => editScreen(a, tune));
    }
    try {
      const sheet = await openSheet(file);
      const first = firstChoice(sheet, file.name, app.instrument);
      songFromSheet(sheet, first, app.instrument);
      // Un fichier MIDI ne dit pas où est l'air : le jeu devine, et peut se tromper.
      say(`« ${file.name} » est lu.${sheet.concert && sheet.parts.length > 1 ? " Si ce n'est pas le bon air, change la partie à jouer." : ""}`);
      showForm(sheet, first);
    } catch (e) {
      if (!(e instanceof SheetError)) console.warn(e);
      say(e instanceof SheetError ? e.message : "Cette partition n'a pas pu être lue. Exporte-la à nouveau en MusicXML.", true);
    }
  }

  function openExample(): void {
    const sheet = readMusicXml(exampleSheet());
    say("Un exemple : le thème des Saints. Change l'orchestre, écoute, puis ajoute-le.");
    showForm(sheet, firstChoice(sheet, "", app.instrument));
  }

  /** Les réglages de la partition qu'on vient d'ouvrir. */
  function showForm(sheet: Sheet, first: SheetChoice): void {
    let now = first;
    let song = songFromSheet(sheet, now, app.instrument);
    let playing = false;
    const summary = h("p", { class: "resume" });
    const listen = button("Écouter", () => { playing = !playing; hear(); });
    function hear(): void {
      listen.firstElementChild!.textContent = playing ? "Arrêter" : "Écouter";
      // Le début est léger : on écoute à partir de l'endroit où tout l'orchestre joue, jusqu'à la fin.
      const full = song.arrangement!.split("|").findIndex((bar) => bar.includes("groove")) + 1;
      if (playing) preview.play({ ...song, preview: { from: Math.max(1, full), to: Infinity } }, true); else preview.stop();
    }
    function change(patch: Partial<SheetChoice>): void {
      try {
        song = songFromSheet(sheet, { ...now, ...patch }, app.instrument);
        now = { ...now, ...patch };
      } catch (e) {
        say(e instanceof SheetError ? e.message : "Cette partie n'a pas pu être lue.", true);
        return;
      }
      writtenRow.hidden = !saysNothing(sheet, now.part);
      const score = compileScore(song);
      summary.textContent = `${about(song)} ${score.measures.length} mesures, ${score.notes.length} notes.`;
      if (playing) hear();
    }
    const title = h("input", { type: "text", class: "champ", maxLength: 60, value: now.title, oninput: () => change({ title: title.value }) });
    const parts = h("select", { onchange: () => { change({ part: parts.selectedIndex }); parts.blur(); } },
      ...sheet.parts.map((p, i) => h("option", { selected: i === now.part }, `${p.name}, ${p.notes.length} notes`)));
    const written = h("select", { onchange: () => { change({ written: WRITTEN[written.selectedIndex]![0] }); written.blur(); } },
      ...WRITTEN.map(([key, name]) => h("option", { selected: key === now.written }, name)));
    const writtenRow = h("label", { class: "ligne" }, h("span", {}, "Écrite pour"), written);
    work.replaceChildren(
      h("h2", {}, "Ta partition"),
      h("label", { class: "ligne" }, h("span", {}, "Titre"), title),
      ...(sheet.parts.length > 1 ? [h("label", { class: "ligne" }, h("span", {}, "Partie à jouer"), parts)] : []),
      writtenRow,
      onlyBand(sheet) ? h("div", { class: "disposition" }, h("span", {}, "Orchestre"), h("b", {}, onlyBand(sheet))) : picker("Orchestre", STYLES, () => now.style, (style) => change({ style })),
      picker("Thème", TIMES, () => now.times, (times) => change({ times })),
      slider("Vitesse", now.bpm, { min: 40, max: 320, step: 1 }, (v) => `♩\u00a0=\u00a0${v}`, (bpm) => change({ bpm })),
      summary,
      h("div", { class: "modes" }, button("Ajouter au jeu", () => {
        if (!addSong(song)) return say("Il n'y a plus de place dans ce navigateur. Retire une partition, puis réessaie.", true);
        app.audio.effect("valider");
        chooseSong(song.id);
        app.show(homeScreen);
      }, true), listen, button("Annuler", () => { preview.stop(); say(""); showList(); })));
    change({});
  }

  /** Les partitions déjà ajoutées. */
  function showList(): void {
    const mine = mySongs();
    work.replaceChildren(h("h2", {}, "Tes morceaux"), ...(mine.length === 0 ? [
      h("p", {}, "Rien pour l'instant. Joue ton air, ou dépose une partition : le jeu te fait un orchestre et te montre les touches."),
      h("div", { class: "modes" }, button("Créer un morceau", () => app.show(createScreen), true), button("Essayer avec un exemple", openExample)),
    ] : mine.map((song) => songLine(app, song, say, showList))));
  }

  const input = h("input", { type: "file", accept: ".musicxml,.mxl,.xml,.mid,.midi,.kar,.rmi,.saxhero,.mp3,.m4a,.ogg,.flac,.wav", onchange: () => { void open(input.files?.[0]); input.value = ""; } });
  const drop = h("label", { class: "depot" }, input, h("b", {}, "Dépose ta partition ici"), h("span", {}, "ou clique pour choisir un fichier .musicxml, .mxl, .xml ou .mid, ou le morceau d'un ami, en .saxhero"));
  const el = h("main", {
    class: "ecran page",
    ondragover: (e) => { e.preventDefault(); drop.classList.add("vise"); },
    ondragleave: () => drop.classList.remove("vise"),
    ondrop: (e) => { e.preventDefault(); drop.classList.remove("vise"); void open(e.dataTransfer?.files[0]); },
  }, backdrop(theme),
  h("header", { class: "entete" }, h("h1", {}, "Mes partitions"),
    h("nav", {}, h("button", { type: "button", class: "lien", onclick: () => app.show(titleScreen) }, "Retour"))),
  h("div", { class: "colonnes" },
    h("section", { class: "fiche" }, h("h2", {}, "Ajouter une partition"), drop, message,
      h("h2", {}, "Comment avoir le fichier"),
      h("p", {}, h("b", {}, "Tu connais l'air."), " Pas besoin de fichier : joue-le, et le jeu écrit les notes. ", h("button", { type: "button", class: "lien", onclick: () => app.show(createScreen) }, "Créer")),
      h("p", {}, h("b", {}, "Tu as la chanson"), " en .mp3 ? Joue dessus : ", h("button", { type: "button", class: "lien", onclick: () => app.show(musicScreen) }, "Ta musique")),
      h("p", {}, h("b", {}, "Elle est dans MuseScore"), " (gratuit). Fichier, Exporter, MusicXML."),
      h("p", {}, h("b", {}, "C'est un fichier MIDI"), " (.mid). Dépose-le tel quel : le jeu y cherche l'air et les accords."),
      h("p", {}, h("b", {}, "Elle est sur papier ou en PDF."), " Photographie-la avec une application comme PlayScore 2 (payante), puis exporte-la en MusicXML."),
      h("p", { class: "credit" }, "Elle reste dans ce navigateur : rien n'est envoyé sur internet.")),
    work));
  wear(el, theme);
  showList();
  void open(file);
  return { el, destroy: () => preview.stop() };
}
