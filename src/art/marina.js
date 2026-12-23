import { T, bake, box, cyl, group, oval, shape, steel } from './engine.js';

// The marina at the east end of the seafront: a boardwalk out to sea with
// finger jetties, moored motor boats and sailing yachts, and a breakwater.
// Scenery only; nobody walks there.
const deck = 0xb07a4f,
  white = 0xfbfbf6,
  navy = 0x1f3a56,
  glass = 0x3e6a86;
let sail;
function yacht(p, x, z, n, turn) {
  const g = group(p, x, 0.15, z);
  g.rotation.y = turn;
  const long = n % 3 ? 7 : 9;
  // Hull: a long box with a pointed bow and a dark waterline.
  box(g, white, 0, 0.45, 0, long * 0.72, 0.9, 2.3);
  shape(g, (sail ??= bow()), white, long * 0.36, 0.45, 0, long * 0.28, 0.9, 1.15);
  box(g, navy, -0.1, 0.06, 0, long * 0.98, 0.14, 2.34);
  box(g, 0xd9c7a4, -long * 0.06, 0.92, 0, long * 0.6, 0.05, 2.0);
  if (n % 2) {
    // A motor yacht has a cabin with a window band and a flybridge rail.
    box(g, white, -long * 0.08, 1.35, 0, long * 0.38, 0.8, 1.7);
    box(g, glass, -long * 0.04, 1.4, 0, long * 0.39, 0.3, 1.72);
    box(g, white, -long * 0.12, 1.85, 0, long * 0.22, 0.2, 1.5);
  } else {
    // A sailing yacht: mast, boom and a furled sail.
    cyl(g, steel, long * 0.05, 4.4, 0, 0.07, 7.6);
    box(g, steel, -long * 0.12, 1.65, 0, long * 0.36, 0.08, 0.08);
    box(g, n % 4 ? navy : 0x2c7d8c, -long * 0.12, 1.8, 0, long * 0.34, 0.22, 0.24);
    box(g, glass, -long * 0.18, 1.08, 0, long * 0.22, 0.25, 1.3);
  }
}
// A wedge for the bow, pointed toward +x.
function bow() {
  const g = new T.BufferGeometry();
  const v = [-0.5, -0.5, -1, -0.5, -0.5, 1, 0.5, -0.5, 0, -0.5, 0.5, -1, -0.5, 0.5, 1, 0.5, 0.5, 0];
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(12), 2));
  g.setIndex([0, 2, 1, 3, 4, 5, 0, 1, 4, 0, 4, 3, 1, 2, 5, 1, 5, 4, 2, 0, 3, 2, 3, 5]);
  g.computeVertexNormals();
  return g.toNonIndexed().setIndex([...Array(24).keys()]);
}
export function marina(world) {
  const p = group(world, 72, 0, -21);
  // Boardwalk from the beach out to sea, with lamp posts.
  box(p, deck, 0, 0.32, -13, 3.2, 0.2, 26);
  for (let z = -1; z > -26; z -= 3)
    for (const s of [-1, 1]) cyl(p, 0x5d4632, s * 1.5, -0.4, z, 0.12, 1.6);
  for (let z = -4; z > -26; z -= 7) {
    cyl(p, navy, 1.45, 1.9, z, 0.06, 3.2);
    box(p, 0xffe7a0, 1.45, 3.5, z, 0.22, 0.22, 0.22);
  }
  // Finger jetties on both sides, a boat moored at each berth.
  let n = 0;
  for (let k = 0; k < 4; k++) {
    const z = -6 - k * 5.5;
    for (const s of [-1, 1]) {
      box(p, deck, s * 7.6, 0.3, z, 12, 0.16, 1.1);
      for (let x = 3; x <= 13; x += 3.3) cyl(p, 0x5d4632, s * x, -0.4, z, 0.1, 1.5);
      yacht(p, s * 8, z + 2.6, n++, s < 0 ? Math.PI : 0);
      if (k < 3) yacht(p, s * 8.6, z - 2.7, n++, s < 0 ? Math.PI : 0);
    }
  }
  // A curved breakwater of rocks shelters the berths.
  for (let i = 0; i < 26; i++) {
    const a = -0.2 + (i / 25) * 1.9,
      x = 22 * Math.cos(a) - 6,
      z = -30 + 10 * Math.sin(a);
    oval(p, i % 3 ? 0x9a978f : 0x7f7c75, x, 0.3, z, 1.4, 0.9 + (i % 2) * 0.3, 1.2);
  }
  // A harbour office at the root of the boardwalk.
  box(p, white, -5.5, 1.5, -1.5, 5, 3, 3.6);
  box(p, 0x2f6fc4, -5.5, 3.15, -1.5, 5.4, 0.3, 4);
  box(p, glass, -5.5, 1.6, 0.32, 3.8, 1.3, 0.05);
  cyl(p, steel, -8.5, 3, -1.5, 0.06, 6);
  box(p, 0xd94b3a, -8.1, 5.6, -1.5, 0.7, 0.45, 0.03);
  bake(p);
  return p;
}
// A ferris wheel and a carousel for Banyan Park.
export function fair(g) {
  const w = group(g, -17, 0, -21);
  w.rotation.y = 0.5;
  const r = 9,
    hub = r + 1.4;
  for (const s of [-1, 1]) {
    shape(w, new T.TorusGeometry(r, 0.12, 6, 40), 0xf0f2f4, 0, hub, s * 0.7, 1, 1, 1);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      box(
        w,
        0xd8dde2,
        (Math.cos(a) * r) / 2,
        hub + (Math.sin(a) * r) / 2,
        s * 0.7,
        r,
        0.06,
        0.06,
      ).rotation.z = a;
    }
    // A-frame legs.
    for (const t of [-1, 1]) {
      const leg = box(w, 0x2f6fc4, t * 2.4, hub / 2, s * 1.4, 0.3, hub + 0.6, 0.3);
      leg.rotation.z = -t * 0.27;
      leg.rotation.x = s * 0.08;
    }
  }
  cyl(w, steel, 0, hub, 0, 0.35, 2.2).rotation.x = Math.PI / 2;
  const colours = [0xe94e3c, 0xffc23d, 0x2fb5a6, 0x4a7fd6, 0xf07bb5, 0x8fd14f];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2,
      x = Math.cos(a) * r,
      y = hub + Math.sin(a) * r - 0.75;
    box(w, colours[i % 6], x, y, 0, 1.1, 0.9, 1.2);
    box(w, white, x, y + 0.55, 0, 1.25, 0.12, 1.35);
  }
  box(w, 0xe6dfcf, 0, 0.1, 0, 9, 0.2, 4.4);
  // Carousel: striped roof, poles and horses on a turning floor.
  const c = group(g, 2, 0, -22);
  cyl(c, 0xe6dfcf, 0, 0.15, 0, 3.4, 0.3);
  cyl(c, 0xf4d36b, 0, 0.42, 0, 3.1, 0.24);
  cyl(c, 0xd94b3a, 0, 1.9, 0, 0.35, 3.2);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2,
      x = Math.cos(a) * 2.4,
      z = Math.sin(a) * 2.4;
    cyl(c, 0xd8b45c, x, 1.9, z, 0.04, 3);
    if (i % 2) box(c, i % 4 === 1 ? white : 0x8a5a3c, x, 1.3, z, 0.25, 0.5, 0.8).rotation.y = -a;
  }
  cyl(c, 0xd94b3a, 0, 3.9, 0, 3.6, 1.2, 0.08);
  cyl(c, white, 0, 3.32, 0, 3.62, 0.18);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    box(
      c,
      i % 2 ? white : 0xffc23d,
      Math.cos(a) * 3.55,
      3.05,
      Math.sin(a) * 3.55,
      0.6,
      0.4,
      0.08,
    ).rotation.y = Math.PI / 2 - a;
  }
  cyl(c, 0xffc23d, 0, 4.7, 0, 0.3, 0.6);
}
