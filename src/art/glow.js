import { T, material } from './engine.js';

// City lights after dark. Windows glow through an emissive picture laid over
// each wall, and street lamps cast a warm pool on the pavement. Everything here
// is shared materials, so nightfall costs no extra draw calls by day and only
// a few at night.
const windows = [],
  lit = [];
let fall;
function texture() {
  if (fall) return fall;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d'),
    g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, '#fff1c8');
  g.addColorStop(0.3, '#ffc76a99');
  g.addColorStop(1, '#ff9a2000');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  fall = new T.CanvasTexture(c);
  fall.colorSpace = T.SRGBColorSpace;
  return fall;
}
const glowing = (opacity) => {
  const m = new T.MeshBasicMaterial({
    map: texture(),
    transparent: true,
    opacity: 0,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    vertexColors: true,
  });
  m.userData.full = opacity;
  m.visible = false;
  lit.push(m);
  return m;
};
let lamps;
// A lamp head at (x, y, z): a soft halo round the bulb and a pool of light
// below. All the lamps of one group become one mesh, one draw call at night.
export function streetLight(p, x, y, z, reach = 10) {
  (p.userData.lamps ??= []).push([x, y, z, reach]);
}
// Turns the lamps added to p so far into its one glow mesh. Call it once the
// group's lamps are placed and before the group is baked or pooled.
export function gatherLights(p) {
  const list = p.userData.lamps;
  if (!list?.length) return;
  delete p.userData.lamps;
  lamps ??= glowing(1);
  const position = [],
    uv = [],
    color = [],
    index = [];
  const quad = (corners, shade) => {
    const at = position.length / 3;
    for (const [i, c] of corners.entries()) {
      position.push(...c);
      uv.push(i % 2, i >> 1);
      color.push(shade, shade, shade);
    }
    index.push(at, at + 2, at + 1, at + 1, at + 2, at + 3);
  };
  for (const [x, y, z, r] of list) {
    const a = r / 2,
      h = 1.5;
    // The pool of light on the ground, a little dimmer than the bulb.
    quad(
      [
        [x - a, 0.05, z - a],
        [x + a, 0.05, z - a],
        [x - a, 0.05, z + a],
        [x + a, 0.05, z + a],
      ],
      0.8,
    );
    // Two crossed cards make the halo look round from every side.
    quad(
      [
        [x - h, y + h, z],
        [x + h, y + h, z],
        [x - h, y - h, z],
        [x + h, y - h, z],
      ],
      1,
    );
    quad(
      [
        [x, y + h, z - h],
        [x, y + h, z + h],
        [x, y - h, z - h],
        [x, y - h, z + h],
      ],
      1,
    );
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new T.Float32BufferAttribute(color, 3));
  g.setIndex(index);
  // Merging the city later needs normals, though the glow ignores them.
  g.setAttribute(
    'normal',
    new T.Float32BufferAttribute(
      position.map((_, i) => Number(i % 3 === 1)),
      3,
    ),
  );
  g.computeBoundingSphere();
  p.add(new T.Mesh(g, lamps));
}
// A headlight beam on the road ahead of a vehicle whose nose is at x = front.
// It starts bright at the bumper and fades out ahead.
export function headlights(p, front, wide) {
  lamps ??= glowing(1);
  const g = new T.BufferGeometry(),
    a = front + 7.5;
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [front, 0.06, -wide * 0.8, front, 0.06, wide * 0.8, a, 0.06, -wide * 2, a, 0.06, wide * 2],
      3,
    ),
  );
  g.setAttribute('uv', new T.Float32BufferAttribute([0.3, 0.5, 0.7, 0.5, 0, 1, 1, 1], 2));
  g.setAttribute('color', new T.Float32BufferAttribute(Array(12).fill(0.6), 3));
  g.setAttribute('normal', new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setIndex([0, 2, 1, 1, 2, 3]);
  p.add(new T.Mesh(g, lamps));
}
// Paints which windows are lit, eight bays by eight floors so the pattern
// repeats less often than the wall picture. Lit cells change from floor to
// floor, so the city never looks like a grid of identical rooms.
export function nightWindows(m, cells) {
  if (m.emissiveMap) return m;
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, 512, 512);
  cells(ctx, 64);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(0.5, 0.5);
  m.emissiveMap = map;
  m.emissive = new T.Color(0xffffff);
  m.emissiveIntensity = 0;
  m.needsUpdate = true;
  windows.push(m);
  return m;
}
// A lamp colour for window cell i, j, or none when the room is dark. About
// half the rooms are lit, most in warm light, a few by a cool screen.
export function roomLight(i, j, share = 0.5) {
  let h = (i * 374761393 + j * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  const n = ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  if (n > share) return null;
  const t = n / share;
  return t < 0.12 ? '#b9cdf0' : t < 0.45 ? '#ffd890' : t < 0.8 ? '#f5b866' : '#e89a52';
}
// Copies a material and keeps the copy on the night switch, for pooled models.
export function lightCopy(m) {
  const c = m.clone();
  if (windows.includes(m)) windows.push(c);
  if (lit.includes(m)) lit.push(c);
  return c;
}
// k runs from 0 at noon to 1 at full night.
export function nightfall(k) {
  for (const m of windows) m.emissiveIntensity = (m.userData.glow ?? 1) * k;
  for (const m of lit) {
    m.visible = k > 0.02;
    m.opacity = m.userData.full * k;
  }
  const shop = material(0x5c8fa8);
  shop.emissive ??= new T.Color();
  shop.emissive.setHex(0xffb860).multiplyScalar(0.75 * k);
}
