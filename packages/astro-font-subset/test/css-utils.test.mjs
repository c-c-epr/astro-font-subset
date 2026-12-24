import assert from "node:assert/strict";
import test from "node:test";

import {
  createFontFaceRule,
  createRootFontRule,
  serializeFontFamily,
  validateFontCssDefinition,
} from "../dist/css-utils.js";
import fontSubset from "../dist/index.js";

test("quotes and escapes CSS font-family values", () => {
  assert.equal(
    serializeFontFamily('A"B\\C; color:red'),
    '"A\\"B\\\\C; color:red"',
  );
  assert.equal(
    serializeFontFamily('"Microsoft JhengHei"'),
    '"Microsoft JhengHei"',
  );
  assert.equal(serializeFontFamily("sans-serif"), "sans-serif");
});

test("serializes root fallback names and allows an empty fallback list", () => {
  assert.equal(
    createRootFontRule("--font-test", "Test Font", [
      "PingFang TC",
      '"Microsoft JhengHei"',
      "sans-serif",
    ]),
    ':root{--font-test:"Test Font","PingFang TC","Microsoft JhengHei",sans-serif}',
  );
  assert.equal(
    createRootFontRule("--font-test", "Test Font", []),
    ':root{--font-test:"Test Font"}',
  );
});

test("escapes CSS font-face family and URL values", () => {
  assert.equal(
    createFontFaceRule({
      familyName: 'Test";color:red/*',
      src: './font");color:red/*',
      weight: 400,
      style: "normal",
      display: "swap",
      format: "woff2",
      unicodeRange: "U+41",
    }),
    '@font-face{font-family:"Test\\";color:red/*";src:url("./font\\");color:red/*") format("woff2");font-weight:400;font-style:normal;font-display:swap;unicode-range:U+41;}',
  );
});

test("rejects invalid CSS configuration values", () => {
  assert.throws(() => serializeFontFamily("  "), /must not be empty/);
  assert.throws(() => serializeFontFamily("bad\0name"), /NUL/);
  assert.throws(
    () =>
      validateFontCssDefinition({
        name: "Test",
        cssVariable: "--font-test; color:red",
        variants: [],
      }),
    /valid CSS custom property name/,
  );
  assert.throws(
    () =>
      validateFontCssDefinition({
        name: "Test",
        cssVariable: "--font-test",
        display: "swap; color:red",
        variants: [],
      }),
    /display must be/,
  );
  assert.throws(
    () =>
      validateFontCssDefinition({
        name: "Test",
        cssVariable: "--font-test",
        variants: [{ src: "font.woff2", style: "normal; color:red" }],
      }),
    /variant style must be/,
  );
});

test("validates CSS configuration when creating the integration", () => {
  assert.throws(
    () =>
      fontSubset({
        fonts: [
          {
            name: "Test",
            cssVariable: "--font-test",
            display: "swap; color:red",
            variants: [],
          },
        ],
      }),
    /display must be/,
  );
});
