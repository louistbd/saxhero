/** Le micro du joueur, lu à l'heure du jeu. Son son ne sort pas de l'ordinateur : on y cherche des notes, rien d'autre. */

/** Ce que le navigateur garde pour nous entre deux lectures : les deux tiers d'une seconde à 48 kHz. */
export const HELD = 32768;
/** Le navigateur calcule le son par paquets de cette taille. */
const PACKET = 128;
/** Longueur comparée pour retrouver où l'on en était. */
const SEAM = 256;
/** L'horloge et le son se lisent l'un après l'autre : de l'un à l'autre, quelques paquets ont pu passer. Certaines cartes son en calculent des dizaines d'un coup. */
const DRIFT = 64;
/** L'heure du premier échantillon se juge sur tant de lectures. */
const STEADY = 100;

export interface MicroSound {
  readonly samples: Float32Array;
  /** Heure du contexte audio au premier échantillon. */
  readonly at: number;
  /** Du son s'est perdu juste avant : ce qui suit ne se raccroche à rien. */
  readonly cut: boolean;
}

/** Remet bout à bout ce que le micro a entendu depuis la dernière lecture, à l'échantillon près. */
export class MicroReader {
  readonly #rate: number;
  readonly #read: (into: Float32Array<ArrayBuffer>) => void;
  readonly #clock: () => number;
  #before = new Float32Array(HELD);
  #now = new Float32Array(HELD);
  /** Échantillons lus depuis le début, et l'heure de ce début. */
  #count = 0;
  #start = 0;
  /** L'heure de ce début, telle que l'a donnée chaque lecture depuis qu'on sait où l'on en est. */
  #starts: number[] = [];

  /** `read` : remplit le tableau avec les derniers échantillons, le plus récent à la fin. */
  constructor(rate: number, read: (into: Float32Array<ArrayBuffer>) => void, clock: () => number) {
    this.#rate = rate;
    this.#read = read;
    this.#clock = clock;
  }

  /** Ce qui est arrivé depuis la dernière fois ; rien si rien n'est arrivé. */
  next(): MicroSound | undefined {
    const time = this.#clock();
    [this.#before, this.#now] = [this.#now, this.#before];
    this.#read(this.#now);
    if (!this.#starts.length) {
      this.#begin(time);
      return undefined;
    }
    const count = this.#fresh(Math.round(((time - this.#start) * this.#rate - this.#count) / PACKET));
    if (count === undefined) {
      this.#begin(time);
      return { samples: new Float32Array(0), at: time, cut: true };
    }
    if (count === 0) return undefined;
    // Un silence parfait se ressemble partout : seule l'horloge vient de dire où l'on en est. Les lectures d'avant ne prouvent plus rien.
    if (this.#blank()) this.#starts = [];
    const from = this.#count;
    this.#count += count;
    // Chaque lecture redonne l'heure du début. Certaines tombent mal : on garde celle du milieu. L'horloge n'est jamais qu'en retard : de deux, la plus grande.
    this.#starts.push(time - this.#count / this.#rate);
    if (this.#starts.length > STEADY) this.#starts.shift();
    this.#start = [...this.#starts].sort((a, b) => a - b)[this.#starts.length >> 1]!;
    return { samples: this.#now.slice(HELD - count), at: this.#start + from / this.#rate, cut: false };
  }

  #begin(time: number): void {
    this.#start = time;
    this.#count = 0;
    this.#starts = [time];
  }

  /** Nombre d'échantillons nouveaux : le décalage qui fait retomber la fin d'avant sur elle-même, au plus près de ce que dit l'horloge. */
  #fresh(expected: number): number | undefined {
    for (let k = 0; k <= 2 * DRIFT; k++) {
      const count = (expected + (k % 2 ? 1 : -1) * Math.ceil(k / 2)) * PACKET;
      if (count >= 0 && count <= HELD - SEAM && this.#follows(count)) return count;
    }
    return undefined;
  }
  /** Rien que du silence, ou presque : la fin de la lecture d'avant ne reconnaît pas sa place. */
  #blank(): boolean {
    for (let i = HELD - SEAM; i < HELD; i++) if (this.#before[i] !== this.#before[HELD - 1]) return false;
    return true;
  }
  #follows(count: number): boolean {
    for (let i = HELD - SEAM; i < HELD; i++) if (this.#now[i - count] !== this.#before[i]) return false;
    return true;
  }
}

/** Refusé par le joueur ou par l'ordinateur, introuvable, déjà pris par un autre logiciel, ou impossible dans ce navigateur. */
export type MicroTrouble = "refusé" | "absent" | "pris" | "impossible";
export function troubleOf(error: unknown): MicroTrouble {
  switch (error instanceof DOMException ? error.name : "") {
    case "NotAllowedError": case "SecurityError": return "refusé";
    case "NotFoundError": case "OverconstrainedError": return "absent";
    case "NotReadableError": case "AbortError": return "pris";
    default: return "impossible";
  }
}
export class MicroError extends Error {
  readonly trouble: MicroTrouble;
  constructor(trouble: MicroTrouble, cause: unknown) {
    super(`Le micro ne s'ouvre pas : ${trouble}`, { cause });
    this.trouble = trouble;
  }
}

/** Un micro ouvert. */
export interface Microphone {
  readonly id: string;
  readonly name: string;
  /** Échantillons par seconde. */
  readonly rate: number;
  /** Faux dès qu'il est débranché, ou coupé dans le navigateur. */
  readonly open: boolean;
  /** Le son arrivé depuis la dernière lecture. À demander à chaque image : au bout d'une demi-seconde, il se perd. */
  next(): MicroSound | undefined;
  close(): void;
}

/** Ouvre le micro, brut : les filtres faits pour la voix abîment la musique. Le navigateur demande l'accord du joueur. */
export async function openMicrophone(ctx: AudioContext, id?: string): Promise<Microphone> {
  let stream: MediaStream | undefined;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { ...(id && { deviceId: { exact: id } }), channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
    const track = stream.getAudioTracks()[0]!;
    const source = ctx.createMediaStreamSource(stream);
    const ear = ctx.createAnalyser();
    ear.fftSize = HELD;
    // Certains navigateurs n'écoutent que ce qui va jusqu'à la sortie : le son y va, mais muet.
    const mute = ctx.createGain();
    mute.gain.value = 0;
    source.connect(ear).connect(mute).connect(ctx.destination);
    const reader = new MicroReader(ctx.sampleRate, (into) => ear.getFloatTimeDomainData(into), () => ctx.currentTime);
    return {
      id: track.getSettings().deviceId ?? "",
      name: track.label,
      rate: ctx.sampleRate,
      get open() { return track.readyState === "live"; },
      next: () => reader.next(),
      close() {
        track.stop();
        source.disconnect();
        mute.disconnect();
      },
    };
  } catch (error) {
    for (const track of stream?.getTracks() ?? []) track.stop();
    throw new MicroError(troubleOf(error), error);
  }
}

/** Les micros de l'ordinateur. Leurs noms ne se lisent qu'une fois l'accord du joueur donné. */
export const listMicrophones = async (): Promise<{ readonly id: string; readonly name: string }[]> =>
  (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "audioinput" && d.deviceId).map((d) => ({ id: d.deviceId, name: d.label }));
