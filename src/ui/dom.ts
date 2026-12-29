/** Petite aide pour construire les écrans. */
type Child = Node | string | number | false | undefined | null;
type Props<K extends keyof HTMLElementTagNameMap> = Partial<
  Omit<HTMLElementTagNameMap[K], "style" | "dataset" | "children">
> & { class?: string; style?: string; data?: Record<string, string>; aria?: Record<string, string>; role?: string };

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props<K> = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  const { class: className, style, data, aria, role, ...rest } = props;
  if (className) el.className = className;
  if (style) el.style.cssText = style;
  if (role) el.setAttribute("role", role);
  for (const [k, v] of Object.entries(data ?? {})) el.dataset[k] = v;
  for (const [k, v] of Object.entries(aria ?? {})) el.setAttribute(`aria-${k}`, v);
  Object.assign(el, rest);
  el.append(...children.filter((c): c is Node | string | number => c !== false && c !== undefined && c !== null).map((c) => (typeof c === "number" ? String(c) : c)));
  return el;
}

/** Enregistre un fichier dans les téléchargements. */
export function download(content: Blob, name: string): void {
  const address = URL.createObjectURL(content);
  h("a", { href: address, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(address), 10_000);
}

export interface Surface {
  readonly canvas: HTMLCanvasElement;
  readonly width: number;
  readonly height: number;
  /** Contexte remis à zéro, à l'échelle de l'écran. */
  begin(): CanvasRenderingContext2D;
  destroy(): void;
}

/** Canvas qui suit la taille de son élément et la densité de l'écran. */
export function surface(className: string, label: string): Surface {
  const canvas = h("canvas", { class: className, role: "img", aria: { label } });
  const ctx = canvas.getContext("2d")!;
  let width = 1;
  let height = 1;
  const observer = new ResizeObserver(([entry]) => {
    width = Math.max(1, entry!.contentRect.width);
    height = Math.max(1, entry!.contentRect.height);
  });
  observer.observe(canvas);
  return {
    canvas,
    get width() { return width; },
    get height() { return height; },
    begin() {
      const scale = Math.min(3, devicePixelRatio || 1);
      const w = Math.round(width * scale);
      const hh = Math.round(height * scale);
      if (canvas.width !== w || canvas.height !== hh) {
        canvas.width = w;
        canvas.height = hh;
      }
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.clearRect(0, 0, width, height);
      return ctx;
    },
    destroy: () => observer.disconnect(),
  };
}

/** Une image de taille fixe, hors de la page. */
export function plate(width: number, height: number): Surface {
  const canvas = h("canvas", { width, height });
  const ctx = canvas.getContext("2d")!;
  return {
    canvas, width, height,
    begin() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, width, height);
      return ctx;
    },
    destroy: () => {},
  };
}

/** Rappelle `draw` à chaque image jusqu'à l'arrêt, avec l'heure de l'image : elle avance plus régulièrement que `performance.now()`. */
export function everyFrame(draw: (frameMs: number) => void): () => void {
  let id = requestAnimationFrame(function loop(frameMs) {
    id = requestAnimationFrame(loop);
    draw(frameMs);
  });
  return () => cancelAnimationFrame(id);
}
