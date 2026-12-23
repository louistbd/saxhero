import "@fontsource/sansita-swashed/latin-700.css";
import "@fontsource/alegreya-sans/latin-400.css";
import "@fontsource/alegreya-sans/latin-500.css";
import "@fontsource/alegreya-sans/latin-800.css";
import "./ui/styles.css";
import { detectLayout } from "./input/bindings";
import { loadFonts } from "./render/fonts";
import { App } from "./ui/app";
import { homeScreen } from "./ui/home";
import { keyboardTestScreen } from "./ui/keyboardTestScreen";

const root = document.querySelector<HTMLElement>("#app")!;
const app = new App(root);
// Le Canvas n'attend pas les polices : on les charge avant le premier dessin.
await Promise.all([detectLayout(), loadFonts().catch((e: unknown) => console.warn("Polices non chargées", e))]);
app.refreshLabels();
app.show(app.settings.welcomed ? homeScreen : keyboardTestScreen);
