/** Adresse d'un fichier de `public`. Dans la version en un seul fichier, il est contenu dans la page. */
export function publicFile(path: string): string {
  const inside = (globalThis as { saxheroFiles?: Readonly<Record<string, string>> }).saxheroFiles;
  return inside?.[path] ?? `${import.meta.env.BASE_URL}${path}`;
}
