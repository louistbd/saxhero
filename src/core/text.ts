/** Ce qu'on affiche d'un fichier reçu : ni signe de commande, ni signe invisible qui retourne le texte, ni blanc en trop. */
export const plainText = (text: string): string => text.replace(/[\p{Cc}\p{Zl}\p{Zp}\u061c\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]+/gu, " ").replace(/\s+/g, " ").trim();

/** Un titre de soixante signes au plus : trop long, il s'arrête au bout d'un mot. */
export function shortTitle(text: string, most = 60): string {
  const title = text.trim();
  if (title.length <= most) return title;
  // Une place pour les points de suspension.
  const room = title.slice(0, most - 1);
  const end = /[\s,;:]/.test(title[most - 1]!) ? room.length : room.lastIndexOf(" ");
  // Un mot sans fin se coupe quand même, mais pas au milieu d'un signe qui en prend deux.
  return `${room.slice(0, end > most / 2 ? end : room.length).replace(/[\s,;:]+$|[\ud800-\udbff]$/, "")}…`;
}

/** Les petits nombres, en toutes lettres. */
export const COUNT = ["zéro", "un", "deux", "trois", "quatre", "cinq"] as const;
