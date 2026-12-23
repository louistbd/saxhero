/**
 * Lecteur minimal de LilyPond, juste assez pour docs/partitions/entertainer.ly : hauteurs relatives,
 * accords, durées, liaisons. Sert à écrire src/songs/entertainer.ts et à le contrôler dans les tests.
 */
export interface LyNote {
  /** Hauteurs avec leur orthographe : degré depuis do0 et numéro MIDI. Vide = silence. */
  readonly pitches: readonly { readonly degree: number; readonly midi: number }[];
  /** 1, 2, 4, 8, 16, 32. */
  readonly value: number;
  readonly dotted: boolean;
  readonly tied: boolean;
}

const LETTERS = "cdefgab";
const SEMITONES = [0, 2, 4, 5, 7, 9, 11];

/** Rend les mesures 1 à `last` d'une voix (`top` ou `bottom`), dans l'ordre de la gravure. */
export function readVoice(source: string, name: string, startOctave: number, last: number): LyNote[][] {
  const begin = source.indexOf("{", source.indexOf(`${name} = \\relative`)) + 1;
  // On s'arrête avant la troisième partie, dont les voix superposées ne nous servent pas.
  const end = source.indexOf("\\key f \\major", begin);
  const text = source.slice(begin, end)
    .replace(/%.*$/gm, "")
    .replace(/\\override[^\n]*|\\once[^\n]*/g, "")
    .replace(/\\markup \\italic|\\mark|\\change Staff =|\\bar|"[^"]*"/g, " ")
    .replace(/\\repeat volta 2|\\alternative|\\ottava #\d|\\[A-Za-z]+/g, " ")
    .replace(/\^\^|-\^|[_^](?=\s)|[()[\]{}]/g, " ")
    .replace(/#\d/g, " ")
    // « \clef treble », « \clef bass »
    .replace(/\btreble\b|\bbass\b/g, " ");
  let previous = startOctave * 7; // do de départ
  let value = 4;
  let dotted = false;
  const place = (letter: string, sign: string, octave: string): { degree: number; midi: number } => {
    const step = LETTERS.indexOf(letter);
    let degree = Math.floor(previous / 7) * 7 + step;
    while (degree - previous > 3) degree -= 7;
    while (degree - previous < -3) degree += 7;
    for (const c of octave) degree += c === "'" ? 7 : -7;
    previous = degree;
    const alter = sign === "is" ? 1 : sign === "es" || sign === "s" ? -1 : 0;
    return { degree, midi: 12 * (Math.floor(degree / 7) + 1) + SEMITONES[step]! + alter };
  };
  // La gravure omet des barres autour des reprises : on découpe par les durées (2/4), et les barres vérifient.
  const measures: LyNote[][] = [[]];
  let filled = 0;
  const token = /<([^>]+)>(\d*)(\.?)|([a-g])(is|es|s(?![a-z]))?([',]*)[!?]?(\d*)(\.?)|r(\d*)|(~)|(\|)|(\S)/g;
  for (const m of text.matchAll(token)) {
    if (m[12]) throw new Error(`Signe LilyPond inattendu : « ${m[12]} » près de « ${text.slice(m.index - 20, m.index + 20)} »`);
    if (m[11]) {
      if (filled !== 0.5) throw new Error(`Mesure ${measures.length} : barre mal placée`);
      continue;
    }
    if (m[10]) {
      const now = measures.at(-1)!;
      now.push({ ...now.pop()!, tied: true });
      continue;
    }
    if (filled === 0.5) {
      if (measures.length === last) break;
      measures.push([]);
      filled = 0;
    }
    const length = m[2] || m[7] || m[9];
    if (length) {
      value = Number(length);
      dotted = (m[3] || m[8]) === ".";
    }
    let pitches: { degree: number; midi: number }[] = [];
    if (m[1]) {
      for (const n of m[1].trim().split(/\s+/)) {
        const p = /^([a-g])(is|es|s)?([',]*)[!?]?$/.exec(n);
        if (!p) throw new Error(`Accord LilyPond illisible : « ${m[1]} »`);
        pitches.push(place(p[1]!, p[2] ?? "", p[3]!));
      }
      previous = pitches[0]!.degree; // la suite se lit depuis la première note de l'accord
    } else if (m[4]) pitches = [place(m[4], m[5] ?? "", m[6]!)];
    measures.at(-1)!.push({ pitches, value, dotted, tied: false });
    filled += (dotted ? 1.5 : 1) / value;
    if (filled > 0.5) throw new Error(`Mesure ${measures.length} : trop longue`);
  }
  return measures;
}

/** Transpose en gardant l'orthographe : `steps` degrés et `semitones` demi-tons. */
export function spell(p: { degree: number; midi: number }, steps: number, semitones: number): string {
  const degree = p.degree + steps;
  const midi = p.midi + semitones;
  const alter = midi - (12 * (Math.floor(degree / 7) + 1) + SEMITONES[((degree % 7) + 7) % 7]!);
  if (Math.abs(alter) > 1) throw new Error("Double altération");
  return `${LETTERS[((degree % 7) + 7) % 7]!.toUpperCase()}${["b", "", "#"][alter + 1]}${Math.floor(degree / 7)}`;
}

/** Forme jouée : introduction, première partie, deuxième partie, retour de la première. Mesures à partir de 1. */
export const ENTERTAINER_FORM: readonly number[] = [
  ...range(1, 19), 21, ...range(22, 36), 38, ...range(39, 54),
];
function range(a: number, b: number): number[] {
  return Array.from({ length: b - a + 1 }, (_, i) => a + i);
}

/**
 * Passages joués une octave plus haut : sous le si♭ grave, l'alto n'a plus de notes, et le motif du début
 * tomberait sur le la grave. Tics de début (inclus) et de fin (exclu) dans la forme jouée.
 */
export const ENTERTAINER_RAISED: readonly (readonly [from: number, to: number])[] = [
  [2 * 96, 3 * 96 + 24],
  ...[3, 7, 11, 35, 39, 43].map((bar) => [bar * 96 + 72, (bar + 2) * 96 + 60] as const),
];
