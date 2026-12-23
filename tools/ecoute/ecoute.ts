/** Page d'écoute : le vrai moteur du jeu joue la même phrase avec chaque saxophone. `npm run ecoute` */
import "@fontsource/alegreya-sans/500.css";
import "@fontsource/alegreya-sans/800.css";
import "@fontsource/sansita-swashed/700.css";
import "./ecoute.css";
import { createAudioEngine } from "../../src/audio/engine";
import { CANDIDATES, type Candidate } from "./candidats";
import { PHRASES } from "./phrases";

const find = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const engine = createAudioEngine();
engine.setVolumes({ sax: 0.9, band: 0.7, clicks: 0 });
let phrase = PHRASES.find((p) => p.id === "blues")!;
let last: Candidate | undefined;
let stop: (() => void) | undefined;
/** Change à chaque demande : une demande plus ancienne encore en chargement s'efface. */
let turn = 0;

const button = (label: string, press: () => void): HTMLButtonElement => {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = label;
  b.addEventListener("click", press);
  return b;
};
const say = (text: string): void => { find("etat").textContent = text; };

const letters = CANDIDATES.map((c) => {
  const b = button("", () => void start([c]));
  b.append(Object.assign(document.createElement("b"), { textContent: c.letter }), Object.assign(document.createElement("span"), { textContent: c.label }));
  find("lettres").append(b);
  return b;
});
const choices = PHRASES.map((p) => {
  const b = button(p.label, () => {
    phrase = p;
    show();
    if (stop && last) void start([last]);
  });
  find("phrases").append(b);
  return b;
});
function show(playing?: Candidate): void {
  choices.forEach((b, i) => b.setAttribute("aria-pressed", String(PHRASES[i] === phrase)));
  letters.forEach((b, i) => b.setAttribute("aria-pressed", String(CANDIDATES[i] === playing)));
  find<HTMLButtonElement>("stop").disabled = !playing;
}

function halt(text = "Rien ne joue."): void {
  turn++;
  stop?.();
  stop = undefined;
  show();
  say(text);
}

/** Joue une phrase ; se résout quand elle est finie ou coupée. */
function play(): Promise<void> {
  const { gestures, timeline, fromTick, toTick } = phrase;
  const startAt = engine.clock() + 0.15;
  const band = find<HTMLInputElement>("orchestre").checked
    ? engine.startBand({ timeline, fromTick, toTick, startAt, countInBeats: 0, melody: false, metronome: false })
    : undefined;
  return new Promise((done) => {
    let next = 0;
    const end = startAt + gestures.at(-1)!.at + 0.7;
    // Comme au clavier : chaque geste part au moment où l'horloge du son l'atteint.
    const timer = setInterval(() => {
      const now = engine.clock();
      while (next < gestures.length && startAt + gestures[next]!.at <= now) engine.play(gestures[next++]!.state);
      if (now > end) stop?.();
    }, 4);
    stop = () => {
      clearInterval(timer);
      band?.stop();
      engine.play({ breath: 0, pitch: 60 });
      stop = undefined;
      done();
    };
  });
}

async function start(list: readonly Candidate[]): Promise<void> {
  halt("Un instant…");
  const mine = turn;
  try {
    await engine.unlock();
    await engine.load();
    for (const c of list) {
      if (mine !== turn) return;
      await engine.useSax(c.voice);
      if (mine !== turn) return;
      last = c;
      show(c);
      say(`${c.letter} joue : ${phrase.label.toLowerCase()}.`);
      await play();
    }
    if (mine === turn) halt(list.length > 1 ? "C'était le dernier." : "Fini. Appuie encore pour réécouter.");
  } catch (error) {
    console.error(error);
    if (mine === turn) halt("Le son n'a pas pu démarrer. Recharge la page et réessaie.");
  }
}

find("tous").addEventListener("click", () => void start(CANDIDATES));
find("stop").addEventListener("click", () => halt());
find("orchestre").addEventListener("change", () => { if (stop && last) void start([last]); });
show();
