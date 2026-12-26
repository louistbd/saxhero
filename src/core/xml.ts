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

const ENTITIES: ReadonlyMap<string, string> = new Map([["lt", "<"], ["gt", ">"], ["amp", "&"], ["quot", '"'], ["apos", "'"]]);
const decode = (text: string): string => text.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (all, code: string) => {
  if (code[0] !== "#") return ENTITIES.get(code) ?? all;
  const n = /^#x/i.test(code) ? parseInt(code.slice(2), 16) : Number(code.slice(1));
  return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : "";
});

/** Au-delà, la mémoire d'un onglet ne suffirait plus. Une symphonie entière en compte dix fois moins. */
const MOST_NODES = 2_000_000;
const NONE: ReadonlyMap<string, string> = new Map();
/** Un attribut et sa valeur, ou un mot qui n'en est pas un et qu'on passe. */
const ATTRIBUTE = /([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')|[^\s=]+/g;
const attributesOf = (text: string): ReadonlyMap<string, string> => {
  if (!text.includes("=")) return NONE;
  return new Map([...text.matchAll(ATTRIBUTE)].flatMap((a) => (a[1] === undefined ? [] : [[a[1], decode(a[2] ?? a[3] ?? "")] as const])));
};

/**
 * Rend l'élément racine. Lève une erreur si le document est coupé ou mal fermé.
 * Le texte se lit d'un seul trait : chaque recherche avance, ou arrête tout. Un fichier piégé ne peut pas faire relire cent mille fois la même chose.
 */
export function parseXml(text: string): XmlNode {
  const top: Open = { name: "", attributes: NONE, children: [], text: "" };
  const stack: Open[] = [top];
  const find = (mark: string, from: number): number => {
    const at = text.indexOf(mark, from);
    if (at < 0) throw new Error("XML coupé");
    return at;
  };
  /** Le « > » qui ferme la balise, sans s'arrêter à ceux des guillemets. */
  const closing = (from: number): number => {
    const signs = /[>"']/g;
    for (signs.lastIndex = from; ;) {
      const sign = signs.exec(text);
      if (!sign) throw new Error("XML coupé");
      if (sign[0] === ">") return sign.index;
      signs.lastIndex = find(sign[0], sign.index + 1) + 1;
    }
  };
  let nodes = 0;
  let at = 0;
  for (let open = text.indexOf("<"); open >= 0; open = text.indexOf("<", at)) {
    const parent = stack.at(-1)!;
    if (open > at) parent.text += decode(text.slice(at, open));
    if (text.startsWith("<!--", open)) at = find("-->", open + 4) + 3;
    else if (text.startsWith("<![CDATA[", open)) {
      at = find("]]>", open + 9) + 3;
      parent.text += text.slice(open + 9, at - 3);
    } else if (text.startsWith("<?", open)) at = find("?>", open + 2) + 2;
    else if (text.startsWith("<!", open)) {
      const end = find(">", open);
      // Un DOCTYPE peut porter ses propres règles, entre crochets.
      at = (text.slice(open, end).includes("[") ? find(">", find("]", open)) : end) + 1;
    } else if (text[open + 1] === "/") {
      at = find(">", open) + 1;
      const name = text.slice(open + 2, at - 1).trim();
      if (parent.name !== name || stack.length === 1) throw new Error(`XML mal fermé : « ${name.slice(0, 40)} »`);
      stack.pop();
    } else {
      const name = /[^\s/>]*/y;
      name.lastIndex = open + 1;
      const word = name.exec(text)![0];
      if (!/^[\p{L}_:]/u.test(word)) {
        // Un « < » perdu dans un texte.
        parent.text += "<";
        at = open + 1;
        continue;
      }
      if (++nodes > MOST_NODES) throw new Error("XML : trop d'éléments");
      const end = closing(open + 1 + word.length);
      const rest = text.slice(open + 1 + word.length, end).trimEnd();
      const node: Open = { name: word, attributes: attributesOf(rest), children: [], text: "" };
      parent.children.push(node);
      if (!rest.endsWith("/")) stack.push(node);
      at = end + 1;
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
