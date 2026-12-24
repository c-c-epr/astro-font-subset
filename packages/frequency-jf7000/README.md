# @astro-font-subset/jf7000

加入到你的專案

```sh
npm add @astro-font-subset/jf7000
```

使用範例

```ts
import { defineConfig } from "astro/config";

import fontSubset from "astro-font-subset";
import { jf7000Frequency } from "@astro-font-subset/jf7000";

export default defineConfig({
  integrations: [
    fontSubset({
      fonts: [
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
```
