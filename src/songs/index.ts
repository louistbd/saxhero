import type { SongSource } from "../core/notation";
import { entertainer } from "./entertainer";
import { saints } from "./saints";
import { velours } from "./velours";

/** Du plus facile au plus difficile. */
export const SONGS: readonly SongSource[] = [saints, velours, entertainer];
