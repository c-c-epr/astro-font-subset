import starlight from "@astrojs/starlight";
import { defineConfig } from "astro/config";
import fontSubset from "astro-font-subset";

export default defineConfig({
  site: "https://example.com",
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
              src: "../fonts/Iansui-Regular.ttf",
            },
          ],
        },
        {
          name: "jf-openhuninn",
          cssVariable: "--font-huninn",
          fallbacks: ['"Microsoft JhengHei"', "sans-serif"],
          packSize: 50,
          rarePackSize: 100,
          variants: [
            {
              weight: 400,
              style: "normal",
              src: "../fonts/jf-openhuninn-2.1.ttf",
            },
          ],
        },
        {
          name: "Cubic 11",
          cssVariable: "--font-cubic",
          fallbacks: ["PingFang TC", '"Microsoft JhengHei"', "monospace"],
          packSize: 100,
          rarePackSize: 200,
          variants: [
            {
              weight: 400,
              style: "normal",
              src: "../fonts/Cubic_11.ttf",
            },
          ],
        },
      ],
    }),
    starlight({
      title: "Astro Font Subset",
      customCss: ["./src/styles/custom.css"],
      sidebar: [
        {
          label: "示範",
          items: [{ slug: "index" }],
        },
      ],
    }),
  ],
});
