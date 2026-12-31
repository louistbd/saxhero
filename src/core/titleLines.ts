/** Un titre, mis en lignes comme sur une affiche. */
/** Le titre coupé en une, deux ou trois lignes, les plus égales possible. */
export function titleLines(title: string): string[] {
  const words = title.split(" ");
  const most = Math.min(words.length, title.length <= 9 ? 1 : title.length <= 18 ? 2 : 3);
  let best = [title];
  const cut = (from: number, lines: string[]): void => {
    if (from === words.length) {
      const longest = (l: readonly string[]): number => Math.max(...l.map((line) => line.length));
      if (longest(lines) < longest(best)) best = lines;
      return;
    }
    if (lines.length < most) for (let to = from + 1; to <= words.length; to++) cut(to, [...lines, words.slice(from, to).join(" ")]);
  };
  cut(0, []);
  return best;
}
