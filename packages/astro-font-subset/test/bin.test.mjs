import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { fileURLToPath } from "node:url";

const bin = fileURLToPath(new URL("../dist/bin.js", import.meta.url));

test("shows CLI usage with --help", () => {
  const result = spawnSync(process.execPath, [bin, "--help"], {
    encoding: "utf8",
  });

  assert.equal(result.status, 0);
  assert.match(result.stdout, /coverage <font-file>/);
});

test("requires a font path for the coverage command", () => {
  const result = spawnSync(process.execPath, [bin, "coverage"], {
    encoding: "utf8",
  });

  assert.equal(result.status, 1);
  assert.match(result.stderr, /coverage <font-file>/);
});

test("reports font loading errors with a failing exit code", () => {
  const result = spawnSync(
    process.execPath,
    [bin, "coverage", "./missing-font.ttf"],
    { encoding: "utf8" },
  );

  assert.equal(result.status, 1);
  assert.match(result.stderr, /Unable to check font coverage:/);
});
