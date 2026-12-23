/**
 * Doigtés de l'alto.
 *
 * `soundingPitch` simule le mécanisme : chaque tampon est ouvert ou fermé selon les clés, et la note
 * est donnée par le premier trou ouvert en partant du bec. Les doigtés alternatifs et les erreurs
 * en découlent sans liste. C'est une simplification : un vrai sax baisse ou étouffe un peu la note
 * quand des trous sont fermés sous le premier trou ouvert.
 */
import { fingering, type Fingering, type SaxKey } from "./keys";
import { HIGHEST_WRITTEN, midiToPitch, frenchName } from "./pitch";

/** Notes écrites des trous, sans la clé d'octave. */
const N = { Bb3: 58, B3: 59, C4: 60, Cs4: 61, D4: 62, Eb4: 63, E4: 64, F4: 65, Fs4: 66, G4: 67, Gs4: 68, A4: 69, Bb4: 70, B4: 71, C5: 72, Cs5: 73 } as const;

/** Clés de paume et de côté du registre aigu, de la plus basse à la plus haute. */
const HIGH_KEYS: readonly SaxKey[] = ["paumeRe", "paumeMib", "coteMi", "paumeFa", "faDieseAigu"];

/** Demi-tons gagnés au-dessus du do♯ ouvert, de 0 (aucune clé aiguë) à 5 (fa♯). */
function highKeyLevel(keys: Fingering): number {
  let top = 0;
  HIGH_KEYS.forEach((k, i) => { if (keys.has(k)) top = i + 1; });
  if (top === 0) return 0;
  const missing = HIGH_KEYS.slice(0, top - 1).filter((k) => !keys.has(k)).length;
  // À partir du mi, une seule clé oubliée baisse à peine la note ; au-delà elle descend.
  const tolerated = top >= 3 ? 1 : 0;
  return Math.max(1, top - Math.max(0, missing - tolerated));
}

/** Premier trou ouvert en partant du bec, sans l'octave. */
function basePitch(keys: Fingering): number {
  const has = (k: SaxKey): boolean => keys.has(k);
  const high = highKeyLevel(keys);
  if (high > 0) return N.Cs5 + high;

  const g1 = has("g1") || has("bis"); // l'index couvre les deux
  const g2 = has("g2");
  const rightHand = has("d1") || has("d2") || has("d3");

  if (!g1 && !g2) return N.Cs5;
  if (!g1 || has("coteDo")) return N.C5;
  // Le tampon du si♭ se ferme avec le bis, le majeur, ou n'importe quel doigt de la main droite.
  if (!has("bis") && !g2 && !rightHand) return N.B4;
  if (!g2 || has("coteSib")) return N.Bb4;
  if (!has("g3")) return N.A4;
  // Sol♯ articulé : les clés graves de l'auriculaire l'ouvrent aussi, la main droite le referme.
  const gSharp = has("solDiese") || has("doDieseGrave") || has("siGrave") || has("siBemolGrave");
  if (!rightHand) return gSharp ? N.Gs4 : N.G4;
  if (!has("d1") || has("faDieseTrille")) return N.Fs4;
  if (!has("d2")) return N.F4;
  if (!has("d3")) return N.E4;
  if (has("cleMib")) return N.Eb4;
  if (has("siBemolGrave")) return N.Bb3;
  if (has("siGrave")) return N.B3;
  if (has("doDieseGrave")) return N.Cs4;
  return has("cleDo") ? N.C4 : N.D4;
}

/** Note écrite (MIDI) que produit cette combinaison de clés. */
export function soundingPitch(keys: Fingering): number {
  const octave = keys.has("octave");
  // « Fourche » : mi, fa et fa♯ aigus sans les clés de paume.
  if (octave && keys.has("faFourche") && keys.has("g2")) {
    if (keys.has("g3")) return 88;
    return keys.has("coteSib") || keys.has("faDieseAigu") ? 90 : 89;
  }
  return Math.min(HIGHEST_WRITTEN, basePitch(keys) + (octave ? 12 : 0));
}

export interface NamedFingering {
  readonly name: string;
  readonly keys: Fingering;
}

const f = (name: string, ...keys: SaxKey[]): NamedFingering => ({ name, keys: fingering(...keys) });
const SOL: SaxKey[] = ["g1", "g2", "g3"];
const RE: SaxKey[] = [...SOL, "d1", "d2", "d3"];

function buildChart(): ReadonlyMap<number, readonly NamedFingering[]> {
  const low: [number, NamedFingering[]][] = [
    [N.D4, [f("normal", ...RE)]],
    [N.Eb4, [f("normal", ...RE, "cleMib")]],
    [N.E4, [f("normal", ...SOL, "d1", "d2")]],
    [N.F4, [f("normal", ...SOL, "d1")]],
    [N.Fs4, [f("normal", ...SOL, "d2"), f("trille", ...SOL, "d1", "faDieseTrille")]],
    [N.G4, [f("normal", ...SOL)]],
    [N.Gs4, [f("normal", ...SOL, "solDiese")]],
    [N.A4, [f("normal", "g1", "g2")]],
    [N.Bb4, [
      f("clé de côté", "g1", "g2", "coteSib"),
      f("bis", "g1", "bis"),
      f("fourche avec l'index droit", "g1", "d1"),
      f("fourche avec le majeur droit", "g1", "d2"),
    ]],
    [N.B4, [f("normal", "g1")]],
    [N.C5, [f("normal", "g2"), f("clé de côté", "g1", "coteDo")]],
    [N.Cs5, [f("aucune clé")]],
  ];
  const chart = new Map<number, NamedFingering[]>([
    [N.Bb3, [f("normal", ...RE, "cleDo", "siBemolGrave"), f("sans la clé de do", ...RE, "siBemolGrave")]],
    [N.B3, [f("normal", ...RE, "cleDo", "siGrave"), f("sans la clé de do", ...RE, "siGrave")]],
    [N.C4, [f("normal", ...RE, "cleDo")]],
    [N.Cs4, [f("normal", ...RE, "cleDo", "doDieseGrave"), f("sans la clé de do", ...RE, "doDieseGrave")]],
    ...low,
  ]);
  for (const [midi, list] of low)
    chart.set(midi + 12, list.map((x) => f(x.name === "aucune clé" ? "octave seule" : x.name, "octave", ...x.keys)));
  chart.get(74)!.push(f("clé de paume, sans octave", "paumeRe"));
  chart.set(86, [f("paume", "octave", "paumeRe")]);
  chart.set(87, [f("paume", "octave", "paumeRe", "paumeMib")]);
  chart.set(88, [f("paume", "octave", "paumeRe", "paumeMib", "coteMi"), f("fourche", "octave", "faFourche", "g2", "g3")]);
  chart.set(89, [f("paume", "octave", "paumeRe", "paumeMib", "paumeFa", "coteMi"), f("fourche", "octave", "faFourche", "g2")]);
  chart.set(90, [
    f("paume", "octave", "paumeRe", "paumeMib", "paumeFa", "coteMi", "faDieseAigu"),
    f("fourche + si♭", "octave", "faFourche", "g2", "coteSib"),
    f("fourche + fa♯", "octave", "faFourche", "g2", "faDieseAigu"),
  ]);
  return chart;
}

/** Tablature du jeu : pour chaque note écrite, le doigté principal puis les alternatifs. */
export const FINGERING_CHART = buildChart();

export function fingeringsFor(midi: number): readonly NamedFingering[] {
  const list = FINGERING_CHART.get(midi);
  if (!list) throw new Error(`Hors de l'étendue de l'alto : ${frenchName(midiToPitch(midi))} (${midi})`);
  return list;
}

export const primaryFingering = (midi: number): Fingering => fingeringsFor(midi)[0]!.keys;

/** Le doigté répertorié exactement égal à ces clés, s'il existe. */
export function whichFingering(keys: Fingering): NamedFingering | undefined {
  return FINGERING_CHART.get(soundingPitch(keys))?.find(
    (c) => c.keys.size === keys.size && [...c.keys].every((k) => keys.has(k)),
  );
}
