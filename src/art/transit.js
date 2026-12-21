import { box, group, cyl, oval, bake, sign, steel } from './engine.js';
import { metroLine } from '../content/town.js';
import { white, navy, blue, red, sun, mint } from './urban.js';
export function metro(p, moving) {
  const z = 91;
  for (const at of metroLine.pillars) {
    const x = (at - metroLine.x) / 2;
    box(p, white, x, 2, z, 0.62, 4, 0.67);
    box(p, steel, x, 3.74, z, 1, 0.39, 2.14);
  }
  const mid = -metroLine.x / 2;
  box(p, white, mid, 4, z, 158, 0.37, 2.58);
  for (const side of [-1, 1]) box(p, navy, mid, 4.26, z + 0.55 * side, 158, 0.14, 0.12);
  for (let i = -5; i <= 5; i++) {
    const x = i * 1.47;
    cyl(p, white, x, 5.52, 89, 0.1, 3.26);
    oval(p, mint, x, 7.04, 90.66, 0.82, 0.39, 2.97);
    oval(p, white, x - 0.71, 7.09, 90.66, 0.09, 0.42, 3.02);
  }
  sign(p, 'CENTRAL', 0, 6.79, 93.65, 5.52, 1.05);
  const train = group(moving);
  for (let i = -1; i <= 1; i++) {
    const x = i * 6.83;
    box(train, white, x, 1, 0, 6.68, 1.87, 1.89);
    box(train, blue, x, 0.58, 0, 6.69, 0.22, 1.96);
    for (let j = -3; j <= 3; j++) box(train, navy, x + j * 0.92, 1.27, 0, 0.84, 0.71, 1.96);
    if (i) oval(train, white, x + i * 3.18, 0.98, 0, 1.61, 0.93, 0.95);
  }
  bake(train);
  return (t) => {
    train.position.set(mid + 66 * Math.sin(t * 0.18), 4.33, z);
  };
}
export function terminal(p, moving) {
  box(p, 0xa2b6bd, 0, -0.14, 106, 77, 0.31, 25.6);
  box(p, 0x3c485c, 0, 0.04, 110, 76, 0.051, 6);
  for (let i = -11; i <= 11; i++) box(p, white, i * 2.96, 0.08, 110, 1.73, 0.021, 0.137);
  for (const side of [-1, 1]) {
    box(p, white, 0, 0.082, 110 + side * 2.77, 76, 0.013, 0.11);
    for (let i = -4; i <= 4; i++) box(p, white, 34 * side, 0.096, 110 + i * 0.55, 2, 0.022, 0.22);
    for (const x of [13, 20, 27]) {
      const u = group(p, x * side, 0, 98);
      box(u, white, 0, 1.6, 0, 6, 3.2, 6.3);
      box(u, navy, 0, 1.4, 3.16, 5.12, 2.75, 0.05);
      oval(u, blue, 0, 3.21, 0, 3.17, 0.97, 3.38);
      box(p, sun, x * side, 0.08, 105.4, 0.13, 0.03, 8.6);
    }
  }
  for (let i = -2; i <= 2; i++) {
    box(p, blue, i * 3, 2, 99, 2.89, 4, 7 - Math.abs(i));
    oval(p, white, i * 3, 4, 99, 2.71, 0.58, 5 - Math.abs(i));
  }
  cyl(p, white, 8, 4, 101, 1.14, 8, 0.7);
  cyl(p, navy, 8, 8.32, 101, 1.63, 1.59, 1.25);
  cyl(p, white, 8, 9.2, 101, 2.17, 0.28);
  cyl(p, steel, 8, 10, 101, 0.09, 2);
  oval(p, red, 8, 11, 101, 0.19, 0.21);
  for (let i = -2; i <= 2; i++) {
    const z = 102.52 - Math.abs(i) * 0.5;
    for (const dx of [-0.94, 0, 0.94]) box(p, white, i * 3 + dx, 1.96, z, 0.079, 3.92, 0.09);
    for (const y of [1.22, 2.41, 3.67]) box(p, 0x76cdea, i * 3, y, z, 2.94, 0.09, 0.09);
    oval(p, 0x30b7db, i * 3, 4.43, 99, 1.27, 0.28, 3.44 - Math.abs(i) * 0.53);
  }
  sign(p, 'BAY AIRPORT', 0, 3.78, 104.16, 7, 1.36);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 10; i++) box(p, white, side * 30, 0.093, 107.85 + i * 0.47, 2, 0.04, 0.27);
    for (let i = 0; i < 7; i++) {
      const x = side * (10 + i * 4);
      cyl(p, white, x, 0.48, 115.1, 0.071, 0.96);
      oval(p, sun, x, 0.98, 115.1, 0.15, 0.1);
    }
    for (const x of [13, 20, 27]) {
      for (let j = -2; j <= 2; j++) box(p, steel, x * side + j, 1.42, 101.22, 0.05, 2.81, 0.08);
      box(p, white, x * side, 2.79, 101.28, 5.41, 0.16, 0.16);
    }
  }

  const plane = group(moving);
  oval(plane, white, 0, 0, 0, 6, 0.94, 0.97);
  oval(plane, navy, 4.72, 0.32, 0, 0.65, 0.39, 0.61);
  for (let j = -4; j <= 4; j++)
    box(plane, blue, j * 0.76, 0.21, 0, 0.33, 0.4, 1.91 - 0.058 * Math.abs(j));
  for (const side of [-1, 1]) {
    box(plane, white, -0.79, 0, side * 3.23, 1.73, 0.24, 5.83).rotation.y = -side * 0.37;
    box(plane, red, -4.28, 0.43, side * 1.4, 1.05, 0.18, 2.51).rotation.y = -side * 0.41;
    cyl(plane, red, -0.42, -0.53, side * 2.64, 0.49, 1.85).rotation.z = Math.PI / 2;
    cyl(plane, navy, 0.53, -0.53, side * 2.64, 0.37, 0.09).rotation.z = Math.PI / 2;
  }
  box(plane, red, -4.52, 1.08, 0, 1.4, 2.44, 0.21).rotation.z = 0.41;
  bake(plane);
  return (t) => {
    const x = ((t * 5 + 43) % 151) - 53;
    plane.position.set(x, 1.17 + Math.max(0, x - 13) * 0.32 + Math.max(0, -x - 29) * 0.29, 110);
    plane.rotation.z = Math.max(0, Math.min(0.24, (x - 10) * 0.044));
    plane.visible = x < 86;
  };
}
