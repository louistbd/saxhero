/** Pour les essais : un clavier qui ne dit pas plus de six touches à la fois. */
import { USUAL_ROOM } from "../core/fullKeyboard";

/**
 * `muet` : au-delà de six, il se tait jusqu'à ce qu'il ait de la place, comme celui d'un Mac et la plupart des claviers USB.
 * `premières` : il garde les six premières, et dit la suivante dès qu'une place se libère.
 */
export type Limit = "muet" | "premières";

export class NarrowKeyboard {
  /** Les touches vraiment enfoncées, dans l'ordre. */
  readonly #down = new Set<string>();
  /** Celles que l'ordinateur croit enfoncées. */
  readonly #told = new Set<string>();

  constructor(readonly limit: Limit, readonly tell: (code: string, down: boolean, at: number) => void) {}

  /** Un doigt bouge, à cette heure en millisecondes. */
  move(code: string, down: boolean, at: number): void {
    if (down) this.#down.add(code);
    else this.#down.delete(code);
    if (this.limit === "muet" && this.#down.size > USUAL_ROOM) return;
    // Il garde ce qu'il disait déjà, puis complète dans l'ordre.
    const seen = new Set([...new Set([...[...this.#told].filter((c) => this.#down.has(c)), ...this.#down])].slice(0, USUAL_ROOM));
    // Départs et arrivées tiennent dans le même message : tous à la même heure.
    for (const c of [...this.#told]) if (!seen.has(c)) { this.#told.delete(c); this.tell(c, false, at); }
    for (const c of seen) if (!this.#told.has(c)) { this.#told.add(c); this.tell(c, true, at); }
  }
}
