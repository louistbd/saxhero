/**
 * Fabrique `dist-fichier/Écoute des saxophones.html` : une page à ouvrir d'un double-clic, sans internet,
 * où le vrai moteur du jeu joue les mêmes phrases avec chaque saxophone candidat. `npm run ecoute`
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";

const root = fileURLToPath(new URL("..", import.meta.url));
const here = join(root, "tools/ecoute");
const script = (code, attributes = "") => `<script${attributes}>${code.replaceAll("</script", "<\\/script")}</script>`;

const { output } = await build({
  root: here,
  configFile: false,
  publicDir: false,
  logLevel: "warn",
  build: { write: false, target: "es2022", assetsInlineLimit: () => true, cssCodeSplit: false, modulePreload: false },
});
const chunks = output.filter((o) => o.type === "chunk");
if (chunks.length !== 1) throw new Error(`Un seul script attendu, ${chunks.length} trouvés`);
const styles = output.filter((o) => o.fileName.endsWith(".css")).map((o) => o.source).join("\n");

const files = {};
const add = (folder, prefix) => {
  for (const name of readdirSync(folder, { recursive: true }))
    if (name.endsWith(".mp3")) files[`${prefix}${name.replaceAll("\\", "/")}`] = `data:audio/mpeg;base64,${readFileSync(join(folder, name)).toString("base64")}`;
};
add(join(root, "public/sons"), "sons/");
add(join(here, "sons"), "sons/ecoute/");

let page = readFileSync(join(here, "index.html"), "utf8");
const replace = (before, after) => {
  if (page.split(before).length !== 2) throw new Error(`Repère introuvable : ${before}`);
  page = page.replace(before, () => after);
};
replace("</head>", `<style>${styles}</style>\n  </head>`);
replace('<script type="module" src="./ecoute.ts"></script>',
  `${script(`globalThis.saxheroFiles=${JSON.stringify(files)}`)}\n    ${script(chunks[0].code, ' type="module"')}`);

const target = join(root, "dist-fichier/Écoute des saxophones.html");
mkdirSync(join(root, "dist-fichier"), { recursive: true });
writeFileSync(target, page);
console.log(`${relative(root, target)} : ${(Buffer.byteLength(page) / 1e6).toFixed(1)} Mo`);
