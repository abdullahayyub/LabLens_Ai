import React from "react";
import { Composition } from "remotion";
import { LabLensDemo } from "./LabLensDemo";
import timings from "./timings.json";

export const RemotionRoot = () => {
  return (
    <Composition
      id="LabLensDemo"
      component={LabLensDemo}
      durationInFrames={timings.totalFrames}
      fps={timings.fps}
      width={1920}
      height={1080}
    />
  );
};
