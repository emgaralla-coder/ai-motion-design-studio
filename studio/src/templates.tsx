import { AbsoluteFill, useVideoConfig } from "remotion";
import {
  SafeArea,
  KineticTitle,
  Packshot,
  AccentRule,
  Transition,
} from "./components";
import type { Scene, Plan } from "./plan";

type Props = { scene: Scene; palette: Plan["palette"] };
function Detail({ scene, palette }: Props) {
  const { width, height } = useVideoConfig();
  return scene.detail ? (
    <div
      style={{
        color: palette.accent,
        fontSize: Math.min(width, height) * 0.041,
        lineHeight: 1.25,
        fontWeight: 650,
        overflowWrap: "anywhere",
      }}
    >
      {scene.detail}
    </div>
  ) : null;
}
export function Statement(props: Props) {
  return (
    <>
      <AccentRule scene={props.scene} color={props.palette.accent} />
      <KineticTitle scene={props.scene} />
      <Detail {...props} />
    </>
  );
}
export function Product(props: Props) {
  return (
    <>
      <Packshot file={props.scene.image!} color={props.palette.accent} />
      <KineticTitle scene={props.scene} />
      <Detail {...props} />
    </>
  );
}
export function Comparison(props: Props) {
  const { width, height } = useVideoConfig();
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: width > height ? "1fr 1fr" : "1fr",
        gap: Math.min(width, height) * 0.04,
        alignItems: "center",
      }}
    >
      <div
        style={{
          padding: width * 0.025,
          borderLeft: "6px solid " + props.palette.accent,
        }}
      >
        <Detail {...props} />
      </div>
      <KineticTitle scene={props.scene} />
    </div>
  );
}
export const templates = {
  statement: Statement,
  product: Product,
  comparison: Comparison,
};
export function Layout(props: Props) {
  const { width, height } = useVideoConfig();
  const Template = templates[props.scene.template];
  return (
    <Transition scene={props.scene}>
      <AbsoluteFill
        style={{ background: props.palette.paper, color: props.palette.ink }}
      >
        <SafeArea>
          <div
            style={{
              display: "grid",
              flexShrink: 0,
              gap: Math.min(width, height) * 0.035,
            }}
          >
            <Template {...props} />
          </div>
        </SafeArea>
      </AbsoluteFill>
    </Transition>
  );
}
