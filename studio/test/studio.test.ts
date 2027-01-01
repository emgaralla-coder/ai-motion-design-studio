import test from "node:test";
import assert from "node:assert/strict";
import {
  mkdtempSync,
  rmSync,
  mkdirSync,
  writeFileSync,
  readFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fixture } from "./fixture";
import { plan, keyframes, contrast } from "../src/plan";
import { reveal, pose, envelope } from "../src/motion";
import { scaffold } from "../scripts/new";
import { problems } from "../scripts/inspect";

const scene = { ...fixture.scenes[0], hit: 12, to: 30 };
const cue = {
  kind: "voice",
  from: 0,
  to: 30,
  src: "vo.wav",
  gain: 1,
  rights: "test",
  purpose: "test",
} as const;
const speech = { line: "Проверка речи", word: "речи", at: 14 };
test("Контраст и читаемость", () => {
  assert.equal(contrast("#ffffff", "#000000"), 21);
  assert.throws(() =>
    plan.parse({
      ...fixture,
      palette: { ...fixture.palette, ink: fixture.palette.paper },
    }),
  );
});
test("Границы, акцент и ключевые кадры", () => {
  assert.deepEqual(
    keyframes(plan.parse({ ...fixture, scenes: [scene] })),
    [0, 6, 12, 21, 29],
  );
  for (const scenes of [
    [],
    [{ ...scene, from: 1 }],
    [scene, scene],
    [{ ...scene, hit: 30 }],
    [{ ...scene, hit: 2, motion: "anticipate" }],
    [{ ...scene, detail: undefined, template: "comparison" }],
    [{ ...scene, template: "product" }],
  ])
    assert.throws(() => plan.parse({ ...fixture, scenes }));
});
test("Речь и визуальный акцент", () => {
  const voiced = { ...fixture, scenes: [{ ...scene, speech }], audio: [cue] };
  assert.ok(keyframes(plan.parse(voiced)).includes(14));
  for (const at of [9, 15, 30])
    assert.throws(() =>
      plan.parse({
        ...voiced,
        scenes: [{ ...scene, speech: { ...speech, at } }],
      }),
    );
  assert.throws(() => plan.parse({ ...voiced, audio: [] }));
});
test("Разрешённые дорожки и локальные пути", () => {
  for (const kind of ["ambience", "sfx"])
    plan.parse({ ...fixture, scenes: [scene], audio: [{ ...cue, kind }] });
  for (const extra of [
    { kind: "music" },
    { src: "../voice.wav" },
    { src: "https://example.org/x.mp3" },
    { to: 31 },
    { music: true },
  ])
    assert.throws(() =>
      plan.parse({
        ...fixture,
        scenes: [scene],
        audio: [{ ...cue, kind: "sfx", ...extra }],
      }),
    );
});
test("Движение завершается на опорном кадре при разных FPS", () => {
  for (const fps of [24, 25, 30, 50, 60]) {
    assert.ok(pose("anticipate", fps * 0.75, fps, fps).y > 0);
    assert.deepEqual(pose("lift", fps, fps, fps), { opacity: 1, y: 0 });
    assert.equal(reveal("fade", 0, fps, fps).opacity, 0);
    assert.equal(reveal("wipe", fps, fps, fps).clipPath, "inset(0 0% 0 0)");
  }
  assert.deepEqual(
    [0, 5, 9].map((f) => envelope(f, 10, 2)),
    [0, 1, 0],
  );
});
test("Проверка параметров мастер-файла", () => {
  const stream = {
    codec_type: "video",
    codec_name: "h264",
    width: 1080,
    height: 1080,
    avg_frame_rate: "30/1",
    nb_read_frames: "1",
    duration: "0.033",
  };
  assert.deepEqual(problems(fixture, [stream]), []);
  for (const change of [
    { width: 1 },
    { nb_read_frames: "2" },
    { avg_frame_rate: "24/1" },
    { codec_name: "vp9" },
  ])
    assert.ok(problems(fixture, [{ ...stream, ...change }]).length);
  assert.ok(problems({ ...fixture, audio: [cue] }, [stream]).length);
});
test("Новый проект изолирован и пустой план нельзя рендерить", () => {
  const dir = mkdtempSync(join(tmpdir(), "scaffold-"));
  try {
    mkdirSync(join(dir, "rolik7"));
    const old = join(dir, "rolik7", "note");
    writeFileSync(old, "original");
    const next = scaffold(dir);
    assert.equal(next, join(dir, "rolik8"));
    assert.equal(readFileSync(old, "utf8"), "original");
    assert.throws(() =>
      plan.parse(
        JSON.parse(readFileSync(join(next, "plan.json"), "utf8")).project,
      ),
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

import { PNG } from "pngjs";
import { inspect, probe } from "../scripts/inspect";
import { execFileSync } from "node:child_process";

test("FFmpeg извлекает контрольный кадр и отклоняет PNG вместо мастера", async () => {
  const dir = mkdtempSync(join(tmpdir(), "qc-"));
  try {
    const file = join(dir, "source.png");
    writeFileSync(file, PNG.sync.write(new PNG({ width: 32, height: 32 })));
    await assert.rejects(inspect(fixture, file, dir), /Неверный формат видео/);
    const report = JSON.parse(readFileSync(join(dir, "report.json"), "utf8"));
    assert.equal(report.rows[0].frame, 0);
    assert.equal(
      PNG.sync.read(readFileSync(join(dir, report.rows[0].png))).width,
      32,
    );
    const silence = join(dir, "silence.wav");
    execFileSync("ffmpeg", [
      "-v",
      "error",
      "-f",
      "lavfi",
      "-i",
      "anullsrc",
      "-t",
      "1",
      silence,
    ]);
    assert.equal(Number(probe(silence)[0].duration), 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});


test("Public demonstration validates and has three scenes", () => {
  const demo = plan.parse(JSON.parse(readFileSync(new URL("../examples/demo.plan.json", import.meta.url), "utf8")).project);
  assert.equal(demo.scenes.length, 3);
  assert.equal(demo.scenes.at(-1)?.to, 270);
  assert.deepEqual(demo.audio, []);
});
