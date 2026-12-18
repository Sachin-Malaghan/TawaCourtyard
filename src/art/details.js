import { T, shape, geo, box, cyl, oval, gold, cream, wood, dark, steel, bulb } from './engine.js';
export const brass = 0xbd7637,
  copper = 0xcb6036;
export function ring(p, c, x, y, z, r, t, vertical = false) {
  const o = shape(p, (geo['ring' + t] ??= new T.TorusGeometry(1, t, 5, 24)), c, x, y, z, r, r, r);
  if (!vertical) o.rotation.x = Math.PI / 2;
  return o;
}
export function hexagon(p, c, x, y, z, r, h) {
  return shape(p, (geo.hex ??= new T.CylinderGeometry(1, 1, 1, 6)), c, x, y, z, r, h, r);
}
export function pot(p, x, y, z, r, liquid, c = copper) {
  cyl(p, c, x, y + 0.41 * r, z, 0.8 * r, r * 0.84, 1.21);
  ring(p, gold, x, y + 0.83 * r, z, r * 0.97, 0.08);
  cyl(p, liquid, x, y + 0.855 * r, z, r * 0.882, 0.015);
  for (const k of [-1, 1]) ring(p, brass, x + k * 0.975 * r, y + r * 0.59, z, r * 0.261, 0.22, true);
}
export function loaf(p, x, y, z, r) {
  oval(p, 0xb56028, x, y, z, r, 0.54 * r, 0.76 * r);
  for (let i = -1; i <= 1; i++)
    oval(p, 0xffb563, x + i * 0.53 * r, y + 0.22 * r, z, r * 0.408, r * 0.44, r * 0.716);
}
export function chai(p, x, y, z, r) {
  cyl(p, cream, x, y + 0.58 * r, z, 0.77 * r, 1.16 * r, 1.22);
  cyl(p, 0xae5a21, x, y + 1.18 * r, z, 0.831 * r, 0.014);
  ring(p, cream, x + 0.89 * r, y + 0.68 * r, z, r * 0.383, 0.24, true);
}
export function jalebi(p, x, y, z, r) {
  for (let k = 0; k < 5; k++)
    ring(
      p,
      k % 2 ? 0xf59311 : 0xffab13,
      x + 0.42 * r * Math.sin(k * 1.257),
      y + 0.018 * (k % 2),
      z + 0.42 * r * Math.cos(k * 1.257),
      r * 0.501,
      0.274,
    );
}
export function leaf(p, x, y, z, r) {
  oval(p, 0x447c39, x, y, z, 0.71 * r, 0.023, 0.414 * r);
  box(p, 0x9aba50, x, y + 0.025, z, r * 1.32, 0.019, 0.03);
  for (let side of [-1, 1])
    for (let k = -2; k <= 2; k++)
      box(
        p,
        0x7da540,
        x + k * r * 0.212,
        y + 0.021,
        z + side * r * 0.159,
        0.018,
        0.012,
        r * 0.294,
      ).rotation.y = 0.43 * side;
}
export function shade(p, x, y, z, color, r) {
  cyl(p, brass, x, y + 0.025, z, 0.121, 0.059);
  cyl(p, gold, x, y + 0.207, z, 0.024, 0.348);
  oval(p, bulb, x, y + 0.426, z, r * 0.671, r * 0.83);
  cyl(p, color, x, y + 0.52, z, r, r * 1.32, 0.597);
  ring(p, gold, x, y + 0.521 - r * 0.66, z, r, 0.068);
}
