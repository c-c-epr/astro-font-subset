#!/usr/bin/env node

import * as fontkit from "fontkit";
import { resolve } from "node:path";
import { jf7000Frequency as defaultFrequency } from "@astro-font-subset/jf7000";
import { getFrequencyCoverage } from "./font-utils.js";

const usage = `Usage:
  font-subset coverage <font-file>

Check a font's coverage of the built-in jf7000 default character frequency.

Examples:
  font-subset coverage ./src/assets/fonts/my-font.ttf
  astro-font-subset coverage ./my-font.otf`;

function showCoverage(fontPath: string) {
  const opened = fontkit.openSync(resolve(fontPath));
  const face = "fonts" in opened ? opened.fonts[0] : opened;
  if (!face) {
    throw new Error("The font collection does not contain any font faces.");
  }

  const charset = face.characterSet.filter((codePoint) => codePoint > 0);
  const coverage = getFrequencyCoverage(charset, defaultFrequency);
  const supported = new Set(charset);
  const missing = [...new Set([...defaultFrequency])].filter((char) => {
    const codePoint = char.codePointAt(0);
    return codePoint !== undefined && !supported.has(codePoint);
  });

  console.log(`Font: ${resolve(fontPath)}`);
  console.log(
    `Default frequency coverage: ${coverage.covered}/${coverage.total} (${coverage.percentage.toFixed(2)}%)`,
  );
  console.log(`Missing characters: ${missing.length}`);
  if (missing.length > 0) {
    const sampleLimit = 20;
    console.log(
      `Missing sample: ${missing.slice(0, sampleLimit).join("")}${missing.length > sampleLimit ? "..." : ""}`,
    );
  }
}

function main(args: string[]) {
  const [command, fontPath, ...extraArgs] = args;
  if (command === "--help" || command === "-h") {
    console.log(usage);
    return;
  }
  if (command !== "coverage" || !fontPath || extraArgs.length > 0) {
    console.error(usage);
    process.exitCode = 1;
    return;
  }

  try {
    showCoverage(fontPath);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`Unable to check font coverage: ${message}`);
    process.exitCode = 1;
  }
}

main(process.argv.slice(2));
