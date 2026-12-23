/**
 * Fabrique public/sons et src/audio/sounds.ts (le piano) à partir d'un paquet npm (CC BY 3.0, voir CREDITS.md).
 *
 *   node tools/fabriquer-sons.mjs [dossier de travail]
 *
 * Il faut npm et ffmpeg. Le paquet va dans un dossier temporaire, jamais dans le projet.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { crossing, encode, LEAD, normalise, onset, peak, rms, seconds, trimAttack, tuned } from "./ondes.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const OUT = join(ROOT, "public/sons");
const WORK = process.argv[2] ?? mkdtempSync(join(tmpdir(), "saxhero-sons-"));
const PACKAGES = { piano: "tonejs-instrument-piano-mp3@1.1.2" };
const NAMES = ["C", "Cs", "D", "Ds", "E", "F", "Fs", "G", "Gs", "A", "As", "B"];

function fetchPackage(kind) {
  const dir = join(WORK, kind);
  if (!existsSync(join(dir, "package"))) {
    mkdirSync(dir, { recursive: true });
    const tgz = execFileSync("npm", ["pack", PACKAGES[kind], "--silent"], { cwd: dir, encoding: "utf8" }).trim().split("\n").at(-1);
    execFileSync("tar", ["xzf", tgz], { cwd: dir });
  }
  return (midi) => join(dir, "package", `${NAMES[midi % 12]}${Math.floor(midi / 12) - 1}.mp3`);
}

const r4 = (x) => Number(x.toFixed(4));
mkdirSync(OUT, { recursive: true });

const piano = [];
const pianoFile = fetchPackage("piano");
for (let midi = 29; midi <= 85; midi += 4) {
  const { a, off } = tuned(pianoFile(midi), midi);
  const { sound } = trimAttack(a, rms(a, crossing(a, peak(a), 0.2), seconds(0.15)));
  const length = seconds(midi < 60 ? 3 : 2.2), fade = seconds(0.6);
  const out = sound.slice(0, length);
  for (let i = 0; i < fade; i++) out[length - 1 - i] *= (i / fade) ** 1.5;
  normalise(out, seconds(LEAD), seconds(0.4));
  encode(out, join(OUT, `piano-${midi}.mp3`));
  piano.push({ midi, onset: r4(onset(out)) });
  console.log(`piano ${midi}  ${off.toFixed(1)}  crête ${peak(out).toFixed(2)}`);
}

const line = (o) => `  { ${Object.entries(o).map(([k, v]) => `${k}: ${v}`).join(", ")} },`;
writeFileSync(join(ROOT, "src/audio/sounds.ts"), `/** Fabriqué par tools/fabriquer-sons.mjs : ne pas modifier à la main. Hauteurs réelles, temps en secondes. */

export interface Sound {
  readonly midi: number;
  /** Premier échantillon au-dessus de 10 % de la crête, avant encodage. */
  readonly onset: number;
}
export interface SaxSound extends Sound {
  readonly loopStart: number;
  readonly loopEnd: number;
}

export const PIANO_SOUNDS: readonly Sound[] = [
${piano.map(line).join("\n")}
];
`);
const total = readdirSync(OUT).reduce((s, f) => s + statSync(join(OUT, f)).size, 0);
console.log(`${readdirSync(OUT).length} fichiers, ${(total / 1e6).toFixed(2)} Mo`);
