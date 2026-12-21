import { box, cyl, group, oval, shadow, sign, steel, dark, wood, bake } from './engine.js';
import { person } from './people.js';
export const white = 0xfaf9ef,
  blue = 0x157bab,
  navy = 0x183e5a,
  red = 0xef5841,
  sun = 0xffb22b,
  mint = 0x08af9b;
const walls = [0xff8038, 0xffc53d, 0xff5f6b, 0x2fd6b5, 0x6f7dff, 0xff6fae];
export function tree(p, x, z, n = 0) {
  const h = 1.5 + 0.18 * (n % 3);
  cyl(p, wood, x, h / 2, z, 0.117, h, 0.7);
  oval(p, [0x42aa58, 0x75bc45, 0x188669][n % 3], x, h, z, 0.72, 0.91);
  oval(p, 0x66bd55, x + 0.42, h - 0.14, z + 0.18, 0.5, 0.57);
  shadow(p, x + 0.21, z, 2.48, 1.53);
}
export function stall(root, x, z, i, size = 1) {
  const p = group(root, x, 0, z);
  p.scale.setScalar(size);
  for (let j = -3; j <= 3; j++)
    box(p, j % 2 ? white : [red, mint, sun][i % 3], j * 0.52, 2.41, 2.7, 0.52, 0.19, 2.9).rotation.x =
      0.2;
  for (const side of [-1, 1]) cyl(p, wood, side * 1.62, 1.07, 3.82, 0.075, 2.14);
  box(p, wood, 0, 0.4, 3.38, 3.43, 0.83, 1.16);
  for (let k = -3; k <= 3; k++)
    for (let r = -1; r <= 1; r++)
      oval(p, [sun, 0x69bc44, red][(k + i + 3) % 3], k * 0.43, 0.92, 3.38 + r * 0.32, 0.15, 0.14);
}
function seat(p, x, z, dir) {
  box(p, navy, x, 0.45, z, 0.68, 0.19, 0.64);
  box(p, navy, x, 0.86, z - dir * 0.32, 0.68, 0.91, 0.15);
  cyl(p, steel, x, 0.21, z, 0.09, 0.42);
  cyl(p, steel, x, 0.06, z, 0.31, 0.09);
}
export function headquarters(p, staff) {
  box(p, 0xd3975f, 0, 0.055, 0, 14, 0.11, 10.6);
  for (let i = -6; i <= 6; i++) box(p, 0xc38852, i, 0.115, 0, 0.021, 0.01, 10.6);
  box(p, navy, 0, 1.58, -5.18, 14, 3.17, 0.28);
  for (const x of [-6.9, 6.9]) {
    box(p, white, x, 0.85, 0, 0.22, 1.71, 10.52);
    for (let j = -2; j <= 2; j++) box(p, blue, x, 1.77, j * 2.07, 0.23, 0.56, 1.89);
  }
  for (const x of [-5.1, -3.2, 3.2, 5.1]) {
    box(p, white, x, 1.85, -5, 1.61, 1.74, 0.19);
    box(p, blue, x, 1.85, -4.88, 1.47, 1.56, 0.12);
  }
  sign(p, 'TAWA  •  HQ', 0, 2.05, -4.83, 4.25, 1.23);
  const actors = [];
  for (const x of [-4.6, -1.55, 1.55, 4.6])
    for (const z of [-2, 2.31]) {
      if (x > 0 && z > 0) continue;
      const u = group(p, x, 0.13, z);
      box(u, white, 0, 0.78, 0, 2.57, 0.13, 1.14);
      for (const side of [-1, 1]) box(u, navy, side * 1.05, 0.38, 0, 0.1, 0.76, 0.85);
      box(u, navy, 0, 1.36, 0.26, 1.03, 0.64, 0.1);
      box(u, 0x58dded, 0, 1.36, 0.2, 0.95, 0.54, 0.02);
      box(u, steel, 0, 1, 0.25, 0.09, 0.32, 0.11);
      box(u, navy, 0, 0.863, -0.24, 0.78, 0.04, 0.26);
      cyl(u, red, 0.89, 0.967, 0.23, 0.105, 0.24);
      seat(u, 0, -1, 1);
      actors.push([x, z - 1]);
    }
  box(p, 0x157568, 3.28, 0.13, 2.87, 5.68, 0.03, 4.1);
  oval(p, 0xf3c888, 3.27, 0.97, 2.85, 2.16, 0.13, 0.87);
  for (const x of [2, 3.3, 4.6]) {
    for (const k of [-1, 1]) seat(p, x, 2.85 + 1.16 * k, -k);
    cyl(p, navy, x, 0.51, 2.85, 0.085, 0.94);
    box(p, white, x, 1.12, 2.85, 0.44, 0.04, 0.56).rotation.y = 0.21;
  }
  for (const x of [-6.1, 6.1]) {
    cyl(p, white, x, 0.46, 4.55, 0.37, 0.71, 1.21);
    oval(p, 0x399d60, x, 1.34, 4.55, 0.43, 0.95);
  }
  bake(p);
  for (const [j, [x, z]] of actors.slice(0, Math.min(6, staff)).entries()) {
    const g = person(p, j + 1, false, j % 2 ? 'hr' : 'manager');
    g.position.set(x, 0.14, z);
    g.sit(true);
    g.pose(1, false);
  }
}
