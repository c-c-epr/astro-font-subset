// Astro integration: emfont 式靜態分包。
// build 時把整支字型依字頻切成小包 woff2，產生一份帶 unicode-range 的外部 CSS；
// 瀏覽器只下載頁面文字命中的包，包檔名帶 hash，頁面之間共用快取。
// 不掃描內容：任何文字（包含之後新增、使用者輸入）都涵蓋得到。
import { existsSync } from "node:fs";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { availableParallelism } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as fontkit from "fontkit";
import subsetFont from "subset-font";
import {
  assignPacks,
  createFontHash,
  createPackHash,
  getFrequencyCoverage,
  isValidCacheFile,
  toUnicodeRange,
} from "./font-utils.js";
import {
  createFontFaceRule,
  createRootFontRule,
  validateFontCssDefinition,
} from "./css-utils.js";
import { jf7000Frequency as defaultFrequency } from "@astro-font-subset/jf7000";
export { jf7000Frequency as defaultFrequency } from "@astro-font-subset/jf7000";
import type { AstroIntegration } from "astro";

export interface FontVariant {
  src: string;
  weight?: number;
  style?: string;
  variationAxes?: Record<string, number>;
}

export type FontFrequency = string | readonly string[];

export interface FontDefinition {
  name: string;
  cssVariable: string;
  fallbacks?: string[];
  packSize?: number;
  rarePackSize?: number;
  rare?: boolean;
  display?: string;
  variants: FontVariant[];
  frequency?: FontFrequency;
}

export interface FontSubsetOptions {
  fonts?: FontDefinition[];
}

const NAME = "font-subset";

export const fontSubsetCss = `virtual:${NAME}.css`;

function validatePackSize(
  fontName: string,
  optionName: "packSize" | "rarePackSize",
  value: number | undefined,
) {
  if (value !== undefined && (!Number.isInteger(value) || value <= 0)) {
    throw new RangeError(
      `Font "${fontName}" option "${optionName}" must be a positive integer.`,
    );
  }
}

async function runPool<T>(
  tasks: Array<() => Promise<T>>,
  concurrency: number,
): Promise<T[]> {
  const results = new Array(tasks.length);
  let index = 0;
  await Promise.all(
    Array.from({ length: concurrency }, async () => {
      while (index < tasks.length) {
        const current = index++;
        results[current] = await tasks[current]();
      }
    }),
  );
  return results;
}

export default function fontSubset(
  options?: FontSubsetOptions,
): AstroIntegration {
  const fonts = options?.fonts ?? [];
  for (const font of fonts) {
    validatePackSize(font.name, "packSize", font.packSize);
    validatePackSize(font.name, "rarePackSize", font.rarePackSize);
    validateFontCssDefinition(font);
  }
  let rootDir = "";
  let isDev = false;
  let buildAssets: string | undefined;
  let logger: { info(message: string): void } | undefined;
  let cssPromise;

  async function generateCss(
    resolveFontSource: (src: string) => Promise<string>,
    addWatchFile: (filePath: string) => void,
  ) {
    const cacheDir = path.join(rootDir, "node_modules", ".astro", NAME);
    const cssDir = path.join(rootDir, ".astro");
    const css = [];
    for (const font of fonts) {
      const slug = font.name.replace(/[^\w-]+/g, "-");
      for (const variant of font.variants) {
        const weight = variant.weight ?? 400;
        const style = variant.style ?? "normal";
        const srcPath = await resolveFontSource(variant.src);
        addWatchFile(srcPath);
        if (isDev) {
          // dev 直接用完整字型，不切包。路徑相對虛擬 CSS 所在目錄（.astro/），交給 Vite 解析
          const rel = path
            .relative(path.join(rootDir, ".astro"), srcPath)
            .split(path.sep)
            .join("/");
          css.push(
            createFontFaceRule({
              familyName: font.name,
              src: `./${rel}`,
              weight,
              style,
              display: font.display ?? "swap",
              variationAxes: variant.variationAxes,
            }),
          );
          continue;
        }
        const opened = fontkit.openSync(srcPath);
        const face = "fonts" in opened ? opened.fonts[0] : opened;
        const charset = face.characterSet.filter((cp: number) => cp > 0);
        const packs = assignPacks(
          charset,
          font.packSize ?? 100,
          font.rarePackSize ?? 200,
          font.rare !== false,
          font.frequency ?? defaultFrequency,
        );
        const fontBuffer = await readFile(srcPath);
        const fontHash = createFontHash(fontBuffer);
        await mkdir(cacheDir, { recursive: true });
        let generated = 0;
        const tasks = packs.map((pack, i) => async () => {
          const chars = pack.map((cp) => String.fromCodePoint(cp)).join("");
          const hash = createPackHash(fontHash, chars, variant.variationAxes);
          const fileName = `${slug}-${weight}-${style}-${String(i).padStart(3, "0")}-${hash}.woff2`;
          const outFile = path.join(cacheDir, fileName);
          const cacheUrl = path
            .relative(cssDir, outFile)
            .split(path.sep)
            .join("/");
          const rule = createFontFaceRule({
            familyName: font.name,
            src: `./${cacheUrl}`,
            weight,
            style,
            display: font.display ?? "swap",
            variationAxes: variant.variationAxes,
            format: "woff2",
            unicodeRange: toUnicodeRange(pack),
          });
          if (await isValidCacheFile(outFile)) return rule;
          const subset = await subsetFont(fontBuffer, chars, {
            targetFormat: "woff2",
            variationAxes: variant.variationAxes,
          });
          const tmp = `${outFile}.tmp`;
          await writeFile(tmp, subset);
          await rename(tmp, outFile);
          if (++generated % 50 === 0)
            logger?.info(
              `${font.name} ${weight}: ${generated}/${packs.length} packs`,
            );
          return rule;
        });
        css.push(
          ...(await runPool(tasks, Math.min(4, availableParallelism()))),
        );
        const includedChars = packs.reduce(
          (count, pack) => count + pack.length,
          0,
        );
        const frequency = font.frequency ?? defaultFrequency;
        const coverage = getFrequencyCoverage(charset, frequency);
        logger?.info(
          `${font.name} ${weight}: ${includedChars} chars, ${packs.length} packs (${generated} generated, ${packs.length - generated} cached), coverage: ${coverage.covered}/${coverage.total} (${coverage.percentage.toFixed(2)}%)`,
        );
      }
      css.push(
        createRootFontRule(
          font.cssVariable,
          font.name,
          font.fallbacks ?? ["sans-serif"],
        ),
      );
    }
    return css.join("\n");
  }

  return {
    name: NAME,
    hooks: {
      "astro:config:setup": ({
        config,
        command,
        isRestart,
        updateConfig,
        injectScript,
        addWatchFile,
        logger: integrationLogger,
      }) => {
        rootDir = fileURLToPath(config.root);
        isDev = command === "dev";
        buildAssets ??= config.build.assets;
        logger = integrationLogger;
        if (isRestart) cssPromise = undefined;
        for (const font of fonts) {
          for (const variant of font.variants) {
            const rootRelativePath = path.resolve(rootDir, variant.src);
            if (existsSync(rootRelativePath)) addWatchFile(rootRelativePath);
          }
        }
        const cssFile = path.join(rootDir, ".astro", `${NAME}.css`);
        const isFontCssId = (id: string) => {
          const pathname = id.split("?", 1)[0];
          const filePath = pathname
            .replace(/^\/@fs\//, "")
            .replace(/^\/(?=[A-Za-z]:[\\/])/, "");
          return (
            pathname === fontSubsetCss ||
            pathname === `/.astro/${NAME}.css` ||
            path.normalize(filePath) === cssFile
          );
        };
        updateConfig({
          vite: {
            plugins: [
              {
                name: NAME,
                resolveId(id) {
                  // 給虛擬 CSS 一個真實路徑形狀的 id，裡面的相對 url 才能被 Vite 解析成 asset
                  if (isFontCssId(id)) return cssFile;
                },
                load(id) {
                  if (isFontCssId(id)) {
                    cssPromise ??= generateCss(
                      async (src) => {
                        const rootRelativePath = path.resolve(rootDir, src);
                        if (existsSync(rootRelativePath)) {
                          return rootRelativePath;
                        }
                        const resolved = await this.resolve(src);
                        if (
                          resolved &&
                          !resolved.external &&
                          !resolved.id.startsWith("\0") &&
                          existsSync(resolved.id)
                        ) {
                          return resolved.id;
                        }
                        throw new Error(
                          `Could not resolve font source "${src}". Use a path relative to the Astro project root or a TypeScript/Vite alias that resolves to a file.`,
                        );
                      },
                      (filePath) => this.addWatchFile(filePath),
                    );
                    return cssPromise;
                  }
                },
              },
            ],
            build: {
              rolldownOptions: {
                output: {
                  assetFileNames(assetInfo) {
                    const assetName = assetInfo.names?.[0] ?? "";
                    const font = fonts.find((candidate) => {
                      const slug = candidate.name.replace(/[^\w-]+/g, "-");
                      return (
                        assetName.startsWith(`${slug}-`) &&
                        assetName.endsWith(".woff2")
                      );
                    });
                    if (font) {
                      const slug = font.name.replace(/[^\w-]+/g, "-");
                      return `${buildAssets ?? config.build.assets}/font/${slug}/[name].[hash][extname]`;
                    }
                    return `${buildAssets ?? config.build.assets}/[name].[hash][extname]`;
                  },
                },
              },
            },
          },
        });
        // CSS 走 Vite 打包成外部檔案，所有頁面共用同一份、共用快取
        injectScript("page-ssr", `import ${JSON.stringify(fontSubsetCss)};`);
      },
      "astro:config:done": ({ config }) => {
        rootDir = fileURLToPath(config.root);
        buildAssets = config.build.assets;
      },
    },
  };
}
