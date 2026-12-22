// Oobleck Pool · SET: one bright, lightweight 3D pool deck built from primitives + painted canvas signs.
// No HDRI, no textures from disk except the bundled font, no post-processing, no dynamic shadows: only a hemisphere
// light, one directional sun and the kit's own character shading. The animated props (pool colour, soup blobs, grains,
// tamper, boot stamp, slow pusher, doorway, bubbles, rings, whistle, hat) are pure functions of the frame.
import * as THREE from "three";
import { TANK, TANK_BOTTOM, SURF, DECK, POOL, TOWER, SEAT, FOOTREST_Y, GUARD, HAT_FROM, HERO, D_SCALE, REPRISE } from "./layout";
import { GRAIN_COUNT, grainLocal, grainRadius, tamperState, stampState, pusherState, doorGlow, DOOR, PUSHER } from "./mech";
import { guardMouthD } from "./acting";
import { ramp, smooth, clamp, mix } from "../../kit/character/motion";

const FONT = '"MontserratOobleck", "Arial Black", Arial, sans-serif';
const COL = {
  sky: "#8FD6F2", cream: "#FFF1DC", deck: "#F6E3C2", teal: "#2BB8C4", tealDeep: "#0FA8A8", coral: "#FF7A59", coralRed: "#E63946",
  yellow: "#FFD23A", navy: "#123B5A", white: "#FFF9EF", mint: "#DCEEE0", lawn: "#B9DCA8", grainA: "#FFE08A", grainB: "#FFD166", grainC: "#FFEBAA", grainD: "#F5C55A",
};

// ---------- materials & tiny builders ----------
const L = (color: string, extra: THREE.MeshLambertMaterialParameters = {}) => new THREE.MeshLambertMaterial({ color, ...extra });
const B = (color: string, extra: THREE.MeshBasicMaterialParameters = {}) => new THREE.MeshBasicMaterial({ color, ...extra });
const boxG = new THREE.BoxGeometry(1, 1, 1);
type Opts = { ry?: number; rx?: number; rz?: number };
function mesh(parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, o: Opts = {}): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz);
  if (o.ry !== undefined) m.rotation.y = o.ry; if (o.rx !== undefined) m.rotation.x = o.rx; if (o.rz !== undefined) m.rotation.z = o.rz;
  parent.add(m); return m;
}
const box = (parent: THREE.Object3D, mat: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number, o?: Opts) => mesh(parent, boxG, mat, x, y, z, w, h, d, o);

// ---------- canvas textures ----------
function makeCanvas(w: number, h: number) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
function canvasTex(c: HTMLCanvasElement) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; return t; }
function fitText(x: CanvasRenderingContext2D, text: string, cx: number, cy: number, maxW: number, size: number, fill: string, stroke?: string, strokeW = 0) {
  x.font = `900 ${size}px ${FONT}`; const m = x.measureText(text).width; if (m > maxW) { size = size * maxW / m; x.font = `900 ${size}px ${FONT}`; }
  x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round";
  if (stroke) { x.strokeStyle = stroke; x.lineWidth = strokeW; x.strokeText(text, cx, cy); }
  x.fillStyle = fill; x.fillText(text, cx, cy);
}
function signTex(w: number, h: number, bg: string, border: string, draw: (x: CanvasRenderingContext2D, w: number, h: number) => void) {
  const c = makeCanvas(w, h), x = c.getContext("2d")!;
  x.fillStyle = bg; x.fillRect(0, 0, w, h);
  if (border) { x.strokeStyle = border; x.lineWidth = Math.max(10, h * 0.075); x.lineJoin = "round"; const m = x.lineWidth * 1.1; x.strokeRect(m, m, w - 2 * m, h - 2 * m); }
  draw(x, w, h); return canvasTex(c);
}
function tiledTex(w: number, h: number, draw: (x: CanvasRenderingContext2D, w: number, h: number) => void, rx = 1, ry = 1) {
  const c = makeCanvas(w, h), x = c.getContext("2d")!; draw(x, w, h);
  const t = canvasTex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t;
}
const deckTexture = (rx: number, ry: number) => tiledTex(512, 512, (x, w, h) => {
  x.fillStyle = COL.deck; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? "#F9E8CA" : "#F3DDB8"; x.fillRect((i * w) / 2, (j * h) / 2, w / 2, h / 2); }
  x.strokeStyle = "#E2C79E"; x.lineWidth = 7;
  for (let k = 0; k <= 2; k++) { x.beginPath(); x.moveTo((k * w) / 2, 0); x.lineTo((k * w) / 2, h); x.stroke(); x.beginPath(); x.moveTo(0, (k * h) / 2); x.lineTo(w, (k * h) / 2); x.stroke(); }
  x.strokeStyle = "rgba(255,255,255,0.35)"; x.lineWidth = 3;
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) x.strokeRect((i * w) / 2 + 8, (j * h) / 2 + 8, w / 2 - 16, h / 2 - 16);
}, rx, ry);
const rimTexture = (rx: number) => tiledTex(256, 64, (x, w, h) => {
  x.fillStyle = "#FFF6E6"; x.fillRect(0, 0, w, h);
  x.fillStyle = COL.coral; x.fillRect(5, 5, w / 2 - 8, h - 10);
  x.fillStyle = COL.teal; x.fillRect(w / 2 + 3, 5, w / 2 - 8, h - 10);
  x.fillStyle = "rgba(255,255,255,0.28)"; x.fillRect(w / 2 + 10, 10, w / 2 - 22, 8); x.fillRect(12, 10, w / 2 - 22, 8);
}, rx, 1);

// =====================================================================================================
export function mountWorld(scene: THREE.Scene) {
  scene.background = new THREE.Color(COL.sky);
  // ---------- lights: a bright day, warm sun from the front-left, cool sky fill ----------
  const hemi = new THREE.HemisphereLight("#E6F7FF", "#FFE0B8", 1.55); scene.add(hemi);
  const sun = new THREE.DirectionalLight("#FFF2DC", 1.9); sun.position.set(-5, 9, 7); scene.add(sun);
  const fill = new THREE.DirectionalLight("#BFE6FF", 0.55); fill.position.set(6, 4, -4); scene.add(fill);
  const root = new THREE.Group(); scene.add(root);

  // ---------- sky: sun disc + flat clouds (they drift a little) ----------
  const sky = new THREE.Group(); root.add(sky);
  mesh(sky, new THREE.CircleGeometry(1.05, 28), B("#FFE88A", { fog: false }), -3.2, 5.9, -9.5);
  mesh(sky, new THREE.CircleGeometry(1.45, 28), B("#FFF3B8", { fog: false, transparent: true, opacity: 0.35 }), -3.2, 5.9, -9.55);
  const cloudMat = B("#FFFFFF", { fog: false, transparent: true, opacity: 0.94 }), ballG = new THREE.SphereGeometry(1, 12, 9);
  const clouds: THREE.Group[] = [];
  [[-4.6, 5.1, -9.0, 1.15], [2.4, 5.7, -9.4, 1.0], [5.6, 4.4, -9.2, 0.85], [-0.9, 4.55, -9.8, 0.7]].forEach(([x, y, z, s], k) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.userData.x0 = x; g.userData.speed = 0.0012 + k * 0.0004; sky.add(g);
    mesh(g, ballG, cloudMat, 0, 0, 0, 1.25 * s, 0.48 * s, 0.42 * s); mesh(g, ballG, cloudMat, 0.95 * s, -0.08 * s, 0, 0.85 * s, 0.38 * s, 0.38 * s);
    mesh(g, ballG, cloudMat, -0.95 * s, -0.12 * s, 0, 0.75 * s, 0.32 * s, 0.36 * s); clouds.push(g);
  });
  // far lawn + bushes + a small pastel pool house beyond the fence
  box(root, L(COL.lawn), 34, 0.1, 30, 0, -0.07, -5);
  const bushMat = L("#6FCB8A"), bushMat2 = L("#8AD99C");
  mesh(root, ballG, bushMat, -4.1, 2.45, -4.1, 1.9, 1.5, 1.2); mesh(root, ballG, bushMat2, -2.75, 2.3, -4.2, 1.25, 1.05, 1.0); mesh(root, ballG, bushMat, 4.35, 2.5, -4.1, 1.8, 1.55, 1.2);
  box(root, L("#9AD7F0"), 3.4, 2.1, 2.2, 4.6, 2.25, -5.4); box(root, L(COL.coral), 3.8, 0.28, 2.55, 4.6, 3.42, -5.3); box(root, L("#FFF8EA"), 0.7, 0.8, 0.08, 4.1, 2.4, -4.28); box(root, L("#FFF8EA"), 0.7, 0.8, 0.08, 5.1, 2.4, -4.28);
  box(root, L("#9AD7F0"), 2.6, 1.7, 2.0, -5.6, 2.05, -5.8); box(root, L("#FFB347"), 3.0, 0.25, 2.3, -5.6, 3.02, -5.7);
  mesh(root, ballG, bushMat, -7.6, 2.2, -4.6, 1.7, 1.35, 1.1);

  // ---------- deck slabs around the pool (top at DECK) ----------
  const deckMat = (rx: number, ry: number) => L("#FFFFFF", { map: deckTexture(rx, ry) });
  const yMid = DECK - 0.26, hDeck = 0.52;
  const frontC = (POOL.z1 + 5.3) / 2, frontD = 5.3 - POOL.z1;
  box(root, deckMat(9, 3), 10.4, hDeck, frontD, 0, yMid, frontC);
  const backC = (-3.25 + POOL.z0) / 2, backD = POOL.z0 + 3.25;
  box(root, deckMat(9, 2), 10.4, hDeck, backD, 0, yMid, backC);
  const leftW = POOL.x0 + 5.2, rightW = 5.2 - POOL.x1, sideD = POOL.z1 - POOL.z0, sideC = (POOL.z0 + POOL.z1) / 2;
  box(root, deckMat(2, 3), leftW, hDeck, sideD, (-5.2 + POOL.x0) / 2, yMid, sideC);
  box(root, deckMat(2, 3), rightW, hDeck, sideD, (5.2 + POOL.x1) / 2, yMid, sideC);
  // deck skirt edge for a painted thickness line
  const skirt = L("#E7CFA8");
  box(root, skirt, 10.4, 0.06, 0.04, 0, DECK - 0.03, 5.3);

  // tiled rim around the pool (alternating coral and teal, top 4 mm above the deck)
  const rimTop = DECK + 0.004, rimH = 0.03, rimW = 0.30;
  const rimY = rimTop - rimH / 2;
  box(root, L("#FFFFFF", { map: rimTexture((POOL.x1 - POOL.x0 + 2 * rimW) / 1.0) }), POOL.x1 - POOL.x0 + 2 * rimW, rimH, rimW, 0, rimY, POOL.z1 + rimW / 2);
  box(root, L("#FFFFFF", { map: rimTexture((POOL.x1 - POOL.x0 + 2 * rimW) / 1.0) }), POOL.x1 - POOL.x0 + 2 * rimW, rimH, rimW, 0, rimY, POOL.z0 - rimW / 2);
  box(root, L("#FFFFFF", { map: rimTexture(sideD / 1.0) }), sideD, rimH, rimW, POOL.x0 - rimW / 2, rimY, sideC, { ry: Math.PI / 2 });
  box(root, L("#FFFFFF", { map: rimTexture(sideD / 1.0) }), sideD, rimH, rimW, POOL.x1 + rimW / 2, rimY, sideC, { ry: Math.PI / 2 });

  // ---------- the oobleck pool: one opaque pale plane at SURF (it also hides whatever sinks below it) ----------
  const POOL_BASE = new THREE.Color("#E9F5E6"), POOL_SOUP = new THREE.Color("#FFE59A");
  const poolMat = L("#E9F5E6"); poolMat.color.copy(POOL_BASE);
  const poolW = POOL.x1 - POOL.x0, poolD = POOL.z1 - POOL.z0, poolCz = (POOL.z0 + POOL.z1) / 2;
  box(root, poolMat, poolW, 0.06, poolD, 0, SURF - 0.03, poolCz);
  // inner pool wall (a soft shadow line just under the rim) + pale surface swirls
  const innerWall = L("#CDE7DA");
  box(root, innerWall, poolW, 0.06, 0.03, 0, SURF - 0.075, POOL.z0 + 0.015);
  const swirlG = new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2);
  const swirlMatA = B("#F8FDF6", { transparent: true, opacity: 0.55, depthWrite: false }), swirlMatB = B("#D8EFE2", { transparent: true, opacity: 0.5, depthWrite: false });
  [[-1.8, 0.9, 0.75, 0.32, swirlMatA], [-0.4, 1.2, 0.6, 0.26, swirlMatB], [1.9, 0.2, 0.7, 0.3, swirlMatA], [-1.3, -0.35, 0.85, 0.3, swirlMatB], [0.7, -0.55, 0.7, 0.26, swirlMatA], [2.1, 1.15, 0.55, 0.22, swirlMatB]].forEach(([x, z, sx, sz, mat], k) => {
    const m = mesh(root, swirlG, mat as THREE.Material, x as number, SURF + 0.0025 + k * 0.0002, z as number, sx as number, 1, sz as number); m.renderOrder = -4;
  });
  // soup blobs: creamy swirls that swell when the pool turns into soup (f300-358)
  const soupMat = B("#FFF3C2", { transparent: true, opacity: 0.88, depthWrite: false });
  const soupBlobs = [[0.95, 0.35, 0.55, 0.30, 0.0], [0.18, 0.52, 0.62, 0.28, 1.3], [0.72, 0.02, 0.5, 0.25, 2.4], [1.22, 0.62, 0.38, 0.2, 3.1], [-0.25, 0.25, 0.4, 0.2, 4.3], [0.5, 0.85, 0.45, 0.18, 5.2]].map(([x, z, sx, sz, ph], k) => {
    const m = mesh(root, swirlG, soupMat, x, SURF + 0.006 + k * 0.0003, z, 0.001, 1, 0.001); m.visible = false; m.userData = { x, z, sx, sz, ph }; m.renderOrder = -3; return m;
  });

  // ---------- back fence, boards and signs ----------
  const fence = new THREE.Group(); root.add(fence);
  box(fence, L(COL.cream), 10.4, 1.62, 0.14, 0, DECK + 0.81, -3.02);
  box(fence, L(COL.teal), 10.4, 0.22, 0.04, 0, 1.02, -2.935);
  box(fence, L(COL.teal), 10.5, 0.13, 0.22, 0, 2.10, -3.02);
  const postMat = L(COL.coral), postW = 0.15;
  [-4.95, -3.35, -1.15, 0.35, 2.05, 3.45, 4.95].forEach((x) => { box(fence, postMat, postW, 1.74, 0.2, x, DECK + 0.87, -2.9); box(fence, L(COL.yellow), postW + 0.08, 0.1, 0.26, x, 2.22, -2.9); });

  const signBoard = (texW: number, texH: number, w: number, h: number, frame: string, tex: THREE.Texture, x: number, y: number, z: number, frameD = 0.08) => {
    const g = new THREE.Group(); g.position.set(x, y, z); root.add(g);
    box(g, L(frame), w + 0.1, h + 0.1, frameD, 0, 0, 0);
    const p = mesh(g, new THREE.PlaneGeometry(1, 1), B("#FFFFFF", { map: tex }), 0, 0, frameD / 2 + 0.006, w, h, 1); p.renderOrder = 0; return g;
  };
  const oobleckTex = signTex(1024, 280, COL.yellow, COL.coralRed, (x, w, h) => fitText(x, "OOBLECK", w / 2, h / 2 + 6, w - 130, 210, COL.navy, "#FFFFFF", 16));
  signBoard(1024, 280, 3.6, 0.98, COL.coral, oobleckTex, 0.5, 2.74, -2.86, 0.1);
  const cornTex = signTex(900, 230, "#FFF7E6", COL.tealDeep, (x, w, h) => fitText(x, "CORNSTARCH", w / 2, h / 2 + 4, w - 90, 138, COL.navy, "#FFFFFF", 12));
  signBoard(900, 230, 2.05, 0.52, COL.teal, cornTex, -2.62, 1.52, -2.86, 0.08);
  const deepTex = signTex(900, 230, COL.coral, "#FFF1D6", (x, w, h) => fitText(x, "DEEP END", w / 2, h / 2 + 4, w - 96, 136, "#FFFFFF", COL.navy, 10));
  signBoard(900, 230, 1.85, 0.48, COL.coralRed, deepTex, 3.62, 1.52, -2.86, 0.08);
  const tinyTex = signTex(720, 200, "#FFFFFF", COL.tealDeep, (x, w, h) => fitText(x, "OOBLECK LANE", w / 2, h / 2 + 3, w - 70, 110, COL.tealDeep));
  signBoard(720, 200, 1.25, 0.35, COL.tealDeep, tinyTex, -4.05, 1.52, -2.86, 0.07);
  const swimTex = signTex(720, 200, "#FFFFFF", COL.coral, (x, w, h) => fitText(x, "NO DIVING", w / 2, h / 2 + 3, w - 70, 112, COL.coralRed));
  signBoard(720, 200, 1.25, 0.35, COL.coral, swimTex, 0.45, 1.52, -2.86, 0.07);

  // ---------- lifeguard tower (right back deck): seat top at TOWER.topY = hips height of the seated guard ----------
  const tower = new THREE.Group(); root.add(tower);
  const white = L(COL.white), red = L(COL.coralRed), navy = L(COL.navy), teal = L(COL.teal);
  const twX = TOWER.x, twZ = TOWER.z, hw = TOWER.halfW, hd = TOWER.halfD, topY = TOWER.topY;
  [[-hw, -hd], [hw, -hd], [-hw, hd], [hw, hd]].forEach(([dx, dz]) => { box(tower, white, 0.11, topY - DECK - 0.06, 0.11, twX + dx, DECK + (topY - DECK - 0.06) / 2, twZ + dz); });
  box(tower, white, 2 * hw + 0.14, 0.08, 2 * hd + 0.14, twX, topY - 0.10, twZ);                       // platform (top 1.41)
  box(tower, red, 1.1, 0.06, 0.68, twX, topY - 0.03, twZ);                                           // red cushion (top = topY = 1.47)
  box(tower, white, 1.2, 0.62, 0.07, twX, topY + 0.34, twZ - hd - 0.03);                             // backrest
  box(tower, red, 1.28, 0.08, 0.12, twX, topY + 0.67, twZ - hd - 0.03);                              // backrest cap
  // X braces under the seat at the back
  box(tower, L("#E8D7BE"), 0.07, 1.18, 0.05, twX, 0.93, twZ - hd - 0.06, { rz: 0.72 });
  box(tower, L("#E8D7BE"), 0.07, 1.18, 0.05, twX, 0.93, twZ - hd - 0.06, { rz: -0.72 });
  // front rail + footrest bar on two hangers (footrest top at FOOTREST_Y)
  const restZ = (SEAT.zD + SEAT.footDzFwd) * D_SCALE, restY = FOOTREST_Y;
  box(tower, white, 0.64, 0.07, 0.30, twX, restY - 0.035, restZ);
  [twX - 0.29, twX + 0.29].forEach((x) => { box(tower, L("#E8D7BE"), 0.055, topY - 0.14 - restY + 0.04, 0.055, x, (topY - 0.14 + restY) / 2, restZ); });
  // ladder on the right side
  [twZ - 0.16, twZ + 0.16].forEach((z) => { box(tower, white, 0.06, topY - DECK + 0.08, 0.06, twX + hw + 0.12, DECK + (topY - DECK) / 2 + 0.04, z); });
  [0.62, 0.86, 1.10, 1.34].forEach((y) => { box(tower, L(COL.yellow), 0.055, 0.055, 0.38, twX + hw + 0.12, y, twZ); });
  const guardTex = signTex(900, 230, COL.coralRed, "#FFFFFF", (x, w, h) => fitText(x, "LIFEGUARD", w / 2, h / 2 + 4, w - 96, 138, "#FFFFFF", COL.navy, 8));
  mesh(tower, new THREE.PlaneGeometry(1.02, 0.28), B("#FFFFFF", { map: guardTex }), twX, topY + 0.35, twZ - hd + 0.012);
  // life ring leaning on the tower's right leg
  const ring = new THREE.Group(); ring.position.set(twX + hw + 0.25, DECK + 0.36, twZ + hd + 0.42); ring.rotation.set(-0.16, 0.25, 0.12); tower.add(ring);
  mesh(ring, new THREE.TorusGeometry(0.27, 0.085, 10, 26), red, 0, 0, 0);
  [[0.27, 0, 0], [-0.27, 0, 0], [0, 0.27, 0], [0, -0.27, 0]].forEach(([x, y]) => { mesh(ring, new THREE.TorusGeometry(0.27, 0.092, 10, 5, 0.45), white, x, y, 0.004); });
  // NO RUNNING sandwich board on the back-left deck, leaning on the fence (out of every camera path)
  const noRunTex = signTex(720, 470, "#FFFFFF", COL.coralRed, (x, w, h) => { fitText(x, "NO", w / 2, h * 0.27, w - 130, 190, COL.coralRed); fitText(x, "RUNNING", w / 2, h * 0.68, w - 96, 172, COL.coralRed); });
  const noRun = new THREE.Group(); noRun.position.set(-1.75, DECK + 0.30, -2.55); noRun.rotation.set(-0.10, 0.55, 0); root.add(noRun);
  box(noRun, L(COL.coralRed), 0.84, 0.56, 0.07, 0, 0, 0);
  mesh(noRun, new THREE.PlaneGeometry(0.76, 0.48), B("#FFFFFF", { map: noRunTex }), 0, 0, 0.04);
  box(noRun, white, 0.8, 0.05, 0.44, 0, -0.30, -0.16, { rx: 0.28 });

  // ---------- pool props: lane floats, cornstarch box ----------
  const floatG = new THREE.SphereGeometry(0.095, 14, 10);
  [0.45, 0.1, -0.25, -0.6, -0.95].forEach((z, k) => { mesh(root, floatG, k % 2 ? white : red, -2.42, SURF + 0.062, z, 1.25, 0.86, 1.25); });
  mesh(root, new THREE.CylinderGeometry(0.018, 0.018, 1.8, 8), B("#FFF9EF"), -2.42, SURF + 0.042, -0.25, 1, 1, 1, { rx: Math.PI / 2 });
  // cornstarch box on the left front deck (a world sign, not a label over the frame)
  const cornBoxTex = signTex(640, 800, COL.yellow, COL.coral, (x, w, h) => {
    fitText(x, "CORN", w / 2, h * 0.30, w - 110, 150, COL.navy);
    fitText(x, "STARCH", w / 2, h * 0.50, w - 86, 150, COL.navy);
    x.fillStyle = COL.teal; x.beginPath(); x.ellipse(w / 2, h * 0.74, w * 0.25, h * 0.1, 0, 0, Math.PI * 2); x.fill();
    fitText(x, "100% STIFF", w / 2, h * 0.74, w - 210, 42, "#FFFFFF");
  });
  const cbox = new THREE.Group(); cbox.position.set(-3.05, DECK + 0.31, 2.95); cbox.rotation.y = 0.28; root.add(cbox);
  box(cbox, L(COL.yellow), 0.42, 0.62, 0.28, 0, 0, 0); box(cbox, L(COL.coral), 0.46, 0.07, 0.31, 0, 0.31, 0);
  mesh(cbox, new THREE.PlaneGeometry(0.36, 0.46), B("#FFFFFF", { map: cornBoxTex }), 0, -0.03, 0.145);
  const cbox2 = new THREE.Group(); cbox2.position.set(-2.55, DECK + 0.20, 3.15); cbox2.rotation.y = -0.42; root.add(cbox2);
  box(cbox2, L("#FFB347"), 0.34, 0.38, 0.24, 0, 0, 0); box(cbox2, L("#FFF7E6"), 0.37, 0.05, 0.27, 0, 0.19, 0);
  mesh(cbox2, new THREE.PlaneGeometry(0.28, 0.2), B("#FFF7E6"), 0, -0.01, 0.125);

  // pennant string across the back of the deck
  const pennant = new THREE.Group(); root.add(pennant);
  mesh(pennant, new THREE.CylinderGeometry(0.014, 0.014, 9.6, 6), B("#FFF9EF"), 0, 2.22, -2.5, 1, 1, 1, { rz: Math.PI / 2 });
  const coneG = new THREE.ConeGeometry(0.17, 0.34, 3);
  const flagMats = [L(COL.coral), L(COL.yellow), L(COL.teal), L(COL.white)];
  for (let i = 0; i < 9; i++) { const x = -4.0 + i * 1.0, g = new THREE.Group(); g.position.set(x, 2.2, -2.5); g.rotation.y = Math.PI / 6; g.rotation.z = 0.10 * Math.sin(i * 1.7); pennant.add(g);
    mesh(g, coneG, flagMats[i % 4], 0, -0.17, 0, 0.92, 1, 0.3); }

  // =================== GRAIN TANK (the mechanism cross-section on the front-left deck) ===================
  const tankBase = new THREE.Group(); tankBase.position.set(TANK.x, 0, TANK.z); root.add(tankBase);
  const pedH = TANK_BOTTOM - 0.03 - DECK;
  box(tankBase, L(COL.coral), TANK.w + 0.24, pedH, TANK.d + 0.26, 0, DECK + pedH / 2, 0);
  box(tankBase, L("#FFF3D6"), TANK.w + 0.32, 0.06, TANK.d + 0.34, 0, TANK_BOTTOM - 0.03, 0);
  box(tankBase, L("#FFF3D6"), TANK.w + 0.32, 0.10, TANK.d + 0.34, 0, DECK + 0.05, 0);
  const tankSignTex = signTex(900, 330, "#FFF3D6", COL.navy, (x, w, h) => { fitText(x, "GRAIN TANK", w / 2, h * 0.33, w - 100, 126, COL.navy); fitText(x, "CORNSTARCH + WATER", w / 2, h * 0.70, w - 130, 62, COL.tealDeep); });
  mesh(tankBase, new THREE.PlaneGeometry(1.12, 0.41), B("#FFFFFF", { map: tankSignTex }), 0, DECK + pedH / 2 + 0.01, TANK.d / 2 + 0.132);
  // tank body: dark frame posts, floor plate, glass panes
  const fMat = L(COL.navy), e = 0.03, tb = TANK_BOTTOM, th = TANK.h, yC = tb + th / 2;
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => { box(tankBase, fMat, 0.06, th + 0.08, 0.06, sx * (TANK.w / 2), yC, sz * (TANK.d / 2)); });
  const hw2 = TANK.w / 2 + 0.01, hd2 = TANK.d / 2 + 0.01;
  [tb - 0.01, tb + th + 0.01].forEach((y) => { box(tankBase, fMat, TANK.w + 0.07, 0.055, 0.06, 0, y, -hd2); box(tankBase, fMat, TANK.w + 0.07, 0.055, 0.06, 0, y, hd2); box(tankBase, fMat, 0.06, 0.055, TANK.d + 0.07, -hw2, y, 0); box(tankBase, fMat, 0.06, 0.055, TANK.d + 0.07, hw2, y, 0); });
  box(tankBase, L("#BFE9F2"), TANK.w - 0.08, 0.025, TANK.d - 0.08, 0, tb - 0.012, 0);
  box(tankBase, L("#D6F0F5"), TANK.w - 0.09, th - 0.12, 0.02, 0, yC, -TANK.d / 2 + 0.04);   // pale back wall: depth behind the grains
  box(tankBase, L("#A9DFEA"), TANK.w - 0.09, 0.02, TANK.d - 0.1, 0, tb + 0.004, 0);        // interior floor
  const glassMat = B("#CFF3FF", { transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
  mesh(tankBase, new THREE.PlaneGeometry(TANK.w - 0.08, th), glassMat, 0, yC, TANK.d / 2 - e);
  mesh(tankBase, new THREE.PlaneGeometry(TANK.d - 0.08, th), glassMat, -TANK.w / 2 + e, yC, 0, 1, 1, 1, { ry: -Math.PI / 2 });
  const shine = B("#FFFFFF", { transparent: true, opacity: 0.38, depthWrite: false });
  mesh(tankBase, new THREE.PlaneGeometry(0.09, 0.6), shine, -0.42, yC + 0.06, TANK.d / 2 - 0.02, 1, 1, 1, { rz: -0.35 });
  mesh(tankBase, new THREE.PlaneGeometry(0.05, 0.42), shine, -0.29, yC - 0.02, TANK.d / 2 - 0.02, 1, 1, 1, { rz: -0.35 });

  // everything inside the tank lives in TANK-LOCAL metres (origin at x=-3.4, y=TANK_BOTTOM, z=2.1)
  const tankLocal = new THREE.Group(); tankLocal.position.set(TANK.x, TANK_BOTTOM, TANK.z); root.add(tankLocal);
  // the little doorway frame
  const doorMat = B(COL.yellow, { transparent: true, opacity: 0.5 });
  const door = new THREE.Group(); door.position.set(0, 0, DOOR.z); tankLocal.add(door);
  const postH = DOOR.lintelY - DOOR.bottom;
  box(door, doorMat, DOOR.postHalf * 2, postH, 0.035, -DOOR.postX, DOOR.bottom + postH / 2, 0);
  box(door, doorMat, DOOR.postHalf * 2, postH, 0.035, DOOR.postX, DOOR.bottom + postH / 2, 0);
  box(door, doorMat, 2 * DOOR.postX + DOOR.postHalf * 2, DOOR.lintelHalf * 2, 0.035, 0, DOOR.lintelY, 0);
  box(door, L(COL.yellow), 0.08, 0.05, 0.04, 0, DOOR.lintelY + 0.05, DOOR.z);     // door sign: tiny knob above the lintel
  // grains
  const grainG = new THREE.SphereGeometry(1, 14, 10);
  const grainMats = [L(COL.grainA), L(COL.grainB), L(COL.grainC), L(COL.grainD)];
  const grains: THREE.Mesh[] = [];
  for (let i = 0; i < GRAIN_COUNT; i++) { const m = mesh(tankLocal, grainG, grainMats[i % 4], 0, 0.1, 0, grainRadius(i), grainRadius(i), grainRadius(i)); grains.push(m); }
  // the WHACK tamper: wide plate + handle (origin of the group sits at the plate's top edge, moved by tamperState)
  const tamper = new THREE.Group(); tankLocal.add(tamper);
  box(tamper, L(COL.tealDeep), 1.10, 0.11, 0.46, 0, 0.055, 0);
  box(tamper, L("#FFF3D6"), 1.10, 0.03, 0.05, 0, 0.065, 0.235);
  box(tamper, L(COL.navy), 0.07, 0.9, 0.07, 0, 0.11 + 0.45, 0);
  box(tamper, L(COL.coral), 0.2, 0.07, 0.12, 0, 0.11 + 0.9, 0);
  // the STOMP boot: sole, shaft, white cuff (group origin at the sole's bottom)
  const stamp = new THREE.Group(); tankLocal.add(stamp);
  box(stamp, L(COL.coralRed), 0.50, 0.10, 0.40, 0, 0.05, 0);
  box(stamp, L("#9E1B2A"), 0.42, 0.045, 0.14, 0, 0.022, -0.11);
  box(stamp, L(COL.coralRed), 0.30, 0.82, 0.26, 0, 0.10 + 0.41, -0.02);
  box(stamp, L(COL.white), 0.35, 0.09, 0.31, 0, 0.10 + 0.86, -0.02);
  box(stamp, L(COL.yellow), 0.05, 0.24, 0.02, 0, 0.56, 0.12);
  // the SLOW pusher: coral plate + rod entering from the left wall
  const pusher = new THREE.Group(); tankLocal.add(pusher);
  box(pusher, L(COL.coral), PUSHER.halfT * 2, PUSHER.top - PUSHER.bottom, PUSHER.halfD * 2, 0, (PUSHER.top + PUSHER.bottom) / 2, 0);
  box(pusher, L(COL.navy), 0.66, 0.055, 0.055, -0.36, 0.36, 0);
  box(pusher, L(COL.yellow), 0.10, 0.11, 0.11, -0.69, 0.36, 0);

  // =================== dynamic props in the pool ===================
  const fx = new THREE.Group(); root.add(fx);
  // ripples: flat rings on the surface
  const ringG = new THREE.RingGeometry(0.82, 1.0, 30).rotateX(-Math.PI / 2);
  const ringMat = B("#FFFFFF", { transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide });
  const heroX = HERO.xD * D_SCALE, heroZ = HERO.zD * D_SCALE, guardX = 2.90 * D_SCALE, guardZ = 2.93 * D_SCALE;
  const RING_SPECS = [
    ...[[300, heroX, heroZ, 0.72], [318, heroX, heroZ, 0.62], [336, heroX, heroZ, 0.55]].map(([f, x, z, m]) => ({ f, x, z, max: m, life: 24 })),
    ...[[734, guardX, guardZ, 0.62], [752, guardX, guardZ, 0.58], [770, guardX, guardZ, 0.52], [829, guardX, guardZ, 0.55], [840, guardX, guardZ, 0.62]].map(([f, x, z, m]) => ({ f, x, z, max: m, life: 22 })),
  ];
  const ripples = RING_SPECS.map((s, k) => { const m = mesh(fx, ringG, ringMat.clone(), s.x, SURF + 0.014 + k * 0.0004, s.z, 0.01, 1, 0.01); m.visible = false; return m; });
  // bubbles when the lifeguard goes under
  const bubG = new THREE.SphereGeometry(1, 10, 8), bubMat = B("#F2FCFF", { transparent: true, opacity: 0.8, depthWrite: false });
  const bubbles = [0, 1, 2, 3, 4, 5].map((k) => { const m = mesh(fx, bubG, bubMat, guardX, SURF, guardZ, 0.03, 0.03, 0.03); m.visible = false; return m; });
  // floating straw hat after he is gone
  const hatProp = new THREE.Group(); hatProp.position.set(guardX + 0.03, SURF + 0.03, guardZ + 0.02); fx.add(hatProp);
  mesh(hatProp, new THREE.CylinderGeometry(0.34, 0.36, 0.04, 26), L("#F4C95D"), 0, 0, 0);
  mesh(hatProp, new THREE.CylinderGeometry(0.155, 0.2, 0.19, 22), L("#F4C95D"), 0, 0.10, 0);
  mesh(hatProp, new THREE.CylinderGeometry(0.202, 0.208, 0.06, 22), L("#2F80ED"), 0, 0.055, 0);
  mesh(hatProp, new THREE.CylinderGeometry(0.35, 0.35, 0.012, 26), L("#D9A93F"), 0, -0.026, 0);
  hatProp.visible = false;
  // whistle (yellow) at his mouth
  const whistle = new THREE.Group(); fx.add(whistle);
  mesh(whistle, new THREE.CylinderGeometry(0.024, 0.024, 0.085, 10), B("#FFD23A"), 0, 0, 0, 1, 1, 1, { rz: Math.PI / 2 });
  box(whistle, B("#FFD23A"), 0.035, 0.034, 0.034, -0.055, 0.018, 0);
  whistle.visible = false;
  // TWEET! burst sprite
  const tweetC = makeCanvas(512, 256), tx = tweetC.getContext("2d")!;
  tx.save(); tx.translate(256, 128); tx.rotate(-0.12);
  tx.font = `900 112px ${FONT}`; tx.textAlign = "center"; tx.textBaseline = "middle"; tx.lineJoin = "round";
  tx.strokeStyle = "#132A45"; tx.lineWidth = 26; tx.strokeText("TWEET!", 0, 0); tx.fillStyle = "#FFE04A"; tx.fillText("TWEET!", 0, 0); tx.restore();
  const tweetMat = new THREE.SpriteMaterial({ map: canvasTex(tweetC), transparent: true, depthWrite: false });
  const tweet = new THREE.Sprite(tweetMat); tweet.visible = false; fx.add(tweet);
  // a little star burst behind the sprite
  const burstG = new THREE.CircleGeometry(1, 16);
  const burst = mesh(fx, burstG, B("#FFF6C2", { transparent: true, opacity: 0.85, depthWrite: false }), 0, 0.6, 1.8, 0.001, 0.001, 1); burst.visible = false;

  // characters' group: hangs at the pool surface, 1 unit = 1 D
  const chars = new THREE.Group(); chars.position.set(0, SURF, 0); chars.scale.setScalar(D_SCALE); scene.add(chars);

  const update = (F: number) => {
    // pool soup colour and creamy swirls
    const soup = ramp(F, 300, 344) * (1 - ramp(F, 420, 560));
    poolMat.color.copy(POOL_BASE).lerp(POOL_SOUP, soup);
    for (const b of soupBlobs) {
      const u = b.userData, k = soup * (1 + 0.06 * Math.sin(F * 0.45 + u.ph));
      b.visible = soup > 0.015; b.scale.set(Math.max(0.001, u.sx * 1.05 * k), 1, Math.max(0.001, u.sz * 1.05 * k));
      b.position.x = u.x + 0.03 * Math.sin(F * 0.21 + u.ph); b.position.z = u.z + 0.02 * Math.cos(F * 0.17 + u.ph);
    }
    // grains
    for (let i = 0; i < grains.length; i++) { const s = grainLocal(F, i), m = grains[i]; m.position.set(s.x, s.y, s.z); m.scale.setScalar(s.r); }
    // tamper / stamp / pusher / doorway
    const tp = tamperState(F); tamper.visible = tp.visible; if (tp.visible) tamper.position.y = tp.bottom;
    const st = stampState(F); stamp.visible = st.visible; if (st.visible) stamp.position.y = st.bottom;
    const ps = pusherState(F); pusher.visible = ps.visible; if (ps.visible) pusher.position.x = ps.x;
    const dg = doorGlow(F); doorMat.opacity = dg; doorMat.color.set(COL.yellow).lerp(new THREE.Color("#FFF6B8"), Math.max(0, dg - 0.25));
    // ripples
    RING_SPECS.forEach((s, k) => { const p = (F - s.f) / s.life, m = ripples[k]; if (p < 0 || p > 1) { m.visible = false; return; }
      m.visible = true; const sc = 0.16 + s.max * smooth(p); m.scale.set(sc, 1, sc); (m.material as THREE.MeshBasicMaterial).opacity = 0.62 * (1 - p) * Math.min(1, p * 8 + 0.25); });
    // bubbles
    bubbles.forEach((m, k) => {
      const active = F >= 760 && F <= 860; const ph = ((F + k * 5.5) % 21) / 21;
      if (!active) { m.visible = false; return; }
      m.visible = true; const r = 0.028 + 0.012 * ((k * 7) % 3) + 0.02 * ph;
      m.position.set(guardX + [0.24, -0.2, 0.06, -0.12, 0.3, -0.28][k] + 0.03 * Math.sin(F * 0.2 + k), SURF + 0.03 + ph * 0.55, guardZ + [0.12, 0.2, -0.06, 0.25, -0.12, 0.1][k]);
      m.scale.set(r, r, r);
    });
    // floating hat
    hatProp.visible = F >= HAT_FROM;
    if (hatProp.visible) { const u = (F - HAT_FROM) / 30; hatProp.position.y = SURF + 0.022 + 0.018 * Math.sin(F * 0.28); hatProp.rotation.set(0.10 + 0.05 * Math.sin(F * 0.21), 0.3 + 0.1 * u, 0.14 * Math.sin(F * 0.24 + 1)); }
    // whistle + TWEET!
    const showWhistle = F >= 799 && F < GUARD.sinkGone && F < 846;
    whistle.visible = showWhistle;
    if (showWhistle) { const m = guardMouthD(F); whistle.position.set(m[0] * D_SCALE + 0.045, SURF + m[1] * D_SCALE - 0.012, m[2] * D_SCALE + 0.03); whistle.rotation.set(0, 0.2, 0.12); }
    const tw = (F - 818) / 20; const twOn = tw >= 0 && tw <= 1;
    tweet.visible = twOn; burst.visible = twOn;
    if (twOn) { const m = guardMouthD(F), pop = Math.sin(Math.PI * Math.pow(clamp(tw), 0.7)) * (1 + 0.12 * Math.sin(F * 1.9));
      const wx = m[0] * D_SCALE + 0.58, wy = SURF + m[1] * D_SCALE + 0.42, wz = m[2] * D_SCALE + 0.25;
      tweet.position.set(wx, wy, wz); tweet.scale.set(0.86 * (0.6 + 0.4 * pop), 0.43 * (0.6 + 0.4 * pop), 1);
      burst.position.set(wx, wy, wz - 0.02); burst.scale.set(0.46 * pop, 0.30 * pop, 1); burst.rotation.z = 0.5 * tw; }
    // clouds drift gently back and forth (smooth, so the last frames join frame 0 without a jump)
    for (const c of clouds) c.position.x = c.userData.x0 + 1.4 * Math.sin(F * 0.021 + c.userData.x0 * 0.9);
  };

  return { root, chars, update, poolMat };
}

export type World = ReturnType<typeof mountWorld>;
