import { Audio } from "@remotion/media";
import { AbsoluteFill, Sequence, staticFile, useVideoConfig } from "remotion";
import { Layout } from "./templates";
import { envelope } from "./motion";
import type { Plan } from "./plan";

function Sound({ cue }: { cue: Plan["audio"][number] }) {
  const { fps } = useVideoConfig();
  const duration = cue.to - cue.from;
  const fade = Math.min(
    duration / 2,
    fps * (cue.kind === "ambience" ? 0.25 : 0.01),
  );
  return (
    <Audio
      src={staticFile(cue.src)}
      volume={(f) =>
        cue.kind === "voice" ? cue.gain : cue.gain * envelope(f, duration, fade)
      }
    />
  );
}
export function Timeline({ project }: { project: Plan }) {
  return (
    <AbsoluteFill style={{ backgroundColor: project.palette.paper }}>
      {project.scenes.map((scene, i) => {
        const next = project.scenes[i + 1];
        // Keep outgoing art behind the incoming mask without shifting speech.
        const end = next && next.transition !== "cut" ? next.hit : scene.to;
        return (
          <Sequence
            key={scene.id}
            name={scene.id}
            from={scene.from}
            durationInFrames={end - scene.from}
          >
            <Layout scene={scene} palette={project.palette} />
          </Sequence>
        );
      })}
      {project.audio.map((cue, i) => (
        <Sequence
          key={cue.src + i}
          name={cue.kind}
          from={cue.from}
          durationInFrames={cue.to - cue.from}
        >
          <Sound cue={cue} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
}
