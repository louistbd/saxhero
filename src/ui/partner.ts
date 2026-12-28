/** L'autre musicien : il répond dans « L'écho », et joue l'air dans un duo. Jamais du même instrument que le joueur : on ne confond pas les deux. */
import type { InstrumentId } from "../core/instruments";

/** `voice` : un `id` de VOICES. */
export const PARTNER: Readonly<Record<InstrumentId, { readonly voice: string; readonly name: string; readonly the: string }>> = {
  sax: { voice: "trompette", name: "Trompette", the: "La trompette" }, trompette: { voice: "alto", name: "Saxophone", the: "Le saxophone" },
};
