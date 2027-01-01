import "@fontsource-variable/manrope";
import {
  AbsoluteFill,
  Img,
  useDelayRender,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { enter, pose, reveal } from "./motion";
import type { Scene } from "./plan";

export function SafeArea({ children }: { children: ReactNode }) {
  const { width, height } = useVideoConfig();
  const ref = useRef<HTMLDivElement>(null);
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  const [handle] = useState(() => delayRender("Проверка безопасной области"));
  useLayoutEffect(() => {
    let active = true;
    document.fonts.ready
      .then(() => {
        const el = ref.current;
        if (!active || !el) return;
        const child = el.firstElementChild as HTMLElement;
        if (
          child.offsetHeight > el.clientHeight + 1 ||
          child.scrollWidth > child.clientWidth + 1
        ) {
          cancelRender(
            new Error(
              "Текст выходит за безопасную область. Сократите или перестройте сцену.",
            ),
          );
          return;
        }
        continueRender(handle);
      })
      .catch(cancelRender);
    return () => {
      active = false;
    };
  }, [handle, continueRender, cancelRender]);
  return (
    <AbsoluteFill
      ref={ref}
      style={{
        padding: height > width ? "0 13% 0 8%" : "0 8%",
        top: height * 0.1,
        height: height * 0.7,
        justifyContent: "center",
        fontFamily: "Manrope Variable, sans-serif",
      }}
    >
      {children}
    </AbsoluteFill>
  );
}

export function KineticTitle({ scene }: { scene: Scene }) {
  const { fps, width, height } = useVideoConfig();
  const unit = Math.min(width, height);
  const { opacity, y } = pose(
    scene.motion,
    useCurrentFrame(),
    scene.hit - scene.from,
    fps,
  );
  return (
    <div
      style={{
        opacity,
        translate: "0 " + y * unit + "px",
        fontSize: unit * 0.082,
        fontWeight: 800,
        lineHeight: 1.1,
        letterSpacing: "-.04em",
        textWrap: "balance",
        overflowWrap: "anywhere",
      }}
    >
      {scene.title}
    </div>
  );
}

export function AccentRule({ scene, color }: { scene: Scene; color: string }) {
  const { fps, width, height } = useVideoConfig();
  const f = useCurrentFrame();
  const t =
    scene.motion === "still"
      ? 1
      : enter(f, scene.hit - scene.from + 0.12 * fps, 0.2 * fps);
  return (
    <div
      style={{
        backgroundColor: color,
        width: "16%",
        height: Math.min(width, height) * 0.008,
        transformOrigin: "left",
        transform: "scaleX(" + t + ")",
      }}
    />
  );
}

export function Spotlight({ color }: { color: string }) {
  return (
    <AbsoluteFill
      style={{
        background:
          "radial-gradient(ellipse at 50% 50%, " +
          color +
          "44, transparent 70%)",
      }}
    />
  );
}

export function Packshot({ file, color }: { file: string; color: string }) {
  const { height } = useVideoConfig();
  return (
    <div style={{ position: "relative", height: height * 0.31 }}>
      <Spotlight color={color} />
      <Img
        src={staticFile(file)}
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          objectFit: "contain",
          filter: "drop-shadow(0 14px 18px #0003)",
        }}
      />
    </div>
  );
}

export function Transition({
  scene,
  children,
}: {
  scene: Scene;
  children: ReactNode;
}) {
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill
      style={reveal(
        scene.transition,
        useCurrentFrame(),
        scene.hit - scene.from,
        fps,
      )}
    >
      {children}
    </AbsoluteFill>
  );
}
