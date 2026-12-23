import { surface, geo, shape, box, gold } from './engine.js';
import { deck, flagstones } from './ground.js';
import { plan } from '../content/layouts.js';
export const hex = (n) => '#' + n.toString(16).padStart(6, '0');
export function decal(p, mat, x, z, w, d, h = 0.006) {
  shape(p, geo.p, mat, x, h, z, w, d, 1).rotation.x = -Math.PI / 2;
}
function polygon(c, x, y, r, n, color, tilt = 0) {
  c.beginPath();
  for (let k = 0; k < n; k++) {
    const t = (k * 2 * Math.PI) / n + tilt;
    c.lineTo(x + Math.cos(t) * r, y + Math.sin(t) * r);
  }
  c.closePath();
  c.fillStyle = color;
  c.fill();
}
function ornate(c, x, y, r, base, accent, petals) {
  for (const [size, color] of [
    [1, base],
    [0.946, '#efbd64'],
    [0.906, base],
    [0.742, accent],
    [0.694, base],
  ])
    polygon(c, x, y, r * size, 64, color);
  c.save();
  c.translate(x, y);
  for (let i = 0; i < petals; i++) {
    c.rotate((2 * Math.PI) / petals);
    c.fillStyle = i % 2 ? '#ffeab2' : accent;
    c.beginPath();
    c.ellipse(0, -r * 0.421, r * 0.081, r * 0.257, 0, 0, Math.PI * 2);
    c.fill();
    polygon(c, 0, -r * 0.82, r * 0.055, 4, '#ffd07a');
  }
  polygon(c, 0, 0, r * 0.235, 32, '#eeb365');
  polygon(c, 0, 0, r * 0.149, 12, base);
  c.restore();
}
function tiles(c, colors, span = 64) {
  for (let y = 0; y < 1024; y += span)
    for (let x = 0; x < 1024; x += span) {
      c.fillStyle = colors[(x / span + y / span) % 2];
      c.fillRect(x + 1, y + 1, span - 2, span - 2);
    }
}
function board(c, w, h, r) {
  c.fillStyle = '#674126';
  c.fillRect(0, 0, w, h);
  for (let j = 0; j < 36; j++) {
    for (let i = -1; i < 7; i++) {
      c.fillStyle = (r === 1 ? ['#c18c58', '#d5a979', '#b77a49'] : ['#623829', '#774835', '#8b5641'])[
        (i + j * 2 + 3) % 3
      ];
      c.fillRect(i * 168 + (j % 3) * 56, j * 30, 167, 29);
    }
  }
}
function finish(c, w, h) {
  c.globalAlpha = 0.092;
  for (let i = 0; i < 16000; i++) {
    c.fillStyle = i % 2 ? '#401907' : '#fff5eb';
    c.fillRect((i * 57.873) % w, (i * 37.37) % h, 3 + Math.sin(i) * 3, 1.45);
  }
  c.globalAlpha = 1;
}
function floor(v, s) {
  const r = s.style,
    base = hex(v.ink),
    accent = hex(v.accent);
  return surface('hall' + v.id + r, 1024, 1024, (c, w, h) => {
    c.fillStyle = '#b9a384';
    c.fillRect(0, 0, w, h);
    switch (v.id) {
      case 0:
        tiles(
          c,
          r === 1 ? ['#ffe4b6', '#f8d9a8'] : r === 2 ? ['#ffddb3', '#d57749'] : ['#edf7e6', '#78aa98'],
        );
        for (const a of [0, w - 34]) {
          c.fillStyle = base;
          c.fillRect(a, 0, 34, h);
          for (let y = 0; y < h; y += 32) polygon(c, a + 17, y + 16, 11, 4, '#f7c467');
        }
        break;
      case 1:
        tiles(
          c,
          r === 1 ? ['#dbc69c', '#ecdabd'] : r === 2 ? ['#c6dfcd', '#ebedda'] : ['#dfefe1', '#b7cdba'],
          128,
        );
        ornate(c, w / 2, h * 0.435, 152 + r * 17, '#194438', r === 3 ? '#ffbf37' : '#eb8736', 16);
        if (r > 1)
          for (let i = 0; i < 24; i++)
            for (const y of [19, 1004]) ornate(c, 22 + i * 42.6, y, 18, '#1d5441', accent, 6);
        break;
      case 2:
        c.fillStyle = '#efdeb5';
        c.fillRect(0, 0, w, h);
        for (let x = 0; x < 1024; x += 64)
          for (let y = 0; y < 1024; y += 64) {
            polygon(c, x + 32, y + 32, 30, 4, r === 1 ? '#c6ddc0' : '#9fc4b0');
            if (r > 1) polygon(c, x, y, 10, 4, '#257272');
          }
        if (r > 1) ornate(c, 512, 790, 139, '#114650', '#58bd86', 12);
        break;
      case 3:
        board(c, w, h, r);
        for (let x = 0; x < 96; x += 32)
          for (let y = 0; y < h; y += 32) {
            c.fillStyle = (x + y) % 64 ? (r === 1 ? '#ab5a42' : '#b2425b') : '#fff4dc';
            c.fillRect(x, y, 32, 32);
            c.fillRect(1024 - x - 32, y, 32, 32);
          }
        break;
      case 4:
        board(c, w, h, 2);
        c.fillStyle = '#d2a04f';
        c.fillRect(386, 0, 252, h);
        c.fillStyle = r === 3 ? '#672137' : '#3f2841';
        c.fillRect(393, 0, 238, h);
        for (let y = 64; y < 1024; y += 128) {
          for (const n of [52, 44, 33, 14])
            polygon(
              c,
              512,
              y,
              n,
              4,
              [52, 14].includes(n) ? '#e0ac6e' : n === 33 ? '#a45753' : '#57213c',
            );
          for (let x of [410, 614]) polygon(c, x, y, 9, 4, '#ffcca1');
        }
        break;
      case 5:
        c.fillStyle = '#cd9b44';
        c.fillRect(0, 0, w, h);
        for (let x = 0; x < 1100; x += 63)
          for (let y = -73; y < 1100; y += 73) {
            const k = x / 63,
              l = y / 73;
            polygon(
              c,
              x,
              y + (k % 2) * 36.5,
              41,
              6,
              (r === 1 ? ['#ffd97b', '#ffeda1', '#ffe5a1'] : ['#a5dfcc', '#f6f3d8', '#d0efdb'])[
                (k + l + 3) % 3
              ],
            );
          }
        break;
    }
    if (r >= 2)
      for (let i = 0; i < 6; i++) {
        const [x, z] = plan(v).tables[i];
        const X = 512 + x * 64,
          Y = ((z + 0.25) / 10.5) * 1024;
        if (v.id === 1 || v.id === 3) {
          ornate(c, X, Y, v.id === 1 ? 111 : 106, r === 3 ? base : '#ac7352', accent, 12);
        } else if (v.id === 5) {
          for (const [a, col] of [
            [126, '#0e534d'],
            [118, '#eaae3a'],
            [107, r === 3 ? '#187769' : '#ffd977'],
          ])
            polygon(c, X, Y, a, 6, col);
        } else {
          const width = [227, 202, 231, 200, 311, 200][v.id],
            height = v.id === 4 ? 227 : 260;
          for (const [d, col] of [
            [0, base],
            [6, '#f5ba61'],
            [13, r === 3 ? base : accent],
          ]) {
            c.fillStyle = col;
            c.fillRect(X - width / 2 + d, Y - height / 2 + d, width - d * 2, height - d * 2);
          }
          if (r === 3)
            for (const a of [-1, 1])
              for (const b of [-1, 1])
                polygon(c, X + a * (width / 2 - 26), Y + b * (height / 2 - 26), 10, 4, '#edc587');
        }
      }
    finish(c, w, h);
  });
}
export function finishFloor(p, v, s) {
  box(p, v.ink, 0, -0.173, 0, 23, 0.338, 20);
  const tiles = surface('prep' + v.id, 512, 320, (c, w, h) => {
    c.fillStyle = '#86796d';
    c.fillRect(0, 0, w, h);
    for (let x = 0; x < 512; x += 32)
      for (let y = 0; y < 320; y += 32) {
        c.fillStyle = (x + y) % 64 ? '#dcd8c9' : '#eee8db';
        c.fillRect(x, y, 31, 31);
      }
    c.fillStyle = hex(v.ink);
    c.fillRect(0, 165, w, 19);
    c.fillStyle = '#e5b76d';
    c.fillRect(0, 171, w, 3);
  });
  decal(p, tiles, 0, -5.27, 16, 9.03);
  decal(p, floor(v, s), 0, 4.5, 16, 10.5);
  for (let x of [-9.65, 9.65]) {
    decal(p, v.id % 2 ? flagstones() : deck(), x, 0, 3.24, 19.68);
    for (let j of [-1, 1]) box(p, gold, x + j * 1.56, 0.022, 0, 0.066, 0.038, 19.6);
  }
  for (let z of [-0.75, 9.75, -9.77]) box(p, v.ink, 0, 0.02, z, 16, 0.017, 0.116);
}
