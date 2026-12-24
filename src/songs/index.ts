import type { SongSource } from "../core/notation";
import { afteryouvegone } from "./afteryouvegone";
import { anatole } from "./anatole";
import { aurevoir } from "./aurevoir";
import { avalon } from "./avalon";
import { bailey } from "./bailey";
import { blackbird } from "./blackbird";
import { blueskies } from "./blueskies";
import { brume } from "./brume";
import { butnotforme } from "./butnotforme";
import { cancan } from "./cancan";
import { carmen } from "./carmen";
import { chariot } from "./chariot";
import { charleston } from "./charleston";
import { cucaracha } from "./cucaracha";
import { embraceable } from "./embraceable";
import { entertainer } from "./entertainer";
import { facettes } from "./facettes";
import { frankie } from "./frankie";
import { georgia } from "./georgia";
import { glory } from "./glory";
import { grace } from "./grace";
import { greensleeves } from "./greensleeves";
import { honeysuckle } from "./honeysuckle";
import { hongroise } from "./hongroise";
import { indiana } from "./indiana";
import { jingle } from "./jingle";
import { joie } from "./joie";
import { lac } from "./lac";
import { ladybegood } from "./ladybegood";
import { loveforsale } from "./loveforsale";
import { loveme } from "./loveme";
import { lovercome } from "./lovercome";
import { lumiere } from "./lumiere";
import { manilove } from "./manilove";
import { mapleleaf } from "./mapleleaf";
import { minuitbleu } from "./minuitbleu";
import { misbehavin } from "./misbehavin";
import { montagne } from "./montagne";
import { motherless } from "./motherless";
import { mybaby } from "./mybaby";
import { quartdetour } from "./quartdetour";
import { rhythm } from "./rhythm";
import { ritz } from "./ritz";
import { riverside } from "./riverside";
import { russianlullaby } from "./russianlullaby";
import { sable } from "./sable";
import { saints } from "./saints";
import { singinrain } from "./singinrain";
import { softly } from "./softly";
import { someone } from "./someone";
import { stardust } from "./stardust";
import { stlouis } from "./stlouis";
import { sunnyside } from "./sunnyside";
import { sweetgeorgia } from "./sweetgeorgia";
import { teafortwo } from "./teafortwo";
import { trottoir } from "./trottoir";
import { valse } from "./valse";
import { velours } from "./velours";
import { whoopee } from "./whoopee";
import { yeuxnoirs } from "./yeuxnoirs";
import { zigzag } from "./zigzag";

/** Du plus facile au plus difficile. Le premier sert aussi à l'écran titre et à la première visite. */
export const SONGS: readonly SongSource[] = [
  lumiere, jingle, trottoir, saints, joie, aurevoir, motherless, minuitbleu, chariot, frankie, brume, georgia, sunnyside, embraceable, blackbird, whoopee, blueskies, greensleeves, russianlullaby, cucaracha, singinrain, teafortwo, avalon, someone,
  facettes, velours, lac, carmen, grace, glory, yeuxnoirs, bailey, riverside, sable, valse, mybaby, sweetgeorgia, ladybegood, indiana, honeysuckle, misbehavin, loveme, stardust, stlouis, loveforsale, quartdetour, anatole, butnotforme, manilove,
  entertainer, montagne, cancan, hongroise, zigzag, mapleleaf, rhythm, softly, charleston, afteryouvegone, ritz, lovercome,
];
