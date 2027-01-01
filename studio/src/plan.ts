import { z } from "zod";

export const formats = {
  portrait: [1080, 1920],
  square: [1080, 1080],
  feed: [1080, 1350],
  wide: [1920, 1080],
} as const;
const text = z.string().trim().min(1);
const frame = z.number().int().nonnegative();
const color = z.string().regex(/^#[0-9a-f]{6}$/i);
const asset = text.regex(/^[\p{L}\d_-]+(?:\/[\p{L}\d_-]+)*\.[a-z0-9]+$/iu);
const scene = z.strictObject({
  id: text,
  from: frame,
  to: frame,
  hit: frame,
  beat: text,
  visual: text,
  motivation: text,
  title: text,
  detail: text.optional(),
  image: asset.optional(),
  template: z.enum(["statement", "product", "comparison"]),
  transition: z.enum(["cut", "wipe", "fade"]),
  motion: z.enum(["still", "lift", "anticipate"]),
  speech: z.strictObject({ line: text, word: text, at: frame }).optional(),
});
const cue = z.strictObject({
  kind: z.enum(["voice", "sfx", "ambience"]),
  src: asset,
  from: frame,
  to: frame,
  gain: z.number().positive().max(1),
  purpose: text,
  rights: text,
});
export function contrast(a: string, b: string) {
  const luminance = (c: string) =>
    [1, 3, 5].reduce((n, i, k) => {
      const v = parseInt(c.slice(i, i + 2), 16) / 255;
      return (
        n +
        [0.2126, 0.7152, 0.0722][k] *
          (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
      );
    }, 0) + 0.05;
  const ratio = luminance(a) / luminance(b);
  return Math.max(ratio, 1 / ratio);
}
export const plan = z
  .strictObject({
    concept: z.strictObject({
      audience: text,
      objective: text,
      premise: text,
      arc: text,
      artDirection: text,
      sound: text,
    }),
    format: z.enum(["portrait", "square", "feed", "wide"]),
    fps: z.union([
      z.literal(24),
      z.literal(25),
      z.literal(30),
      z.literal(50),
      z.literal(60),
    ]),
    palette: z.strictObject({ paper: color, ink: color, accent: color }),
    scenes: z.array(scene).min(1),
    audio: z.array(cue),
  })
  .superRefine((p, ctx) => {
    const issue = (message: string) =>
      ctx.addIssue({ code: "custom", message });
    const { paper, ink, accent } = p.palette;
    if (contrast(paper, ink) < 4.5 || contrast(paper, accent) < 4.5)
      issue("Контраст текста с фоном ниже 4.5:1");
    const ids = new Set<string>();
    for (const [i, s] of p.scenes.entries()) {
      const warn = (msg: string) => issue(s.id + " — " + msg);
      if (ids.has(s.id)) warn("повтор id");
      ids.add(s.id);
      if (s.from !== (p.scenes[i - 1]?.to ?? 0) || s.to <= s.from)
        warn("разрыв или наложение");
      const lead =
        s.motion === "anticipate"
          ? 0.4
          : s.motion === "lift" || s.transition !== "cut"
            ? 0.25
            : 0;
      if (s.hit < s.from + Math.ceil(lead * p.fps) || s.hit >= s.to)
        warn("нет времени на вход или акцент вне сцены");
      if (s.template === "product" && !s.image) warn("нет изображения");
      if (s.template === "comparison" && !s.detail)
        warn("нужна вторая часть сравнения");
      if (s.speech) {
        const { at, line, word } = s.speech;
        if (
          !line.includes(word) ||
          at < s.from ||
          at >= s.to ||
          Math.abs(at - s.hit) > 2
        )
          warn("проверьте слово и синхронизацию (±2 кадра)");
        if (
          !p.audio.some((a) => a.kind === "voice" && a.from <= at && at < a.to)
        )
          warn("слово вне дорожки речи");
      }
    }
    for (const a of p.audio) {
      if (a.to <= a.from || a.to > (p.scenes.at(-1)?.to ?? 0))
        issue(a.src + " — звук вне хронометража");
      if (
        a.kind === "voice" &&
        !p.scenes.some(
          (s) => s.speech && s.speech.at >= a.from && s.speech.at < a.to,
        )
      )
        issue(a.src + " — нет привязки к слову");
    }
  });
export type Plan = z.output<typeof plan>;
export type Scene = Plan["scenes"][number];
export function keyframes(p: Plan) {
  return [
    ...new Set(
      p.scenes.flatMap((s) => [
        s.from,
        Math.floor((s.from + s.hit) / 2),
        s.hit,
        s.speech?.at ?? s.hit,
        Math.floor((s.hit + s.to) / 2),
        s.to - 1,
      ]),
    ),
  ].sort((a, b) => a - b);
}
