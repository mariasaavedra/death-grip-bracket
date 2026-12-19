import { existsSync } from "node:fs";
import { bindings, defineConfig, defineWorker } from "cf/config";

// The D1 id lives in .env (gitignored), not in source. Local dev works without it.
if (existsSync(".env")) process.loadEnvFile(".env");

export default defineConfig({
  worker: defineWorker({
    name: "death-grip-bracket",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-10-29",
    compatibilityFlags: ["nodejs_compat"],
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      IMAGES: bindings.images(),
      DB: bindings.d1({
        name: "death-grip-bracket-db",
        id: process.env.D1_DATABASE_ID ?? "local-placeholder",
      }),
    },
  }),
});
