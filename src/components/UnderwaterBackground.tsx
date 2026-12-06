import WaterSurfaceGL, { type BubbleOptions, type CausticsLayer } from "./WaterSurfaceGL";
import styles from "./UnderwaterBackground.module.css";

const V_AXIS = 0.745;

const LAYERS: CausticsLayer[] = [
  {
    color: "#0dbbfc",
    frequency: [0.0035, 0.04],
    octaves: 2,
    threshold: 0.55,
    seed: 13,
    speed: 0.5,
    warp: 12,
    core: 0.3,
    falloff: 1,
    area: { kind: "fade", fadeIn: 0.02, fade: 0.2, edgeFade: [0.3, 0.08] },
    bend: { x: V_AXIS, amount: 0.2 },
    exclude: { x: V_AXIS, y: 0, rx: 0.14, ry: 0.2 },
  },
  {
    color: "#43fcfe",
    frequency: [0.012, 0.042],
    octaves: 2,
    threshold: 0.28,
    seed: 4,
    speed: 1.7,
    warp: 14,
    core: 0.8,
    falloff: 1.4,
    area: { kind: "focus", x: V_AXIS, y: 0, rx: 0.18, ry: 0.2, power: 1.3 },
    topDetail: { scale: 1.8, depth: 0.05 },
  },
  {
    color: "#43fcfe",
    frequency: [0.017, 0.065],
    octaves: 2,
    threshold: 0.44,
    seed: 7,
    speed: 2,
    warp: 15,
    core: 0.2,
    falloff: 1.5,
    area: { kind: "focus", x: V_AXIS, y: 0.19, rx: 0.15, ry: 0.11 },
  },
];

const BUBBLES: BubbleOptions = {
  count: 5,
  size: [20, 64],
  speed: [70, 150],
  sway: 20,
  morph: 2.5,
  lift: [3, 24, 38],
  startY: [0.42, 0.6],
  axis: V_AXIS,
  spread: [0.035, 0.2],
  vanishY: 0.24,
};

export default function UnderwaterBackground() {
  return (
    <div className={styles.scene}>
      <WaterSurfaceGL className={styles.surface} layers={LAYERS} bubbles={BUBBLES} />
    </div>
  );
}
