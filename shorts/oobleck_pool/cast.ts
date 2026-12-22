// Oobleck Pool · CAST: data only (styles and faces). Original designs; the shape of the character is the kit's.
// Rule: 2-4 big saturated shapes per character, readable by the hair or hat and one or two garments; at most ONE mark on the face.
import type { Style3 } from "../../kit/character/build";
import type { Face } from "../../kit/character/skeleton";

const SKIN = "#FFEBD6";
const BASE = { stripeA: "#FFCB3D", stripeB: "#FF6B4A", bandana: "#12B5B0", dots: "#FFF6E2", skin: SKIN, skinShade: [0.86, 0.80, 0.88] as [number, number, number] };

export interface CastMember { id: string; style: Style3; face: Face }

/** PIP · the hero: a lanky kid in a yellow-and-coral striped swim shirt, teal swim trunks, spiky teal hair, round eyes. No hat. */
export const PIP: CastMember = {
  id: "pip",
  style: {
    ...BASE, width: 0.92, seed: 17,
    clothes: [
      { t: "stripes", a: "#FFCB3D", b: "#FF6B4A" },
      { t: "band", s0: 0.0, s1: 0.33, color: "#0FA8A8" },
    ],
    hat: null,
    hair: { color: "#0DB7B2", theta: 0.74, amp: 0.15, spikes: 9, tufts: 5, vol: 0.1 },
  },
  face: { eyes: "O", mouth: "smile", eyesY: 0.02 },
};

/** MARLOW · the lifeguard: a stocky mocker in a red tank top and navy swim trunks, a straw hat with a blue band and a big moustache. */
export const MARLOW: CastMember = {
  id: "marlow",
  style: {
    ...BASE, width: 1.16, seed: 41,
    clothes: [
      { t: "plain", color: "#E63946" },
      { t: "open", s0: 0.6, s1: 1.16, a0: 0.30, a1: 0.44, inner: SKIN },
      { t: "band", s0: 0.0, s1: 0.25, color: "#23386B" },
    ],
    hat: { t: "straw", color: "#F4C95D", band: "#2F80ED" },
    hair: { color: "#3B2A26", theta: 0.92 },
    mark: { t: "mustache" },
  },
  face: { eyes: "moon", lid: 0.46, mouth: "smirk", mouthTilt: 0.14, brows: { ang: -0.06, height: 0.01 }, eyesY: 0.02 },
};

// ---------- face presets (the mouth of the narration never moves a character's lips; only Marlow's own line does) ----------
export const PIP_FACE = PIP.face;
export const PIP_RUN: Face = { eyes: "O", mouth: "teeth", mouthScale: 0.95, brows: { ang: 0.12, height: 0.02 }, eyesY: 0.02 };
export const PIP_HAPPY: Face = { eyes: "arc", mouth: "laugh", mouthOpen: 0.8, brows: { ang: 0.16, height: 0.05 }, eyesY: 0.0 };
export const PIP_SMUG: Face = { eyes: "moon", lid: 0.46, mouth: "smirk", mouthTilt: 0.14, eyesY: 0.02 };
export const PIP_OOPS: Face = { eyes: "big", look: [0, -0.12], mouth: "o", mouthOpen: 0.8, brows: { ang: 0.3, height: 0.04 }, eyesY: 0.01 };
export const PIP_SHRUG: Face = { eyes: "O", mouth: "wavy", brows: { ang: 0.34, height: 0.05 }, eyesY: 0.02 };
export const PIP_WATCH: Face = { eyes: "O", mouth: "smile", eyesY: 0.02 };
export const PIP_CHEER: Face = { eyes: "arc", mouth: "laugh", mouthOpen: 0.85, brows: { ang: 0.16, height: 0.05 }, eyesY: 0.0 };
export const PIP_BORED: Face = { eyes: "moon", lid: 0.55, mouth: "line", brows: { ang: -0.12, height: 0.0 }, eyesY: 0.02 };

export const MARLOW_SMUG = MARLOW.face;
export const MARLOW_LAUGH: Face = { eyes: "arc", mouth: "laugh", mouthOpen: 0.95, mouthScale: 1.1, brows: { ang: 0.18, height: 0.05 }, eyesY: 0.0 };
export const MARLOW_TAUNT: Face = { eyes: "moon", lid: 0.34, mouth: "smirk", mouthTilt: 0.2, mouthScale: 1.1, brows: { ang: 0.2, height: 0.04 }, eyesY: 0.02 };
export const MARLOW_SHOCK: Face = { eyes: "big", look: [0.1, -0.15], mouth: "o", mouthOpen: 0.9, mouthScale: 1.1, brows: { ang: 0.3, height: 0.08 }, eyesY: 0.0 };
export const MARLOW_WORRY: Face = { eyes: "O", mouth: "wavy", brows: { ang: 0.3, height: 0.05 }, eyesY: 0.02 };
export const MARLOW_WHISTLE: Face = { eyes: "O", mouth: "o", mouthOpen: 0.75, mouthScale: 0.55, brows: { ang: 0.22, height: 0.04 }, eyesY: 0.02 };
export const MARLOW_PANIC: Face = { eyes: "big", look: [0, 0.1], mouth: "o", mouthOpen: 1.0, mouthScale: 1.1, brows: { ang: 0.36, height: 0.09 }, eyesY: 0.0 };
