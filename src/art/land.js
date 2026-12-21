import { surface } from './engine.js';
import { decal } from './floors.js';

// Neighbouring plots stay unmarked. All sale information lives in Expand.
export function vacant(parent, v, next) {
  const mat = surface('grass-' + next, 1024, 896, (c, w, h) => {
    c.fillStyle = next ? '#86cf5a' : '#7fbb6a';
    c.fillRect(0, 0, w, h);
    for (let j = 0; j < 14; j++) {
      c.fillStyle = j % 2 ? '#fbfec40a' : '#36532b0d';
      c.fillRect(0, j * 64, w, 64);
    }
    for (let j = 0; j < 18000; j++) {
      c.fillStyle = j % 3 ? '#a7ca7b3b' : '#27492324';
      c.fillRect((j * 136.627) % w, (j * 79.321) % h, 4, 6);
    }
    c.strokeStyle = next ? '#f3d792' : '#c5d6ad';
    c.lineWidth = 5;
    c.setLineDash([24, 15]);
    c.strokeRect(16, 16, w - 32, h - 32);
  });
  decal(parent, mat, 0, 0, 23, 20, 0.015);
}
