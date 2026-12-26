import { bindings, defineConfig, type CustomDomain } from "cf/config";
import * as entrypoint from "@astrojs/cloudflare/entrypoints/server" with { type: "cf-worker" };

export default defineConfig({
  worker: {
    name: "astro-font-subset",
    compatibilityDate: "2026-12-16",
    compatibilityFlags: ["global_fetch_strictly_public"],
    entrypoint,
    env: {
      ASSETS: bindings.assets(),
    },
    assets: {
      notFoundHandling: "404-page",
    },
    workersDev: false,
    previewUrls: false,
    domains: [
      {
        hostname: "font-subset.ccepr.dev",
        production: true,
        previews: true,
      },
    ],
  },
});
