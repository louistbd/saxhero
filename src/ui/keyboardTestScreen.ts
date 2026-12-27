import { advice, missingActions, roomOf, TRIALS, type TrialOutcome } from "../input/keyboardTest";
import { actionLabel } from "../input/bindings";
import type { App, Screen } from "./app";
import { everyFrame, h } from "./dom";
import { homeScreen } from "./home";
import { keycap } from "./parts";
import { backdrop, themeNamed, wear } from "./themes";

/** Sans changement pendant ce temps, on considère que les touches manquantes sont bloquées. */
const STEADY_MS = 1800;

/** Premier lancement et réglages : vérifie que le clavier laisse passer les grands doigtés. */
export function keyboardTestScreen(app: App): Screen {
  const trials = TRIALS[app.instrument];
  let index = 0;
  let outcomes: TrialOutcome[] = [];
  let changedAt = performance.now();
  let waitRelease = false;
  const title = h("h2", {});
  const caps = h("div", { class: "essai" });
  const message = h("p", { class: "consigne", aria: { live: "polite" } });
  const steps = h("p", { class: "credit" });
  const actions = h("div", { class: "modes" });
  const done = (): void => { app.welcome(); app.show(homeScreen); };
  const action = (text: string, what: string, onclick: () => void, main = false): HTMLElement =>
    h("button", { type: "button", class: main ? "mode jouer" : "mode", onclick }, h("b", {}, text), h("small", {}, what));

  function record(missing: TrialOutcome["missing"]): void {
    outcomes.push({ trial: trials[index]!, missing });
    index++;
    waitRelease = true;
    if (index >= trials.length) finish();
  }
  function finish(): void {
    const blocked = outcomes.some((o) => o.missing.length > 0);
    const room = roomOf(outcomes);
    if (app.instrument === "sax") {
      app.update({ room });
      if (!blocked) app.fingers.learn("large");
    }
    title.textContent = !blocked ? "Ton clavier est prêt" : room ? "Ton clavier fera l'affaire" : "Ton clavier a une limite";
    steps.textContent = "";
    caps.replaceChildren();
    message.textContent = advice(outcomes, app.settings.bindings);
    actions.replaceChildren(
      ...(app.instrument === "sax" ? [
        action("Souffle automatique", "Tu ne t'occupes que des doigts. Idéal pour débuter.", () => { app.update({ autoBreath: true }); done(); }, true),
        action("Vrai souffle", `${actionLabel(app.settings.bindings, "souffle")} lance chaque note.${room ? " Avec ce clavier, souffle avant de poser les doigts." : ""}`, () => { app.update({ autoBreath: false }); done(); }),
      ] : [
        action("Lèvres automatiques", "Tu souffles et tu poses les pistons. Idéal pour débuter.", () => { app.update({ autoLips: true }); done(); }, true),
        action("Vraies lèvres", "Ta main gauche choisit la hauteur de chaque note.", () => { app.update({ autoLips: false }); done(); }),
      ]),
      action("Refaire le test", "Avec les mêmes touches ou un autre clavier.", () => { index = 0; outcomes = []; waitRelease = true; actions.replaceChildren(); }));
  }
  app.onKey((e, down) => {
    if (index >= trials.length || !app.fingers.isBound(e.code)) return false;
    if (!(down && e.repeat)) changedAt = performance.now();
    return true;
  });
  const stop = everyFrame(() => {
    const trial = trials[index];
    if (!trial) return;
    const b = app.settings.bindings;
    title.textContent = trial.name;
    steps.textContent = `Essai ${index + 1} sur ${trials.length} : ${trial.why}.`;
    const missing = missingActions(trial, b, app.held);
    caps.replaceChildren(...trial.actions.map((a) => keycap(actionLabel(b, a), !missing.includes(a))));
    if (waitRelease) {
      message.textContent = "C'est noté. Lâche toutes les touches.";
      if (app.held.size === 0) { waitRelease = false; changedAt = performance.now(); }
      return;
    }
    message.textContent = "Appuie sur toutes ces touches en même temps, et garde-les.";
    if (missing.length === 0) record([]);
    // Assez de doigts posés et plus rien ne bouge : ce qui manque est bloqué par le clavier.
    else if (trial.actions.length - missing.length >= 3 && performance.now() - changedAt > STEADY_MS) record(missing);
  });
  const el = h("main", { class: "ecran page" }, backdrop(themeNamed("velours")),
    h("header", { class: "entete" }, h("h1", {}, "Test du clavier"),
      h("nav", {}, h("button", { type: "button", class: "lien", onclick: done }, "Passer le test"))),
    h("section", { class: "fiche" },
      h("p", {}, `${app.instrument === "sax" ? "Au sax, on appuie souvent sur sept clés à la fois." : "À la trompette, on appuie sur les trois pistons en soufflant."} Certains claviers n'en laissent passer que quelques-unes. Vérifions le tien, ça prend vingt secondes.`),
      steps, title, caps, message, actions));
  wear(el, themeNamed("velours"));
  return { el, destroy: stop };
}
