import "@fontsource/sansita-swashed/latin-700.css";
import "@fontsource/alegreya-sans/latin-400.css";
import "@fontsource/alegreya-sans/latin-500.css";
import "@fontsource/alegreya-sans/latin-800.css";
import "./ui/styles.css";
import { detectLayout } from "./input/bindings";
import { App } from "./ui/app";
import { homeScreen } from "./ui/home";
import { keyboardTestScreen } from "./ui/keyboardTestScreen";

const root = document.querySelector<HTMLElement>("#app")!;
const app = new App(root);
void detectLayout().then(() => app.refreshLabels());
app.show(app.settings.welcomed ? homeScreen : keyboardTestScreen);
