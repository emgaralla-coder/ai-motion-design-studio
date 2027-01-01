import { Easing, interpolate } from "remotion";
import type { Scene } from "./plan";

export const enter = (frame: number, end: number, duration: number) =>
  interpolate(frame, [end - duration, end], [0, 1], {
    easing: Easing.bezier(0.22, 0.7, 0.23, 1),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
export function pose(
  motion: Scene["motion"],
  frame: number,
  hit: number,
  fps: number,
) {
  if (motion === "still") return { opacity: 1, y: 0 };
  const opacity = enter(frame, hit, 0.25 * fps);
  if (motion === "lift") return { opacity, y: 0.06 * (1 - opacity) };
  const prep = enter(frame, hit - 0.25 * fps, 0.15 * fps);
  return { opacity: 1, y: 0.015 * (prep - opacity) };
}
export function reveal(
  kind: Scene["transition"],
  frame: number,
  hit: number,
  fps: number,
) {
  const t = enter(frame, hit, 0.25 * fps);
  switch (kind) {
    case "cut":
      return {};
    case "wipe":
      return { clipPath: "inset(0 " + 100 * (1 - t) + "% 0 0)" };
    case "fade":
      return { opacity: t };
  }
}
export function envelope(frame: number, length: number, fade: number) {
  return Math.max(0, Math.min(1, frame / fade, (length - 1 - frame) / fade));
}
