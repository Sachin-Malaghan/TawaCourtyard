import { T, bake, box, bulb, cyl, group, material, oval, shadow, sign, steel, wood } from './engine.js';
import { white, navy, mint, sun, red, stall } from './urban.js';
import { building, gem } from './buildings.js';
import { asphalt, lawn, pavingOf } from './ground.js';
import { fair } from './marina.js';
import { gatherLights, streetLight } from './glow.js';
import { person, stature } from './people.js';
import {
  blockSize,
  boulevard,
  centre,
  circus,
  columns,
  grounds,
  limits,
  outline,
  pavement,
  rows,
  street,
} from '../content/town.js';
import { roofTables } from '../sim/stroll.js';

const road = asphalt(0x737b86),
  grass = 0x8bdc4f,
  kerb = 0xf3ead6,
  paving = pavingOf(0xf0f0ec);
// Lawns and squares take a laid texture in their own colour.
const groundOf = (c) =>
  c.isMaterial ? c : (c >> 8) % 256 > ((c >> 16) % 256) + 30 ? lawn(c) : pavingOf(c);
// A flat slab with any outline. The merged models need numbered corners.
function slab(p, c, points, y, h) {
  const s = new T.Shape(points.map(([x, z]) => new T.Vector2(x, -z))),
    g = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }),
    n = g.attributes.position.count;
  g.setIndex(Array.from({ length: n }, (_, i) => i));
  g.rotateX(-Math.PI / 2);
  const m = new T.Mesh(g, material(c));
  m.position.y = y;
  p.add(m);
  return g;
}
const half = (x) => (x === centre.x ? boulevard : street);
// "along" is true where people cross from west to east.
function zebra(p, x, z, along, width) {
  const n = Math.floor(width / 1.3);
  for (let i = 0; i < n; i++) {
    const u = (i - (n - 1) / 2) * 1.3;
    box(
      p,
      white,
      x + (along ? u : 0),
      -0.066,
      z + (along ? 0 : u),
      along ? 0.62 : 2.6,
      0.02,
      along ? 2.6 : 0.62,
    );
  }
}
function lamp(p, x, z, dx = 0, dz = 0) {
  box(p, navy, x, 2.7, z, 0.15, 5.4, 0.15);
  box(p, navy, x, 0.2, z, 0.34, 0.4, 0.34);
  box(
    p,
    navy,
    x + dx * 0.7,
    5.35,
    z + dz * 0.7,
    0.12 + Math.abs(dx) * 1.3,
    0.1,
    0.12 + Math.abs(dz) * 1.3,
  );
  box(p, bulb, x + dx * 1.2, 5.26, z + dz * 1.2, 0.5, 0.1, 0.5);
  streetLight(p, x + dx * 1.2, 5.15, z + dz * 1.2);
}
function bench(p, x, z, turn = 0) {
  const g = group(p, x, 0, z);
  g.rotation.y = turn;
  box(g, wood, 0, 0.45, 0, 1.7, 0.09, 0.5);
  box(g, wood, 0, 0.78, -0.26, 1.7, 0.4, 0.08);
  for (const u of [-0.7, 0.7]) box(g, navy, u, 0.22, 0, 0.1, 0.44, 0.46);
}
// Tall palms leave the view along the boulevards open.
function palm(p, x, z, n = 0) {
  const h = 4.6 + (n % 3) * 0.7;
  box(p, 0x9a6b43, x, h / 2, z, 0.26, h, 0.26);
  for (let i = 0; i < 7; i++) {
    const a = (i * 2 * Math.PI) / 7 + n;
    gem(
      p,
      i % 2 ? 0x2fa35a : 0x57bd4c,
      x + Math.cos(a) * 0.95,
      h - 0.1,
      z + Math.sin(a) * 0.95,
      1.15,
      0.12,
      0.34,
    ).rotation.set(0, -a, -0.38, 'YXZ');
  }
}
// Roads, crossings, planted medians and lamps. They never change.
export function streets(p) {
  const { x, top, bottom } = limits;
  box(p, road, 0, -0.18, (top + bottom) / 2, x * 2 + 1.2, 0.21, bottom - top);
  const marks = (x0, z0, x1, z1) => {
    const n = Math.floor(Math.hypot(x1 - x0, z1 - z0) / 4.6),
      flat = z0 === z1;
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5) / n;
      box(
        p,
        white,
        x0 + (x1 - x0) * k,
        -0.068,
        z0 + (z1 - z0) * k,
        flat ? 2.1 : 0.14,
        0.018,
        flat ? 0.14 : 2.1,
      );
    }
  };
  const island = (x0, z0, x1, z1) => {
    const flat = z0 === z1,
      l = flat ? x1 - x0 : z1 - z0,
      u = (x0 + x1) / 2,
      t = (z0 + z1) / 2;
    if (l < 4) return;
    box(p, kerb, u, -0.02, t, flat ? l : 1.7, 0.18, flat ? 1.7 : l);
    box(p, lawn(grass), u, 0.04, t, flat ? l - 0.4 : 1.3, 0.1, flat ? 1.3 : l - 0.4);
    const n = Math.max(1, Math.round(l / 7));
    for (let i = 0; i < n; i++) {
      const k = ((i + 0.5) / n - 0.5) * (l - 2);
      palm(p, u + (flat ? k : 0), t + (flat ? 0 : k), i);
      // Clipped shrubs with flowers on top line the planted islands.
      for (const s of [-1.8, 1.8]) {
        const fx = u + (flat ? k + s : 0),
          fz = t + (flat ? 0 : k + s);
        oval(p, 0x3f9d4c, fx, 0.3, fz, flat ? 0.8 : 0.45, 0.36, flat ? 0.45 : 0.8);
        for (let f = -1; f <= 1; f++)
          oval(
            p,
            [red, sun, 0xe36bd0, 0xffffff][(i + f + 3) % 4],
            fx + (flat ? f * 0.45 : (f % 2) * 0.18),
            0.6,
            fz + (flat ? (f % 2) * 0.18 : f * 0.45),
            0.17,
            0.1,
            0.17,
          );
      }
    }
  };
  // Room kept free around a junction, so crossings stay clear.
  const gap = (cx, cz, away) => {
    if (cx === centre.x && cz === centre.z) return 32;
    return (away ? half(cx) : cz === centre.z ? boulevard : street) + 4.4;
  };
  for (const cx of columns)
    for (const [i, cz] of rows.entries()) {
      const from = i ? rows[i - 1] + gap(cx, rows[i - 1]) : limits.top + 4,
        to = cz - gap(cx, cz);
      (cx === centre.x ? island : marks)(cx, from, cx, to);
    }
  for (const cz of rows)
    for (let i = 1; i < columns.length; i++) {
      const from = columns[i - 1] + gap(columns[i - 1], cz, true),
        to = columns[i] - gap(columns[i], cz, true);
      (cz === centre.z ? island : marks)(from, cz, to, cz);
    }
  for (const cx of columns)
    for (const cz of rows) {
      const ring = cx === centre.x && cz === centre.z,
        w = cz === centre.z ? boulevard : street,
        dx = ring ? 27 : half(cx) + 1.9,
        dz = ring ? 27 : w + 1.9;
      if (cx + dx < x) zebra(p, cx + dx, cz, false, w * 2);
      if (cx - dx > -x) zebra(p, cx - dx, cz, false, w * 2);
      zebra(p, cx, cz - dz, true, half(cx) * 2);
      if (cz + dz < bottom) zebra(p, cx, cz + dz, true, half(cx) * 2);
    }
  // The ring lane around the fountain.
  for (let i = 0; i < 28; i++) {
    const a = (i * Math.PI) / 14;
    box(
      p,
      white,
      circus.lane * Math.cos(a),
      -0.068,
      centre.z + circus.lane * Math.sin(a),
      0.14,
      0.018,
      1.6,
    ).rotation.y = -a;
  }
}
// Trees are shared copies, so a drawing only notes where they stand.
function plant(g, x, z, n = 0, size = 1) {
  (g.userData.trees ??= []).push([x, z, n, size]);
}
function streetTree(p, x, z, n) {
  box(p, 0x8a6a4a, x, 0.02, z, 1.2, 0.03, 1.2);
  plant(p, x, z, n);
}
// Pavement, planting and lamps around one block. Returns its clean-up.
export function pad(p, b, ground) {
  const made = [
    slab(p, kerb, outline(b), -0.09, 0.075),
    slab(p, paving, outline(b, 0.28), -0.09, 0.09),
    slab(p, groundOf(ground), outline(b, pavement), -0.06, 0.075),
  ];
  const w = blockSize.w / 2 - 1.3,
    d = blockSize.d / 2 - 1.3;
  const clear = (x, z) => !b.inner || Math.hypot(x - centre.x, z - centre.z) > circus.ring + 1.6;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const x = b.x + (i - 2.5) * 10,
        z = b.z + s * d;
      if (!clear(x, z)) continue;
      if (i % 2 === 1) lamp(p, x, z, 0, s);
      else streetTree(p, x, z, i + b.x + s);
    }
    for (let i = 0; i < 5; i++) {
      const x = b.x + s * w,
        z = b.z + (i - 2) * 10;
      if (!clear(x, z)) continue;
      if (i % 2 === 1) lamp(p, x, z, s, 0);
      else streetTree(p, x, z, i + b.z + s);
    }
  }
  gatherLights(p);
  return () => made.forEach((g) => g.dispose());
}
// Homes, shops and towers are placed from the same list the walls use.
function buildings(g, key) {
  const { buildings: list = [], roof: top } = grounds[key];
  for (const [n, spec] of list.entries())
    building(g, spec, { n: n + key.length, open: !!top && spec[0] === top.x && spec[1] === top.z });
}
function table(p, x, y, z, c = red, n = 0) {
  const g = group(p, x, y, z);
  cyl(g, white, 0, 0.74, 0, 0.55, 0.07);
  cyl(g, navy, 0, 1.3, 0, 0.05, 2.6);
  cyl(g, c, 0, 2.55, 0, 1.5, 0.62, 0.06);
  cyl(g, white, 0, 2.23, 0, 1.53, 0.07);
  for (let i = 0; i < 3; i++) {
    const a = (i * 2 * Math.PI) / 3 + n;
    box(g, wood, Math.cos(a) * 1.02, 0.42, Math.sin(a) * 1.02, 0.44, 0.09, 0.44);
    box(g, wood, Math.cos(a) * 1.23, 0.7, Math.sin(a) * 1.23, 0.1, 0.5, 0.44).rotation.y = -a;
  }
  cyl(g, sun, 0.2, 0.84, 0.1, 0.07, 0.12);
}
function lights(p, x0, y0, z0, x1, z1, n = 12) {
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    gem(p, bulb, x0 + (x1 - x0) * k, y0 - Math.sin(k * Math.PI) * 0.7, z0 + (z1 - z0) * k, 0.1, 0.12);
  }
}
function roofCafe(p, r, c, name) {
  const { x, z, w, d, y } = r;
  box(p, 0xc98a52, x, y - 0.03, z, w - 0.4, 0.1, d - 0.4);
  for (let i = -5; i <= 5; i++)
    box(p, 0xb57944, x + (i * (w - 1)) / 11, y + 0.018, z, 0.04, 0.02, d - 0.5);
  for (const s of [-1, 1]) {
    box(p, 0x9adcf0, x, y + 0.55, z + (s * d) / 2, w, 0.9, 0.06);
    box(p, white, x, y + 1.04, z + (s * d) / 2, w, 0.09, 0.14);
    box(p, 0x9adcf0, x + (s * w) / 2, y + 0.55, z, 0.06, 0.9, d);
    box(p, white, x + (s * w) / 2, y + 1.04, z, 0.14, 0.09, d);
    for (const t of [-1, 1]) cyl(p, navy, x + (s * w) / 2, y + 2.4, z + (t * d) / 2, 0.09, 4.8);
    lights(p, x - w / 2, y + 4.7, z + (s * d) / 2, x + w / 2, z + (s * d) / 2, 18);
    lights(p, x + (s * w) / 2, y + 4.7, z - d / 2, x - (s * w) / 2, z + d / 2, 18);
    for (let i = -1; i <= 1; i++) {
      box(p, white, x + i * 5.4 + s, y + 0.3, z + d / 2 - 0.7, 1.7, 0.6, 0.6);
      oval(p, 0x35a854, x + i * 5.4 + s, y + 0.75, z + d / 2 - 0.7, 0.85, 0.35, 0.34);
    }
  }
  const back = z - d / 2 + 1.6;
  box(p, wood, x, y + 0.55, back + 0.7, 6, 1.1, 0.8);
  box(p, white, x, y + 1.13, back + 0.7, 6.2, 0.09, 1);
  box(p, navy, x, y + 1.5, back - 0.9, 6.2, 3, 0.2);
  for (let i = -3; i <= 3; i++)
    box(p, i % 2 ? white : c, x + i * 0.9, y + 3, back + 0.2, 0.9, 0.14, 2.5).rotation.x = 0.2;
  for (const u of [-2, 0, 2]) cyl(p, steel, x + u, y + 1.4, back + 0.6, 0.18, 0.45);
  sign(p, name, x, y + 4.1, back, 7.5, 1.3);
  roofTables(r).forEach(([u, t], i) => table(p, x + u, y, z + t, i % 2 ? c : sun, i));
}
const garden = (g, points) =>
  points.forEach(([x, z, size], i) => plant(g, x, z, i + Math.round(x), size));
// Glass doors with an arrow show where the lift is.
function lift(g, z) {
  box(g, 0xe0b04c, 0, 1.6, z, 3, 3.2, 0.3);
  for (const u of [-0.62, 0.62]) box(g, 0xbdeefa, u, 1.45, z + 0.1, 1.12, 2.6, 0.2);
  cyl(g, red, 0, 3.7, z, 0.62, 0.9, 0.02);
}
export const ground = {
  homes: grass,
  park: grass,
  maidan: 0x9ade5c,
  corner: 0xece6da,
  trucks: 0xe2ded4,
};
// Every finished place, drawn around the middle of its block.
export const draw = {
  office(g) {
    buildings(g, 'office');
    garden(g, [
      [-10.5, 21],
      [7.4, 4],
      [7.8, 0],
      [-11.4, 9],
    ]);
    bench(g, 8.4, 9, -Math.PI / 2);
    bench(g, -11, 14, Math.PI / 2);
  },
  homes(g) {
    buildings(g, 'homes');
    garden(g, [
      [-11, -9],
      [-11, 8],
      [2, -10],
      [11, 9],
      [0, 8],
      [11, -10],
      [19, -21],
    ]);
    // A small playground between the homes.
    box(g, 0xf0c27a, 4, 0.03, -1, 11, 0.03, 9);
    for (const x of [0.6, 3.4]) box(g, red, x, 1.2, -1, 0.12, 2.4, 0.12);
    box(g, red, 2, 2.4, -1, 3, 0.1, 0.1);
    box(g, sun, 2, 0.6, -1, 0.6, 0.06, 0.3);
    box(g, mint, 7, 1, -1, 0.7, 0.08, 3).rotation.x = 0.6;
    bench(g, -4, -1, Math.PI / 2);
    bench(g, 4, 5, Math.PI);
  },
  market(g) {
    buildings(g, 'market');
    grounds.market.stalls.forEach(([x, z], i) => stall(g, x, z, i, 1.12));
    sign(g, 'MARKET ROW', -18, 6.4, 25.9, 9, 1.7);
    garden(g, [
      [-13, -21],
      [2, -21],
      [-22, -8],
      [-14, -3],
      [12, -9],
      [12, 9],
    ]);
  },
  corner(g) {
    buildings(g, 'corner');
    const [x, z, r] = grounds.corner.round;
    cyl(g, 0xf7efe0, x, 0.4, z, r, 0.8);
    cyl(g, 0x7fd8ee, x, 1.9, z, r - 0.12, 2.4);
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8,
        u = Math.cos(a),
        t = Math.sin(a);
      box(g, white, x + u * r, 1.9, z + t * r, 0.2, 2.6, 0.2).rotation.y = -a;
      box(g, i % 2 ? white : red, x + u * (r + 0.7), 3.2, z + t * (r + 0.7), 2, 0.14, 2.3).rotation.set(
        0,
        -a,
        -0.22,
        'YXZ',
      );
    }
    cyl(g, 0xff8a4c, x, 5, z, r, 3.3);
    cyl(g, 0x7fd8ee, x, 5, z, r + 0.05, 1.7);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      box(g, white, x + Math.cos(a) * r, 5, z + Math.sin(a) * r, 0.3, 1.9, 0.3).rotation.y = -a;
    }
    cyl(g, white, x, 6.75, z, r + 0.3, 0.35);
    cyl(g, 0x15807a, x, 7.7, z, r - 0.2, 1.7, 0.3);
    // A giant cup marks the corner from every road.
    cyl(g, white, x, 9.4, z, 0.95, 1.7, 1.3);
    cyl(g, 0x7a4526, x, 10.2, z, 1.16, 0.12);
    for (const y of [9, 9.8]) box(g, white, x + 1.5, y, z, 0.8, 0.22, 0.24);
    box(g, white, x + 1.9, 9.4, z, 0.22, 1, 0.24);
    sign(g, 'CORNER CAFÉ', x, 4, z + r + 1.8, 6, 1.1);
    grounds.corner.tables.forEach(([u, t], i) => table(g, u, 0, t, i % 2 ? sun : red, i));
  },
  park(g) {
    fair(g);
    for (const s of [-1, 1]) box(g, 0xf0d9a8, 0, 0.03, 4, 58, 0.03, 2.6).rotation.y = s * 0.62;
    cyl(g, 0xd9cdb2, 11, 0.09, -7, 9, 0.18);
    cyl(g, 0x2fbfe2, 11, 0.16, -7, 8.4, 0.1);
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4,
        r = 1.6 + (i % 6) * 1.1,
        x = 11 + Math.cos(a) * r,
        z = -7 + Math.sin(a) * r;
      cyl(g, 0x2f9d55, x, 0.23, z, 0.5, 0.05);
      if (i % 2) gem(g, 0xff8fc0, x, 0.36, z, 0.22, 0.2);
    }
    // The banyan has a wide crown on many hanging roots.
    cyl(g, 0x8a5d3b, -12, 3.2, -5, 1.6, 6.4, 0.7);
    for (let i = 0; i < 11; i++) {
      const a = (i * 2 * Math.PI) / 11,
        u = Math.cos(a),
        t = Math.sin(a);
      cyl(g, 0x94683f, -12 + u * 4.6, 3, -5 + t * 4.6, 0.14, 6);
      oval(g, i % 2 ? 0x2f9a4c : 0x56b647, -12 + u * 5.2, 7.6 + (i % 3) * 0.8, -5 + t * 5.2, 3.9, 2.4);
    }
    oval(g, 0x7ccb50, -12, 10, -5, 5.4, 2.9);
    const [u, t] = [-13, 17];
    box(g, 0x18786c, u, 0.6, t, 3.4, 1.2, 2.2);
    box(g, white, u, 1.24, t, 3.6, 0.1, 2.5);
    for (const a of [-1.5, 1.5]) for (const b of [-0.9, 0.9]) cyl(g, wood, u + a, 1.6, t + b, 0.07, 2.4);
    for (let i = -3; i <= 3; i++) box(g, i % 2 ? white : sun, u + i * 0.56, 2.85, t, 0.56, 0.16, 3);
    sign(g, 'CHAI', u, 3.4, t + 1.3, 2.6, 0.8);
    bench(g, 11, 4.6, Math.PI);
    bench(g, 5, 4, 2.6);
    bench(g, -2, -13, 0.4);
    bench(g, -8, 11, -0.6);
    garden(g, [
      [23, 20],
      [14, 21],
      [4, 22],
      [23.6, 9],
      [23.6, -21],
      [12, -22],
      [1, -22],
      [-11, -22],
      [-23, -21],
      [-24, -9],
      [-24, 4],
      [-23.6, 13],
      [-4, 21],
    ]);
  },
  rooftop(g) {
    const r = grounds.rooftop.roof;
    buildings(g, 'rooftop');
    roofCafe(g, r, 0xe8503a, 'ROOFTOP CAFÉ');
    lift(g, r.z + r.d / 2 + 0.2);
    garden(g, [
      [-22.6, 20],
      [22.6, 20],
      [-22.6, 8],
      [22.6, 8],
      [-9, -6],
      [0, -6],
      [9, -6],
    ]);
  },
  maidan(g) {
    cyl(g, 0xffffff, 0, 0.03, 3.4, 20.6, 0.02);
    cyl(g, 0x7ccf46, 0, 0.04, 3.4, 20.3, 0.03);
    // A real pitch is 20 metres between the wickets.
    box(g, 0xd8b377, 0, 0.06, 3.4, 3, 0.03, 22);
    for (const s of [-1, 1])
      for (const u of [-0.11, 0, 0.11]) cyl(g, wood, u, 0.36, 3.4 + s * 10, 0.03, 0.72);
    for (let i = 0; i < 4; i++)
      box(g, i % 2 ? white : 0x2f79c9, 0, 0.3 + i * 0.3, -19.4 - i * 1.1, 29, 0.6 * (i + 1), 1.1);
    for (let i = -7; i <= 7; i++)
      box(g, i % 2 ? white : red, i * 2, 5, -21.4, 2, 0.14, 6).rotation.x = 0.14;
    for (const u of [-14.4, 0, 14.4]) cyl(g, navy, u, 2.5, -23.6, 0.12, 5);
    for (const s of [-1, 1])
      for (const z of [-21, 22]) {
        cyl(g, steel, s * 24.4, 8, z, 0.22, 16);
        box(g, bulb, s * 24.4, 16.2, z, 3, 1.9, 0.3);
      }
    sign(g, 'MAIDAN', 0, 6.2, -18.2, 8, 1.5);
  },
  cinema(g) {
    buildings(g, 'cinema');
    const c = group(g, 0, 0, 8);
    c.scale.set(1.6, 1.45, 1.6);
    box(c, 0x8a3ff0, 0, 5, -1.5, 26, 10, 17);
    shadow(c, 1, -1, 35, 24);
    for (let i = -6; i <= 6; i++) box(c, i % 2 ? 0xa565ff : 0x6d2bd0, i * 2, 5.6, -1.5, 0.5, 8.6, 17.3);
    box(c, 0xffd23e, 0, 10.2, -1.5, 26.8, 0.5, 17.8);
    box(c, navy, 0, 1.2, 7, 18, 2.4, 0.3);
    for (let i = -7; i <= 7; i++) box(c, 0x7fd8ee, i * 1.15, 0.8, 7.1, 0.95, 1.5, 0.2);
    box(c, 0xff4f6d, 0, 2.9, 8, 20, 0.7, 3);
    for (let i = -14; i <= 14; i++) box(c, bulb, i * 0.7, 2.7, 9.52, 0.16, 0.16, 0.1);
    box(c, white, 0, 6.2, 7.2, 15, 3.4, 0.3);
    sign(c, 'STARLIGHT CINEMA', 0, 6.2, 7.9, 14, 2.6);
    for (const s of [-1, 1]) {
      box(c, 0xffd23e, s * 11, 5.5, 7.2, 2, 8, 0.6);
      for (let i = 0; i < 6; i++) box(c, bulb, s * 11, 2.6 + i * 1.2, 7.55, 0.36, 0.36, 0.1);
    }
    garden(g, [
      [-24, 22.6],
      [24, 22.6],
    ]);
  },
  trucks(g) {
    buildings(g, 'trucks');
    const colors = [red, mint, 0x7a5cf0, sun];
    grounds.trucks.solids.forEach(([x, z, w], i) => {
      const o = group(g, x, 0, z);
      if (w < 4) o.rotation.y = Math.PI / 2;
      box(o, colors[i], 0, 1.75, 0, 6, 2.5, 2.5);
      box(o, white, 0, 2.95, 0, 6.1, 0.3, 2.6);
      box(o, white, -0.5, 1.95, 1.2, 3.4, 1.15, 0.16);
      box(o, 0x33291f, -0.5, 1.95, 1.27, 3.1, 0.95, 0.1);
      box(o, 0x9adcf0, 2.7, 2, 0, 0.8, 1, 2.2);
      for (let j = -2; j <= 2; j++)
        box(o, j % 2 ? white : colors[i], -0.5 + j * 0.7, 2.75, 1.95, 0.7, 0.1, 1.5).rotation.x = 0.25;
      for (const u of [-1.9, 1.9]) cyl(o, 0x1c2126, u, 0.45, 0, 0.45, 2.55).rotation.x = Math.PI / 2;
      shadow(o, 0, 0, 8, 4.4);
    });
    grounds.trucks.tables.forEach(([x, z], i) => table(g, x, 0, z, colors[i % 4], i));
    for (const z of [-2, 5.6, 12.6, 19.6]) {
      for (const x of [-22, 0, 22]) cyl(g, navy, x, 2.4, z, 0.08, 4.8);
      lights(g, -22, 4.8, z, 0, z, 20);
      lights(g, 0, 4.8, z, 22, z, 20);
    }
    garden(g, [
      [24.6, 22],
      [-24.6, 22],
      [24.6, 8],
      [-24.6, 8],
    ]);
  },
  hotel(g) {
    const r = grounds.hotel.roof,
      front = r.z + r.d / 2;
    buildings(g, 'hotel');
    box(g, 0xc4453b, 0, 4.5, front + 1.6, 12, 0.4, 3.6);
    for (const u of [-5.4, 5.4]) cyl(g, 0xe0b04c, u, 2.2, front + 3, 0.2, 4.4);
    sign(g, 'GRAND HOTEL', 0, 5.8, front + 3, 11, 1.9);
    roofCafe(g, r, 0x2a7fd0, 'SKY LOUNGE');
    lift(g, front + 0.2);
    // A pool with loungers in the garden behind.
    box(g, 0xf4ead6, 0, 0.04, -14, 24, 0.06, 14);
    box(g, white, 0, 0.16, -14, 18, 0.3, 9);
    box(g, 0x2cc7ea, 0, 0.3, -14, 17, 0.06, 8);
    for (let i = -4; i <= 4; i++) {
      box(g, i % 2 ? white : 0xffd23e, i * 2.4, 0.35, -20, 0.7, 0.12, 1.8);
      box(g, i % 2 ? white : 0xffd23e, i * 2.4, 0.6, -20.8, 0.7, 0.1, 0.7).rotation.x = 0.7;
    }
    garden(g, [
      [-24.4, -6],
      [24.4, -6],
      [-24.4, 1],
      [24.4, 1],
      [-24.4, 14],
      [24.4, 14],
    ]);
  },
};
const { rooftop: low, hotel: high } = { rooftop: grounds.rooftop.roof, hotel: grounds.hotel.roof };
// Still guests of an open place: [x, y, z, angle].
export const people = {
  corner: [
    [-20.2, 0, 5.8, 2.4],
    [-5, 0, 20.4, Math.PI],
    [-2.2, 0, 13.4, -1],
  ],
  rooftop: [
    [-3, low.y, low.z + 5, 0.6],
    [3, low.y, low.z - 5.6, Math.PI],
    [5, low.y, low.z + 4, -0.8],
  ],
  trucks: [
    [-18, 0, -3.4, Math.PI],
    [-6, 0, -3.4, Math.PI],
    [6, 0, -3.4, Math.PI],
  ],
  hotel: [
    [-4, high.y, high.z + 6, 0.3],
    [2.4, high.y, high.z - 7, Math.PI],
  ],
  maidan: [
    [0.8, 0, 12.4, Math.PI],
    [-0.9, 0, -5.4, 0],
    [12, 0, 6, -1.6],
    [-14, 0, 0, 1.5],
    [2, 0, 17, Math.PI],
  ],
  park: [
    [-13, 0, 20, Math.PI],
    [-2, 0, -11.8, 0.4],
  ],
};
export function guest(g, [x, y, z, a], i) {
  const who = person(g, i + 5);
  who.position.set(x, y, z);
  who.rotation.y = a;
  who.scale.setScalar(stature(i + 3));
  who.pose(1, false);
}
// A plot not built yet is a meadow, open to walk through. The next ones for
// sale carry a sign.
export function vacant(g, title) {
  garden(g, [
    [-20, -17],
    [-6, -20],
    [9, -18],
    [21, -14],
    [20, 8],
    [-21, 5],
    [-14, 18],
    [12, 20],
  ]);
  for (let i = 0; i < 12; i++)
    oval(
      g,
      [0xffd23e, 0xff7d9c, 0xffffff][i % 3],
      Math.sin(i * 5) * 16,
      0.1,
      Math.cos(i * 3) * 14,
      0.4,
      0.14,
    );
  if (title) board(g, title, 23.4);
}
function board(g, title, z) {
  for (const u of [-2.7, 2.7]) cyl(g, wood, u, 1.3, z - 0.2, 0.11, 2.6);
  sign(g, title.toUpperCase(), 0, 2.2, z, 5.6, 1);
}
// Scaffolding and a crane while the crew works.
export function works(g, w = 30, d = 22) {
  box(g, 0xb99f7a, 0, 0.05, 0, w + 4, 0.08, d + 2);
  for (let f = 0; f < 3; f++) {
    box(g, 0xcfd3d2, 0, 1.4 + f * 3, 0, w - 1, 0.3, d - 1);
    for (const t of [-1, 1]) {
      for (const u of [-1, -0.33, 0.33, 1])
        cyl(g, 0xe08a2c, (u * w) / 2, 1.5 + f * 3, (t * d) / 2, 0.09, 3);
      box(g, wood, 0, 1.6 + f * 3, (t * d) / 2, w, 0.12, 0.8);
    }
  }
  const x = w / 2 + 1.6;
  cyl(g, 0xffc22e, x, 8, 0, 0.35, 16);
  box(g, 0xffc22e, x - 4, 16, 0, 15, 0.5, 0.5);
  box(g, 0x6d7477, x + 3, 15.6, 0, 1.6, 1.3, 1);
  cyl(g, steel, x - 9, 13.4, 0, 0.04, 5);
  box(g, 0xb5553c, x - 9, 10.8, 0, 1.8, 0.7, 1.2);
}
export function fountain(g, state) {
  cyl(g, kerb, 0, -0.04, 0, circus.island, 0.1);
  if (state !== 'open') {
    cyl(g, grass, 0, -0.01, 0, circus.island - 0.5, 0.08);
    if (state === 'works') return works(g, 9, 9);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + 0.5;
      plant(g, Math.cos(a) * 8, Math.sin(a) * 8, i, 0.8);
    }
    return board(g, 'Fountain Square', 5);
  }
  cyl(g, 0xf1d9ae, 0, -0.01, 0, circus.island - 0.4, 0.06);
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12;
    box(
      g,
      i % 2 ? 0xe9b56c : 0xffffff,
      Math.cos(a) * 9,
      0.025,
      Math.sin(a) * 9,
      4.6,
      0.02,
      0.7,
    ).rotation.y = -a;
  }
  // Three basins, and a golden tawa on top where the water starts.
  cyl(g, white, 0, 0.45, 0, 6, 0.9);
  cyl(g, 0xe3dccb, 0, 0.92, 0, 6.15, 0.08);
  cyl(g, 0x2cc7ea, 0, 0.96, 0, 5.6, 0.06);
  cyl(g, white, 0, 1.8, 0, 0.9, 2.4, 0.75);
  cyl(g, white, 0, 2.95, 0, 2.2, 0.55, 1.45);
  cyl(g, 0x2cc7ea, 0, 3.24, 0, 2.95, 0.06);
  cyl(g, white, 0, 4, 0, 0.5, 1.8, 0.75);
  cyl(g, white, 0, 4.9, 0, 1.05, 0.4, 1.5);
  cyl(g, 0x2cc7ea, 0, 5.12, 0, 1.4, 0.05);
  cyl(g, 0xf4b73a, 0, 5.8, 0, 0.16, 1.3);
  cyl(g, 0xf4b73a, 0, 6.5, 0, 0.7, 0.16, 1.2);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8,
      x = Math.cos(a) * 11,
      z = Math.sin(a) * 11;
    bench(g, Math.cos(a) * 8, Math.sin(a) * 8, Math.PI / 2 - a);
    if (i % 2) palm(g, x, z, i);
    else {
      cyl(g, white, x, 0.3, z, 0.8, 0.6, 1.2);
      oval(g, [red, sun, 0xe36bd0, 0xff8a3d][i / 2], x, 0.75, z, 0.95, 0.4);
    }
  }
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.2;
    lamp(g, Math.cos(a) * 10.6, Math.sin(a) * 10.6);
  }
  gatherLights(g);
}
// Drops fall from basin to basin in one draw call.
export function water(parent) {
  const n = 96,
    m = new T.InstancedMesh(
      new T.SphereGeometry(0.11, 6, 5),
      new T.MeshBasicMaterial({ color: 0xd9f8ff }),
      n,
    ),
    at = new T.Matrix4();
  m.frustumCulled = false;
  m.position.set(centre.x, 0, centre.z);
  parent.add(m);
  return (t, shown) => {
    m.visible = shown;
    if (!shown) return;
    for (let i = 0; i < n; i++) {
      const jet = i % 16,
        outer = jet % 2,
        a = (jet * Math.PI) / 8,
        k = (t * 0.9 + Math.floor(i / 16) / 6 + outer * 0.08) % 1;
      const r = outer ? 5.1 - k * 3.4 : 1.4 + k * 3.2,
        y = outer ? 1 + 7.4 * k * (1 - k) + k * 1.2 : 5.1 + 1.4 * k - 5.4 * k * k,
        s = 0.7 + 0.9 * Math.sin(k * Math.PI);
      at.makeScale(s, s * 1.5, s).setPosition(Math.cos(a) * r, y, Math.sin(a) * r);
      m.setMatrixAt(i, at);
    }
    m.instanceMatrix.needsUpdate = true;
  };
}
