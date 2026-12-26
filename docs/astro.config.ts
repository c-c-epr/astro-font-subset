import starlight from "@astrojs/starlight";
import { defineConfig } from "astro/config";
import fontSubset, { fontSubsetCss } from "astro-font-subset";

import cloudflare from "@astrojs/cloudflare";

export default defineConfig({
  site: "https://font-subset.ccepr.dev",
  integrations: [
    fontSubset({
      fonts: [
        {
          name: "Iansui",
          cssVariable: "--font-iansui",
          fallbacks: ["DFKai-SB", "BiauKai", "serif"],
          packSize: 25,
          rarePackSize: 50,
          display: "block",
          variants: [
            {
              weight: 400,
              style: "normal",
              src: "@fonts/iansui.ttf",
            },
          ],
        },
      ],
    }),
    starlight({
      title: "Astro Font Subset",
      description: "Astro 整站字型子集化工具的使用文件。",
      customCss: ["./src/styles/custom.css", fontSubsetCss],
      defaultLocale: "root",
      locales: {
        root: {
          label: "繁體中文",
          lang: "zh-TW",
        },
      },
      social: [
        {
          icon: "github",
          href: "https://github.com/c-c-epr/astro-font-subset",
          label: "GitHub",
        },
        {
          icon: "seti:npm",
          href: "https://npmjs.com/package/astro-font-subset",
          label: "npm",
        },
      ],
      sidebar: [
        {
          label: "開始使用",
          items: [
            { slug: "guides/getting-started" },
            { slug: "guides/starlight" },
          ],
        },
        {
          label: "指南",
          items: [
            { slug: "guides/configuring-fonts" },
            { slug: "guides/choosing-pack-sizes" },
            { slug: "guides/development-and-build" },
            { slug: "guides/fonts" },
          ],
        },
        {
          label: "參考",
          items: [{ slug: "reference/options" }, { slug: "reference/param" }],
        },
      ],
      editLink: {
        baseUrl: "https://github.com/c-c-epr/astro-font-subset/tree/main/docs",
      },
    }),
  ],
  session: false,
  adapter: cloudflare({ imageService: "compile" }),
});
