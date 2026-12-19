import { reserves } from '../content/districts.js';
import { box, cream, cyl, gold, group, oval, sign, wood } from './engine.js';

// Small architectural models on survey plots show the future uses across the street.
export function futureLots(root) {
  box(root, 0xdecaaa, 0, -0.29, 63, 58, 0.48, 19);
  for (const { kind, title, x, z } of reserves) {
    const site = group(root, x, 0, z),
      ink = 0x235759;
    box(site, 0x61986a, 0, -0.063, 0, 17, 0.092, 16);
    for (const side of [-1, 1]) {
      for (let i = -7; i <= 7; i++) {
        box(site, cream, side * 7.66, 0.004, i, 0.068, 0.03, 0.58);
        box(site, cream, i, 0.004, side * 7.5, 0.58, 0.03, 0.068);
      }
      for (let k = -1; k <= 1; k++) {
        cyl(site, wood, side * 6.42, 0.8, k * 5, 0.14, 1.7);
        oval(site, k ? 0x327b55 : 0x459359, side * 6.42, 2, k * 5, 0.79, 1.24);
      }
    }
    box(site, ink, 0, 0.17, 0, 10.7, 0.42, 6.7);
    box(site, gold, 0, 0.41, 0, 10.5, 0.08, 6.5);
    sign(site, title, 0, 1.03, 3.41, 9, 1.58);
    if (kind === 'finance') {
      box(site, ink, 0, 2, -0.7, 8, 3, 3);
      for (let i = -2; i <= 2; i++) cyl(site, cream, i * 1.64, 2, 1.74, 0.32, 3.1);
      box(site, cream, 0, 3.66, 0, 9, 0.43, 4.9);
      box(site, gold, 0, 4, 0, 8.4, 0.3, 4.3);
      oval(site, ink, 0, 4.12, 0, 1.64, 1.34);
    } else
      for (let i = -1; i <= 1; i++) {
        const house = kind === 'housing',
          h = house ? 3.7 + i * 0.7 : 2.6;
        const c = [0xb4563d, 0x19787c, 0xe39e35][i + 1];
        box(site, cream, i * 3.18, h / 2 + 0.45, 0, 3, h, 4);
        box(site, ink, i * 3.18, 1.59, 2.01, 1.98, 2.18, 0.09);
        if (house)
          for (let j of [-1, 1])
            box(site, c, i * 3.18, h + 1.04, j * 1.12, 3.14, 0.24, 2.62).rotation.x = j * 0.46;
        else
          for (let j = -3; j <= 3; j++)
            box(site, j % 2 ? cream : c, i * 3.18 + j * 0.446, 3, 1.8, 0.445, 0.2, 1.71).rotation.x =
              0.39;
      }
  }
}
