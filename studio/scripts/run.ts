import { execFileSync } from "node:child_process";
import {
  existsSync,
  readFileSync,
  mkdirSync,
  mkdtempSync,
  realpathSync,
  copyFileSync,
} from "node:fs";
import { resolve, join, sep } from "node:path";
import { bundle } from "@remotion/bundler";
import { selectComposition, renderStill } from "@remotion/renderer";
import { plan, keyframes } from "../src/plan";
import { scaffold } from "./new";
import { inspect, probe } from "./inspect";

const [action, name] = process.argv.slice(2);
if (action === "new" || action === "demo") {
  const dir = scaffold(resolve(".."));
  if (action === "demo") {
    const example = new URL("../examples/demo.plan.json", import.meta.url);
    plan.parse(JSON.parse(readFileSync(example, "utf8")).project);
    copyFileSync(example, join(dir, "plan.json"));
  }
  console.log(dir);
  process.exit(0);
}
if (
  !/^rolik[1-9]\d*$/.test(name) ||
  !["studio", "proof", "check", "render", "qc"].includes(action)
)
  throw Error("Укажите проект rolikN");
const dir = resolve("..", name);
if (realpathSync(dir) !== dir)
  throw Error("Нужна папка проекта без символической ссылки");
const file = join(dir, "plan.json");
const project = plan.parse(JSON.parse(readFileSync(file, "utf8")).project);
const publicDir = join(dir, "public");
if (realpathSync(publicDir) !== publicDir)
  throw Error("The public asset directory must not be a symbolic link");
function asset(file: string) {
  const path = realpathSync(join(publicDir, file));
  if (!path.startsWith(publicDir + sep)) throw Error("Ресурс вне public");
  return path;
}
for (const s of project.scenes) if (s.image) asset(s.image);
for (const a of project.audio) {
  const stream = probe(asset(a.src)).find((s) => s.codec_type === "audio");
  if (
    !stream ||
    !(Number(stream.duration) * project.fps + 0.01 >= a.to - a.from)
  )
    throw Error("Короткая или отсутствующая дорожка " + a.src);
}
const output = join(dir, "out", name + ".mp4");
const entryPoint = resolve("src/index.tsx");
function session(kind: string) {
  const base = join(dir, kind);
  mkdirSync(base, { recursive: true });
  return mkdtempSync(join(base, "run-"));
}
const args = [entryPoint, "--props=" + file, "--public-dir=" + publicDir];
const cli = resolve("node_modules/@remotion/cli/remotion-cli.js");
switch (action) {
  case "check":
    console.log("План и ресурсы проверены", keyframes(project));
    break;
  case "studio":
    execFileSync(process.execPath, [cli, "studio", ...args], {
      stdio: "inherit",
    });
    break;
  case "proof": {
    const folder = session("proof");
    const inputProps = { project };
    const serveUrl = await bundle({ entryPoint, publicDir });
    const composition = await selectComposition({
      serveUrl,
      inputProps,
      id: "Master",
    });
    for (const frame of keyframes(project))
      await renderStill({
        serveUrl,
        composition,
        inputProps,
        frame,
        output: join(folder, frame + ".png"),
      });
    console.log(folder);
    break;
  }
  case "render":
    if (existsSync(output))
      throw Error(
        "Мастер уже существует. Сохраните его в отдельной версии перед новым рендером.",
      );
    mkdirSync(join(dir, "out"), { recursive: true });
    execFileSync(
      process.execPath,
      [
        cli,
        "render",
        entryPoint,
        "Master",
        output,
        ...args.slice(1),
        "--codec=h264",
        "--crf=16",
        "--overwrite=false",
        ...(project.audio.length ? ["--audio-codec=aac"] : ["--muted"]),
      ],
      { stdio: "inherit" },
    );
    await inspect(project, output, session("qc"));
    break;
  case "qc":
    await inspect(project, output, session("qc"));
    break;
}
