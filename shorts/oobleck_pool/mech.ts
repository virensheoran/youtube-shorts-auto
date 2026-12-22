// Oobleck Pool · MECHANISM (pure functions only): the cross-section grain tank, the grains, the tamper, the boot stamp,
// the slow pusher and the little doorway. Everything is a pure function of the frame, in TANK-LOCAL metres
// (origin at TANK.x, TANK_BOTTOM, TANK.z: x right, y up from the tank floor, z towards the camera).
// Grain radii are 5.4–6.2 cm, so any two grains need a centre distance of at least 0.124 m to stay clear of each other;
// every resting formation below is laid out to keep that (checks.ts measures it on all 900 frames).
import { clamp, ramp, smooth, mix } from "../../kit/character/motion";
import { TANK } from "./layout";

export const GRAIN_COUNT = 24;
export const GRAINS_PER_LAYER = 12;
export const TANK_IN = { halfW: TANK.w / 2 - 0.035, halfD: TANK.d / 2 - 0.035, h: TANK.h - 0.035 };
/** the doorway frame drawn inside the tank (local metres) */
export const DOOR = { postX: 0.19, postHalf: 0.0175, bottom: 0.055, lintelY: 0.52, lintelHalf: 0.0175, z: 0.205 };
/** widest distance two grain centres may be apart and still count as "locked together" (m) */
export const GRAIN_TOUCH = 0.135;

export const TIMES = {
  whackEnter: 422, whackHit: 439, whackHoldEnd: 478, whackExit: 492,
  stampEnter: 482, stampHit: 497, stampHoldEnd: 504, stampExit: 516,
  archIn: 505, archOut: 518,          // the two arch stones rise through the doorway once the boot lifts (13 f: ≤ 5.1 cm/f)
  pushStart: 550, pushEnd: 604,
  flowStart: 556,
  doorIn: 503, doorOut: 548,
};

const hash = (i: number, k: number) => { const v = Math.sin(i * 12.9898 + k * 78.233 + 1.73) * 43758.5453; return v - Math.floor(v); };
/** grain radius (m): 0.054..0.062 (diameter 10.8–12.4 cm) */
export const grainRadius = (i: number) => 0.054 + 0.008 * hash(i, 1);
/** grain index → layer (0 back, 1 front), column 0..5, row 0 (bottom) / 1 (top) */
export function grainIndex(i: number) { const layer = i < GRAINS_PER_LAYER ? 0 : 1, j = i % GRAINS_PER_LAYER, col = j % 6, row = Math.floor(j / 6); return { layer, j, col, row }; }

/** loose resting pile on the tank floor (two depth layers of 12): 16.8 cm between columns, 17.9 cm diagonally between rows */
export function restPos(i: number): [number, number, number] {
  const { layer, col, row } = grainIndex(i);
  return [-0.45 + col * 0.168 + (row ? 0.084 : 0) - (layer ? 0.03 : 0) + (hash(i, 2) - 0.5) * 0.012,
          0.098 + row * 0.158 + (hash(i, 3) - 0.5) * 0.006,
          (layer ? 0.108 : -0.108) + (hash(i, 4) - 0.5) * 0.03];
}
/** jammed pack under the tamper: staggered rows 10 cm apart (12.6 cm diagonally), 15.8 cm between columns: no room left */
export function jamPos(i: number): [number, number, number] {
  const { layer, col, row } = grainIndex(i);
  return [-0.44 + col * 0.158 + (row ? 0.08 : 0) - (layer ? 0.02 : 0) + (hash(i, 2) - 0.5) * 0.002,
          row ? 0.166 : 0.066,
          (layer ? 0.108 : -0.108) + (hash(i, 4) - 0.5) * 0.03];
}
/** locked arch around the doorway: two 2 x 2 clusters either side (12.6 cm apart both ways), a shoulder stone wedged on
 *  each inner column (outside the boot's 50 cm sole), and two arch stones resting on the lintel (y 0.605, bottom 0.543 >
 *  lintel top 0.5375); the doorway opening |x| < 0.1725 is left completely empty. */
export function lockPos(i: number): [number, number, number] {
  const { layer, col, row } = grainIndex(i), z = layer ? 0.112 : -0.112;
  if (col === 0) return [-0.441, row ? 0.190 : 0.064, z];
  if (col === 1) return [-0.315, row ? 0.190 : 0.064, z];
  if (col === 4) return [0.315, row ? 0.190 : 0.064, z];
  if (col === 5) return [0.441, row ? 0.190 : 0.064, z];
  if (col === 2) return row ? [-0.105, 0.605, z] : [-0.360, 0.332, z];
  return row ? [0.105, 0.605, z] : [0.360, 0.332, z];
}
/** is grain i one of the two arch stones (cols 2, 3 top row)? they rise through the doorway after the boot lifts */
export const isArchStone = (i: number) => { const { col, row } = grainIndex(i); return (col === 2 || col === 3) && row === 1; };
/** is grain i one of the two shoulder stones (cols 2, 3 bottom row)? they slide out from under the boot edge first */
export const isShoulderStone = (i: number) => { const { col, row } = grainIndex(i); return (col === 2 || col === 3) && row === 0; };
/** slid pile after the slow push: everything has moved to the right, 9.0 cm on the left tapering to 4.2 cm on the right */
export function flowPos(i: number): [number, number, number] {
  const r = restPos(i), u = clamp((r[0] + 0.45) / 0.9, -0.1, 1.05), shift = 0.086 - 0.042 * clamp(u, 0, 1);
  return [r[0] + shift, r[1] - 0.002, r[2]];
}
/** how far every grain slides right from its rest spot to its flowed spot (m) */
export const flowShift = (i: number) => flowPos(i)[0] - restPos(i)[0];

export type GrainNow = { x: number; y: number; z: number; r: number; k1: number; k2: number; k3: number };
/** state of grain i at frame F */
export function grainLocal(F: number, i: number): GrainNow {
  const { layer, col, row } = grainIndex(i), r = grainRadius(i);
  const rest = restPos(i), jam = jamPos(i), lock = lockPos(i), flow = flowPos(i);
  const k1 = ramp(F, TIMES.whackHit + 1, TIMES.whackHit + 12);
  // the 16 cluster grains lock in during the 11 frames the boot presses down; the 4 arch stones follow once it lifts
  const k2 = isArchStone(i) ? ramp(F, TIMES.archIn, TIMES.archOut) : ramp(F, TIMES.stampHit, TIMES.stampHit + 11);
  // shoulder stones slide sideways out past the boot edge first (497–507), then rise onto the cluster (499–512)
  const k2x = isShoulderStone(i) ? ramp(F, TIMES.stampHit, TIMES.stampHit + 10) : k2;
  const k2y = isShoulderStone(i) ? ramp(F, TIMES.stampHit + 2, TIMES.stampHit + 15) : k2;
  const delay = (row ? 2.5 : 0) + col * 0.45 + layer * 0.8;
  const k3 = smooth(clamp((F - TIMES.flowStart - delay) / 26));
  let x = mix(mix(mix(rest[0], jam[0], k1), lock[0], k2x), flow[0], k3);
  let y = mix(mix(mix(rest[1], jam[1], k1), lock[1], k2y), flow[1], k3);
  const z = rest[2];
  // the jammed pack quivers under pressure and after the whack; the locked clusters tremble under the boot
  const decay = Math.exp(-Math.max(0, F - TIMES.whackHit) / 11);
  const vib = (0.0065 * decay + (F >= TIMES.whackHit && F < TIMES.stampHit ? 0.0018 : 0)) * k1 * (1 - k2);
  x += vib * Math.sin(F * 2.6 + i * 1.7); y += vib * Math.cos(F * 3.1 + i * 0.9);
  const tremble = 0.0016 * Math.sin(F * 2.3 + i) * k2y * (1 - k3) * (isArchStone(i) ? 0 : 1);
  x += tremble;
  // grains roll over each other on the way to the slid pile
  const arc = Math.sin(Math.PI * k3);
  x += 0.028 * arc * (layer ? -0.6 : 0.6);
  y += 0.04 * arc * (row ? 1 : 0.55);
  return { x, y, z, r, k1, k2, k3 };
}

/** the WHACK tamper: a wide wooden plate with a handle, dropped hard on the grain pack; bottom of the plate in local y */
export function tamperState(F: number): { visible: boolean; bottom: number; speed: number } {
  if (F < TIMES.whackEnter || F > TIMES.whackExit) return { visible: false, bottom: 1.9, speed: 0 };
  let bottom: number;
  if (F < 428) bottom = 1.85;
  else if (F < TIMES.whackHit) { const t = (F - 428) / (TIMES.whackHit - 428); bottom = mix(1.85, 0.334, Math.pow(t, 2.2)); }
  else if (F <= TIMES.whackHoldEnd) {
    // impact on the top of the loose pile (0.334), then it presses the pack down 10 cm while the grains jam (440–462)
    bottom = 0.334 - 0.084 * ramp(F, 440, 452) - 0.010 * ramp(F, 452, 462) + 0.003 * Math.sin(F * 1.9) * (1 - ramp(F, 442, 447));
  } else bottom = mix(0.236, 1.75, Math.pow(clamp((F - TIMES.whackHoldEnd) / 14), 1.8));
  return { visible: true, bottom, speed: Math.abs(bottom - tamperState(F - 1).bottom) };
}

/** the STOMP boot: a red rubber sole with a heel and a shaft; bottom of the sole in local y */
export function stampState(F: number): { visible: boolean; bottom: number; speed: number } {
  if (F < TIMES.stampEnter || F > TIMES.stampExit) return { visible: false, bottom: 1.85, speed: 0 };
  let bottom: number;
  if (F < 489) bottom = 1.80;
  else if (F < TIMES.stampHit) { const t = (F - 489) / (TIMES.stampHit - 489); bottom = mix(1.80, 0.272, Math.pow(t, 2.0)); }
  else if (F <= TIMES.stampHoldEnd) bottom = 0.272 - 0.004 * ramp(F, 497, 501) + 0.003 * Math.sin(F * 2.2) * (1 - ramp(F, 497, 502));
  else bottom = mix(0.268, 1.79, Math.pow(clamp((F - TIMES.stampHoldEnd) / 12), 1.35));
  return { visible: true, bottom, speed: Math.abs(bottom - stampState(F - 1).bottom) };
}

/** the SLOW pusher: a coral plate entering from the left wall, creeping to the right (centre x, local) */
export const PUSHER = { x0: -0.70, x1: -0.50, halfT: 0.0275, halfD: 0.21, bottom: 0.045, top: 0.60 };
/** right face of the pusher plate (local x) while it is on screen, else null */
export const pusherFace = (F: number) => { const s = pusherState(F); return s.visible ? s.x + PUSHER.halfT : null; };
export function pusherState(F: number): { visible: boolean; x: number; speed: number } {
  if (F < TIMES.pushStart || F > TIMES.pushEnd) return { visible: false, x: PUSHER.x0, speed: 0 };
  const t = smooth(clamp((F - 554) / (594 - 554)));
  const x = mix(PUSHER.x0, PUSHER.x1, t);
  return { visible: true, x, speed: Math.abs(x - pusherState(F - 1).x) };
}

/** how bright the little doorway frame is (0.18 = chalk outline, 1 = lit up while the grains are locked around it) */
export function doorGlow(F: number): number {
  return 0.18 + 0.82 * ramp(F, TIMES.doorIn, TIMES.doorIn + 10) * (1 - ramp(F, TIMES.doorOut, TIMES.doorOut + 14));
}
