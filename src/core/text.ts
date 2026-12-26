/** Ce qu'on affiche d'un fichier reçu : ni signe de commande, ni signe invisible qui retourne le texte, ni blanc en trop. */
export const plainText = (text: string): string => text.replace(/[\p{Cc}\p{Zl}\p{Zp}\u061c\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]+/gu, " ").replace(/\s+/g, " ").trim();
