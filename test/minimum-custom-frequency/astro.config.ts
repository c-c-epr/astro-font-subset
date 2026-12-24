import { defineConfig } from "astro/config";

import fontSubset from "astro-font-subset";
import { jf7000Frequency } from "@astro-font-subset/jf7000";

export default defineConfig({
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
        {
          name: "jf-openhuninn",
          cssVariable: "--font-huninn",
          fallbacks: ['"Microsoft JhengHei"', "sans-serif"],
          frequency: "粉體這測只作自義頻的", // 只有奇數的字
          rare: false, // 只製作在表裡的字
          packSize: 50,
          rarePackSize: 100,
          variants: [
            {
              weight: 400,
              style: "normal",
              src: "../../.fonts/huninn.ttf",
            },
          ],
        },
        {
          name: "Cubic 11",
          cssVariable: "--font-cubic",
          fallbacks: ["PingFang TC", '"Microsoft JhengHei"', "monospace"],
          frequency: [jf7000Frequency],
          packSize: 100,
          rarePackSize: 200,
          variants: [
            {
              weight: 400,
              style: "normal",
              src: "../../.fonts/cubic_11.ttf",
            },
          ],
        },
      ],
    }),
  ],
});
