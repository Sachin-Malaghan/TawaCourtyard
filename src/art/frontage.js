import {
  group,
  box,
  cyl,
  oval,
  geo,
  shape,
  stone,
  timber,
  cream,
  gold,
  wood,
  dark,
  bulb,
  surface,
} from './engine.js';
import { pot, loaf, chai, jalebi, ring, brass, copper, hexagon } from './details.js';
import { hex } from './floors.js';
function marque(p, v, r) {
  const m = surface('logo' + v.id + r, 1024, 202, (c, w, h) => {
    c.fillStyle = hex(v.ink);
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#fff0c8';
    c.textAlign = 'center';
    c.font =
      v.id === 0 || v.id === 5
        ? '900 92px Arial'
        : v.id === 3
          ? 'italic bold 108px Georgia'
          : 'bold 102px Georgia';
    c.fillText(v.id === 3 ? v.name : v.name.toUpperCase(), 512, 116, 928);
    c.font = 'bold 30px Arial';
    c.fillStyle = '#ffcf83';
    c.fillText(v.dish.toUpperCase().split('').join(' '), 512, 173);
    c.strokeStyle = '#ecc77c';
    c.lineWidth = 5;
    c.strokeRect(6, 6, w - 12, h - 12);
    if (r === 3) {
      c.lineWidth = 1.5;
      c.strokeRect(15, 15, w - 30, h - 30);
    }
  });
  const w = 6.7 + r * 0.655;
  const point = group(p, 0, 3.654 + r * 0.178, -8.079);
  point.rotation.x = -0.498;
  box(point, wood, 0, 0, -0.127, w + 0.13, w * 0.206, 0.198);
  shape(point, geo.p, m, 0, 0, 0.012, w, w * 0.196, 1);
  if (r === 3) for (let k = -6; k <= 6; k++) oval(point, bulb, k * 0.66, 1.01, 0, 0.066, 0.066);
}
function emblem(parent, v) {
  const p = group(parent, 0, 3.367, -8.27);
  switch (v.id) {
    case 0:
      for (const [c, y, h] of [
        [0xd2802a, 0, 0.17],
        [0x669338, 0.16, 0.109],
        [0xbf4a15, 0.308, 0.176],
        [0xffbe4f, 0.498, 0.292],
      ])
        oval(p, c, 0, y, 0, 0.707, h, 0.483);
      break;
    case 1:
      chai(p, 0, 0, 0, 0.64);
      break;
    case 2:
      for (let i = -1; i <= 1; i++)
        cyl(p, 0xffb04e, 0.133 * i, 0.43 + i * 0.172, 0.132 * i, 0.196, 1.566, 0.742).rotation.z = 1.388;
      break;
    case 3:
      loaf(p, 0, 0.322, 0, 0.812);
      break;
    case 4:
      pot(p, 0, 0, 0, 0.782, 0xc05726);
      break;
    case 5: {
      const g = group(p, 0, 0.354, 0);
      g.rotation.x = 1.101;
      jalebi(g, 0, 0, 0, 0.765);
      break;
    }
  }
}
export function facade(p, v, s, lv) {
  const r = s.style;
  if (v.id === 1) {
    for (let j = -18; j <= 18; j++) box(p, wood, j * 0.45, 1.62, -8.906, 0.066, 3.28, 0.097);
    for (let a of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        const x = a * (4.82 + j * 1.423);
        cyl(p, wood, x, 3.22, -7.73, 0.019, 1.2);
        cyl(p, gold, x, 2.67, -7.73, 0.366, 0.39, 0.3);
        oval(p, bulb, x, 2.46, -7.73, 0.158, 0.14);
      }
    }
  }
  box(p, v.ink, 0, 1.53, -9.341, 17.96, 3.154, 0.49);
  const c = [wood, 0x643e29, 0x134844, 0xd87a70, 0x381b2f, 0x007365][v.id];
  for (let j = -12; j <= 12; j++) {
    const x = j * 0.708;
    box(p, j % 2 ? c : v.ink, x, 1.56, -9.015, 0.661, 3.08, 0.107);
    if (v.id === 0 || v.id === 3) {
      const cloth = j % 2 ? v.accent : cream;
      box(p, cloth, x, 3.066, -8.331, 0.709, 0.17, 1.686).rotation.x = 0.196;
      if (v.id === 3) oval(p, cloth, x, 2.781, -7.512, 0.352, 0.312, 0.128);
      else box(p, cloth, x, 2.798, -7.498, 0.709, 0.307, 0.104);
    }
    if ((v.id === 2 || v.id === 4) && r >= 2) {
      const col = v.id === 2 ? 0x9e5931 : copper;
      box(p, col, x, 3.24, -8.72, 0.698, 0.185, 1.244).rotation.x = 0.193;
      box(p, col, x, 3.379, -8.72, 0.098, 0.194, 1.272).rotation.x = 0.193;
    }
    if (v.id === 5)
      hexagon(
        p,
        j % 2 ? gold : v.accent,
        x,
        3.044 + (j % 2 ? 0.378 : 0),
        -8.568,
        0.455,
        0.231,
      ).rotation.x = 1.571;
  }
  for (let j = -2; j <= 2; j++) {
    const x = j * 3.42;
    if (v.id === 1 || v.id === 4) {
      const arch = group(p, x, 2.263, -8.727);
      ring(arch, v.id === 1 ? 0xffb534 : copper, 0, 0, 0, 1.605, 0.093, true);
      for (const side of [-1, 1]) box(arch, brass, side * 1.605, -1.075, 0, 0.151, 2.24, 0.181);
      if (v.id === 1) {
        oval(p, copper, x, 3.367, -8.763, 1.65, 0.771, 0.856);
        cyl(p, gold, x, 4.144, -8.762, 0.152, 0.683, 0.12);
      }
    }
  }
  for (let side of [-1, 1]) {
    if (v.id === 2) {
      for (let a of [-1, 1]) {
        box(p, 0x73371e, side * 6.61 + a * 0.982, 3.722, -8.63, 2.363, 0.325, 1.048).rotation.z =
          -a * 0.406;
        box(p, gold, side * 6.61 + a * 0.982, 3.692, -8.056, 2.363, 0.129, 0.081).rotation.z =
          -a * 0.406;
      }
    }
    if (r === 3) {
      const sign = group(p, side * 6.53, 0, 0);
      if (v.id === 1) sign.position.y = 0.674;
      emblem(sign, v);
    }
    for (const x of [4.74, 8.74]) {
      box(p, wood, side * x, 1.717, -8.89, 0.216, 3.62, 0.236);
      box(p, gold, side * x, 2.135, -8.89, 0.282, 0.149, 0.291);
    }
    if (r >= 2)
      for (let j = 0; j < 4; j++) {
        const z = j * 4.63 - 6.96;
        box(p, c, side * 11.263, 0.388, z, 0.324, 0.781, 4.047);
        box(p, gold, side * 11.263, 0.826, z, 0.35, 0.098, 4.073);
        if (r === 3) {
          const x = side * 11.263;
          cyl(p, brass, x, 1.102, z, 0.052, 0.613);
          if (v.id === 1 || v.id === 5) {
            oval(p, v.accent, x, 1.612, z, 0.256, 0.379);
            ring(p, gold, x, 1.391, z, 0.222, 0.083);
          } else {
            oval(p, bulb, x, 1.543, z, 0.184, 0.255);
            cyl(p, v.ink, x, 1.81, z, 0.284, 0.187, 0.101);
          }
        }
      }
    for (let k = 0; k < Math.floor(lv / 5); k++) {
      const x = side * (4.747 + k * 0.73);
      cyl(p, gold, x, 2.874, -7.716, 0.024, 0.489);
      oval(p, bulb, x, 2.602, -7.716, 0.109, 0.133);
    }
  }
  marque(p, v, r);
}
