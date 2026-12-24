/** « Mes partitions » : ouvrir un fichier MusicXML, choisir le style et la vitesse, écouter, puis l'ajouter aux morceaux. */
import { readMusicXml, SheetError, type Sheet } from "../core/musicxml";
import { compileScore, makeTimeline, type SongSource } from "../core/notation";
import { firstChoice, MOST_TIMES, onlyBand, saysNothing, songFromSheet, type SheetChoice, type Style, type Written } from "../core/sheetSong";
import type { App, Screen } from "./app";
import { h } from "./dom";
import { exampleSheet } from "./exampleSheet";
import { chooseSong, homeScreen } from "./home";
import { addSong, mySongs, removeSong } from "./library";
import { choice as button, minutes, slider } from "./parts";
import { createPreview } from "./preview";
import { openSheet } from "./sheetFile";
import { backdrop, themeNamed, wear } from "./themes";

const STYLES: readonly (readonly [Style, string])[] = [
  ["swing", "Swing"], ["bossa", "Bossa"], ["manouche", "Manouche"], ["nouvelle-orleans", "Nouvelle-Orléans"],
  ["ragtime", "Ragtime"], ["soul", "Soul"], ["funk", "Funk"], ["house", "House"],
];
const WRITTEN: readonly (readonly [Written, string])[] = [
  ["mib", "Sax alto, en mi♭"], ["do", "Piano, chant ou flûte, en do"], ["sib", "Sax ténor ou trompette, en si♭"],
];
const about = (song: SongSource): string => `${song.level}. ${minutes(makeTimeline(compileScore(song), 1).duration)}.`;

export function sheetsScreen(app: App): Screen {
  const preview = createPreview(app);
  const theme = themeNamed("partition-swing");
  const message = h("p", { class: "consigne", aria: { live: "polite" } });
  const work = h("section", { class: "fiche partitions" });
  const say = (text: string, bad = false): void => { message.textContent = text; message.classList.toggle("alerte", bad); };

  async function open(file: File | undefined): Promise<void> {
    if (!file) return;
    preview.stop();
    try {
      const sheet = readMusicXml(await openSheet(await file.arrayBuffer()));
      const first = firstChoice(sheet, file.name);
      songFromSheet(sheet, first);
      say(`« ${file.name} » est lue.`);
      showForm(sheet, first);
    } catch (e) {
      if (!(e instanceof SheetError)) console.warn(e);
      say(e instanceof SheetError ? e.message : "Cette partition n'a pas pu être lue. Exporte-la à nouveau en MusicXML.", true);
    }
  }

  function openExample(): void {
    const sheet = readMusicXml(exampleSheet());
    say("Un exemple : le thème des Saints. Change l'orchestre, écoute, puis ajoute-le.");
    showForm(sheet, firstChoice(sheet));
  }

  /** Les réglages de la partition qu'on vient d'ouvrir. */
  function showForm(sheet: Sheet, first: SheetChoice): void {
    let now = first;
    let song = songFromSheet(sheet, now);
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
        song = songFromSheet(sheet, { ...now, ...patch });
        now = { ...now, ...patch };
      } catch (e) {
        say(e instanceof SheetError ? e.message : "Cette partie n'a pas pu être lue.", true);
        return;
      }
      writtenRow.hidden = !saysNothing(sheet.parts[now.part]!);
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
    /** Une rangée de boutons dont un seul est choisi. */
    function pick<K extends "style" | "times">(label: string, key: K, options: readonly (readonly [SheetChoice[K], string])[]): HTMLElement {
      const buttons = options.map(([value, name]) => h("button", {
        type: "button", class: "mode", aria: { pressed: String(value === now[key]) },
        onclick: () => { change({ [key]: value }); buttons.forEach((b, k) => b.setAttribute("aria-pressed", String(options[k]![0] === now[key]))); },
      }, h("b", {}, name)));
      return h("div", { class: "disposition", role: "group", aria: { label } }, h("span", {}, label), h("div", {}, ...buttons));
    }
    work.replaceChildren(
      h("h2", {}, "Ta partition"),
      h("label", { class: "ligne" }, h("span", {}, "Titre"), title),
      ...(sheet.parts.length > 1 ? [h("label", { class: "ligne" }, h("span", {}, "Partie à jouer"), parts)] : []),
      writtenRow,
      onlyBand(sheet) ? h("div", { class: "disposition" }, h("span", {}, "Orchestre"), h("b", {}, onlyBand(sheet))) : pick("Orchestre", "style", STYLES),
      pick("Thème", "times", Array.from({ length: MOST_TIMES }, (_, i) => [i + 1, `${i + 1} fois`] as const)),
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
      h("p", {}, "Rien pour l'instant. Dépose une partition : le jeu te fait un orchestre et te montre les touches."),
      h("div", { class: "modes" }, button("Essayer avec un exemple", openExample, true)),
    ] : mine.map((song) => {
      let sure = false;
      const remove = button("Retirer", () => {
        if (!sure) { sure = true; remove.firstElementChild!.textContent = "Retirer pour de bon"; return; }
        removeSong(song.id);
        showList();
      });
      return h("div", { class: "ligne" }, h("span", {}, h("b", {}, song.title), h("small", {}, ` ${about(song)}`)),
        button("Jouer", () => { app.audio.effect("valider"); chooseSong(song.id); app.show(homeScreen); }, true), remove);
    })));
  }

  const input = h("input", { type: "file", accept: ".musicxml,.mxl,.xml", onchange: () => { void open(input.files?.[0]); input.value = ""; } });
  const drop = h("label", { class: "depot" }, input, h("b", {}, "Dépose ta partition ici"), h("span", {}, "ou clique pour choisir un fichier .musicxml, .mxl ou .xml"));
  const el = h("main", {
    class: "ecran page",
    ondragover: (e) => { e.preventDefault(); drop.classList.add("vise"); },
    ondragleave: () => drop.classList.remove("vise"),
    ondrop: (e) => { e.preventDefault(); drop.classList.remove("vise"); void open(e.dataTransfer?.files[0]); },
  }, backdrop(theme),
  h("header", { class: "entete" }, h("h1", {}, "Mes partitions"),
    h("nav", {}, h("button", { type: "button", class: "lien", onclick: () => app.show(homeScreen) }, "Retour"))),
  h("div", { class: "colonnes" },
    h("section", { class: "fiche" }, h("h2", {}, "Ajouter une partition"), drop, message,
      h("h2", {}, "Comment avoir le fichier"),
      h("p", {}, h("b", {}, "Elle est dans MuseScore"), " (gratuit). Fichier, Exporter, MusicXML."),
      h("p", {}, h("b", {}, "Elle est sur papier ou en PDF."), " Photographie-la avec une application comme PlayScore 2 (payante), puis exporte-la en MusicXML."),
      h("p", { class: "credit" }, "Elle reste dans ce navigateur : rien n'est envoyé sur internet.")),
    work));
  wear(el, theme);
  showList();
  return { el, destroy: () => preview.stop() };
}
