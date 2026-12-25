/**
 * Apprend les habitudes d'accords des morceaux du jeu et les écrit dans src/core/harmony.data.ts : quelles notes la mélodie, la basse
 * et l'accompagnement jouent sur chaque famille d'accords, quels accords reviennent dans un ton, et lequel suit lequel.
 * À relancer si on ajoute beaucoup de morceaux : node tools/apprendre-accords.mjs
 */
import { writeFileSync } from "node:fs";
import { createServer } from "vite";

const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const [{ SONGS }, { compileScore, parseChords, TICKS }, { arrange }, { BASS_BELOW, familyOf }] = await Promise.all(
  ["songs/index", "core/notation", "audio/band", "core/harmony"].map((file) => server.ssrLoadModule(`/src/${file}.ts`)),
);

/** On part d'un petit nombre partout, pour que rien ne soit impossible. */
const table = (rows, columns, start) => Array.from({ length: rows }, () => Array(columns).fill(start));
const [melody, bass, band] = [table(4, 12, 1), table(4, 12, 0.5), table(4, 12, 0.5)];
const degrees = table(12, 4, 0.5);
const inMode = [table(12, 4, 0), table(12, 4, 0)];
const next = table(4, 48, 0.3);
const mod = (n) => ((n % 12) + 12) % 12;

for (const song of SONGS) {
  if (song.beats === 2) continue;
  const score = compileScore(song);
  const beats = score.ticks / TICKS;
  const tonic = mod((song.fifths - 3) * 7);
  const chords = Array.from({ length: beats }, (_, b) => {
    const chord = parseChords(score.chords.findLast((c) => c.tick <= b * TICKS).symbol);
    return { root: mod(chord.root), family: familyOf(chord.intervals) };
  });
  // Ni l'introduction ni la dernière mesure : la mélodie n'y est pas.
  const from = Math.floor(score.notes[0].tick / TICKS / song.beats) * song.beats;
  const to = beats - song.beats;
  const [first, last] = [chords[from], chords[to - 1]];
  const sixth = (chord) => mod(chord.root - tonic) === 9;
  const minor = (sixth(last) && (last.family === 1 || last.family === 2)) || (sixth(first) && first.family === 2 && last.root !== tonic);
  const others = arrange(score).filter((e) => e.part !== "drums");
  for (let b = from; b < to; b++) {
    const { root, family } = chords[b];
    const add = (into, midi, tick, ticks) => { into[family][mod(midi - root)] += Math.max(0, Math.min(tick + ticks, (b + 1) * TICKS) - Math.max(tick, b * TICKS)) / TICKS; };
    for (const n of score.notes) add(melody, n.midi - 9, n.tick, n.ticks);
    const here = others.filter((e) => e.tick < (b + 1) * TICKS && e.tick + e.ticks > b * TICKS);
    const lowest = Math.min(...here.map((e) => e.midi));
    for (const e of here) add(e.midi === lowest && lowest < BASS_BELOW ? bass : band, e.midi, e.tick, e.ticks);
    degrees[mod(root - tonic)][family]++;
    inMode[minor ? 1 : 0][mod(root - tonic)][family]++;
    const before = chords[b - 1];
    if (b > from && (before.root !== root || before.family !== family)) next[before.family][mod(root - before.root) * 4 + family]++;
  }
}
await server.close();
// Notre orchestre laisse souvent la fondamentale à la basse ; les autres la jouent aussi au piano. Elle compte donc comme la tierce.
for (const row of band) row[0] = Math.max(row[0], row[3], row[4]);

const sum = (row) => row.reduce((a, b) => a + b, 0);
const log = (share, cases) => Math.round(10 * Math.log(share * cases));
const byRow = (rows) => rows.map((row) => row.map((x) => log(x / sum(row), row.length)));
/** Peu de morceaux sont en mineur : on y mêle un peu des habitudes de tous. */
const mode = (rows) => rows.map((row, i) => row.map((x, f) => log((x + (60 * degrees[i][f]) / sum(degrees.flat())) / (sum(rows.flat()) + 60), 48)));
const text = (rows) => `[\n${rows.map((r) => `  [${r.join(", ")}],`).join("\n")}\n]`;
writeFileSync(new URL("../src/core/harmony.data.ts", import.meta.url), `/**
 * Habitudes d'accords des morceaux du jeu, calculées par tools/apprendre-accords.mjs : ne pas les corriger à la main.
 * En dixièmes de logarithme : 0 veut dire « ni plus ni moins que par hasard ». Familles : majeur, septième, mineur, diminué.
 */
type Table = readonly (readonly number[])[];
/** Par famille, puis par intervalle au-dessus de la fondamentale. */
export const MELODY: Table = ${text(byRow(melody))};
export const BASS: Table = ${text(byRow(bass))};
export const BAND: Table = ${text(byRow(band))};
/** Par degré au-dessus de la tonique majeure de l'armure, puis par famille : airs en majeur, puis en mineur. */
export const MAJOR: Table = ${text(mode(inMode[0]))};
export const MINOR: Table = ${text(mode(inMode[1]))};
/** Par famille de l'accord quitté, puis par saut de la fondamentale et famille de l'accord suivant. */
export const NEXT: Table = ${text(byRow(next))};
`);
console.log("src/core/harmony.data.ts :", SONGS.filter((s) => s.beats !== 2).length, "morceaux");
