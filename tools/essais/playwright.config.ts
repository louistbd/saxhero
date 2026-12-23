import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

/** NAVIGATEUR=firefox ou webkit pour changer ; Chromium sinon. */
const browser = process.env["NAVIGATEUR"] ?? "chromium";
if (browser !== "chromium" && browser !== "firefox" && browser !== "webkit") throw new Error(`Navigateur inconnu : ${browser}`);
/** Chromium déjà présent sur certaines machines de travail ; ailleurs, celui de Playwright. */
const local = "/opt/pw-browsers/chromium";
const ci = !!process.env["CI"];

export default defineConfig({
  testDir: ".",
  outputDir: "../../captures/essais",
  // Une vraie horloge audio et un vrai affichage : trop d'essais à la fois se gênent.
  workers: ci ? 1 : 3,
  fullyParallel: true,
  forbidOnly: ci,
  retries: ci ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: ci ? [["list"], ["github"]] : "list",
  use: {
    ...devices[{ chromium: "Desktop Chrome", firefox: "Desktop Firefox", webkit: "Desktop Safari" }[browser]],
    // WebKit sous Linux dessine sans carte graphique : une fenêtre plus petite lui laisse le temps de jouer.
    viewport: browser === "webkit" && process.platform === "linux" ? { width: 1024, height: 640 } : { width: 1366, height: 768 },
    deviceScaleFactor: 1,
    baseURL: "http://localhost:5199/",
    screenshot: "only-on-failure",
    trace: "off",
    launchOptions: browser === "chromium" && !ci && existsSync(local) ? { executablePath: local } : {},
  },
  projects: [{ name: browser }],
  webServer: [
    { command: "npx vite --port 5199 --strictPort --bypass-lock", cwd: "../..", url: "http://localhost:5199/" },
    { command: "npx vite build && npx vite preview --port 5198 --strictPort", cwd: "../..", url: "http://localhost:5198/" },
  ],
});
