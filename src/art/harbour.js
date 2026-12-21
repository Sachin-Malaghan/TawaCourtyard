import { T, group, box, cyl, oval, bake, cream, gold, timber, wood, bulb } from './engine.js';
import { runtime, visuals } from '../core/session.js';
import { coastAfter } from '../content/expansion.js';

// Projects on the sand and over the water. Each model is made the first time
// it is needed, because most players reach the shore late.
const plank = 0xd9a066,
  coral = 0xff6f59,
  teal = 0x14a8a0,
  sky = 0x9ad4ea,
  stone = 0xcdb48e,
  grass = 0x7cc651;
const moving = [];
// Light planks with uneven tones, laid across the walking direction.
export function boards(p, x, z, w, d, across = true) {
  const n = Math.round((across ? d : w) / 0.55);
  box(p, timber, x, -0.03, z, w - 0.1, 0.1, d - 0.1);
  for (let i = 0; i < n; i++) {
    const at = ((i + 0.5) / n - 0.5) * (across ? d : w),
      tone = [plank, 0xe4b179, 0xcb9058][(i * 7) % 3];
    if (across) box(p, tone, x, 0.04, z + at, w, 0.07, d / n - 0.05);
    else box(p, tone, x + at, 0.04, z, w / n - 0.05, 0.07, d);
  }
}
export function fence(p, x, z, length, side = false) {
  const n = Math.round(length / 0.36);
  for (let i = 0; i < n; i++) {
    const at = ((i + 0.5) / n - 0.5) * length,
      h = 0.92 + 0.08 * Math.sin(i * 2.7),
      u = side ? x : x + at,
      t = side ? z + at : z;
    box(p, i % 3 ? sky : 0x86c3dd, u, h / 2, t, side ? 0.08 : 0.24, h, side ? 0.24 : 0.08);
  }
  for (const y of [0.3, 0.66])
    box(p, 0x6fb0cf, x, y, z, side ? 0.12 : length, 0.07, side ? length : 0.12);
  for (const a of [-0.5, 0.5])
    for (let k = 0; k < 3; k++)
      box(
        p,
        k % 2 ? stone : 0xe2cda8,
        side ? x : x + a * length,
        0.18 + k * 0.35,
        side ? z + a * length : z,
        0.42 - 0.03 * k,
        0.33,
        0.42 - 0.03 * k,
      );
}
export function lifeRing(p, x, y, z, turn = 0, r = 0.42) {
  const g = group(p, x, y, z);
  g.rotation.y = turn;
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    oval(g, i % 3 ? 0xfffaf0 : coral, r * Math.cos(a), r * Math.sin(a), 0, r * 0.33, r * 0.33, r * 0.26);
  }
}
export function boat(p, paint, inside = plank) {
  const g = group(p);
  for (const [y, w, l, c] of [
    [0.02, 1.05, 2.9, paint],
    [0.26, 1.25, 3.2, paint],
    [0.5, 1.3, 3.26, paint],
  ]) {
    box(g, c, 0, y, 0.2, w, 0.25, l * 0.72);
    oval(g, c, 0, y, -l * 0.34 + 0.2, w / 2, 0.125, l * 0.3);
  }
  for (const a of [-1, 1]) box(g, 0xfffaf0, a * 0.63, 0.64, 0.2, 0.1, 0.07, 2.35);
  box(g, 0xfffaf0, 0, 0.64, 1.36, 1.34, 0.07, 0.1);
  box(g, inside, 0, 0.63, 0.2, 1.02, 0.03, 2.2);
  oval(g, inside, 0, 0.62, -0.86, 0.47, 0.035, 0.68);
  for (const z of [-0.45, 0.55]) box(g, 0xb87942, 0, 0.72, z, 1.2, 0.09, 0.34);
  lifeRing(g, 0.72, 0.36, 0.1, Math.PI / 2, 0.27);
  return g;
}
export function rock(p, x, z, r, y = 0) {
  oval(p, 0xb9ab98, x, y, z, r, r * 0.62, r * 0.82);
  oval(p, 0xd4c8b4, x - r * 0.18, y + r * 0.22, z + r * 0.12, r * 0.7, r * 0.47, r * 0.6);
}
export function bush(p, x, z, r, y = 0) {
  oval(p, 0x4a9f45, x, y + r * 0.5, z, r, r * 0.8, r);
  oval(p, grass, x - r * 0.45, y + r * 0.72, z + r * 0.35, r * 0.62, r * 0.55, r * 0.6);
  oval(p, 0x93d45c, x + r * 0.4, y + r * 0.86, z + r * 0.15, r * 0.52, r * 0.46, r * 0.5);
}
function post(p, x, z, h = 0.72) {
  cyl(p, wood, x, h / 2 - 0.12, z, 0.11, h + 0.24);
  oval(p, 0xfffaf0, x, h, z, 0.14, 0.1);
}
// A rope sags a little between two posts.
function rope(p, x, z, length, side) {
  for (let i = 0; i < 4; i++) {
    const u = (i + 0.5) / 4 - 0.5,
      y = 0.6 - 0.16 * (1 - 4 * u * u);
    box(
      p,
      0xf7e6bf,
      side ? x : x + u * length,
      y,
      side ? z + u * length : z,
      side ? 0.05 : length / 4,
      0.05,
      side ? length / 4 : 0.05,
    );
  }
}
const build = {
  kiosk(p, { lamp, guest, root }) {
    boards(p, 35.5, -16.7, 4.4, 3.6);
    box(p, 0xfff4dc, 35.5, 0.62, -16.4, 3.3, 1.1, 1.5);
    for (let i = 0; i < 9; i++)
      box(p, i % 2 ? 0xffc94a : coral, 33.98 + i * 0.38, 0.6, -15.62, 0.36, 0.98, 0.07);
    box(p, plank, 35.5, 1.22, -16.2, 3.6, 0.13, 2);
    for (const a of [-1, 1])
      for (const z of [-17.2, -15.6]) cyl(p, 0xfffaf0, 35.5 + a * 1.6, 1.5, z, 0.07, 3);
    for (let i = 0; i < 9; i++) {
      const c = i % 2 ? 0xfffaf0 : coral;
      box(p, c, 33.74 + i * 0.44, 3.04, -16.4, 0.44, 0.12, 2.7);
      oval(p, c, 33.74 + i * 0.44, 2.96, -15.04, 0.22, 0.24, 0.07);
    }
    // A big glass of orange juice makes the kiosk easy to spot.
    cyl(p, 0xffa52e, 35.5, 3.66, -16.4, 0.42, 1.05, 1.25);
    cyl(p, 0xfffaf0, 35.5, 4.2, -16.4, 0.55, 0.1);
    cyl(p, coral, 35.68, 4.5, -16.4, 0.05, 0.9).rotation.z = -0.3;
    cyl(p, 0xffd23e, 35.12, 4.32, -16.4, 0.3, 0.09).rotation.x = Math.PI / 2;
    for (let i = 0; i < 6; i++) {
      cyl(p, [0xffa52e, 0xff5f6d, 0x8ed45a][i % 3], 34.4 + i * 0.42, 1.44, -15.9, 0.1, 0.3, 1.2);
      oval(p, i % 2 ? 0xffb12e : 0x6fbf3f, 34.5 + i * 0.4, 1.4, -16.6, 0.17, 0.17);
    }
    for (const x of [33.6, 37.4]) {
      cyl(p, plank, x, 0.36, -14.2, 0.34, 0.72);
      cyl(p, 0xfffaf0, x, 0.74, -14.2, 0.44, 0.08);
    }
    guest(root, 6, 35.5, -17.25, 'eat');
    lamp(p, 33.2, 2.2, -14.9);
  },
  pier(p, { lamp }) {
    boards(p, 11.8, -26.2, 2.3, 14.6);
    boards(p, 11.8, -33.1, 5, 1.5);
    for (const a of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const z = -19.4 - i * 2.8;
        post(p, 11.8 + a * 1.15, z, 0.8);
        // Openings lead to the restaurant and the lighthouse.
        if (i < 5 && i !== (a < 0 ? 3 : 4)) rope(p, 11.8 + a * 1.15, z - 1.4, 2.8, true);
      }
      lamp(p, 11.8 + a * 2.2, 2.6, -33.5);
    }
    lifeRing(p, 10.6, 0.5, -20.8, Math.PI / 2);
    for (const x of [10, 13.6]) {
      box(p, coral, x, 0.42, -33.3, 1.1, 0.1, 0.42);
      box(p, wood, x, 0.22, -33.3, 0.8, 0.34, 0.3);
    }
  },
  boats(p, { lamp, root }) {
    boards(p, -14.5, -22.6, 1.9, 7.6);
    boards(p, -14.5, -26.9, 5.4, 1.4);
    for (const a of [-1, 1]) for (const z of [-19.4, -22.3, -25.6]) post(p, -14.5 + a * 0.95, z);
    lamp(p, -12.1, 2.4, -27.2);
    lamp(p, -16.9, 2.4, -27.2);
    // The ticket hut.
    box(p, 0xfffaf0, -16.6, 0.9, -18.1, 1.6, 1.7, 1.4);
    box(p, sky, -16.6, 1.15, -17.38, 1.1, 0.7, 0.07);
    for (const a of [-1, 1])
      box(p, coral, -16.6 + a * 0.5, 2.06, -18.1, 1.25, 0.12, 1.9).rotation.z = -a * 0.5;
    lifeRing(p, -15.75, 0.95, -18.1, Math.PI / 2, 0.34);
    [coral, 0x2f8fd8, 0xffc53d, teal].forEach((paint, i) => {
      const g = boat(root, paint);
      bake(g);
      moving.push(({ time }) => {
        g.position.y = -0.1 + 0.05 * Math.sin(time * 1.3 + i * 2);
        g.rotation.z = 0.03 * Math.sin(time * 1.1 + i);
        if (i < 2) {
          g.position.x = -14.5 + (i ? 2 : -2);
          g.position.z = -24;
          return;
        }
        // Two boats take passengers around the bay.
        const a = time * 0.13 + i * Math.PI;
        g.position.x = -22 + 7.5 * Math.cos(a);
        g.position.z = -34 + 4.6 * Math.sin(a);
        g.rotation.y = Math.atan2(7.5 * Math.sin(a), -4.6 * Math.cos(a));
      });
    });
  },
  floating(p, { lamp, guest, root, dish }) {
    boards(p, 7.6, -28, 6.4, 1.7, false);
    for (const x of [5.2, 8, 10.4]) for (const a of [-1, 1]) post(p, x, -28 + a * 0.9);
    // Barrels hold the deck up.
    for (let x = -7; x <= 4; x += 1.85)
      for (const z of [-33.1, -24.9]) cyl(p, 0x2f8fd8, x, -0.05, z, 0.42, 1.4).rotation.z = Math.PI / 2;
    boards(p, -1.4, -29, 12, 8, false);
    box(p, 0xfff4dc, -1.4, 1.35, -31.4, 6, 2.6, 2.4);
    for (let i = -3; i <= 3; i++)
      box(p, i % 2 ? teal : 0x0d8580, -1.4 + i * 0.86, 0.5, -30.16, 0.84, 0.9, 0.08);
    box(p, 0x25505a, -1.4, 1.78, -30.17, 4.7, 1.1, 0.07);
    box(p, plank, -1.4, 1.2, -29.95, 5.2, 0.12, 0.6);
    // A palm-leaf roof in three layers.
    for (let k = 0; k < 3; k++)
      for (const a of [-1, 1])
        box(
          p,
          [0xd9a04a, 0xe8b65e, 0xf3ca78][k],
          -1.4,
          3 + k * 0.42,
          -31.4 + a * (1.35 - k * 0.42),
          7 - k * 0.5,
          0.2,
          1.2,
        ).rotation.x = a * 0.58;
    box(p, 0xc78a3c, -1.4, 4.1, -31.4, 6.1, 0.2, 0.44);
    for (const x of [-5.6, 2.9]) {
      cyl(p, plank, x, 0.55, -27, 0.13, 1);
      cyl(p, 0xfffaf0, x, 1.05, -27, 0.85, 0.12);
      cyl(p, 0xfffaf0, x, 1.7, -27, 0.06, 3);
      cyl(p, x < 0 ? coral : 0xffc53d, x, 3.05, -27, 1.6, 0.6, 0.08);
      for (const a of [-1, 1]) {
        box(p, plank, x + a * 1.15, 0.36, -27, 0.64, 0.62, 0.74);
        const plate = dish(p, a > 0 ? 1 : 0);
        plate.position.set(x + a * 0.42, 1.13, -27);
        guest(root, (x > 0 ? 3 : 0) + a + 4, x + a * 1.13, -27, 'eat', (-a * Math.PI) / 2);
      }
    }
    for (const x of [-7.2, 4.4]) for (const z of [-32.8, -25.2]) lamp(p, x, 2.3, z);
    for (const x of [-5.2, -1.4, 2.4]) rope(p, x, -25.2, 3.6);
    for (const x of [-3.3, 0.5]) post(p, x, -25.2);
  },
  lighthouse(p, { lamp, palm, root }) {
    boards(p, 16.5, -31.5, 7.4, 1.6, false);
    for (const x of [13.6, 16.4, 19.2]) for (const a of [-1, 1]) post(p, x, -31.5 + a * 0.85);
    const x = 24.4,
      z = -32.6;
    oval(p, 0xf6d69a, x, -0.3, z, 6.4, 0.55, 4.9);
    oval(p, grass, x + 0.4, -0.05, z - 0.4, 4.9, 0.55, 3.7);
    for (let i = 0; i < 13; i++) {
      const a = i * 0.483 - 0.2;
      if (Math.cos(a) < -0.86) continue;
      rock(p, x + 6 * Math.cos(a), z + 4.5 * Math.sin(a), 0.62 + 0.24 * Math.sin(i * 3.1), -0.05);
    }
    // Coral and cream bands narrow towards the lamp room.
    cyl(p, 0xe2cda8, x, 0.66, z, 2.35, 0.7, 0.95);
    let r = 2.02;
    for (let k = 0; k < 6; k++) {
      cyl(p, k % 2 ? 0xfffaf0 : coral, x, 1.7 + k * 1.42, z, r, 1.42, 0.92);
      r *= 0.92;
    }
    for (const [y, u] of [
      [3.1, 0.35],
      [6, -0.3],
    ]) {
      box(p, 0xfffaf0, x + u, y, z + 1.72 - y * 0.085, 0.8, 1.14, 0.34);
      box(p, 0x2f7ea3, x + u, y, z + 1.86 - y * 0.085, 0.56, 0.88, 0.14);
    }
    box(p, 0x8a5838, x, 1.55, z + 1.95, 0.96, 1.72, 0.3);
    oval(p, 0x8a5838, x, 2.4, z + 1.95, 0.48, 0.42, 0.15);
    oval(p, gold, x + 0.3, 1.5, z + 2.13, 0.08, 0.08);
    cyl(p, 0xfffaf0, x, 9.84, z, 1.85, 0.3);
    cyl(p, cream, x, 9.56, z, 1.45, 0.3, 1.2);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      cyl(p, gold, x + 1.72 * Math.cos(a), 10.34, z + 1.72 * Math.sin(a), 0.045, 0.76);
      box(
        p,
        gold,
        x + 1.68 * Math.cos(a + 0.26),
        10.7,
        z + 1.68 * Math.sin(a + 0.26),
        0.92,
        0.06,
        0.06,
      ).rotation.y = Math.PI / 2 - a - 0.26;
    }
    cyl(p, 0xbdeaf2, x, 10.72, z, 0.92, 1.5);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      cyl(p, teal, x + 0.94 * Math.cos(a), 10.72, z + 0.94 * Math.sin(a), 0.06, 1.5);
    }
    cyl(p, teal, x, 11.52, z, 1.32, 0.16);
    oval(p, teal, x, 11.6, z, 1.12, 0.92);
    cyl(p, gold, x, 12.7, z, 0.07, 0.7);
    oval(p, gold, x, 12.62, z, 0.2, 0.2);
    // The keeper's cottage.
    box(p, 0xfffaf0, x - 3.1, 0.98, z - 0.6, 2.1, 1.7, 1.9);
    box(p, teal, x - 3.1, 0.9, z + 0.37, 0.6, 1.3, 0.08);
    for (const a of [-1, 1])
      box(p, coral, x - 3.1 + a * 0.62, 2.16, z - 0.6, 1.6, 0.14, 2.3).rotation.z = -a * 0.56;
    palm(p, x + 3.6, z + 0.6, 4.2);
    bush(p, x + 2.6, z + 2, 0.7, 0.3);
    bush(p, x - 1.6, z + 2.4, 0.5, 0.3);
    lamp(p, x - 4.6, 2.2, z + 1.8);
    // The beam fades out along its length, so it has no visible end.
    const beam = group(root, x, 10.75, z),
      cone = new T.CylinderGeometry(0.4, 1.9, 19, 16, 8, true),
      points = cone.attributes.position,
      tints = new Float32Array(points.count * 3);
    for (let i = 0; i < points.count; i++) {
      const f = (points.getY(i) / 19 + 0.5) ** 2 * 0.42;
      tints.set([f, f * 0.92, f * 0.62], i * 3);
    }
    cone.setAttribute('color', new T.BufferAttribute(tints, 3));
    const light = new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
    });
    for (const a of [-1, 1]) {
      const ray = new T.Mesh(cone, light);
      ray.position.x = a * 9.8;
      ray.rotation.z = (a * Math.PI) / 2;
      beam.add(ray);
    }
    const flame = oval(root, bulb, x, 10.75, z, 0.5, 0.6);
    moving.push(({ time }) => {
      beam.visible = flame.visible = visuals.lit;
      beam.rotation.y = time * 0.6;
    });
  },
};
// The plot each project will use, so players can see there is room for it.
const plots = {
  kiosk: [35.5, -16.4, 4.6, 4],
  pier: [11.8, -26.4, 3.2, 14.6],
  boats: [-14.5, -23.4, 5.6, 8.6],
  floating: [-1.4, -29, 12.4, 8.4],
  lighthouse: [24.4, -32.6, 12, 9],
};
function outline(p, key) {
  const [x, z, w, d] = plots[key];
  for (const [n, along] of [
    [Math.round(w / 1.5), true],
    [Math.round(d / 1.5), false],
  ])
    for (const a of [-1, 1])
      for (let i = 0; i <= n; i++) {
        const u = i / n - 0.5,
          at = along ? [x + u * w, z + (a * d) / 2] : [x + (a * w) / 2, z + u * d];
        if (at[1] > -20.2) {
          cyl(p, wood, at[0], 0.2, at[1], 0.07, 0.5);
          oval(p, 0xfffaf0, at[0], 0.46, at[1], 0.11, 0.08);
          continue;
        }
        oval(p, i % 2 ? 0xfffaf0 : coral, at[0], -0.02, at[1], 0.2, 0.17);
      }
}
const made = {},
  marks = {};
export function drawHarbour(world, s, tools) {
  let spare = 1;
  for (const key of Object.keys(plots)) {
    const owned = !!s?.[key],
      open = !!s?.beach && !owned && !!s[coastAfter[key]];
    if (owned && !made[key] && spare-- > 0) {
      const root = group(world),
        p = group(root);
      build[key](p, { ...tools, root });
      bake(p);
      made[key] = root;
    }
    if (open && !marks[key]) {
      marks[key] = group(world);
      outline(marks[key], key);
      bake(marks[key]);
    }
    if (made[key]) made[key].visible = owned;
    if (marks[key]) marks[key].visible = open;
  }
  if (Math.abs(visuals.cameraTarget.y + 28) < visuals.radius + 20)
    for (const step of moving) step({ time: runtime.time });
}
