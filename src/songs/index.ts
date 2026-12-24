import type { SongSource } from "../core/notation";
import { entertainer } from "./entertainer";
import { facettes } from "./facettes";
import { jingle } from "./jingle";
import { lumiere } from "./lumiere";
import { saints } from "./saints";
import { trottoir } from "./trottoir";
import { velours } from "./velours";

/** Du plus facile au plus difficile. Le premier sert aussi à l'écran titre et à la première visite. */
export const SONGS: readonly SongSource[] = [
  lumiere, jingle, trottoir, saints,
  facettes, velours,
  entertainer,
];
