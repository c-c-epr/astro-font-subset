import { defineConfig } from "astro/config";

import { fontConfig } from "./font.config.ts";

export default defineConfig({
  integrations: [fontConfig],
});
