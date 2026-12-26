/**
 * Fabrique `dist-fichier/Sax Hero.html` : le jeu entier dans un seul fichier, à ouvrir d'un double-clic,
 * sans rien installer et sans internet. `npm run fichier`
 */
import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { extname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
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

const folder = join(root, "dist-fichier");
mkdirSync(folder, { recursive: true });
const target = join(folder, "Sax Hero.html");
writeFileSync(target, page);
console.log(`${relative(root, target)} : ${(Buffer.byteLength(page) / 1e6).toFixed(1)} Mo`);
