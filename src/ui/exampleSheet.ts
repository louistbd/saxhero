/** Une partition toute prête pour essayer « Mes partitions » : le thème des Saints, en do, tel qu'un logiciel de partition l'écrit. */
const MELODY = `r:1 C4:1 E4:1 F4:1 | G4:4 | r:1 C4:1 E4:1 F4:1 | G4:4 | r:1 C4:1 E4:1 F4:1 | G4:2 E4:2 | C4:2 E4:2 | D4:4 |
  r:1 E4:1 E4:1 D4:1 | C4:3 C4:1 | E4:2 G4:1 G4:1 | G4:1 F4:3 | r:2 E4:1 F4:1 | G4:2 E4:2 | C4:2 D4:2 | C4:4`;
/** Un accord par mesure : tonique, puis nature au sens de MusicXML. */
const CHORDS = `C major-sixth | C major-sixth | C major-sixth | C major-sixth | C major-sixth | C major-sixth | A minor-seventh | D minor-seventh |
  G dominant | C major-sixth | C dominant | F major-seventh | F major-seventh | C major-sixth | G dominant | C major-sixth`;

const note = (text: string): string => {
  const [name, beats] = text.split(":");
  return `<note>${name === "r" ? "<rest/>" : `<pitch><step>${name![0]}</step><octave>${name![1]}</octave></pitch>`}<duration>${beats}</duration></note>`;
};
const bars = (text: string): string[] => text.split("|").map((bar) => bar.trim());

export function exampleSheet(): string {
  const chords = bars(CHORDS).map((c) => c.split(" "));
  const measures = bars(MELODY).map((bar, i) => {
    const start = i > 0 ? "" : `<attributes><divisions>1</divisions><key><fifths>0</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time></attributes>
<direction><direction-type><words>Bossa</words></direction-type><sound tempo="138"/></direction>`;
    const [root, kind] = chords[i]!;
    return `<measure number="${i + 1}">${start}<harmony><root><root-step>${root}</root-step></root><kind>${kind}</kind></harmony>${bar.split(/\s+/).map(note).join("")}</measure>`;
  });
  return `<score-partwise version="4.0"><work><work-title>Les Saints à la plage</work-title></work><identification><creator type="composer">Negro spiritual</creator></identification>
<part-list><score-part id="P1"><part-name>Chant</part-name></score-part></part-list><part id="P1">${measures.join("")}</part></score-partwise>`;
}
