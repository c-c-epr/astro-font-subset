import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";

import {
  assignPacks,
  chunk,
  createFontHash,
  createPackHash,
  getFrequencyCoverage,
  isValidCacheFile,
  toUnicodeRange,
} from "../dist/font-utils.js";

test("chunks arrays and handles empty input", () => {
  assert.deepEqual(chunk([1, 2, 3], 2), [[1, 2], [3]]);
  assert.deepEqual(chunk([], 2), []);
});

test("compresses sorted, contiguous Unicode ranges and handles empty input", () => {
  assert.equal(
    toUnicodeRange([0x4e02, 0x42, 0x41, 0x41, 0x1f600]),
    "U+41-42,U+4e02,U+1f600",
  );
  assert.equal(toUnicodeRange([]), "");
});

test("assigns symbols and custom frequent characters before rare characters", () => {
  assert.deepEqual(
    assignPacks([0x4e19, 0x7532, 0x41, 0x3000, 0x4e59, 0xff01], 2, 1, true, [
      "乙",
      "甲",
    ]),
    [[0x41, 0xff01], [0x4e59, 0x7532], [0x3000], [0x4e19]],
  );
});

test("omits rare characters when rare packs are disabled", () => {
  assert.deepEqual(assignPacks([0x4e19, 0x7532, 0x41], 2, 2, false, "甲"), [
    [0x41],
    [0x7532],
  ]);
});

test("calculates unique frequency coverage and handles empty frequency", () => {
  assert.deepEqual(getFrequencyCoverage([0x7532, 0x4e59], "甲乙甲丙"), {
    covered: 2,
    total: 3,
    percentage: (2 / 3) * 100,
  });
  assert.deepEqual(getFrequencyCoverage([0x7532], ""), {
    covered: 0,
    total: 0,
    percentage: 0,
  });
});

test("font hash changes when font bytes change", () => {
  assert.equal(
    createFontHash(Buffer.from("font")),
    createFontHash(Buffer.from("font")),
  );
  assert.notEqual(
    createFontHash(Buffer.from("font")),
    createFontHash(Buffer.from("other")),
  );
});

test("pack hash changes with source font, characters, or variation axes", () => {
  const hash = createPackHash("font-hash", "甲", { wght: 400 });

  assert.equal(createPackHash("font-hash", "甲", { wght: 400 }), hash);
  assert.notEqual(createPackHash("other-font-hash", "甲", { wght: 400 }), hash);
  assert.notEqual(createPackHash("font-hash", "乙", { wght: 400 }), hash);
  assert.notEqual(createPackHash("font-hash", "甲", { wght: 700 }), hash);
  assert.notEqual(createPackHash("font-hash", "甲", { wght: 400 }, "2"), hash);
});

test("validates cache files by existence, file type, and size", async () => {
  const directory = await mkdtemp(path.join(tmpdir(), "font-subset-cache-"));
  const validFile = path.join(directory, "valid.woff2");
  const emptyFile = path.join(directory, "empty.woff2");

  try {
    await writeFile(validFile, "valid");
    await writeFile(emptyFile, "");

    assert.equal(await isValidCacheFile(validFile), true);
    assert.equal(await isValidCacheFile(emptyFile), false);
    assert.equal(
      await isValidCacheFile(path.join(directory, "missing.woff2")),
      false,
    );
  } finally {
    await rm(directory, { recursive: true });
  }
});
