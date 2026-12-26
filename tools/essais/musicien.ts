/** Un faux musicien devant un faux micro : il joue dans le contexte audio du jeu, à l'heure exacte, et le jeu l'écoute comme un vrai. */
import { expect, type Page } from "@playwright/test";

export interface NoteJouee {
  /** Note réelle, en numéro MIDI. */
  readonly midi: number;
  /** Heures du contexte audio du jeu. */
  readonly de: number;
  readonly a: number;
}

declare global {
  interface Window {
    musicien: {
      jouer(notes: readonly NoteJouee[]): void;
      /** Se tait, et oublie ce qu'il devait jouer. */
      taire(): void;
      /** Le micro se débranche. */
      debrancher(): void;
      /** Ce que le navigateur répond quand on lui demande le micro : le nom d'une erreur, ou rien pour l'ouvrir. */
      refus: string | undefined;
      /** Combien de fois le jeu a demandé le micro, et combien il en tient encore. */
      demandes: number;
      ouverts(): number;
    };
  }
}

/** Le temps que met le musicien à répondre à ce qu'il entend, avec le trajet de son souffle jusqu'au micro. En secondes. */
export const REPONSE = 0.09;

/** À appeler avant d'ouvrir la page. */
export async function fauxMicro(page: Page, { refus, micros = ["Micro d'essai"] }: { refus?: string; micros?: readonly string[] } = {}): Promise<void> {
  await page.addInitScript(({ refus, micros }) => {
    let jeu: AudioContext | undefined;
    const Contexte = window.AudioContext;
    window.AudioContext = class extends Contexte {
      constructor(options?: AudioContextOptions) {
        super(options);
        jeu ??= this;
      }
    };
    let bouche: GainNode | undefined;
    let sons: OscillatorNode[] = [];
    const pistes: MediaStreamTrack[] = [];
    const entree = (): GainNode => (bouche ??= new GainNode(jeu!, { gain: 0.3 }));
    // Les harmoniques d'une anche : ni sinus, ni fondamentale trop forte.
    const anche = (): PeriodicWave => jeu!.createPeriodicWave(new Float32Array(9), Float32Array.from([0, 0.55, 0.8, 0.5, 0.42, 0.3, 0.2, 0.12, 0.08]));
    window.musicien = {
      refus, demandes: 0,
      ouverts: () => pistes.filter((p) => p.readyState === "live").length,
      jouer(notes) {
        const onde = anche();
        for (const { midi, de, a } of notes) {
          const son = new OscillatorNode(jeu!, { frequency: 440 * 2 ** ((midi - 69) / 12), type: "custom", periodicWave: onde });
          const force = new GainNode(jeu!, { gain: 0 });
          force.gain.setValueAtTime(0, de);
          force.gain.linearRampToValueAtTime(1, de + 0.012);
          force.gain.setValueAtTime(1, Math.max(de + 0.013, a - 0.03));
          force.gain.linearRampToValueAtTime(0, a);
          son.connect(force).connect(entree());
          son.start(de);
          son.stop(a + 0.01);
          sons.push(son);
        }
      },
      taire() { for (const son of sons) son.disconnect(); sons = []; },
      debrancher() { for (const piste of pistes) piste.stop(); },
    };
    const appareils = {
      async getUserMedia() {
        window.musicien.demandes++;
        if (window.musicien.refus) throw new DOMException("Refusé pour l'essai", window.musicien.refus);
        const sortie = jeu!.createMediaStreamDestination();
        entree().connect(sortie);
        pistes.push(sortie.stream.getAudioTracks()[0]!);
        return sortie.stream;
      },
      enumerateDevices: async () => micros.map((label, i) => ({ kind: "audioinput", deviceId: `micro-${i}`, label })),
    };
    Object.defineProperty(navigator, "mediaDevices", { configurable: true, get: () => appareils });
  }, { refus, micros: [...micros] });
}

/** Tient un sol, jusqu'à ce que le jeu reconnaisse l'instrument. `transposition` : de la note écrite à la note réelle. */
export async function jouerUnSol(page: Page, transposition: number, ecrite = 67): Promise<void> {
  await page.evaluate(([midi]) => {
    const de = window.saxhero.app.audio.clock() + 0.05;
    window.musicien.jouer([{ midi: midi!, de, a: de + 1.4 }]);
  }, [ecrite + transposition]);
}

/** Lance les clics et y répond, avec le retard d'un musicien. */
export async function repondreAuxClics(page: Page, transposition: number, reponse = REPONSE): Promise<void> {
  await page.getByRole("button", { name: "Lancer les clics" }).click();
  await expect(page.getByRole("heading", { name: "Écoute…" })).toBeVisible();
  await page.evaluate(async ({ midi, reponse }) => {
    const { app, clics } = window.saxhero;
    const { premier, ecart, ecoute, reponses } = clics!;
    // Le clic sort des écouteurs un peu après l'heure du contexte.
    const lectures: number[] = [];
    for (let i = 0; i < 15; i++) { await new Promise(requestAnimationFrame); lectures.push(app.audio.clock() - app.audio.heard()); }
    const oreilles = lectures.sort((a, b) => a - b)[7]!;
    window.musicien.jouer(Array.from({ length: reponses }, (_, i) => {
      const de = premier + (ecoute + i) * ecart + oreilles + reponse;
      return { midi, de, a: de + 0.3 };
    }));
  }, { midi: 67 + transposition, reponse });
}

/** Joue un air sur la batterie de « Créer » : hauteur écrite, premier temps, durée en temps. */
export async function jouerUnAir(page: Page, air: readonly (readonly [midi: number, temps: number, duree: number])[], bpm: number, reponse = REPONSE): Promise<void> {
  await page.locator(".decompte").waitFor({ state: "attached" });
  await page.evaluate(async ({ air, temps, reponse }) => {
    const { app } = window.saxhero;
    // Le décompte se voit à l'écran : au passage à « 1 », il reste un temps.
    const compte = (): string => document.querySelector(".decompte")!.textContent!;
    while (compte() !== "2") await new Promise(requestAnimationFrame);
    while (compte() === "2") await new Promise(requestAnimationFrame);
    const un = app.audio.clock() + temps + reponse;
    const { transposition } = app.player;
    window.musicien.jouer(air.map(([midi, a, duree]) => ({ midi: midi + transposition, de: un + a * temps, a: un + (a + duree) * temps - 0.04 })));
  }, { air, temps: 60 / bpm, reponse });
}

/** Joue le morceau en cours avec le vrai instrument, à l'heure qu'on entend. `fausses` : jouées un ton trop haut. */
export async function jouerLeMorceau(page: Page, { retard = 0, reponse = REPONSE, fausses = [] }: { retard?: number; reponse?: number; fausses?: readonly number[] } = {}): Promise<void> {
  await expect(page.locator(".jeu.jouer")).toBeVisible();
  await page.evaluate(async ({ retard, reponse, fausses }) => {
    const { app, run } = window.saxhero;
    // La médiane de quelques images : une lecture seule tremble.
    const [debuts, oreilles]: [number[], number[]] = [[], []];
    for (let i = 0; i < 15; i++) {
      await new Promise(requestAnimationFrame);
      debuts.push(app.audio.heard() - run().time);
      oreilles.push(app.audio.clock() - app.audio.heard());
    }
    const milieu = (l: number[]): number => l.sort((a, b) => a - b)[l.length >> 1]!;
    const zero = milieu(debuts) + milieu(oreilles) + reponse + retard / 1000;
    const { transposition } = app.player;
    window.musicien.jouer(run().timeline.notes.map((n) => ({ midi: n.midi + transposition + (fausses.includes(n.index) ? 2 : 0), de: zero + n.start, a: zero + n.end - 0.03 })));
  }, { retard, reponse, fausses });
}
