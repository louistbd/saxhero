/** Le bilan d'une partie : la lettre, le score, où ça a coincé, et ce qu'on peut faire ensuite. */
import { goalOf, HATS, rewardFor, type Reward } from "../core/hats";
import { barResults, hardestPassage, type Passage } from "../core/stumbles";
import type { App } from "./app";
import { h } from "./dom";
import { choice as button, hatIcon, medal, relief, type Overlay } from "./parts";
import type { Run } from "./run";
import { rankOf, saveBest, saveRank, wayOf } from "./store";

export interface Results {
  /** De 0 (E) à 5 (S). */
  readonly pearls: number;
  readonly reward: Reward | undefined;
  readonly record: boolean;
  /** `fresh` : on le découvre, les chiffres s'animent. */
  open(panel: Overlay, fresh: boolean): void;
}
export interface NextSteps {
  again(): void;
  listen(): void;
  practise(passage: Passage): void;
  setLatency(): void;
  leave(): void;
}

const CHEERS = ["Aïe, les oreilles !", "Ça vient !", "Pas mal !", "Bien joué !", "Superbe !", "Magnifique !"] as const;
const percent = (v: number): string => `${Math.round(v * 100)} %`;
export const barsText = ({ from, to }: Passage): string => (from === to ? `Mesure ${from}` : `Mesures ${from} à ${to}`);
const row = (name: string, value: string, className = ""): Node => h("div", { class: className }, h("dt", {}, name), h("dd", {}, value));

/** Garde le record, le rang et le chapeau d'une partie finie, et prépare son bilan. */
export function finishRun(app: App, run: Run, next: NextSteps): Results {
  const { score } = run.timeline;
  const { song } = score;
  const s = run.score.summary();
  const { counts: c, pearls } = s;
  const reward = rewardFor(song.id, rankOf(song.id), pearls);
  const record = saveBest(song.id, wayOf(app.settings), s) && s.points > 0;
  saveRank(song.id, app.instrument, pearls);
  // Gagné : le canard le met aussitôt, sous les yeux du joueur.
  if (reward) app.update({ hat: song.id });
  const goal = goalOf(song.id, rankOf(song.id));
  const hat = HATS.find((x) => x.id === song.id)?.name ?? "";

  const missed = new Set([...run.results].filter(([, r]) => r.outcome === "raté").map(([i]) => i));
  const bars = barResults(score, missed);
  const hard = hardestPassage(bars, song.sections);
  const [first] = missed;
  const where = hard ? `${barsText(hard)} : ${hard.missed} notes ratées`
    : first === undefined ? "Aucune note ratée" : missed.size > 1 ? "Quelques notes ratées, çà et là" : `Une seule note ratée, mesure ${score.notes[first]!.measure + 1}`;
  const ms = Math.round(s.averageDelta * 1000);
  const timing = Math.abs(ms) < 12 ? "Tu es bien au centre du temps." : `En moyenne, tu joues ${Math.abs(ms)} ms ${ms < 0 ? "en avance" : "en retard"}.`;

  return {
    pearls, reward, record,
    open(panel, fresh) {
      const total = h("strong", {}, "0");
      panel.open(CHEERS[pearls]!,
        h("div", { class: fresh ? "resultat" : "resultat deja-vu" }, medal(pearls), h("p", { class: "total" }, total, h("span", {}, record ? "Nouveau record !" : "points")),
          relief(bars, hard, where, () => next.practise(hard!))),
        reward ? h("p", { class: fresh ? "gain" : "gain deja-vu" }, hatIcon(song.id, true), h("span", {}, h("b", {}, reward === "chapeau" ? "Nouveau chapeau !" : "Il brille !"),
          reward === "chapeau" ? `Tu gagnes ${hat}. Il est aussi au vestiaire.` : `Rang S : ${hat} scintille.`))
          : !!goal && h("p", { class: "gain a-venir" }, hatIcon(song.id, goal.rank === "S"), h("span", {}, `Rang ${goal.rank} pour ${goal.text}.`)),
        h("dl", { class: "comptes" }, row("Parfait", String(c.parfait), "parfait"), row("Bien", String(c.bien), "bien"), row("Juste", String(c.juste), "juste"), row("Raté", String(c.raté), "rate"), row("Couacs", String(c.couac), "couac")),
        h("dl", { class: "bilan" }, row("Justesse", percent(s.justesse)), row("Rythme", percent(s.rythme)), row("Tenue des notes", percent(s.tenue)), row("Meilleure série", String(s.bestStreak))),
        h("p", { class: "conseil" }, timing, Math.abs(ms) >= 35 && s.justesse > 0.5 && h("button", { type: "button", class: "lien", onclick: next.setLatency }, "Régler la latence")),
        h("div", { class: "modes" }, button("Rejouer", next.again, true), button("Réécouter", next.listen), button("Autre morceau", next.leave)));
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
