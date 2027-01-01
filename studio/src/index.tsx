import { Composition, getInputProps, registerRoot } from "remotion";
import { plan, formats } from "./plan";
import { Timeline } from "./timeline";

function Root() {
  const project = plan.parse(getInputProps().project);
  const [width, height] = formats[project.format];
  return (
    <Composition
      id="Master"
      width={width}
      height={height}
      fps={project.fps}
      durationInFrames={project.scenes.at(-1)!.to}
      component={Timeline}
      defaultProps={{ project }}
    />
  );
}
registerRoot(Root);
