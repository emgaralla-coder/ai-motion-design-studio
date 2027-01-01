import { bundle } from "@remotion/bundler";
import { selectComposition, renderStill } from "@remotion/renderer";
import { resolve, join } from "node:path";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import assert from "node:assert/strict";
import { PNG } from "pngjs";
import { fixture } from "./fixture";
import { formats } from "../src/plan";

const dir = mkdtempSync(join(tmpdir(), "motion-test-"));
try {
  writeFileSync(
    join(dir, "sample.svg"),
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="white"/></svg>',
  );
  const serveUrl = await bundle({
    entryPoint: resolve("src/index.tsx"),
    publicDir: dir,
  });
  for (const [format, template] of [
    ["square", "statement"],
    ["wide", "comparison"],
    ["portrait", "product"],
    ["feed", "statement"],
  ] as const) {
    const inputProps = {
      project: {
        ...fixture,
        format,
        scenes: [
          {
            ...fixture.scenes[0],
            template,
            ...(template === "product" ? { image: "sample.svg" } : {}),
          },
        ],
      },
    };
    const composition = await selectComposition({
      serveUrl,
      id: "Master",
      inputProps,
    });
    assert.equal(composition.durationInFrames, 1);
    const { buffer } = await renderStill({
      serveUrl,
      composition,
      inputProps,
      frame: 0,
      imageFormat: "png",
      scale: 0.5,
    });
    const { data, width, height } = PNG.sync.read(buffer!);
    assert.deepEqual([width * 2, height * 2], formats[format]);
    let light = 0,
      accent = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] > 220) light++;
      if (data[i + 1] > 190 && data[i] < 170) accent++;
    }
    assert.ok(light > 250 && accent > 100, format + " missing text or accent");
    if (process.env.STILL_DIR)
      writeFileSync(join(process.env.STILL_DIR, format + ".png"), buffer!);
    console.log(format, template, "OK");
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
