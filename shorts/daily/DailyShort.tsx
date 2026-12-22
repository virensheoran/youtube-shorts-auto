// Daily Short · generic narrator scene built with the cartoon-shorts-kit character system and pool-deck set.
import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { buildCharacter, disposeCharacter, type Env } from "../../kit/character/build";
import { blinkAt, talk } from "../../kit/character/motion";
import { mountWorld } from "../oobleck_pool/set";
import { PIP, MARLOW } from "../oobleck_pool/cast";
import { WIDTH, HEIGHT, FPS, FRAMES, WORDS } from "./data";
import { DECK_D } from "../oobleck_pool/layout";

const KEY_DIR = new THREE.Vector3(-0.42, 0.82, 0.52).normalize();
const FONT_NAME = "MontserratDaily";
let fontPromise: Promise<void> | null = null;
function loadFont(): Promise<void> {
  if (fontPromise) return fontPromise;
  fontPromise = (async () => {
    try {
      const face = new FontFace(FONT_NAME, `url(${staticFile("fonts/Montserrat-ExtraBold.ttf")})`, { weight: "900", style: "normal" });
      await face.load();
      document.fonts.add(face);
      await document.fonts.ready;
    } catch { /* fallback to Arial Black */ }
  })();
  return fontPromise;
}

const Inner: React.FC = () => {
  const F = useCurrentFrame();
  const { camera, scene, gl, invalidate } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const world = useMemo(() => mountWorld(scene), [scene]);
  const [handle] = useState(() => delayRender("Daily short set"));

  useEffect(() => {
    gl.toneMapping = THREE.NeutralToneMapping;
    gl.toneMappingExposure = 1.0;
    invalidate();
    requestAnimationFrame(() => {
      invalidate();
      requestAnimationFrame(() => { invalidate(); continueRender(handle); });
    });
  }, [gl, invalidate, handle]);

  const p = F / Math.max(1, FRAMES - 1);
  cam.position.set(-0.35 + 0.35 * p, 2.2 + 0.06 * Math.sin(p * Math.PI * 2), 4.3 - 0.55 * p);
  cam.up.set(0, 1, 0);
  cam.lookAt(0, 1.3, 0.3);
  cam.fov = 72; cam.near = 0.05; cam.far = 2500;
  cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  world.update(F);

  useLayoutEffect(() => {
    const camD = world.chars.worldToLocal(cam.position.clone());
    const breath = 0.02 * Math.sin(F * 0.08);
    const blink = blinkAt(F, [45, 180, 320, 470, 620, 770, 920]);
    const talking = talk(F, WORDS).talking;
    const poseOf = (x: number, z: number, face: typeof PIP.face, lean: number, phase: number) => ({
      hips: [x, DECK_D + 1.21 + breath, z] as [number, number, number],
      turn: 0,
      lean: [0, lean] as [number, number],
      footR: { p: [x + 0.16, DECK_D + 0.034, z + 0.05] as [number, number, number], heading: 0.12, toe: 0 },
      footL: { p: [x - 0.16, DECK_D + 0.034, z - 0.04] as [number, number, number], heading: -0.12, toe: 0 },
      handR: [x + 0.55, DECK_D + 1.62 + 0.10 * Math.sin(F * 0.06 + phase), z + 0.3] as [number, number, number],
      handL: [x - 0.52, DECK_D + 1.5 + 0.07 * Math.cos(F * 0.05 + phase), z + 0.25] as [number, number, number],
      face: { ...face, blink, mouth: talking ? ("talk" as const) : face.mouth, mouthOpen: talking ? 0.75 : 0.15 },
    });
    const built = [
      { style: PIP.style, pose: poseOf(-0.78, 0.35, PIP.face, 0.02, 0) },
      { style: MARLOW.style, pose: poseOf(0.85, 0.2, MARLOW.face, -0.02, 1.8) },
    ].map(({ style, pose }) => {
      const g = buildCharacter(pose, style, {
        cam: [camD.x, camD.y, camD.z], light: [KEY_DIR.x, KEY_DIR.y, KEY_DIR.z],
        ground: DECK_D, shadow: "#225F70", shadowStrength: 0.34, shadowLength: 1,
      } as Env);
      world.chars.add(g);
      return g;
    });
    invalidate();
    return () => built.forEach((g) => { world.chars.remove(g); disposeCharacter(g); });
  });
  return null;
};

const Captions: React.FC = () => {
  const F = useCurrentFrame();
  const w = WORDS.find((x) => F >= x.f0 && F < x.f1);
  if (!w) return null;
  const age = F - w.f0;
  const pop = age < 5 ? 1.16 - 0.16 * (age / 4) : 1;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1410, height: 200, display: "flex", justifyContent: "center", alignItems: "center" }}>
        <span style={{
          fontFamily: `"${FONT_NAME}", "Arial Black", Arial, sans-serif`, fontWeight: 900, fontSize: 100, lineHeight: 1.05,
          color: "#FFFFFF", WebkitTextStroke: "15px #10233A", paintOrder: "stroke", letterSpacing: 1.5, textTransform: "uppercase",
          textShadow: "0 10px 0 rgba(16,35,58,0.35)", whiteSpace: "nowrap", transform: `scale(${pop}) rotate(-1.2deg)`,
        }}>{w.t}</span>
      </div>
    </AbsoluteFill>
  );
};

const Stage: React.FC = () => {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("Daily short font"));
  useEffect(() => {
    let alive = true;
    loadFont().then(() => { if (alive) { setReady(true); requestAnimationFrame(() => continueRender(handle)); } });
    return () => { alive = false; };
  }, [handle]);
  return (
    <AbsoluteFill style={{ backgroundColor: "#8FD6F2" }}>
      <Audio src={staticFile("daily/voice.wav")} />
      {ready && (
        <ThreeCanvas width={WIDTH} height={HEIGHT} gl={{ antialias: true, stencil: false, powerPreference: "high-performance" }} camera={{ fov: 72, near: 0.05, far: 2500 }}>
          <Inner />
        </ThreeCanvas>
      )}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 82% 74% at 50% 46%, rgba(0,0,0,0) 60%, rgba(10,45,70,0.30) 100%)", pointerEvents: "none" }} />
      {ready && <Captions />}
    </AbsoluteFill>
  );
};

export const DailyShort: React.FC = () => <Stage />;
