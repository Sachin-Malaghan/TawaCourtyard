import { T, geo, group, add, box, cyl, oval, cream, bulb, gold } from './engine.js';

// One shared radial falloff for the light cast on tiles and the glow on the glass.
const canvas = document.createElement('canvas');
canvas.width = canvas.height = 128;
const ctx = canvas.getContext('2d'),
  g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
for (const [stop, a] of [
  [0, 1],
  [0.24, 0.74],
  [0.62, 0.21],
  [1, 0],
])
  g.addColorStop(stop, 'rgba(255,255,255,' + a + ')');
ctx.fillStyle = g;
ctx.fillRect(0, 0, 128, 128);
const glow = {
  map: new T.CanvasTexture(canvas),
  color: 0xffac4e,
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
};
const wash = new T.MeshBasicMaterial({ ...glow, opacity: 0.39 }),
  haze = new T.SpriteMaterial({ ...glow, opacity: 0.54 });
export function fittings(p, v, s) {
  const lamps = [];
  if (!s.kitchen) return lamps;
  const premium = s.style >= 3;
  function lamp(x, y, z) {
    lamps.push([x, y, z]);
    cyl(p, gold, x, y - 0.31, z, 0.226, 0.09);
    cyl(p, cream, x, y, z, 0.19, 0.57, 1.2);
    cyl(p, gold, x, y + 0.31, z, 0.27, 0.086, 0.73);
    oval(p, v.ink, x, y + 0.4, z, 0.154, 0.091);
    if (premium)
      for (let dx of [-0.15, 0.15])
        for (let dz of [-0.15, 0.15]) box(p, gold, x + dx, y, z + dz, 0.027, 0.57, 0.027);
  }
  for (let x of [-6, 0, 6]) {
    box(p, gold, x, 2.68, -8.8, 0.08, 0.09, 0.89);
    lamp(x, 2.37, -8.39);
  }
  if (s.style >= 2)
    for (let side of [-1, 1]) {
      const x = side * 11.31;
      for (const z of premium ? [-3.24, 0, 3.24, 6.48] : [0, 6.48]) lamp(x, premium ? 3.22 : 1.58, z);
      if (premium) {
        box(p, gold, x, 2.74, 1.62, 0.19, 0.094, 9.92);
        for (let z of [-1.62, 1.62, 4.86]) {
          for (let i = 0; i < 9; i++) {
            const a = (Math.PI * (i + 0.5)) / 9;
            box(
              p,
              gold,
              x,
              1.23 + 1.4 * Math.sin(a),
              z + 1.51 * Math.cos(a),
              0.108,
              0.09,
              0.57,
            ).rotation.x = a - Math.PI / 2;
          }
        }
      }
    }
  return lamps;
}
export function lightShop(p, lamps) {
  const lights = group(p);
  function pool(x, z, w, d) {
    const m = add(lights, new T.Mesh(geo.p, wash), x, 0.068, z);
    m.rotation.x = -Math.PI / 2;
    m.scale.set(w, d, 1);
  }
  for (let [x, y, z] of lamps) {
    cyl(lights, bulb, x, y, z, 0.201, 0.54, 1.18);
    add(lights, new T.Sprite(haze), x, y, z).scale.setScalar(2.8);
    pool(x * 0.87, z * 0.84, 7.2, 7.5);
  }
  if (lamps.length > 3) for (let x of [-4.4, 4.4]) pool(x, 3.4, 12, 14);
  return lights;
}
