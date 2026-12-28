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
      /** Le temps que met le son du musicien à traverser le faux micro, en millisecondes, relevé à chaque note. Il dépend du navigateur. */
      trajets: number[];
    };
  }
}

/** Le temps que met le musicien à répondre à ce qu'il entend, avec le trajet de son souffle jusqu'au micro. En secondes. */
export const REPONSE = 0.09;

/**
 * À appeler avant d'ouvrir la page. Le son du musicien passe par un vrai flux du navigateur, comme celui d'un micro. Sauf dans WebKit sous Linux :
 * il y perd des paquets et change de retard en plein morceau (de 8 à 41 ms, mesurés). Là, un fil relie le musicien au jeu. Safari, sur Mac, garde le flux.
 */
export async function fauxMicro(page: Page, { refus, micros = ["Micro d'essai"] }: { refus?: string; micros?: readonly string[] } = {}): Promise<void> {
  const fil = process.platform === "linux" && page.context().browser()?.browserType().name() === "webkit";
  await page.addInitScript(({ refus, micros, fil }) => {
    let jeu: AudioContext | undefined;
    /** Le même son avant et après le faux micro. */
    let avant: AnalyserNode | undefined, apres: AnalyserNode | undefined;
    const temoin = (source: AudioNode): AnalyserNode => {
      const oreille = new AnalyserNode(jeu!, { fftSize: 32768 });
      source.connect(oreille).connect(new GainNode(jeu!, { gain: 0 })).connect(jeu!.destination);
      return oreille;
    };
    const Contexte = window.AudioContext;
    window.AudioContext = class extends Contexte {
      constructor(options?: AudioContextOptions) {
        super(options);
        jeu ??= this;
      }
      override createMediaStreamSource(flux: MediaStream): MediaStreamAudioSourceNode {
        const source = fil ? new GainNode(this) as AudioNode as MediaStreamAudioSourceNode : super.createMediaStreamSource(flux);
        if (fil) entree().connect(source);
        apres = temoin(source);
        return source;
      }
    };
    /** Où commence la dernière note qu'entend cette oreille, compté depuis la fin de ce qu'elle garde. Rien si elle n'a pas entendu de silence avant. */
    const attaque = (oreille: AnalyserNode): number | undefined => {
      const son = new Float32Array(32768);
      oreille.getFloatTimeDomainData(son);
      const pas = 32, calme = Math.round(jeu!.sampleRate * 0.015);
      const fort = (de: number): boolean => son.subarray(de, de + pas).some((x) => Math.abs(x) > 0.004);
      let muet = 0, debut: number | undefined;
      for (let i = 0; i + pas <= son.length; i += pas) {
        if (!fort(i)) muet += pas;
        else { if (muet >= calme) debut = i; muet = 0; }
      }
      return debut === undefined ? undefined : son.length - debut;
    };
    let bouche: GainNode | undefined;
    let sons: OscillatorNode[] = [];
    const pistes: MediaStreamTrack[] = [];
    const entree = (): GainNode => (bouche ??= new GainNode(jeu!, { gain: 0.3 }));
    /** Le souffle de la pièce, 80 décibels sous le plus fort : un vrai micro n'entend jamais un silence parfait. */
    const piece = (): AudioBufferSourceNode => {
      const bruit = new AudioBuffer({ length: 2 * jeu!.sampleRate, sampleRate: jeu!.sampleRate });
      bruit.copyToChannel(Float32Array.from({ length: bruit.length }, () => (Math.random() * 2 - 1) * 3e-4), 0);
      const source = new AudioBufferSourceNode(jeu!, { buffer: bruit, loop: true });
      source.start();
      return source;
    };
    // Les harmoniques d'une anche : ni sinus, ni fondamentale trop forte.
    const anche = (): PeriodicWave => jeu!.createPeriodicWave(new Float32Array(9), Float32Array.from([0, 0.55, 0.8, 0.5, 0.42, 0.3, 0.2, 0.12, 0.08]));
    window.musicien = {
      refus, demandes: 0, trajets: [],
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
          // Un peu avant la fin de la note, on compare son début des deux côtés du micro.
          setTimeout(() => {
            const [la, ici] = [avant && attaque(avant), apres && attaque(apres)];
            if (la !== undefined && ici !== undefined) window.musicien.trajets.push(Math.round(((la - ici) / jeu!.sampleRate) * 1000));
          }, Math.max(0, (a - 0.04 - jeu!.currentTime) * 1000));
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
        // Sans rien de branché entre deux notes, Safari n'alimente plus le flux : la fin d'une note y reste, et ne sort qu'avec la suivante.
        if (!avant) piece().connect(entree());
        avant ??= temoin(entree());
        pistes.push(sortie.stream.getAudioTracks()[0]!);
        return sortie.stream;
      },
      enumerateDevices: async () => micros.map((label, i) => ({ kind: "audioinput", deviceId: `micro-${i}`, label })),
    };
    Object.defineProperty(navigator, "mediaDevices", { configurable: true, get: () => appareils });
  }, { refus, micros: [...micros], fil });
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

/** Combien de temps avant de la jouer le musicien décide de l'heure d'une note, en secondes. */
const ELAN = 0.25;

/**
 * Joue le morceau en cours avec le vrai instrument, à l'heure qu'on entend. `fausses` : jouées un ton trop haut.
 * Il suit la musique jusqu'à la dernière note : sur un ordinateur chargé, le retard des écouteurs peut changer juste après le départ.
 * `air` : ses propres notes à la place de celles du morceau, en hauteur écrite et en secondes.
 */
export async function jouerLeMorceau(page: Page, { retard = 0, reponse = REPONSE, fausses = [], air }: {
  retard?: number; reponse?: number; fausses?: readonly number[]; air?: readonly { index: number; midi: number; start: number; end: number }[];
} = {}): Promise<void> {
  await expect(page.locator(".jeu")).toBeVisible();
  await page.evaluate(({ retard, reponse, fausses, air, elan }) => {
    const { app, run } = window.saxhero;
    const partie = run();
    const notes = air ?? partie.timeline.notes;
    const { transposition } = app.player;
    const milieu = (l: readonly number[]): number => [...l].sort((a, b) => a - b)[l.length >> 1]!;
    // La médiane de quelques images : une lecture seule tremble.
    const [debuts, oreilles]: [number[], number[]] = [[], []];
    let suivante = 0;
    (function suivre(): void {
      if (run() !== partie || !document.querySelector(".jeu")) return;
      debuts.push(app.audio.heard() - partie.time);
      oreilles.push(app.audio.clock() - app.audio.heard());
      if (debuts.length > 15) { debuts.shift(); oreilles.shift(); }
      const zero = milieu(debuts) + milieu(oreilles) + reponse + retard / 1000;
      for (let n = notes[suivante]; n && zero + n.start < app.audio.clock() + elan; n = notes[++suivante])
        window.musicien.jouer([{ midi: n.midi + transposition + (fausses.includes(n.index) ? 2 : 0), de: zero + n.start, a: zero + n.end - 0.03 }]);
      if (suivante < notes.length) requestAnimationFrame(suivre);
    })();
  }, { retard, reponse, fausses, air, elan: ELAN });
}

/** Tout ce que le jeu a entendu, dans l'ordre, quand rien n'était attendu : l'heure, la note écrite et le numéro du souffle. À lire quand un essai échoue. */
export const gestes = (page: Page): Promise<string> => page.evaluate(() =>
  `trajet du faux micro ${window.musicien.trajets.splice(0).join(" ")} ms ; entendu ` + window.saxhero.run().take.sounds.map((s) => `${s.at.toFixed(2)} s ${s.breath ? `${s.pitch} (${s.breath})` : "silence"}`).join(", "));

/** Ce que le jeu a entendu de la partie finie : chaque note, celle qu'il attendait à ce moment, et l'écart ; et ce que le faux micro a ajouté. À lire quand un essai échoue. */
export const entendu = (page: Page): Promise<string> => page.evaluate(() => {
  const { app, run } = window.saxhero;
  const { take, timeline } = run();
  return `trajet du faux micro ${window.musicien.trajets.splice(0).join(" ")} ms ; retard réglé ${Math.round((app.real?.lag ?? 0) * 1000)} ms ; entendu ` + take.sounds.filter((s) => s.breath).map((s) => {
    const n = timeline.notes.reduce((a, b) => (Math.abs(b.start - s.at) < Math.abs(a.start - s.at) ? b : a));
    return `${s.pitch}${s.pitch === n.midi ? "" : ` au lieu de ${n.midi}`} (${Math.round((s.at - n.start) * 1000)} ms)`;
  }).join(", ");
});
