import { createHash } from "node:crypto";
import { stat } from "node:fs/promises";
import { jf7000Frequency as defaultFrequency } from "@astro-font-subset/jf7000";

export const CACHE_FORMAT = "1";

export function chunk<T>(array: T[], size: number): T[][] {
  if (!Number.isInteger(size) || size <= 0) {
    throw new RangeError("Pack size must be a positive integer.");
  }
  const out: T[][] = [];
  for (let i = 0; i < array.length; i += size)
    out.push(array.slice(i, i + size));
  return out;
}

export function getFrequencyCoverage(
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

export function toUnicodeRange(codePoints: number[]): string {
  const points = [...new Set(codePoints)].sort((a, b) => a - b);
  if (points.length === 0) return "";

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

// Pack order is symbols/Latin, frequent characters, then remaining code points.
export function assignPacks(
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

export function createFontHash(fontBuffer: Buffer): string {
  return createHash("sha256").update(fontBuffer).digest("hex").slice(0, 8);
}

export function createPackHash(
  fontHash: string,
  chars: string,
  variationAxes: Record<string, number> = {},
  cacheFormat = CACHE_FORMAT,
): string {
  return createHash("sha256")
    .update(fontHash)
    .update(chars)
    .update(JSON.stringify(variationAxes))
    .update(cacheFormat)
    .digest("hex")
    .slice(0, 8);
}

export async function isValidCacheFile(filePath: string): Promise<boolean> {
  try {
    const file = await stat(filePath);
    return file.isFile() && file.size > 0;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;
    throw error;
  }
}
