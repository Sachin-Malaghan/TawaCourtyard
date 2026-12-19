import {
  group,
  box,
  cyl,
  oval,
  shadow,
  sign,
  stone,
  timber,
  cream,
  gold,
  steel,
  dark,
  wood,
  bulb,
} from './engine.js';
import { pot, loaf, chai, jalebi, hexagon, ring, brass, copper, leaf } from './details.js';
import { fixturesAt } from '../content/layouts.js';
import { cabinets, terminal } from './furniture.js';

export const cookHeight = [1.34, 1.58, 1.26, 1.216, 1.573, 1.44];
const body = [0x103e40, 0x174437, 0x194668, 0xc9626f, 0x342135, 0x08726a];
function stove(root, v, s, x, z) {
  const r = s.kitchen,
    g = group(root, x, 0, z);
  cabinets(g, 0, 0, 3.36, r === 1 ? wood : body[v.id], r);
  const p = group(g, -0.61, 0, 0);
  if (v.id === 0) {
    box(p, steel, 0, 1.19, 0, 1.658, 0.07, 1.031);
    cyl(p, dark, 0, 1.265, 0, 0.503, 0.128);
    box(p, wood, 0.56, 1.31, 0, 0.52, 0.081, 0.109);
    for (let i = 0; i < r; i++) loaf(p, -0.85, 1.369, i * 0.31 - 0.32, 0.144);
  } else if (v.id === 1) {
    pot(p, 0, 1.16, 0, 0.483, 0xad6529, brass);
    const h = 0.67 + r * 0.19;
    cyl(p, brass, -0.796, 1.16 + h / 2, 0, 0.264, h, 1.13);
    oval(p, gold, -0.796, 1.158 + h, 0, 0.33, 0.206);
    for (let dy of [0.1, h - 0.074]) ring(p, copper, -0.796, 1.16 + dy, 0, 0.292, 0.091);
    box(p, brass, -0.796, 1.396, 0.319, 0.113, 0.116, 0.228);
    if (r > 1) for (let i = 0; i < r; i++) chai(p, 1.073 + i * 0.31, 1.16, -0.361, 0.118);
  } else if (v.id === 2) {
    box(p, steel, 0, 1.19, 0, 1.994, 0.069, 1.031);
    box(p, 0x282f34, 0, 1.229, 0, 1.925, 0.049, 0.984);
    cyl(p, cream, -0.621, 1.263, 0, 0.267, 0.025);
    for (let j = 0; j < r; j++)
      pot(p, 1.26 + 0.314 * j, 1.16, -0.36, 0.132, [0xad4528, 0xf39639, 0xfaf7de][j], steel);
  } else if (v.id === 3) {
    box(p, timber, 0, 1.189, 0, 1.824, 0.054, 0.876);
    // Enamel bakery oven with arched dark mouth and glowing bread racks.
    const h = 1.073 + r * 0.213;
    box(g, richClay(r), 1.446, 1.16 + h * 0.408, -0.251, 0.651, h * 0.811, 0.689);
    oval(g, richClay(r), 1.446, 1.16 + h * 0.766, -0.251, 0.33, 0.343, 0.353);
    box(g, dark, 1.446, 1.16 + h * 0.51, 0.111, 0.566, h * 0.585, 0.043);
    for (let i = 0; i < r; i++) {
      box(g, bulb, 1.446, 1.516 + i * 0.282, 0.15, 0.51, 0.045, 0.083);
      loaf(g, 1.446, 1.607 + i * 0.282, 0.153, 0.17);
    }
    cyl(p, timber, -0.67, 1.33, 0.023, 0.092, 0.861).rotation.x = 1.571;
  } else if (v.id === 4) {
    pot(p, 0, 1.16, 0, 0.479, 0xaa3912);
    for (const a of [-1, 1]) pot(p, a * 0.738, 1.16, 0.045, 0.219, a > 0 ? 0xe8c238 : 0x66923d);
  } else {
    cyl(p, dark, 0, 1.198, 0, 0.47, 0.09);
    cyl(p, steel, 0, 1.302, 0, 0.431, 0.204, 1.162);
    cyl(p, 0xe69211, 0, 1.408, 0, 0.461, 0.018);
    pot(p, -0.802, 1.16, 0.03, 0.256, 0xfcaa21, steel);
  }
  if (r > 1) {
    const back = group(g, 0, 0, -8.645 - z);
    if (v.id === 4 || v.id === 2) {
      cyl(back, v.id === 4 ? copper : brass, -0.48, 2.986, 0, 1.085, 0.54, 0.371).scale.z = 0.628;
      cyl(back, dark, -0.48, 3.387, 0, 0.327, 0.423);
      box(back, gold, -0.48, 2.723, 0.395, 1.542, 0.061, 0.125);
    } else {
      box(back, body[v.id], 0, 2.613, 0, 3.255, 0.44, 0.461);
      box(back, bulb, 0, 2.387, 0.228, 3.19, 0.076, 0.128);
      for (let i = -3; i <= 3; i++) {
        cyl(back, i % 2 ? cream : v.accent, i * 0.397, 3.019, 0, 0.125, 0.381);
        cyl(back, brass, i * 0.397, 3.236, 0, 0.142, 0.063);
      }
    }
    for (let i = 0; i < r + 1; i++)
      cyl(g, i % 2 ? gold : dark, -1.31 + 0.315 * i, 0.905, 0.585, 0.087, 0.105).rotation.x = 1.57;
  }
  if (r === 3) {
    box(g, bulb, 0, 0.158, 0.598, 3.36, 0.067, 0.071);
    for (const a of [-1, 1]) box(g, brass, 1.613 * a, 0.592, 0.591, 0.132, 0.896, 0.087);
  }
}
function richClay(r) {
  return [0, 0xb75c3a, 0x853d34, 0x8a2348][r];
}
function counter(root, v, r, x, z) {
  const g = group(root, x, 0, z);
  const w = 2.75 + r * 0.209;
  cabinets(g, 0, 0, w - 0.16, r > 1 ? body[v.id] : v.ink, r);
  terminal(g, 1.013, 0, r);
  if (v.id === 0) {
    for (const a of [-1, 1]) {
      cyl(g, dark, a * 1.05, 0.344, 0.522, 0.324, 0.193).rotation.x = 1.571;
      cyl(g, steel, a * 1.05, 0.344, 0.645, 0.18, 0.048).rotation.x = 1.571;
    }
  } else if (v.id === 1) {
    for (let k = 0; k < r + 1; k++) chai(g, -1.34 + 0.364 * k, 1.164, 0.427, 0.132);
    for (let j = 0; j < 2; j++) {
      const h = 1.2 + 0.29 * j;
      cyl(g, gold, 0.39, h, 0.33, 0.292, 0.034);
      cyl(g, wood, 0.39, h + 0.12, 0.33, 0.021, 0.266);
      for (let k = 0; k < 5; k++) {
        const a = 1.257 * k;
        cyl(
          g,
          j ? 0xd98927 : 0xefbb67,
          0.39 + 0.171 * Math.cos(a),
          h + 0.06,
          0.33 + 0.17 * Math.sin(a),
          0.091,
          j ? 0.163 : 0.068,
          j ? 0.11 : 1,
        );
      }
    }
    ring(g, gold, 0, 0.624, 0.603, 0.306, 0.154, true);
  } else if (v.id === 2) {
    leaf(g, 0.329, 1.161, 0.329, 0.58);
    for (let i = 0; i < r + 1; i++)
      pot(g, -1.323 + i * 0.365, 1.16, 0.411, 0.151, [0xe67b21, 0xeceaac, 0x518a40, 0xb65923][i], steel);
  } else if (v.id === 3 || v.id === 5) {
    box(g, v.id === 3 ? 0xdb9d64 : 0xffc47c, -0.13, 0.634, 0.602, 2.731, 0.685, 0.231);
    for (let j = 0; j < r; j++) {
      const y = 0.326 + j * 0.221;
      box(g, wood, -0.13, y, 0.632, 2.75, 0.035, 0.318);
      for (let k = 0; k < 7; k++) {
        if (v.id === 3) loaf(g, -1.303 + 0.381 * k, y + 0.098, 0.77, 0.16);
        else jalebi(g, -1.303 + 0.38 * k, y + 0.11, 0.789, 0.141);
      }
    }
    if (v.id === 5)
      for (const a of [-1, 1]) {
        const o = hexagon(g, gold, 1.49 * a, 0.676, 0.611, 0.166, 0.087);
        o.rotation.x = 1.57;
      }
  } else {
    for (let j = 0; j < r; j++) {
      oval(g, copper, -1.217 + j * 0.509, 1.175, 0.38, 0.228, 0.168, 0.197);
      cyl(g, gold, -1.217 + j * 0.509, 1.354, 0.38, 0.058, 0.099);
    }
  }
  if (r > 1) {
    const h = r === 3 ? 2.22 : 2.081;
    for (let side of [-1, 1])
      cyl(g, r === 3 ? gold : wood, -0.537 + side * 1.01, (h + 1.16) / 2, -0.379, 0.049, h - 1.16);
    box(g, body[v.id], -0.536, h, -0.144, 2.204, 0.128, 0.653);
    box(g, bulb, -0.536, h - 0.076, 0.195, 2.19, 0.081, 0.074);
    if (r === 3) {
      for (let k = -3; k <= 3; k++) {
        const x = -0.536 + k * 0.322;
        if (v.id === 1 || v.id === 3)
          oval(g, k % 2 ? cream : v.accent, x, h + 0.086, 0.081, 0.169, 0.139, 0.331);
        else box(g, k % 2 ? v.accent : gold, x, h + 0.083, 0, 0.321, 0.103, 0.805).rotation.x = 0.128;
      }
      box(g, gold, 0, 0.106, 0.593, w, 0.102, 0.087);
    }
  }
}
export function kitchen(p, v, s) {
  for (const [x, z] of fixturesAt(s, 'kitchen')) stove(p, v, s, x, z);
  for (const [x, z] of fixturesAt(s, 'counter')) counter(p, v, s.counter, x, z);
  if (s.wash) {
    cabinets(p, -8, -2.85, 1.46, steel, s.wash);
    box(p, dark, -8, 1.17, -2.85, 1.074, 0.049, 0.72);
    for (let i = 0; i < s.wash; i++) {
      cyl(p, steel, -8.42 + i * 0.39, 1.44, -3.21, 0.039, 0.55);
      box(p, steel, -8.42 + i * 0.39, 1.71, -3.046, 0.088, 0.088, 0.39);
    }
    if (s.wash > 1) {
      for (const side of [-1, 1]) box(p, steel, -8 + side * 0.658, 1.641, -3.26, 0.082, 1.057, 0.1);
      box(p, steel, -8, 2.19, -3.11, 1.425, 0.086, 0.571);
      for (let a = 0; a < s.wash; a++)
        for (let i = 0; i < s.wash; i++)
          cyl(p, cream, -8.451 + a * 0.443, 2.256 + i * 0.063, -3.12, 0.208, 0.057);
    }
  }
  if (!s.counter) return;
  cabinets(p, 8, -2.85, 1.44, v.ink, s.style);
  terminal(p, 7.85, -2.8, s.style);
}
