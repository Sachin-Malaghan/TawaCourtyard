import { T, box, cyl, group, shadow, shape, steel, surface, wood } from './engine.js';
import { heightOf, shopFloor } from '../content/town.js';

// The building kit. Every size is in real metres: a floor is 3.2 m, a shop
// floor 4.3 m and a door 2.1 m. Windows are painted on a repeating picture that
// takes the colour of the wall, so a tower costs little more than a house.
const white = 0xffffff,
  navy = 0x203b52,
  pane = 0x79cfe8,
  leaf = 0x4fae4e;
export const walls = [
  0xff9f7f, 0x9fd4f2, 0xffd487, 0xb7a6f2, 0x8fdcc3, 0xf7a8bd, 0xf7ead2, 0x9ae0e0, 0xffa765,
];
const trims = [0xd94b3a, 0x2f6fc4, 0x1f8f7f, 0xe0902c, 0x7b4fd0];
const bay = 3.2;
// One picture holds four bays by four floors.
function skinOf(glass) {
  const m = surface(glass ? 'glass-wall' : 'home-wall', 512, 512, (c, w) => {
    const s = w / 4;
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, w, w);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        const x = i * s,
          y = j * s,
          n = (i * 5 + j * 3) % 7;
        const sky = c.createLinearGradient(x, y, x + s, y + s);
        sky.addColorStop(0, n % 3 ? '#4d86a8' : '#7fb4cc');
        sky.addColorStop(1, n % 2 ? '#24485f' : '#2f5c77');
        c.fillStyle = sky;
        if (glass) {
          c.fillRect(x + 3, y + 14, s - 6, s - 18);
          c.fillStyle = '#ffffff55';
          c.fillRect(x + s / 2 - 1, y + 14, 3, s - 18);
          continue;
        }
        c.fillRect(x + 28, y + 26, s - 56, s - 58);
        // Curtains, a frame line and the shade under each sill.
        if (n % 3 === 1) {
          c.fillStyle = '#fff3d6cc';
          c.fillRect(x + 30, y + 28, 17, s - 62);
          c.fillRect(x + s - 47, y + 28, 17, s - 62);
        }
        c.fillStyle = '#f4f8f8';
        c.fillRect(x + s / 2 - 2, y + 26, 4, s - 58);
        c.fillRect(x + 24, y + s - 34, s - 48, 7);
        c.fillStyle = '#00000024';
        c.fillRect(x + 24, y + s - 27, s - 48, 6);
        c.fillRect(x, y + s - 4, s, 4);
      }
  });
  if (!m.vertexColors) {
    m.map.wrapS = m.map.wrapT = T.RepeatWrapping;
    m.vertexColors = true;
    m.roughness = glass ? 0.45 : 0.85;
  }
  return m;
}
function skin(p, c, glass, x, y, z, w, h, d, floors) {
  const g = new T.BoxGeometry(w, h, d),
    uv = g.attributes.uv;
  for (let i = 0; i < 24; i++) {
    const face = i >> 2;
    // The roof and the floor show plain wall.
    if (face === 2 || face === 3) uv.setXY(i, 0.004, 0.012);
    else uv.setXY(i, (uv.getX(i) * Math.round((face < 2 ? d : w) / bay)) / 4, (uv.getY(i) * floors) / 4);
  }
  const m = shape(p, g, skinOf(glass), x, y, z, 1, 1, 1);
  m.userData.tint = new T.Color(c);
}
// Shop windows, one real door and an awning on both street sides.
function shops(p, x, z, w, d, n, trim) {
  const count = Math.max(2, Math.round(w / 4)),
    step = w / count;
  for (const s of [-1, 1]) {
    const face = z + (s * d) / 2;
    for (let i = 0; i < count; i++) {
      const u = x + (i + 0.5) * step - w / 2;
      if (i === n % count) {
        box(p, wood, u, 1.12, face + s * 0.05, 1.3, 2.24, 0.16);
        box(p, pane, u, 1.12, face + s * 0.12, 0.9, 1.9, 0.08);
      } else box(p, pane, u, 1.65, face + s * 0.05, step - 0.7, 2.3, 0.12);
    }
    box(p, trim, x, 3.65, face + s * 0.08, w - 0.4, 0.8, 0.2);
    box(p, n % 2 ? white : trim, x, 3.05, face + s * 0.7, w - 1, 0.1, 1.5).rotation.x = s * 0.24;
  }
}
function rooftop(p, x, z, w, d, h, n) {
  box(p, white, x, h + 0.12, z, w + 0.5, 0.5, d + 0.5);
  box(p, n % 3 ? 0x9aa4ac : 0x86c96a, x, h + 0.34, z, w - 0.5, 0.16, d - 0.5);
  box(p, 0xe9e2d2, x - w * 0.24, h + 1.6, z - d * 0.2, 3.4, 2.6, 3);
  if (n % 2)
    for (const s of [0, 1]) cyl(p, 0x2b3138, x + w * 0.22 + s * 2, h + 1.2, z - d * 0.22, 0.8, 1.7);
  else
    for (const s of [0, 1, 2])
      box(p, 0x24446e, x + w * 0.12 + s * 1.9, h + 0.95, z + d * 0.12, 1.6, 0.08, 2.6).rotation.x = 0.4;
  if (n % 3 === 0)
    for (const s of [-1, 1]) box(p, leaf, x + s * w * 0.32, h + 0.8, z + d * 0.33, 3, 0.8, 1.2);
}
export function building(
  p,
  [x, z, w, d, floors, colour = 0, glass = 0],
  { n = 0, level = 0, open } = {},
) {
  const c = walls[colour % walls.length],
    h = heightOf(floors),
    trim = trims[(n + colour) % trims.length];
  // Seen from far away a building is its coloured walls and its roof.
  if (level === 2) {
    skin(p, c, glass, x, h / 2, z, w, h, d, floors);
    box(p, white, x, h + 0.2, z, w + 0.5, 0.6, d + 0.5);
    return;
  }
  // At middle distance the shop front is one band of glass under one sign.
  if (level === 1) {
    box(p, navy, x, shopFloor / 2, z, w - 0.1, shopFloor, d - 0.1);
    box(p, pane, x, 1.65, z, w - 1.4, 2.3, d + 0.1);
    box(p, trim, x, 3.65, z, w - 0.4, 0.8, d + 0.2);
    skin(p, c, glass, x, (h + shopFloor) / 2, z, w, h - shopFloor, d, floors - 1);
    return rooftop(p, x, z, w, d, h, n);
  }
  shadow(p, x + 1, z + 0.6, w * 1.4, d * 1.45);
  box(p, navy, x, shopFloor / 2, z, w - 0.1, shopFloor, d - 0.1);
  shops(p, x, z, w, d, n, trim);
  const upper = floors - 1,
    rise = h - shopFloor;
  if (glass && upper > 6) {
    // Towers step back near the top.
    const set = Math.round(upper * 0.28),
      part = (rise * (upper - set)) / upper;
    skin(p, c, 1, x, shopFloor + part / 2, z, w, part, d, upper - set);
    box(p, white, x, shopFloor + part + 0.15, z, w + 0.4, 0.4, d + 0.4);
    w *= 0.8;
    d *= 0.8;
    skin(p, c, 1, x, h - (rise - part) / 2, z, w, rise - part, d, set);
    cyl(p, steel, x, h + 4, z, 0.12, 8);
  } else skin(p, c, glass, x, shopFloor + rise / 2, z, w, rise, d, upper);
  box(p, white, x, shopFloor + 0.05, z, w + 0.3, 0.3, d + 0.3);
  // Balconies stand out from the front and the back.
  if (!glass && floors > 3)
    for (const s of [-1, 1])
      for (let f = 1; f < floors; f++)
        for (const u of f % 2 ? [-0.31, 0.31] : [0]) {
          const at = shopFloor + (f - 1) * 3.2 + 0.1,
            face = z + (s * d) / 2;
          box(p, white, x + u * w, at, face + s * 0.6, 3, 0.16, 1.2);
          box(p, trim, x + u * w, at + 0.55, face + s * 1.17, 3, 0.95, 0.08);
        }
  if (!open) rooftop(p, x, z, w, d, h, n);
  else box(p, white, x, h - 0.27, z, w + 0.6, 0.42, d + 0.6);
}
// A street tree, 6 to 9 metres tall, from very few faces.
let crown, trunk;
export function realTree(p, x, z, n = 0, size = 1) {
  if (!crown) {
    crown = new T.IcosahedronGeometry(1, 1);
    crown.setIndex(Array.from({ length: crown.attributes.position.count }, (_, i) => i));
    trunk = new T.CylinderGeometry(0.6, 1, 1, 6);
  }
  const k = Math.abs(Math.round(n)),
    g = group(p, x, 0, z),
    h = (3.4 + (k % 4) * 0.55) * size,
    r = (1.9 + ((k * 3) % 5) * 0.16) * size,
    c = [0x3f9d4c, 0x6cba45, 0x2e8b57, 0x86c24a][k % 4];
  g.rotation.y = k;
  shape(g, trunk, 0x7a4d2c, 0, h / 2, 0, 0.2 * size, h, 0.2 * size);
  shape(g, crown, c, 0, h + r * 0.55, 0, r, r * 1.1, r);
  shape(g, crown, 0x7cc653, r * 0.55, h + r * 0.1, r * 0.3, r * 0.62, r * 0.6, r * 0.62);
}
