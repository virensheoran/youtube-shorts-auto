// Oobleck Pool · LAYOUT: numbers, marks, word clock, step plans and camera (pure functions only: no three.js scene, no browser).
// World units are metres unless a name ends in D (1 D = one head width = D_SCALE m).
// X = screen right, Y = world up, Z = towards the camera. The pool surface is y = SURF; the deck is 20 cm above it.
import type { StepPlan } from "../../kit/character/motion";
import { stepWalk } from "../../kit/character/motion";

export const FPS = 30, FRAMES = 900, WIDTH = 1080, HEIGHT = 1920;
export const D_SCALE = 0.5;
export const SURF = 0.22, DECK = 0.42;
/** local height of the deck top in the characters' D space (the chars group hangs at SURF) */
export const DECK_D = (DECK - SURF) / D_SCALE;
/** ankle height above a floor in D (kit stance convention) */
export const ANKLE_D = 0.034;

export const POOL = { x0: -2.75, x1: 2.75, z0: -1.1, z1: 1.85 };
export const POOL_CENTER: [number, number] = [0, (POOL.z0 + POOL.z1) / 2];

/** lifeguard tower on the back-right deck */
export const TOWER = { x: 1.95, z: -1.72, halfW: 0.68, halfD: 0.52, topY: 1.47 };
/** lifeguard seat and footrest (D space, origin at the pool surface) */
export const SEAT = { xD: TOWER.x / D_SCALE, zD: TOWER.z / D_SCALE, hipsY: 2.5, footY: 1.48, footDx: 0.22, footDzFwd: 0.36 };
/** world y of the top of the tower's footrest bar (the seated feet rest on it) */
export const FOOTREST_Y = SURF + (SEAT.footY - ANKLE_D) * D_SCALE;

/** the glass grain tank on the front-left deck (metres): 1.3 x 0.86 x 0.58, standing on a pedestal */
export const TANK = { x: -3.4, z: 2.1, w: 1.3, h: 0.86, d: 0.58 };
export const TANK_BOTTOM = 1.17;               // interior floor (world y, m)
export const TANK_PEDESTAL_TOP = 1.14;

/** where the lifeguard climbs down to the pool for his closer look (D space; local y=0 is the pool surface) */
export const GUARD = {
  xD: 2.86,                 // 1.43 m
  deckZ: 3.84,              // just behind the front rim in D space
  hipsDeckY: DECK_D + 1.21, // 1.61 D: hips while standing on the front deck
  deckFootR: [2.80, 3.84] as [number, number],
  deckFootL: [2.92, 3.84] as [number, number],
  poolFootR: [2.80, 3.10] as [number, number],
  poolFootL: [2.92, 2.72] as [number, number],
  // frames of the two steps
  stepR: [690, 699] as [number, number],
  stepL: [701, 710] as [number, number],
  settle: 714,
  sinkStart: 722,
  sinkWhistle: 800,         // surface reaches his mouth / whistle
  blow: [820, 834] as [number, number],
  plunge: [827, 846] as [number, number],
  sinkGone: 846,
};
/** frames after which the lifeguard is under the surface (his hat is on the surface from here on) */
export const HAT_FROM = GUARD.sinkGone;

// ---------- step plans (D space; z is the pool's cross axis) ----------
/** hook run: 8 quick steps from the left side of the pool to just right of centre. f0 = -8 so frame 0 is already mid-stride. */
export const RUN: StepPlan = { f0: -8, origin: [-4.1, 0.82], heading: Math.PI / 2, L: 0.74, width: 0.16, steps: 8, height: 1.21, drop: 0.14 };
export const RUN_END = Math.ceil(RUN.f0 + RUN.steps * 10.6);
/** deep-end sprint: 3 quick steps, a hop-spin and a stomp on "stomped" (f602..f634 run, f634..648 hop & slam) */
export const SPRINT: StepPlan = { f0: 602, origin: [-3.9, 0.62], heading: Math.PI / 2, L: 0.7, width: 0.16, steps: 3, height: 1.21, drop: 0.14 };
export const SPRINT_END = SPRINT.f0 + Math.ceil(SPRINT.steps * 10.6);
export const SPIN: [number, number] = [618, 633];
export const STOMP_HOP: [number, number] = [SPRINT_END, 648];
export const STOMP_HIT = STOMP_HOP[1];
/** hero's fixed marks after the run (D) */
export const HERO = { xD: RUN.origin[0] + (RUN.steps - 1) * RUN.L + 0.14, zD: RUN.origin[1] };
export function runState(F: number) {
  return stepWalk(RUN, F);
}
/** step schedule; frozen at SPRINT_END for the camera (the hero hops and stomps on the spot there) */
export function sprintState(F: number) {
  return stepWalk(SPRINT, Math.min(F, SPRINT_END));
}
/** where the sprint's own steps leave the feet when the run ends (D): the hop blends from here to the stomp stance */
const SPRINT_END_W = stepWalk(SPRINT, SPRINT_END);
export const SPRINT_END_FEET = {
  R: [SPRINT_END_W.footR.p[0], SPRINT_END_W.footR.p[2]] as [number, number],
  L: [SPRINT_END_W.footL.p[0], SPRINT_END_W.footL.p[2]] as [number, number],
};
/** centre of the hero at the stomp (D) */
export const STOMP_AT: [number, number] = [SPRINT_END_W.hips[0], SPRINT_END_W.hips[2]];
/** planted feet of the stomp (D): a wide, even power stance about STOMP_AT (right foot on screen left, left foot on screen right) */
export const STOMP_FEET = {
  R: [STOMP_AT[0] - 0.27, STOMP_AT[1] + 0.05] as [number, number],
  L: [STOMP_AT[0] + 0.27, STOMP_AT[1] + 0.05] as [number, number],
};
/** hip X/Z in metres at frame F for a step plan */
export function midXZ(st: { hips: [number, number, number] }, _F = 0): [number, number] {
  return [st.hips[0] * D_SCALE, st.hips[2] * D_SCALE];
}
export const HERO_END_X = midXZ(runState(RUN_END))[0];
export const HERO_STOMP_X = STOMP_AT[0] * D_SCALE;
export const HERO_STOMP_ZD = STOMP_AT[1];
export const REPRISE = 860;            // last 40 frames: the hook runs again and joins f0

// ---------- word clock (frames at 30 fps): the single source for captions, acting and sound cues ----------
type RowSpec = { id: string; words: string; f0s: number[] };
const ROWS: RowSpec[] = [
  { id: "hook", words: "He ran straight across a swimming pool without getting wet.", f0s: [0, 7, 14, 21, 28, 36, 44, 52, 59, 67] },
  { id: "context-a", words: "You see, the pool wasn't water.", f0s: [81, 88, 95, 101, 107, 113] },
  { id: "context-b", words: "It was cornstarch and water.", f0s: [126, 133, 140, 147, 154] },
  { id: "mocker-laugh", words: "The lifeguard laughed.", f0s: [169, 176, 183] },
  { id: "mocker-line", words: "\"You'll sink like a spoon!\"", f0s: [195, 202, 210, 218, 226] },
  { id: "bow", words: "So he stopped to take a bow.", f0s: [243, 250, 257, 264, 271, 278, 285] },
  { id: "soup", words: "And the pool turned into soup.", f0s: [300, 307, 314, 321, 328, 335] },
  { id: "question", words: "But why could he run on it?", f0s: [358, 365, 372, 379, 386, 393, 400] },
  { id: "mech-jam", words: "Whack cornstarch water hard, and the grains jam together.", f0s: [417, 424, 432, 439, 446, 453, 460, 467, 474] },
  { id: "mech-lock", words: "Stomp, and they lock like a crowded doorway.", f0s: [490, 497, 504, 511, 518, 525, 532, 539] },
  { id: "mech-flow", words: "Push slowly, and they slide away.", f0s: [552, 559, 566, 573, 580, 587] },
  { id: "climax", words: "So he sprinted, spun, and stomped across the deep end.", f0s: [602, 609, 616, 623, 630, 645, 652, 659, 666, 673] },
  { id: "look", words: "The lifeguard stepped in for a closer look.", f0s: [684, 691, 698, 705, 712, 719, 726, 733] },
  { id: "end-a", words: "The pool swallowed him up to his whistle.", f0s: [748, 755, 762, 769, 776, 783, 790, 797] },
  { id: "end-b", words: "He blew it once, and sank.", f0s: [813, 820, 827, 834, 841, 848] },
];
export type Word = { t: string; f0: number; f1: number };
export const LINES: { id: string; words: Word[] }[] = ROWS.map((r) => {
  const toks = r.words.split(" ");
  if (toks.length !== r.f0s.length) throw new Error(`layout: row ${r.id} has ${toks.length} words but ${r.f0s.length} f0s`);
  return { id: r.id, words: toks.map((t, i) => ({ t, f0: r.f0s[i], f1: r.f0s[i + 1] ?? r.f0s[i] + 7 })) };
});
export const ALL_WORDS: Word[] = LINES.flatMap((l) => l.words);
export const WORD_COUNT = ALL_WORDS.length;
export const LIFEGUARD_LINE_WORDS: Word[] = LINES.find((l) => l.id === "mocker-line")!.words;
export const LAST_WORD_END = ALL_WORDS[ALL_WORDS.length - 1].f1;
export const WORD = (s: string) => ALL_WORDS.find((w) => w.t.toLowerCase().replace(/[^a-z']/g, "") === s)!;

/** the single word on screen at frame F (one white word, hard change on every word; never empty).
 *  The last word is held through the pause; the 40-frame reprise replays the hook's first words so the loop is covered too. */
export function captionAt(F: number): Word | null {
  if (F < 0) return null;
  if (F >= REPRISE) return captionAt(F - REPRISE);
  for (let r = 0; r < LINES.length; r++) {
    const ws = LINES[r].words, endHold = r + 1 < LINES.length ? LINES[r + 1].words[0].f0 : REPRISE;
    if (F >= ws[0].f0 && F < endHold) {
      for (let i = 0; i < ws.length; i++) {
        const last = i === ws.length - 1, f1 = last ? endHold : ws[i].f1;
        if (F >= ws[i].f0 && F < f1) return ws[i];
      }
      return ws[ws.length - 1];
    }
  }
  return null;
}
export const SENTENCE_TEXT = ROWS.map((r) => r.words);

// ---------- shots and camera (ONE pure camera function; hard cuts only, all inside the pool deck) ----------
export const CUTS = [52, 126, 166, 237, 300, 358, 420, 490, 552, 602, 684, 748, 860];
export type ShotId = "hook_run" | "wide_reveal" | "oobleck_macro" | "guard_laugh" | "bow_sink" | "soup_sink" | "why_shrug" | "grain_whack" | "grain_lock" | "grain_flow" | "sprint_stomp" | "guard_steps" | "whistle_sink" | "loop_reprise";
export const SHOTS: { id: ShotId; a: number; b: number }[] = [
  { id: "hook_run", a: 0, b: 52 },
  { id: "wide_reveal", a: 52, b: 126 },
  { id: "oobleck_macro", a: 126, b: 166 },
  { id: "guard_laugh", a: 166, b: 237 },
  { id: "bow_sink", a: 237, b: 300 },
  { id: "soup_sink", a: 300, b: 358 },
  { id: "why_shrug", a: 358, b: 420 },
  { id: "grain_whack", a: 420, b: 490 },
  { id: "grain_lock", a: 490, b: 552 },
  { id: "grain_flow", a: 552, b: 602 },
  { id: "sprint_stomp", a: 602, b: 684 },
  { id: "guard_steps", a: 684, b: 748 },
  { id: "whistle_sink", a: 748, b: 860 },
  { id: "loop_reprise", a: 860, b: 900 },
];
export function shotAt(F: number) {
  for (let i = SHOTS.length - 1; i >= 0; i--) if (F >= SHOTS[i].a) return { ...SHOTS[i], i };
  return { ...SHOTS[0], i: 0 };
}
export function shotIndexAt(F: number) {
  let i = 0;
  while (i < CUTS.length && F >= CUTS[i]) i++;
  return i;
}
export type V3m = [number, number, number];
export type CamFrame = { pos: V3m; target: V3m; fov: number; roll: number };
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const sstep = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mix3 = (a: V3m, b: V3m, t: number): V3m => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const bell = (x: number, c: number, w: number) => Math.exp(-((x - c) * (x - c)) / (2 * w * w));

/** the hook camera: close tracking shot of the runner (also reused by the 40-frame reprise at the end) */
function hookCam(p: number, denom: number): CamFrame {
  const h = runState(p).hips, hx = h[0] * D_SCALE, hz = h[2] * D_SCALE, t = clamp01(p / denom), e = sstep(t);
  return { pos: [hx * 0.82 + 0.28, 1.38 - 0.05 * e, hz + 2.85 - 0.15 * e], target: [hx * 0.92 + 0.10, 1.1, hz], fov: 85 - 3 * e, roll: 1.0 * Math.sin(Math.PI * t) };
}
function sprintCam(F: number): CamFrame {
  const a = SHOTS[10].a, b = SHOTS[10].b, h = sprintState(F).hips, hx = h[0] * D_SCALE, hz = h[2] * D_SCALE;
  const t = clamp01((F - a) / (b - 1 - a)), e = sstep(t), hit = bell(F, STOMP_HIT + 1, 4.5);
  return {
    pos: [hx * 0.82 + 0.30, 1.52 - 0.05 * e, hz + 3.55 - 0.25 * e - 0.10 * hit],
    target: [hx * 0.90 + 0.05, 1.14, hz],
    fov: 85 - 3 * e - 3 * hit,
    roll: 1.2 * Math.sin(Math.PI * t) + 1.5 * hit,
  };
}

export function poolCam(F: number): CamFrame {
  const i = shotIndexAt(F), s = SHOTS[i];
  if (i === 13) return hookCam((F - REPRISE) % (FRAMES - REPRISE), 51);   // 40-frame loop: frame 900 lands exactly on frame 0
  const t = clamp01((F - s.a) / (s.b - 1 - s.a));
  const e = sstep(t), arc = Math.sin(Math.PI * t);
  switch (s.id) {
    case "hook_run": return hookCam(F, 51);
    case "wide_reveal":
      return { pos: [mix(0.88, 0.5, e), mix(1.95, 1.6, e), mix(6.35, 5.2, e)], target: [0.02 + 0.04 * e, 1.2 + 0.02 * e, -0.6], fov: 88 - 4 * e, roll: 0.8 * arc };
    case "oobleck_macro":
      return { pos: mix3([1.55, 1.02, 2.95], [1.0, 0.86, 2.5], e), target: [mix(0.25, 0.38, e), mix(0.42, 0.34, e), 0.45], fov: 78 + 4 * e, roll: -1.5 * arc };
    case "guard_laugh":
      return { pos: mix3([1.05, 2.16, 1.95], [1.38, 2.06, 1.5], e), target: [mix(1.88, 1.9, e), mix(2.02, 2.05, e), -1.55], fov: 82 - 4 * e, roll: 1.2 * arc };
    case "bow_sink":
      return { pos: mix3([1.28, 1.4, 3.2], [1.03, 1.22, 2.75], e), target: [0.61, mix(1.02, 0.78, e), 0.41], fov: 82 - 4 * e, roll: -1.4 * arc };
    case "soup_sink":
      return { pos: mix3([-0.55, 1.45, 3.1], [-0.27, 1.33, 2.8], e), target: [0.59, mix(0.82, 0.68, e), 0.41], fov: 82 - 4 * e, roll: 1.4 * arc };
    case "why_shrug":
      return { pos: mix3([1.95, 1.46, 2.55], [1.73, 1.39, 2.15], e), target: [0.61 + 0.03 * e, mix(0.70, 0.62, e), 0.41], fov: 80 - 6 * e, roll: -1.2 * arc };
    case "grain_whack":
      return { pos: mix3([-2.95, 1.88, 3.95], [-2.70, 1.72, 3.4], e), target: [mix(-3.38, -3.40, e), 1.58, TANK.z], fov: 78 - 4 * e, roll: 1.2 * arc };
    case "grain_lock":
      return { pos: mix3([-4.30, 1.90, 3.25], [-3.85, 1.76, 3.0], e), target: [mix(-3.40, -3.35, e), 1.56, TANK.z], fov: 78 - 4 * e, roll: -1.5 * arc };
    case "grain_flow":
      return { pos: mix3([-1.95, 1.78, 3.0], [-2.20, 1.68, 3.2], e), target: [TANK.x, 1.55, TANK.z], fov: 80 + 4 * e, roll: 1.0 * arc };
    case "sprint_stomp": return sprintCam(F);
    case "guard_steps":
      return { pos: mix3([-1.12, 1.76, 5.55], [-0.72, 1.54, 5.05], e), target: [mix(0.16, 0.34, e), mix(1.08, 0.98, e), 1.30], fov: 92 - 4 * e, roll: 1.0 * arc };
    case "whistle_sink":
      return { pos: mix3([2.35, 1.45, 3.35], [2.05, 1.30, 3.55], e), target: [1.42, mix(1.04, 0.58, e), 1.25], fov: 82 - 6 * e, roll: -1.0 * arc };
  }
}

export const cameraAt = (F: number) => poolCam(F);
