import { futureLots } from './districts.js';
import { fittings, lightShop } from './ambience.js';
import { plotInProgress } from '../content/opening.js';
import { restoring, wcZ } from '../content/expansion.js';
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
    if (r && !restoring(s, 'table', i)) table(part, v, i, r, s.style);
  });
  if (s.restroom) {
    const z = wcZ(s);
    box(part, v.ink, -8.25, 1.23, z, 2.16, 2.5, 1.46);
    box(part, cream, -8.25, 2.58, z, 2.37, 0.19, 1.63);
    for (let a of [-1, 1]) {
      box(part, wood, -8.25, 1.11, z + a * 0.74, 1.26, 2.14, 0.07);
      box(part, gold, -7.84, 1.13, z + a * 0.8, 0.074, 0.24, 0.07);
    }
    sign(part, 'WC', -8.25, 2.28, z + 0.84, 1.37, 0.53);
  }
  if (s.style >= 2) {
    for (const side of [-1, 1]) {
      const u = side * 11.31;
      for (let j = -1; j <= 2; j++) {
        const z = j * 3.24;
        box(part, v.ink, u, 0.56, z, 0.21, 1.18, 3.23);
        box(part, s.style === 3 ? gold : wood, u, 1.18, z, 0.26, 0.07, 3.25);
        for (let i = -2; i <= 2; i++) box(part, wood, u, 0.59, z + 0.62 * i, 0.233, 1.09, 0.06);
        if (s.style === 3) {
          box(part, wood, u, 1.38, z, 0.28, 2.76, 0.32);
          oval(part, gold, u, 2.82, z, 0.17, 0.22);
        }
      }
    }
  }
  if (s.counter && !hasLead(p, s)) sign(part, 'STAFF', -8, 1.95, -5.64, 1.6, 0.46);
  if (s.counter || hasLead(p, s)) office(part, v, s, hasHR(p, s), dispatchOpen(p, s));
  if (hasLead(p, s))
    sign(part, hasHR(p, s) ? 'HR  /  OFFICE' : 'OFFICE', -7.924, 2.06, -8.01, 2.16, 0.5);
  if (dispatchOpen(p, s)) sign(part, 'DELIVERY', 8, 2.05, -7.3, 2.13, 0.491);
  const lamps = fittings(part, v, s);
  bake(part);
  part.lights = lightShop(part, lamps);
  return part;
}
export function grounds(parent) {
  const root = group(parent);
  box(root, 0x77a373, 0, -0.648, 13, 400, 0.4, 300);
  box(root, 0xd7c9ab, 0, -0.228, 16, 80, 0.36, 50);

  for (let i = -40; i <= 40; i++) {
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
  futureLots(root);
  highStreet(root);
  bake(root);
  return root;
}
