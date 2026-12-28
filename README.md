<h1 align="center">𝑨𝒔𝒕𝒓𝒐 𝑭𝒐𝒏𝒕 𝑺𝒖𝒃𝒔𝒆𝒕 </h1>

<p align="center">
  中日韓字體友善的 Astro 字型子集整合<br />
  字型任選，設定後 <b>CSS 變數</b> 隨處可用 ～～
</p>

<div align="center">

[![version][] ![downloads][] ![last update][]][npm package]

[version]: https://shields.io/npm/v/astro-font-subset
[downloads]: https://shields.io/npm/d18m/astro-font-subset
[last update]: https://shields.io/npm/last-update/astro-font-subset
[npm package]: https://www.npmjs.com/package/astro-font-subset

</div>

## 安裝

```sh
# 使用 Astro CLI
npx astro add astro-font-subset
# 或者手動安裝
npm install astro-font-subset
```

實測整合支援 Astro `^7.0.0`，但考慮到 Astro 低於 `7.4.7` 有漏洞，故 peerDependencies 仍要求 Astro 使用 `^7.4.7`

## 文件

請前往[官方網站](https://font-subset.ccepr.dev)

## 設定方式

將字型檔放在專案的 `src/assets/fonts/` 下，使用前請務必確認該字型授權允許子集化與自架（OFL 字型通常可以）。

> [!WARNING]
> 不要放 `public/`，否則完整字型會被複製進 dist

```ts
// astro.config.ts
import { defineConfig } from "astro/config";
import fontSubset from "astro-font-subset";

export default defineConfig({
  integrations: [
    fontSubset({
      fonts: [
        {
          name: "jf-openhuninn",
          cssVariable: "--font-huninn",
          variants: [
            {
              weight: 400,
              style: "normal",
              src: "./src/assets/fonts/jf-openhuninn-2.1.ttf",
            },
          ],
        },
      ],
    }),
  ],
});
```

使用時頁面不需放任何額外元件，可直接用 CSS 變數，例如：

```css
body {
  font-family: var(--font-huninn);
}
```

> [!NOTE]
> dev 模式時會直接用完整字型不切包  
> build 模式切包時，會快取在 `node_modules/.astro/font-subset/`，第二次 build 只切有變的包。

## Packages

| Package                  | Version                                                        |
| :----------------------- | :------------------------------------------------------------- |
| astro-font-subset        | ![](https://shields.io/npm/v/astro-font-subset?label=)         |
| @astro-font-subset/jf700 | ![](https://shields.io/npm/v/@astro-font-subset/jf7000?label=) |

## 原理

這個整合會把整支字型在建置時依字頻切成多個小包 woff2，在 CSS 中用 `unicode-range` 讓瀏覽器只下載頁面文字命中的包。產出的字型檔名帶有 hash、多個頁面間共用快取。參考 emfont CSS 的使用方式，並非透過掃描網頁內容產生字型，若網頁有動態產生的字，也可涵蓋。

### 為什麼 Astro 內建 Font API 不夠？

Astro 內建 Fonts API 的 local provider 只會把字型檔原封不動註冊成 `@font-face`，沒有拆成多個字型檔案。

Fonts API 提供的 `<Font>` 元件又把 CSS inline 進每頁 HTML，過多 `@font-face` 會撐爆每頁。

astro-font-subset 選擇繞過 Fonts API：產生一份全站共用的外部 CSS，字型包經 Vite asset pipeline 輸出至 `dist/_astro/font`。

## 授權

MIT。

注意，目前版本預設使用的字頻表 (jf7000) 有其額外授權條款 (CC-BY-SA-4.0)。
