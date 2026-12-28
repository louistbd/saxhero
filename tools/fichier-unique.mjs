/**
 * Fabrique `dist-fichier/Sax Hero.html` : le jeu entier dans un seul fichier, à ouvrir d'un double-clic,
 * sans rien installer et sans internet. Et `dist-fichier/Sax-Hero.zip`, le même avec les licences des sons
 * et des polices : c'est lui qui se télécharge depuis GitHub. `npm run fichier`
 */
import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { extname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { crc32, deflateRawSync } from "node:zlib";
import { build } from "vite";

const root = fileURLToPath(new URL("..", import.meta.url));
const TYPES = { ".mp3": "audio/mpeg", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".webp": "image/webp" };
const dataUrl = (path) => `data:${TYPES[extname(path)]};base64,${readFileSync(path).toString("base64")}`;
/** L'empreinte de chaque script : le navigateur ne lance que ceux-là. */
const prints = [];
// Dans une page, ces trois débuts de balise couperaient le script en deux. Écrits ainsi, ils disent la même chose au code.
const script = (code, attributes = "") => {
  const safe = code.replace(/<(?=\/script|script|!--)/gi, "\\x3C");
  prints.push(`'sha256-${createHash("sha256").update(safe).digest("base64")}'`);
  return `<script${attributes}>${safe}</script>`;
};

const { output } = await build({
  root,
  logLevel: "warn",
  build: { write: false, assetsInlineLimit: () => true, cssCodeSplit: false, modulePreload: false },
});
const chunks = output.filter((o) => o.type === "chunk");
if (chunks.length !== 1) throw new Error(`Un seul script attendu, ${chunks.length} trouvés`);
const styles = output.filter((o) => o.fileName.endsWith(".css")).map((o) => o.source).join("\n");

const files = {};
const publicFolder = join(root, "public");
for (const name of readdirSync(publicFolder, { recursive: true })) {
  const path = join(publicFolder, name);
  if (statSync(path).isFile() && TYPES[extname(path)]) files[relative(publicFolder, path).split(sep).join("/")] = dataUrl(path);
}

let page = readFileSync(join(root, "index.html"), "utf8");
const replace = (before, after) => {
  if (page.split(before).length !== 2) throw new Error(`Repère introuvable dans index.html : ${before}`);
  page = page.replace(before, () => after);
};
replace('href="/favicon.svg"', `href="${files["favicon.svg"]}"`);
replace("</head>", `<style>${styles}</style>\n  </head>`);
replace(
  '<script type="module" src="/src/main.ts"></script>',
  `${script(`globalThis.saxheroFiles=${JSON.stringify(files)}`)}\n    ${script(chunks[0].code, ' type="module"')}`,
);

// Tout est dans la page : elle n'a le droit de rien charger d'autre, ni de rien envoyer.
replace("script-src 'self'", `script-src ${prints.join(" ")}`);
for (const [what, where] of [["style-src 'self' ", "style-src "], ["img-src 'self' ", "img-src "], ["font-src 'self'", "font-src data:"], ["connect-src 'self'", "connect-src data:"]]) replace(what, where);

/** Une archive zip : chaque fichier compressé derrière sa fiche, puis toutes les fiches, puis la fin. */
function zip(entries, now = new Date()) {
  const [time, day] = [(now.getHours() << 11) | (now.getMinutes() << 5), ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()];
  const [bodies, index] = [[], []];
  let at = 0;
  for (const [title, content] of entries) {
    const [name, data] = [Buffer.from(title), Buffer.from(content)];
    const packed = deflateRawSync(data, { level: 9 });
    const card = Buffer.alloc(26);
    // Version 2.0, nom en UTF-8, compressé, heure, jour.
    [20, 0x0800, 8, time, day].forEach((n, i) => card.writeUInt16LE(n, 2 * i));
    [crc32(data), packed.length, data.length].forEach((n, i) => card.writeUInt32LE(n, 10 + 4 * i));
    card.writeUInt16LE(name.length, 22);
    const place = Buffer.alloc(14);
    place.writeUInt32LE(at, 10);
    const body = Buffer.concat([Buffer.from("PK\x03\x04"), card, name, packed]);
    bodies.push(body);
    index.push(Buffer.concat([Buffer.from("PK\x01\x02\x14\0"), card, place, name]));
    at += body.length;
  }
  const end = Buffer.alloc(18);
  for (const i of [4, 6]) end.writeUInt16LE(entries.length, i);
  end.writeUInt32LE(Buffer.concat(index).length, 8);
  end.writeUInt32LE(at, 12);
  return Buffer.concat([...bodies, ...index, Buffer.from("PK\x05\x06"), end]);
}

const text = (path) => readFileSync(join(root, path), "utf8");
const folder = join(root, "dist-fichier");
mkdirSync(folder, { recursive: true });
for (const [name, content] of [
  ["Sax Hero.html", page],
  ["Sax-Hero.zip", zip([
    ["Sax Hero.html", page],
    ["Licences/Credits.txt", text("CREDITS.md")],
    ["Licences/Orchestre.txt", text("public/sons/LICENCE-orchestre.txt")],
    ["Licences/Signes musicaux.txt", text("public/polices/LICENCE-musique.txt")],
    ["Licences/Police Titan One.txt", text("node_modules/@fontsource/titan-one/LICENSE")],
    ["Licences/Police Baloo 2.txt", text("node_modules/@fontsource-variable/baloo-2/LICENSE")],
  ])],
]) {
  writeFileSync(join(folder, name), content);
  console.log(`dist-fichier/${name} : ${(Buffer.byteLength(content) / 1e6).toFixed(1)} Mo`);
}
