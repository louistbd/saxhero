/** L'image de la trompette, en pixels. Écrit par tools/trompette-3d.py : ne pas modifier à la main. */
export const TRUMPET = {
  file: "trompette/repos.webp",
  width: 1501, height: 589,
  /** La bande des boutons, et la même, boutons baissés, sous l'instrument. */
  top: 20, low: 170, left: 587, right: 808,
  /** Dessus de chaque bouton, levé puis baissé. */
  up: [{ x: 624, y: 64 }, { x: 697, y: 68 }, { x: 771, y: 71 }],
  down: [{ x: 624, y: 108 }, { x: 698, y: 112 }, { x: 771, y: 116 }],
  mouth: { x: 55, y: 233 }, bell: { x: 1429, y: 289 },
} as const;
