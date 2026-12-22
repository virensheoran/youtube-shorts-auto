// Oobleck Pool · ACTING: the pose of each character as a PURE function of the frame (no scene, no browser).
// Everything is in D (head widths) in the space of the characters' group, which hangs at the pool surface (y = 0).
// The pool surface hides whatever goes below y = 0 — that is how the sinking trick works.
import * as THREE from "three";
import { local, solvePose, DIM, type Pose3, type V3, type Face, type Foot } from "../../kit/character/skeleton";
import { stepWalk, talk, blinkAt, faceChange, ramp, smooth, mix, mix3, clamp, type Word } from "../../kit/character/motion";
import {
  PIP, MARLOW, PIP_FACE, PIP_RUN, PIP_SMUG, PIP_OOPS, PIP_SHRUG, PIP_WATCH, PIP_CHEER,
  MARLOW_SMUG, MARLOW_LAUGH, MARLOW_TAUNT, MARLOW_SHOCK, MARLOW_WORRY, MARLOW_WHISTLE, MARLOW_PANIC,
} from "./cast";
import {
  RUN, RUN_END, SPRINT, SPRINT_END, SPRINT_END_FEET, SPIN, STOMP_HIT, STOMP_FEET, HERO, SEAT, GUARD, REPRISE, DECK_D, ANKLE_D, LIFEGUARD_LINE_WORDS, SURF, D_SCALE,
} from "./layout";

/** offset in the character's own frame (right, up, front) → group space, around the origin */
const dl = (turn: number, right: number, up: number, front: number): V3 => local([0, 0, 0], turn, right, up, front);
const bump = (F: number, c: number, w: number) => Math.exp(-((F - c) * (F - c)) / (2 * w * w));

// ---------- resting stance: weight on one leg, the free foot open on its toe ----------
type Stance = {
  at: [number, number]; y?: number; feetAt?: [number, number]; footBase?: number; turn: number; weight?: 1 | -1; open?: number;
  lean?: [number, number]; bend?: [number, number]; head?: Pose3["head"];
  handR?: V3; handL?: V3; handRAt?: V3; handLAt?: V3; elbowR?: V3; elbowL?: V3;
  footRAt?: Foot; footLAt?: Foot; face: Face;
};
const FREE_TOE = 0.45, FREE_TOE_LIFT = DIM.foot * Math.sin(FREE_TOE);
function stance(o: Stance): Pose3 {
  const g = o.turn, w = o.weight ?? 1, fy = o.footBase ?? ANKLE_D;
  const c: V3 = [o.at[0], o.y ?? 1.21, o.at[1]];
  const fa = o.feetAt ?? o.at, floor: V3 = [fa[0], fy, fa[1]];
  const support: Foot = { p: local(floor, g, 0.3 * w, 0, 0), heading: g - 0.55 * w };
  const free: Foot = { p: local(floor, g, -(0.36 + (o.open ?? 0)) * w, FREE_TOE_LIFT, 0.22), heading: g + 0.55 * w, toe: FREE_TOE };
  const kneeA = dl(g, 0.9 * w, 0, 0.45), kneeB = dl(g, -0.25 * w, 0, 1);
  return {
    hips: c, turn: g, lean: o.lean, bend: o.bend, head: o.head,
    footR: o.footRAt ?? (w > 0 ? support : free), footL: o.footLAt ?? (w > 0 ? free : support),
    kneePoleR: w > 0 ? kneeA : kneeB, kneePoleL: w > 0 ? kneeB : kneeA,
    handR: o.handRAt ?? o.handR ?? local(c, g, 0.46, 0.34, 0.16), handL: o.handLAt ?? o.handL ?? local(c, g, -0.46, 0.34, 0.16),
    elbowPoleR: o.elbowR ?? dl(g, 1, -0.3, -0.4), elbowPoleL: o.elbowL ?? dl(g, -1, -0.3, -0.4), face: o.face,
  };
}

/** the face with the mouth of the word being said (only Marlow's own line ever drives it) */
const speaking = (base: Face, f: number, words: Word[]): Face => { const s = talk(f, words); return s.talking ? { ...base, mouth: "talk", talk: s.mouth, mouthScale: 1.05 } : base; };
const withBlink = (face: Face, f: number, when: number[]): Face => ({ ...face, blink: Math.max(face.blink ?? 0, blinkAt(f, when)) });

// =====================================================================================================
// PIP · the hero
// =====================================================================================================
const P_TURN = 0.14;
const P_AT: [number, number] = [HERO.xD, HERO.zD];
const STOMP_CENTER: [number, number] = [(STOMP_FEET.R[0] + STOMP_FEET.L[0]) / 2, (STOMP_FEET.R[1] + STOMP_FEET.L[1]) / 2];
/** chest depth in D (hips y = 1.21 - 2.10 = -0.89): the surface sits at his armpits */
export const SOUP_DEPTH = 2.10;
/** how far Pip is sunk below the pool surface at frame F (D): 0 until the bow ends, 2.10 (chest) by "soup" */
export function pipSink(F: number): number {
  if (F < 286) return 0;
  return SOUP_DEPTH * ramp(F, 286, 352);
}

/** the hook run (also replayed in the last 40 frames): strong forward lean, pumping arms, gritted grin */
function pipRunPose(F: number, p: number, leanK = 1): Pose3 {
  const w = stepWalk(RUN, p), e = w.env, turn = 0.96, sw = w.forwardR;
  const handR = local(w.hips, turn, 0.42, 0.34 + 0.18 * Math.max(0, sw), 0.12 - 0.60 * sw);
  const handL = local(w.hips, turn, -0.42, 0.34 + 0.18 * Math.max(0, -sw), 0.12 + 0.60 * sw);
  const face = withBlink(PIP_RUN, F, [24, 62]);
  return {
    hips: w.hips, turn, lean: [(0.16 + 0.13 * e) * leanK, 0.05], bend: [0.02, 0], head: { tilt: 0.04 + 0.03 * Math.sin(w.phi), dy: -0.02 * e },
    footR: w.footR, footL: w.footL, handR, handL,
    elbowPoleR: dl(turn, 1, -0.25, -0.45), elbowPoleL: dl(turn, -1, -0.25, -0.45), kneePoleR: dl(turn, 0.2, 0, 1), kneePoleL: dl(turn, -0.2, 0, 1), face,
  };
}

/** idle at the hero mark, the showman bow, the soup, the chest-deep shrug (F 77..601) */
function pipPoolPose(F: number): Pose3 {
  const sink = pipSink(F);
  const bow = ramp(F, 256, 271) * (1 - ramp(F, 286, 300));          // deep bow lands on "bow" (f271)
  const worried = ramp(F, 286, 300);                                // notices the pool, straightens up
  const out = ramp(F, 300, 332);                                    // arms come out of the rising soup
  const sh = ramp(F, 362, 376);                                     // the shrug, held to the cut
  const hopK = Math.pow(Math.sin(Math.PI * clamp((F - 382) / 18)), 2); // a hopeful little hop on "run"
  const bounce = 0.11 * hopK;
  const turn = mix(P_TURN, 0.05, bow) + 0.10 * bow * (1 - worried);
  const c: V3 = [P_AT[0] - 0.04 * bow, 1.21 - sink + bounce, P_AT[1] - 0.11 * bow];

  // arms: hips → bow flourish → out at the surface → palms-up shrug
  const hipR = local(c, turn, 0.46, 0.40, 0.14), hipL = local(c, turn, -0.46, 0.40, 0.14);
  const bowR = local(c, turn, -0.24, 0.30, 0.42), bowL = local(c, turn, -0.98, 0.66, -0.04);
  const surfBase: V3 = [c[0], 0.03 + bounce, c[2]];   // arms that come out of the soup are measured from the SURFACE, not from the sunk hips
  const outBase: V3 = [c[0], mix(c[1] + 0.62, 0.03 + bounce, ramp(sink, 0.15, 1.35)), c[2]]; // ... once the shoulders have sunk
  const outR = local(outBase, turn, 0.84, 0.26 + 0.16 * out + 0.05 * Math.sin(F * 0.3) * out, 0.22);
  const outL = local(outBase, turn, -0.84, 0.26 + 0.16 * out - 0.05 * Math.sin(F * 0.3) * out, 0.22);
  const shrugR = local(surfBase, turn, 0.80, 0.34 + 0.28 * sh, 0.26), shrugL = local(surfBase, turn, -0.80, 0.34 + 0.28 * sh, 0.26);
  const kR = mix3(hipR, bowR, bow), kL = mix3(hipL, bowL, bow);
  const handR = mix3(mix3(kR, outR, worried), shrugR, sh);
  const handL = mix3(mix3(kL, outL, worried), shrugL, sh);
  const elbowR = mix3(mix3(mix3(dl(turn, 1.0, 0.15, -0.55), dl(turn, 0.9, 0.25, -0.5), bow), dl(turn, 1.0, -0.45, -0.2), worried), dl(turn, 0.9, -0.55, -0.15), sh);
  const elbowL = mix3(mix3(dl(turn, -1.0, 0.15, -0.55), dl(turn, -1.0, 0.0, -0.45), bow), dl(turn, -1.0, -0.45, -0.2), worried);

  // face: curious calm → smug (the idea of a bow) → shocked (the pool) → wavy-mouthed worry/shrug
  let face: Face = PIP_FACE;
  face = faceChange(face, PIP_SMUG, ramp(F, 238, 248));
  face = faceChange(face, PIP_OOPS, ramp(F, 284, 297));
  face = faceChange(face, PIP_SHRUG, ramp(F, 303, 317));
  face = withBlink(face, F, [90, 118, 151, 230, 298, 336, 374, 410]);

  // head: idle look-around, drop into the bow, worried tilt, shrug tilt and wobble
  const lookDown = ramp(F, 126, 136) * (1 - ramp(F, 156, 166));
  const idleTurn = 0.11 * Math.sin(F * 0.055 + 0.4);
  const head: Pose3["head"] = {
    turn: mix(idleTurn, 0.2, bow),
    tilt: 0.03 * Math.sin(F * 0.07) + 0.05 * bow + 0.07 * worried * (1 - sh) + sh * (0.11 + 0.03 * Math.sin(F * 0.33)) - lookDown * 0.05,
    dy: 0.012 * Math.sin(F * 0.16) + 0.07 * bow + lookDown * 0.03 + sh * 0.03 - 0.01 * bounce,
  };
  const lean: [number, number] = [
    0.02 * sh - 0.03 * bow,
    mix(mix(mix(-0.05, 0.80 * bow, 1), 0.04, worried) + 0.03 * Math.sin(F * 0.16), 0.08 * sh, sh),
  ];
  // when bowing, the torso pitches towards the camera and the hips sit back a little
  return stance({
    at: P_AT, y: c[1], feetAt: P_AT, footBase: ANKLE_D - sink + 0.10 * hopK, turn, weight: 1, open: 0.05 + 0.05 * sh, lean,
    bend: [0.02 * Math.sin(F * 0.16), 0.16 * bow], head,
    handRAt: handR, handLAt: handL, elbowR, elbowL, face,
    // hips shifted by the bow / bounce are passed through the stance's y only; patch x/z below
  });
}

/** F 77..601 wrapper: fixes the hips x/z shift of the bow and the idle */
function pipPool(F: number): Pose3 {
  const p = pipPoolPose(F);
  const bow = ramp(F, 256, 271) * (1 - ramp(F, 286, 300));
  p.hips = [P_AT[0] - 0.04 * bow, p.hips[1], P_AT[1] - 0.11 * bow];
  return p;
}

/** the deep-end sprint, hop-spin and stomp (F 602..683) */
export const HERO_JUMP_H = 0.50;     // hop apex in D (0.25 m)
function pipSprintPose(F: number): Pose3 {
  if (F < SPRINT_END) {
    const w = stepWalk(SPRINT, F), e = w.env, turn = 0.92, sw = w.forwardR;
    const handR = local(w.hips, turn, 0.42, 0.34 + 0.20 * Math.max(0, sw), 0.12 - 0.62 * sw);
    const handL = local(w.hips, turn, -0.42, 0.34 + 0.20 * Math.max(0, -sw), 0.12 + 0.62 * sw);
    return {
      hips: w.hips, turn, lean: [0.19 + 0.15 * e, 0.05], bend: [0.02, 0], head: { tilt: 0.04 + 0.03 * Math.sin(w.phi), dy: -0.02 * e },
      footR: w.footR, footL: w.footL, handR, handL,
      elbowPoleR: dl(turn, 1, -0.25, -0.45), elbowPoleL: dl(turn, -1, -0.25, -0.45), kneePoleR: dl(turn, 0.2, 0, 1), kneePoleL: dl(turn, -0.2, 0, 1),
      face: withBlink(PIP_RUN, F, [606, 614]),
    };
  }
  // hop 634..648, slam at 648, settle into a proud fists-on-hips stance
  const t = clamp((F - SPRINT_END) / (STOMP_HIT - SPRINT_END));
  const air = HERO_JUMP_H * Math.sin(Math.PI * Math.pow(t, 0.92));
  const a = air / HERO_JUMP_H;                            // 0..1..0
  const post = F - STOMP_HIT;
  const sq = post >= 0 ? Math.exp(-post / 4.5) * Math.cos(post * 0.85) : 0;
  const armT = smooth(clamp((F - 641) / (STOMP_HIT - 641)));   // arms: overhead → slammed down (at 648)
  const settle = ramp(F, 652, 666);
  const turn = mix(0.55, 0.14, settle);
  const c: V3 = [STOMP_CENTER[0], 1.21 + air - 0.27 * Math.max(0, sq), STOMP_CENTER[1]];
  const upR = local([c[0], 1.21, c[2]], turn, 0.42, 1.64, 0.10), upL = local([c[0], 1.21, c[2]], turn, -0.42, 1.64, 0.10);
  const lowR = local(c, turn, 0.50, 0.10, 0.40), lowL = local(c, turn, -0.50, 0.10, 0.40);
  const restR = local(c, turn, 0.48, 0.40, 0.14), restL = local(c, turn, -0.48, 0.40, 0.14);
  const handR = mix3(mix3(upR, lowR, armT), restR, settle), handL = mix3(mix3(upL, lowL, armT), restL, settle);
  // feet: the last running stride gathers in the air onto the wide stomp stance; both land flat on the hit
  const gather = smooth(clamp((F - SPRINT_END) / 9));
  const fr: [number, number] = [mix(SPRINT_END_FEET.R[0], STOMP_FEET.R[0], gather), mix(SPRINT_END_FEET.R[1], STOMP_FEET.R[1], gather)];
  const fl: [number, number] = [mix(SPRINT_END_FEET.L[0], STOMP_FEET.L[0], gather), mix(SPRINT_END_FEET.L[1], STOMP_FEET.L[1], gather)];
  const footR: Foot = { p: [fr[0], ANKLE_D + 0.30 * a, fr[1]], heading: mix(1.17, -0.24, gather), toe: 0.30 * a };
  const footL: Foot = { p: [fl[0], ANKLE_D + 0.30 * a, fl[1]], heading: mix(1.97, 0.24, gather), toe: 0.30 * a };
  const face = withBlink(faceChange(PIP_RUN, PIP_CHEER, ramp(F, 636, 645)), F, [668, 700]);
  return {
    hips: c, turn, lean: [mix(0.03, 0.14, armT) * (1 - settle) - 0.02 * settle, mix(-0.08, 0.22, armT) * (1 - settle) - 0.04 * settle + 0.02 * Math.sin(F * 0.2) * settle],
    bend: [0, 0.14 * armT * (1 - settle)], head: { tilt: -0.07 * a + (0.05 * armT + 0.03 * settle), dy: 0.03 * armT * (1 - settle) + 0.012 * Math.sin(F * 0.2) * settle },
    footR, footL, handR, handL,
    elbowPoleR: mix3(dl(turn, 1, 0.2, -0.2), dl(turn, 1, 0.15, -0.55), settle), elbowPoleL: mix3(dl(turn, -1, 0.2, -0.2), dl(turn, -1, 0.15, -0.55), settle),
    kneePoleR: dl(turn, 0.55, 0.1, 0.9), kneePoleL: dl(turn, -0.55, 0.1, 0.9), face,
  };
}

/** F 684..859: watching the lifeguard from the left of the pool */
function pipWatchPose(F: number): Pose3 {
  const turn = 0.40;
  const point = ramp(F, 752, 762);
  const c: V3 = [STOMP_CENTER[0], 1.21, STOMP_CENTER[1]];
  const restR = local(c, turn, 0.48, 0.40, 0.14), pointR = local(c, turn, 0.98, 0.72 + 0.04 * Math.sin(F * 0.6) * point, 0.34);
  const face = withBlink(faceChange(PIP_WATCH, PIP_CHEER, ramp(F, 754, 764)), F, [712, 790]);
  return stance({
    at: STOMP_CENTER, turn, weight: -1, open: 0.02, lean: [0.02, -0.03], bend: [0, 0],
    head: { turn: 0.18, tilt: 0.04 + 0.08 * point, dy: 0.012 * Math.sin(F * 0.2) },
    handRAt: mix3(restR, pointR, point), handL: local(c, turn, -0.48, 0.40, 0.14),
    elbowR: dl(turn, 1, 0.15, -0.55), elbowL: dl(turn, -1, 0.15, -0.55), face,
  });
}

/** full body spin of the hero card during the sprint (rad): 0 → 2π over SPIN, 0 elsewhere */
export function pipSpin(F: number): number {
  if (F < SPIN[0] || F > SPIN[1]) return 0;
  return 2 * Math.PI * smooth((F - SPIN[0]) / (SPIN[1] - SPIN[0]));
}

export function pipPose(F: number): Pose3 {
  if (F >= REPRISE) return pipRunPose(F, F - REPRISE);
  if (F < RUN_END) return pipRunPose(F, F);
  if (F < 602) return pipPool(F);
  if (F < 684) return pipSprintPose(F);
  return pipWatchPose(F);
}

// =====================================================================================================
// MARLOW · the lifeguard
// =====================================================================================================
const M_TURN = 0.16;
const G_TURN = 0.16;
const GX = GUARD.xD;
const DECK_ANKLE = DECK_D + ANKLE_D;         // 0.434 D: ankle on the front deck
const POOL_ANKLE = ANKLE_D;                  // 0.034 D: ankle on the pool surface
/** seated feet (D): ankles on the footrest bar of the tower */
const SEAT_FOOT_Z = SEAT.zD + SEAT.footDzFwd;
/** world y of the footrest top (m) */
export const FOOTREST_TOP_Y = SURF + (SEAT.footY - ANKLE_D) * D_SCALE;

/** seated on the tower (F < 684): smug idle → laugh → taunt on his line → shock as the pool turns → scratch his head */
function marlowSeatedPose(F: number): Pose3 {
  const t = M_TURN, c0: V3 = [SEAT.xD, SEAT.hipsY + 0.018 * Math.sin(F * 0.14), SEAT.zD];
  const laugh = ramp(F, 170, 180) * (1 - ramp(F, 192, 199));
  const taunt = ramp(F, 190, 198) * (1 - ramp(F, 235, 246));
  const shock = ramp(F, 305, 316) * (1 - ramp(F, 352, 366));
  const scratch = ramp(F, 359, 372) * (1 - ramp(F, 412, 422));
  const jig = Math.sin(F * 0.85) * laugh;
  // torso: recline a little, rock with the laugh, lunge forward when taunting, freeze and lean in at the shock
  const lean: [number, number] = [-0.02 - 0.03 * shock + 0.02 * scratch, -0.06 - 0.08 * laugh + 0.03 * jig + 0.10 * taunt + 0.20 * shock - 0.02 * scratch];
  const bend: [number, number] = [0.05 * jig + 0.03 * Math.sin(F * 0.14), 0.03 * shock];
  const c: V3 = [c0[0], c0[1] + 0.02 * Math.abs(jig), c0[2]];

  const kneeR = local(c, t, 0.42, 0.22, 0.50), kneeL = local(c, t, -0.42, 0.22, 0.50);
  const slapR = local(c, t, 0.42, 0.25 + 0.28 * Math.pow(Math.abs(Math.sin(F * 0.85)), 1.6), 0.50);
  const bellyL = local(c, t, -0.10, 0.44, 0.40);
  const dip = ramp(F, 225, 231) * (1 - ramp(F, 236, 244));
  const pointR = local(c, t, 1.06 + 0.05 * Math.sin((F - 196) * 0.8), 0.72 + 0.08 * Math.sin((F - 196) * 0.8 + 1.0) - 0.42 * dip, 0.58);
  const gripR = local(c, t, 0.58, 0.06, 0.14), gripL = local(c, t, -0.58, 0.06, 0.14);
  const scratchR = local(c, t, 0.46 + 0.07 * Math.sin(F * 1.15) * scratch, 1.84 + 0.035 * Math.cos(F * 1.15) * scratch, 0.24);

  let handR = mix3(kneeR, slapR, laugh);
  handR = mix3(handR, pointR, taunt);
  handR = mix3(handR, gripR, shock);
  handR = mix3(handR, scratchR, scratch);
  let handL = mix3(kneeL, bellyL, laugh);
  handL = mix3(handL, gripL, shock);

  // faces
  let face = MARLOW_SMUG;
  face = faceChange(face, MARLOW_LAUGH, ramp(F, 168, 177));
  face = faceChange(face, MARLOW_TAUNT, ramp(F, 191, 199));
  face = faceChange(face, MARLOW_SMUG, ramp(F, 236, 246));
  face = faceChange(face, MARLOW_SHOCK, ramp(F, 303, 313));
  face = faceChange(face, MARLOW_WORRY, ramp(F, 350, 363));
  face = faceChange(face, MARLOW_SMUG, ramp(F, 414, 424));
  if (F < 236) face = speaking(F < 196 ? MARLOW_LAUGH : MARLOW_TAUNT, F, LIFEGUARD_LINE_WORDS);
  face = withBlink(face, F, [58, 132, 160, 250, 330, 392, 450, 520, 600, 650]);

  return {
    hips: c, turn: t, lean, bend,
    head: { tilt: -0.04 + 0.11 * jig + 0.12 * taunt - 0.05 * shock - 0.06 * scratch, dy: 0.018 * Math.sin(F * 0.14) + 0.035 * laugh + 0.03 * jig + 0.04 * shock, turn: 0.10 - 0.12 * taunt + 0.05 * scratch },
    footR: { p: [SEAT.xD + SEAT.footDx, SEAT.footY, SEAT_FOOT_Z], heading: 0.12, toe: 0 }, footL: { p: [SEAT.xD - SEAT.footDx, SEAT.footY, SEAT_FOOT_Z], heading: -0.12, toe: 0 },
    kneePoleR: dl(t, 0.42, 0.25, 1), kneePoleL: dl(t, -0.42, 0.25, 1),
    handR, handL,
    elbowPoleR: mix3(mix3(dl(t, 1, -0.2, -0.3), dl(t, 1, 0.0, -0.35), laugh), dl(t, 1, 0.25, -0.2), Math.max(taunt, scratch)),
    elbowPoleL: mix3(mix3(dl(t, -1, -0.2, -0.3), dl(t, -1, -0.1, -0.4), Math.max(laugh, shock)), dl(t, -1, 0.1, -0.3), taunt),
    face,
  };
}

/** how far Marlow has sunk below the pool surface at frame F (D) */
export const MARLOW_SINK_WHISTLE = 2.51;   // hips 1.21 → -1.30: the surface sits at his mouth (0.08 D above it)
export function marlowSink(F: number): number {
  if (F <= GUARD.sinkStart) return 0;
  let s = MARLOW_SINK_WHISTLE * ramp(F, GUARD.sinkStart, GUARD.sinkWhistle);
  if (F > GUARD.sinkWhistle) s += 0.03 * ramp(F, GUARD.sinkWhistle, GUARD.plunge[0]);          // slow creep while he blows
  if (F > GUARD.plunge[0]) s += 1.62 * Math.pow(ramp(F, GUARD.plunge[0], GUARD.plunge[1]), 1.55); // the plunge: gone at 846
  return s;
}

/** the step frames (D) of one foot on its way from the deck down to the pool surface */
function guardFoot(side: "R" | "L", F: number): Foot {
  const a = side === "R" ? GUARD.stepR[0] : GUARD.stepL[0], b = side === "R" ? GUARD.stepR[1] : GUARD.stepL[1];
  const from = side === "R" ? GUARD.deckFootR : GUARD.deckFootL, to = side === "R" ? GUARD.poolFootR : GUARD.poolFootL;
  const q = clamp((F - a) / (b - a)), e = smooth(q), lift = side === "R" ? 0.22 : 0.20, hd = side === "R" ? 0.12 : -0.12;
  const x = mix(from[0], to[0], e), z = mix(from[1], to[1], e);
  const y = F <= a ? DECK_ANKLE : F >= b ? POOL_ANKLE : mix(DECK_ANKLE, POOL_ANKLE, e) + lift * Math.sin(Math.PI * Math.pow(q, 0.85));
  const swing = F > a && F < b;
  const toe = swing ? 0.45 * Math.sin(Math.PI * q) * (1 - q) - 0.25 * Math.sin(Math.PI * clamp((q - 0.62) / 0.38)) : 0;
  return { p: [x, y, z], heading: hd, toe };
}

/** in the pool: stepping in from the deck, peering, sinking to the whistle, blowing it, plunging (F 684..859) */
function marlowPoolPose(F: number): Pose3 {
  const t = G_TURN, sink = marlowSink(F);
  const footR = guardFoot("R", F), footL = guardFoot("L", F);
  // feet follow him under the surface once he starts to sink (legs stay under the oobleck, never poke through it)
  if (sink > 0) { footR.p[1] -= sink; footL.p[1] -= sink; }
  // hips: step down early (so the rear leg never over-stretches), slide forward, then sink on fixed feet
  const yLow = mix(GUARD.hipsDeckY, 1.21, smooth(clamp((F - 684) / 15)));
  const zH = mix(GUARD.deckZ, 2.86, smooth(clamp((F - 686) / 24))) + 0.05 * ramp(F, 722, 760);
  const xH = GX + 0.05 * ramp(F, 688, 699) * (1 - ramp(F, 700, 712)) + 0.04 * ramp(F, 712, 730);
  const landBob = 0.05 * bump(F, 700.5, 2.4) + 0.05 * bump(F, 711.5, 2.4);
  const c: V3 = [xH, yLow - landBob - sink, zH];

  const peer = ramp(F, 711, 723) * (1 - ramp(F, 724, 738));      // bent forward, hands on knees, peering at the oobleck
  const flail = ramp(F, 737, 752);                                // upright, waving both hands above the surface
  const wWhistle = ramp(F, 798, 808) * (1 - ramp(F, 832, 840));   // right hand at the mouth
  const wUp = ramp(F, 833, 842);                                  // both arms straight up as he goes under
  const blow = bump(F, 824, 5) * wWhistle;

  // arms
  const kneeR = local(c, t, 0.38, 0.26, 0.44), kneeL = local(c, t, -0.38, 0.26, 0.44);
  const surfBase: V3 = [c[0], 0, c[2]];
  const flap = Math.sin(F * 0.50), flap2 = Math.cos(F * 0.43);
  const wavR = local(surfBase, t, 0.72 + 0.12 * flap, 0.30 + 0.11 * flap2 + 0.04 * Math.sin(F * 0.2), 0.20);
  const wavL = local(surfBase, t, -0.72 + 0.12 * flap2, 0.30 - 0.11 * flap + 0.04 * Math.cos(F * 0.2), 0.20);
  const mouthHandR = local(c, t, 0.10, 1.35, 0.46);
  const upR = local(c, t, 0.25, 1.92, 0.08), upL = local(c, t, -0.25, 1.92, 0.08);
  let handR = mix3(kneeR, wavR, flail); handR = mix3(handR, mouthHandR, wWhistle); handR = mix3(handR, upR, wUp);
  let handL = mix3(kneeL, wavL, flail); handL = mix3(handL, upL, wUp);
  handR = [handR[0] + 0.012 * blow * Math.sin(F * 2.7), handR[1], handR[2]];
  const spreadR = local(c, t, 0.74, 0.34, 0.12), spreadL = local(c, t, -0.74, 0.34, 0.12);
  const balance = ramp(F, 690, 699) * (1 - ramp(F, 709, 720));
  const kR = mix3(local(c, t, 0.48, 0.34, 0.14), spreadR, balance), kL = mix3(local(c, t, -0.48, 0.34, 0.14), spreadL, balance);
  handR = mix3(kR, handR, Math.max(peer, flail)); handL = mix3(kL, handL, Math.max(peer, flail));
  const elbowR = mix3(mix3(dl(t, 1, -0.3, -0.4), dl(t, 1, -0.1, -0.35), balance), dl(t, 0.8, -0.6, -0.15), Math.max(peer, flail, wUp));
  const elbowL = mix3(mix3(dl(t, -1, -0.3, -0.4), dl(t, -1, -0.1, -0.35), balance), dl(t, -0.8, -0.6, -0.15), Math.max(peer, flail, wUp));

  // face: worried steps and peer → panic → pursed whistle → panic
  let face = MARLOW_WORRY;
  face = faceChange(face, MARLOW_PANIC, ramp(F, 735, 747));
  face = faceChange(face, MARLOW_WHISTLE, ramp(F, 799, 808));
  face = faceChange(face, MARLOW_PANIC, ramp(F, 831, 838));
  face = withBlink(face, F, [692, 716, 750, 800]);

  const upright = 1 - peer;
  return {
    hips: c, turn: t, lean: [0.02 * peer, mix(0.14 + 0.30 * peer, 0.02, ramp(F, 724, 738)) + 0.03 * Math.sin(F * 0.27) * flail + 0.02 * blow], bend: [0, 0.05 * peer],
    head: { tilt: 0.05 * peer - 0.05 * flail + 0.03 * blow * Math.sin(F * 2.2), dy: 0.02 * upright + 0.05 * peer - 0.02 * wUp },
    footR, footL, kneePoleR: dl(t, 0.40, 0.2, 1), kneePoleL: dl(t, -0.40, 0.2, 1),
    handR, handL, elbowPoleR: elbowR, elbowPoleL: elbowL, face,
  };
}

export function marlowPose(F: number): Pose3 {
  return F < 684 ? marlowSeatedPose(F) : marlowPoolPose(F);
}

/** the face of the lifeguard (mouth position) in D at frame F: on the head, 0.44 D towards the camera and 0.155 D below its centre */
export function guardMouthD(F: number): V3 {
  const p = marlowPose(F), jt = solvePose(p, new THREE.Vector3(0, 0.08, 1).normalize()), t = p.turn;
  return [jt.head.x + Math.sin(t) * 0.44, jt.head.y - 0.155, jt.head.z + Math.cos(t) * 0.44];
}

/** Marlow's face only exists in frame while he is above the surface */
export const marlowVisible = (F: number) => F < GUARD.sinkGone;

export const POSES = [
  { id: "pip", pose: pipPose, style: PIP.style, spin: pipSpin },
  { id: "marlow", pose: marlowPose, style: MARLOW.style, spin: (_F: number) => 0 },
];
