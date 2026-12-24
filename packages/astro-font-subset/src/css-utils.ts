const GENERIC_FAMILIES = new Set([
  "serif",
  "sans-serif",
  "monospace",
  "cursive",
  "fantasy",
  "system-ui",
  "ui-serif",
  "ui-sans-serif",
  "ui-monospace",
  "ui-rounded",
  "emoji",
  "math",
  "fangsong",
]);

export interface FontCssDefinition {
  name: string;
  cssVariable: string;
  fallbacks?: string[];
  display?: string;
  variants: {
    src: string;
    weight?: number;
    style?: string;
    variationAxes?: Record<string, number>;
  }[];
}

export interface FontFaceRuleOptions {
  familyName: string;
  src: string;
  weight: number;
  style: string;
  display: string;
  variationAxes?: Record<string, number>;
  format?: string;
  unicodeRange?: string;
}

function quoteCssString(value: string): string {
  if (value.includes("\0")) {
    throw new TypeError("CSS string values must not contain NUL characters.");
  }

  const escaped = [...value]
    .map((character) => {
      const codePoint = character.codePointAt(0)!;
      if (character === "\\" || character === '"') return `\\${character}`;
      if (codePoint < 0x20 || codePoint === 0x7f)
        return `\\${codePoint.toString(16)} `;
      return character;
    })
    .join("");
  return `"${escaped}"`;
}

export function serializeFontFamily(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) {
    throw new TypeError("Font family names must not be empty.");
  }

  const quote = trimmed[0];
  const explicitlyQuoted =
    (quote === '"' || quote === "'") && trimmed.at(-1) === quote;
  const family = explicitlyQuoted ? trimmed.slice(1, -1) : trimmed;
  if (!family.trim()) {
    throw new TypeError("Font family names must not be empty.");
  }

  if (!explicitlyQuoted && GENERIC_FAMILIES.has(family.toLowerCase())) {
    return family;
  }
  return quoteCssString(family);
}

export function validateFontCssDefinition(font: FontCssDefinition): void {
  serializeFontFamily(font.name);
  if (!/^--[A-Za-z_][A-Za-z0-9_-]*$/.test(font.cssVariable)) {
    throw new TypeError(
      `Font "${font.name}" cssVariable must be a valid CSS custom property name.`,
    );
  }
  if (font.fallbacks !== undefined) {
    if (!Array.isArray(font.fallbacks)) {
      throw new TypeError(`Font "${font.name}" fallbacks must be an array.`);
    }
    for (const fallback of font.fallbacks) serializeFontFamily(fallback);
  }
  if (
    font.display !== undefined &&
    !/^(auto|block|swap|fallback|optional)$/i.test(font.display)
  ) {
    throw new TypeError(
      `Font "${font.name}" display must be auto, block, swap, fallback, or optional.`,
    );
  }

  if (!Array.isArray(font.variants)) {
    throw new TypeError(`Font "${font.name}" variants must be an array.`);
  }
  for (const variant of font.variants) {
    if (typeof variant.src !== "string" || variant.src.trim() === "") {
      throw new TypeError(`Font "${font.name}" variant src must not be empty.`);
    }
    if (
      variant.weight !== undefined &&
      (!Number.isFinite(variant.weight) ||
        variant.weight < 1 ||
        variant.weight > 1000)
    ) {
      throw new RangeError(
        `Font "${font.name}" variant weight must be between 1 and 1000.`,
      );
    }
    if (
      variant.style !== undefined &&
      !/^(normal|italic|oblique(?:\s+-?(?:\d+(?:\.\d+)?|\.\d+)deg){0,2})$/i.test(
        variant.style,
      )
    ) {
      throw new TypeError(
        `Font "${font.name}" variant style must be normal, italic, or oblique with an optional angle.`,
      );
    }
    for (const [axis, value] of Object.entries(variant.variationAxes ?? {})) {
      if (!/^[\x20-\x7e]{4}$/.test(axis) || !Number.isFinite(value)) {
        throw new TypeError(
          `Font "${font.name}" variant variation axes must use four-character tags and finite numeric values.`,
        );
      }
    }
  }
}

export function createFontFaceRule({
  familyName,
  src,
  weight,
  style,
  display,
  variationAxes,
  format,
  unicodeRange,
}: FontFaceRuleOptions): string {
  const formatClause = format ? ` format(${quoteCssString(format)})` : "";
  const variation = variationAxes
    ? `font-variation-settings:${Object.entries(variationAxes)
        .map(([axis, value]) => `${quoteCssString(axis)} ${value}`)
        .join(",")};`
    : "";
  const unicode = unicodeRange ? `unicode-range:${unicodeRange};` : "";

  return (
    `@font-face{font-family:${serializeFontFamily(familyName)};` +
    `src:url(${quoteCssString(src)})${formatClause};` +
    `font-weight:${weight};font-style:${style};font-display:${display};` +
    `${variation}${unicode}}`
  );
}

export function createRootFontRule(
  cssVariable: string,
  familyName: string,
  fallbacks: string[] = ["sans-serif"],
): string {
  const families = [
    serializeFontFamily(familyName),
    ...fallbacks.map(serializeFontFamily),
  ];
  return `:root{${cssVariable}:${families.join(",")}}`;
}
