import "./ui/styles.css";
import { detectLayout } from "./input/bindings";
import { loadFonts } from "./render/fonts";
import { loadScene } from "./render/scene";
import { SONGS } from "./songs";
import { App } from "./ui/app";
import { homeScreen } from "./ui/home";
import { titleScreen } from "./ui/title";

const root = document.querySelector<HTMLElement>("#app")!;
const app = new App(root, homeScreen);
// Le Canvas n'attend pas les polices : on les charge avant le premier dessin.
await Promise.all([detectLayout(), loadFonts().catch((e: unknown) => console.warn("Polices non chargées", e))]);
app.refreshLabels();
// Pour les essais automatiques, en développement seulement.
if (import.meta.env.DEV) Object.assign(window, { saxhero: { app } });
app.show(titleScreen);
// Dans cet ordre : les lettres, l'écran titre et ses images, puis les sons, vingt fois plus lourds. Une image en panne ne les retient pas.
void app.loadSounds(Promise.race([loadScene(app, SONGS[0]!.id, app.hat.id), new Promise((r) => { setTimeout(r, 3000); })]));
