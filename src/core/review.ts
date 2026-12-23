/** Ce qu'un saxophoniste doit trancher : les points où les sources se taisent ou se contredisent (docs/sources.md). */
import { fingering, type Fingering } from "./keys";

export interface Doubt {
  /** Notes de la tablature concernées. */
  readonly notes: readonly number[];
  readonly question: string;
}

export const DOUBTS: readonly Doubt[] = [
  { notes: [58, 59, 61], question: "La clé de do grave est-elle à tenir, ou le mécanisme la ferme-t-il tout seul ? Sans elle, la note sort-elle ?" },
  { notes: [58], question: "Une source met la clé de mi♭ au lieu de la clé de do. Le fais-tu, ou est-ce une erreur ?" },
  { notes: [70, 82], question: "Le jeu enseigne d'abord le bis, sur une seule touche. Pour un débutant, vaut-il mieux commencer par la clé de côté ?" },
  { notes: [73], question: "Octave et annulaire gauche : ce do♯ médium marche-t-il sur ton instrument ? Impossible, dit-on, avec un évent de do♯." },
  { notes: [74], question: "Clé de paume ré sans octave : utile à l'alto, ou surtout au ténor ?" },
  { notes: [88, 89], question: "La fourche demande aussi la clé d'octave : c'est bien ce que tu fais ?" },
  { notes: [90], question: "Quel fa♯ aigu te semble le plus sûr parmi les trois ?" },
];

export interface OddCase {
  readonly keys: Fingering;
  /** Ce que cette combinaison donne ou évoque, en clair. */
  readonly label: string;
}

/** Doigtés incomplets ou inhabituels, dont la note est déduite. La note affichée vient du modèle. */
export const ODD_CASES: readonly OddCase[] = [
  { keys: fingering("octave", "paumeMib"), label: "paume mi♭ seule" },
  { keys: fingering("octave", "coteMi"), label: "clé de mi aigu seule" },
  { keys: fingering("octave", "paumeFa"), label: "paume fa seule" },
  { keys: fingering("octave", "faDieseAigu"), label: "clé de fa♯ aigu seule" },
  { keys: fingering("octave", "paumeRe", "coteMi"), label: "mi aigu sans la paume mi♭" },
  { keys: fingering("octave", "paumeRe", "paumeMib", "paumeFa"), label: "fa aigu sans la clé de mi" },
  { keys: fingering("octave", "paumeMib", "paumeFa", "coteMi"), label: "fa aigu sans la paume ré" },
  { keys: fingering("octave", "g1", "g2", "g3", "d1", "d2", "d3", "paumeRe"), label: "ré médium avec la paume ré en plus" },
  { keys: fingering("g2", "paumeMib"), label: "do avec la paume mi♭" },
  { keys: fingering("g1", "g2", "g3", "siGrave"), label: "sol avec la clé de si grave" },
  { keys: fingering("g1", "g2", "d1", "d2", "d3"), label: "ré sans l'annulaire gauche" },
  { keys: fingering("g1", "g3"), label: "sol sans le majeur gauche" },
];
