import React from "react";
import { Audio, Sequence, staticFile } from "remotion";
import timings from "./timings.json";
import {
  Scene1TitleProblem,
  Scene2SolutionPrivacy,
  Scene3UploadExtract,
  Scene4ConfirmAndFlags,
} from "./scenes/Scenes1to4";
import {
  Scene5ExplanationsUrdu,
  Scene6HistoryChartsDashboard,
  Scene7EvaluationClosing,
} from "./scenes/Scenes5to7";

const SCENE_COMPONENTS = {
  scene1: Scene1TitleProblem,
  scene2: Scene2SolutionPrivacy,
  scene3: Scene3UploadExtract,
  scene4: Scene4ConfirmAndFlags,
  scene5: Scene5ExplanationsUrdu,
  scene6: Scene6HistoryChartsDashboard,
  scene7: Scene7EvaluationClosing,
};

export const LabLensDemo = () => {
  return (
    <>
      {timings.scenes.map((scene) => {
        const Component = SCENE_COMPONENTS[scene.id];
        return (
          <Sequence
            key={scene.id}
            from={scene.startFrame}
            durationInFrames={scene.durationInFrames}
            name={scene.title}
          >
            <Component />
            <Audio src={staticFile(scene.audioFile)} />
          </Sequence>
        );
      })}
    </>
  );
};
