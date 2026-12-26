import { defineConfig } from "vitest/config";
import site from "./vercel.json" with { type: "json" };

/** Les en-têtes du futur site, servis aussi sur l'ordinateur : ce qu'on essaie est ce qui sera en ligne. */
const headers = Object.fromEntries(site.headers.flatMap((h) => h.headers.map(({ key, value }) => [key, value])));

export default defineConfig({
  build: { target: "es2022", assetsInlineLimit: 0 },
  server: { headers },
  preview: { headers },
  test: { include: ["src/**/*.test.ts"], environment: "node" },
});
