/**
 * Rend le son du jeu hors ligne dans Chromium, le mesure, et s'arrête en erreur si une limite est dépassée.
 *
 *   node tools/mesurer-son.mjs [dossier où écrire des mp3 d'écoute]
 *
 * VOIX=alto mesure ce sax-là (l'alto sinon) ; VOIX=trompette, la trompette, avec les morceaux dans son ton. NOTES=80,83 ne tient que ces notes. MORCEAUX=lumiere,saints ne mesure que ceux-là. COURT=1 s'arrête après les notes et les gestes, sans les morceaux. DUO=1 fait jouer l'air par l'autre instrument. DETAIL=1 donne chaque note.
 * Il faut Playwright (installé globalement ou non) et ffmpeg pour les mp3.
 */
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { join } from "node:path";
import { createServer } from "vite";

const { chromium } = createRequire(import.meta.url)("playwright");
const SR = 48000;
/** Le vibrato du soprano est celui du musicien : son volume bouge davantage. Le sax joué doucement s'épanouit après l'attaque : on mesure le temps pour atteindre la moitié de son niveau. */
const LIMIT = { attack: 0.05, cents: 12, sway: process.env.VOIX === "soprano" ? 10 : 7 };
const server = await createServer({ server: { port: 5199 }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
const page = await browser.newPage();
page.on("pageerror", (e) => console.log("erreur de page :", e.message));
await page.route("**/mesure", (r) => r.fulfill({ contentType: "text/html", body: "<!doctype html>" }));
await page.goto(`http://localhost:${server.config.server.port}/mesure`);
await page.evaluate(async () => {
  const [studio, engine, notation, songs, timbre, instruments, transpose, duo] = await Promise.all(
    ["studio.ts", "engine.ts", "../core/notation.ts", "../songs/index.ts", "timbre.ts", "../core/instruments.ts", "../core/transpose.ts", "../core/duo.ts"].map((f) => import(new URL(f, `${location.origin}/src/audio/`).href)));
  // Un seul décodage par fichier : les sons décodés se partagent entre les rendus.
  const decoded = new Map();
  const read = async (f) => f;
  window.choose = (id, two) => {
    window.voice = Object.values(timbre.VOICES).flat().find((v) => v.id === id) ?? timbre.VOICES.sax[0];
    // En duo, l'autre musicien joue de l'autre instrument, avec sa première voix.
    window.partner = two ? timbre.VOICES[window.voice.instrument === "sax" ? "trompette" : "sax"][0] : undefined;
    const written = (s) => transpose.songFor(s, window.voice.instrument);
    window.api = { ...engine, ...notation, SONGS: songs.SONGS.map((s) => (two ? duo.secondVoice(written(s), window.partner.id) : written(s))) };
    const { transposition, lowest, highest } = instruments.INSTRUMENTS[window.voice.instrument];
    return { transposition, lowest, highest };
  };
  const pack = (a) => {
    const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
    let s = "";
    for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768));
    return btoa(s);
  };
  window.render = async (seconds, setup) => {
    const ctx = new OfflineAudioContext(2, Math.ceil(seconds * 48000), 48000);
    const decode = ctx.decodeAudioData.bind(ctx);
    ctx.decodeAudioData = (f) => {
      if (!decoded.has(f)) decoded.set(f, fetch(`/sons/${f}`).then((r) => r.arrayBuffer()).then(decode));
      return decoded.get(f);
    };
    const s = new studio.Studio(ctx);
    s.useVoice(window.voice);
    await s.load(read);
    if (window.partner) await s.loadVoice(window.partner, read);
    await setup(s, ctx);
    const out = await ctx.startRendering();
    return [pack(out.getChannelData(0)), pack(out.getChannelData(1))];
  };
});
/** L'instrument mesuré : son étendue écrite, et de la note écrite à la note entendue. */
const { transposition, lowest, highest } = await page.evaluate(([v, two]) => window.choose(v, two), [process.env.VOIX, !!process.env.DUO]);
const unpack = (s) => { const b = Buffer.from(s, "base64"); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };

const failures = [];
const check = (ok, text) => { if (!ok) failures.push(text); };
const rms = (a, from, seconds) => {
  let s = 0; const i0 = Math.round(from * SR), n = Math.round(seconds * SR);
  for (let i = i0; i < i0 + n; i++) s += (a[i] ?? 0) ** 2;
  return Math.sqrt(s / n);
};
const db = (x) => 20 * Math.log10(x + 1e-9);
const peak = (a) => a.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
/** Hauteur en cents autour de la note attendue, moyennée sur des cycles de vibrato. */
function cents(a, at, midi) {
  const f0 = 440 * 2 ** ((midi - 69) / 12), W = 2400, all = [];
  for (let k = 0; k < 8; k++) {
    const p = Math.round((at + (k / 8) * (1 / 5.1)) * SR);
    // Trois périodes d'un coup pour la finesse, et la moitié pour repérer une erreur d'octave.
    const diff = (lag) => { let s = 0, e = 0; for (let i = 0; i < W; i++) { s += (a[p + i] - a[p + i + lag]) ** 2; e += a[p + i] ** 2; } return s / (e + 1e-12); };
    const T = (SR / f0) * 3, lo = Math.floor(T * 0.96), hi = Math.ceil(T * 1.04);
    let best = lo, d = Infinity;
    for (let l = lo; l <= hi; l++) { const v = diff(l); if (v < d) [d, best] = [v, l]; }
    const [x, y, z] = [diff(best - 1), d, diff(best + 1)];
    all.push(1200 * Math.log2((SR * 3) / (best + (x - z) / (2 * (x - 2 * y + z))) / f0));
    if (diff(Math.round(SR / f0 / 2)) < 0.1) all.push(1200);
  }
  return all.reduce((s, x) => s + x, 0) / all.length;
}

console.log("== Le joueur : une note tenue 9 s, sur toute l'étendue");
let worst = { attack: 0, cents: 0, sway: 0 };
const levels = [];
const held = process.env.NOTES?.split(",").map(Number) ?? Array.from({ length: highest - lowest + 1 }, (_, i) => lowest + i);
for (let first = 0; first < held.length; first += 11) {
  const midis = held.slice(first, first + 11);
  const all = await page.evaluate((midis) => Promise.all(midis.map((m) => window.render(9, (s) => s.play({ breath: 1, pitch: m })))), midis);
  midis.forEach((m, i) => {
    const a = unpack(all[i][0]);
    const steady = rms(a, 1, 7.5);
    let attack = 0;
    while (rms(a, attack, 0.004) < steady * 0.5) attack += 0.001;
    const slices = Array.from({ length: 84 }, (_, k) => db(rms(a, 0.5 + k * 0.1, 0.1)));
    const sway = Math.max(...slices) - Math.min(...slices);
    const c = [0.25, 1.5, 5, 8.6].map((t) => cents(a, t, m + transposition));
    const off = Math.max(...c.map(Math.abs));
    worst = { attack: Math.max(worst.attack, attack), cents: Math.max(worst.cents, off), sway: Math.max(worst.sway, sway) };
    levels.push(db(steady));
    check(attack < LIMIT.attack, `note ${m} : attaque de ${(attack * 1000).toFixed(0)} ms`);
    check(off < LIMIT.cents, `note ${m} : ${off.toFixed(1)} cents`);
    check(sway < LIMIT.sway, `note ${m} : niveau qui varie de ${sway.toFixed(1)} dB pendant la tenue`);
    if (process.env.DETAIL) console.log(m, (attack * 1000).toFixed(0) + " ms", c.map((x) => x.toFixed(1)).join(" "), sway.toFixed(1) + " dB", db(steady).toFixed(1), peak(a).toFixed(2));
  });
}
console.log(`attaque ≤ ${(worst.attack * 1000).toFixed(0)} ms, justesse ≤ ${worst.cents.toFixed(1)} cents, tenue ≤ ${worst.sway.toFixed(1)} dB, niveaux ${Math.min(...levels).toFixed(1)} à ${Math.max(...levels).toFixed(1)} dB`);

console.log("== Gestes : attaque, liaison, nouvelle attaque, relâchement");
{
  const a = unpack((await page.evaluate(() => window.render(3, async (s, ctx) => {
    s.play({ breath: 1, pitch: 74 });
    const at = (t, state) => ctx.suspend(t).then(() => { s.play(state); return ctx.resume(); });
    at(0.6, { breath: 1, pitch: 76 });
    at(1.2, { breath: 2, pitch: 76 });
    at(1.8, { breath: 0, pitch: 76 });
  })))[0]);
  const low = (from, to) => { let m = 1; for (let t = from; t < to; t += 0.002) m = Math.min(m, rms(a, t, 0.008)); return db(m / rms(a, 0.4, 0.15)); };
  const slur = low(0.59, 0.66), tongue = low(1.19, 1.25), after = db(rms(a, 2.1, 0.05) / rms(a, 1.6, 0.15));
  console.log(`creux à la liaison ${slur.toFixed(1)} dB, à la réattaque ${tongue.toFixed(1)} dB, 0,3 s après le relâchement ${after.toFixed(1)} dB`);
  check(slur > -6, "la note liée se troue");
  // La grande salle du soprano remplit une partie du creux.
  check(tongue < (process.env.VOIX === "soprano" ? -5 : -6), "la réattaque ne s'entend pas");
  check(after < -20, "le son traîne après le souffle");
  check(Math.abs(cents(a, 0.8, 76 + transposition)) < LIMIT.cents, "la note liée n'est pas à la bonne hauteur");
}

console.log("== Morceaux : crête, niveau, écart sax/orchestre");
const songs = process.env.COURT ? [] : await page.evaluate(() => window.api.SONGS.map((s) => s.id)).then((all) => all.filter((id) => !process.env.MORCEAUX || process.env.MORCEAUX.split(",").includes(id)));
await Promise.all(songs.map(async (id) => {
  const stem = async (volumes, melody, part) => (await page.evaluate(([id, volumes, melody, part]) => {
    const { SONGS, compileScore, makeTimeline, planBand } = window.api;
    const score = compileScore(SONGS.find((s) => s.id === id));
    const timeline = makeTimeline(score, 1);
    // Un instrument seul : la dernière partie du morceau suffit, tout le monde y joue.
    const fromTick = part ? score.measures[Math.floor(score.measures.length * 0.6)].tick : 0;
    return window.render(timeline.duration - timeline.seconds(fromTick) + 1.5, (s) => {
      s.setVolumes(volumes);
      const plan = planBand(s, { timeline, fromTick, toTick: score.ticks, startAt: 0.1, countInBeats: 0, melody, metronome: false, part }, s.openBand());
      for (const p of plan) p.play(p.at);
    });
  }, [id, volumes, melody, part])).map(unpack);
  // Deux pistes aux volumes par défaut du jeu ; le mélange est leur somme (le mixage est linéaire sous 0,8).
  // En duo, la piste du sax contient les deux voix : on en retire l'autre musicien pour les comparer.
  const [band, sax, other] = await Promise.all([stem({ sax: 0, band: 0.7, clicks: 0 }, false), stem({ sax: 0.9, band: 0, clicks: 0 }, true), process.env.DUO && stem({ sax: 0.9, band: 0, clicks: 0 }, false)]);
  const mix = (s, b) => sax.map((c, k) => c.map((v, i) => v * s + band[k][i] * b));
  const both = mix(1, 1), max = mix(1 / 0.9, 1 / 0.7);
  const active = (a) => { // niveau des moments où ça joue
    const s = []; for (let t = 0; t < a.length / SR - 0.4; t += 0.4) s.push(rms(a, t, 0.4));
    const loud = s.filter((x) => x > Math.max(...s) * 0.1); return db(Math.sqrt(loud.reduce((p, x) => p + x * x, 0) / loud.length));
  };
  const p = Math.max(peak(max[0]), peak(max[1])), player = other ? sax[0].map((v, i) => v - other[0][i]) : sax[0], gap = active(player) - active(band[0]);
  if (other) console.log(`${id} : le joueur dépasse l'autre musicien de ${(active(player) - Math.max(active(other[0]), active(other[1]))).toFixed(1)} dB (${active(other[0]).toFixed(1)} à gauche, ${active(other[1]).toFixed(1)} à droite)`);
  const over = max[0].reduce((n, v) => n + (Math.abs(v) > 0.8 ? 1 : 0), 0);
  console.log(`${id} : ${(both[0].length / SR - 1.5).toFixed(1)} s, crête à fond ${p.toFixed(2)}, orchestre ${active(band[0]).toFixed(1)} dB (crête ${peak(band[0]).toFixed(2)}), sax ${active(player).toFixed(1)} dB, écart ${gap.toFixed(1)} dB, ${over} échantillons arrondis`);
  check(over < 50, `${id} : sature`);
  check(gap > 2.5 && gap < 7.5, `${id} : équilibre sax/orchestre de ${gap.toFixed(1)} dB`);
  if (process.env.DETAIL) {
    const parts = ["bass", "ebass", "piano", "keys", "guitar", "banjo", "strings", "horn", "drums"];
    const alone = await Promise.all(parts.map((x) => stem({ sax: 0, band: 0.7, clicks: 0 }, false, x)));
    console.log("  " + parts.map((x, i) => `${x} ${peak(alone[i][0]) ? active(alone[i][0]).toFixed(1) : "—"}`).join("  ") + " dB");
  }
  if (process.argv[2]) {
    const inter = new Float32Array(both[0].length * 2);
    both[0].forEach((v, i) => { inter[2 * i] = v; inter[2 * i + 1] = both[1][i]; });
    execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "f32le", "-ar", String(SR), "-ac", "2", "-i", "-", "-b:a", "160k", join(process.argv[2], `${id}${process.env.VOIX ? `-${process.env.VOIX}` : ""}.mp3`)], { input: Buffer.from(inter.buffer) });
  }
}));

if (!process.env.COURT) {
  console.log("== En direct : horloge, avance et arrêt");
  const r = await page.evaluate(async () => {
    const { createAudioEngine, SONGS, compileScore, makeTimeline } = window.api;
    const e = createAudioEngine();
    const steps = [];
    const t0 = performance.now();
    await e.load((x) => steps.push(x));
    const load = performance.now() - t0;
    await e.unlock();
    const timeline = makeTimeline(compileScore(SONGS[0]), 1);
    const h = e.startBand({ timeline, fromTick: 192, toTick: timeline.score.ticks, startAt: e.clock() + 1, countInBeats: 2, melody: true, metronome: true });
    const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
    await wait(700);
    const a = e.heard(), pa = performance.now();
    await wait(500);
    const drift = e.heard() - a - (performance.now() - pa) / 1000;
    const s0 = performance.now();
    h.stop(); h.stop();
    return { load, drift, stop: performance.now() - s0, last: steps.at(-1), rising: steps.every((x, i) => !i || x >= steps[i - 1]), late: e.clock() - e.heard() };
  });
  console.log(`chargement ${r.load.toFixed(0)} ms, dérive de heard() ${(r.drift * 1000).toFixed(1)} ms, stop() en ${r.stop.toFixed(1)} ms, latence annoncée ${(r.late * 1000).toFixed(0)} ms`);
  check(Math.abs(r.drift) < 0.02, "heard() dérive");
  check(r.last === 1 && r.rising, "progression du chargement fausse");
}
await browser.close();
await server.close();
console.log(failures.length ? `\n${failures.length} problème(s) :\n- ${failures.join("\n- ")}` : "\nTout est dans les limites.");
process.exit(failures.length ? 1 : 0);
