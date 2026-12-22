// Oobleck Pool · CHECKS WITHOUT RENDERING: camera, loop, word clock, set numbers, contacts, sinking trick and grain mechanism,
// measured on the pure functions that the renderer uses (about a second, no browser, no GPU).
//   npm.cmd run check        (= esbuild bundles this file for node, then runs it)
// Exit code 0 = every line PASS, 1 = something FAILS. It only reports: fix the numbers in layout.ts / acting.ts / mech.ts / set.ts.
import * as THREE from "three";
import { checkCamera } from "../../checkers/camera_check";
import { checkContacts, plane, capsuleAir, type P3 } from "../../checkers/contacts";
import { solvePose, DIM, type Pose3 } from "../../kit/character/skeleton";
import {
  FRAMES, FPS, WIDTH, HEIGHT, D_SCALE, SURF, DECK, DECK_D, ANKLE_D, POOL, TOWER, SEAT, FOOTREST_Y, TANK, TANK_BOTTOM, TANK_PEDESTAL_TOP,
  GUARD, HAT_FROM, RUN_END, STOMP_HIT, STOMP_FEET, STOMP_AT, HERO, REPRISE, LINES, ALL_WORDS, WORD_COUNT, CUTS, SHOTS,
  captionAt, poolCam, shotIndexAt,
} from "./layout";
import {
  pipPose, marlowPose, marlowVisible, marlowSink, pipSink, guardMouthD, pipSpin, SOUP_DEPTH, MARLOW_SINK_WHISTLE, HERO_JUMP_H,
} from "./acting";
import {
  GRAIN_COUNT, TANK_IN, DOOR, TIMES, PUSHER, grainLocal, grainRadius, restPos, lockPos, flowPos, flowShift, isArchStone,
  tamperState, stampState, pusherState, doorGlow,
} from "./mech";
import { PIP, MARLOW } from "./cast";

if (process.argv.includes("--help") || process.argv.includes("-h")) {
  console.log(`checks.ts: measures the Oobleck Pool shot without rendering it.
  CAMERA  : cuts, still frames, roll, field of view, pace, and the 40-frame reprise joining frame 0
  FORMAT  : 900 frames = 30 s, 1080 x 1920, 14 shots / 13 cuts
  WORDS   : 104 words, row spacing, one caption every frame, changes only on word starts
  SET     : deck / footrest / tower / tank arithmetic, camera clear of the tank and above the deck
  CONTACTS: feet on pool, footrest and deck; toe touch; Pip and Marlow clear of each other and the tower
  SUNK    : the surface hides the sunk parts at the exact frames the act changes gear
  MECH    : grains inside the tank, jam and lock densities, doorway clear, flow slide, tamper / boot / pusher numbers
Usage: npm.cmd run check   (exit 0 = every line PASS, 1 = something FAILS)`);
  process.exit(0);
}

// ---------- tiny report helper ----------
const ok = (b: boolean) => (b ? "PASS" : "FAIL");
type Row = { sec: string; label: string; pass: boolean; detail: string };
const rows: Row[] = [];
const add = (sec: string, label: string, pass: boolean, detail: string) => rows.push({ sec, label, pass, detail });
const f3 = (x: number) => x.toFixed(3), f2 = (x: number) => x.toFixed(2), f1 = (x: number) => x.toFixed(1);
const cm = (m: number) => `${(m * 100).toFixed(1)} cm`;
const D = D_SCALE;

// =====================================================================================================
// CAMERA + LOOP
// =====================================================================================================
const cam = checkCamera({ frames: FRAMES, height: HEIGHT, shot: poolCam, cuts: CUTS, limits: { maxCuts: 13, loop: true } });
cam.lines.forEach((l) => add("CAMERA", `camera_check · ${l.trim().split(":")[0]}`, !l.includes("FAIL"), l.trim()));

// the 40-frame reprise must be the hook again: camera(860+k) === camera(k), and pose/spin too
let repriseCamErr = 0, reprisePoseErr = 0, repriseSpinErr = 0;
const camDiff = (a: ReturnType<typeof poolCam>, b: ReturnType<typeof poolCam>) => Math.max(
  ...a.pos.map((v, i) => Math.abs(v - b.pos[i])), ...a.target.map((v, i) => Math.abs(v - b.target[i])), Math.abs(a.fov - b.fov), Math.abs(a.roll - b.roll));
for (let k = 0; k < FRAMES - REPRISE; k++) {
  repriseCamErr = Math.max(repriseCamErr, camDiff(poolCam(REPRISE + k), poolCam(k)));
  const a = pipPose(REPRISE + k), b = pipPose(k);
  reprisePoseErr = Math.max(reprisePoseErr, ...[...a.hips, a.lean[0], a.lean[1], a.footR.p[0], a.footR.p[1], a.footR.p[2], a.handR[0], a.handR[1], a.handR[2]].map((v, i) => Math.abs(v - [...b.hips, b.lean[0], b.lean[1], b.footR.p[0], b.footR.p[1], b.footR.p[2], b.handR[0], b.handR[1], b.handR[2]][i])));
  repriseSpinErr = Math.max(repriseSpinErr, Math.abs(pipSpin(REPRISE + k) - pipSpin(k)));
}
add("CAMERA", "reprise = hook", repriseCamErr < 1e-12 && reprisePoseErr < 1e-12 && repriseSpinErr === 0,
  `max |camera(860+k) − camera(k)| = ${repriseCamErr.toExponential(1)} m/deg, max pose diff = ${reprisePoseErr.toExponential(1)} D over k = 0..${FRAMES - REPRISE - 1}`);
// the 40-frame reprise is the hook again: camera(860+k) === camera(k), pose and spin too. On the wrap (f899 → f0) the
// short rewinds to the start of that same 40-frame hook (the restart is exactly the reset the reprise already makes:
// camera(860) = camera(0), camera(900) = camera(0)); it is a declared restart, not a hidden cut, so we report its size.
{
  const a = poolCam(FRAMES - 1), b = poolCam(0), r0 = poolCam(REPRISE);
  const dp = Math.hypot(...a.pos.map((v, i) => v - b.pos[i]));
  const rewind = Math.hypot(...a.pos.map((v, i) => v - r0.pos[i]));
  const close = camDiff(poolCam(FRAMES), poolCam(0));
  add("CAMERA", "wrap f899 → f0 = rewind of the reprise", Math.abs(dp - rewind) < 1e-9 && close < 1e-12,
    `f899 → f0 moves ${f3(dp)} m (hook rewind f39 → f0 = ${f3(rewind)} m; camera(900) − camera(0) = ${close.toExponential(1)}: the 40-frame cycle closes exactly)`);
}
// the floating hat prop (visible from HAT_FROM on) must stay outside the reprise frame, so the reprise really is the hook
{
  const hat = new THREE.Vector3(2.90 * D + 0.03, SURF + 0.03 + 0.02, 2.93 * D + 0.02);
  let minOut = Infinity;
  for (let F = REPRISE; F < FRAMES; F++) {
    const c = poolCam(F), pc = new THREE.PerspectiveCamera(c.fov, WIDTH / HEIGHT, 0.05, 2500);
    pc.position.set(...c.pos); const fwd = new THREE.Vector3(...c.target).sub(pc.position).normalize();
    pc.up.set(0, 1, 0).applyAxisAngle(fwd, THREE.MathUtils.degToRad(c.roll)); pc.lookAt(new THREE.Vector3(...c.target)); pc.updateMatrixWorld(); pc.updateProjectionMatrix();
    const p = hat.clone().project(pc);
    const outside = p.z > 1 ? 99 : Math.max(Math.abs(p.x), Math.abs(p.y));
    minOut = Math.min(minOut, outside);
  }
  add("CAMERA", "hat prop out of the reprise frame", minOut > 1.15, `min max(|ndc.x|, |ndc.y|) over f${REPRISE}-${FRAMES - 1} = ${f2(minOut)} (outside = > 1.0, margin > 1.15)`);
}

// =====================================================================================================
// FORMAT
// =====================================================================================================
add("FORMAT", "duration", FRAMES === 900 && FPS === 30, `${FRAMES} frames ÷ ${FPS} fps = ${(FRAMES / FPS).toFixed(1)} s`);
add("FORMAT", "frame size", WIDTH === 1080 && HEIGHT === 1920, `${WIDTH} x ${HEIGHT} (9:16 vertical)`);
{
  const contiguous = SHOTS.every((s, i) => (i === 0 ? s.a === 0 : s.a === SHOTS[i - 1].b)) && SHOTS[SHOTS.length - 1].b === FRAMES;
  const cutMatch = CUTS.length === SHOTS.length - 1 && CUTS.every((c, i) => c === SHOTS[i + 1].a);
  let shotErr = 0; for (let F = 0; F < FRAMES; F++) shotErr = Math.max(shotErr, Math.abs(shotIndexAt(F) - SHOTS.findIndex((s) => F >= s.a && F < s.b)));
  add("FORMAT", "shots & cuts", contiguous && cutMatch && shotErr === 0, `${SHOTS.length} shots, ${CUTS.length} cuts (limit 13 in camera_check), contiguous cover, shotIndexAt agrees on all frames`);
}

// =====================================================================================================
// WORDS
// =====================================================================================================
{
  add("WORDS", "word count", WORD_COUNT >= 95 && WORD_COUNT <= 110, `${WORD_COUNT} words at 30 s = ${(WORD_COUNT / 30).toFixed(2)} words/s (target 95–110 = 3.2–3.7 w/s)`);
  // spacing inside each row
  let inMin = Infinity, inMax = 0, badRows = 0, badGaps = "";
  for (const r of LINES) {
    if (r.words.length === 0) badRows++;
    for (let i = 1; i < r.words.length; i++) {
      const g = r.words[i].f0 - r.words[i - 1].f0; inMin = Math.min(inMin, g); inMax = Math.max(inMax, g);
      if (g < 5 || g > 15) badGaps += ` ${r.id}:${g}`;
    }
  }
  add("WORDS", "spacing inside a row", inMin >= 5 && inMax <= 15, `min ${inMin} f, max ${inMax} f (target 5–15 f)`);
  let across: string[] = [], acrossOK = true;
  for (let r = 0; r + 1 < LINES.length; r++) { const g = LINES[r + 1].words[0].f0 - LINES[r].words[LINES[r].words.length - 1].f0; across.push(`${g}`); if (g < 10 || g > 24) acrossOK = false; }
  add("WORDS", "hold across rows (before a cut)", acrossOK, `gaps ${across.join(" ")} f (target 10–24 f)`);
  // f0 strictly increasing, first word at frame 0, last word lands before the reprise
  let inc = ALL_WORDS[0].f0 === 0; for (let i = 1; i < ALL_WORDS.length; i++) if (ALL_WORDS[i].f0 <= ALL_WORDS[i - 1].f0) inc = false;
  const last = ALL_WORDS[ALL_WORDS.length - 1];
  add("WORDS", "first / last word", inc && last.f1 <= REPRISE, `first "${ALL_WORDS[0].t}" at f${ALL_WORDS[0].f0}; last "${last.t}" at f${last.f0}–${last.f1} (held to reprise f${REPRISE})`);
  // captionAt: never empty, changes exactly on word starts (including the reprise)
  const starts = new Set<number>(ALL_WORDS.map((w) => w.f0));
  for (const w of LINES[0].words) if (REPRISE + w.f0 < FRAMES) starts.add(REPRISE + w.f0);
  let nulls = 0, wrongChanges = 0, wrongText = 0, changes = 0, holdErr = 0;
  for (let F = 0; F < FRAMES; F++) {
    const w = captionAt(F);
    if (!w) { nulls++; continue; }
    const isStart = starts.has(F);
    if (F > 0) { const ch = w.t !== captionAt(F - 1)!.t; if (ch) changes++; if (ch !== isStart) wrongChanges++; }
    if (isStart) { const exp = F >= REPRISE ? LINES[0].words.find((x) => REPRISE + x.f0 === F)! : ALL_WORDS.find((x) => x.f0 === F)!; if (w.t !== exp.t || w.f0 !== exp.f0) wrongText++; }
    else { const prevW = captionAt(F - 1)!; if (w.t !== prevW.t) holdErr++; }
  }
  add("WORDS", "captionAt never empty", nulls === 0, `${FRAMES - nulls}/${FRAMES} frames show a word`);
  add("WORDS", "hard changes only on word starts", wrongChanges === 0 && wrongText === 0 && changes === starts.size - 1 && holdErr === 0,
    `${starts.size} word starts on screen (${ALL_WORDS.length} script + ${starts.size - ALL_WORDS.length} reprise), ${changes} hard changes measured (f0 opens on "${ALL_WORDS[0].t}"), ${wrongChanges} misplaced, captionAt never null (${nulls} empty frames)`);
  const longest = ALL_WORDS.reduce((a, b) => (b.t.length > a.t.length ? b : a));
  add("WORDS", "longest caption word", longest.t.replace(/[^A-Za-z']/g, "").length <= 12, `"${longest.t}" = ${longest.t.replace(/[^A-Za-z']/g, "").length} letters (fits one line at 100 px within 1080 px)`);
}

// =====================================================================================================
// SET numbers
// =====================================================================================================
{
  const rest = 34.1;
  add("SET", "deck above pool", Math.abs((DECK - SURF) / D - DECK_D) < 1e-12 && Math.abs(DECK - SURF - 0.2) < 1e-12, `DECK ${f2(DECK)} m − SURF ${f2(SURF)} m = 0.20 m = ${f2(DECK_D)} D`);
  add("SET", "footrest height", Math.abs(FOOTREST_Y - (SURF + (SEAT.footY - ANKLE_D) * D)) < 1e-12 && Math.abs((SURF + SEAT.footY * D) - (FOOTREST_Y + ANKLE_D * D)) < 1e-12,
    `footrest top y = ${f3(FOOTREST_Y)} m; seated ankle y = ${f3(SURF + SEAT.footY * D)} m = top + ANKLE ${f3(ANKLE_D * D)} m`);
  add("SET", "seat on tower", Math.abs(SEAT.xD * D - TOWER.x) < 1e-12 && Math.abs(SEAT.zD * D - TOWER.z) < 1e-12 && Math.abs(SURF + SEAT.hipsY * D - TOWER.topY) < 1e-12,
    `seat (${f2(SEAT.xD * D)}, ${f2(SEAT.zD * D)}) = tower (${TOWER.x}, ${TOWER.z}); seated hips y = ${f3(SURF + SEAT.hipsY * D)} m = tower top ${TOWER.topY} m`);
  add("SET", "grain tank pedestal", TANK_PEDESTAL_TOP > DECK && TANK_BOTTOM > TANK_PEDESTAL_TOP && Math.abs((TANK_BOTTOM - 0.03) - TANK_PEDESTAL_TOP) < 1e-12,
    `pedestal top ${f2(TANK_PEDESTAL_TOP)} m > deck ${f2(DECK)} m; tank floor plate 3 cm to interior floor ${f2(TANK_BOTTOM)} m; tank top ${f2(TANK_BOTTOM + TANK.h)} m`);
  // camera clear of the tank AABB by ≥ 0.25 m and always above the deck, within the deck region
  const bx0 = TANK.x - TANK.w / 2, bx1 = TANK.x + TANK.w / 2, by0 = TANK_PEDESTAL_TOP, by1 = TANK_BOTTOM + TANK.h, bz0 = TANK.z - TANK.d / 2, bz1 = TANK.z + TANK.d / 2;
  let minTank = Infinity, tankF = 0, minY = Infinity, minYF = 0, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity, minX = Infinity, maxX = -Infinity;
  for (let F = 0; F < FRAMES; F++) {
    const p = poolCam(F).pos;
    const dx = Math.max(bx0 - p[0], 0, p[0] - bx1), dy = Math.max(by0 - p[1], 0, p[1] - by1), dz = Math.max(bz0 - p[2], 0, p[2] - bz1);
    const d = Math.hypot(dx, dy, dz); if (d < minTank) { minTank = d; tankF = F; }
    if (p[1] < minY) { minY = p[1]; minYF = F; } maxY = Math.max(maxY, p[1]); minZ = Math.min(minZ, p[2]); maxZ = Math.max(maxZ, p[2]); minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]);
  }
  add("SET", "camera clear of the grain tank", minTank >= 0.25, `nearest camera approach to the tank box = ${cm(minTank)} at f${tankF} (≥ 25 cm)`);
  add("SET", "camera above the deck, inside the deck region", minY > DECK + 0.25 && minX > -5.5 && maxX < 5.5 && minZ > -2.6 && maxZ < 6.5,
    `height ${f2(minY)}–${f2(maxY)} m (lowest at f${minYF}, deck = ${f2(DECK)} m); x ${f2(minX)}..${f2(maxX)} m; z ${f2(minZ)}..${f2(maxZ)} m`);
  // where the feet / marks are, in world metres
  const inPool = (x: number, z: number) => x > POOL.x0 && x < POOL.x1 && z > POOL.z0 && z < POOL.z1;
  const marks: [string, number, number][] = [
    ["HERO", HERO.xD * D, HERO.zD * D], ["STOMP feet R", STOMP_FEET.R[0] * D, STOMP_FEET.R[1] * D], ["STOMP feet L", STOMP_FEET.L[0] * D, STOMP_FEET.L[1] * D],
    ["Marlow pool foot R", GUARD.poolFootR[0] * D, GUARD.poolFootR[1] * D], ["Marlow pool foot L", GUARD.poolFootL[0] * D, GUARD.poolFootL[1] * D],
  ];
  const outside = marks.filter(([, x, z]) => !inPool(x, z));
  add("SET", "marks inside the pool", outside.length === 0, `${marks.map(([n, x, z]) => `${n} (${f2(x)}, ${f2(z)})`).join("; ")} — pool x ${POOL.x0}..${POOL.x1}, z ${POOL.z0}..${POOL.z1}`);
  const deckFeet = [GUARD.deckFootR, GUARD.deckFootL];
  add("SET", "Marlow's deck feet on the deck behind the pool rim", deckFeet.every(([x, z]) => x * D > POOL.x1 - 1.5 && z * D > POOL.z1 && z * D < POOL.z1 + 0.3),
    `deck feet world (${deckFeet.map(([x, z]) => `${f2(x * D)}, ${f2(z * D)}`).join(" / ")}) m: z = ${f2(GUARD.deckFootR[1] * D)} m is behind the rim z = ${POOL.z1} m`);
}

// =====================================================================================================
// CONTACTS (kit checkers/contacts.ts) + SUNK + extras
// =====================================================================================================
const toCamD = (pose: Pose3, F: number) => {
  const c = poolCam(F).pos, cd: [number, number, number] = [c[0] / D, (c[1] - SURF) / D, c[2] / D];
  return new THREE.Vector3(cd[0] - pose.hips[0], cd[1] - pose.hips[1] - 1.5, cd[2] - pose.hips[2]).normalize();
};
/** solved skeleton at frame F with the renderer's real view direction */
const jt = (pose: Pose3, F: number) => solvePose(pose, toCamD(pose, F));
const pipJ = (F: number) => jt(pipPose(F), F);
const marJ = (F: number) => jt(marlowPose(F), F);
/** D (characters' group, hanging at y = SURF, scale D) → world metres */
const w = (p: ArrayLike<number>): P3 => [p[0] * D, SURF + p[1] * D, p[2] * D];
const wv = (v: THREE.Vector3): P3 => [v.x * D, SURF + v.y * D, v.z * D];
const ANKLE_W = SURF + ANKLE_D * D;          // 0.237 m: ankle height above the pool
const FOOTREST_ANKLE_W = FOOTREST_Y + ANKLE_D * D;   // 0.960 m: seated ankle on the footrest bar
const DECK_ANKLE_W = DECK + ANKLE_D * D;     // 0.437 m: ankle height standing on the deck
type Cap = { x: number; z: number; y0: number; y1: number; r: number };
const bodyCaps = (pose: Pose3, width: number): Cap[] => {
  const x = pose.hips[0] * D, z = pose.hips[2] * D, y = pose.hips[1], hr = DIM.headR + DIM.inkHead;
  return [{ x, z, y0: y * D, y1: (y + 1.3) * D, r: 0.365 * width * D }, { x, z, y0: (y + 1.5) * D, y1: (y + 2.2 - hr) * D, r: hr * D }];
};
const air = (A: Cap | Cap[], B: Cap | Cap[]) => { let m = Infinity; for (const a of [A].flat()) for (const b of [B].flat()) m = Math.min(m, capsuleAir(a, b)); return m; };
const towerCap: Cap = { x: TOWER.x, z: TOWER.z, y0: 0, y1: TOWER.topY, r: TOWER.halfW };

const con = checkContacts({
  frames: FRAMES,
  touches: [
    // resting stance: the free left foot is open on its toe, the toe tip rests on the pool surface
    { name: "Pip left toe on the pool surface (hero stance, f77–285)", from: RUN_END, to: 285, point: (F) => wv(pipJ(F).toeL), surface: plane(ANKLE_W), maxGap: 0.01 },
  ],
  feet: [
    { name: "Pip right foot, hook run", to: RUN_END - 1, minOnGround: 0.4, foot: (F) => w(pipPose(F).footR.p), ground: ANKLE_W },
    { name: "Pip left foot, hook run", to: RUN_END - 1, minOnGround: 0.4, foot: (F) => w(pipPose(F).footL.p), ground: ANKLE_W },
    { name: "Pip right foot, hero stance (and the bow)", from: RUN_END, to: 285, foot: (F) => w(pipPose(F).footR.p), ground: ANKLE_W },
    { name: "Pip right foot, stomp hold", from: STOMP_HIT, to: 683, foot: (F) => w(pipPose(F).footR.p), ground: ANKLE_W },
    { name: "Pip left foot, stomp hold", from: STOMP_HIT, to: 683, foot: (F) => w(pipPose(F).footL.p), ground: ANKLE_W },
    { name: "Marlow right foot on the tower footrest (seated)", to: 683, foot: (F) => w(marlowPose(F).footR.p), ground: FOOTREST_ANKLE_W },
    { name: "Marlow left foot on the tower footrest (seated)", to: 683, foot: (F) => w(marlowPose(F).footL.p), ground: FOOTREST_ANKLE_W },
    { name: "Marlow right foot on the deck", from: 684, to: GUARD.stepR[0], foot: (F) => w(marlowPose(F).footR.p), ground: DECK_ANKLE_W },
    { name: "Marlow left foot on the deck", from: 684, to: GUARD.stepL[0], foot: (F) => w(marlowPose(F).footL.p), ground: DECK_ANKLE_W },
    { name: "Marlow right foot in the pool", from: GUARD.stepR[1], to: GUARD.sinkStart, foot: (F) => w(marlowPose(F).footR.p), ground: ANKLE_W },
    { name: "Marlow left foot in the pool", from: GUARD.stepL[1], to: GUARD.sinkStart, foot: (F) => w(marlowPose(F).footL.p), ground: ANKLE_W },
  ],
  clear: [
    { name: "Pip ↔ Marlow, closer look (f684–747)", from: 684, to: 747, minAir: 0.5, air: (F) => air(bodyCaps(pipPose(F), PIP.style.width), bodyCaps(marlowPose(F), MARLOW.style.width)) },
    { name: "Marlow ↔ lifeguard tower, once he has climbed down (f684–859)", from: 684, to: 859, minAir: 0.1, air: (F) => air(bodyCaps(marlowPose(F), MARLOW.style.width), towerCap) },
  ],
});
con.lines.forEach((l) => add("CONTACTS", l.split(":")[0].replace(/ \(f\d.*$/, ""), !l.includes("FAIL"), l));

// extra pose facts that the contact checker does not cover
{
  // feet land exactly on the stomp marks (plenty of slide would already fail above; this checks the marks themselves)
  let markErr = 0; for (let F = STOMP_HIT; F <= 683; F++) { const p = pipPose(F); markErr = Math.max(markErr, Math.abs(p.footR.p[0] - STOMP_FEET.R[0]) + Math.abs(p.footR.p[2] - STOMP_FEET.R[1]), Math.abs(p.footL.p[0] - STOMP_FEET.L[0]) + Math.abs(p.footL.p[2] - STOMP_FEET.L[1])); }
  add("CONTACTS", "stomp feet on their marks", markErr < 1e-9, `max |foot − STOMP_FEET| = ${markErr.toExponential(1)} D over f${STOMP_HIT}–683; stance centre at (${f2(STOMP_AT[0] * D)}, ${f2(STOMP_AT[1] * D)}) m`);
  // the hop: both feet leave the pool surface and come back down, the hero rises by HERO_JUMP_H
  let apex = -Infinity, minFoot = Infinity, maxFoot = -Infinity, liftFrames = 0;
  for (let F = 634; F <= STOMP_HIT; F++) { const p = pipPose(F); const fy = Math.min(p.footR.p[1], p.footL.p[1]); minFoot = Math.min(minFoot, fy); maxFoot = Math.max(maxFoot, fy); if (fy > ANKLE_D + 0.01) liftFrames++; apex = Math.max(apex, p.hips[1]); }
  add("CONTACTS", "stomp hop lifts both feet and lands", liftFrames >= 8 && maxFoot > ANKLE_D + 0.15 && Math.abs(minFoot - ANKLE_D) < 0.011 && Math.abs(apex - (1.21 + HERO_JUMP_H)) < 0.02 && pipPose(STOMP_HIT).hips[1] < 1.21 - 0.15 && Math.abs(pipPose(668).hips[1] - 1.21) < 0.02,
    `feet off the surface ${liftFrames}/15 frames (f634–648), highest ankle +${f3(maxFoot - ANKLE_D)} D, apex hips ${f3(apex)} D = 1.21 + ${f3(apex - 1.21)} D (hop height ${HERO_JUMP_H} D); landing squash at f648 = ${f3(pipPose(STOMP_HIT).hips[1])} D, settled ${f3(pipPose(668).hips[1])} D by f668`);
}

// =====================================================================================================
// SUNK: the opaque pool plane hides everything below local y = 0 in the characters' group
// =====================================================================================================
{
  const gm = guardMouthD(GUARD.sinkWhistle);
  add("SUNK", "whistle at the surface on f800", Math.abs(gm[1]) <= 0.15, `mouth y at f${GUARD.sinkWhistle} = ${f3(gm[1])} D (${cm(gm[1] * D)} from the surface; target |y| ≤ 0.15 D); sink = ${f2(marlowSink(GUARD.sinkWhistle))} D`);
  // the mouth must arrive at the surface from above, monotonically: sample its height at key frames
  const keys = [GUARD.sinkStart, 740, 760, 780, 800, 820, 827, 834, 840, 846];
  const hs = keys.map((F) => guardMouthD(F)[1]);
  let mono = true; for (let i = 1; i < hs.length; i++) if (!(hs[i] <= hs[i - 1] + 1e-9)) mono = false;
  add("SUNK", "Marlow sinks monotonically", mono && hs[0] > 1.0, `mouth y (D) at f${keys.join("/")}: ${hs.map(f2).join(" → ")}`);
  // at the frame he is hidden every joint, the head top and the hat brim are below the surface
  const J846 = marJ(846);
  const pts = ["chin", "head", "shoulderR", "shoulderL", "elbowR", "elbowL", "handR", "handL", "hipR", "hipL", "kneeR", "kneeL", "ankleR", "ankleL", "toeR", "toeL"] as const;
  const ys = pts.map((k) => J846[k].y);
  const hatTop = J846.head.y + DIM.headR * DIM.headH + 0.42;
  const maxY = Math.max(...ys, hatTop);
  add("SUNK", "Marlow fully under the surface on f846", maxY < -0.2, `highest solved joint at f846 = ${f3(Math.max(...ys))} D, hat crown ${f3(hatTop)} D (must be < −0.2 D = ${cm(0.2 * D)} below the surface)`);
  add("SUNK", "swap frames line up", HAT_FROM === GUARD.sinkGone && !marlowVisible(GUARD.sinkGone) && marlowVisible(GUARD.sinkGone - 1) && HAT_FROM === 846,
    `character visible through f${GUARD.sinkGone - 1}, hidden from f${GUARD.sinkGone}; standalone straw hat appears at f${HAT_FROM}`);
  // between f714 (settled in the pool) and f722 (sink start) he stands upright with his ankles on the pool surface
  const p722 = marlowPose(722), j722 = jt(p722, 722);
  add("SUNK", "Marlow standing in the pool before sinking", Math.abs(marlowSink(722)) < 1e-12 && Math.abs(p722.footR.p[1] - ANKLE_D) < 1e-9 && j722.head.y > 2.5 && j722.head.y < 2.85,
    `f722: sink 0, ankle y ${f3(p722.footR.p[1])} D, head y ${f2(j722.head.y)} D (${f2(SURF + j722.head.y * D)} m above the pool)`);
  // Pip: chest-deep for the shrug (hips below the surface, shoulders and head above it), and the soup shots hold it
  const jp = pipJ(380), shY = Math.min(jp.shoulderR.y, jp.shoulderL.y), hipY = pipPose(380).hips[1];
  const sinkErr = Math.max(Math.abs(pipSink(352) - SOUP_DEPTH), Math.abs(pipSink(601) - SOUP_DEPTH), Math.abs(pipSink(285)));
  add("SUNK", "Pip chest-deep (surface at his armpits)", sinkErr < 1e-12 && hipY < -0.5 && shY > 0.05 && jp.head.y > 0.3 && jp.handL.y > 0.2 && jp.handR.y > 0.2,
    `sink ${f3(SOUP_DEPTH)} D (0 until f285, full from f352 to f601); at f380: hips ${f2(hipY)} D, shoulders ${f2(shY)} D, head ${f2(jp.head.y)} D, hands ${f2(jp.handR.y)}/${f2(jp.handL.y)} D`);
  // the soup hop on "run" lifts his hands, not the surface-breaking shoulders into a jump
  const hopApex = Math.max(...Array.from({ length: 18 }, (_, i) => pipPose(382 + i).hips[1]));
  add("SUNK", "shrug hop stays chest-deep", hopApex < 1.21 - SOUP_DEPTH + 0.13, `highest hips during the f382–399 hop = ${f3(hopApex)} D (${cm(hopApex + 0.5 * SOUP_DEPTH)} above the shrug hips)`);
  // spin: one full turn, card faces front at both ends
  add("SUNK", "hero spin is a full turn", Math.abs(pipSpin(617)) === 0 && Math.abs(pipSpin(634)) === 0 && Math.abs(pipSpin(633) - 2 * Math.PI) < 1e-9 && Math.min(Math.abs(pipSpin(625) - Math.PI), Math.abs(pipSpin(626) - Math.PI)) < 0.4,
    `spin f618–633: 0 → ${f2(pipSpin(625))} rad at f625, ${f2(pipSpin(626))} rad at f626 (π = 3.14, card edge-on) → ${f3(pipSpin(633) / (2 * Math.PI))} turns at f633, 0 from f634`);
}

// =====================================================================================================
// MECH: grain tank mechanism
// =====================================================================================================
{
  const G = (F: number, i: number) => grainLocal(F, i);
  const dist = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  const meanNN = (F: number, pick?: (i: number) => boolean) => {
    const ids = Array.from({ length: GRAIN_COUNT }, (_, i) => i).filter((i) => !pick || pick(i)); let sum = 0;
    for (const i of ids) { let best = Infinity; for (const j of ids) if (j !== i) best = Math.min(best, dist(G(F, i), G(F, j))); sum += best; }
    return sum / ids.length;
  };
  const minGap = (F: number, only?: (i: number) => boolean) => {
    let m = Infinity, at = "";
    for (let i = 0; i < GRAIN_COUNT; i++) for (let j = i + 1; j < GRAIN_COUNT; j++) {
      if (only && !(only(i) && only(j))) continue;
      const a = G(F, i), b = G(F, j), gap = dist(a, b) - a.r - b.r; if (gap < m) { m = gap; at = `${i}-${j}`; }
    }
    return { m, at };
  };
  const rs = Array.from({ length: GRAIN_COUNT }, (_, i) => grainRadius(i));
  add("MECH", "grain sizes", Math.min(...rs) >= 0.05 && Math.max(...rs) <= 0.065 && GRAIN_COUNT === 24, `radii ${f3(Math.min(...rs))}–${f3(Math.max(...rs))} m, ${GRAIN_COUNT} grains in 2 layers of 12`);
  // 1) inside the tank on every frame
  let minIn = Infinity, inAt = "";
  for (let F = 0; F < FRAMES; F++) for (let i = 0; i < GRAIN_COUNT; i++) {
    const g = G(F, i); const m = Math.min(TANK_IN.halfW - (Math.abs(g.x) + g.r), TANK_IN.halfD - (Math.abs(g.z) + g.r), TANK_IN.h - (g.y + g.r), g.y - g.r);
    if (m < minIn) { minIn = m; inAt = `grain ${i} at f${F}`; }
  }
  add("MECH", "grains stay inside the glass", minIn > 0, `tightest wall / floor clearance over 900 f × 24 grains = ${cm(minIn)} (${inAt}); interior ${TANK_IN.halfW * 2} x ${TANK_IN.h} x ${TANK_IN.halfD * 2} m`);
  // 2) per-frame motion bounded
  let maxStep = 0, stepAt = "";
  for (let F = 1; F < FRAMES; F++) for (let i = 0; i < GRAIN_COUNT; i++) { const d = dist(G(F, i), G(F - 1, i)); if (d > maxStep) { maxStep = d; stepAt = `grain ${i} at f${F}`; } }
  add("MECH", "no grain teleports", maxStep <= 0.06, `fastest grain step = ${cm(maxStep)}/f (${stepAt}; limit 6.0 cm/f = 1.8 m/s)`);
  // 3) resolved states do not interpenetrate
  const r0 = minGap(0), rj = minGap(472), rl = minGap(520), rf = minGap(640);
  add("MECH", "grains never overlap once settled", r0.m > 0 && rj.m > -0.004 && rl.m > 0 && rf.m > 0,
    `min surface gap: rest f0 ${cm(r0.m)} (${r0.at}) · jam f472 ${cm(rj.m)} (${rj.at}) · lock f520 ${cm(rl.m)} (${rl.at}) · flowed f640 ${cm(rf.m)} (${rf.at})`);
  // 4) densities: jam and lock are denser than the loose pile
  const nnRest = meanNN(0), nnJam = meanNN(472), nnLockCluster = meanNN(520, (i) => G(520, i).y < 0.5), nnLock = meanNN(520);
  const clusterCount = Array.from({ length: GRAIN_COUNT }, (_, i) => i).filter((i) => G(520, i).y < 0.5).length;
  add("MECH", "whack jams the pack denser", nnJam <= 0.82 * nnRest, `mean nearest-neighbour: rest ${cm(meanNN(0))} → jammed f472 ${cm(nnJam)} = ${f2(nnJam / nnRest * 100)} % of rest (≤ 82 %)`);
  add("MECH", "stomp locks dense clusters", nnLockCluster <= 0.80 * nnRest && nnLock <= 0.90 * nnRest,
    `mean nearest-neighbour: clusters f520 (${clusterCount} grains below the lintel) ${cm(nnLockCluster)} = ${f2(nnLockCluster / nnRest * 100)} % of rest (≤ 80 %); all 24 grains incl. arch ${cm(nnLock)} = ${f2(nnLock / nnRest * 100)} % (≤ 90 %)`);
  // 5) doorway clear while locked, arch stones above the lintel, clusters either side
  const dw = DOOR.postX - DOOR.postHalf;
  let minDoor = Infinity, doorF = 0;
  for (let F = TIMES.archOut; F <= TIMES.flowStart; F++) for (let i = 0; i < GRAIN_COUNT; i++) {
    const g = G(F, i), dx = Math.max(0, Math.abs(g.x) - dw), dy = Math.max(0, DOOR.bottom - g.y, g.y - DOOR.lintelY);
    const clearance = Math.hypot(dx, dy) - g.r; if (clearance < minDoor) { minDoor = clearance; doorF = F; }
  }
  const arch = Array.from({ length: GRAIN_COUNT }, (_, i) => i).filter(isArchStone).map((i) => G(520, i));
  const below = Array.from({ length: GRAIN_COUNT }, (_, i) => i).filter((i) => !isArchStone(i)).map((i) => G(520, i));
  const sideGap = Math.min(...below.map((g) => Math.abs(g.x) - g.r));
  add("MECH", "locked arch leaves the doorway open", minDoor > 0.005 && arch.every((g) => g.y - g.r > DOOR.lintelY) && below.every((g) => g.y < 0.5) && Math.min(...arch.map((g) => g.y)) > 0.55,
    `tightest gap between any grain and the doorway opening (x ±${f3(dw)}, y ${DOOR.bottom}–${DOOR.lintelY} m) over f${TIMES.archOut}–${TIMES.flowStart} = ${cm(minDoor)} (f${doorF}); nearest cluster edge to the centre line = ${cm(sideGap)}; arch stones at y ${f2(Math.min(...arch.map((g) => g.y)))}–${f2(Math.max(...arch.map((g) => g.y)))} m (bottom ≥ lintel ${DOOR.lintelY} m)`);
  // 6) flow: every grain slides right, by 4–9 cm, order preserved
  const shifts = Array.from({ length: GRAIN_COUNT }, (_, i) => flowShift(i));
  const flowErr = Math.max(...Array.from({ length: GRAIN_COUNT }, (_, i) => Math.abs((G(640, i).x - restPos(i)[0]) - shifts[i])));
  add("MECH", "slow push slides every grain right", Math.min(...shifts) >= 0.04 && Math.max(...shifts) <= 0.09 && Math.min(...shifts) > 0 && flowErr < 1e-9,
    `lateral shift ${cm(Math.min(...shifts))}–${cm(Math.max(...shifts))}, mean ${cm(shifts.reduce((a, b) => a + b, 0) / shifts.length)}; measured at f640 vs rest = same (err ${flowErr.toExponential(1)} m)`);
  // 7) tamper: fast hit, never inside a grain, covers the pack
  let tSpeed = 0, tHit = 0, tClear = Infinity, tClearF = 0, tMaxX = 0;
  for (let F = TIMES.whackEnter; F <= TIMES.whackExit; F++) {
    const s = tamperState(F); tSpeed = Math.max(tSpeed, s.speed); if (F === TIMES.whackHit) tHit = s.speed;
    if (s.visible) { const top = Math.max(...Array.from({ length: GRAIN_COUNT }, (_, i) => G(F, i).y + G(F, i).r)); const c = s.bottom - top; if (c < tClear) { tClear = c; tClearF = F; } }
  }
  for (let i = 0; i < GRAIN_COUNT; i++) tMaxX = Math.max(tMaxX, Math.abs(G(472, i).x) + G(472, i).r);
  add("MECH", "whack: hard hit, plate sits on the pack", tHit >= 0.1 && tSpeed >= 0.1 && tClear > 0.003 && tMaxX < 0.55,
    `hit speed at f${TIMES.whackHit} = ${cm(tHit)}/f (peak ${cm(tSpeed)}/f, ≥ 10 cm/f); tightest plate-to-grain gap over f${TIMES.whackEnter}–${TIMES.whackExit} = ${cm(tClear)} at f${tClearF}; pack half-width ${cm(tMaxX)} < plate 55 cm`);
  // 8) boot: fast hit; its sole (box 0.50 x 0.40 local m, set.ts) may never cut into a grain it overlaps in plan;
  //    the shoulder stones slide out past the boot edge and the arch stones rise only after it lifts
  const SOLE = { hx: 0.25, hz: 0.20 };
  let sSpeed = 0, sHit = 0, sClear = Infinity, sClearF = 0, sFull = Infinity, sFullF = 0, sFullN = 0, sBelow = 0, sBelowF = 0;
  for (let F = TIMES.stampEnter; F <= TIMES.stampExit; F++) {
    const s = stampState(F); sSpeed = Math.max(sSpeed, s.speed); if (F === TIMES.stampHit) sHit = s.speed;
    if (!s.visible) continue;
    for (let i = 0; i < GRAIN_COUNT; i++) {
      const g = G(F, i), dx = Math.max(0, Math.abs(g.x) - SOLE.hx), dz = Math.max(0, Math.abs(g.z) - SOLE.hz), d = Math.hypot(dx, dz);
      if (d >= g.r) continue;                                   // this grain is completely clear of the sole in plan view
      const top = g.y + Math.sqrt(g.r * g.r - d * d), c = s.bottom - top;
      if (c < sClear) { sClear = c; sClearF = F; }
      if (d === 0) { sFullN++; if (c < sFull) { sFull = c; sFullF = F; } }
    }
    // how many grain tops poke above the sole bottom while their centre is under the sole (negative = cut into a grain)
    const below = Array.from({ length: GRAIN_COUNT }, (_, i) => G(F, i)).filter((g) => Math.abs(g.x) < SOLE.hx && Math.abs(g.z) < SOLE.hz && g.y + g.r > s.bottom).length;
    if (below > sBelow) { sBelow = below; sBelowF = F; }
  }
  add("MECH", "stomp: hard hit, sole sits clean on the clusters", sHit >= 0.1 && sSpeed >= 0.1 && sClear > 0.003 && sFull > 0.003 && sFullN > 40 && sBelow === 0,
    `hit speed at f${TIMES.stampHit} = ${cm(sHit)}/f (peak ${cm(sSpeed)}/f, ≥ 10 cm/f); sole 50 x 40 cm: tightest gap to grains under its centre = ${cm(sFull)} at f${sFullF} (${sFullN} grain-frames pressed); tightest gap to grains overlapping its edge in plan = ${cm(sClear)} at f${sClearF}; frames with a grain poking up inside the sole footprint = ${sBelow}${sBelow ? ` (worst f${sBelowF})` : ""}; arch rising f${TIMES.archIn}–${TIMES.archOut}, shoulder out f${TIMES.stampHit}–${TIMES.stampHit + 10} then up to f${TIMES.stampHit + 15}`);
  // 9) pusher: slow, never past a grain
  let pSpeed = 0, pClear = Infinity, pClearF = 0;
  for (let F = TIMES.pushStart; F <= TIMES.pushEnd; F++) {
    const s = pusherState(F); pSpeed = Math.max(pSpeed, s.speed);
    if (s.visible) { const face = s.x + PUSHER.halfT, left = Math.min(...Array.from({ length: GRAIN_COUNT }, (_, i) => G(F, i).x - G(F, i).r)); const c = left - face; if (c < pClear) { pClear = c; pClearF = F; } }
  }
  add("MECH", "slow push: gentle and never through a grain", pSpeed <= 0.008 && pClear > 0.003 && tHit / pSpeed >= 30,
    `pusher top speed ${cm(pSpeed)}/f (≤ 0.80 cm/f) = ${f1(tHit / pSpeed)}x slower than the whack hit; tightest plate-to-grain gap = ${cm(pClear)} at f${pClearF}`);
  // 10) doorway glow cue
  add("MECH", "doorway lights up while locked", Math.abs(doorGlow(0) - 0.18) < 1e-9 && doorGlow(524) > 0.99 && Math.abs(doorGlow(600) - 0.18) < 1e-9,
    `glow f0 ${f2(doorGlow(0))} → f524 ${f2(doorGlow(524))} → f600 ${f2(doorGlow(600))} (lights over f${TIMES.doorIn}–${TIMES.doorIn + 10}, fades f${TIMES.doorOut}–${TIMES.doorOut + 14})`);
}

// =====================================================================================================
// report
// =====================================================================================================
const secs = ["CAMERA", "FORMAT", "WORDS", "SET", "CONTACTS", "SUNK", "MECH"];
const lines: string[] = [];
for (const s of secs) {
  lines.push("", `== ${s} ==`);
  for (const r of rows.filter((x) => x.sec === s)) lines.push(`${ok(r.pass)}  ${r.label} — ${r.detail}`);
}
const failed = rows.filter((r) => !r.pass);
lines.push("", `== SUMMARY ==`, `${rows.length - failed.length}/${rows.length} checks PASS, ${failed.length} FAIL`);
if (failed.length) for (const r of failed) lines.push(`  FAIL  [${r.sec}] ${r.label} — ${r.detail}`);
lines.push("", `RESULT: ${failed.length ? "FAIL" : "PASS"}`);
console.log(lines.join("\n"));
process.exit(failed.length ? 1 : 0);
