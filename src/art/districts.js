import { box, bake, group, cyl, oval, dispose, sign, steel, shadow, wood } from './engine.js';
import { tree, white, navy, blue, mint, sun, red, headquarters, block, tower, bazaar } from './urban.js';
import { buildPort } from './port.js';
import { metro, terminal } from './transit.js';
import { vehicle } from './vehicles.js';
import { cafeCount } from '../content/districts.js';
import { visuals } from '../core/session.js';
const road = 0x394559,
  grass = 0x86ce55;
function streets(p) {
  box(p, road, 0, -0.18, 73, 107, 0.21, 40.5);
  box(p, road, -52, -0.16, 24, 5, 0.26, 62);
  for (let j = -2; j <= 20; j++) box(p, white, -52, -0.01, j * 2.55, 0.113, 0.022, 1.18);
  for (let i = -2; i <= 2; i++) {
    const x = i * 21;
    for (const z of [55, 73, 91]) {
      for (let j = -3; j <= 3; j++) box(p, white, x + 2.31 * j, -0.054, z, 1.14, 0.025, 0.09);
      if (i === 2) continue;
      for (let k = -3; k <= 3; k++) {
        box(p, white, x + 7.83, -0.047, z + k * 0.54, 0.83, 0.017, 0.26);
        box(p, white, x + 10.5 + k * 0.54, -0.047, z + 2.59, 0.26, 0.017, 0.83);
      }
    }
    if (i !== 2)
      for (const z of [64, 82])
        for (let j = -2; j <= 2; j++) box(p, white, x + 10.5, -0.054, z + 2.37 * j, 0.097, 0.021, 1.18);
  }
}
function plaza(g) {
  box(g, grass, 0, 0.035, 0, 15.6, 0.058, 11.85);
  for (const i of [-1, 1]) box(g, 0xffd5a0, 0, 0.079, 0, 16, 0.04, 0.94).rotation.y = i * 0.61;
  cyl(g, white, 0, 0.25, 0, 2.47, 0.48);
  cyl(g, 0x23c6e8, 0, 0.51, 0, 2.23, 0.07);
  cyl(g, white, 0, 1.02, 0, 0.27, 1.1);
  cyl(g, blue, 0, 1.55, 0, 1.13, 0.29, 1.16);
  oval(g, 0x56e0ef, 0, 1.88, 0, 0.29, 0.54);
  for (const side of [-1, 1])
    for (let i = -1; i <= 1; i++) {
      tree(g, side * 5.62, i * 2.26, 2 + i);
      box(g, wood, side * 3.62, 0.36, i * 2.26, 0.53, 0.39, 1.29);
    }
}
function station(g) {
  tower(g, -3.83, -0.86, 0, 8);
  tower(g, 2.72, -1, 1, 6);
  box(g, navy, 0, 1.19, 2.69, 12, 2.39, 3.94);
  box(g, white, 0, 2.45, 2.69, 12.4, 0.29, 4.16);
  for (let j = -4; j <= 4; j++) box(g, blue, j * 1.28, 1.16, 4.69, 1.14, 2.21, 0.07);
  sign(g, 'SKYLINE RAIL', 0, 2.85, 4.92, 6, 1.24);
}
function bank(g) {
  tower(g, -2, -1.47, 2, 11);
  tower(g, 3.64, -1.47, 3, 9);
  box(g, navy, 0, 1.66, 2.47, 12, 3.3, 4.2);
  for (let j = -4; j <= 4; j++) cyl(g, white, j * 1.39, 1.67, 4.95, 0.19, 3.34);
  box(g, white, 0, 3.43, 2.66, 12.57, 0.41, 5.6);
  sign(g, 'CITY BANK', 0, 3.8, 5.46, 6, 1.24);
}
function residences(g, i) {
  for (let j = -1; j <= 1; j++) block(g, j * 4.91, -2.06, i + j, 3 + ((j + i) % 3));
  for (let j = -1; j <= 1; j++) {
    tree(g, j * 4.92, 3.77, j + 1);
    box(g, mint, j * 4.92, 0.21, 3.77, 2.18, 0.37, 1.61);
    box(g, grass, j * 4.92, 0.43, 3.77, 2.06, 0.08, 1.46);
  }
}
function campus(root, phase, staff) {
  const p = group(root),
    moving = group(root),
    steps = [];
  streets(p);
  for (const i of [-2, -1, 0, 1, 2])
    for (const z of [64, 82]) {
      const g = group(p, i * 21, 0, z);
      box(g, 0xd3dadb, 0, -0.082, 0, 16.77, 0.158, 13.76);
      for (const side of [-1, 1]) {
        tree(g, side * 7.45, 5.76, 1 + side);
        cyl(g, navy, side * 7.99, 1.21, -6.39, 0.073, 2.42);
        box(g, white, side * 7.99, 2.43, -6.71, 0.29, 0.19, 0.83);
      }
      if (i === 0 && z === 82 && staff) headquarters(group(root, 0, 0, z), staff);
      else if (i === -1 && z === 82 && phase >= 1) residences(g, 2);
      else if (i === 1 && z === 82 && phase >= 2) bazaar(g);
      else if (i === 0 && z === 64 && phase >= 4) bank(g);
      else if (i === 1 && z === 64 && phase >= 5) station(g);
      else if (i === -1 && z === 64 && phase >= 6) {
        tower(g, 0, -1, 1, 12);
        for (const side of [-1, 1]) tower(g, side * 5.31, 1.3, 0, 6);
      } else if (Math.abs(i) === 2 && phase >= (i < 0 ? 1 : 2) + (z === 64 ? 2 : 0))
        residences(g, z === 64 ? 4 : 1);
      else plaza(g);
    }
  if (phase >= 5) steps.push(metro(p, moving));
  if (phase >= 6) steps.push(terminal(p, moving));
  for (let i = 0; i < 15; i++) {
    const x = -63 + 9 * i;
    for (const side of [-1, 1]) {
      const z = side > 0 ? 132 : 39;
      if (side > 0 || Math.abs(x) > 54)
        oval(p, i % 2 ? 0x6ea85b : 0x6f9e76, x, -3, z + Math.sin(i) * 3, 15, 8 + (i % 6), 10);
    }
    if (phase < 6) for (let j = 0; j < 3; j++) tree(p, x + Math.sin(i + j) * 3, 97 + j * 6 + (i % 4), i);
  }
  bake(p);
  for (let j = 0; j < 20; j++) {
    const { g, axles, radius } = vehicle(moving, j % 8);
    const dir = j % 2 ? 1 : -1,
      speed = 4 + (j % 2) * 0.47;
    g.scale.setScalar(0.72);
    g.rotation.y = dir === 1 ? 0 : Math.PI;
    steps.push((t) => {
      g.position.set(
        dir * (((t * speed + Math.floor(j / 4) * 21.6 + (j % 4) * 8) % 108) - 54),
        -0.06,
        (j % 4 < 2 ? 73 : 55) + dir * 1.02,
      );
      for (const a of axles) a.rotation.z = (-t * speed) / (radius * 0.72);
    });
  }
  return steps;
}
let stamp, city, port, steps;
export function drawCity(world, sim, dt) {
  const p = sim.p,
    c = p.city,
    staff = cafeCount(p),
    key = c.built + ':' + staff;
  if (stamp !== key) {
    if (city) dispose(city);
    city = group(world);
    steps = campus(city, c.built, staff);
    stamp = key;
  }
  const { x, y: z } = visuals.cameraTarget;
  const range = visuals.radius * 1.35;
  city.visible = z + range > 48 || x - range < -46;
  if (city.visible) for (const step of steps) step(sim.time);
  if (c.built >= 3 && !port) port = buildPort(world);
  if (port) {
    port.root.visible = c.built >= 3 && x - range < -37 && z - range < -5;
    if (port.root.visible) port.step(sim.time, dt, c);
  }
}
