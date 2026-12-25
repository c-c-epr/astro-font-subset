import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";

import fontSubset from "astro-font-subset";

export default defineConfig({
  vite: {
    plugins: [tailwindcss()],
  },
  integrations: [
    fontSubset({
      fonts: [
        {
          name: "Iansui",
          cssVariable: "--font-iansui",
          fallbacks: ["DFKai-SB", "BiauKai", "serif"],
          packSize: 25,
          rarePackSize: 50,
          variants: [
            {
              weight: 400,
              style: "normal",
              src: "../../.fonts/iansui.ttf",
            },
          ],
        },
      ],
    }),
  ],
});
