/**
 * Les images du jeu, décompressées à l'avance et gardées prêtes à dessiner. Sans cela, le navigateur oublie
 * vite une grande image, et la redécompresse d'un coup quand un écran la redessine : le jeu se fige.
 */
import { publicFile } from "../files";

/** La place des images décompressées, en octets : le canard animé, son chapeau et une dizaine de décors. */
const ROOM = 170e6;

export interface Pictures {
  /** L'image, si elle est prête. Sinon, elle se met en route. */
  get(path: string): ImageBitmap | undefined;
  /** Attend l'image. Rien si elle manque. */
  load(path: string): Promise<ImageBitmap | undefined>;
  /** Vrai quand l'image est là, absente ou ratée : il n'y a plus rien à attendre. */
  settled(path: string): boolean;
  /** Nombre d'images arrivées ou ratées depuis le début. Un écran immobile se redessine quand il change. */
  readonly arrivals: number;
}

interface Entry {
  image?: ImageBitmap;
  settled: boolean;
  readonly done: Promise<ImageBitmap | undefined>;
}

export function createPictures(open: (path: string) => Promise<ImageBitmap>, room = ROOM): Pictures {
  /** De la plus anciennement servie à la dernière. */
  const entries = new Map<string, Entry>();
  let arrivals = 0;
  const weigh = ({ image }: Entry): number => (image ? image.width * image.height * 4 : 0);

  /** Fait de la place en oubliant les plus anciennes, sauf celle qui vient d'arriver. */
  function tidy(kept: Entry): void {
    let total = [...entries.values()].reduce((sum, e) => sum + weigh(e), 0);
    for (const [path, entry] of entries) {
      if (total <= room) return;
      if (entry === kept || !entry.image) continue;
      total -= weigh(entry);
      entry.image.close();
      entries.delete(path);
    }
  }
  function entryOf(path: string): Entry {
    const known = entries.get(path);
    if (known) {
      entries.delete(path);
      entries.set(path, known);
      return known;
    }
    const entry: Entry = {
      settled: false,
      done: open(path).then((image) => { entry.image = image; return image; }, () => undefined).then((image) => {
        entry.settled = true;
        arrivals++;
        tidy(entry);
        return image;
      }),
    };
    entries.set(path, entry);
    return entry;
  }

  return {
    get: (path) => (path ? entryOf(path).image : undefined),
    load: (path) => (path ? entryOf(path).done : Promise.resolve(undefined)),
    settled: (path) => !path || entryOf(path).settled,
    get arrivals() { return arrivals; },
  };
}

/** Lit une image de `public` et la décompresse, sans arrêter le jeu. À celui qui la demande de la garder. */
export async function openPicture(path: string): Promise<ImageBitmap> {
  const response = await fetch(publicFile(path));
  if (!response.ok) throw new Error(`Image introuvable : ${path}`);
  return createImageBitmap(await response.blob());
}
export const pictures = createPictures(openPicture);

/** Le jeu calme ne montre que la première image de chaque geste : elles ont leur petite planche (tools/poses.py), six fois plus légère. */
export const posesOf = (file: string): string => file.replace("heros/", "heros/poses/");
