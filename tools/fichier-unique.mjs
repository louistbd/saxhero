/**
 * Fabrique `dist-fichier/Sax Hero.html` : le jeu entier dans un seul fichier, à ouvrir d'un double-clic,
 * sans rien installer et sans internet. `npm run fichier`
 */
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { extname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";

const root = fileURLToPath(new URL("..", import.meta.url));
const TYPES = { ".mp3": "audio/mpeg", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".webp": "image/webp" };
const dataUrl = (path) => `data:${TYPES[extname(path)]};base64,${readFileSync(path).toString("base64")}`;
// Dans une page, la fin de balise couperait le script en deux.
const script = (code, attributes = "") => `<script${attributes}>${code.replaceAll("</script", "<\\/script")}</script>`;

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

const folder = join(root, "dist-fichier");
mkdirSync(folder, { recursive: true });
const target = join(folder, "Sax Hero.html");
writeFileSync(target, page);
console.log(`${relative(root, target)} : ${(Buffer.byteLength(page) / 1e6).toFixed(1)} Mo`);
