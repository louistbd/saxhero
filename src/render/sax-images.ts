/** Les images du sax, fabriquées par tools/sax-3d.py : l'instrument au repos, chaque clé enfoncée, et l'ombre. */
import { publicFile } from "../files";
import { SAX_IMAGE } from "./sax-data";
import { layer } from "./layers";

export interface SaxImages {
  readonly rest: CanvasImageSource;
  readonly keys: CanvasImageSource;
  readonly shadow: CanvasImageSource;
  /** Réduction déjà appliquée : 1, 2 ou 4. */
  readonly reduced: number;
}

let loaded: SaxImages[] | undefined;
let loading: Promise<void> | undefined;

async function image(path: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = publicFile(path);
  await img.decode();
  return img;
}

/** Image réduite de moitié : chaque pixel est la moyenne de quatre. */
function half(source: CanvasImageSource, width: number, height: number): HTMLCanvasElement {
  const [canvas, ctx] = layer(width / 2, height / 2);
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/** Charge les images une seule fois ; un échec permet de réessayer. */
export function loadSax(): Promise<void> {
  loading ??= Promise.all([image("sax/repos.webp"), image("sax/cles.webp"), image("sax/ombre.webp")]).then(([rest, keys, shadow]) => {
    const { width, height } = SAX_IMAGE;
    const [w, h] = [keys.naturalWidth, keys.naturalHeight];
    const middle = { rest: half(rest, width, height), keys: half(keys, w, h), shadow, reduced: 2 };
    loaded = [
      { rest, keys, shadow, reduced: 1 },
      middle,
      { rest: half(middle.rest, width / 2, height / 2), keys: half(middle.keys, w / 2, h / 2), shadow, reduced: 4 },
    ];
  }, (error: unknown) => {
    loading = undefined;
    throw error;
  });
  return loading;
}

/** La plus petite version encore assez grande pour `height` pixels d'écran ; rien tant que tout n'est pas chargé. */
export function saxImages(height: number): SaxImages | undefined {
  return loaded?.findLast((v) => SAX_IMAGE.height / v.reduced >= height) ?? loaded?.[0];
}
