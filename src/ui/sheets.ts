/** « Mes partitions » : ouvrir un fichier MusicXML, choisir le style et la vitesse, écouter, puis l'ajouter aux morceaux. */
import { readMusicXml, SheetError, type Sheet } from "../core/musicxml";
import { compileScore, makeTimeline, type SongSource } from "../core/notation";
import { firstChoice, isWaltz, songFromSheet, type SheetChoice, type Style } from "../core/sheetSong";
import type { App, Screen } from "./app";
import { h } from "./dom";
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

  /** Les réglages de la partition qu'on vient d'ouvrir. */
  function showForm(sheet: Sheet, first: SheetChoice): void {
    let now = first;
    let song = songFromSheet(sheet, now);
    let playing = false;
    const summary = h("p", { class: "resume" });
    const listen = button("Écouter", () => { playing = !playing; hear(); });
    function hear(): void {
      listen.firstElementChild!.textContent = playing ? "Arrêter" : "Écouter";
      if (playing) preview.play(song, true); else preview.stop();
    }
    function change(patch: Partial<SheetChoice>): void {
      now = { ...now, ...patch };
      try {
        song = songFromSheet(sheet, now);
      } catch (e) {
        say(e instanceof SheetError ? e.message : "Cette partie n'a pas pu être lue.", true);
        return;
      }
      const score = compileScore(song);
      summary.textContent = `${about(song)} ${score.measures.length} mesures, ${score.notes.length} notes.`;
      if (playing) hear();
    }
    const title = h("input", { type: "text", class: "champ", maxLength: 60, value: now.title, oninput: () => change({ title: title.value }) });
    const parts = h("select", { onchange: () => { change({ part: parts.selectedIndex }); parts.blur(); } },
      ...sheet.parts.map((p, i) => h("option", { selected: i === now.part }, `${p.name}, ${p.notes.length} notes`)));
    const styles = STYLES.map(([style, name]) => h("button", {
      type: "button", class: "mode", aria: { pressed: String(style === now.style) },
      onclick: () => { change({ style }); styles.forEach((b, k) => b.setAttribute("aria-pressed", String(STYLES[k]![0] === style))); },
    }, h("b", {}, name)));
    work.replaceChildren(
      h("h2", {}, "Ta partition"),
      h("label", { class: "ligne" }, h("span", {}, "Titre"), title),
      ...(sheet.parts.length > 1 ? [h("label", { class: "ligne" }, h("span", {}, "Partie à jouer"), parts)] : []),
      h("div", { class: "disposition", role: "group", aria: { label: "Style de l'orchestre" } }, h("span", {}, "Orchestre"), ...(isWaltz(sheet) ? [h("b", {}, "Valse jazz")] : styles)),
      slider("Vitesse", now.bpm, { min: 40, max: 320, step: 1 }, (v) => `♩ = ${v}`, (bpm) => change({ bpm })),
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
    work.replaceChildren(h("h2", {}, "Tes morceaux"), ...(mine.length === 0 ? [h("p", {}, "Rien pour l'instant. Dépose une partition : le jeu te fait un orchestre et te montre les touches.")] : mine.map((song) => {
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
      h("ol", { class: "marche" },
        h("li", {}, "Prends une partition que tu as : achetée, ou recopiée par toi."),
        h("li", {}, "Ouvre-la dans MuseScore, un logiciel gratuit."),
        h("li", {}, "Fichier, Exporter, MusicXML. Dépose le fichier ici.")),
      h("p", { class: "credit" }, "Elle reste dans ce navigateur : rien n'est envoyé sur internet.")),
    work));
  wear(el, theme);
  showList();
  return { el, destroy: () => preview.stop() };
}
