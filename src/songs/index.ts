import type { SongSource } from "../core/notation";
import { cancan } from "./cancan";
import { carmen } from "./carmen";
import { entertainer } from "./entertainer";
import { facettes } from "./facettes";
import { jingle } from "./jingle";
import { lac } from "./lac";
import { lumiere } from "./lumiere";
import { montagne } from "./montagne";
import { saints } from "./saints";
import { trottoir } from "./trottoir";
import { velours } from "./velours";

/** Les nouveaux d'abord, puis les anciens ; dans chaque groupe, du plus facile au plus difficile. */
export const SONGS: readonly SongSource[] = [lumiere, trottoir, facettes, saints, velours, entertainer, jingle, lac, carmen, montagne, cancan];
