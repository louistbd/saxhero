/** Le même air avec un autre orchestre : Georgia en bossa, les Saints en funk. Les notes et les accords ne changent pas. */
import { partKey } from "./duo";
import { effortOf, levelFor } from "./effort";
import type { SongSource } from "./notation";
import { swingOf, type Style } from "./sheetSong";

/** Chaque orchestre : les vitesses où il est à l'aise, en noires par minute, et ce qu'il ajoute au titre. */
const PLACES: Readonly<Partial<Record<Style, { readonly from: number; readonly to: number; readonly said: string }>>> = {
  swing: { from: 74, to: 160, said: "en swing" },
  bossa: { from: 112, to: 144, said: "en bossa" },
  manouche: { from: 120, to: 168, said: "façon manouche" },
  "nouvelle-orleans": { from: 112, to: 160, said: "façon Nouvelle-Orléans" },
  soul: { from: 76, to: 104, said: "en soul" },
  funk: { from: 94, to: 112, said: "en funk" },
  house: { from: 116, to: 128, said: "en house" },
};
export const BANDS = Object.keys(PLACES) as Style[];
/** De combien la vitesse peut changer. Au-delà, on ne reconnaît plus l'air. */
const SLOWEST = 0.6;
const FASTEST = 1.6;

/** Tous ces orchestres jouent à quatre temps. Un ragtime a sa main gauche écrite, et la musique du joueur est déjà un orchestre. */
export const canCover = (song: SongSource): boolean => song.beats === 4 && song.beatUnit === 4 && song.style in PLACES && !song.recording;

/** Le morceau joué par l'orchestre choisi, avec les étoiles de sa vitesse. Rien, ou le sien : le morceau tel quel. */
export function cover(song: SongSource, band: Style | undefined): SongSource {
  const place = band && PLACES[band];
  if (!place || band === song.style || !canCover(song)) return song;
  const bpm = Math.round(Math.min(song.bpm * FASTEST, Math.max(song.bpm * SLOWEST, Math.min(place.to, Math.max(place.from, song.bpm)))));
  const played: SongSource = { ...song, title: `${song.title} ${place.said}`, style: band, bpm, swing: swingOf(band, bpm), cover: true };
  return { ...played, level: levelFor(effortOf(played)) };
}

/** Sous quel nom garder les records : la deuxième voix a les siens, chaque orchestre aussi, puisque la vitesse change. */
export const recordKey = (song: SongSource, second = !!song.lead): string => `${partKey(song.id, second)}${song.cover ? `/${song.style}` : ""}`;
