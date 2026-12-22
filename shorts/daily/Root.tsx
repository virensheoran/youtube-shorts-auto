import React from "react";
import { Composition } from "remotion";
import { DailyShort } from "./DailyShort";
import { FRAMES, FPS, WIDTH, HEIGHT } from "./data";

export const Root: React.FC = () => (
  <Composition id="DailyShort" component={DailyShort} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
);
