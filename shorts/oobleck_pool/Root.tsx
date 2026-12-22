// Oobleck Pool · the compositions Remotion can see: captioned master, a clean copy for the flaw scanner, and a skeleton debug view.
import React from "react";
import { Composition } from "remotion";
import { OobleckPool } from "./OobleckPool";
import { FRAMES, FPS, WIDTH, HEIGHT } from "./layout";

export const Root: React.FC = () => (
  <>
    <Composition id="OobleckPool" component={OobleckPool} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ skeleton: false, captions: true }} />
    {/* the same short without captions, to scan the render with checkers/flaw_scan.py */}
    <Composition id="OobleckPoolNoCaptions" component={OobleckPool} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ skeleton: false, captions: false }} />
    {/* debug: the solved skeleton over the characters, to check feet, knees and hands */}
    <Composition id="OobleckPoolSkeleton" component={OobleckPool} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ skeleton: true, captions: true }} />
  </>
);
