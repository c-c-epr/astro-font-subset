# Astro Font Subset

![](https://shields.io/npm/v/astro-font-subset/latest?style=for-the-badge&color=green)

把整支 CJK 字型在 build 時依字頻切成小包 woff2，用 `unicode-range` 讓瀏覽器只下載頁面文字命中的包。包檔名帶 hash、頁面間共用快取，不掃描內容，任何文字（包含之後新增、使用者輸入）都涵蓋得到。

Astro 內建 Fonts API 的 local provider 只會把字型檔原封不動註冊成 `@font-face`，不會切 glyph；`<Font>` 元件又把 CSS inline 進每頁 HTML，幾百條 `@font-face` 會撐爆每頁。這個 integration 繞過 Fonts API：產一份全站共用的外部 CSS，字型包經 Vite asset pipeline 進 `dist/_astro/`。

## 安裝

```bash
npx astro add astro-font-subset
```

也可以只安裝套件：

```bash
npm install astro-font-subset
```

## 使用

字型檔放專案 `src/assets/fonts/`（不要放 `public/`，否則完整字型會被複製進 dist）。確認字型授權允許子集化與自架（OFL 字型通常可以）。

```js
// astro.config.mjs
import { defineConfig } from "astro/config";
import fontSubset from "astro-font-subset";

export default defineConfig({
  integrations: [
    fontSubset({
      fonts: [
        {
          name: "jf-openhuninn",
          cssVariable: "--font-huninn",
          fallbacks: ["PingFang TC", "Microsoft JhengHei", "sans-serif"],
          packSize: 50,
          rarePackSize: 100,
          frequency: ["只有這些字會被當作常用"],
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

頁面不需放任何額外元件，可直接用 CSS 變數：

```css
body {
  font-family: var(--font-huninn);
}
```

在 dev 模式時會直接用完整字型不切包；build 時切包，並快取在 `.astro/font-subset/`，第二次 build 只切有變的包。

## 字頻覆蓋率檢查

可用命令列讀取字型檔，檢查套件內建 jf7000 預設字頻的覆蓋率：

```bash
npx font-subset coverage ./src/assets/fonts/my-font.ttf
```

也可使用 `astro-font-subset coverage <字型檔路徑>`。命令會輸出支援字數、覆蓋率、缺字數，以及最多 20 個缺字範例。字型路徑以執行命令時的目前目錄為基準。

## 範例

- [最小 Astro 範例](./example/minimum/)
- [Starlight 文件站範例](./example/starlight/)

## 參數怎麼選

- `packSize`：符號與常用字每包字數。glyph 越貴（bytes/字越高）包要越小。粉圓約 190 bytes/字，用 50；點陣字約 42 bytes/字，用 100。
- `rarePackSize`：字頻表外字元的包大小，預設 200。字集很大的字型（四萬字以上）罕字會讓包數和 CSS 爆炸。
- `frequency`：自訂常用字順序，可傳字串或字串陣列，預設使用套件內建字頻。陣列會依序合併。
- `rare: false`：不切字頻表外字元，包數與 CSS 大減，罕字 fallback 到系統字型。
- `fallbacks`：項目視為字型家族名稱，輸出時會自動加引號並跳脫特殊字元；通用家族（如 `sans-serif`）會保留為 CSS 關鍵字。傳入 `[]` 可不加 fallback。
- 可變字型用 `variationAxes` 固定軸值，例如 `{ wght: 700 }`。注意有些字型 wght 預設不是 400，不寫會切出錯誤字重。

## 推薦參數

|         字型          | packSize | rarePackSize |  授權   |
| :-------------------: | :------: | :----------: | :-----: |
|   jf open 粉圓 2.1    |    50    |     100      | OFL 1.1 |
| Cubic 11 (俐方體11號) |   100    |     200      | OFL 1.1 |
|         芫荽          |    25    |      50      | OFL 1.1 |

## 授權

MIT。

字頻表保留 emfont 專案的原始常用字順序與字集基礎（Apache-2.0），並以 [jf7000 當務字集程式碼基底](https://justfont.com/jf7000) 補充字元。jf7000 採 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 授權，使用時須保留署名並以相同授權條款分享衍生內容。完整來源說明見 NOTICE。
