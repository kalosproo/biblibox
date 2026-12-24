import { getProject, val } from '@theatre/core';
import { createReel } from './reel-scene';

function track(values: number[]) {
  return {
    type: 'BasicKeyframedTrack',
    keyframes: values.map((value, i) => ({
      id: 'frame' + i, position: i / (values.length - 1), value,
      handles: [.68, 1, .22, 0], connectedRight: true,
    })),
  };
}

// A one-second cue: advance one spoke as the key light sweeps the face.
// Both ends match, so repeated cues never need a continuous render loop.
const project = getProject('Biblibox Projection', { state: {
  definitionVersion: '0.4.0',
  revisionHistory: ['projection-v1'],
  sheetsById: { Projector: {
    staticOverrides: { byObject: {} },
    sequence: {
      type: 'PositionalSequence', length: 1, subUnitsPerUnit: 30,
      tracksByObject: { Reel: {
        trackIdByPropPath: { '["turn"]': 'spin', '["light"]': 'glow', '["lean"]': 'tilt' },
        trackData: { spin: track([0, 1]), glow: track([0, .95, 0]), tilt: track([0, .13, 0]) },
      } },
    },
  } },
} });
const sheet = project.sheet('Projector');
const object = sheet.object('Reel', { turn: 0, light: 0, lean: 0 });

export function mountReel(canvas: HTMLCanvasElement) {
  const width = Math.ceil(Math.min(1440, canvas.clientWidth * Math.min(2, window.devicePixelRatio)) / 2) * 2;
  const scene = createReel(canvas, width);
  if (!scene) return;
  let alive = true;
  const sequence = sheet.sequence;
  const stop = object.onValuesChange(({turn,light,lean}) => {
    if (!alive) return;
    scene.paint(turn, light, lean);
    canvas.dataset.rendered = 'true';
  });
  const cue = () => {
    if (!alive || document.hidden || val(sequence.pointer.playing)) return;
    sequence.position = 0;
    void sequence.play();
  };
  void project.ready.then(cue);
  return { cue, dispose() {
    alive = false;
    stop();
    sequence.pause();
    scene.dispose();
    delete canvas.dataset.rendered;
  } };
}
