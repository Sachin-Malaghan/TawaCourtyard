import {
  group,
  box,
  cyl,
  oval,
  shadow,
  cream,
  timber,
  stone,
  gold,
  wood,
  steel,
  dark,
  bulb,
} from './engine.js';
import { seatAt, tableWidth } from '../content/layouts.js';
import { ring, hexagon, chai, leaf, loaf, shade, jalebi, brass, copper } from './details.js';

// The same seat anchor is used for serving, cleaning and the sit animation.
export function table(root, v, i, tier, style) {
  const r = Math.min(3, tier);
  const [x, z] = seatAt(v, i),
    p = group(root, x, 0, z),
    w = tableWidth(v, tier),
    rich = r === 3;
  shadow(p, 0, -0.27, w * 1.59, 2.74);
  const top = [timber, timber, stone, 0x193438][r];
  const trim = rich ? gold : wood;
  const chair = r === 1 ? 0.7 : tier * 0.79;
  const fabric = [v.ink, wood, v.accent, v.ink][r];
  const legs = v.id === 2 || v.id === 4 || v.id === 0;
  if (legs)
    for (const a of [-1, 1]) {
      box(p, trim, a * w * 0.367, 0.504, 0, 0.117, 0.934, 0.742);
      box(p, v.ink, a * w * 0.367, 0.36, 0, 0.137, 0.179, 0.786);
    }
  else {
    cyl(p, trim, 0, 0.104, 0, 0.409, 0.157);
    cyl(p, rich ? brass : dark, 0, 0.555, 0, 0.086 + r * 0.023, 0.92);
    if (rich) oval(p, gold, 0, 0.255, 0, 0.239, 0.2);
  }
  if (v.id === 0) {
    // Vada pav diner, steel-edged enamel tables and a striped bench.
    box(p, steel, 0, 1, 0, w, 0.143, 1.152);
    box(p, rich ? v.ink : r === 2 ? 0xe94e26 : timber, 0, 1.074, 0, w - 0.08, 0.035, 1.09);
    if (r > 1) for (let k = -1; k <= 1; k++) box(p, cream, k * 0.101, 1.095, 0, 0.063, 0.012, 1.08);
    for (let j = 0; j < r; j++) {
      cyl(p, [0xaf2817, 0xe7b528, 0x407842][j], -0.438 + j * 0.178, 1.223, 0.34, 0.072, 0.244);
      cyl(p, cream, -0.438 + j * 0.178, 1.382, 0.34, 0.041, 0.094, 0.42);
    }
  } else if (v.id === 1) {
    // Round tea tables, floral inlay and a small hand-thrown tea service.
    cyl(p, trim, 0, 1.007, 0, w / 2, 0.15).scale.z = Math.min(1, 1.38 / w);
    cyl(p, rich ? 0xffebce : top, 0, 1.083, 0, w * 0.476, 0.027).scale.z = Math.min(1, 1.38 / w);
    if (rich)
      for (let k = 0; k < 10; k++) {
        const a = (k * Math.PI) / 5;
        oval(
          p,
          0xcc7135,
          0.57 * Math.sin(a),
          1.101,
          0.57 * Math.cos(a),
          0.068,
          0.014,
          0.145,
        ).rotation.y = a;
      }
    chai(p, -0.37, 1.109, 0.111, 0.124);
    if (r > 1) {
      oval(p, v.accent, 0.34, 1.31, 0.202, 0.206, 0.205);
      cyl(p, brass, 0.34, 1.519, 0.202, 0.15, 0.051);
      cyl(p, copper, 0.556, 1.392, 0.202, 0.083, 0.296, 0.61).rotation.z = -0.8;
      ring(p, brass, 0.143, 1.361, 0.2, 0.109, 0.222, true);
    }
  } else if (v.id === 2) {
    for (let j = -2; j <= 2; j++) box(p, rich ? 0x69331e : timber, 0, 1, j * 0.215, w, 0.168, 0.202);
    leaf(p, 0, 1.091, 0, w * 0.56);
    for (const side of [-1, 1]) {
      box(p, rich ? gold : wood, w * 0.458 * side, 1.093, 0, 0.061, 0.024, 1.064);
      for (let j = 0; j < r; j++) {
        cyl(p, steel, side * w * 0.374, 1.165, 0.29 - j * 0.248, 0.106, 0.141, 1.12);
        cyl(
          p,
          [0xf59528, 0xe7edc4, 0x487737][j],
          side * w * 0.374,
          1.242,
          0.29 - j * 0.248,
          0.094,
          0.015,
        );
      }
    }
  } else if (v.id === 3) {
    cyl(p, trim, 0, 0.988, 0, w * 0.5, 0.147).scale.z = Math.min(0.78, 1.32 / w);
    cyl(p, r === 1 ? timber : stone, 0, 1.069, 0, w * 0.483, 0.056).scale.z = Math.min(0.78, 1.32 / w);
    if (r > 1) box(p, rich ? 0xcd4761 : 0xf7b8a1, 0, 1.103, 0, 0.38, 0.01, 1.008);
    oval(p, wood, -0.32, 1.14, 0.26, 0.214, 0.071, 0.183);
    loaf(p, -0.32, 1.258, 0.26, 0.184);
  } else if (v.id === 4) {
    box(p, wood, 0, 1.006, 0, w, 0.135, 1.166);
    box(p, rich ? 0x4d244a : 0x412744, 0, 1.085, 0, w + 0.027, 0.033, 1.186);
    if (r > 1) box(p, 0xbb744b, 0, 1.107, 0, w, 0.015, 0.46);
    for (let side of [-1, 1]) {
      box(p, cream, 0.518 * side, 1.13, -0.18, 0.207, 0.037, 0.34);
      cyl(p, brass, 0.678 * side, 1.23, 0.154, 0.031, 0.255);
      cyl(p, gold, 0.678 * side, 1.382, 0.154, 0.052, 0.15, 1.78);
    }
  } else {
    hexagon(p, trim, 0, 0.99, 0, w * 0.55, 0.142).scale.z = w * 0.437;
    hexagon(p, r === 1 ? timber : r === 2 ? 0xffbb33 : 0x117e74, 0, 1.072, 0, w * 0.524, 0.059).scale.z =
      w * 0.419;
    if (r > 1) hexagon(p, cream, 0, 1.11, 0, 0.405, 0.031);
    jalebi(p, -0.34, 1.171, 0.187, 0.157);
  }
  if (style >= 2 && Math.abs(x) > 3.3 && z > 1) {
    const side = Math.sign(x),
      u = side * (w / 2 - 0.06);
    box(p, v.ink, u, 0.78, -0.94, 0.15, 1.42, 0.82);
    box(p, gold, u, 1.5, -0.94, 0.18, 0.06, 0.86);
    box(p, wood, 0, 0.81, -1.31, w, 1.53, 0.119);
    box(p, v.accent, 0, 1.59, -1.31, w, 0.065, 0.13);
  }
  if (tier === 4) {
    box(p, gold, 0, 0.996, 0, w, 0.154, 1.17);
    box(p, v.ink, 0, 1.079, 0, w - 0.065, 0.045, 1.126);
    for (let j = 0; j < 4; j++) {
      const seat = group(p);
      if (j >= 2) seat.rotation.y = Math.PI;
      const u = ((j % 2) - 0.5) * 1.03;
      box(seat, cream, u, 1.115, -0.256, 0.841, 0.017, 0.481);
      box(seat, gold, u, 1.128, -0.48, 0.74, 0.016, 0.029);
      box(seat, wood, u, 0.24, -0.9, 0.941, 0.46, 0.59);
      // Upholstered cushions with a piped edge, not balloons.
      box(seat, v.accent, u, 0.53, -0.88, 0.9, 0.12, 0.56);
      box(seat, v.ink, u, 0.53, -0.6, 0.9, 0.05, 0.02);
      box(seat, v.ink, u, 0.901, -1.21, 0.987, 0.93, 0.102);
      box(seat, v.accent, u, 0.95, -1.13, 0.9, 0.68, 0.1);
      for (const a of [-1, 0, 1]) box(seat, v.ink, u + a * 0.3, 0.95, -1.078, 0.015, 0.6, 0.01);
      box(seat, gold, u, 1.364, -1.21, 0.996, 0.047, 0.107);
    }
  } else if (r === 1) {
    cyl(p, dark, 0, 0.252, -0.9, 0.108, 0.48);
    cyl(p, wood, 0, 0.487, -0.9, 0.359, 0.148);
    if (v.id === 2 || v.id === 4) box(p, wood, 0, 0.821, -1.263, 0.712, 0.663, 0.109);
  } else {
    const curved = [1, 3, 5].includes(v.id);
    box(p, trim, 0, 0.255, -0.9, chair, 0.415, 0.6);
    box(p, fabric, 0, 0.497, -0.9, chair + 0.062, 0.171, 0.66);
    for (let j = -2; j <= 2; j++) {
      const a = curved ? j * 0.29 : 0;
      const panel = group(p, j * chair * 0.197, 0.842, -1.287 + (curved ? j * j * 0.045 : 0));
      panel.rotation.y = -a;
      const h = rich ? 1.072 : 0.79;
      box(panel, fabric, 0, 0, 0, 0.212 * chair, h, 0.114);
      box(panel, trim, 0, h * 0.5, 0, 0.214 * chair, 0.055, 0.151);
      if (rich) {
        box(panel, v.id === 0 ? cream : v.accent, 0, 0.146, 0.069, chair * 0.126, 0.389, 0.027);
        oval(panel, gold, 0, 0.149, -0.074, 0.033, 0.039, 0.024);
      }
    }
    if (rich)
      for (const a of [-1, 1]) box(p, v.accent, a * chair * 0.47, 0.65, -0.95, 0.147, 0.38, 0.619);
  }
  if (rich && v.id !== 1) shade(p, w * 0.36, 1.112, 0.31, v.id === 4 ? 0xfcb96c : cream, 0.156);
}
