// Astro integration: emfont 式靜態分包。
// build 時把整支字型依字頻切成小包 woff2，產生一份帶 unicode-range 的外部 CSS；
// 瀏覽器只下載頁面文字命中的包，包檔名帶 hash，頁面之間共用快取。
// 不掃描內容：任何文字（包含之後新增、使用者輸入）都涵蓋得到。
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { availableParallelism } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as fontkit from "fontkit";
import subsetFont from "subset-font";
import { jf7000Frequency as defaultFrequency } from "@astro-font-subset/jf7000";
export { jf7000Frequency as defaultFrequency } from "@astro-font-subset/jf7000";
import type { AstroIntegration } from "astro";

export interface FontVariant {
  src: string;
  weight?: number;
  style?: string;
  fontIndex?: number;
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

const VIRTUAL_ID = `virtual:${NAME}.css`;

function chunk<T>(array: T[], size: number): T[][] {
  if (!Number.isInteger(size) || size <= 0) {
    throw new RangeError("Pack size must be a positive integer.");
  }
  const out: T[][] = [];
  for (let i = 0; i < array.length; i += size)
    out.push(array.slice(i, i + size));
  return out;
}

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

function getFrequencyCoverage(
  charset: number[],
  frequency: string | readonly string[],
): { covered: number; total: number; percentage: number } {
  const frequencyChars =
    typeof frequency === "string" ? frequency : frequency.join("");
  const frequencyCodePoints = new Set(
    [...frequencyChars]
      .map((char) => char.codePointAt(0))
      .filter((codePoint): codePoint is number => codePoint !== undefined),
  );
  const charsetCodePoints = new Set(charset);
  const covered = [...frequencyCodePoints].filter((codePoint) =>
    charsetCodePoints.has(codePoint),
  ).length;
  const total = frequencyCodePoints.size;

  return {
    covered,
    total,
    percentage: total === 0 ? 0 : (covered / total) * 100,
  };
}

function toUnicodeRange(codePoints: number[]): string {
  const points = [...codePoints].sort((a, b) => a - b);
  const ranges: string[] = [];
  let start = points[0],
    prev = points[0];
  for (const cp of points.slice(1)) {
    if (cp === prev + 1) {
      prev = cp;
      continue;
    }
    ranges.push(
      start === prev
        ? `U+${start.toString(16)}`
        : `U+${start.toString(16)}-${prev.toString(16)}`,
    );
    start = prev = cp;
  }
  ranges.push(
    start === prev
      ? `U+${start.toString(16)}`
      : `U+${start.toString(16)}-${prev.toString(16)}`,
  );
  return ranges.join(",");
}

// 分包順序：符號/拉丁 -> 字頻常用字 -> 其餘字元依 code point。
// 字頻表外的字用較大的包：很少被命中，包數和 CSS 才不會爆。
function assignPacks(
  charset: number[],
  packSize: number,
  rarePackSize: number,
  includeRare = true,
  frequency: string | readonly string[] = defaultFrequency,
): number[][] {
  const remaining = new Set(charset);
  const take = (codePoints: number[]) =>
    codePoints.filter((cp) => remaining.delete(cp));
  const symbols = take(
    [...charset]
      .filter((cp) => cp < 0x3000 || (cp >= 0xff00 && cp <= 0xffef))
      .sort((a, b) => a - b),
  );
  const frequencyChars =
    typeof frequency === "string" ? frequency : frequency.join("");
  const frequent = take(
    [...frequencyChars]
      .map((ch) => ch.codePointAt(0))
      .filter((cp): cp is number => cp !== undefined),
  );
  const rare = includeRare ? [...remaining].sort((a, b) => a - b) : [];
  return [
    ...chunk(symbols, packSize),
    ...chunk(frequent, packSize),
    ...chunk(rare, rarePackSize),
  ].filter((pack) => pack.length > 0);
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
  }
  let rootDir = "";
  let isDev = false;
  let buildAssets: string | undefined;
  let logger: { info(message: string): void } | undefined;
  let cssPromise;

  async function generateCss() {
    const cacheDir = path.join(rootDir, ".astro", NAME);
    const css = [];
    for (const font of fonts) {
      const slug = font.name.replace(/[^\w-]+/g, "-");
      for (const variant of font.variants) {
        const weight = variant.weight ?? 400;
        const style = variant.style ?? "normal";
        const srcPath = path.resolve(rootDir, variant.src);
        if (isDev) {
          // dev 直接用完整字型，不切包。路徑相對虛擬 CSS 所在目錄（.astro/），交給 Vite 解析
          const rel = path
            .relative(path.join(rootDir, ".astro"), srcPath)
            .split(path.sep)
            .join("/");
          const variation = variant.variationAxes
            ? `font-variation-settings:${Object.entries(variant.variationAxes)
                .map(([a, v]) => `"${a}" ${v}`)
                .join(",")};`
            : "";
          css.push(
            `@font-face{font-family:"${font.name}";src:url("./${rel}");font-weight:${weight};font-style:${style};font-display:${font.display ?? "swap"};${variation}}`,
          );
          continue;
        }
        const opened = fontkit.openSync(srcPath);
        const face =
          "fonts" in opened ? opened.fonts[variant.fontIndex ?? 0] : opened;
        const charset = face.characterSet.filter((cp: number) => cp > 0);
        const packs = assignPacks(
          charset,
          font.packSize ?? 100,
          font.rarePackSize ?? 200,
          font.rare !== false,
          font.frequency ?? defaultFrequency,
        );
        const fontBuffer = await readFile(srcPath);
        const fontHash = createHash("sha256")
          .update(fontBuffer)
          .digest("hex")
          .slice(0, 8);
        await mkdir(cacheDir, { recursive: true });
        let generated = 0;
        const tasks = packs.map((pack, i) => async () => {
          const chars = pack.map((cp) => String.fromCodePoint(cp)).join("");
          const hash = createHash("sha256")
            .update(fontHash)
            .update(chars)
            .update(JSON.stringify(variant.variationAxes ?? {}))
            .digest("hex")
            .slice(0, 8);
          const fileName = `${slug}-${weight}-${style}-${String(i).padStart(3, "0")}-${hash}.woff2`;
          const outFile = path.join(cacheDir, fileName);
          const rule =
            `@font-face{font-family:"${font.name}";src:url("./${NAME}/${fileName}") format("woff2");` +
            `font-weight:${weight};font-style:${style};font-display:${font.display ?? "swap"};` +
            `unicode-range:${toUnicodeRange(pack)}}`;
          if (existsSync(outFile)) return rule;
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
      const fallbacks = font.fallbacks ?? ["sans-serif"];
      css.push(
        `:root{${font.cssVariable}:"${font.name}",${fallbacks.join(",")}}`,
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
            addWatchFile(path.resolve(rootDir, variant.src));
          }
        }
        const cssFile = path.join(rootDir, ".astro", `${NAME}.css`);
        const isFontCssId = (id: string) => {
          const pathname = id.split("?", 1)[0];
          const filePath = pathname
            .replace(/^\/@fs\//, "")
            .replace(/^\/(?=[A-Za-z]:[\\/])/, "");
          return (
            pathname === VIRTUAL_ID ||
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
                    cssPromise ??= generateCss();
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
        injectScript("page-ssr", `import ${JSON.stringify(VIRTUAL_ID)};`);
      },
      "astro:config:done": ({ config }) => {
        rootDir = fileURLToPath(config.root);
        buildAssets = config.build.assets;
      },
    },
  };
}
