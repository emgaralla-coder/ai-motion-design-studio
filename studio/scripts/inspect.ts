import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, createReadStream, writeFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { formats, keyframes, type Plan } from "../src/plan";

type Stream = {
  codec_type: string;
  codec_name: string;
  width: number;
  height: number;
  avg_frame_rate: string;
  nb_read_frames: string;
  duration: string;
};
export function probe(path: string, count = false): Stream[] {
  return JSON.parse(
    execFileSync(
      "ffprobe",
      [
        "-v",
        "error",
        ...(count ? ["-count_frames"] : []),
        "-show_streams",
        "-of",
        "json",
        path,
      ],
      { encoding: "utf8" },
    ),
  ).streams;
}
export function problems(p: Plan, streams: Stream[]) {
  const errors: string[] = [];
  const [w, h] = formats[p.format];
  const video = streams.find((s) => s.codec_type === "video");
  const audio = streams.filter((s) => s.codec_type === "audio");
  const length = p.scenes.at(-1)!.to;
  if (
    !video ||
    video.codec_name !== "h264" ||
    video.width !== w ||
    video.height !== h
  )
    errors.push("Неверный формат видео");
  if (video) {
    const [n, d] = video.avg_frame_rate.split("/").map(Number);
    if (n / d !== p.fps || Number(video.nb_read_frames) !== length)
      errors.push("Проверьте FPS и число кадров");
  }
  if (audio.length !== (p.audio.length ? 1 : 0))
    errors.push("Проверьте число аудиопотоков");
  if (
    audio.some(
      (a) =>
        a.codec_name !== "aac" ||
        !(Math.abs(Number(a.duration) - length / p.fps) < 0.1),
    )
  )
    errors.push("Проверьте кодек и длительность звука");
  return errors;
}
export async function inspect(p: Plan, file: string, dir: string) {
  const streams = probe(file, true);
  const errors = problems(p, streams);
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  const frames = keyframes(p);
  const rows = frames.map((n, i) => {
    const s = p.scenes.find((s) => s.from <= n && s.to > n)!;
    return {
      png: "frame-" + String(i + 1).padStart(5, "0") + ".png",
      frame: n,
      seconds: n / p.fps,
      scene: s.id,
      expected: s.visual,
      hit: s.hit,
      speech: s.speech,
      tracks: p.audio.filter((a) => a.from <= n && a.to > n).map((a) => a.src),
    };
  });
  const filter = frames.map((n) => "eq(n," + n + ")").join("+");
  execFileSync("ffmpeg", [
    "-v",
    "error",
    "-n",
    "-i",
    file,
    "-vf",
    "select='" + filter + "'",
    "-vsync",
    "0",
    join(dir, "frame-%05d.png"),
  ]);
  let level = "";
  if (streams.some((s) => s.codec_type === "audio")) {
    const scan = spawnSync(
      "ffmpeg",
      [
        "-hide_banner",
        "-nostats",
        "-i",
        file,
        "-vn",
        "-af",
        "ebur128=peak=true:framelog=verbose",
        "-f",
        "null",
        "-",
      ],
      { stdio: ["ignore", "pipe", "pipe"], encoding: "utf8", maxBuffer: 5e6 },
    );
    if (scan.status !== 0) throw Error(scan.stderr || "Ошибка анализа аудио");
    level = scan.stderr.split("Summary:").at(-1)!.trim();
    const peak = Number(/Peak:\s+([\d.-]+)/.exec(level)?.[1]);
    if (!Number.isFinite(peak) || peak >= 0)
      errors.push("Проверьте тишину или перегруз True Peak");
  }
  for (const row of rows)
    if (!existsSync(join(dir, row.png))) errors.push("Нет " + row.png);
  const report = {
    sha256: hash.digest("hex"),
    bytes: statSync(file).size,
    errors,
    level,
    rows,
    manualReviewRequired: true,
  };
  writeFileSync(join(dir, "report.json"), JSON.stringify(report, null, 2));
  if (errors.length) throw Error(errors.join("; "));
  console.log(
    "Техническая проверка пройдена. Откройте кадры и прослушайте мастер.",
    dir,
    report.sha256,
  );
}
