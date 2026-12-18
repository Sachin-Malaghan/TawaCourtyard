import {
  box,
  oval,
  cyl,
  shadow,
  stone,
  timber,
  gold,
  steel,
  wood,
  cream,
  dark,
  bulb,
} from './engine.js';

export function terminal(p, x, z, rank) {
  box(p, dark, x, 1.18, z, 0.54, 0.07, 0.39);
  box(p, steel, x, 1.3, z, 0.14, 0.29, 0.1);
  box(p, dark, x, 1.53, z, 0.58 + rank * 0.061, 0.43, 0.1).rotation.x = -0.3;
  box(p, 0x87dad0, x, 1.54, z + 0.063, 0.48 + rank * 0.061, 0.325, 0.02).rotation.x = -0.3;
  for (let i = 0; i < rank; i++) box(p, cream, x - 0.13 + i * 0.14, 1.55, z + 0.085, 0.07, 0.14, 0.026);
}
export function cabinets(p, x, z, w, ink, r = 1) {
  shadow(p, x, z, w * 1.5, 2.2);
  box(p, wood, x, 0.52, z, w, 0.98, 1.01);
  box(p, ink, x, 0.56, z + 0.04, w - 0.07, 0.84, 1.04);
  for (let a = -w * 0.5 + 0.23; a < w * 0.49; a += 0.29)
    box(p, r >= 2 ? gold : wood, x + a, 0.54, z + 0.57, 0.044, 0.78, 0.043);
  box(p, r === 3 ? gold : wood, x, 1, z, w + 0.1, 0.105, 1.14);
  box(p, r === 3 ? stone : cream, x, 1.096, z, w + 0.18, 0.124, 1.19);
}
export function office(p, v, s, hr, dispatch) {
  cabinets(p, -8, -5.49, 1.86, 0x344867, s.style);
  terminal(p, -7.65, -5.52, 2);
  if (hr) {
    box(p, wood, -8, 1.2, -8.39, 1.91, 2.4, 0.463);
    for (let j = 0; j < 3; j++) {
      box(p, gold, -8, 0.517 + j * 0.64, -8.153, 1.88, 0.04, 0.254);
      for (let i = 0; i < 7; i++)
        box(
          p,
          [cream, v.ink, v.accent][(i + j) % 3],
          -8.79 + i * 0.243,
          0.795 + j * 0.64,
          -8.171,
          0.211,
          0.5,
          0.244,
        );
    }
    for (let i = 0; i < s.training + 1; i++)
      box(p, i % 2 ? cream : v.accent, -8.47, 1.198 + i * 0.081, -5.42, 0.595, 0.069, 0.427);
  }
  if (dispatch) {
    cabinets(p, 8, -6.4, 1.62, v.ink, s.delivery);
    for (let i = 0; i < s.delivery; i++) {
      box(p, 0xd99354, 8, 1.336 + i * 0.44, -6.38, 1.03, 0.428, 0.717);
      box(p, cream, 8, 1.336 + i * 0.44, -6.38, 0.198, 0.432, 0.728);
    }
  }
}
