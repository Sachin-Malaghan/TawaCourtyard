export const runtime = {
  sandbox: false,
  unlimited: false,
  progress: null,
  paused: false,
  time: 0,
  persistent: true,
};
export const visuals = { world: null, cameraTarget: { x: 0, y: 3 }, radius: 0 };
export const interfaceState = {
  audioContext: null,
  mode: 'follow',
  focus: 0,
  tracked: null,
  zoom: 1,
  wideZoom: 1,
  pan: { x: 0, z: 16 },
  stick: [0, 0],
  keys: {},
  goal: null,
};
