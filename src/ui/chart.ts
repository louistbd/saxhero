import { drillsIn, type Drill } from "../core/drill";
import { around } from "../core/fullKeyboard";
import { INSTRUMENTS, type InstrumentId } from "../core/instruments";
import { surely } from "../core/judge";
import type { Fingering } from "../core/keys";
import { graspText, seen, weakest } from "../core/mastery";
import { frenchNameOfMidi } from "../core/pitch";
import { drawFingering } from "../render/diagram";
import { PALETTE } from "../render/palette";
import { createSaxRenderer } from "../render/sax";
import { createTrumpetRenderer } from "../render/trumpet";
import { SONGS } from "../songs";
import { freePlay, type App, type Screen } from "./app";
import { createStation } from "./dial";
import { everyFrame, h, surface } from "./dom";
import { keysToTouch } from "./keyboard";
import { createLauncher } from "./launch";
import { fingeringText, pistons, saxBox } from "./parts";
import { barsText } from "./results";
import { createStill, write } from "./still";
import { masteryOf } from "./store";
import { backdrop, themeNamed, wear } from "./themes";
import { titleScreen } from "./title";
import { reviewScreen } from "./review";

const { papier: PAPER, encre: INK } = PALETTE;

/** Les rangées de notes, chacune jusqu'à sa dernière. */
const ROWS: Readonly<Record<InstrumentId, readonly { readonly to: number; readonly title: string }[]>> = {
  sax: [{ to: 73, title: "Sans octave" }, { to: 85, title: "Avec l'octave" }, { to: 90, title: "Clés de paume" }],
  trompette: [{ to: 65, title: "Grave" }, { to: 77, title: "Médium" }, { to: 84, title: "Aigu" }],
};

/** Où travailler chaque note, instrument par instrument : cherché une fois, dans tous les morceaux du jeu. */
const drills = new Map<InstrumentId, ReturnType<typeof drillsIn>>();
/** À chaque fois un autre passage : combien ont déjà servi, pour chaque note. */
const used = new Map<string, number>();
/** Les suivants reviennent trop rarement sur la note. */
const CHOICES = 6;

/** Tablature : toutes les notes de l'instrument, leurs doigtés, ce que le joueur en sait, et l'instrument pour essayer. `first` : la note montrée en arrivant. */
export function chartScreen(app: App, first?: number): Screen {
  app.playFreely();
  const player = INSTRUMENTS[app.instrument];
  const trumpet = player.id === "trompette";
  const mastery = masteryOf(app.way);
  const launcher = createLauncher(app);
  // La note qui échappe le plus est celle qu'on vient travailler.
  let midi = first ?? weakest(mastery) ?? 67;
  let expected: Fingering = app.fingering(midi);
  const view = surface(trumpet ? "trompette-canvas" : "sax-canvas", `${trumpet ? "Trompette : les pistons" : "Saxophone : les clés"} de la note choisie ${trumpet ? "sont montrés" : "sont entourées"}`);
  const changed = createStill();
  const picture = trumpet ? drawTrumpet() : drawSax();
  const station = createStation(app);
  const sounding = freePlay(app, { aim: () => midi });
  const sheet = h("div", { class: "fiche" });
  const heard = h("p", { class: "note-jouee", aria: { live: "off" } });
  const all = Array.from({ length: player.highest - player.lowest + 1 }, (_, i) => player.lowest + i);
  const fullName = (m: number): string => `${frenchNameOfMidi(m)} ${player.registerOf(m)}`;
  const buttons = new Map(all.map((m) => [m, h("button", {
    type: "button", class: frenchNameOfMidi(m).length > 3 || /[♯♭]/.test(frenchNameOfMidi(m)) ? "note alteree" : "note",
    aria: { label: fullName(m), pressed: "false" },
    onclick: () => { midi = m; expected = app.fingering(m); buttons.get(m)!.blur(); show(); },
  }, frenchNameOfMidi(m), part(m))]));
  /** La part réussie, en vert, et le reste en rouge : comme au bilan. */
  function part(m: number): HTMLElement | false {
    const grasp = mastery.get(m);
    if (!seen(grasp)) return false;
    const bar = h("i", { class: "part" });
    bar.style.setProperty("--part", String(grasp.rate));
    return bar;
  }

  /** Le prochain passage où travailler la note choisie. Certaines notes ne sont dans aucun morceau. */
  function drill(): Drill | undefined {
    if (!drills.has(app.instrument)) drills.set(app.instrument, drillsIn(SONGS.map((song) => app.fit(song))));
    const places = (drills.get(app.instrument)!.get(midi) ?? []).slice(0, CHOICES);
    return places[(used.get(`${app.instrument}/${midi}`) ?? 0) % places.length];
  }
  function practise({ song, from, to, times }: Drill): void {
    const key = `${app.instrument}/${midi}`;
    used.set(key, (used.get(key) ?? 0) + 1);
    const back = midi;
    app.menu = { screen: (a) => chartScreen(a, back), name: "Tablature" };
    const about = `Le ${fullName(midi)} revient ${times} fois dans ces mesures.`;
    void launcher.start(SONGS.find((s) => s.id === song.id)!, "entrainer", false, { from, to, ...(times > 1 && { about }) });
  }

  /** Vrai s'il faut redessiner l'instrument. */
  function moved(ready: boolean, pressed: Fingering, blowing: boolean): boolean {
    return changed(ready, [...pressed], [...expected], blowing, [...app.labels.values()], view.width, view.height, devicePixelRatio);
  }
  function drawSax(): (keys: Fingering, blowing: boolean) => void {
    const sax = createSaxRenderer();
    return (pressed, blowing) => {
      // Le souffle vacille dans le pavillon, sauf au calme.
      if (moved(sax.ready, pressed, blowing) || (blowing && !app.calm)) sax.draw(view.begin(), saxBox(view), { pressed, expected, labels: app.labels, blowing, clock: performance.now() / 1000, calm: app.calm });
    };
  }
  function drawTrumpet(): (keys: Fingering, blowing: boolean) => void {
    const instrument = createTrumpetRenderer();
    return (pressed, blowing) => {
      if (!moved(instrument.ready, pressed, blowing)) return;
      const { width, height } = view;
      instrument.draw(view.begin(), { x: width * 0.03, y: height * 0.16, width: width * 0.88, height: height * 0.8 }, { pressed, expected, labels: app.labels, blowing, right: player.gives(pressed, midi) });
    };
  }

  function show(): void {
    buttons.forEach((b, m) => b.setAttribute("aria-pressed", String(m === midi)));
    const place = drill();
    const work = h("div", { class: "travail" },
      h("div", {}, h("p", { class: "credit" }, `Son réel : ${frenchNameOfMidi(midi + player.transposition)}.`), place && h("p", {}, graspText(mastery.get(midi)))),
      place && h("button", { type: "button", class: "lien", title: `${place.song.title}, ${barsText(place).toLowerCase()}`, onclick: () => practise(place) }, "Travailler cette note"));
    sheet.replaceChildren(
      h("div", { class: "fiche-note" },
        h("h2", {}, h("strong", {}, frenchNameOfMidi(midi)), " ", h("small", {}, player.registerOf(midi))),
        fingeringText(expected, app.labels, app.instrument), !trumpet && work),
      h("div", { class: "doigtes" }, ...player.fingerings(midi).map((f) => {
        const pick = h("button", { type: "button", class: "doigte-choix", aria: { pressed: String(f.keys === expected) }, onclick: () => { expected = f.keys; show(); } },
          trumpet ? pistons(f.keys) : diagram(f.keys), h("span", {}, f.name));
        return pick;
      })),
      ...(trumpet ? [work] : []),
    );
  }
  function diagram(keys: Fingering): HTMLElement {
    const canvas = h("canvas", { width: 180, height: 420, class: "schema" });
    const ctx = canvas.getContext("2d")!;
    ctx.scale(2, 2);
    drawFingering(ctx, { x: 5, y: 5, width: 80, height: 200 }, keys, INK, PAPER);
    return canvas;
  }
  show();

  const rows = ROWS[app.instrument];
  const el = h("main", { class: trumpet ? "ecran tablature trompette" : "ecran tablature" }, backdrop(themeNamed("saints")),
    h("header", { class: "entete" }, h("h1", {}, "Tablature"),
      h("nav", {}, h("button", { type: "button", class: "lien", onclick: () => app.show(reviewScreen) }, "Fiche à relire"), h("button", { type: "button", class: "lien", onclick: () => app.show(titleScreen) }, "Retour"))),
    h("section", { class: "notes" },
      h("div", { class: "registres" }, ...rows.map((r, i) =>
        h("div", { class: "registre" }, h("h3", {}, r.title), ...all.filter((m) => m <= r.to && m > (rows[i - 1]?.to ?? 0)).map((m) => buttons.get(m)!)))),
      sheet),
    h("section", { class: "poste" }, station.el, heard),
    h("aside", { class: "etui" }, view.canvas));

  /** Le clavier est plein : ce qui manque pour faire la note choisie, si on ne sait pas encore qu'il s'arrête là. */
  function doubt(keys: Fingering): string {
    const hidden = keysToTouch(around(keys, midi)).filter((k) => !keys.has(k)).map((k) => app.labels.get(k) ?? "?");
    return `Il manque ${hidden.join(" et ")}. Si tu ${hidden.length > 1 ? "les" : "la"} tiens déjà, c'est ton clavier qui s'arrête à six touches.`;
  }
  const stop = everyFrame(() => {
    const { keys, state } = app.hands;
    const blows = sounding() !== undefined;
    const seen = player.gives(keys, midi);
    const right = seen || surely(state, midi);
    // Le clavier ne dit pas tout : on montre aussi les touches qu'il cache.
    const pressed = right && !seen ? around(keys, midi) : keys;
    write(heard, launcher.status() || (!blows ? (app.real ? "Joue cette note." : "Essaie ce doigté sur le clavier.") : right ? `${frenchNameOfMidi(midi)} : c'est la bonne note.`
      : state.beyond?.includes(midi) ? doubt(keys) : `Tu joues ${fullName(state.pitch)}.`));
    heard.classList.toggle("bonne", blows && right);
    station.draw({ pressed, expected, blowing: state.breath > 0, right });
    picture(pressed, blows);
  });
  wear(el, themeNamed("saints"));
  return { el, destroy: () => { launcher.cancel(); stop(); view.destroy(); station.destroy(); } };
}
