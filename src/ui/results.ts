/** Le bilan d'une partie : la lettre, le score, où ça a coincé, et ce qu'on peut faire ensuite. */
import { add, concertRank, encoreAsked, nextSong as nextInConcert, over, type Concert } from "../core/concert";
import { recordKey } from "../core/cover";
import { partKey } from "../core/duo";
import { CONCERT_HAT, DUO_HAT, goalOf, HATS, ownsHat, rewardFor, shines, TOUR_HAT, type Reward } from "../core/hats";
import { barResults, hardestPassage, type Passage } from "../core/stumbles";
import { newsFrom, nextSong, PASSED, STOPS, stopGoal, tourRank, type TourNews } from "../core/tour";
import { publicFile } from "../files";
import { SONGS } from "../songs";
import type { App } from "./app";
import { h } from "./dom";
import { choice as button, gain, hatGoal, hatIcon, medal, percent, relief, type Overlay } from "./parts";
import type { Run } from "./run";
import { hatRank, progressOf, rankOf, saveBest, saveRank } from "./store";

export interface Results {
  /** De 0 (E) à 5 (S). */
  readonly pearls: number;
  /** Un chapeau vient d'être gagné : il tombe du ciel. */
  readonly newHat: boolean;
  /** La tournée avance, ou le public du concert en redemande : la salle se lève. */
  readonly ovation: boolean;
  readonly record: boolean;
  /** `fresh` : on le découvre, les chiffres s'animent. */
  open(panel: Overlay, fresh: boolean): void;
}
export interface NextSteps {
  again(): void;
  listen(): void;
  practise(passage: Passage): void;
  setLatency(): void;
  /** Un autre morceau de la tournée, sans repasser par l'affiche. */
  play(songId: string): void;
  leave(): void;
}

const CHEERS = ["Aïe, les oreilles !", "Ça vient !", "Pas mal !", "Bien joué !", "Superbe !", "Magnifique !"] as const;
export const barsText = ({ from, to }: Passage): string => (from === to ? `Mesure ${from}` : `Mesures ${from} à ${to}`);
const row = (name: string, value: string, className = ""): Node => h("div", { class: className }, h("dt", {}, name), h("dd", {}, value));

const titleOf = (songId: string): string => SONGS.find((s) => s.id === songId)?.title ?? "";
/** Ce que la tournée annonce : une image, en gros, puis en une phrase. */
function announce({ what, state: { stop }, next }: TourNews): readonly [string, string, string] | undefined {
  switch (what) {
    case "rappel": return ["bouquet", "Le public en redemande !", `Réussis le rappel, ${titleOf(stop.encore)}, et ${stop.name} est à toi.`];
    case "ville": return [next!.by, `${stop.name} est à toi !`, `Prochaine étape : ${next!.name}.`];
    case "tournée": return [stop.by, "Quelle tournée !", `${stop.name} est à toi, comme les ${STOPS.length - 1} autres villes.`];
    case "complet": return ["bouquet", "Complet !", `Rang B partout : il n'y a plus une place à ${stop.name}.`];
    default: return undefined;
  }
}

/** Ce que le concert annonce : une image, en gros, puis en une phrase. Rien tant qu'il suit son cours. */
function announceConcert(c: Concert): readonly [string, string, string] | undefined {
  if (encoreAsked(c)) return ["bouquet", "Le public en redemande !", `En rappel : ${titleOf(c.program.encore)}.`];
  return concertRank(c) === undefined ? undefined : ["bouquet", "Quel concert !", "Quatre morceaux d'affilée, et la salle est debout."];
}

/** Garde le record, le rang et les chapeaux d'une partie finie, et prépare son bilan. */
export function finishRun(app: App, run: Run, next: NextSteps): Results {
  const { score } = run.timeline;
  const { song } = score;
  const s = run.score.summary();
  const { counts: c, pearls } = s;
  const old = rankOf(song.id);
  const before = (id: string): number | undefined => (id === song.id ? old : rankOf(id));
  const tourBefore = tourRank(before);
  const duoBefore = hatRank(DUO_HAT);
  const record = saveBest(recordKey(song), app.way, s) && s.points > 0;
  saveRank(song.id, app.instrument, pearls);
  if (song.lead) saveRank(partKey(song.id, true), app.instrument, pearls);
  const duo = progressOf(DUO_HAT)!;
  const stage = app.menu.concert;
  const concertBefore = rankOf(CONCERT_HAT);
  // Le morceau attendu sur l'affiche : on peut avoir recommencé celui d'avant.
  if (stage && nextInConcert(stage.now) === song.id) stage.now = add(stage.now, pearls, s.points);
  const concert = stage?.now;
  const whole = concert && concertRank(concert);
  if (whole !== undefined) saveRank(CONCERT_HAT, app.instrument, whole);
  const rewards = ([
    [song.id, rewardFor(song.id, old, pearls)], [TOUR_HAT, rewardFor(TOUR_HAT, tourBefore, tourRank(rankOf))], [DUO_HAT, rewardFor(DUO_HAT, duoBefore, duo.rank)], [CONCERT_HAT, rewardFor(CONCERT_HAT, concertBefore, rankOf(CONCERT_HAT))],
  ] as const).filter((r): r is [string, Reward] => r[1] !== undefined);
  // Gagné : le canard le met aussitôt, sous les yeux du joueur.
  for (const [hat] of rewards) app.update({ hat });
  const goal = goalOf(song.id, rankOf(song.id));
  const news = app.menu.city && !concert ? newsFrom(song.id, before, rankOf) : undefined;

  const missed = new Set([...run.results].filter(([, r]) => r.outcome === "raté").map(([i]) => i));
  const bars = barResults(score, missed);
  const hard = hardestPassage(bars, song.sections);
  const [first] = missed;
  const where = hard ? `${barsText(hard)} : ${hard.missed} notes ratées`
    : first === undefined ? "Aucune note ratée" : missed.size > 1 ? "Quelques notes ratées, çà et là" : `Une seule note ratée, mesure ${score.notes[first]!.measure + 1}`;
  const ms = Math.round(s.averageDelta * 1000);
  const timing = Math.abs(ms) < 12 ? "Tu es bien au centre du temps." : `En moyenne, tu joues ${Math.abs(ms)} ms ${ms < 0 ? "en avance" : "en retard"}.`;
  /** Un décalage régulier vient souvent du matériel : on propose de le retirer. Au micro, un clic suffit, et une fois. */
  let corrected = false;
  function advice(): HTMLElement {
    const line = h("p", { class: "conseil", aria: { live: "polite" } }, corrected ? "Décalage corrigé : la prochaine partie en tiendra compte." : timing);
    if (corrected || Math.abs(ms) < 35 || s.justesse <= 0.5) return line;
    const fix = app.real ? (): void => { app.delayReal(s.averageDelta); corrected = true; line.replaceWith(advice()); } : next.setLatency;
    line.append(h("button", { type: "button", class: "lien", onclick: fix }, app.real ? "Corriger ce décalage" : "Régler la latence"));
    return line;
  }

  function gains(fresh: boolean): HTMLElement[] {
    const lines: HTMLElement[] = [];
    const of = (wanted: Reward): readonly string[] => rewards.filter(([, r]) => r === wanted).map(([id]) => id);
    const named = (ids: readonly string[]): string => ids.map((id) => HATS.find((x) => x.id === id)!.name).join(" et ");
    const [won, bright] = [of("chapeau"), of("éclat")];
    const icons = (ids: readonly string[]): Node[] => ids.map((id) => hatIcon(id, true));
    if (won.length) lines.push(gain(icons(won), won.length > 1 ? "Nouveaux chapeaux !" : "Nouveau chapeau !", `Tu gagnes ${named(won)}. À retrouver au vestiaire.`, fresh));
    if (bright.length) lines.push(gain(icons(bright), "Ça brille !", `${bright.includes(TOUR_HAT) ? "Complet partout" : "Rang S"} : ${named(bright)} scintille${bright.length > 1 ? "nt" : ""}.`, fresh));
    const said = news ? announce(news) : concert && announceConcert(concert);
    if (said) lines.push(gain([h("img", { class: "voyage", alt: "", src: publicFile(`voyage/${said[0]}.webp`) })], said[1], said[2], fresh));
    else if (news) lines.push(h("p", { class: "gain a-venir" }, stopGoal(news.state)));
    else if (concert) lines.push(h("p", { class: "gain a-venir" }, over(concert) ? "Le concert est fini. Rang C de moyenne pour un rappel, la prochaine fois." : `Et maintenant : ${titleOf(nextInConcert(concert)!)}.`));
    else if (rewards.length === 0 && goal) lines.push(hatGoal(song.id, goal.rank === "S", `Rang ${goal.rank} pour ${goal.text}.`));
    else if (rewards.length === 0 && song.lead && !shines(duo.rank)) lines.push(hatGoal(DUO_HAT, ownsHat(DUO_HAT, duo.rank), duo.text));
    return lines;
  }
  /** Le bouton principal : la suite de la tournée si le morceau est réussi, sinon on rejoue. */
  function mainStep(): readonly [string, () => void] | undefined {
    if (concert) {
      const id = nextInConcert(concert);
      return id === undefined ? ["Saluer", next.leave] : [encoreAsked(concert) ? "Jouer le rappel" : "Suivant", () => next.play(id)];
    }
    if (!news || pearls < PASSED) return undefined;
    const { state, what } = news;
    if (what === "ville") return ["En route", next.leave];
    if (what === "tournée" || state.full) return undefined;
    const id = nextSong(state, rankOf);
    return id === song.id ? undefined : [id === state.stop.encore ? "Jouer le rappel" : "Suivant", () => next.play(id)];
  }

  return {
    pearls, record, newHat: rewards.length > 0, ovation: !!news?.what || (!!concert && !!announceConcert(concert)),
    open(panel, fresh) {
      const main = mainStep();
      const total = h("strong", {}, "0");
      panel.open(CHEERS[pearls]!,
        h("div", { class: fresh ? "resultat" : "resultat deja-vu" }, medal(pearls), h("p", { class: "total" }, total, h("span", {}, record ? "Nouveau record !" : "points")),
          relief(bars, hard, where, () => next.practise(hard!))),
        ...gains(fresh),
        h("dl", { class: "comptes" }, row("Parfait", String(c.parfait), "parfait"), row("Bien", String(c.bien), "bien"), row("Juste", String(c.juste), "juste"), row("Raté", String(c.raté), "rate"), !app.real && row("Couacs", String(c.couac), "couac")),
        h("dl", { class: "bilan" }, row("Justesse", percent(s.justesse)), row("Rythme", percent(s.rythme)), row("Tenue des notes", percent(s.tenue)), row("Meilleure série", String(s.bestStreak))),
        advice(),
        h("div", { class: "modes" }, !!main && button(...main, true), !concert && button("Rejouer", next.again, !main), button("Réécouter", next.listen),
          news?.what !== "ville" && !(concert && over(concert)) && button(app.menu.name ?? "Autre morceau", next.leave)));
      // Le total monte sous les yeux du joueur.
      const began = performance.now();
      (function climb(now: number): void {
        const t = app.calm || !fresh ? 1 : Math.min(1, (now - began) / 1100);
        total.textContent = Math.round(s.points * (1 - (1 - t) ** 3)).toLocaleString("fr-FR");
        if (t < 1 && total.isConnected) requestAnimationFrame(climb);
      })(began);
    },
  };
}
