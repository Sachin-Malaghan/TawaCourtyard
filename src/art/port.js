import { concrete } from './ground.js';
import { bake, box, cyl, oval, group, steel, dark, sign, shadow } from './engine.js';
import { person } from './people.js';
const white = 0xfff9eb,
  ocean = 0x114777,
  yellow = 0xffac18,
  orange = 0xef502d;
const paints = [0x0bb6ad, 0xe74234, 0x216bd7, 0xffa524, 0x7e56b4];
function cargo(p, x, y, z, i) {
  const m = paints[i % 5];
  box(p, m, x, y, z, 2.55, 1.22, 1.26);
  for (let k = -5; k <= 5; k++) box(p, m, x + k * 0.219, y, z, 0.057, 1.19, 1.327);
  for (const side of [-1, 1]) {
    box(p, dark, x + side * 1.29, y, z, 0.057, 1.13, 1.16);
    box(p, m, x + side * 1.32, y, z, 0.05, 1.08, 1.11);
    for (const dz of [-0.36, 0, 0.36]) box(p, white, x + side * 1.36, y, z + dz, 0.03, 1.03, 0.027);
  }
  box(p, white, x - 0.88, y + 0.24, z + 0.667, 0.48, 0.22, 0.023);
}
function freighter(p) {
  const ship = group(p);
  for (const [y, h, color] of [
    [0.04, 0.55, orange],
    [0.71, 1, ocean],
    [1.25, 0.12, white],
    [1.36, 0.13, 0x697f89],
  ]) {
    box(ship, color, 0, y, 0, 13, h, 4.7);
    oval(ship, color, -6.35, y, 0, 2.58, h * 0.52, 2.35);
    for (let j = 0; j < 5; j++) box(ship, color, -6.55 - 0.43 * j, y, 0, 0.49, h, 4.56 - j * 0.55);
  }
  for (const side of [-1, 1]) {
    for (let x = -6; x < 7; x += 1.2) {
      cyl(ship, white, x, 1.63, side * 2.28, 0.036, 0.47);
      cyl(ship, white, x, 0.86, side * 2.355, 0.115, 0.06).rotation.x = Math.PI / 2;
    }
    box(ship, white, 0, 1.87, side * 2.28, 13, 0.047, 0.05);
  }
  box(ship, white, 4.65, 2.63, 0, 2.9, 2.48, 3.74);
  box(ship, ocean, 4.63, 3.97, 0, 3.12, 0.69, 4.1);
  for (const x of [3.1, 4.15, 5.2, 6.18]) box(ship, white, x, 3.98, 0, 0.08, 0.78, 4.15);
  box(ship, white, 4.62, 4.43, 0, 3.52, 0.24, 4.45);
  cyl(ship, orange, 5.3, 5.01, 0, 0.57, 1.09);
  cyl(ship, dark, 5.3, 5.56, 0, 0.59, 0.22);
  cyl(ship, steel, 3.73, 5.56, 0, 0.062, 2.53);
  box(ship, orange, 4.14, 6.48, 0, 0.83, 0.55, 0.066);
  for (let j = 0; j < 3; j++)
    for (let k = 0; k < 3; k++) {
      cargo(ship, -4.9 + 2.72 * j, 2.04, 1.43 * (k - 1), j + 2 * k);
      if (k !== 2 && j !== 0) cargo(ship, -4.9 + 2.72 * j, 3.28, 1.43 * (k - 1), j + k + 2);
    }
  return bake(ship);
}
export function buildPort(world) {
  const root = group(world, -55, 0, -21),
    p = group(root);
  box(p, 0x6b7b88, 0, -0.04, 6, 31, 0.61, 17);
  box(p, concrete(0xb4bfc0), 0, 0.285, 6, 31, 0.07, 17);
  for (let i = -15; i <= 15; i++) {
    box(p, i % 2 ? dark : yellow, i, 0.36, -2.37, 0.99, 0.17, 0.3);
    if (i % 3 === 0) cyl(p, dark, i, 0.04, -2.62, 0.42, 0.28).rotation.x = Math.PI / 2;
  }
  for (let k = -3; k <= 3; k++) {
    box(p, white, k * 4, 0.333, 6, 0.11, 0.02, 5.7);
    box(p, yellow, k * 4, 0.333, 2.2, 3, 0.02, 0.1);
  }
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) {
      const x = -12 + i * 2.8,
        z = 4 + j * 1.5;
      cargo(p, x, 0.94, z, i + j);
      if (i !== 2) cargo(p, x, 2.18, z, i + j + 1);
    }
  // Gantry rails run from the apron to the hold.
  for (const side of [-1, 1]) {
    const x = side * 2.6;
    for (const z of [-1.3, 5]) {
      box(p, ocean, x, 0.66, z, 1, 0.8, 1.34);
      box(p, yellow, x, 4.17, z, 0.48, 6.8, 0.51);
      box(p, orange, x, 1.47, z, 0.51, 0.4, 0.54);
    }
    box(p, yellow, x, 7.67, -1.41, 0.5, 0.56, 14.64);
    box(p, yellow, x, 4.42, 1.85, 0.31, 0.31, 8.15).rotation.x = 0.75 * side;
    box(p, white, x, 8.06, -1.38, 0.41, 0.15, 14.57);
    box(p, yellow, 0, 7.67, side * 6 - 1, 5.4, 0.54, 0.56);
  }
  box(p, white, 2.69, 6.33, -1.86, 1.34, 1.84, 1.87);
  box(p, ocean, 2.69, 6.56, -1.86, 1.38, 0.88, 1.9);
  for (const x of [8, 12]) {
    cyl(p, white, x, 2.43, 7, 1.82, 4.24);
    for (const y of [0.58, 3.8, 4.31]) cyl(p, orange, x, y, 7, 1.84, 0.16);
    cyl(p, steel, x, 4.83, 7, 1.85, 0.64, 0.3);
    cyl(p, steel, x, 2.84, 5, 0.12, 5);
  }
  cyl(p, steel, 10, 5.3, 5, 0.12, 4.2).rotation.z = Math.PI / 2;
  // A warehouse with roller doors and a ribbed gable roof.
  box(p, 0xe9e4d6, -5, 2, 11, 16, 3.45, 5.3);
  box(p, 0x8b98a3, -5, 0.45, 11, 16.1, 0.9, 5.4);
  for (let j = -2; j <= 2; j++) {
    const x = j * 3 - 5;
    box(p, 0x9aa7b0, x, 1.45, 13.68, 2.2, 2.5, 0.1);
    for (let y = 0.35; y < 2.65; y += 0.25) box(p, 0x7c8a95, x, y, 13.74, 2.2, 0.05, 0.04);
    box(p, j % 2 ? orange : yellow, x, 2.85, 13.72, 2.5, 0.22, 0.1);
  }
  for (const side of [-1, 1]) {
    const roof = box(p, 0x5b8fb0, -5, 4.3, 11 + side * 1.42, 16.8, 0.14, 3.2);
    roof.rotation.x = side * 0.42;
    for (let x = -8; x <= 8; x += 0.8) {
      const rib = box(p, 0x4a7a99, -5 + x, 4.38, 11 + side * 1.42, 0.08, 0.06, 3.2);
      rib.rotation.x = side * 0.42;
    }
    box(p, white, -5, 3.75, 11 + side * 2.72, 16.2, 0.2, 0.2);
  }
  box(p, white, -5, 4.95, 11, 16.9, 0.18, 0.3);
  for (const x of [-10, -5, 0]) box(p, 0xd8f2fb, x, 4.55, 12.05, 1.6, 0.05, 1).rotation.x = 0.42;
  // Bollards along the quay edge.
  for (let i = -14; i <= 14; i += 3.5) cyl(p, dark, i, 0.55, -1.9, 0.16, 0.45);
  sign(p, 'WEST PORT', -5, 3.35, 13.8, 6, 1.05);
  bake(p);
  const ship = freighter(root),
    lift = group(root);
  box(lift, orange, 0, 0, 0, 3.25, 0.25, 1.45);
  cargo(lift, 0, -0.76, 0, 3);
  bake(lift);
  const trolley = group(root);
  box(trolley, ocean, 0, 7.99, 0, 5.88, 0.43, 1.49);
  bake(trolley);
  const lines = [-1.25, 1.25].map((x) => box(root, dark, x, 0, 0, 0.058, 1, 0.062));
  const crew = [0, 1, 2].map((k) => {
    const g = person(root, 2 * k, false, true, k === 1 ? 0xf47522 : yellow);
    const load = group(g, 0, 1.03, 0.44);
    box(load, 0xc5803e, 0, 0, 0, 0.57, 0.49, 0.42);
    box(load, white, 0, 0, 0, 0.096, 0.51, 0.44);
    bake(load);
    return { g, load };
  });
  return {
    root,
    step(t, dt, c) {
      const v = c.voyage,
        age = v ? 1 - v.left / v.duration : 0;
      const outbound = v?.type === 'export';
      // The same hull leaves and returns. Loading and unloading take place alongside.
      const sailing = v ? (outbound ? (age - 0.35) / 0.65 : age / 0.65) : 0;
      const travel = Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, sailing))), 2);
      ship.position.set(-travel * 50, 0.05 * Math.sin(1.3 * t), -5.52 - travel * travel * 11);
      ship.rotation.y = -travel * 0.33;
      ship.rotation.x = 0.013 * Math.sin(1.9 * t);
      const cycle = v
        ? outbound
          ? Math.min(age / 0.35, 1)
          : Math.min(1, (1 - age) / 0.35)
        : 0.5 + 0.5 * Math.sin(t * 0.54);
      const slide = 0.5 - 0.5 * Math.cos(Math.PI * cycle);
      const z = 3.5 - slide * 8.9,
        y = 2.04 + slide * 3.3 + 2.34 * Math.sin(cycle * Math.PI);
      lift.position.set(0, y, z);
      lift.visible = travel < 0.002;
      if (!lift.visible) lift.position.y = 7;

      trolley.position.z = z;
      for (const rope of lines) {
        rope.position.z = z;
        rope.visible = lift.visible;
        rope.scale.y = 8 - y;
        rope.position.y = (8 + y) / 2;
      }
      crew.forEach(({ g, load }, k) => {
        const u = (t * 0.13 + k * 0.33) % 1,
          dir = u < 0.5 ? 1 : -1;
        g.position.set(-9 + 12 * Math.min(u, 1 - u) + k * 5.7, 0.33, -0.66 + k * 1.06);
        g.rotation.y = (dir * Math.PI) / 2;
        g.gait = 0.88;
        g.phase = t * 6.42 + k;
        load.visible = outbound ? dir === 1 : dir === -1;
        g.pose(dt, load.visible);
      });
    },
  };
}
