import assert from "node:assert/strict";
import test from "node:test";

import fontSubset from "../dist/index.js";

test("rejects zero packSize", () => {
  assert.throws(
    () =>
      fontSubset({
        fonts: [
          {
            name: "Test",
            cssVariable: "--font-test",
            packSize: 0,
            variants: [],
          },
        ],
      }),
    /"packSize" must be a positive integer/,
  );
});

test("rejects negative rarePackSize", () => {
  assert.throws(
    () =>
      fontSubset({
        fonts: [
          {
            name: "Test",
            cssVariable: "--font-test",
            rarePackSize: -1,
            variants: [],
          },
        ],
      }),
    /"rarePackSize" must be a positive integer/,
  );
});

test("rejects fractional pack sizes", () => {
  assert.throws(
    () =>
      fontSubset({
        fonts: [
          {
            name: "Test",
            cssVariable: "--font-test",
            packSize: 1.5,
            variants: [],
          },
        ],
      }),
    /"packSize" must be a positive integer/,
  );
});

test("accepts positive integer pack sizes", () => {
  assert.doesNotThrow(() =>
    fontSubset({
      fonts: [
        {
          name: "Test",
          cssVariable: "--font-test",
          packSize: 50,
          rarePackSize: 100,
          variants: [],
        },
      ],
    }),
  );
});
