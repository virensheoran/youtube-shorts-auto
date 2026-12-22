// Oobleck Pool · THE SHOT: 30 s vertical short. One lightweight pool-deck set, two original 2D card characters,
// word-by-word captions from frame 0, and a looping last 40 frames that run straight back into frame 0.
//   npm.cmd run studio        (preview)      npm.cmd run still   (frame 36)      npm.cmd run check  (numbers only)
// Order inside every frame: world props (pure f(frame)) → camera (pure f(frame)) → characters rebuilt for the frame.
import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { buildCharacter, disposeCharacter, type Env } from "../../kit/character/build";
import { addSkeletonOverlay, skeletonDebugDefault } from "../../kit/character/debug";
import { mountWorld } from "./set";
import { POSES, marlowVisible } from "./acting";
import { poolCam, captionAt, WIDTH, HEIGHT, DECK_D, GUARD } from "./layout";
import { ramp } from "../../kit/character/motion";

export type OobleckPoolProps = {
  /** draw the solved skeleton over the characters (debug composition) */
  skeleton?: boolean;
  /** false = no captions (for checkers/flaw_scan.py: every word change would count as a pop) */
  captions?: boolean;
};

const FONT_NAME = "MontserratOobleck";
let fontPromise: Promise<void> | null = null;
/** Loads the bundled OFL font once (used by canvas signs AND by the DOM captions). Falls back quietly if it cannot load. */
function loadFont(): Promise<void> {
  if (fontPromise) return fontPromise;
  fontPromise = (async () => {
    try {
      const face = new FontFace(FONT_NAME, `url(${staticFile("fonts/Montserrat-ExtraBold.ttf")})`, { weight: "900", style: "normal" });
      await face.load();
      document.fonts.add(face);
      await document.fonts.ready;
    } catch (e) {
      console.error("OobleckPool: bundled font failed to load, falling back to Arial Black:", e);
    }
  })();
  return fontPromise;
}

/** bright key light from the front-left, expressed in the characters' D space (only the direction matters for blob shadows) */
const KEY_DIR = new THREE.Vector3(-0.42, 0.82, 0.52).normalize();

const Inner: React.FC<{ skeleton: boolean }> = ({ skeleton }) => {
  const F = useCurrentFrame();
  const { camera, scene, gl, invalidate } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  // the set is built synchronously on the first render (canvas signs only: no disk textures to wait for)
  const world = useMemo(() => mountWorld(scene), [scene]);
  const [handle] = useState(() => delayRender("Oobleck Pool set"));

  useEffect(() => {
    gl.toneMapping = THREE.NeutralToneMapping;
    gl.toneMappingExposure = 1.0;
    invalidate();
    // two frames for the first paint, then let the capture go
    requestAnimationFrame(() => {
      invalidate();
      requestAnimationFrame(() => { invalidate(); continueRender(handle); });
    });
  }, [gl, invalidate, handle]);

  // 1) props / pool / tank / fx for this frame (pure function of the frame)
  world.update(F);

  // 2) camera (one pure function, hard cuts): placed before the characters read it
  const s = poolCam(F);
  const cp = new THREE.Vector3(...s.pos), tp = new THREE.Vector3(...s.target);
  const fwd = tp.clone().sub(cp).normalize(), up = new THREE.Vector3(0, 1, 0).applyAxisAngle(fwd, THREE.MathUtils.degToRad(s.roll));
  cam.position.copy(cp); cam.up.copy(up); cam.lookAt(tp); cam.fov = s.fov; cam.near = 0.05; cam.far = 2500;
  cam.updateProjectionMatrix(); cam.updateMatrixWorld();

  // 3) characters: camera in the group's D space, then one build per character per frame
  useLayoutEffect(() => {
    const camD = world.chars.worldToLocal(cam.position.clone());
    const visible = (id: string) => (id === "marlow" ? marlowVisible(F) : true);
    // ground of the blob shadow in D (0 = pool surface, DECK_D = deck top)
    const groundOf = (id: string) => {
      if (id === "pip") return 0;
      return F < 684 ? DECK_D : DECK_D * (1 - ramp(F, 710, 722));
    };
    const built = POSES.filter((c) => visible(c.id)).map((c) => {
      const g = buildCharacter(c.pose(F), c.style, {
        cam: [camD.x, camD.y, camD.z], light: [KEY_DIR.x, KEY_DIR.y, KEY_DIR.z],
        ground: groundOf(c.id), shadow: "#225F70", shadowStrength: 0.34, shadowLength: 1,
      } as Env);
      if (skeleton) addSkeletonOverlay(g);
      let node: THREE.Object3D = g;
      const spin = c.spin(F);
      if (Math.abs(spin) > 1e-4) {
        // spin a 2D card about the vertical axis through its hips (the hero's mid-air spin)
        const hx = c.pose(F).hips[0], hz = c.pose(F).hips[2];
        const wrap = new THREE.Group(); wrap.position.set(hx, 0, hz); wrap.rotation.y = spin;
        g.position.set(-hx, 0, -hz); wrap.add(g); node = wrap;
      }
      world.chars.add(node);
      return { node, g };
    });
    invalidate();
    return () => built.forEach(({ node, g }) => { world.chars.remove(node); disposeCharacter(g); });
  });

  return null;
};

/** one bold white word at a time, centred around 70 % of the frame height, outlined thick, hard change on every word */
const Captions: React.FC = () => {
  const F = useCurrentFrame();
  const w = captionAt(F);
  if (!w) return null;
  const age = F - w.f0;                              // 0 on the word's first frame
  const pop = age < 5 ? 1.16 - 0.16 * (age / 4) : 1; // short punch-in, then still
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1410, height: 200, display: "flex", justifyContent: "center", alignItems: "center" }}>
        <span
          style={{
            fontFamily: `"${FONT_NAME}", "Arial Black", Arial, sans-serif`, fontWeight: 900, fontSize: 100, lineHeight: 1.05,
            color: "#FFFFFF", WebkitTextStroke: "15px #10233A", paintOrder: "stroke", letterSpacing: 1.5, textTransform: "uppercase",
            textShadow: "0 10px 0 rgba(16,35,58,0.35)", whiteSpace: "nowrap", transform: `scale(${pop}) rotate(-1.2deg)`,
          }}
        >
          {w.t}
        </span>
      </div>
    </AbsoluteFill>
  );
};

/** the canvas is only mounted once the bundled font is ready, so the painted signs never show a fallback face */
const Stage: React.FC<{ skeleton: boolean; captions: boolean }> = ({ skeleton, captions }) => {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("Oobleck Pool font"));
  useEffect(() => {
    let alive = true;
    loadFont().then(() => {
      if (!alive) return;
      setReady(true);
      requestAnimationFrame(() => continueRender(handle));
    });
    return () => { alive = false; };
  }, [handle]);
  return (
    <AbsoluteFill style={{ backgroundColor: "#8FD6F2" }}>
      {ready && (
        <ThreeCanvas width={WIDTH} height={HEIGHT} gl={{ antialias: true, stencil: false, powerPreference: "high-performance" }} camera={{ fov: 80, near: 0.05, far: 2500 }}>
          <Inner skeleton={skeleton} />
        </ThreeCanvas>
      )}
      {/* soft cool vignette pulls the eye to the centre */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 82% 74% at 50% 46%, rgba(0,0,0,0) 60%, rgba(10,45,70,0.30) 100%)", pointerEvents: "none" }} />
      {ready && captions && <Captions />}
    </AbsoluteFill>
  );
};

export const OobleckPool: React.FC<OobleckPoolProps> = ({ skeleton, captions = true }) => (
  <Stage skeleton={skeleton ?? skeletonDebugDefault()} captions={captions} />
);

// re-exported for docs/tests that want to know which guard frame hides him
export const GUARD_GONE_FRAME = GUARD.sinkGone;
