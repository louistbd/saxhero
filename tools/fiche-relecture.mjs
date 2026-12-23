// npm run fiche : la fiche de doigtés à relire, en PDF, dans captures/doigtes-a-relire.pdf. Le jeu doit tourner (npm run dev).
import { existsSync, mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";

const local = "/opt/pw-browsers/chromium";
const browser = await chromium.launch(existsSync(local) ? { executablePath: local } : {});
const page = await browser.newPage();
await page.addInitScript(() => localStorage.setItem("saxhero.reglages", JSON.stringify({ welcomed: true })));
await page.goto(process.env.SAXHERO_URL ?? "http://localhost:5173/");
await page.locator(".ecran.titre").waitFor();
await page.keyboard.press("Space");
await page.getByRole("button", { name: "Tablature" }).click();
await page.getByRole("button", { name: "Fiche à relire" }).click();
await page.evaluate(() => document.fonts.ready);
mkdirSync("captures", { recursive: true });
await page.pdf({ path: "captures/doigtes-a-relire.pdf", preferCSSPageSize: true });
await browser.close();
console.log("captures/doigtes-a-relire.pdf");
