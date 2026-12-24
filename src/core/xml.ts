/** Lecteur XML minimal, sans navigateur : de quoi ouvrir une partition MusicXML. */

export interface XmlNode {
  readonly name: string;
  readonly attributes: ReadonlyMap<string, string>;
  readonly children: readonly XmlNode[];
  readonly text: string;
}
interface Open extends XmlNode {
  readonly children: XmlNode[];
  text: string;
}

const ENTITIES: Record<string, string> = { lt: "<", gt: ">", amp: "&", quot: '"', apos: "'" };
const decode = (text: string): string => text.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (all, code: string) => {
  if (code[0] !== "#") return ENTITIES[code] ?? all;
  const n = /^#x/i.test(code) ? parseInt(code.slice(2), 16) : Number(code.slice(1));
  return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : "";
});

/** Commentaire, CDATA, instruction, DOCTYPE, fermeture, ouverture. */
const TAG = /<!--[\s\S]*?-->|<!\[CDATA\[([\s\S]*?)\]\]>|<\?[\s\S]*?\?>|<!DOCTYPE[^>[]*(?:\[[\s\S]*?\])?[^>]*>|<\/([^\s>]+)\s*>|<([^\s/>!?]+)((?:[^>"']|"[^"]*"|'[^']*')*)>/g;

/** Rend l'élément racine. Lève une erreur si le document est coupé ou mal fermé. */
export function parseXml(text: string): XmlNode {
  const top: Open = { name: "", attributes: new Map(), children: [], text: "" };
  const stack: Open[] = [top];
  let at = 0;
  for (const m of text.matchAll(TAG)) {
    const parent = stack.at(-1)!;
    parent.text += decode(text.slice(at, m.index));
    at = m.index + m[0].length;
    if (m[1] !== undefined) parent.text += m[1];
    else if (m[2] !== undefined) {
      if (parent.name !== m[2]) throw new Error(`XML mal fermé : « ${m[2]} »`);
      stack.pop();
    } else if (m[3] !== undefined) {
      const attributes = new Map([...m[4]!.matchAll(/([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map((a) => [a[1]!, decode(a[2] ?? a[3] ?? "")]));
      const node: Open = { name: m[3], attributes, children: [], text: "" };
      parent.children.push(node);
      if (!m[4]!.trimEnd().endsWith("/")) stack.push(node);
    }
  }
  if (stack.length !== 1 || !top.children[0]) throw new Error("XML coupé ou vide");
  return top.children[0];
}

export const child = (node: XmlNode | undefined, name: string): XmlNode | undefined => node?.children.find((c) => c.name === name);
export const all = (node: XmlNode | undefined, name: string): readonly XmlNode[] => node?.children.filter((c) => c.name === name) ?? [];
/** Texte au bout d'un chemin d'éléments, sans les blancs autour ; vide s'il manque. */
export function textAt(node: XmlNode | undefined, ...path: string[]): string {
  return path.reduce<XmlNode | undefined>((n, name) => child(n, name), node)?.text.trim() ?? "";
}
