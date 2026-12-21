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
export function block(p, x, z, n, floors = 3) {
  const g = group(p, x, 0, z),
    h = floors * 1.36 + 1.56;
  box(g, walls[n % 6], 0, h / 2, 0, 4.3, h, 4.68);
  shadow(g, 0.43, 0.15, 7.2, 6.97);
  box(g, navy, 0, 0.75, 0, 4.34, 1.52, 4.72);
  for (let i = 0; i < floors; i++) {
    const y = 2.25 + i * 1.36;
    for (let j = -1; j <= 1; j++) {
      box(g, white, 1.21 * j, y, 0, 0.96, 0.99, 4.76);
      box(g, blue, 1.21 * j, y, 0, 0.76, 0.83, 4.82);
      box(g, navy, 0, y, j * 1.28, 4.38, 0.85, 0.81);
      box(g, white, 0, y - 0.44, 1.28 * j, 4.44, 0.09, 0.93);
    }
    if ((i + n) % 2 === 0) {
      box(g, white, 0, y - 0.48, 2.56, 3.91, 0.16, 0.59);
      box(g, mint, 0, y - 0.23, 2.81, 3.91, 0.29, 0.09);
      for (const u of [-1.5, 1.5]) oval(g, 0x339546, u, y - 0.07, 2.66, 0.29, 0.24);
    }
  }
  for (let j = -4; j <= 4; j++)
    box(g, j % 2 ? white : walls[(n + 1) % 6], j * 0.46, 1.51, 2.66, 0.46, 0.14, 0.83).rotation.x = 0.29;
  for (let j = -2; j <= 2; j++) box(g, white, j * 0.95, 0.72, 2.38, 0.071, 1.41, 0.07);
  box(g, white, 0, h + 0.09, 0, 4.55, 0.24, 4.94);
  box(g, 0x808c9a, 0, h + 0.24, 0, 4.08, 0.11, 4.46);
  box(g, white, -0.95, h + 0.58, -0.71, 1.42, 0.69, 1.7);
  for (const a of [0, 1]) cyl(g, steel, 1.19, h + 0.52, a - 1, 0.37, 0.51);
}
export function tower(p, x, z, n, height) {
  const g = group(p, x, 0, z),
    round = n % 2;
  shadow(g, 1, 0.21, 11, 9);
  const tint = [0x0879bd, 0x0fa5b9, 0x256cc2, 0x268f93][n % 4];
  const layer = (c, y, r, h) =>
    round ? cyl(g, c, 0, y, 0, r, h) : box(g, c, 0, y, 0, r * 2, h, r * 1.82);
  layer(navy, 1, 3, 2);
  for (let j = 0; j < height; j++) {
    const y = 2 + j * 1.32,
      r = j > height * 0.62 ? 2.25 : 2.69;
    layer(tint, y + 0.66, r, 1.31);
    if (round)
      for (let a = 0; a < 14; a++) {
        const angle = (a * Math.PI) / 7;
        box(
          g,
          0x80ceeb,
          Math.sin(angle) * r,
          y + 0.68,
          Math.cos(angle) * r,
          0.071,
          1.24,
          0.086,
        ).rotation.y = angle;
      }
    if (!round)
      for (let a = -2; a <= 2; a++) box(g, 0x7acdeb, 0, y + 0.66, a * 0.77, r * 2.02, 1.23, 0.045);
    layer(0x88d8ed, y + 1.2, r + 0.01, 0.055);
    layer(j % 3 === 0 ? white : 0x70c8ef, y + 0.04, r + 0.13, j % 3 === 0 ? 0.22 : 0.08);
    if (!round) for (let a = -2; a <= 2; a++) box(g, navy, a * 0.86, y + 0.67, 0, 0.05, 1.25, r * 1.84);
  }
  const h = height * 1.32 + 2;
  layer(white, h + 0.16, 2.49, 0.38);
  layer(navy, h + 0.42, 2.01, 0.21);
  layer(0x7ec852, h + 0.58, 1.9, 0.16);
  layer(white, h + 0.93, 1.04, 0.72);
  cyl(g, steel, 0.42, h + 2, 0, 0.063, 2);
  oval(g, red, 0.42, h + 3.03, 0, 0.13, 0.15);
}
// Stall positions on the plan. The stalls are small enough for people.
export const stalls = [-6, -3.6, -1.2, 1.2, 3.6, 6];
export function bazaar(root) {
  for (const [i, x] of [-5, 0, 5].entries()) block(root, x, -3, i + 1, 2);
  for (const [i, at] of stalls.entries()) {
    const p = group(root, at, 0, 1.6);
    p.scale.setScalar(0.56);
    for (let j = -3; j <= 3; j++)
      box(p, j % 2 ? white : [red, mint, sun][i % 3], j * 0.52, 2.41, 2.7, 0.52, 0.19, 2.9).rotation.x =
        0.2;
    for (const side of [-1, 1]) cyl(p, wood, side * 1.62, 1.07, 3.82, 0.075, 2.14);
    box(p, wood, 0, 0.4, 3.38, 3.43, 0.83, 1.16);
    for (let k = -3; k <= 3; k++)
      for (let r = -1; r <= 1; r++)
        oval(p, [sun, 0x69bc44, red][(k + i + 3) % 3], k * 0.43, 0.92, 3.38 + r * 0.32, 0.15, 0.14);
  }
  sign(root, 'MARKET ROW', 0, 3.6, -0.55, 5, 1.08);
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
