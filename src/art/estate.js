import { plotInProgress } from '../content/opening.js';
import { foundation, outlines } from './sites.js';
import { bake, box, cream, cyl, gold, group, oval, shadow, sign, wood } from './engine.js';
import { office } from './furniture.js';
import { kitchen } from './stations.js';
import { table } from './dining.js';
import { finishFloor } from './floors.js';
import { facade } from './frontage.js';
import { vacant } from './land.js';
import { dispatchOpen, hasHR, hasLead, level } from '../core/economy.js';
import { highStreet } from './street.js';
export function building(parent, p, v) {
  const part = group(parent, v.x, 0, v.z);
  const s = p.shops[v.id];
  if (!s) {
    const next = p.shops.length === v.id && !plotInProgress(p);
    vacant(part, v, next);
    return bake(part);
  }
  if (s.work?.job.key === 'land') {
    vacant(part, v, true);
    return bake(part);
  }
  if (s.tables.some(Boolean)) finishFloor(part, v, s);
  else foundation(part);
  if (s.kitchen) facade(part, v, s, level(p));
  if (s.work?.job.key !== 'land') outlines(part, s);
  kitchen(part, v, s);
  s.tables.forEach((r, i) => {
    if (r) table(part, v, i, r, s.style);
  });
  if (hasLead(p, s)) office(part, v, s, hasHR(p, s), dispatchOpen(p, s));
  if (hasLead(p, s))
    sign(part, hasHR(p, s) ? 'HR  /  OFFICE' : 'OFFICE', -7.924, 2.06, -8.01, 2.16, 0.5);
  if (dispatchOpen(p, s)) sign(part, 'DELIVERY', 8, 2.05, -7.3, 2.13, 0.491);
  return bake(part);
}
export function grounds(parent) {
  const root = group(parent);
  box(root, 0x77a373, 0, -0.648, 13, 400, 0.4, 300);
  box(root, 0xd7c9ab, 0, -0.228, 16, 80, 0.36, 50);
  box(root, 0x354556, 0, -0.194, 44.55, 162, 0.185, 6.88);
  for (let i = -40; i <= 40; i++) {
    box(root, cream, i * 2, -0.082, 44.55, 0.98, 0.017, 0.075);
    for (let z of [13.98, 18.02]) box(root, 0xb6a588, i * 2, -0.039, z, 0.017, 0.016, 2.01);
  }
  for (let x of [-39.7, 39.7])
    for (let j = 0; j < 12; j++) {
      let z = j * 4.13 - 6;
      cyl(root, wood, x, 0.97, z, 0.27, 2.1);
      oval(root, 0x235649, x, 2.89, z, 1.62, 1.87, 1.6);
      oval(root, 0x46845a, x - 0.3, 3.61, z, 1.33, 1.28);
      shadow(root, x, z, 5, 4);
    }
  for (let x of [-26, 0, 26]) {
    // Flush stone inlay keeps the central promenade open for travel.
    cyl(root, 0xbe9656, x, -0.04, 16, 1.74, 0.023);
    cyl(root, 0x255452, x, -0.025, 16, 1.62, 0.017);
    for (let n = 0; n < 8; n++) {
      const a = (n * Math.PI) / 4;
      oval(
        root,
        gold,
        x + 0.82 * Math.sin(a),
        -0.009,
        16 + 0.82 * Math.cos(a),
        0.118,
        0.013,
        0.56,
      ).rotation.y = a;
    }
    cyl(root, gold, x, 0.003, 16, 0.166, 0.012);
  }
  for (let z of [13.31, 18.69])
    for (let x of [-26, 0, 26]) {
      box(root, 0x946c46, x, -0.043, z, 22, 0.013, 0.127);
      for (let a of [-8, -4, 0, 4, 8])
        box(root, gold, x + a, -0.035, z, 0.357, 0.021, 0.357).rotation.y = Math.PI / 4;
    }
  highStreet(root);
  bake(root);
  return root;
}
